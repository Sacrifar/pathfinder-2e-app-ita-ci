import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { processClassSpellExtras } from './classSpellExtras';
import { getBloodMagicSelfModifiers, getBloodMagicDamageModifier } from './sorcererBloodMagic';
import { getSorcererRepertoireBonus, getGiftCantripLimitBonus, applySorcererFreeCasts, applyAncestralMage, getAncestralMageSpellIds, hasSorcererSoulsight, getBlessedBloodSpellNames } from './sorcererEvolutions';
import { getOptionalRollModifiers } from './situationalEffects';
import { calculateSpellSlots } from '../data/spellSlotProgression';

const classId = getClassIdByName('Sorcerer')!;
function sorc(level: number, feats: string[], spec = 'bloodline_imperial'): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: spec,
        feats: feats.map(f => ({ featId: f, level: 1 })),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'arcane', knownSpells: [], spellSlots: slots, focusSpells: [] },
    } as unknown as Character;
}

describe('Sorcerer evolution slots', () => {
    it('Divine Evolution aggiunge uno slot ristretto Heal/Harm al rango massimo', () => {
        const c = processClassSpellExtras(sorc(8, ['divine-evolution'], 'bloodline_angelic'));
        const slot = c.spellcasting!.restrictedSlots!.find(s => s.source === 'sorcerer-divine-evolution')!;
        expect(slot.rank).toBe(4);
        expect(slot.allowed).toEqual(['heal', 'harm']);
    });
    it('Primal Evolution accetta anche l _id Foundry', () => {
        const c = processClassSpellExtras(sorc(8, ['K3TasgeZLJQ84qtZ'], 'bloodline_fey'));
        expect(c.spellcasting!.restrictedSlots![0].allowed).toContain('summon-animal');
    });
    it('senza il talento non ci sono slot ristretti', () => {
        expect(processClassSpellExtras(sorc(8, [])).spellcasting!.restrictedSlots).toBeUndefined();
    });
    it('Bloodline Perfection: secondo slot di 10° rango solo a liv 20', () => {
        expect(processClassSpellExtras(sorc(20, ['bloodline-perfection'])).spellcasting!.spellSlots[10].max).toBe(2);
        expect(processClassSpellExtras(sorc(20, [])).spellcasting!.spellSlots[10].max).toBe(1);
        expect(processClassSpellExtras(sorc(19, ['bloodline-perfection'])).spellcasting!.spellSlots[10].max).toBe(1);
    });
    it('Greater Mental Evolution: +1 incantesimo noto per ogni rango lanciabile', () => {
        const c = sorc(16, ['greater-mental-evolution']);
        const bonus = getSorcererRepertoireBonus(c, c.spellcasting!.spellSlots);
        expect(Object.keys(bonus).map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
        expect(getSorcererRepertoireBonus(sorc(16, []), c.spellcasting!.spellSlots)).toEqual({});
    });
});

describe('Blood Magic', () => {
    it('Imperial offre +1 CA e +1 TS come modificatori opzionali', () => {
        const c = sorc(5, []);
        expect(getBloodMagicSelfModifiers(c)).toHaveLength(2);
        expect(getOptionalRollModifiers(c, 'ac').some(m => m.bonus === 1 && m.source === 'Blood Magic')).toBe(true);
        expect(getOptionalRollModifiers(c, 'will').some(m => m.source === 'Blood Magic')).toBe(true);
    });
    it('Aberrant: +2 Volonta, non Tempra', () => {
        const c = sorc(5, [], 'bloodline_aberrant');
        expect(getOptionalRollModifiers(c, 'will').some(m => m.bonus === 2)).toBe(true);
        expect(getOptionalRollModifiers(c, 'fortitude').some(m => m.source === 'Blood Magic')).toBe(false);
    });
    it('Undead: 1 danno void per rango sul tiro di danno', () => {
        const m = getBloodMagicDamageModifier(sorc(5, [], 'bloodline_undead'), 3)!;
        expect(m.bonus).toBe(3);
        expect(m.name).toContain('void');
        expect(getBloodMagicDamageModifier(sorc(5, [], 'bloodline_fey'), 3)).toBeNull();
    });
    it('non vale per altre classi', () => {
        const wiz = { classId: getClassIdByName('Wizard'), level: 5, classSpecializationId: 'bloodline_imperial' } as unknown as Character;
        expect(getBloodMagicSelfModifiers(wiz)).toEqual([]);
    });
});

describe('Limite trucchetti', () => {
    it('il trucchetto del lignaggio dello Stregone è già nei 5 totali, quello dell Oracolo no', () => {
        expect(getGiftCantripLimitBonus(sorc(1, []), 1)).toBe(0);
        const oracle = { classId: getClassIdByName('Oracle'), level: 1 } as unknown as Character;
        expect(getGiftCantripLimitBonus(oracle, 1)).toBe(1);
    });
});

describe('Talenti con lanci gratuiti e altri effetti', () => {
    it('Greater Vital Evolution: 2 lanci al giorno, uso conservato, tolto con il talento', () => {
        const c = applySorcererFreeCasts(sorc(16, ['greater-vital-evolution']));
        const r = c.customResources!.find(x => x.id === 'sorcerer-greater-vital-evolution')!;
        expect(r.max).toBe(2);
        const used = applySorcererFreeCasts({ ...c, customResources: c.customResources!.map(x => ({ ...x, current: 1 })) });
        expect(used.customResources!.find(x => x.id === 'sorcerer-greater-vital-evolution')!.current).toBe(1);
        expect(applySorcererFreeCasts({ ...used, feats: [] }).customResources).toEqual([]);
    });
    it('Greater Physical Evolution e Bloodline Conduit hanno la loro risorsa', () => {
        const ids = (applySorcererFreeCasts(sorc(20, ['greater-physical-evolution', 'bloodline-conduit'])).customResources || []).map(r => r.id);
        expect(ids).toEqual(['sorcerer-greater-physical-evolution', 'sorcerer-bloodline-conduit']);
    });
    it('Diverting Vortex: +1 stato alla CA opzionale', () => {
        const m = getOptionalRollModifiers(sorc(6, ['diverting-vortex']), 'ac').find(x => x.source === 'Diverting Vortex');
        expect(m?.bonus).toBe(1);
        expect(getOptionalRollModifiers(sorc(6, []), 'ac').some(x => x.source === 'Diverting Vortex')).toBe(false);
    });
    it('Ancestral Mage: gli incantesimi innati di ereditarieta entrano nel repertorio, non quelli di background', () => {
        const base = sorc(10, ['ancestral-mage']);
        const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [
            { spellId: 'heritageSpell', uses: 1, maxUses: 1, source: 'Fey-Touched', sourceType: 'heritage' },
            { spellId: 'bgSpell', uses: 1, maxUses: 1, source: 'Background', sourceType: 'background' },
        ] } } as Character;
        expect(getAncestralMageSpellIds(c)).toEqual(['heritageSpell']);
        const out = applyAncestralMage(c);
        expect(out.spellcasting!.knownSpells).toContain('heritageSpell');
        expect(out.spellcasting!.grantedSpells).toContain('heritageSpell');
        expect(applyAncestralMage(sorc(10, [])).spellcasting!.knownSpells).toEqual([]);
    });
    it('Soulsight e Blessed Blood sono riconosciuti', () => {
        expect(hasSorcererSoulsight(sorc(8, ['soulsight-sorcerer'], 'bloodline_aberrant'))).toBe(true);
        expect(hasSorcererSoulsight(sorc(8, []))).toBe(false);
        const c = { ...sorc(1, [{ featId: 'blessed-blood-sorcerer' }] as never), deityId: 'x' } as unknown as Character;
        expect(getBlessedBloodSpellNames(c)).toEqual([]);
    });
});

