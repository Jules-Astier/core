import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { RuyiProvider } from './ruyi.js';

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

test('selects the HLS group for the reviewed Ruyi edition', async () => {
    const manifest = 'https://cdn1.ryplay1.com/fixture/index.m3u8';
    const provider = new RuyiProvider({
        environment: { RUYI_ENABLED: 'true' },
        fetch: async (url) => {
            assert.equal(
                url,
                'https://cj.rycjapi.com/api.php/provide/vod?ac=detail&ids=12964'
            );
            return Response.json({
                list: [
                    {
                        vod_id: 12964,
                        vod_name: '尚气与十环传奇',
                        vod_year: '2021',
                        vod_play_from: 'rym3u8$$$ruyi',
                        vod_play_url: `HD中字$${manifest}$$$HD中字$https://example.test/preview`
                    }
                ]
            });
        }
    });
    const result = await provider.getMovieSources(movie);
    assertProviderResultContract(result, {
        providerId: 'ruyi',
        allowedTypes: ['hls']
    });
    const proxy = new URL(result.sources[0]!.url, 'https://cinepro.test');
    assert.equal(JSON.parse(proxy.searchParams.get('data')!).url, manifest);
});
