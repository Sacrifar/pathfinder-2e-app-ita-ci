import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getSpells } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getValidKnownSpellIds, getSpellsKnownLimits, getCantripsKnownLimit } from './spellListData';
import { isSignatureSpell, getSignatureSpellLimit, getSpontaneousHeightenedSpells } from './spellHeightening';
import { getPreparableSpellIds } from './preparedSlots';
import { spellRowTraditionMismatch } from './spellPanelStats';
import { getItemSpellAccess } from './itemSpellAccess';
import { getSacredListSpellIds, getSacredPickOptions, getSacredPicks, hasSacredSignatureBenefit, needsSacredBenefitChoice } from './sacredSpells';
import { secondaryClassView } from './secondaryClassView';

const spell = (name: string) => getSpells().find(s => s.name === name)!;
const id = (name: string) => spell(name).id;

function caster(className: string, level: number, type: 'prepared' | 'spontaneous', feats: Character['feats']): Character {
    const classId = getClassIdByName(className)!;
    const spellSlots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) spellSlots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, skills: [], feats,
        spellcasting: { spellcastingType: type, tradition: 'arcane', knownSpells: [], spellSlots, focusSpells: [] },
    } as unknown as Character;
}
const feat = (choiceMap: Record<string, string> = {}, featId = 'sacred-spells') => ({ featId, level: 4, choiceMap }) as unknown as Character['feats'][number];
const picks = () => ({ sacredSpell0: id('Infuse Vitality'), sacredSpell1: id('Magic Stone') });

describe('Sacred Spells: la lista', () => {
    it('i sette incantesimi entrano nella lista, con slug e con _id, solo dal livello del talento', () => {
        expect(getSacredListSpellIds(caster('Wizard', 4, 'prepared', [feat()]))).toHaveLength(7);
        expect(getSacredListSpellIds(caster('Wizard', 4, 'prepared', [feat({}, 'bJbWM6zcOeDvCOiZ')]))).toHaveLength(7);
        expect(getSacredListSpellIds(caster('Wizard', 3, 'prepared', [feat()]))).toEqual([]);
        expect(getSacredListSpellIds(caster('Wizard', 4, 'prepared', []))).toEqual([]);
    });

    it('chi prepara da un libro può preparare i sacri anche senza averli nel libro', () => {
        expect(getPreparableSpellIds(caster('Wizard', 4, 'prepared', [feat()]))).toContain(id('Infuse Vitality'));
        expect(getPreparableSpellIds(caster('Wizard', 4, 'prepared', []))).not.toContain(id('Infuse Vitality'));
    });

    it('una bacchetta di un sacro fuori tradizione si lancia', () => {
        const wanded = spell('Infuse Vitality'); // solo divino
        expect(getItemSpellAccess(caster('Wizard', 4, 'prepared', []), undefined, wanded, 3).canCast).toBe(false);
        expect(getItemSpellAccess(caster('Wizard', 4, 'prepared', [feat()]), undefined, wanded, 3).status).toBe('ok');
    });

    it('niente avviso di tradizione sulla riga di un incantesimo da dedica', () => {
        const base = caster('Wizard', 4, 'prepared', []);
        const dedication = { ...base, spellcasting: { ...base.spellcasting!, archetypeCasting: 'Wizard Archetype' } };
        expect(spellRowTraditionMismatch(dedication, spell('Infuse Vitality'), false)).toBe(true);
        expect(spellRowTraditionMismatch({ ...dedication, feats: [feat()] }, spell('Infuse Vitality'), false)).toBe(false);
    });
});

