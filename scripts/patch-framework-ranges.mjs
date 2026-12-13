import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const known = new Set([
    'fda715cf5e8c64cd6ecb38976d8b31146b9f3e3741e5b2b09665fd666d14b321',
    '6dff12989f807652d38632bee8e013529d8a6e557de2dc53adf126988358933e'
]);
const original = `        const rangeHeader = proxyData.headers?.['range'] ?? proxyData.headers?.['Range'];
        const headers = {
            ...(proxyData.headers ?? {}),
            ...(rangeHeader ? { Range: rangeHeader } : {}),
        };`;
const replacement = `        // Saucy: normalize Range once; Fetch otherwise joins case-variant keys.
        const suppliedHeaders = proxyData.headers ?? {};
        const rangeHeader = suppliedHeaders['range'] ?? suppliedHeaders['Range'] ?? Object.entries(suppliedHeaders).find(([key]) => key.toLowerCase() === 'range')?.[1];
        const headers = Object.fromEntries(Object.entries(suppliedHeaders).filter(([key]) => key.toLowerCase() !== 'range'));
        if (rangeHeader) headers.Range = rangeHeader;`;
const decoderOriginal = `            const decoded = decodeURIComponent(encodedData);`;
const decoderReplacement = `            // Source validation reads JSON from URLSearchParams, which already decoded it.
            const decoded = encodedData.trimStart().startsWith('{') ? encodedData : decodeURIComponent(encodedData);`;
const mediaBodyOriginal = `        const contentType = response.headers.get('content-type') ?? '';
        let responseData = Buffer.from(await response.arrayBuffer());`;
const mediaBodyReplacement = `        // A denied transport is not a malformed PNG-wrapped segment.
        if (proxyData.responseTransform === 'strip-png-ts-prefix' && !response.ok) {
            await response.body?.cancel().catch(() => {});
            throw new OMSSError('INTERNAL_ERROR', 'Upstream media request failed', response.status, { reason: 'upstream_http_error' });
        }
${mediaBodyOriginal}`;
const sha = (s) => createHash('sha256').update(s).digest('hex');
export function patchFrameworkRanges(source) {
    const unmodified = source
        .replace(replacement, original)
        .replace(decoderReplacement, decoderOriginal)
        .replace(mediaBodyReplacement, mediaBodyOriginal);
    if (
        known.has(sha(unmodified)) &&
        unmodified.split(original).length === 2 &&
        unmodified.split(decoderOriginal).length === 2 &&
        unmodified.split(mediaBodyOriginal).length === 2
    )
        return unmodified
            .replace(original, replacement)
            .replace(decoderOriginal, decoderReplacement)
            .replace(mediaBodyOriginal, mediaBodyReplacement);
    throw new Error(
        'Unrecognized pinned framework proxy bytes; compatibility overlay refused'
    );
}
const controllerDigest =
    '26d5b1ee5e552d9b601d8bf4e87274d3af7ec1d4dd685e43600d3a1a8042eb7b';
const controllerOriginal = `            const decoded = decodeURIComponent(data);
            proxyDataRaw = JSON.parse(decoded);`;
const controllerReplacement = `            // The HTTP query parser already decoded JSON. Decode only a
            // still-encoded payload, preserving percent escapes inside URLs.
            const decoded = data.trimStart().startsWith('{') ? data : decodeURIComponent(data);
            proxyDataRaw = JSON.parse(decoded);`;

export function patchFrameworkProxyController(source) {
    if (
        sha(source) === controllerDigest &&
        source.split(controllerOriginal).length === 2
    )
        return source.replace(controllerOriginal, controllerReplacement);
    if (
        source.split(controllerReplacement).length === 2 &&
        sha(source.replace(controllerReplacement, controllerOriginal)) ===
            controllerDigest
    )
        return source;
    throw new Error(
        'Unrecognized pinned framework controller bytes; proxy overlay refused'
    );
}

if (
    process.argv[1] &&
    import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
    const target = resolve(
        'node_modules/@omss/framework/dist/services/proxy.service.js'
    );
    const source = await readFile(target, 'utf8');
    const patched = patchFrameworkRanges(source);
    if (patched !== source) await writeFile(target, patched);
    const controller = resolve(
        'node_modules/@omss/framework/dist/controllers/proxy.controller.js'
    );
    const originalController = await readFile(controller, 'utf8');
    const patchedController = patchFrameworkProxyController(originalController);
    if (patchedController !== originalController)
        await writeFile(controller, patchedController);
    console.log('Pinned framework Range and proxy URL compatibility verified.');
}
