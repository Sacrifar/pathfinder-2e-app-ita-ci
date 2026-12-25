import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    buildShortShareUrl, findShortShareId, generateShortShareId, isShortShareId, removeSharePayloadFromUrl,
    subscribeToShareLinks, SHORT_SHARE_ID_LENGTH,
} from './shareLink';

afterEach(() => { vi.unstubAllGlobals(); });

describe('short share id', () => {
    it('has the default length, base62 characters only and passes the validator', () => {
        for (let i = 0; i < 200; i++) {
            const id = generateShortShareId();
            expect(id).toHaveLength(SHORT_SHARE_ID_LENGTH);
            expect(id).toMatch(/^[A-Za-z0-9]+$/);
            expect(isShortShareId(id)).toBe(true);
        }
    });

    it('is random: 1000 ids are all different', () => {
        expect(new Set(Array.from({ length: 1000 }, () => generateShortShareId())).size).toBe(1000);
    });

    it('uses every base62 character over many samples and honours a custom length', () => {
        const seen = new Set<string>();
        for (let i = 0; i < 400; i++) for (const ch of generateShortShareId(12)) seen.add(ch);
        expect(seen.size).toBe(62);
        expect(generateShortShareId(8)).toHaveLength(8);
    });

    it('rejects malformed ids', () => {
        for (const bad of ['', 'short', 'x'.repeat(13), 'abc-def-ghij', 'abc def ghi', 'abcdefgh!', null, undefined, 12345678]) {
            expect(isShortShareId(bad)).toBe(false);
        }
        expect(isShortShareId('abcDEF1234')).toBe(true);
    });
});

describe('short share link in the URL', () => {
    it('builds `<origin>/#s=<id>`', () => {
        vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
        expect(buildShortShareUrl('abcDEF1234')).toBe('https://example.test/#s=abcDEF1234');
    });

    it('findShortShareId reads a valid id from the fragment only', () => {
        expect(findShortShareId({ hash: '#s=abcDEF1234', search: '' })).toBe('abcDEF1234');
        expect(findShortShareId({ hash: '#keep=1&s=abcDEF1234', search: '' })).toBe('abcDEF1234');
        expect(findShortShareId({ hash: '', search: '?s=abcDEF1234' })).toBeNull();
        expect(findShortShareId({ hash: '#s=bad', search: '' })).toBeNull();
        expect(findShortShareId({ hash: '#s=../../etc', search: '' })).toBeNull();
        expect(findShortShareId({ hash: '#share=v1.abc', search: '' })).toBeNull();
    });

    it('removeSharePayloadFromUrl drops the short id and keeps the rest', () => {
        const replaceState = vi.fn();
        vi.stubGlobal('window', { location: { href: 'https://example.test/sheet/a?x=1#s=abcDEF1234&keep=2' }, history: { state: null, replaceState } });
        removeSharePayloadFromUrl();
        expect(replaceState).toHaveBeenCalledWith(null, '', '/sheet/a?x=1#keep=2');
    });

    it('removeSharePayloadFromUrl does not touch a ?s= query parameter', () => {
        const replaceState = vi.fn();
        vi.stubGlobal('window', { location: { href: 'https://example.test/browse?s=goblin#s=abcDEF1234' }, history: { state: null, replaceState } });
        removeSharePayloadFromUrl();
        expect(replaceState).toHaveBeenCalledWith(null, '', '/browse?s=goblin');
    });
});

describe('subscribeToShareLinks with short links', () => {
    function fakeWindow(hash = '') {
        const target = new EventTarget();
        return {
            location: { hash, search: '' },
            addEventListener: (type: string, fn: () => void) => target.addEventListener(type, fn),
            removeEventListener: (type: string, fn: () => void) => target.removeEventListener(type, fn),
            fire: (type: string) => target.dispatchEvent(new Event(type)),
        };
    }

    it('reports the short id at mount and on a later hashchange, never as a payload', () => {
        const win = fakeWindow('#s=abcDEF1234');
        const payloads: string[] = [];
        const ids: string[] = [];
        subscribeToShareLinks(p => payloads.push(p), win, id => ids.push(id));
        expect(ids).toEqual(['abcDEF1234']);
        win.location.hash = '#s=zzzzzzzz99';
        win.fire('hashchange');
        expect(ids).toEqual(['abcDEF1234', 'zzzzzzzz99']);
        expect(payloads).toEqual([]);
    });

    it('without a short-id handler a short link is ignored (old callers)', () => {
        const win = fakeWindow('#s=abcDEF1234');
        const payloads: string[] = [];
        subscribeToShareLinks(p => payloads.push(p), win);
        expect(payloads).toEqual([]);
    });

    it('a long payload wins over a short id in the same fragment', () => {
        const win = fakeWindow('#share=v1.abc&s=abcDEF1234');
        const payloads: string[] = [];
        const ids: string[] = [];
        subscribeToShareLinks(p => payloads.push(p), win, id => ids.push(id));
        expect(payloads).toEqual(['v1.abc']);
        expect(ids).toEqual([]);
    });
});