describe('Sacred Spells: spontaneo con incantesimi firma', () => {
    const bard = (level: number, map = picks()) => caster('Bard', level, 'spontaneous', [feat(map)]);

    it('i due scelti sono nel repertorio, oltre il limite', () => {
        const c = bard(4);
        const all = getSpells();
        expect(getValidKnownSpellIds(c, all)).toEqual(expect.arrayContaining([id('Infuse Vitality'), id('Magic Stone')]));
        const without = caster('Bard', 4, 'spontaneous', []);
        expect(getSpellsKnownLimits(c, all)[1]).toBe(getSpellsKnownLimits(without, all)[1] + 2);
    });

    it('sono di firma senza consumare le firme normali e si innalzano', () => {
        const c = bard(4);
        expect(isSignatureSpell(c, id('Infuse Vitality'))).toBe(true);
        expect(getSignatureSpellLimit(c)).toBe(getSignatureSpellLimit(caster('Bard', 4, 'spontaneous', [])));
        expect(c.spellcasting!.signatureSpells).toBeUndefined();
        expect(getSpontaneousHeightenedSpells(c, [spell('Infuse Vitality')], 2).map(s => s.id)).toEqual([id('Infuse Vitality')]);
    });

    it('un trucchetto scelto alza il limite dei trucchetti', () => {
        const c = bard(4, { sacredSpell0: id('Void Warp'), sacredSpell1: id('Magic Stone') });
        expect(getCantripsKnownLimit(c)).toBe(getCantripsKnownLimit(caster('Bard', 4, 'spontaneous', [])) + 1);
        expect(isSignatureSpell(c, id('Void Warp'))).toBe(false);
    });

    it('si propongono solo i ranghi lanciabili; una scelta troppo alta resta salvata e torna salendo', () => {
        expect(getSacredPickOptions(bard(4)).map(s => s.id)).not.toContain(id('Sunburst'));
        const map = { sacredSpell0: id('Sunburst'), sacredSpell1: id('Magic Stone') };
        expect(getSacredPicks(bard(4, map)).map(s => s.id)).toEqual([id('Magic Stone')]);
        expect(getSacredPicks(bard(13, map)).map(s => s.id)).toEqual([id('Sunburst'), id('Magic Stone')]);
    });

    it('sotto il livello 4, senza talento o cambiando scelta non resta nulla', () => {
        const all = getSpells();
        expect(getValidKnownSpellIds(bard(3), all)).not.toContain(id('Infuse Vitality'));
        expect(isSignatureSpell(bard(3), id('Infuse Vitality'))).toBe(false);
        expect(getValidKnownSpellIds({ ...bard(4), feats: [] }, all)).not.toContain(id('Infuse Vitality'));
        expect(getValidKnownSpellIds(bard(4, { sacredSpell0: id('Magic Stone'), sacredSpell1: '' }), all)).not.toContain(id('Infuse Vitality'));
    });

    it('non vale per un preparato né per il blocco di una dedica', () => {
        expect(hasSacredSignatureBenefit(caster('Wizard', 4, 'prepared', [feat(picks())]))).toBe(false);
        const c = bard(4);
        expect(hasSacredSignatureBenefit({ ...c, spellcasting: { ...c.spellcasting!, archetypeCasting: 'Bard Archetype' } })).toBe(false);
    });

    it('Dual Class preparata + spontanea: si sceglie un beneficio solo e vale solo quello', () => {
        const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        const second = bard(4);
        const dual = (benefit?: string) => ({
            ...caster('Wizard', 4, 'prepared', [feat({ ...picks(), ...(benefit ? { sacredBenefit: benefit } : {}) })]),
            variantRules: { dualClass: true }, secondaryClassId: second.classId,
            secondarySpellcasting: { ...second.spellcasting!, builtForClassId: second.classId },
        } as Character);
        const rows = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.id.startsWith('sacred-spells-'));
        const preparable = (c: Character) => getPreparableSpellIds(c).includes(id('Infuse Vitality'));
        const signature = (c: Character) => isSignatureSpell(secondaryClassView(c)!, id('Infuse Vitality'));

        // Senza scelta: solo la riga del beneficio, nessuno dei due vale
        expect(rows(dual()).map(r => r.options.map(o => o.value))).toEqual([['prepared', 'signature']]);
        expect([preparable(dual()), signature(dual())]).toEqual([false, false]);
        expect(getSacredListSpellIds(dual())).toHaveLength(7);

        expect(rows(dual('prepared'))).toHaveLength(1);
        expect([preparable(dual('prepared')), signature(dual('prepared'))]).toEqual([true, false]);

        expect(rows(dual('signature'))).toHaveLength(3);
        expect([preparable(dual('signature')), signature(dual('signature'))]).toEqual([false, true]);
        expect(getValidKnownSpellIds(secondaryClassView(dual('signature'))!, getSpells())).toContain(id('Magic Stone'));

        // Spenta la variante, la scelta salvata non conta: il Mago torna col suo beneficio
        expect(preparable({ ...dual('signature'), variantRules: { dualClass: false } as Character['variantRules'] })).toBe(true);
    });

    it('Dual Class con la parte preparata data da una dedica (Guerriero con Dedizione del Mago + Bardo): si sceglie anche lì', () => {
        const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        const second = bard(4);
        const base = caster('Wizard', 4, 'prepared', []);
        const dual = (benefit: string) => ({
            ...base, classId: getClassIdByName('Fighter')!,
            feats: [feat({ ...picks(), sacredBenefit: benefit }), { featId: 'wizard-dedication', level: 2 } as Character['feats'][number]],
            spellcasting: { ...base.spellcasting!, archetypeCasting: 'Wizard Archetype' },
            variantRules: { dualClass: true }, secondaryClassId: second.classId,
            secondarySpellcasting: { ...second.spellcasting!, builtForClassId: second.classId },
        } as Character);
        // La parte preparata da dedica si sceglie già dalla lista: nella scheda cambia solo il repertorio del Bardo
        const rows = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.id.startsWith('sacred-spells-'));
        expect(rows(dual('prepared')).map(r => r.options.map(o => o.value))).toEqual([['prepared', 'signature']]);
        expect(getSacredPicks(secondaryClassView(dual('prepared'))!)).toEqual([]);
        expect(rows(dual('signature'))).toHaveLength(3);
        expect(getSacredPicks(secondaryClassView(dual('signature'))!)).toHaveLength(2);
    });

    it('Dual Class con due dediche, la prima spontanea e la seconda preparata (Bardo e Necromante): la scelta compare', () => {
        const second = caster('Sorcerer', 4, 'spontaneous', []);
        const dedication = (featId: string) => ({ featId, level: 2 }) as Character['feats'][number];
        const c = {
            ...caster('Fighter', 4, 'spontaneous', []), classId: getClassIdByName('Fighter')!,
            feats: [feat(picks()), dedication('bard-dedication'), dedication('necromancer-dedication')],
            variantRules: { dualClass: true }, secondaryClassId: second.classId,
            secondarySpellcasting: { ...second.spellcasting!, builtForClassId: second.classId },
        } as Character;
        expect(needsSacredBenefitChoice(c)).toBe(true);
        expect(needsSacredBenefitChoice(secondaryClassView(c)!)).toBe(true);
    });

    it('Dual Class spontanea + preparata (ordine inverso): la scelta vale anche nella vista della seconda classe', () => {
        const second = caster('Wizard', 4, 'prepared', []);
        const dual = (benefit: string) => ({
            ...bard(4, { ...picks(), sacredBenefit: benefit } as ReturnType<typeof picks>),
            variantRules: { dualClass: true }, secondaryClassId: second.classId,
            secondarySpellcasting: { ...second.spellcasting!, builtForClassId: second.classId },
        } as Character);
        expect(getPreparableSpellIds(secondaryClassView(dual('prepared'))!)).toContain(id('Infuse Vitality'));
        expect(getSacredPicks(dual('prepared'))).toEqual([]);
        expect(getPreparableSpellIds(secondaryClassView(dual('signature'))!)).not.toContain(id('Infuse Vitality'));
        expect(getSacredPicks(dual('signature'))).toHaveLength(2);
    });

    it('Dual Class con due classi spontanee: i due scelti stanno solo nel repertorio della prima', () => {
        const second = caster('Sorcerer', 4, 'spontaneous', []);
        const c: Character = {
            ...bard(4), variantRules: { dualClass: true } as Character['variantRules'], secondaryClassId: second.classId,
            secondarySpellcasting: { ...second.spellcasting!, builtForClassId: second.classId },
        };
        const view = secondaryClassView(c)!;
        expect(getSacredPicks(c)).toHaveLength(2);
        expect(getSacredPicks(view)).toEqual([]);
        expect(getSpellsKnownLimits(view, getSpells())[1]).toBe(getSpellsKnownLimits({ ...view, feats: [] }, getSpells())[1]);
        expect(getSacredListSpellIds(view)).toHaveLength(7); // la lista vale per entrambe
    });

    it('il planner propone le due scelte, senza ripetere l\'altra', () => {
        const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        const slots = getFeaturePlanChoices(bard(4, { sacredSpell0: id('Magic Stone'), sacredSpell1: '' }), labels).filter(s => s.id.startsWith('sacred-spells-'));
        expect(slots).toHaveLength(2);
        expect(slots[0].value).toBe(id('Magic Stone'));
        expect(slots[1].options.map(o => o.value)).not.toContain(id('Magic Stone'));
        expect(slots[1].options.map(o => o.value)).toContain(id('Infuse Vitality'));
    });
});
