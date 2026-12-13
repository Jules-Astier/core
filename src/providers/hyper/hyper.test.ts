import assert from 'node:assert/strict';
import test from 'node:test';
import type { ProviderMediaObject } from '@omss/framework';
import { HyperProvider } from './hyper.js';

const episode = {
    type: 'tv',
    tmdbId: '67198',
    imdbId: 'tt5171438',
    title: 'Star Trek: Discovery',
    releaseYear: '2017',
    s: 1,
    e: 3
} satisfies ProviderMediaObject;
const fixtureUrl =
    'https://bcdnxw.hakunaymatata.com/resource/' +
    '0123456789abcdef0123456789abcdef.mp4?sign=fixture';

test('resolves the public 720p episode and uses the CinePro MP4 proxy', async () => {
    const provider = new HyperProvider({
        environment: { HYPER_ENABLED: 'true' },
        fetch: async (url, options) => {
            assert.equal(
                url,
                'https://hyper.stravo.site/local:org/stream/series/tt5171438:1:3.json'
            );
            assert.equal(options?.redirect, 'error');
            return Response.json({
                streams: [
                    {
                        externalUrl: 'https://example.test/upgrade',
                        title: '720P [MP4]'
                    },
                    {
                        url: fixtureUrl.replace(
                            'bcdnxw.hakunaymatata.com',
                            '127.0.0.1'
                        ),
                        title: '720P [MP4]'
                    },
                    { url: fixtureUrl, title: '720P • Original Audio [MP4]' }
                ]
            });
        }
    });
    assert.equal(provider.enabled, true);
    const { sources, diagnostics } = await provider.getTVSources(episode);
    assert.deepEqual(diagnostics, []);
    assert.equal(sources.length, 1);
    assert.equal(sources[0]?.type, 'mp4');
    assert.equal(sources[0]?.provider.id, 'hyper');
    const proxy = new URL(sources[0]!.url, 'https://cinepro.test');
    assert.equal(proxy.pathname, '/v1/proxy');
    assert.deepEqual(JSON.parse(proxy.searchParams.get('data')!), {
        url: fixtureUrl,
        headers: { Accept: '*/*', Referer: 'https://mzfi.me/' }
    });
});

test('returns an empty result for missing IDs, HTTP failures and unsupported formats', async () => {
    const responses = [
        new Response(null, { status: 403 }),
        Response.json({ streams: null }),
        Response.json({ streams: [{ url: fixtureUrl, title: '1080P [DASH]' }] })
    ];
    const provider = new HyperProvider({
        environment: {},
        fetch: async () => responses.shift()!
    });
    assert.equal(provider.enabled, false);
    assert.match(
        (await provider.getTVSources({ ...episode, imdbId: '' }))
            .diagnostics[0]!.message,
        /IMDb/
    );
    for (const reason of [
        /HTTP 403/,
        /invalid stream response/,
        /no supported public MP4/
    ]) {
        const result = await provider.getTVSources(episode);
        assert.deepEqual(result.sources, []);
        assert.match(result.diagnostics[0]!.message, reason);
    }
});
