import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { recalculateCharacter } from './characterRecalculator';
import { parseFeatChoices } from './featChoiceParsing';
import { getSpellcastingStats } from './spellStats';
import { getArchetypeFeatFocusPoints, getArchetypeFeatFocusSpellIds, getPerfectKiProficiency, PERFECT_KI_SPELLS } from './archetypeSpellFeats';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string | undefined) => getSpells().find(s => s.id === id)?.name;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
const mk = (className: string, level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, feats,
}) as unknown as Character;

describe('Awakened Jewel: occult cantrip picked on the feat, innate at will', () => {
    const jewel = feat('Awakened Jewel');
    const entry = (choice?: string, level = 1) => ({
        featId: jewel.rawId || jewel.id, level, source: 'ancestry' as const,
        ...(choice ? { choices: [choice], choiceMap: { spell: choice } } : {}),
    });
    const innateIds = (c: Character) => (c.spellcasting?.innateSpells ?? []).map(s => s.spellId);

    it('offers only occult cantrips as the pick', () => {
        const slots = getFeatPlanChoices(mk('Fighter', 1, [entry()]), labels);
        const slot = slots.find(s => s.id.endsWith('-spell'));
        expect(slot).toBeTruthy();
        expect(slot!.options.length).toBeGreaterThan(5);
        const options = slot!.options.map(o => getSpells().find(s => s.id === o.value)!);
        expect(options.every(s => s.rank === 0 && s.traditions.includes('occult'))).toBe(true);
        expect(options.map(s => s.name)).toContain('Detect Magic');
    });

    it('without a pick no innate spell; with a pick it is innate at will, even after the level goes down', () => {
        expect(innateIds(recalculateCharacter(mk('Fighter', 3, [entry()])))).toEqual([]);
        const picked = recalculateCharacter(mk('Fighter', 3, [entry(spellId('Detect Magic'))]));
        expect(innateIds(picked)).toEqual([spellId('Detect Magic')]);
        expect(picked.spellcasting?.innateSpells?.[0]).toMatchObject({ tradition: 'occult', maxUses: 999 }) // 999 = at will;
    });

    it('below the feat level the effect goes away but the pick stays on the feat', () => {
        const base = mk('Fighter', 5, [entry(spellId('Detect Magic'), 5)]);
        expect(innateIds(recalculateCharacter(base))).toEqual([spellId('Detect Magic')]);
        const lower = recalculateCharacter({ ...base, level: 3 });
        expect(innateIds(lower)).toEqual([]);
        expect(lower.feats[0].choiceMap?.spell).toBe(spellId('Detect Magic'));
        expect(innateIds(recalculateCharacter({ ...lower, level: 5 }))).toEqual([spellId('Detect Magic')]);
    });
});

