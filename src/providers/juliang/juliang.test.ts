import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { JuliangProvider } from './juliang.js';

const contractModulePath = '../../../test/support/provider-contract.js';
const { assertProviderResultContract } = (await import(contractModulePath)) as {
    assertProviderResultContract: (
        result: ProviderResult,
        options: {
            providerId: string;
            allowedTypes: readonly SourceType[];
        }
    ) => void;
};

const identity = '629487868561129477';
const title = '星际迷航：发现号';
const episode = {
    type: 'tv',
    tmdbId: '67198',
    imdbId: 'tt5171438',
    title: 'Star Trek: Discovery',
    releaseYear: '2017',
    s: 1,
    e: 3
} satisfies ProviderMediaObject;
const manifest = 'https://jimaoys79.com/fixture/hls.m3u8';
const playerUrl = 'https://jimaoys95.com/s/third-episode';

const catalog = {
    list: [
        {
            vod_name: title,
            vod_year: '2017',
            vod_play_from: 'jlm3u8$$$jlplayer',
            vod_play_url: `第 1 季 第 3 集$https://jimaoys94.com/legacy.m3u8$$$第 1 季 第 1 集$https://jimaoys95.com/s/first-episode#第 1 季 第 3 集$${playerUrl}`
        }
    ]
};

function playerDocument(episodeNumber: number) {
    return `<script id="share-boot" type="application/json">${JSON.stringify({
        contentId: identity,
        contentTitle: title,
        watchEnabled: true,
        contract: 'emp.share-boot.v1',
        unit: 'third-episode',
        navigation: [
            {
                unitId: 'third-episode',
                unitKind: 'EPISODE',
                seasonNumber: 1,
                episodeNumber
            }
        ],
        sources: [
            {
                targetKind: 'HLS_MANIFEST',
                url: 'https://example.test/unrelated.m3u8'
            },
            { targetKind: 'HLS_MANIFEST', url: manifest },
            { targetKind: 'HLS_MANIFEST', url: manifest }
        ]
    })}</script>`;
}

test('resolves the exact published playback unit and deduplicates allowed HLS variants', async () => {
    const requests: string[] = [];
    const provider = new JuliangProvider({
        environment: { JULIANG_ENABLED: 'true' },
        fetch: async (url, options) => {
            assert.equal(options?.redirect, 'error');
            requests.push(String(url));
            return requests.length === 1
                ? Response.json(catalog)
                : new Response(playerDocument(3));
        }
    });
    assert.equal(provider.enabled, true);
    const result = await provider.getTVSources(episode);
    assert.deepEqual(requests, [
        `https://api.juliang.live/api/provide/vod?ac=detail&ids=${identity}`,
        playerUrl
    ]);
    assertProviderResultContract(result, {
        providerId: 'juliang',
        allowedTypes: ['hls']
    });
    assert.equal(result.sources.length, 1);
    const proxy = new URL(result.sources[0]!.url, 'https://cinepro.test');
    assert.deepEqual(JSON.parse(proxy.searchParams.get('data')!), {
        url: manifest,
        headers: { Accept: '*/*', Referer: 'https://jimaoys95.com/' }
    });
});

test('ignores unmapped series and rejects a player for a different episode', async () => {
    const responses = [Response.json(catalog), new Response(playerDocument(2))];
    const provider = new JuliangProvider({
        environment: {},
        fetch: async () => responses.shift()!
    });
    assert.equal(provider.enabled, false);
    assert.deepEqual(
        (await provider.getTVSources({ ...episode, tmdbId: '96885' })).sources,
        []
    );
    assert.equal(responses.length, 2);
    const result = await provider.getTVSources(episode);
    assert.deepEqual(result.sources, []);
    assert.match(result.diagnostics[0]!.message, /no matching HLS/);
});
