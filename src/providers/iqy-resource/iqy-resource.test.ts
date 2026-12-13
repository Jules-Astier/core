import assert from 'node:assert/strict';
import test from 'node:test';
import type {
    ProviderMediaObject,
    ProviderResult,
    SourceType
} from '@omss/framework';
import { IqyResourceProvider } from './iqy-resource.js';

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
    tmdbId: '248830',
    imdbId: '',
    title: 'Stick',
    releaseYear: '2025',
    s: 2,
    e: 1
} satisfies ProviderMediaObject;

test('validates the reviewed HTTPS endpoint and exact season', async () => {
    const manifest = 'https://play.ly166.com:65/fixture/index.m3u8';
    const provider = new IqyResourceProvider({
        environment: { IQYRESOURCE_ENABLED: 'true' },
        fetch: async (url) => {
            assert.equal(
                url,
                'https://iqiyizyapi.com/api.php/provide/vod?ac=detail&ids=87744'
            );
            return Response.json({
                list: [
                    {
                        vod_id: 87744,
                        vod_name: '一杆入魂第二季',
                        vod_year: '2026',
                        vod_play_from: 'iqym3u8',
                        vod_play_url: `第01集$${manifest}`
                    }
                ]
            });
        }
    });
    const result = await provider.getTVSources(episode);
    assertProviderResultContract(result, {
        providerId: 'iqyresource',
        allowedTypes: ['hls']
    });
    const proxy = new URL(result.sources[0]!.url, 'https://cinepro.test');
    assert.equal(JSON.parse(proxy.searchParams.get('data')!).url, manifest);
});
