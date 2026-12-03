import type { Source, Subtitle } from '@omss/framework';

/** Keep captions with the video returned by the same resolver response. */
export function withSourceSubtitles<T extends Source>(
    source: T,
    subtitles: Subtitle[]
): T & { subtitles?: Subtitle[] } {
    return subtitles.length ? { ...source, subtitles } : source;
}
