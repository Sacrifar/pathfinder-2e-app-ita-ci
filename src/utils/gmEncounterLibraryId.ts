/** Lunghezza massima di un id che diventa id di documento Firestore (il limite del servizio e' molto piu' alto: qui basta e avanza). */
export const MAX_CLOUD_ID_LENGTH = 128;

/**
 * Un id e' sicuro come id di documento Firestore (F6 L11, correzioni): niente '/', che spezza il percorso e fa fallire `doc()`;
 * non vuoto ne' fatto di soli spazi; al massimo 128 caratteri; non '.' ne' '..'; non nella forma riservata `__x__`.
 * Un solo id sbagliato altrimenti blocca la sincronizzazione e le lapidi di tutto l'account.
 */
export function isValidCloudId(id: unknown): id is string {
    if (typeof id !== 'string' || id.length === 0 || id.length > MAX_CLOUD_ID_LENGTH) return false;
    if (!id.trim() || id.includes('/') || id === '.' || id === '..') return false;
    return !/^__.*__$/.test(id);
}