describe('Blessed Blood (Stregone)', () => {
    it('seconda classe Angelica con Sarenrae offre le due scelte rimaste senza impararle', async () => {
        const { getDeities } = await import('../data/deities');
        const { getFeaturePlanChoices } = await import('./featurePlanChoices');
        const sarenrae = getDeities().find(d => d.name === 'Sarenrae')!;
        const c = { ...sorc(9, []), skills: [], classId: getClassIdByName('Fighter'), classSpecializationId: undefined,
            secondaryClassId: classId, secondaryClassSpecializationId: 'bloodline_angelic', variantRules: { dualClass: true },
            deityId: sarenrae.id, feats: [{ featId: 'blessed-blood-sorcerer', level: 1, slotType: 'secondClass', choiceMap: { blessed0: 'Breathe Fire' } }],
        } as unknown as Character;
        const slots = getFeaturePlanChoices(c, { t: k => k, getName: e => e.name, language: 'en' }).filter(s => s.id.startsWith('blessed-blood'));
        expect.soft(slots.map(s => s.options.length)).toEqual([3, 2, 2]);
        for (const s of slots.slice(1)) expect.soft(s.options.map(o => o.value).sort()).toEqual(['Fireball', 'Wall of Fire']);
        expect(c.spellcasting!.knownSpells).toEqual([]);
    });

    it('accetta solo incantesimi della divinita e il planner offre 3 scelte', async () => {
        const { getDeities } = await import('../data/deities');
        const { getFeaturePlanChoices } = await import('./featurePlanChoices');
        const deity = getDeities().find(d => (d.spells || []).length >= 3)!;
        const names = deity.spells!.map(s => s.name);
        const base = { ...sorc(1, [], 'bloodline_angelic'), skills: [], deityId: deity.id } as unknown as Character;
        const c = { ...base, feats: [{ featId: 'blessed-blood-sorcerer', level: 1, choiceMap: { blessed0: names[0], blessed1: names[1], blessed2: 'Non Esiste' } }] } as unknown as Character;
        expect(getBlessedBloodSpellNames(c)).toEqual([names[0], names[1]]);
        const slots = getFeaturePlanChoices(c, { t: k => k, getName: e => e.name, language: 'en' }).filter(s => s.id.startsWith('blessed-blood'));
        expect(slots).toHaveLength(3);
    });
});
