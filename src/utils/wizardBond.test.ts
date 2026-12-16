import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import {
    applyWizardBondResources, spendDrainBondedItem, getDrainBondedItemUses, getScrollAdeptCount,
    hasBondedFocusActive, getSecondSpellMode, DRAIN_RESOURCE_ID, LINKED_FOCUS_RESOURCE_ID,
} from './wizardBond';
import {
    getRootedWisdomBranches, getCharacterRootedBranch, getAllCurriculumSpells, getWizardArcaneSchools, ROOTED_WISDOM_SCHOOL_ID,
} from './wizardArcaneSchool';
import { prepareSpellInSlot, prepareAltSpellInSlot, clearAltSpellInSlot, castPreparedSlot, restorePreparedSlot, resetPreparedSlots, clearPreparedSlot } from './preparedSlots';
import { processClassSpellExtras } from './classSpellExtras';
import { getSpells } from '../data/pf2e-loader';
import { FEAT_SUPPLEMENT_RULES } from '../data/featSupplementRules';

const spellId = (name: string) => getSpells().find(sp => sp.name === name)!.id;
const WIZARD = 'RwjIZzIxzPpUglnK';
const feat = (featId: string, level: number) => ({ featId, level, slotType: 'class' });

function wizard(over: Record<string, unknown> = {}): Character {
    return {
        classId: WIZARD,
        level: 14,
        feats: [],
        customResources: [],
        spellcasting: {
            proficiency: 'expert',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 7: { max: 2, used: 0 } },
            focusPool: { current: 0, max: 1 },
        },
        ...over,
    } as unknown as Character;
}

const find = (c: Character, id: string) => (c.customResources || []).find(r => r.id === id);

describe('Mago: Drain Bonded Item e risorse del legame', () => {
    it('Arcane Bond: Drain Bonded Item 1/giorno; solo per il Mago', () => {
        const c = applyWizardBondResources(wizard());
        expect(find(c, DRAIN_RESOURCE_ID)).toMatchObject({ max: 1, current: 1, frequency: 'daily' });
        const other = applyWizardBondResources({ ...wizard(), classId: 'altra-classe' } as Character);
        expect(find(other, DRAIN_RESOURCE_ID)).toBeUndefined();
    });

    it('Superior Bond: un uso extra (solo se il talento e attivo al livello attuale)', () => {
        const withFeat = wizard({ feats: [feat('superior-bond', 14)] });
        expect(getDrainBondedItemUses(withFeat)).toBe(2);
        const tooHigh = wizard({ level: 10, feats: [feat('superior-bond', 14)] });
        expect(getDrainBondedItemUses(tooHigh)).toBe(1);
    });

    it('Teoria Magica Unificata: un uso per rango lanciabile (+1 Superior Bond)', () => {
        const umtId = Object.values(getWizardArcaneSchools()).find(s => s.name === 'School of Unified Magical Theory')!.id;
        const c = wizard({ classSpecializationId: umtId });
        expect(getDrainBondedItemUses(c)).toBe(7);
        expect(getDrainBondedItemUses({ ...c, feats: [feat('superior-bond', 14)] } as Character)).toBe(8);
    });

    it('Linked Focus: la risorsa rigenera 1 PF una volta al giorno, solo su incantesimo di curriculum', () => {
        const c = applyWizardBondResources(wizard({ feats: [feat('linked-focus', 4), feat('superior-bond', 14)] }));
        const noCurr = spendDrainBondedItem(c, false)!;
        expect(find(noCurr, DRAIN_RESOURCE_ID)!.current).toBe(1);
        expect(noCurr.spellcasting!.focusPool!.current).toBe(0);
        const curr = spendDrainBondedItem(c, true)!;
        expect(curr.spellcasting!.focusPool!.current).toBe(1);
        expect(find(curr, LINKED_FOCUS_RESOURCE_ID)!.current).toBe(0);
        // secondo Drain su curriculum: Linked Focus esaurito, nessun PF in piu
        const again = spendDrainBondedItem({ ...curr, spellcasting: { ...curr.spellcasting!, focusPool: { current: 0, max: 1 } } } as Character, true)!;
        expect(again.spellcasting!.focusPool!.current).toBe(0);
        // nessun uso rimasto
        expect(spendDrainBondedItem(again, false)).toBeNull();
    });

    it('il ricalcolo mantiene gli usi spesi e riduce al nuovo massimo', () => {
        let c = applyWizardBondResources(wizard({ feats: [feat('superior-bond', 14)] }));
        c = spendDrainBondedItem(c, false)!;
        expect(find(applyWizardBondResources(c), DRAIN_RESOURCE_ID)!.current).toBe(1);
        // livello basso: il talento non conta piu, massimo 1
        const down = applyWizardBondResources({ ...c, level: 10 } as Character);
        expect(find(down, DRAIN_RESOURCE_ID)).toMatchObject({ max: 1, current: 1 });
    });

    it('Infinite Possibilities e Scroll Adept (2/3/4 pergamene per competenza)', () => {
        const c = applyWizardBondResources(wizard({ feats: [feat('infinite-possibilities', 18), feat('scroll-adept', 10)], level: 18 }));
        expect(find(c, 'wizard-infinite-possibilities')).toMatchObject({ max: 1 });
        expect(find(c, 'wizard-scroll-adept')!.max).toBe(2);
        const master = { ...wizard(), spellcasting: { ...wizard().spellcasting, proficiency: 'master' } } as Character;
        expect(getScrollAdeptCount(master)).toBe(3);
        expect(getScrollAdeptCount({ ...master, spellcasting: { ...master.spellcasting!, proficiency: 'legendary' } } as Character)).toBe(4);
    });

    it('Bonded Focus: Refocus riempie la riserva (rilevatore)', () => {
        expect(hasBondedFocusActive(wizard({ feats: [feat('bonded-focus', 14)] }))).toBe(true);
        expect(hasBondedFocusActive(wizard())).toBe(false);
        expect(hasBondedFocusActive(wizard({ level: 12, feats: [feat('bonded-focus', 14)] }))).toBe(false);
    });
});

