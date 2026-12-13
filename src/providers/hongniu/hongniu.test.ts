import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { HongniuProvider } from './hongniu.js';

const contractModulePath = '../../../test/support/provider-contract.js';
const { assertProviderResultContract } = (await import(contractModulePath)) as {
    assertProviderResultContract: (
        result: ProviderResult,
        options: {
            providerId: string;
            allowedTypes?: readonly SourceType[];
            minimumSources?: number;
        }
    ) => void;
};

const episode = {
    type: 'tv',
    tmdbId: '67198',
    imdbId: 'tt5171438',
    title: 'Star Trek: Discovery',
    releaseYear: '2017',
    s: 5,
    e: 3
} satisfies ProviderMediaObject;

const playlist = 'https://hn.bfvvs.com/fixture/episode-3.m3u8';
const listing = {
    vod_id: 88155,
    vod_name: '星际迷航：发现号 第五季',
    vod_year: '2024',
    vod_lang: '英语',
    vod_play_from: 'hnyun$$$hnm3u8',
    vod_play_url: `第03集$https://example.test/embed$$$第02集$https://hn.bfvvs.com/fixture/episode-2.m3u8#第03集完结$${playlist}`
};

test('uses the exact catalog edition and episode in the HLS player group', async () => {
    const provider = new HongniuProvider({
        environment: { HONGNIU_ENABLED: 'true' },
        fetch: async (url, options) => {
            assert.equal(
                url,
                'https://www.hongniuzy2.com/api.php/provide/vod?ac=detail&ids=88155'
            );
            assert.equal(options?.redirect, 'error');
            return Response.json({ list: [listing] });
        }
    });
    assert.equal(provider.enabled, true);
    const result = await provider.getTVSources(episode);
    assertProviderResultContract(result, {
        providerId: 'hongniu',
        allowedTypes: ['hls']
    });
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.sources[0]?.audioTracks, [
        { language: 'en', label: 'English' }
    ]);
    const proxy = new URL(result.sources[0]!.url, 'http://cinepro.test');
    assert.deepEqual(JSON.parse(proxy.searchParams.get('data')!), {
        url: playlist,
        headers: { Accept: '*/*' }
    });
});

test('declines unmapped seasons and rejects wrong editions, ambiguous episodes and unexpected origins', async () => {
    const responses = [
        Response.json({ list: [{ ...listing, vod_id: 27334 }] }),
        Response.json({
            list: [{ ...listing, vod_name: '星际迷航：发现号 第一季' }]
        }),
        Response.json({
            list: [
                {
                    ...listing,
                    vod_play_url: `${listing.vod_play_url}#第3集$${playlist}`
                }
            ]
        }),
        Response.json({
            list: [
                {
                    ...listing,
                    vod_play_url: listing.vod_play_url.replace(
                        playlist,
                        'https://example.test/entry.m3u8'
                    )
                }
            ]
        }),
        new Response(null, { status: 503 })
    ];
    const provider = new HongniuProvider({
        environment: {},
        fetch: async () => responses.shift()!
    });
    assert.equal(provider.enabled, false);
    assert.deepEqual(
        (await provider.getTVSources({ ...episode, s: 6 })).diagnostics,
        []
    );
    assert.equal(responses.length, 5);
    for (const reason of [
        /no matching/,
        /no matching/,
        /no matching/,
        /no matching/,
        /HTTP 503/
    ]) {
        const result = await provider.getTVSources(episode);
        assert.deepEqual(result.sources, []);
        assert.match(result.diagnostics[0]!.message, reason);
    }
});