describe('Student of Perfection: Perfect Ki feats follow the School of Perfection', () => {
    const ded = (element?: string) => ({
        featId: feat('Student of Perfection Dedication').id, level: 2, source: 'class' as const,
        ...(element ? { choiceMap: { houseOfPerfectionElement: element } } : {}),
    });
    const cf = (name: string, level: number) => ({ featId: feat(name).id, level, source: 'class' as const });
    const allFour = [cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10), cf('Perfect Ki Exemplar', 14), cf('Perfect Ki Grandmaster', 18)];

    it('the Dedication already offers the four schools as a choice', () => {
        const choice = parseFeatChoices(feat('Student of Perfection Dedication')).find(c => c.flag === 'houseOfPerfectionElement');
        expect(choice?.options?.map(o => o.value)).toEqual(['fire', 'water', 'air', 'earth']);
    });

    it.each(Object.entries(PERFECT_KI_SPELLS))('%s school: each feat grants its own qi spell, all exist', (element, names) => {
        const ch = mk('Fighter', 20, [ded(element), ...allFour]);
        expect(getArchetypeFeatFocusSpellIds(ch).map(spellName)).toEqual(names);
    });

    it('spot check: Unblinking Flame, Adept to Grandmaster', () => {
        const ids = getArchetypeFeatFocusSpellIds(mk('Fighter', 20, [ded('fire'), ...allFour]));
        expect(ids.map(spellName)).toEqual(['Unblinking Flame Revelation', 'Unblinking Flame Aura', 'Unblinking Flame Emblem', 'Unblinking Flame Ignition']);
    });

    it('school not picked: no spell and no focus point', () => {
        const ch = mk('Fighter', 20, [ded(), ...allFour]);
        expect(getArchetypeFeatFocusSpellIds(ch)).toEqual([]);
        expect(getArchetypeFeatFocusPoints(ch, 0)).toBe(0);
        const out = recalculateCharacter(ch);
        expect(out.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(out.spellcasting?.focusPool?.max ?? 0).toBe(0);
    });

    it('school picked: the spells reach the focus spells, the pool grows by one point per feat and the DC rank follows', () => {
        const adept = recalculateCharacter(mk('Fighter', 6, [ded('water'), cf('Perfect Ki Adept', 6)]));
        expect(adept.spellcasting?.focusSpells?.map(spellName)).toEqual(['Unbreaking Wave Advance']);
        expect(adept.spellcasting?.focusPool?.max).toBe(1);
        expect(adept.spellcasting?.tradition).toBe('occult');
        expect(getSpellcastingStats(adept).proficiency).toBe('trained');

        // the DC rank follows through the one base statistic, read (the stored placeholder block is never written with it)
        const expert = recalculateCharacter(mk('Fighter', 10, [ded('water'), cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10)]));
        expect(expert.spellcasting?.focusSpells?.map(spellName)).toEqual(['Unbreaking Wave Advance', 'Unbreaking Wave Vapor']);
        expect(expert.spellcasting?.focusPool?.max).toBe(2);
        expect(getSpellcastingStats(expert).proficiency).toBe('expert');

        const master = recalculateCharacter(mk('Fighter', 18, [ded('water'), ...allFour]));
        expect(master.spellcasting?.focusPool?.max).toBe(3); // 4 points, capped at 3
        expect(getSpellcastingStats(master).proficiency).toBe('master');
        expect(getPerfectKiProficiency(mk('Fighter', 18, [ded('water'), ...allFour]))).toBe('master');
    });

    it('lowering the level drops the high feats but keeps them stored, and the rank goes back', () => {
        const high = mk('Fighter', 18, [ded('earth'), ...allFour]);
        const low = recalculateCharacter({ ...high, level: 8 });
        expect(chosenFeats(low.feats)).toHaveLength(5);
        expect(low.spellcasting?.focusSpells?.map(spellName)).toEqual(['Untwisting Iron Buffer']);
        expect(getSpellcastingStats(low).proficiency).toBe('trained');
        expect(recalculateCharacter({ ...low, level: 18 }).spellcasting?.focusSpells).toHaveLength(4);
    });
});

