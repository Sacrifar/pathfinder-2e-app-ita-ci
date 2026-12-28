import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { ARCHETYPE_SPELL_FEATS, getArchetypeFeatFocusGrants, getArchetypeFeatFocusSpellIds, getArchetypeFeatFocusPoints } from './archetypeSpellFeats';
import { getDruidOrderFeatures, getOracleMysteryFeatures } from './archetypeChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getWizardArcaneSchools } from './wizardArcaneSchool';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string | undefined) => getSpells().find(s => s.id === id)?.name;
const cf = (name: string, level: number, choiceMap?: Record<string, string>, useRaw = false) => ({
    featId: useRaw ? feat(name).rawId || feat(name).id : feat(name).id, level, source: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const mk = (className: string, level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, feats,
}) as unknown as Character;

describe('archetype spell feat table', () => {
    it('every feat exists and every fixed spell resolves', () => {
        for (const d of ARCHETYPE_SPELL_FEATS) {
            expect(feat(d.feat), `feat ${d.feat}`).toBeTruthy();
            if (d.spell) {
                const ch = mk('Fighter', 20, [{ ...cf(d.feat, 1), customSlot: true }]);
                expect(getArchetypeFeatFocusGrants(ch)[0].spellId, `${d.feat} -> ${d.spell}`).toBeTruthy();
            }
        }
    });

    it('dedication choice options exist for druid orders / oracle mysteries / hybrid study', () => {
        expect(getDruidOrderFeatures().length).toBeGreaterThanOrEqual(8);
        expect(getOracleMysteryFeatures().length).toBeGreaterThanOrEqual(8);
        expect(parseFeatChoices(feat('Druid Dedication')).find(c => c.flag === 'druidicOrder')?.options?.length).toBeGreaterThan(5);
        expect(parseFeatChoices(feat('Oracle Dedication')).find(c => c.flag === 'mystery')?.options?.length).toBeGreaterThan(5);
        expect(parseFeatChoices(feat('Hybrid Study Spell')).find(c => c.flag === 'hybridStudy')?.options?.length).toBe(10);
    });
});

/** Cleric domain feats taken through the archetype: the class's own domain system never runs for a non-Cleric */
describe('Iniziato al Dominio / Dominio Avanzato senza la classe Chierico', () => {
    const domain = (name: string, level: number, flag: string, value: string) => ({ ...cf(name, level, { [flag]: value }), choices: [value] });
    const feats = () => [cf('Cleric Dedication', 2), cf('Basic Dogma', 4), domain('Domain Initiate', 4, 'domain', 'fire'),
        domain('Advanced Domain', 8, 'advancedDomain', 'fire')];

    it('danno l\'incantesimo iniziale e quello avanzato, con un Punto ciascuno', () => {
        const c = recalculateCharacter(mk('Fighter', 12, feats()));
        expect((c.spellcasting?.focusSpells ?? []).map(spellName)).toEqual(['Fire Ray', 'Flame Barrier']);
        expect(c.spellcasting?.focusPool?.max).toBe(2);
        expect(c.spellcasting?.tradition).toBe('divine');
        expect(calculateMaxFocusPoints(c)).toBe(2);
    });

    it('sotto il livello del talento l\'incantesimo non c\'è', () => {
        const c = recalculateCharacter(mk('Fighter', 6, feats()));
        expect((c.spellcasting?.focusSpells ?? []).map(spellName)).toEqual(['Fire Ray']);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
    });

    it('per il Chierico di classe non cambia nulla: nessun Punto in doppio', () => {
        const c = recalculateCharacter(mk('Cleric', 12, [domain('Domain Initiate', 1, 'domain', 'fire'), domain('Advanced Domain', 8, 'advancedDomain', 'fire')]));
        expect((c.spellcasting?.focusSpells ?? []).map(spellName)).toEqual(['Fire Ray', 'Flame Barrier']);
        expect(c.spellcasting?.focusPool?.max).toBe(2);
    });
});

describe('choice-dependent resolver', () => {
    it('Arcane School Spell: the dedication school picks the spell', () => {
        const school = Object.values(getWizardArcaneSchools()).find(s => s.name === 'School of Battle Magic')!;
        const ch = mk('Fighter', 6, [cf('Wizard Dedication', 2, { school: school.id }), cf('Arcane School Spell', 4, undefined, true)]);
        const ids = getArchetypeFeatFocusSpellIds(ch);
        expect(ids).toHaveLength(1);
        expect(ids[0]).toBe(school.schoolSpells.initial);
        expect(spellName(ids[0])).toBe('Force Bolt');
    });

    it('Arcane School Spell without a school picks nothing and adds no point', () => {
        const ch = mk('Fighter', 6, [cf('Wizard Dedication', 2), cf('Arcane School Spell', 4)]);
        expect(getArchetypeFeatFocusSpellIds(ch)).toEqual([]);
        expect(getArchetypeFeatFocusPoints(ch, 0)).toBe(0);
    });

    it('Basic Bloodline Spell: the bloodline slug picks the spell', () => {
        const ch = mk('Fighter', 6, [cf('Sorcerer Dedication', 2, { bloodline: 'angelic' }), cf('Basic Bloodline Spell', 4)]);
        expect(spellName(getArchetypeFeatFocusSpellIds(ch)[0])).toBe('Angelic Halo');
    });

    it('Basic Bloodline Spell: a Draconic bloodline gives a spell, and a missing bloodline gives nothing and no crash', () => {
        const ch = mk('Fighter', 6, [cf('Sorcerer Dedication', 2, { bloodline: 'draconic' }), cf('Basic Bloodline Spell', 4, undefined, true)]);
        const ids = getArchetypeFeatFocusSpellIds(ch);
        expect(ids).toHaveLength(1);
        expect(spellName(ids[0])).toBeTruthy();
        const none = mk('Fighter', 6, [cf('Sorcerer Dedication', 2), cf('Basic Bloodline Spell', 4)]);
        expect(getArchetypeFeatFocusSpellIds(none)).toEqual([]);
        expect(getArchetypeFeatFocusPoints(none, 0)).toBe(0);
    });

    it('Order Spell: the druid order picks the spell', () => {
        const leaf = getDruidOrderFeatures().find(o => o.name === 'Leaf Order')!;
        const ch = mk('Fighter', 6, [cf('Druid Dedication', 2, { druidicOrder: leaf.id }), cf('Order Spell', 4)]);
        expect(spellName(getArchetypeFeatFocusSpellIds(ch)[0])).toBe('Cornucopia');
        expect(getArchetypeFeatFocusPoints(ch, 0)).toBe(1);
        expect(getArchetypeFeatFocusPoints(ch, 1)).toBe(1); // 'add': expands an existing pool
    });

    it('First Revelation: the mystery picks the spell', () => {
        const flames = getOracleMysteryFeatures().find(o => o.name === 'Flames')!;
        const ch = mk('Fighter', 6, [cf('Oracle Dedication', 2, { mystery: flames.id }), cf('First Revelation', 4)]);
        expect(spellName(getArchetypeFeatFocusSpellIds(ch)[0])).toBe('Incendiary Aura');
    });

    it('Hybrid Study Spell: the study chosen on the feat picks the conflux spell', () => {
        const ch = mk('Fighter', 6, [cf('Magus Dedication', 2), cf('Hybrid Study Spell', 4, { hybridStudy: 'aRDNtB0mh6MMRSKf' })]);
        expect(spellName(getArchetypeFeatFocusSpellIds(ch)[0])).toBe('Booming Blast');
    });

    it('feats above the character level are ignored (builder-mode invariant)', () => {
        const ch = mk('Fighter', 3, [cf('Counter Perform', 6)]);
        expect(getArchetypeFeatFocusGrants(ch)).toEqual([]);
    });
});

describe('focus points', () => {
    it("a focus spell adds its point also to an existing pool (Player Core p. 298); a cantrip gives none", () => {
        const school = Object.values(getWizardArcaneSchools()).find(s => s.name === 'School of Battle Magic')!;
        const ch = mk('Fighter', 6, [cf('Wizard Dedication', 2, { school: school.id }), cf('Arcane School Spell', 4)]);
        expect(getArchetypeFeatFocusPoints(ch, 0)).toBe(1);
        expect(getArchetypeFeatFocusPoints(ch, 1)).toBe(1);
        expect(getArchetypeFeatFocusPoints(mk('Fighter', 8, [cf('Anthemic Performance', 8)]), 0)).toBe(0);
    });

    it('Psi Development grants only a pool', () => {
        const ch = mk('Fighter', 6, [{ ...cf('Psi Development', 6), customSlot: true }]);
        expect(getArchetypeFeatFocusPoints(ch, 0)).toBe(1);
        expect(getArchetypeFeatFocusSpellIds(ch)).toEqual([]);
    });
});

describe('recalculation', () => {
    it('adds the spell and the pool, and drops them when the feat is removed or the choice changes', () => {
        const leaf = getDruidOrderFeatures().find(o => o.name === 'Leaf Order')!;
        const storm = getDruidOrderFeatures().find(o => o.name === 'Storm Order')!;
        const base = mk('Fighter', 6, [cf('Druid Dedication', 2, { druidicOrder: leaf.id }), cf('Order Spell', 4)]);
        const a = recalculateCharacter(base);
        expect(spellName(a.spellcasting?.focusSpells?.[0])).toBe('Cornucopia');
        expect(calculateMaxFocusPoints(a)).toBe(1);
        expect(a.spellcasting?.focusPool?.max).toBe(1);

        const changed = recalculateCharacter({ ...a, feats: a.feats.map(f => f.featId === feat('Druid Dedication').id ? { ...f, choiceMap: { druidicOrder: storm.id } } : f) });
        expect(changed.spellcasting?.focusSpells).toHaveLength(1);
        expect(changed.spellcasting?.focusSpells?.[0]).not.toBe(a.spellcasting?.focusSpells?.[0]);

        const removed = recalculateCharacter({ ...a, feats: a.feats.filter(f => f.featId !== feat('Order Spell').id) });
        expect(removed.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(removed.spellcasting?.archetypeFocusSpells).toBeUndefined();
    });

    it('Counter Perform adds Counter Performance', () => {
        const ch = recalculateCharacter(mk('Fighter', 6, [cf('Bard Dedication', 2), cf('Counter Perform', 6)]));
        expect(ch.spellcasting?.focusSpells?.map(spellName)).toContain('Counter Performance');
    });
});

describe('Shadowdancer', () => {
    it('anche il lettore della focalizzazione aspetta la Dedizione e riprende la scelta salvata', () => {
        const c = mk('Fighter', 10, [cf('Shadowdancer Dedication', 12), cf('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' }, true)]);
        expect(getArchetypeFeatFocusGrants(c)).toEqual([]);
        expect(getArchetypeFeatFocusGrants({ ...c, level: 12 }).map(g => spellName(g.spellId))).toEqual(['Shadow Jump']);
    });
    it('Shadow Magic + Additional Shadow Magic: two occult focus spells, pool 2, spell stored in choiceMap.shadowMagicSpell', () => {
        const ch = mk('Fighter', 12, [
            cf('Shadowdancer Dedication', 8),
            cf('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' }),
            cf('Additional Shadow Magic', 12, { shadowMagicSpell: 'Dance of Darkness' }),
        ]);
        expect(getArchetypeFeatFocusSpellIds(ch).map(spellName).sort()).toEqual(['Dance of Darkness', 'Shadow Jump']);
        expect(parseFeatChoices(feat('Shadow Magic')).find(c => c.flag === 'shadowMagicSpell')?.options?.map(o => o.value)).toEqual(['Dance of Darkness', 'Shadow Jump']);
        const r = recalculateCharacter(ch);
        expect(r.spellcasting?.focusSpells?.map(spellName).sort()).toEqual(['Dance of Darkness', 'Shadow Jump']);
        expect(r.spellcasting?.tradition).toBe('occult');
        expect(calculateMaxFocusPoints(r)).toBe(2);
        // Shadow Magic alone: one spell, pool 1
        const one = mk('Fighter', 10, [cf('Shadowdancer Dedication', 8), cf('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' })]);
        expect(calculateMaxFocusPoints(recalculateCharacter(one))).toBe(1);
    });

    it("Champion's Sacrifice (feat) and Hero's Defiance (19th level class feature) grant their devotion spell and a focus point", () => {
        const sac = getArchetypeFeatFocusGrants(mk('Champion', 12, [cf("Champion's Sacrifice", 12)]));
        expect(spellName(sac[0].spellId)).toBe("Champion's Sacrifice");
        expect(getArchetypeFeatFocusGrants(mk('Champion', 18, [])).length).toBe(0);
        const hero = getArchetypeFeatFocusGrants(mk('Champion', 19, []));
        expect(spellName(hero[0].spellId)).toBe("Hero's Defiance");
        expect(getArchetypeFeatFocusGrants(mk('Fighter', 19, [])).length).toBe(0);
    });
});

