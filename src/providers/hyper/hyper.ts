import { BaseProvider } from '@omss/framework';
import type {
    ProviderCapabilities,
    ProviderMediaObject,
    ProviderResult
} from '@omss/framework';

const PROFILE_URL = 'https://hyper.stravo.site/local:org';
const MEDIA_ORIGIN = 'https://bcdnxw.hakunaymatata.com';
const MEDIA_HEADERS = { Accept: '*/*', Referer: 'https://mzfi.me/' };

export class HyperProvider extends BaseProvider {
    readonly id = 'hyper';
    readonly name = 'Hyper';
    readonly BASE_URL = PROFILE_URL;
    readonly HEADERS = MEDIA_HEADERS;
    readonly enabled: boolean;
    readonly capabilities: ProviderCapabilities = {
        supportedContentTypes: ['tv']
    };
    private readonly fetchImpl: typeof fetch;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super();
        this.fetchImpl = fetchImpl;
        this.enabled = environment.HYPER_ENABLED === 'true';
    }

    async getMovieSources(): Promise<ProviderResult> {
        return { sources: [], subtitles: [], diagnostics: [] };
    }

    async getTVSources(media: ProviderMediaObject): Promise<ProviderResult> {
        const { imdbId, s, e } = media;
        if (
            !/^tt\d{7,12}$/.test(imdbId ?? '') ||
            typeof s !== 'number' ||
            !Number.isInteger(s) ||
            s < 0 ||
            s > 99 ||
            typeof e !== 'number' ||
            !Number.isInteger(e) ||
            e < 1 ||
            e > 9999
        )
            return this.empty(
                'an IMDb series ID, season and episode are required'
            );

        try {
            const response = await this.fetchImpl(
                `${this.BASE_URL}/stream/series/${imdbId}:${s}:${e}.json`,
                {
                    headers: { Accept: 'application/json' },
                    redirect: 'error',
                    signal: AbortSignal.timeout(6_000)
                }
            );
            if (!response.ok)
                return this.empty(
                    `stream lookup returned HTTP ${response.status}`
                );

            const data: unknown = await response.json();
            if (
                !data ||
                typeof data !== 'object' ||
                !('streams' in data) ||
                !Array.isArray(data.streams)
            )
                return this.empty('invalid stream response');

            for (const item of data.streams) {
                if (
                    !item ||
                    typeof item.url !== 'string' ||
                    typeof item.title !== 'string' ||
                    !/\b720P\b.*\[MP4\]/i.test(item.title)
                )
                    continue;
                const url = URL.parse(item.url);
                if (
                    !url ||
                    url.origin !== MEDIA_ORIGIN ||
                    url.username ||
                    url.password ||
                    url.hash ||
                    !/^\/resource\/[a-f0-9]{32}\.mp4$/i.test(url.pathname)
                )
                    continue;

                return {
                    sources: [
                        {
                            url: this.createProxyUrl(url.href, this.HEADERS),
                            type: 'mp4',
                            quality: '720',
                            audioTracks: [
                                { label: 'Original', language: 'und' }
                            ],
                            provider: { id: this.id, name: this.name }
                        }
                    ],
                    subtitles: [],
                    diagnostics: []
                };
            }
            return this.empty('no supported public MP4 source');
        } catch {
            return this.empty('stream lookup failed');
        }
    }

    private empty(message: string): ProviderResult {
        return {
            sources: [],
            subtitles: [],
            diagnostics: [
                {
                    code: 'PROVIDER_ERROR',
                    message: `${this.name}: ${message}`,
                    field: '',
                    severity: 'error'
                }
            ]
        };
    }
}
