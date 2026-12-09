import assert from 'node:assert/strict';
import test from 'node:test';
import { BaseProvider } from '@omss/framework';
import type { ProviderMediaObject, ProviderResult, SourceType } from '@omss/framework';
import { Movies321Provider } from './movies321.js';

const contractModulePath = '../../../test/support/provider-contract.js';
const { assertProviderResultContract } = (await import(contractModulePath)) as {
    assertProviderResultContract: (
        result: ProviderResult,
        options: { providerId: string; allowedTypes: readonly SourceType[] }
    ) => void;
};

const identity: ProviderMediaObject = {
    type: 'tv', tmdbId: '211288', imdbId: '', title: 'Fixture', releaseYear: '2024', s: 4, e: 9
};
const environment = { MOVIES321_ENABLED: 'true', CINEPRO_HEADLESSVIDX_BASE_URL: 'http://headlessvidx:3202' };
const playlistUrl = 'https://famashi.hybrows.workers.dev/fixture.m3u8?sig=fixture%2Bsig';

test('sends the exact episode and proxies the verified HLS URL', async () => {
    BaseProvider.setGlobalProxyConfig({ knownThirdPartyProxies: {}, streamPatterns: [] });
    const provider = new Movies321Provider({
        environment,
        fetch: async (input, init) => {
            assert.equal(String(input), 'http://headlessvidx:3202/public-player/321movies');
            assert.equal(init?.method, 'POST');
            assert.deepEqual(JSON.parse(String(init?.body)), { tmdbId: '211288', season: 4, episode: 9 });
            return Response.json({ status: 'resolved', playlistUrl });
        }
    });
    const result = await provider.getTVSources(identity);
    assert.equal(result.sources.length, 1);
    assertProviderResultContract(result, { providerId: '321movies', allowedTypes: ['hls'] });
    const proxied = new URL(result.sources[0].url);
    const proxyData = proxied.searchParams.get('data');
    assert.ok(proxyData);
    const relay = new URL(JSON.parse(proxyData).url);
    assert.equal(relay.pathname, '/public-player/321movies/media');
    assert.equal(relay.searchParams.get('url'), playlistUrl);
});

test('requires opt-in and rejects malformed, blocked, or foreign results', async () => {
    assert.equal(new Movies321Provider({ environment: {} }).enabled, false);
    for (const response of [
        () => Response.json({ status: 'blocked' }),
        () => Response.json({ status: 'resolved', playlistUrl: 'https://other.example/fixture.m3u8' }),
        () => new Response('not JSON')
    ]) {
        const provider = new Movies321Provider({ environment, fetch: async () => response() });
        const result = await provider.getTVSources(identity);
        assert.equal(result.sources.length, 0);
        assert.equal(result.diagnostics?.[0]?.code, 'PROVIDER_ERROR');
    }
});
