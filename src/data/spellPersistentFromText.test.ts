import { describe, it, expect } from 'vitest';
import { getSpells } from './pf2e-loader';
import { SPELL_PERSISTENT_FROM_TEXT } from './spellPersistentFromText';
import { getHeightenedSpellData } from '../utils/spellHeightening';
import { failurePersistentText, getSpellPersistentRolls } from '../utils/spellFailurePersistent';
import { localizeSpellDamage } from '../utils/spellText';
import { DAMAGE_TYPE_SLUGS } from './damageTypes';

/** Il persistente a quel rango dei soli incantesimi con persistente su fallimento, `null` se non ne hanno uno. */
const getFailurePersistentDamage = (s: ReturnType<typeof getSpells>[number], rank: number): string | null =>
    getSpellPersistentRolls(s, rank).find(r => r.on === 'failure')?.damage ?? null;

const spell = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};

describe('B6: danno persistente scritto solo nel testo, reso dato (dadi + tipo)', () => {
    it('ogni voce della tabella ha un tipo di danno noto e un incantesimo con danno', () => {
        for (const [name, p] of Object.entries(SPELL_PERSISTENT_FROM_TEXT)) {
            expect(DAMAGE_TYPE_SLUGS, name).toContain(p.type);
            const s = spell(name);
            expect(s.damage, name).toBeTruthy();
            if (p.onFailure) {
                // dipende dal tiro salvezza: separato, mai nella formula del danno base
                expect(s.damage, name).not.toMatch(/persistent/);
                expect(s.conditionalPersistent?.[0], name).toMatchObject({ on: 'failure', formula: p.formula, type: p.type });
            } else {
                expect(s.damage, name).toContain(`${p.formula} persistent ${p.type}`);
                expect(s.conditionalPersistent, name).toBeUndefined();
            }
        }
    });

    it.each([
        ['Combustion', '4d8 fire', '2d6 persistent fire', '4d8 fuoco', '2d6 fuoco persistente'],
        ["Earth's Bile", '1d4 fire + 1d4 bludgeoning', '1 persistent fire', '1d4 fuoco + 1d4 contundente', '1 fuoco persistente'],
        ['Savor the Sting', '1d4 mental', '1d4 persistent mental', '1d4 mentale', '1d4 mentale persistente'],
        ['Puff of Poison', '1d4 poison', '1d4 persistent poison', '1d4 veleno', '1d4 veleno persistente'],
        ['Divine Immolation', '6d6 fire', '2d6 persistent fire', '6d6 fuoco', '2d6 fuoco persistente'],
        ['Glimpse the Netherworld', '4d8 cold', '1d6 persistent cold', '4d8 freddo', '1d6 freddo persistente'],
    ])('%s: il danno base non contiene il persistente, che è a parte e solo su fallimento', (name, base, persistent, baseIt, persistentIt) => {
        const s = spell(name);
        expect(s.damage).toBe(base);
        expect(localizeSpellDamage(s.damage, 'it')).toBe(baseIt);
        const rank = s.rank === 0 ? 1 : s.rank;
        expect(getFailurePersistentDamage(s, rank)).toBe(persistent);
        expect(failurePersistentText(s, persistent, 'it', 'solo su fallimento')).toBe(`${persistentIt} (solo su fallimento)`);
        expect(failurePersistentText(s, persistent, 'en', 'only on a failure')).toBe(`${persistent} (only on a failure)`);
    });

    it('intensificazione a ogni rango (+1): Combustion, Savor the Sting, Divine Immolation, Glimpse the Netherworld', () => {
        expect(getFailurePersistentDamage(spell('Combustion'), 4)).toBe('3d6 persistent fire');
        expect(getHeightenedSpellData(spell('Combustion'), 4).damage).toBe('5d8 fire');
        expect(getFailurePersistentDamage(spell('Savor the Sting'), 3)).toBe('3d4 persistent mental');
        expect(getFailurePersistentDamage(spell('Divine Immolation'), 7)).toBe('4d6 persistent fire');
        expect(getFailurePersistentDamage(spell('Glimpse the Netherworld'), 6)).toBe('3d6 persistent cold');
    });

    it("intensificazione ogni +2 ranghi: Earth's Bile, Puff of Poison (trucchetto, rango automatico), Acid Grip", () => {
        expect(getFailurePersistentDamage(spell("Earth's Bile"), 2)).toBe('1 persistent fire');
        expect(getFailurePersistentDamage(spell("Earth's Bile"), 3)).toBe('2 persistent fire');
        expect(getFailurePersistentDamage(spell('Puff of Poison'), 1)).toBe('1d4 persistent poison');
        expect(getFailurePersistentDamage(spell('Puff of Poison'), 3)).toBe('2d4 persistent poison');
        expect(getFailurePersistentDamage(spell('Acid Grip'), 4)).toBe('2d6 persistent acid');
    });

    it('Phantom Pain e Worm\'s Repast: solo su fallimento, separati; Acid Arrow (colpo a segno) resta nella formula', () => {
        expect(spell('Phantom Pain').damage).toBe('2d4 mental');
        expect(getFailurePersistentDamage(spell('Phantom Pain'), 3)).toBe('3d4 persistent mental');
        expect(getFailurePersistentDamage(spell("Worm's Repast"), 2)).toBe('1d6 persistent piercing');
        expect(spell('Acid Arrow').damage).toBe('3d8 acid + 1d6 persistent acid');
        expect(getHeightenedSpellData(spell('Acid Arrow'), 4).damage).toBe('5d8 acid + 2d6 persistent acid');
        expect(getFailurePersistentDamage(spell('Acid Arrow'), 4)).toBeNull();
    });

    it('un incantesimo senza persistente solo su fallimento non ne ha uno', () => {
        expect(getFailurePersistentDamage(spell('Fireball'), 3)).toBeNull();
    });

    it('i persistenti solo su critico o condizionali non sono accodati come danno sempre dovuto', () => {
        for (const name of ['Acid Splash', 'Caustic Blast', 'Scorching Blast', 'Shocking Grasp', 'Spray of Salt', 'Camel Spit', 'Coral Eruption']) {
            expect(SPELL_PERSISTENT_FROM_TEXT[name], name).toBeUndefined();
        }
    });
});
