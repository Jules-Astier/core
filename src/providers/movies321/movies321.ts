import { BaseProvider } from '@omss/framework';
import type { ProviderCapabilities, ProviderMediaObject, ProviderResult } from '@omss/framework';
import { parseHeadlessVidXOrigin } from '../headlessvidx-origin.js';

const PLAYER_PATH = '/public-player/321movies';
const MEDIA_PATH = `${PLAYER_PATH}/media`;
const MEDIA_ORIGIN = 'https://famashi.hybrows.workers.dev';
const HLS_ACCEPT = 'application/vnd.apple.mpegurl,application/x-mpegURL,*/*';
const MAX_RESPONSE_BYTES = 16 * 1024;

type Dependencies = { fetch?: typeof fetch; environment?: NodeJS.ProcessEnv };

export class Movies321Provider extends BaseProvider {
    readonly id = '321movies';
    readonly name = '321Movies';
    readonly BASE_URL = 'https://321movies.pro';
    readonly HEADERS = {};
    readonly capabilities: ProviderCapabilities = { supportedContentTypes: ['tv'] };
    readonly enabled: boolean;
    private readonly playerOrigin: URL | null;
    private readonly fetchImpl: typeof fetch;

    constructor(dependencies: Dependencies = {}) {
        super();
        const environment = dependencies.environment ?? process.env;
        this.playerOrigin = parseHeadlessVidXOrigin(environment.CINEPRO_HEADLESSVIDX_BASE_URL);
        this.enabled = environment.MOVIES321_ENABLED === 'true' && this.playerOrigin !== null;
        this.fetchImpl = dependencies.fetch ?? fetch;
    }

    async getMovieSources(): Promise<ProviderResult> {
        return { sources: [], subtitles: [], diagnostics: [] };
    }

    async getTVSources(media: ProviderMediaObject): Promise<ProviderResult> {
        const { tmdbId, s: season, e: episode } = media;
        const validNumber = (value: number | undefined): value is number =>
            value !== undefined && Number.isInteger(value) && value >= 1 && value <= 9999;
        if (media.type !== 'tv' || !/^[1-9]\d{0,9}$/.test(tmdbId) ||
            !validNumber(season) || !validNumber(episode)) return this.empty('invalid TV episode');
        if (!this.enabled || !this.playerOrigin) return this.empty('public player is disabled');

        try {
            const response = await this.fetchImpl(new URL(PLAYER_PATH, this.playerOrigin), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tmdbId, season, episode }),
                redirect: 'error',
                signal: AbortSignal.timeout(26_500)
            });
            const body = await this.readPlayerResponse(response);
            if (body.status !== 'resolved') {
                return this.empty(body.status === 'blocked' ? 'public player was blocked' : 'no verified HLS playlist');
            }

            const url = typeof body.playlistUrl === 'string' ? URL.parse(body.playlistUrl) : null;
            if (!url || url.origin !== MEDIA_ORIGIN || url.username || url.password ||
                url.hash || url.href.length > 8192) return this.empty('unexpected HLS origin');

            const relay = new URL(MEDIA_PATH, this.playerOrigin);
            relay.searchParams.set('url', url.href);
            return {
                sources: [{
                    url: BaseProvider.getProxyBaseUrl() +
                        this.createRelativeProxyUrl(relay.href, { Accept: HLS_ACCEPT }),
                    type: 'hls',
                    quality: 'Auto',
                    audioTracks: [{ language: 'und', label: 'Unknown audio' }],
                    provider: { id: this.id, name: this.name }
                }],
                subtitles: [],
                diagnostics: []
            };
        } catch {
            return this.empty('public player unavailable');
        }
    }

    private async readPlayerResponse(response: Response): Promise<{ status?: unknown; playlistUrl?: unknown }> {
        if (!response.ok || !response.body) {
            await response.body?.cancel();
            throw new Error('invalid public player response');
        }

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let length = 0;
        try {
            for (;;) {
                const { value, done } = await reader.read();
                if (done) break;
                length += value.byteLength;
                if (length > MAX_RESPONSE_BYTES) throw new Error('public player response too large');
                chunks.push(value);
            }
            return JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } finally {
            await reader.cancel().catch(() => undefined);
        }
    }

    private empty(reason: string): ProviderResult {
        return {
            sources: [],
            subtitles: [],
            diagnostics: [{ code: 'PROVIDER_ERROR', message: `${this.name}: ${reason}`, field: '', severity: 'error' }]
        };
    }
}
