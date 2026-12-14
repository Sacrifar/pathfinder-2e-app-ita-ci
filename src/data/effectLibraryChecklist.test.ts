/**
 * Checklist per una NUOVA voce di `effect-library.json` (candidato strumento di l-k16-3b-3 e impulsi-l2: una voce nuova rompeva tre test non
 * collegati e il terzo, l'audit, solo a fine lavoro). Questo test dice subito, per ogni voce, che cosa manca:
 *   1. nome italiano (`effectNameIt`): aggiungilo a `EFFECT_NAME_IT_OVERRIDES` / `effectNamesIt.ts` / ai `*.it.json` (glossario, termini nuovi da approvare);
 *   2. fonte che la suggerisce (`getEffectSourceRule`): in `src/data/effect-library.json` la voce deve avere `sources`, oppure essere un effetto
 *      generico senza fonte da possedere: allora va nell'elenco unico `src/utils/__fixtures__/effectsWithoutSource.ts` (usato anche da
 *      `src/utils/effectSuggestions.test.ts`, che ne ricava il conteggio da `.length`);
 *   3. `src/utils/activeEffects.test.ts` («nomi italiani e testi delle scelte») se la voce ha scelte con testo proprio;
 *   4. ratchet dell'audit `src/audit/loader.fidelity.baseline.json`: solo l'audit completo (`npm run audit:effects -- loader.fidelity`, ~3 min)
 *      dice se la voce ha regole non lette; questo test rapido non lo calcola.
 * Le liste chiuse sotto fotografano i buchi di oggi: possono solo restringersi (il secondo test fallisce per le voci che non servono piu').
 */
import { describe, expect, it } from 'vitest';
import { getEffectLibrary, effectNameIt } from './effectLibrary';
import { getEffectSourceRule } from '../utils/effectSuggestions';
import { EFFECTS_WITHOUT_SOURCE } from '../utils/__fixtures__/effectsWithoutSource';

/** Voci che non hanno un nome italiano diverso dall'inglese (nomi propri o sigle). */
const NO_IT_NAME: string[] = [];

/** Effetti generici senza fonte da possedere (stesso elenco di `effectSuggestions.test.ts`, «unmapped»). */
const NO_SOURCE: readonly string[] = EFFECTS_WITHOUT_SOURCE;

async function gaps() {
    const { loadContentTranslations } = await import('./i18n');
    await loadContentTranslations();
    const noName: string[] = [];
    const noSource: string[] = [];
    for (const def of getEffectLibrary()) {
        const it = effectNameIt(def);
        if (!it || it === def.name) noName.push(def.name);
        if (!getEffectSourceRule(def)) noSource.push(def.name);
    }
    return { noName: noName.sort(), noSource: noSource.sort() };
}

describe('checklist di una voce di effect-library', () => {
    it('ogni voce ha nome italiano e una fonte, tranne le liste chiuse', async () => {
        const { noName, noSource } = await gaps();
        expect(noName.filter(n => !NO_IT_NAME.includes(n)), 'voci senza nome italiano (punto 1 della checklist)').toEqual([]);
        expect(noSource.filter(n => !NO_SOURCE.includes(n)), 'voci senza fonte (punto 2 della checklist)').toEqual([]);
    });
    it('le liste chiuse non contengono voci che non servono piu\'', async () => {
        const { noName, noSource } = await gaps();
        expect(NO_IT_NAME.filter(n => !noName.includes(n))).toEqual([]);
        expect(NO_SOURCE.filter(n => !noSource.includes(n))).toEqual([]);
    });
});
