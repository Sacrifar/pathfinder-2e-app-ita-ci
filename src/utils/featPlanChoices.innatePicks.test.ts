import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getSpells } from '../data/pf2e-loader';
import { INNATE_TRADITION_KEY } from '../data/innateSpellSources';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

// Sostituisce il vecchio modale degli innati a scelta (mai montato, rimosso): scelta di tradizione e di incantesimo dei talenti
// del registro innato (innateSpellSourcesAncestry) arrivano solo dagli slot del Plan.
const OTHERWORLDLY_ACUMEN = 'KgiYiDz1lWoBMRlF'; // otherworldly-acumen: tradizione + un incantesimo di rango 2
const HAG_MAGIC = 't6GBBIwX7hvvxYyV'; // hag-magic: un incantesimo da un elenco fisso
const CELESTIAL_MAGIC = 'esKk5XrnlqRayDPG'; // celestial-magic: due incantesimi distinti
const DRACONIC_VEIL = 'VDOROn71nTjuQ7To'; // draconic-veil: tradizione dall'esemplare draconico

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };

const withFeat = (featId: string, choiceMap?: Record<string, string>, extra?: Partial<Character>): Character => ({
    ...createEmptyCharacter(), level: 5, ...extra,
    feats: [{ featId, level: 5, source: 'ancestry' as const, ...(choiceMap ? { choiceMap } : {}) }],
});
const slots = (character: Character) => getFeatPlanChoices(character, labels);

describe('talenti innati a scelta: le sotto-scelte nascono dal Plan', () => {
    it('Otherworldly Acumen: slot tradizione (4 opzioni) + slot incantesimo di rango 2 comune della tradizione scelta', () => {
        const base = slots(withFeat(OTHERWORLDLY_ACUMEN, { [INNATE_TRADITION_KEY]: 'divine' }));
        const tradition = base.find(s => s.id.endsWith('-tradition'))!;
        expect(tradition.options.map(o => o.value)).toEqual(['arcane', 'divine', 'occult', 'primal']);
        expect(tradition.value).toBe('divine');
        const spell = base.find(s => !s.id.endsWith('-tradition'))!;
        expect(spell.options.length).toBeGreaterThan(0);
        const byId = new Map(getSpells().map(s => [s.id, s]));
        for (const option of spell.options) {
            const loaded = byId.get(option.value)!;
            expect(loaded.rank).toBe(2);
            expect(loaded.traditions).toContain('divine');
        }
        // cambiando tradizione cambia l'elenco
        const arcane = slots(withFeat(OTHERWORLDLY_ACUMEN, { [INNATE_TRADITION_KEY]: 'arcane' })).find(s => !s.id.endsWith('-tradition'))!;
        expect(arcane.options.map(o => o.value)).not.toEqual(spell.options.map(o => o.value));
        // la scelta si salva nel choiceMap della voce
        const chosen = spell.options[0].value;
        const updated = spell.select(withFeat(OTHERWORLDLY_ACUMEN, { [INNATE_TRADITION_KEY]: 'divine' }), chosen);
        expect(Object.values(updated.feats[0].choiceMap || {})).toContain(chosen);
    });

    it('Hag Magic: un solo slot, le opzioni sono solo l\'elenco fisso del registro', () => {
        const spell = slots(withFeat(HAG_MAGIC)).find(s => s.options.length > 0)!;
        expect(spell.options.length).toBeGreaterThan(0);
        expect(spell.options.length).toBeLessThanOrEqual(14);
    });

    it('Celestial Magic: due slot, l\'incantesimo scelto nel primo non è offerto nel secondo', () => {
        const first = slots(withFeat(CELESTIAL_MAGIC)).filter(s => s.id.endsWith('-spell1') || s.id.endsWith('-spell2'));
        expect(first).toHaveLength(2);
        const pick = first[0].options[0].value;
        const after = slots(withFeat(CELESTIAL_MAGIC, { spell1: pick }));
        expect(after.find(s => s.id.endsWith('-spell2'))!.options.some(o => o.value === pick)).toBe(false);
    });

    it('Draconic Veil: la tradizione segue l\'esemplare, quindi niente slot di tradizione', () => {
        const noExemplar = slots(withFeat(DRACONIC_VEIL));
        expect(noExemplar.some(s => s.id.endsWith('-tradition'))).toBe(true); // senza esemplare resta la scelta manuale
        const withExemplar = slots(withFeat(DRACONIC_VEIL, undefined, { sorcererExemplar: 'primal' }));
        expect(withExemplar.some(s => s.id.endsWith('-tradition'))).toBe(false);
    });
});