describe('Correzione dopo revisione: Holy Bloom con Saggezza, il grado di Perfect Ki e la statistica base (non piu\' solo occulta)', () => {
    const ded = { featId: feat('Student of Perfection Dedication').id, level: 2, source: 'class' as const, choiceMap: { houseOfPerfectionElement: 'fire' } };
    const cf = (name: string, level: number, choiceMap?: Record<string, string>) => ({ featId: feat(name).id, level, source: 'class' as const, ...(choiceMap ? { choiceMap } : {}) });
    const roseWarden = cf('Rose Warden Dedication', 2);
    const holyBloom = cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' });
    const grandmaster = [cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10), cf('Perfect Ki Exemplar', 14), cf('Perfect Ki Grandmaster', 18)];

    it('Holy Bloom: the spellcasting attribute is Wisdom (divine)', () => {
        const ch = recalculateCharacter(mk('Fighter', 4, [roseWarden, holyBloom]));
        expect(ch.spellcasting?.keyAbility).toBe('wis');
        expect(ch.spellcasting?.tradition).toBe('divine');
        expect(ch.spellcasting?.proficiency).toBe('trained');
    });

    it('non-regression: Shadow Magic (occult) keeps Charisma; Perfect Ki alone is occult with Wisdom (SR8b)', () => {
        const shadow = recalculateCharacter(mk('Fighter', 10, [cf('Shadowdancer Dedication', 8), cf('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' })]));
        expect(shadow.spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'cha' });
        // SR8b (point 7): Student of Perfection gives the Qi Spells feat "as a monk does" (qi spells: key attribute Wisdom), occult
        const perfect = recalculateCharacter(mk('Fighter', 18, [ded, ...grandmaster]));
        expect(perfect.spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
        expect(getSpellcastingStats(perfect).proficiency).toBe('master'); // il grado e' la base, letta (il blocco salvato non e' scritto con la base)
    });

    // SUPERATO (coordinatore 2026-11-19, modello «una statistica base unica», Foundry item/feat/document.ts:171-174): Perfect Ki Grandmaster ha `subfeatures`
    // rank 3 e alza la statistica unica, quindi anche un blocco divino (Holy Bloom per primo) e' maestro; tradizione e caratteristica restano quelle del blocco.
    it('the raise is the one base statistic (no longer occult only): with a divine block (Holy Bloom first) the rank is master too', () => {
        const divine = recalculateCharacter(mk('Fighter', 18, [roseWarden, holyBloom, ded, ...grandmaster]));
        expect(divine.spellcasting?.tradition).toBe('divine');
        expect(getSpellcastingStats(divine).proficiency).toBe('master'); // prima: non alzato (solo occulto); ora la base, letta
        expect(divine.spellcasting?.keyAbility).toBe('wis');
    });

    it('an occult class caster keeps its own higher rank and never goes lower or above the feat rank', () => {
        const bard = recalculateCharacter(mk('Bard', 18, [ded, ...grandmaster]));
        expect(bard.spellcasting?.tradition).toBe('occult');
        expect(bard.spellcasting?.proficiency).toBe('master'); // class master (15) = Perfect Ki Grandmaster
        expect(recalculateCharacter(mk('Bard', 18, [])).spellcasting?.proficiency).toBe('master');
    });

    it('Monk with qi spells (divine class block, already expert at 9): Perfect Ki gives nothing above the class rank and never changes the block (tradition divine / Wisdom)', () => {
        // SR8b: the divine Monk block exists only with a qi spell. Monk (expert 9, master 17) and Perfect Ki (expert 10, master 18) reach the same ranks, so no case can
        // discriminate here: the test only fixes that the block is untouched and the effective rank equals the class rank, with and without the feat.
        const qi = cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' });
        const plain = recalculateCharacter(mk('Monk', 10, [qi, ded, cf('Perfect Ki Adept', 6)]));
        const expert = recalculateCharacter(mk('Monk', 10, [qi, ded, cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10)]));
        expect(expert.spellcasting).toMatchObject({ tradition: 'divine', keyAbility: 'wis' });
        expect(expert.spellcasting?.proficiency).toBe(plain.spellcasting?.proficiency);
        expect(getSpellcastingStats(expert).proficiency).toBe('expert');
        expect(getSpellcastingStats(plain).proficiency).toBe('expert');
    });

    it('Monk without qi spells has no divine block (SR8b): like a Fighter (trained placeholder), the rank is raised by Perfect Ki Expert in reading (trained without it)', () => {
        const without = recalculateCharacter(mk('Monk', 10, [ded, cf('Perfect Ki Adept', 6)]));
        const expert = recalculateCharacter(mk('Monk', 10, [ded, cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10)]));
        expect(expert.spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'wis', proficiency: 'trained' }); // salvato: il segnaposto, mai scritto con la base
        expect(getSpellcastingStats(without).proficiency).toBe('trained'); // discrimina: il grado di classe del Monaco (esperto) non arriva senza la fonte
        expect(getSpellcastingStats(expert).proficiency).toBe('expert');
    });
});
