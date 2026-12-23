import { describe, expect, it, vi } from 'vitest';

/**
 * Dopo `vi.resetModules()` il registro tiene una copia NUOVA di pf2e-loader che resta in cache per i file dopo (isolate:false) e che al primo
 * `getFeats()` «cuoce» i nomi: senza le traduzioni gia' caricate nella copia nuova dell'i18n, i file dopo (printLevels, spellshapeBar) vedono
 * solo nomi inglesi, a seconda dell'ordine. Si caricano qui, prima del primo accesso al loader.
 */
async function caricaTraduzioni(): Promise<void> {
    const { loadContentTranslations } = await import('../data/i18n');
    await loadContentTranslations();
}

/**
 * Registrazione CERTA del grado delle regole `ActiveEffectLike` dei talenti: chi importa SOLO `innateSpellStats` (graveSpellEffects, necromancerThrallModel: senza
 * passare da spellSources) deve ricevere lo stesso grado di chi passa da spellSources. Con `isolate: false` un test che dipende da quale altro file ha gia' caricato
 * un modulo darebbe risultati diversi: qui si azzerano i moduli e si importa solo innateSpellStats.
 */
describe('Grado delle regole dei talenti con il solo innateSpellStats importato', () => {
    it('Listener\'s Boon all\'11°: l\'innato e\' esperto (addestrato sotto l\'11°), senza importare spellSources', async () => {
        vi.resetModules();
        const { createEmptyCharacter } = await import('../types');
        await caricaTraduzioni();
        const { getFeats } = await import('../data/pf2e-loader');
        const { getInnateSpellProficiency } = await import('./innateSpellStats'); // il solo modulo importato per il grado
        const raw = (n: string) => getFeats().find(f => f.name === n)!.rawId!;
        const at = (level: number) => ({
            ...createEmptyCharacter(), level,
            feats: [raw('Campfire Chronicler Dedication'), raw("Listener's Boon")].map(featId => ({ featId, level: 4, source: 'class', slotType: 'class', choices: [] })),
        }) as never;
        expect(getInnateSpellProficiency(at(11))).toBe('expert');
        expect(getInnateSpellProficiency(at(10))).toBe('trained');
    });

    it('Reclaimant Plea x2 (copie ai livelli 12 e 14): maestro oltre il pavimento solo con 3 copie; con 2 copie l\'innato a 14° e\' esperto', async () => {
        vi.resetModules();
        const { createEmptyCharacter } = await import('../types');
        await caricaTraduzioni();
        const { getFeats } = await import('../data/pf2e-loader');
        const { getInnateSpellProficiency } = await import('./innateSpellStats');
        const raw = (n: string) => getFeats().find(f => f.name === n)!.rawId!;
        const c = (levels: number[], level: number) => ({
            ...createEmptyCharacter(), level,
            feats: [{ featId: raw('Knight Reclaimant Dedication'), level: 2 }, ...levels.map(l => ({ featId: raw('Reclaimant Plea'), level: l }))].map(f => ({ ...f, source: 'class', slotType: 'class', choices: [] })),
        }) as never;
        expect(getInnateSpellProficiency(c([12, 14, 18], 18))).toBe('master'); // 3 copie: maestro (il pavimento dell'innato e' esperto)
        expect(getInnateSpellProficiency(c([12, 14], 18))).toBe('expert');
    });
});