describe('integrazione con processClassSpellExtras', () => {
    it('crea la risorsa Drain per il Mago e conserva gli usi spesi a ogni passaggio', () => {
        const base = wizard({ level: 5, spellcasting: { proficiency: 'trained', tradition: 'arcane', spellSlots: {}, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } } });
        const once = processClassSpellExtras(base);
        expect(find(once, DRAIN_RESOURCE_ID)).toMatchObject({ max: 1, current: 1 });
        const spent = spendDrainBondedItem(once, false)!;
        expect(find(processClassSpellExtras(spent), DRAIN_RESOURCE_ID)!.current).toBe(0);
    });
});

describe('Scuola della Saggezza Radicata: rami secondari', () => {
    it('legge i 5 rami con il curriculum aggiuntivo dalla descrizione Foundry', () => {
        const branches = getRootedWisdomBranches();
        expect(branches.map(b => b.name).sort()).toEqual(['Cascade Bearers', 'Emerald Boughs', 'Rain-Scribes', 'Tempest-Sun Mages', 'Uzunjati']);
        const cascade = branches.find(b => b.name === 'Cascade Bearers')!;
        expect(cascade.curriculumSpells.cantrips).toContain(spellId('Telekinetic Projectile'));
        expect(cascade.curriculumSpells.rank1).toHaveLength(2);
    });

    it('il ramo scelto si aggiunge al curriculum solo con la scuola Rooted Wisdom', () => {
        const branch = getRootedWisdomBranches().find(b => b.name === 'Uzunjati')!;
        const base = wizard({ classSpecializationId: ROOTED_WISDOM_SCHOOL_ID });
        const withBranch = { ...base, wizardRootedBranch: branch.id } as Character;
        expect(getCharacterRootedBranch(withBranch)?.name).toBe('Uzunjati');
        const before = getAllCurriculumSpells(base);
        const after = getAllCurriculumSpells(withBranch);
        expect(after.length).toBeGreaterThan(before.length);
        expect(after).toContain(spellId('Daze'));
        expect(before).not.toContain(spellId('Daze'));
        // altra scuola: il ramo e ignorato
        const otherSchool = Object.keys(getWizardArcaneSchools()).find(id => id !== ROOTED_WISDOM_SCHOOL_ID)!;
        expect(getCharacterRootedBranch({ ...withBranch, classSpecializationId: otherSchool } as Character)).toBeNull();
    });
});

describe('Spell Protection Array', () => {
    it('toggle +1 stato ai tiri salvezza', () => {
        expect(FEAT_SUPPLEMENT_RULES['spell-protection-array']).toEqual([
            expect.objectContaining({ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: ['self:effect:spell-protection-array'] }),
        ]);
    });
});

