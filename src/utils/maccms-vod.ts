import { BaseProvider } from '@omss/framework';
import type {
    ProviderCapabilities,
    ProviderMediaObject,
    ProviderResult
} from '@omss/framework';

export type CatalogEntry = {
    id: number;
    title: string;
    year: string;
    movieLabel?: string;
};

type Catalog = {
    url: string;
    player: string;
    origins: readonly string[];
    entries: ReadonlyMap<string, CatalogEntry>;
    episodeLabelPattern?: RegExp;
};

function extractPlaylist(
    data: unknown,
    entry: CatalogEntry,
    player: string,
    episode: number | undefined,
    episodeLabelPattern = /^第(\d{1,4})集(?:完结)?$/
) {
    if (
        !data ||
        typeof data !== 'object' ||
        !('list' in data) ||
        !Array.isArray(data.list) ||
        data.list.length !== 1
    )
        return;

    const row = data.list[0];
    if (
        !row ||
        row.vod_id !== entry.id ||
        row.vod_name !== entry.title ||
        row.vod_year !== entry.year ||
        typeof row.vod_play_from !== 'string' ||
        typeof row.vod_play_url !== 'string'
    )
        return;

    const players = row.vod_play_from.split('$$$');
    const playlists = row.vod_play_url.split('$$$');
    const index = players.indexOf(player);
    if (
        index < 0 ||
        index !== players.lastIndexOf(player) ||
        players.length !== playlists.length
    )
        return;

    const matches = [];
    for (const item of playlists[index].split('#')) {
        const separator = item.indexOf('$');
        if (separator < 0) continue;
        const label = item.slice(0, separator).trim();
        const episodeNumber = episodeLabelPattern.exec(label);
        const matched =
            episode === undefined
                ? label === entry.movieLabel
                : episodeNumber !== null &&
                  Number(episodeNumber[1]) === episode;
        if (matched) matches.push(item.slice(separator + 1).trim());
    }
    if (matches.length !== 1) return;
    return {
        url: URL.parse(matches[0]),
        englishAudio: row.vod_lang === '英语'
    };
}

export abstract class MacCmsVodProvider extends BaseProvider {
    readonly HEADERS = { Accept: '*/*' };
    readonly capabilities: ProviderCapabilities = {
        supportedContentTypes: ['movies', 'tv']
    };

    constructor(
        private readonly catalog: Catalog,
        private readonly fetchImpl: typeof fetch
    ) {
        super();
    }

    getMovieSources({ tmdbId }: ProviderMediaObject): Promise<ProviderResult> {
        return this.resolve(`movie:${tmdbId}`);
    }

    getTVSources({
        tmdbId,
        s,
        e
    }: ProviderMediaObject): Promise<ProviderResult> {
        if (typeof e !== 'number' || !Number.isInteger(e) || e < 1 || e > 9999)
            return Promise.resolve(this.empty());
        return this.resolve(`tv:${tmdbId}:${s}`, e);
    }

    private async resolve(
        key: string,
        episode?: number
    ): Promise<ProviderResult> {
        const entry = this.catalog.entries.get(key);
        if (!entry) return this.empty();

        try {
            const endpoint = new URL(this.catalog.url);
            endpoint.search = new URLSearchParams({
                ac: 'detail',
                ids: String(entry.id)
            }).toString();
            const response = await this.fetchImpl(endpoint.href, {
                headers: { Accept: 'application/json' },
                redirect: 'error',
                signal: AbortSignal.timeout(7_000)
            });
            if (!response.ok)
                return this.empty(`catalog returned HTTP ${response.status}`);

            const playlist = extractPlaylist(
                await response.json(),
                entry,
                this.catalog.player,
                episode,
                this.catalog.episodeLabelPattern
            );
            const url = playlist?.url;
            if (
                !playlist ||
                !url ||
                !this.catalog.origins.includes(url.origin) ||
                url.username ||
                url.password ||
                url.hash ||
                !url.pathname.endsWith('.m3u8')
            )
                return this.empty('no matching HLS playlist');

            return {
                sources: [
                    {
                        url: this.createProxyUrl(url.href, this.HEADERS),
                        type: 'hls',
                        quality: 'Auto',
                        audioTracks: [
                            playlist.englishAudio
                                ? { language: 'en', label: 'English' }
                                : { language: 'und', label: 'Unknown audio' }
                        ],
                        provider: { id: this.id, name: this.name }
                    }
                ],
                subtitles: [],
                diagnostics: []
            };
        } catch {
            return this.empty('catalog lookup failed');
        }
    }

    private empty(message?: string): ProviderResult {
        return {
            sources: [],
            subtitles: [],
            diagnostics: message
                ? [
                      {
                          code: 'PROVIDER_ERROR',
                          message: `${this.name}: ${message}`,
                          field: '',
                          severity: 'error'
                      }
                  ]
                : []
        };
    }
}
