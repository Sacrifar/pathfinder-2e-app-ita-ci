/**
 * Immagine del personaggio caricata dal dispositivo.
 * Il file viene ridimensionato nel browser (lato lungo max 512 px) e salvato come data URL
 * nello stesso campo `biography.avatarUrl` che accoglie anche un link: export JSON, Drive e cloud
 * la portano già senza campi nuovi.
 */

import type { CharacterBiography } from '../types/character';

export const AVATAR_MAX_SIDE = 512;
export const AVATAR_QUALITY = 0.8;
/** Oltre questa dimensione (byte del data URL) si avvisa: limite documento Firestore 1 MB e localStorage. */
export const AVATAR_WARN_BYTES = 200 * 1024;

export class AvatarImageError extends Error {
    readonly code: 'not-image' | 'decode-failed' | 'canvas-unavailable';
    constructor(code: 'not-image' | 'decode-failed' | 'canvas-unavailable') {
        super(code);
        this.code = code;
        this.name = 'AvatarImageError';
    }
}

export interface AvatarSource {
    width: number;
    height: number;
    /** Liberata dopo il disegno (ImageBitmap.close). */
    release?: () => void;
}

export interface AvatarCanvas {
    width: number;
    height: number;
    /** Disegna la sorgente ridimensionata; `background` riempie prima lo sfondo (per il JPEG). */
    draw: (source: AvatarSource, width: number, height: number, background?: string) => boolean;
    toDataUrl: (mime: string, quality: number) => string;
}

export interface AvatarDeps {
    /** Decodifica il file in una sorgente disegnabile. */
    load: (file: Blob) => Promise<AvatarSource>;
    /** Crea una tela; null se il browser non la offre. */
    createCanvas: (width: number, height: number) => AvatarCanvas | null;
}

export interface AvatarResult {
    dataUrl: string;
    width: number;
    height: number;
    bytes: number;
    /** True se il risultato supera AVATAR_WARN_BYTES. */
    tooLarge: boolean;
}

export function isImageFile(file: { type?: string } | null | undefined): boolean {
    return !!file && typeof file.type === 'string' && /^image\//i.test(file.type);
}

/** Dimensioni di arrivo: il lato lungo non supera `maxSide`, le proporzioni restano, mai ingrandire. */
export function computeAvatarSize(width: number, height: number, maxSide: number = AVATAR_MAX_SIDE): { width: number; height: number } {
    if (!(width > 0) || !(height > 0)) return { width: 1, height: 1 };
    const longest = Math.max(width, height);
    if (longest <= maxSide) return { width: Math.round(width), height: Math.round(height) };
    const scale = maxSide / longest;
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

/** Byte stimati del contenuto base64 di un data URL. */
export function dataUrlBytes(dataUrl: string): number {
    const comma = dataUrl.indexOf(',');
    if (comma < 0) return dataUrl.length;
    const base64 = dataUrl.slice(comma + 1);
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function isDataImageUrl(value: string | undefined | null): boolean {
    return !!value && /^data:image\//i.test(value.trim());
}

export type AvatarFileOutcome =
    | { ok: true; result: AvatarResult }
    | { ok: false; error: 'not-image' | 'decode-failed' | 'canvas-unavailable' };

/** Come resizeImageToDataUrl ma senza eccezioni: l'interfaccia mostra il messaggio dell'errore. */
export async function processAvatarFile(file: Blob, deps?: AvatarDeps): Promise<AvatarFileOutcome> {
    try {
        return { ok: true, result: await resizeImageToDataUrl(file, deps) };
    } catch (e) {
        return { ok: false, error: e instanceof AvatarImageError ? e.code : 'decode-failed' };
    }
}

/**
 * Elabora il file scelto e, se va bene, passa la biografia aggiornata (avatarUrl = data URL).
 * Restituisce l'esito per mostrare errore o avviso; con un errore la biografia non cambia.
 */
export async function uploadAvatar(
    file: Blob,
    biography: CharacterBiography,
    onBiographyUpdate: (biography: CharacterBiography) => void,
    deps?: AvatarDeps,
): Promise<AvatarFileOutcome> {
    const outcome = await processAvatarFile(file, deps);
    if (outcome.ok) onBiographyUpdate({ ...biography, avatarUrl: outcome.result.dataUrl });
    return outcome;
}

const browserDeps: AvatarDeps = {
    load: async (file) => {
        if (typeof createImageBitmap === 'function') {
            try {
                const bitmap = await createImageBitmap(file);
                return { width: bitmap.width, height: bitmap.height, release: () => bitmap.close?.(), ...({ bitmap } as object) } as AvatarSource;
            } catch {
                /* ripiega su <img> */
            }
        }
        return new Promise<AvatarSource>((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                resolve({ width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url), ...({ img } as object) } as AvatarSource);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new AvatarImageError('decode-failed'));
            };
            img.src = url;
        });
    },
    createCanvas: (width, height) => {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        return {
            width,
            height,
            draw: (source, w, h, background) => {
                const s = source as AvatarSource & { bitmap?: ImageBitmap; img?: HTMLImageElement };
                const image = s.bitmap ?? s.img;
                if (!image) return false;
                ctx.clearRect(0, 0, w, h);
                if (background) {
                    ctx.fillStyle = background;
                    ctx.fillRect(0, 0, w, h);
                }
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(image, 0, 0, w, h);
                return true;
            },
            toDataUrl: (mime, quality) => canvas.toDataURL(mime, quality),
        };
    },
};

/**
 * Ridimensiona un file immagine e lo restituisce come data URL (WebP, o JPEG su sfondo bianco
 * se il browser non codifica WebP). Rifiuta i file che non sono immagini.
 */
export async function resizeImageToDataUrl(file: Blob, deps: AvatarDeps = browserDeps): Promise<AvatarResult> {
    if (!isImageFile(file)) throw new AvatarImageError('not-image');
    const source = await deps.load(file);
    try {
        const size = computeAvatarSize(source.width, source.height);
        const canvas = deps.createCanvas(size.width, size.height);
        if (!canvas) throw new AvatarImageError('canvas-unavailable');
        if (!canvas.draw(source, size.width, size.height)) throw new AvatarImageError('decode-failed');
        let dataUrl = canvas.toDataUrl('image/webp', AVATAR_QUALITY);
        if (!/^data:image\/webp/i.test(dataUrl)) {
            // Browser senza codifica WebP: JPEG, senza trasparenza (sfondo bianco).
            canvas.draw(source, size.width, size.height, '#ffffff');
            dataUrl = canvas.toDataUrl('image/jpeg', AVATAR_QUALITY);
        }
        if (!isDataImageUrl(dataUrl)) throw new AvatarImageError('canvas-unavailable');
        const bytes = dataUrlBytes(dataUrl);
        return { dataUrl, width: size.width, height: size.height, bytes, tooLarge: bytes > AVATAR_WARN_BYTES };
    } finally {
        source.release?.();
    }
}
