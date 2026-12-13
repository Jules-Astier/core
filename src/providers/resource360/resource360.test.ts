import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { Resource360Provider } from './resource360.js';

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

const movie = {
    type: 'movie',
    tmdbId: '566525',
    imdbId: 'tt9376612',
    title: 'Shang-Chi and the Legend of the Ten Rings',
    releaseYear: '2021'
} satisfies ProviderMediaObject;

test('resolves the reviewed film edition and ignores its trailer', async () => {
    const title = '尚气与十环传奇中英字幕';
    const playlist = 'https://vod.guoluche.com/fixture/master.m3u8';
    const provider = new Resource360Provider({
        environment: { RESOURCE360_ENABLED: 'true' },
        fetch: async (url) => {
            assert.equal(
                url,
                'https://360zyzz.com/api.php/provide/vod?ac=detail&ids=20937'
            );
            return Response.json({
                list: [
                    {
                        vod_id: 20937,
                        vod_name: title,
                        vod_year: '2021',
                        vod_lang: '英语,汉语普通话',
                        vod_play_from: '360zy',
                        vod_play_url: `预告$https://vod.guoluche.com/fixture/trailer.m3u8#${title}$${playlist}`
                    }
                ]
            });
        }
    });
    assert.equal(provider.enabled, true);
    const result = await provider.getMovieSources(movie);
    assertProviderResultContract(result, {
        providerId: 'resource360',
        allowedTypes: ['hls']
    });
    assert.deepEqual(result.sources[0]?.audioTracks, [
        { language: 'und', label: 'Unknown audio' }
    ]);
    const proxy = new URL(result.sources[0]!.url, 'http://cinepro.test');
    assert.equal(JSON.parse(proxy.searchParams.get('data')!).url, playlist);
});

test('fails safely when the catalog response is malformed', async () => {
    const provider = new Resource360Provider({
        environment: {},
        fetch: async () => Response.json({ list: null })
    });
    assert.equal(provider.enabled, false);
    const result = await provider.getMovieSources(movie);
    assert.deepEqual(result.sources, []);
    assert.match(result.diagnostics[0]!.message, /no matching HLS/);
});
