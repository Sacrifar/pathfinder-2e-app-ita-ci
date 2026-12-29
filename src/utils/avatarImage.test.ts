import { describe, expect, it, vi } from 'vitest';
import {
    AVATAR_MAX_SIDE,
    AVATAR_WARN_BYTES,
    AvatarImageError,
    computeAvatarSize,
    dataUrlBytes,
    isDataImageUrl,
    isImageFile,
    resizeImageToDataUrl,
    uploadAvatar,
    type AvatarCanvas,
    type AvatarDeps,
} from './avatarImage';

function fakeDeps(width: number, height: number, outputs: string[]) {
    const draws: Array<{ w: number; h: number; background?: string }> = [];
    const toDataUrl = vi.fn((mime: string) => {
        const next = outputs.shift();
        return next ?? `data:${mime};base64,AAAA`;
    });
    const release = vi.fn();
    const canvas: AvatarCanvas = {
        width: 0,
        height: 0,
        draw: (_s, w, h, background) => {
            draws.push({ w, h, background });
            return true;
        },
        toDataUrl,
    };
    const createCanvas = vi.fn((w: number, h: number) => {
        canvas.width = w;
        canvas.height = h;
        return canvas;
    });
    const deps: AvatarDeps = {
        load: async () => ({ width, height, release }),
        createCanvas,
    };
    return { deps, draws, toDataUrl, release, createCanvas };
}

const png = (): Blob => new Blob(['x'], { type: 'image/png' });

describe('avatarImage', () => {
    it('computeAvatarSize: 2000x1000 diventa 512x256', () => {
        expect(computeAvatarSize(2000, 1000)).toEqual({ width: AVATAR_MAX_SIDE, height: 256 });
        expect(computeAvatarSize(1000, 2000)).toEqual({ width: 256, height: AVATAR_MAX_SIDE });
    });

    it('computeAvatarSize: un\'immagine piccola non viene ingrandita', () => {
        expect(computeAvatarSize(300, 200)).toEqual({ width: 300, height: 200 });
        expect(computeAvatarSize(0, 0)).toEqual({ width: 1, height: 1 });
    });

    it('isImageFile accetta solo image/*', () => {
        expect(isImageFile({ type: 'image/jpeg' })).toBe(true);
        expect(isImageFile({ type: 'application/pdf' })).toBe(false);
        expect(isImageFile({ type: '' })).toBe(false);
        expect(isImageFile(null)).toBe(false);
    });

    it('dataUrlBytes stima i byte del contenuto base64', () => {
        expect(dataUrlBytes('data:image/webp;base64,AAAA')).toBe(3);
        expect(dataUrlBytes('data:image/webp;base64,AAA=')).toBe(2);
        expect(dataUrlBytes('data:image/webp;base64,AA==')).toBe(1);
    });

    it('isDataImageUrl riconosce solo data URL di immagini', () => {
        expect(isDataImageUrl('data:image/png;base64,xx')).toBe(true);
        expect(isDataImageUrl('https://example.com/a.png')).toBe(false);
        expect(isDataImageUrl('')).toBe(false);
    });

    it('rifiuta un file che non è un\'immagine', async () => {
        const { deps, createCanvas } = fakeDeps(10, 10, []);
        await expect(resizeImageToDataUrl(new Blob(['x'], { type: 'text/plain' }), deps)).rejects.toMatchObject({
            code: 'not-image',
        });
        expect(createCanvas).not.toHaveBeenCalled();
    });

    it('ridimensiona 2000x1000 a 512x256 e restituisce un data URL WebP', async () => {
        const { deps, draws, release } = fakeDeps(2000, 1000, ['data:image/webp;base64,AAAA']);
        const result = await resizeImageToDataUrl(png(), deps);
        expect(draws).toEqual([{ w: 512, h: 256, background: undefined }]);
        expect(result).toMatchObject({ dataUrl: 'data:image/webp;base64,AAAA', width: 512, height: 256, tooLarge: false });
        expect(release).toHaveBeenCalled();
    });

    it('senza codifica WebP ripiega su JPEG con sfondo bianco', async () => {
        const { deps, draws, toDataUrl } = fakeDeps(800, 800, ['data:image/png;base64,AAAA', 'data:image/jpeg;base64,BBBB']);
        const result = await resizeImageToDataUrl(png(), deps);
        expect(toDataUrl).toHaveBeenCalledTimes(2);
        expect(draws[1].background).toBe('#ffffff');
        expect(result.dataUrl).toBe('data:image/jpeg;base64,BBBB');
    });

    it('avvisa (tooLarge) se il risultato supera la soglia', async () => {
        const big = 'data:image/webp;base64,' + 'A'.repeat(Math.ceil((AVATAR_WARN_BYTES * 4) / 3) + 8);
        const { deps } = fakeDeps(600, 600, [big]);
        const result = await resizeImageToDataUrl(png(), deps);
        expect(result.bytes).toBeGreaterThan(AVATAR_WARN_BYTES);
        expect(result.tooLarge).toBe(true);
    });

    it('uploadAvatar chiama onBiographyUpdate con avatarUrl data:image/… e tiene gli altri campi', async () => {
        const { deps } = fakeDeps(2000, 1000, ['data:image/webp;base64,AAAA']);
        const onUpdate = vi.fn();
        const outcome = await uploadAvatar(png(), { age: '30', avatarUrl: 'https://x/y.png' }, onUpdate, deps);
        expect(outcome.ok).toBe(true);
        expect(onUpdate).toHaveBeenCalledTimes(1);
        const updated = onUpdate.mock.calls[0][0];
        expect(updated.age).toBe('30');
        expect(updated.avatarUrl).toMatch(/^data:image\//);
    });

    it('uploadAvatar con un file non immagine non tocca la biografia', async () => {
        const { deps } = fakeDeps(10, 10, []);
        const onUpdate = vi.fn();
        const outcome = await uploadAvatar(new Blob(['x'], { type: 'application/pdf' }), {}, onUpdate, deps);
        expect(outcome).toEqual({ ok: false, error: 'not-image' });
        expect(onUpdate).not.toHaveBeenCalled();
    });

    it('senza tela disponibile errore canvas-unavailable e sorgente rilasciata', async () => {
        const release = vi.fn();
        const deps: AvatarDeps = { load: async () => ({ width: 10, height: 10, release }), createCanvas: () => null };
        const err = await resizeImageToDataUrl(png(), deps).catch((e: unknown) => e);
        expect(err).toBeInstanceOf(AvatarImageError);
        expect((err as AvatarImageError).code).toBe('canvas-unavailable');
        expect(release).toHaveBeenCalled();
    });
});
