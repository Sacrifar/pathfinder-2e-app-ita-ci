import { afterEach, describe, expect, it, vi } from 'vitest';
import thandrin from './__fixtures__/char-barbarian-L20.json';
import taren from './__fixtures__/char-kineticist-L5.json';
import taren20 from './__fixtures__/char-kineticist-L20.json';
import bard from './__fixtures__/char-bard-L20.json';
import horatio from './__fixtures__/char-investigator-L20.json';
import ertigre from './__fixtures__/char-fighter-L20.json';
import kertas from './__fixtures__/char-rogue-L20.json';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { sameCharacterContent } from './characterStorage';
import { createEmptyCharacter, migrateCharacter } from '../types';
import {
    ShareLinkError, buildShareLink, decodeSharePayload, encodeSharePayload, findSharePayload,
    removeSharePayloadFromUrl, subscribeToShareLinks, toShareableCharacter, SHARE_URL_WARN_LENGTH,
} from './shareLink';

afterEach(() => { vi.unstubAllGlobals(); });

/** What the sheet does when a stored character is opened (CharacterSheetPage.prepareStoredCharacter, minus feat-id migrations). */
function openLikeSheet(stored: any) {
    const migrated = migrateCharacter(stored);
    migrated.saves = { fortitude: 'trained', reflex: 'trained', will: 'trained' };
    migrated.perception = 'trained';
    return recalculateCharacter(initializeSpellcastingForClass(migrated));
}

const FIXTURES: Array<[string, unknown]> = [
    ['Thandrin', thandrin], ['Taren', taren], ['Taren 20', taren20], ['Kobold Bard', bard],
    ['Horatio', horatio], ['ErTigre', ertigre], ['Kertas', kertas],
];

const loadFixture = (fx: unknown) => migrateCharacter(structuredClone(fx) as Parameters<typeof migrateCharacter>[0]);

const legacyEncode = (c: unknown) => btoa(encodeURIComponent(JSON.stringify(c)));
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('share link round trip', () => {
    it('il link e la lettura del vecchio formato non portano le ricevute del venditore', async () => {
        const original = { ...loadFixture(thandrin), receivedSessionGiftIds: ['coin_sale'] };
        expect.soft(await decodeSharePayload(legacyEncode(original))).not.toHaveProperty('receivedSessionGiftIds');
        expect(toShareableCharacter(original).receivedSessionGiftIds).toBeUndefined();
    });
    it('la vendita in sospeso resta privata anche importando un vecchio link', async () => {
        const original = { ...loadFixture(thandrin), pendingSale: {
            saleId: 'vendita-1', code: 'TAVOLO01', fromUid: 'io', fromName: 'Thandrin',
            lines: [{ key: 'corda', label: 'Corda', quantity: 1 }],
            shares: [{ uid: 'kyra', name: 'Kyra', copper: 12 }], sellerCp: 13, totalCp: 25,
        } };
        expect.soft(await decodeSharePayload(legacyEncode(original))).not.toHaveProperty('pendingSale');
        expect(toShareableCharacter(original).pendingSale).toBeUndefined();
    });
    it.each(FIXTURES)('%s: the fixture character is equivalent after recalculation', async (_name, fx) => {
        const original = recalculateCharacter(initializeSpellcastingForClass(loadFixture(fx)));
        const payload = await encodeSharePayload(original);
        expect(payload.startsWith('v1.')).toBe(true);
        expect(payload).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
        const decoded = await decodeSharePayload(payload);
        expect(decoded.id).toBe(original.id);
        expect(sameCharacterContent(openLikeSheet(decoded), openLikeSheet(original))).toBe(true);
        // and the stored form itself survives: nothing the user typed is dropped
        expect(sameCharacterContent(decoded, migrateCharacter(original))).toBe(true);
    });

    it('is much shorter than the legacy link', async () => {
        const original = recalculateCharacter(initializeSpellcastingForClass(loadFixture(horatio)));
        const legacy = legacyEncode(original).length;
        const now = (await encodeSharePayload(original)).length;
        expect(now).toBeLessThan(legacy / 3);
    });

    it('does not serialise fields equal to the empty character, and keeps the id', () => {
        const empty = createEmptyCharacter();
        empty.name = 'Solo';
        const reduced = toShareableCharacter(empty);
        expect(reduced.id).toBe(empty.id);
        expect(reduced.name).toBe('Solo');
        expect(reduced.feats).toBeUndefined();
        expect(JSON.stringify(reduced).length).toBeLessThan(JSON.stringify(empty).length / 2);
    });

    it('drops an uploaded portrait (data URL) from the shared character, keeps an http(s) link, never mutates the original', () => {
        const withData = createEmptyCharacter();
        withData.name = 'Ritratto';
        withData.biography = { ...withData.biography, appearance: 'Alto', avatarUrl: 'data:image/webp;base64,AAAA' };
        const sharedData = toShareableCharacter(withData);
        const bioData = sharedData.biography as { avatarUrl?: string; appearance?: string };
        expect(bioData.avatarUrl).toBeUndefined();
        expect(bioData.appearance).toBe('Alto');
        expect(withData.biography?.avatarUrl).toBe('data:image/webp;base64,AAAA');

        const withLink = createEmptyCharacter();
        withLink.name = 'Link';
        withLink.biography = { ...withLink.biography, avatarUrl: 'https://example.test/pg.png' };
        const sharedLink = toShareableCharacter(withLink);
        expect((sharedLink.biography as { avatarUrl?: string }).avatarUrl).toBe('https://example.test/pg.png');
    });

    it('keeps the starting gold: currency is never reduced to "missing" (migrateCharacter reads a missing coin as 0)', async () => {
        const c = createEmptyCharacter();
        c.currency = { ...createEmptyCharacter().currency };
        const decoded = await decodeSharePayload(await encodeSharePayload(c));
        expect(decoded.currency).toEqual(c.currency);
    });

    it('a simple level 1 link stays short', async () => {
        const c = createEmptyCharacter();
        c.name = 'Novizio';
        const result = await buildShareLink(c).catch(() => null);
        expect(result).toBeNull(); // no window in the node environment: covered with a stub below
        vi.stubGlobal('window', { location: { origin: 'https://example.test', pathname: '/sheet/x' } });
        const link = await buildShareLink(c);
        expect(link.url.startsWith('https://example.test/#share=v1.')).toBe(true);
        expect(link.length).toBeLessThan(SHARE_URL_WARN_LENGTH);
        expect(link.tooLong).toBe(false);
    });
});