describe('Split Slot e Spell Combination (secondo incantesimo nello slot, solo Mago con il talento)', () => {
    const slots = { 1: { max: 3, used: 0 }, 3: { max: 2, used: 0 }, 5: { max: 2, used: 0 } };
    const base = (feats: ReturnType<typeof feat>[], cls = WIZARD) => {
        const c = wizard({ level: 20, feats, classId: cls });
        c.spellcasting = { ...c.spellcasting!, spellSlots: slots, spellcastingType: 'prepared' } as never;
        return c;
    };

    it('nessun secondo incantesimo senza talento o per altre classi', () => {
        expect(getSecondSpellMode(base([]), 3, 0)).toBeNull();
        expect(getSecondSpellMode(base([feat('split-slot', 6), feat('spell-combination', 20)], 'altra-classe'), 3, 0)).toBeNull();
    });

    it('Split Slot: solo sotto il rango massimo e un solo slot diviso', () => {
        let c = base([feat('split-slot', 6)]);
        expect(getSecondSpellMode(c, 5, 0)).toBeNull(); // rango massimo
        expect(getSecondSpellMode(c, 3, 1)).toBe('split');
        c = prepareSpellInSlot(c, 3, 1, 'spell-a', 3);
        c = prepareAltSpellInSlot(c, 3, 1, 'spell-b', 2, false, getSecondSpellMode);
        expect(c.spellcasting!.preparedSlots![3][1]).toMatchObject({ spellId: 'spell-a', altSpellId: 'spell-b' });
        expect(getSecondSpellMode(c, 3, 1)).toBe('split');
        expect(getSecondSpellMode(c, 1, 0)).toBeNull(); // gia usato un altro slot
    });

    it('Split Slot: il lancio sceglie un incantesimo e l altro svanisce; riposo e ripristino lo mantengono', () => {
        let c = base([feat('split-slot', 6)]);
        c = prepareSpellInSlot(c, 3, 0, 'spell-a', 3);
        c = prepareAltSpellInSlot(c, 3, 0, 'spell-b', 3, false, getSecondSpellMode);
        const castAlt = castPreparedSlot(c, 3, 0, 'alt');
        expect(castAlt.spellcasting!.preparedSlots![3][0]).toEqual({ spellId: 'spell-b', expended: true });
        expect(castAlt.spellcasting!.spellSlots[3].used).toBe(1);
        expect(restorePreparedSlot(castAlt, 3, 0).spellcasting!.preparedSlots![3][0]).toEqual({ spellId: 'spell-b' });
        expect(castPreparedSlot(c, 3, 0).spellcasting!.preparedSlots![3][0]).toEqual({ spellId: 'spell-a', expended: true });
        expect(clearAltSpellInSlot(c, 3, 0).spellcasting!.preparedSlots![3][0]).toEqual({ spellId: 'spell-a' });
    });

    it('Spell Combination: slot 0 dei ranghi >= 3, partner di almeno 2 ranghi sotto, entrambi restano dopo il lancio', () => {
        let c = base([feat('spell-combination', 20)]);
        expect(getSecondSpellMode(c, 1, 0)).toBeNull();
        expect(getSecondSpellMode(c, 3, 1)).toBeNull();
        expect(getSecondSpellMode(c, 3, 0)).toBe('combination');
        const first = spellId('Fear');
        const second = spellId('Charm');
        c = prepareSpellInSlot(c, 5, 0, first, 1);
        expect(prepareAltSpellInSlot(c, 5, 0, second, 4, true, getSecondSpellMode)).toBe(c); // rango 4 non e 2 ranghi sotto
        c = prepareAltSpellInSlot(c, 5, 0, second, 1, true, getSecondSpellMode);
        expect(c.spellcasting!.preparedSlots![5][0]).toMatchObject({ altSpellId: second, combined: true });
        const cast = castPreparedSlot(c, 5, 0);
        expect(cast.spellcasting!.preparedSlots![5][0]).toMatchObject({ spellId: first, altSpellId: second, combined: true, expended: true });
        const rested = resetPreparedSlots(cast);
        expect(rested.spellcasting!.preparedSlots![5][0]).toEqual({ spellId: first, altSpellId: second, combined: true });
        expect(clearPreparedSlot(rested, 5, 0).spellcasting!.preparedSlots![5][0]).toEqual({ spellId: null });
    });
});
