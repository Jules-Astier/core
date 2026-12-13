import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { MaoyanResourceProvider } from './maoyan-resource.js';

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

const movie = {
    type: 'movie',
    tmdbId: '566525',
    imdbId: 'tt9376612',
    title: 'Shang-Chi and the Legend of the Ten Rings',
    releaseYear: '2021'
} satisfies ProviderMediaObject;
const manifest = 'https://play.maoyanplay.top/fixture/master.m3u8';

test('uses the reviewed film edition and its full-length entry', async () => {
    const provider = new MaoyanResourceProvider({
        environment: { MAOYANRESOURCE_ENABLED: 'true' },
        fetch: async (url) => {
            assert.equal(
                url,
                'https://api.maoyanapi.top/api.php/provide/vod?ac=detail&ids=148011'
            );
            return Response.json({
                list: [
                    {
                        vod_id: 148011,
                        vod_name:
                            '尚气与十环传奇 Shang-Chi and the Legend of the Ten Rings',
                        vod_year: '2021',
                        vod_play_from: 'mym3u8',
                        vod_play_url: `预告$https://play.maoyanplay.top/fixture/trailer.m3u8#正片$${manifest}`
                    }
                ]
            });
        }
    });
    assert.equal(provider.enabled, true);
    const result = await provider.getMovieSources(movie);
    assertProviderResultContract(result, {
        providerId: 'maoyanresource',
        allowedTypes: ['hls']
    });
    const proxy = new URL(result.sources[0]!.url, 'https://cinepro.test');
    assert.equal(JSON.parse(proxy.searchParams.get('data')!).url, manifest);
});

test('reports an unavailable catalog without emitting a source', async () => {
    const provider = new MaoyanResourceProvider({
        environment: {},
        fetch: async () => new Response(null, { status: 502 })
    });
    assert.equal(provider.enabled, false);
    const result = await provider.getMovieSources(movie);
    assert.deepEqual(result.sources, []);
    assert.match(result.diagnostics[0]!.message, /HTTP 502/);
});