describe('formats and compatibility', () => {
    it('still imports legacy ?share= links (btoa(encodeURIComponent(json)))', async () => {
        const c = createEmptyCharacter();
        c.name = 'Vecchio àèì';
        c.level = 4;
        const decoded = await decodeSharePayload(legacyEncode(c));
        expect(decoded.name).toBe('Vecchio àèì');
        expect(decoded.level).toBe(4);
        expect(decoded.id).toBe(c.id);
    });

    it('legacy payload read from a query string ("+" arrives as a space)', async () => {
        const c = createEmptyCharacter();
        c.name = '?>?>?>'; // base64 of this text contains "+" / "/"
        const encoded = legacyEncode(c);
        const fromQuery = findSharePayload({ hash: '', search: `?share=${encoded}` });
        expect(fromQuery).not.toBeNull();
        expect((await decodeSharePayload(fromQuery!)).name).toBe('?>?>?>');
    });

    it('uncompressed v0 payload (browsers without CompressionStream) round-trips', async () => {
        vi.stubGlobal('CompressionStream', undefined);
        const c = createEmptyCharacter();
        c.name = 'Senza compressione';
        const payload = await encodeSharePayload(c);
        expect(payload.startsWith('v0.')).toBe(true);
        expect((await decodeSharePayload(payload)).name).toBe('Senza compressione');
    });

    it('a compressed link opened without DecompressionStream reports "unsupported"', async () => {
        const payload = await encodeSharePayload(createEmptyCharacter());
        vi.stubGlobal('DecompressionStream', undefined);
        await expect(decodeSharePayload(payload)).rejects.toMatchObject({ code: 'unsupported' });
    });

    it('finds the payload in the fragment first, then in the query', () => {
        expect(findSharePayload({ hash: '#share=v1.abc', search: '' })).toBe('v1.abc');
        expect(findSharePayload({ hash: '#share=v1.abc', search: '?share=old' })).toBe('v1.abc');
        expect(findSharePayload({ hash: '', search: '?share=old' })).toBe('old');
        expect(findSharePayload({ hash: '#other=1', search: '?x=1' })).toBeNull();
        expect(findSharePayload({ hash: '', search: '' })).toBeNull();
    });
});

