import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { MujiProvider } from './muji.js';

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

const episode = {
    type: 'tv',
    tmdbId: '63639',
    imdbId: 'tt3230854',
    title: 'The Expanse',
    releaseYear: '2015',
    s: 2,
    e: 1
} satisfies ProviderMediaObject;

test('resolves numeric episode labels in the exact Muji season', async () => {
    const manifest = 'https://mujizybf08.com/fixture/1.m3u8';
    const provider = new MujiProvider({
        environment: { MUJI_ENABLED: 'true' },
        fetch: async (url) => {
            assert.equal(
                url,
                'https://mujiziyuan00.com/api.php/provide/vod/?ac=detail&ids=41691'
            );
            return Response.json({
                list: [
                    {
                        vod_id: 41691,
                        vod_name: '苍穹浩瀚 第二季',
                        vod_year: '2017',
                        vod_play_from: 'mjzy',
                        vod_play_url: `10$https://mujizybf08.com/fixture/10.m3u8#01$${manifest}`
                    }
                ]
            });
        }
    });
    const result = await provider.getTVSources(episode);
    assertProviderResultContract(result, {
        providerId: 'muji',
        allowedTypes: ['hls']
    });
    const proxy = new URL(result.sources[0]!.url, 'https://cinepro.test');
    assert.equal(JSON.parse(proxy.searchParams.get('data')!).url, manifest);
});