describe('Ranger warden feats', () => {
    it('Initiate / Advanced Warden: the chosen warden spell, a point each, repeatable with a different spell', () => {
        const ch = mk('Ranger', 8, [
            cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' }),
            cf('Initiate Warden', 2, { wardenSpell: 'Magic Hide' }),
            cf('Advanced Warden', 4, { wardenSpell: "Hunter's Luck" }),
        ]);
        expect(getArchetypeFeatFocusSpellIds(ch).map(spellName).sort()).toEqual(['Gravity Weapon', "Hunter's Luck", 'Magic Hide']);
        const r = recalculateCharacter(ch);
        expect(r.spellcasting?.focusSpells?.map(spellName).sort()).toEqual(['Gravity Weapon', "Hunter's Luck", 'Magic Hide']);
        expect(calculateMaxFocusPoints(r)).toBe(3);
        expect(parseFeatChoices(feat('Peerless Warden')).find(c => c.flag === 'wardenSpell')?.options?.map(o => o.value))
            .toEqual(["Hunter's Vision", 'Terrain Transposition']);
    });
    it('without a choice the feat grants nothing', () => {
        expect(getArchetypeFeatFocusSpellIds(mk('Ranger', 8, [cf('Masterful Warden', 6)]))).toEqual([]);
    });
});

describe('Monk Qi Spells family', () => {
    it('each feat grants the spell picked on the feat itself (repeatable)', () => {
        const ch = mk('Monk', 18, [
            cf('Qi Spells', 1, { qiSpell: 'Qi Rush' }),
            cf('Qi Spells', 2, { qiSpell: 'Inner Upheaval' }),
            cf('Advanced Qi Spells', 6, { qiSpell: 'Qi Blast' }),
            cf('Master Qi Spells', 12, { qiSpell: 'Touch of Death' }),
            cf('Grandmaster Qi Spells', 18, { qiSpell: 'Qi Form' }),
        ]);
        expect(getArchetypeFeatFocusSpellIds(ch).map(spellName).sort()).toEqual(['Inner Upheaval', 'Qi Blast', 'Qi Form', 'Qi Rush', 'Touch of Death']);
        expect(parseFeatChoices(feat('Master Qi Spells')).find(c => c.flag === 'qiSpell')?.options?.map(o => o.value)).toEqual(["Medusa's Wrath", 'Touch of Death']);
    });
});
