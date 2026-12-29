/**
 * Codice QR del link di condivisione. La libreria (qrcode-generator, MIT) si carica con import dinamico solo quando
 * si apre il QR: non sta nel chunk iniziale.
 */

/** Oltre questa lunghezza il QR diventa troppo fitto per un telefono (il massimo teorico, versione 40 livello L, è 2953 byte). */
export const MAX_QR_URL_LENGTH = 1800;

export function canEncodeAsQr(url: string): boolean {
    return url.length > 0 && url.length <= MAX_QR_URL_LENGTH;
}

/** SVG scalabile (margine di 4 moduli, il minimo richiesto dallo standard) del QR del testo; correzione d'errore bassa per tenere il codice rado. */
export async function renderQrSvg(url: string): Promise<string> {
    const mod = await import('qrcode-generator');
    const qrcode = ((mod as unknown as { default?: typeof mod }).default ?? mod) as unknown as typeof import('qrcode-generator');
    const qr = qrcode(0, 'L');
    qr.addData(url);
    qr.make();
    return qr.createSvgTag({ cellSize: 1, margin: 4, scalable: true });
}
