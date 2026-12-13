import { BaseProvider } from '@omss/framework';
import type {
    ProviderCapabilities,
    ProviderMediaObject,
    ProviderResult
} from '@omss/framework';
import { load } from 'cheerio';

const CATALOG_ID = '629487868561129477';
const TITLE = '星际迷航：发现号';
const PLAYER_ORIGIN = 'https://jimaoys95.com';
const PLAYLIST_ORIGINS = new Set([
    'https://jimaoys83.com',
    'https://jimaoys81.com',
    'https://jimaoys79.com'
]);

function episodePage(
    data: unknown,
    season: number,
    episode: number
): URL | undefined {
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
        row.vod_name !== TITLE ||
        String(row.vod_year) !== '2017' ||
        typeof row.vod_play_from !== 'string' ||
        typeof row.vod_play_url !== 'string'
    )
        return;

    const players: string[] = row.vod_play_from.split('$$$');
    const groups: string[] = row.vod_play_url.split('$$$');
    const index = players.indexOf('jlplayer');
    if (
        index < 0 ||
        index !== players.lastIndexOf('jlplayer') ||
        players.length !== groups.length
    )
        return;

    const prefix = `第 ${season} 季 第 ${episode} 集$`;
    const entries = groups[index]
        .split('#')
        .filter((item) => item.startsWith(prefix));
    if (entries.length !== 1) return;
    const page = URL.parse(entries[0].slice(prefix.length));
    if (
        page?.origin === PLAYER_ORIGIN &&
        !page.username &&
        !page.password &&
        !page.search &&
        !page.hash &&
        /^\/s\/[A-Za-z0-9_-]+\/?$/.test(page.pathname)
    )
        return page;
}

function playlistUrls(html: string, season: number, episode: number): string[] {
    const config = load(html)('script#share-boot[type="application/json"]');
    if (config.length !== 1) return [];

    const boot = JSON.parse(config.text());
    if (
        !boot ||
        boot.contract !== 'emp.share-boot.v1' ||
        boot.watchEnabled !== true ||
        boot.contentId !== CATALOG_ID ||
        boot.contentTitle !== TITLE ||
        typeof boot.unit !== 'string' ||
        !Array.isArray(boot.navigation) ||
        !Array.isArray(boot.sources)
    )
        return [];

    const navigation: unknown[] = boot.navigation;
    const matches = navigation.filter(
        (item): item is Record<string, unknown> =>
            typeof item === 'object' &&
            item !== null &&
            'unitId' in item &&
            item.unitId === boot.unit
    );
    if (
        matches.length !== 1 ||
        matches[0].unitKind !== 'EPISODE' ||
        matches[0].seasonNumber !== season ||
        matches[0].episodeNumber !== episode
    )
        return [];

    const urls = new Set<string>();
    for (const source of boot.sources) {
        if (
            source?.targetKind !== 'HLS_MANIFEST' ||
            typeof source.url !== 'string'
        )
            continue;
        const url = URL.parse(source.url);
        if (
            url &&
            PLAYLIST_ORIGINS.has(url.origin) &&
            !url.username &&
            !url.password &&
            !url.hash &&
            url.pathname.endsWith('.m3u8')
        )
            urls.add(url.href);
    }
    return [...urls];
}

export class JuliangProvider extends BaseProvider {
    readonly id = 'juliang';
    readonly name = 'Juliang';
    readonly BASE_URL = 'https://api.juliang.live';
    readonly HEADERS = { Accept: '*/*', Referer: `${PLAYER_ORIGIN}/` };
    readonly capabilities: ProviderCapabilities = {
        supportedContentTypes: ['tv']
    };
    readonly enabled: boolean;
    private readonly fetchImpl: typeof fetch;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super();
        this.fetchImpl = fetchImpl;
        this.enabled = environment.JULIANG_ENABLED === 'true';
    }

    async getMovieSources(): Promise<ProviderResult> {
        return { sources: [], subtitles: [], diagnostics: [] };
    }

    async getTVSources({
        tmdbId,
        s,
        e
    }: ProviderMediaObject): Promise<ProviderResult> {
        if (
            tmdbId !== '67198' ||
            typeof s !== 'number' ||
            !Number.isInteger(s) ||
            s < 1 ||
            s > 5 ||
            typeof e !== 'number' ||
            !Number.isInteger(e) ||
            e < 1 ||
            e > 15
        )
            return { sources: [], subtitles: [], diagnostics: [] };

        try {
            const signal = AbortSignal.timeout(9_000);
            const response = await this.fetchImpl(
                `${this.BASE_URL}/api/provide/vod?ac=detail&ids=${CATALOG_ID}`,
                {
                    headers: { Accept: 'application/json' },
                    redirect: 'error',
                    signal
                }
            );
            if (!response.ok)
                return this.empty(`catalog returned HTTP ${response.status}`);

            const page = episodePage(await response.json(), s, e);
            if (!page) return this.empty('no matching catalog episode');

            const player = await this.fetchImpl(page.href, {
                headers: { Accept: 'text/html' },
                redirect: 'error',
                signal
            });
            if (!player.ok)
                return this.empty(`player returned HTTP ${player.status}`);

            const urls = playlistUrls(await player.text(), s, e);
            if (!urls.length) return this.empty('no matching HLS playlist');
            return {
                sources: urls.map((url) => ({
                    url: this.createProxyUrl(url, this.HEADERS),
                    type: 'hls',
                    quality: 'Auto',
                    audioTracks: [{ language: 'und', label: 'Unknown audio' }],
                    provider: { id: this.id, name: this.name }
                })),
                subtitles: [],
                diagnostics: []
            };
        } catch {
            return this.empty('catalog or player lookup failed');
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
