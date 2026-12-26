import { describe, expect, it } from 'vitest';
import type { GMMonster } from '../data/gmMonsters';
import { loadCreature } from '../data/creatureIndex';
import { findDiceInText } from '../services/gmSessionMonsterRolls';
import { findLeaks, foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { abilityNameIt, actionTextIt, localizeMonsterForDisplay } from './summonLocalization';
import {
    buildSummonNameTable, buildSummonTextTable, loadSummonTexts, normalizeSummonText, reloadSummonTexts, setSummonTextBatches, summonAbilityNameIt, summonTextIt,
    type SummonTextBatch,
} from './summonTexts';
import batch1 from '../data/i18n/creatures-summon-texts/lotto-1.it.json';
import batch2 from '../data/i18n/creatures-summon-texts/lotto-2.it.json';
import batch3 from '../data/i18n/creatures-summon-texts/lotto-3.it.json';
import batch4 from '../data/i18n/creatures-summon-texts/lotto-4.it.json';

const SUMMON_TEXT_BATCHES = [batch1, batch2, batch3, batch4] as unknown as SummonTextBatch[];
const allEntries = SUMMON_TEXT_BATCHES.flatMap(batch => batch.entries);
const translated = allEntries.filter(entry => entry.it.trim());

const monsterWith = (name: string, text: string): GMMonster => ({
    id: 'test', name, actions: [{ name, cost: 'passive', text }], attacks: [],
} as unknown as GMMonster);

describe('testi delle capacità degli animali evocabili (lotti)', () => {
    it('i lotti si uniscono in una sola tabella; le voci con it vuoto non entrano', () => {
        const batches: SummonTextBatch[] = [
            { lotto: 1, entries: [{ name: 'A', creatures: [], en: 'Alpha  text', it: 'Testo alfa' }, { name: 'B', creatures: [], en: 'Beta', it: '' }] },
            { lotto: 2, entries: [{ name: 'C', creatures: [], en: 'Gamma', it: 'Gamma it' }] },
        ];
        const table = buildSummonTextTable(batches);
        expect(table.get('Alpha text')).toBe('Testo alfa');
        expect(table.get('Gamma')).toBe('Gamma it');
        expect(table.has('Beta')).toBe(false);
    });

    it('il caricamento differito unisce tutti i lotti (testi e nomi di capacità), in modo idempotente', async () => {
        await loadSummonTexts();
        await loadSummonTexts();
        const first = translated[0];
        expect(summonTextIt(first.en)).toBe(first.it.trim());
        const names = buildSummonNameTable(SUMMON_TEXT_BATCHES);
        expect(names.size).toBeGreaterThan(50);
        expect(summonAbilityNameIt('Discharge')).toBe('Scarica');
        expect(summonAbilityNameIt('Nome inesistente')).toBeUndefined();
    });

    it('«names» riempie solo i buchi: nessun nome già coperto da altre fonti e nessun nome in due lotti', async () => {
        const seen = new Map<string, number>();
        const covered: string[] = [];
        setSummonTextBatches([]); // senza i `names`: cosa sa già dire abilityNameIt
        try {
            for (const batch of SUMMON_TEXT_BATCHES) {
                for (const name of Object.keys(batch.names ?? {})) {
                    if (seen.has(name)) covered.push(`${name}: in lotto ${seen.get(name)} e ${batch.lotto}`);
                    seen.set(name, batch.lotto);
                    if (abilityNameIt(name) !== name) covered.push(`${name}: già tradotto da altre fonti`);
                }
            }
        } finally {
            await reloadSummonTexts(); // i lotti veri, bestiario compreso (SUMMON_TEXT_BATCHES non ha quelli del bestiario)
        }
        expect(covered).toEqual([]);
    });

    it('la chiave normalizza spazi e apostrofi tipografici', () => {
        expect(normalizeSummonText("  The wolf’s   bite \n now ")).toBe("The wolf's bite now");
    });

    it('un testo tradotto compare in italiano; uno mancante resta inglese; in inglese non cambia nulla', () => {
        expect(translated.length).toBeGreaterThan(0);
        const entry = translated[0];
        const monster = monsterWith(entry.name, entry.en);
        expect(localizeMonsterForDisplay(monster, 'it').actions[0].textIt).toBe(entry.it.trim());
        expect(actionTextIt({ name: entry.name, text: entry.en })).toBe(entry.it.trim());
        expect(localizeMonsterForDisplay(monster, 'en')).toBe(monster);
        const missing = 'This sentence is not in any batch xyzzy.';
        expect(summonTextIt(missing)).toBeUndefined();
        expect(localizeMonsterForDisplay(monsterWith('Zzz', missing), 'it').actions[0].textIt).toBeUndefined();
    });

    it('con una creatura vera la chiave combacia con il convertitore: frase italiana e dadi ancora individuati come in inglese', async () => {
        const creature = await loadCreature('shocker-lizard');
        expect(creature).not.toBeNull();
        const monster = foundryCreatureToGMMonster(creature!, { id: 'db:shocker-lizard' });
        const english = monster.actions.find(action => action.name === 'Discharge');
        expect(english?.text).toContain('3d6');
        const shown = localizeMonsterForDisplay(monster, 'it').actions.find(action => action.name === 'Discharge');
        expect(shown?.textIt).toContain('Scarica');
        expect(shown?.textIt).toContain('lucertola folgorante');
        expect(findDiceInText(shown!.textIt!)).toEqual(findDiceInText(english!.text));
        // in inglese il testo salvato non cambia
        expect(localizeMonsterForDisplay(monster, 'en').actions.find(action => action.name === 'Discharge')?.text).toBe(english!.text);
    });

    it('nessun testo inglese compare in due lotti', () => {
        const seen = new Map<string, number>();
        for (const batch of SUMMON_TEXT_BATCHES) {
            for (const entry of batch.entries) {
                const key = normalizeSummonText(entry.en);
                expect(seen.has(key), `«${key.slice(0, 60)}» è in lotto ${seen.get(key)} e ${batch.lotto}`).toBe(false);
                seen.set(key, batch.lotto);
            }
        }
    });

    it('ogni traduzione conserva dadi e CD dell\'inglese e non ha resti di annotazioni', () => {
        const dice = (text: string) => (text.match(/\d+d\d+(?:[+-]\d+)?/g) ?? []).sort().join(',');
        // «DC 18» / «DC of 30» (en) e «CD 18» / «CD di 30» (it): conta i numeri dopo la sigla
        const dcs = (text: string, word: string) => [...text.matchAll(new RegExp(`\\b${word} (?:of |di )?(\\d+)`, 'g'))].map(m => m[1]).sort().join(',');
        const problems: string[] = [];
        for (const entry of translated) {
            if (dice(entry.en) !== dice(entry.it)) problems.push(`dadi: ${entry.en.slice(0, 50)}`);
            if (dcs(entry.en, 'DC') !== dcs(entry.it, 'CD')) problems.push(`CD: ${entry.en.slice(0, 50)}`);
            if (findLeaks(entry.it).length) problems.push(`resti: ${entry.en.slice(0, 50)}`);
        }
        expect(problems).toEqual([]);
    });
});