describe('malformed and hostile payloads', () => {
    const rejects = async (payload: string, code: string) => {
        const error = await decodeSharePayload(payload).then(() => null, (e: unknown) => e);
        expect(error).toBeInstanceOf(ShareLinkError);
        expect((error as ShareLinkError).code).toBe(code);
    };

    it.each(['', 'v1.', 'v1.@@@', 'v1.AAAA', 'v0.AAAA', 'v0.!!', 'not base64 at all', '%%%'])('rejects %j as invalid', async (payload) => {
        await rejects(payload, 'invalid');
    });

    it('rejects valid JSON that is not a character', async () => {
        await rejects(legacyEncode([1, 2, 3]), 'invalid');
        await rejects(legacyEncode('hello'), 'invalid');
        await rejects(legacyEncode({ foo: 'bar' }), 'invalid');
        await rejects(legacyEncode(null), 'invalid');
    });

    it('rejects an oversized URL payload', async () => {
        await rejects(`v1.${'A'.repeat(500_000)}`, 'too-large');
    });

    it('rejects a decompression bomb without inflating it', async () => {
        const zeros = new Uint8Array(20 * 1024 * 1024);
        const stream = new Blob([zeros]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        const packed = new Uint8Array(await new Response(stream).arrayBuffer());
        expect(packed.length).toBeLessThan(400_000);
        await rejects(`v1.${b64url(packed)}`, 'too-large');
    });

    it('does not pollute Object.prototype through a __proto__ key', async () => {
        const payload = legacyEncode({ name: 'x', level: 1, classId: 'c' }).length && btoa(encodeURIComponent(
            '{"name":"x","level":1,"__proto__":{"polluted":true},"hitPoints":{"__proto__":{"polluted":true}}}'));
        await decodeSharePayload(payload as string);
        expect(({} as any).polluted).toBeUndefined();
    });

    it('keeps HTML as inert text in the name (React escapes it on render)', async () => {
        const c = createEmptyCharacter();
        c.name = '<img src=x onerror=alert(1)>';
        const decoded = await decodeSharePayload(await encodeSharePayload(c));
        expect(decoded.name).toBe('<img src=x onerror=alert(1)>');
        expect(typeof decoded.name).toBe('string');
    });
});

describe('removeSharePayloadFromUrl', () => {
    it('drops the share parameter from fragment and query and keeps the rest', () => {
        const replaceState = vi.fn();
        const loc = { href: 'https://example.test/sheet/a?share=old&x=1#share=v1.abc&keep=2' };
        vi.stubGlobal('window', { location: loc, history: { state: null, replaceState } });
        removeSharePayloadFromUrl();
        expect(replaceState).toHaveBeenCalledWith(null, '', '/sheet/a?x=1#keep=2');
    });

    it('leaves a clean path when nothing else remains', () => {
        const replaceState = vi.fn();
        vi.stubGlobal('window', { location: { href: 'https://example.test/#share=v1.abc' }, history: { state: null, replaceState } });
        removeSharePayloadFromUrl();
        expect(replaceState).toHaveBeenCalledWith(null, '', '/');
    });
});

describe('subscribeToShareLinks: window already open, only the fragment changes', () => {
    function fakeWindow(hash = '', search = '') {
        const target = new EventTarget();
        const win = {
            location: { hash, search },
            addEventListener: (type: string, fn: () => void) => target.addEventListener(type, fn),
            removeEventListener: (type: string, fn: () => void) => target.removeEventListener(type, fn),
            fire: (type: string) => target.dispatchEvent(new Event(type)),
        };
        return win;
    }

    it('reports the payload present at mount (link opened the app)', () => {
        const win = fakeWindow('#share=v1.abc');
        const seen: string[] = [];
        subscribeToShareLinks(p => seen.push(p), win);
        expect(seen).toEqual(['v1.abc']);
    });

    it('reports nothing at mount without a link, then picks up a later hash-only change (hashchange)', () => {
        const win = fakeWindow();
        const seen: string[] = [];
        subscribeToShareLinks(p => seen.push(p), win);
        expect(seen).toEqual([]);
        win.location.hash = '#share=v1.later';
        win.fire('hashchange');
        expect(seen).toEqual(['v1.later']);
    });

    it('also reacts to popstate (fragment navigation in the same document)', () => {
        const win = fakeWindow();
        const seen: string[] = [];
        subscribeToShareLinks(p => seen.push(p), win);
        win.location.hash = '#share=v1.pop';
        win.fire('popstate');
        expect(seen).toEqual(['v1.pop']);
    });

    it('ignores unrelated fragment changes and stops after unsubscribe', () => {
        const win = fakeWindow();
        const seen: string[] = [];
        const stop = subscribeToShareLinks(p => seen.push(p), win);
        win.location.hash = '#section-2';
        win.fire('hashchange');
        expect(seen).toEqual([]);
        stop();
        win.location.hash = '#share=v1.late';
        win.fire('hashchange');
        expect(seen).toEqual([]);
    });

    it('end to end: a real payload arriving through hashchange decodes to the character', async () => {
        const c = createEmptyCharacter();
        c.name = 'Già aperta';
        const win = fakeWindow();
        const decoded: Promise<unknown>[] = [];
        subscribeToShareLinks(p => decoded.push(decodeSharePayload(p)), win);
        win.location.hash = `#share=${await encodeSharePayload(c)}`;
        win.fire('hashchange');
        expect(decoded).toHaveLength(1);
        expect(await decoded[0]).toMatchObject({ name: 'Già aperta', id: c.id });
    });
});
