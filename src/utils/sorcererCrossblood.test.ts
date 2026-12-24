import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { processClassSpellExtras } from './classSpellExtras';
import { getSecondaryBloodline, getSecondaryExemplar, getCrossbloodGiftOptions, getCrossbloodGiftPicks } from './sorcererCrossblood';
import { getBloodMagicSelfModifiers, getBloodMagicDamageModifiers } from './sorcererBloodMagic';
import { setBloodMagicChoice } from './sorcererBloodMagicEffects';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatPlanChoices } from './featPlanChoices';
import { it as italian } from '../i18n/it';

const classId = getClassIdByName('Sorcerer')!;
function sorc(level: number, feats: Array<{ featId: string; choiceMap?: Record<string, string> }>, spec = 'bloodline_imperial'): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: spec, skills: [],
        feats: feats.map(f => ({ level: 8, ...f })),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'arcane', knownSpells: [], spellSlots: slots, focusSpells: [] },
    } as unknown as Character;
}
const cross = (bloodline: string, extra: Record<string, string> = {}) => ({ featId: 'crossblooded-evolution', choiceMap: { bloodline, ...extra } });

describe('Crossblooded Evolution', () => {
    it('legge il lignaggio secondario dalla scelta del talento, solo se il talento e\' alla portata', () => {
        expect(getSecondaryBloodline(sorc(8, [cross('undead')]))).toBe('undead');
        expect(getSecondaryBloodline(sorc(8, [cross('bloodline_fey')]))).toBe('fey');
        // chiave reale prodotta dal piano: <feat>_<flag>_<indice>
        const planned = (v: string) => ({ featId: 'crossblooded-evolution', choiceMap: { 'crossblooded-evolution_bloodline_0': v } });
        expect(getSecondaryBloodline(sorc(8, [planned('draconic')]))).toBe('draconic');
        expect(getSecondaryBloodline(sorc(8, [planned('bloodline_fey')]))).toBe('fey');
        expect(getSecondaryBloodline(sorc(7, [cross('undead')]))).toBeUndefined();
        expect(getSecondaryBloodline(sorc(8, [cross('inventato')]))).toBeUndefined();
        expect(getSecondaryBloodline(sorc(8, []))).toBeUndefined();
    });
    it('conosce il Blood Magic del lignaggio secondario (bonus e danno extra): offerto solo se scelto, di default vale la stirpe primaria', () => {
        const c = sorc(8, [cross('aesir')]);
        // senza scelta: solo la stirpe primaria (Imperial), un solo effetto alla volta
        const idsDefault = getBloodMagicSelfModifiers(c).map(m => m.id);
        expect(idsDefault.every(i => i.includes('bloodline_imperial'))).toBe(true);
        expect(idsDefault.length).toBe(2);
        expect(getBloodMagicDamageModifiers(c, 4)).toEqual([]);
        // scelto il secondario: solo il suo
        const chosen = setBloodMagicChoice(c, 'bloodline_aesir');
        expect(getBloodMagicSelfModifiers(chosen).map(m => m.id).every(i => i.includes('bloodline_aesir'))).toBe(true);
        expect(getBloodMagicDamageModifiers(chosen, 4).map(m => m.name)).toEqual(['Blood Magic (electricity)']);
        expect(getBloodMagicDamageModifiers(sorc(8, []), 4)).toEqual([]);
    });
    it('Draconic secondario: Scaly Hide (+1 CA) tra i modificatori opzionali (se scelto), con atomo condizione tradotto', async () => {
        const base = sorc(8, [cross('draconic', { secondaryExemplar: 'arcane' })]);
        expect(getBloodMagicSelfModifiers(base).map(m => m.name)).toEqual(['Blood Magic — Imperious Defense (AC)', 'Blood Magic — Imperious Defense (saves)']);
        expect(getBloodMagicSelfModifiers(base).map(m => m.nameIt)).toEqual(['Magia del Sangue — Difesa Imperiosa (CA)', 'Magia del Sangue — Difesa Imperiosa (TS)']);
        const mods = getBloodMagicSelfModifiers(setBloodMagicChoice(base, 'bloodline_draconic'));
        expect(mods.map(m => m.name)).toEqual(['Blood Magic — Scaly Hide']);
        const { en } = await import('../i18n/en');
        const { it: itDict } = await import('../i18n/it');
        for (const m of mods) for (const c of m.conditions) {
            expect((en as Record<string, string>)[`situational.situation.${c}`]).toBe('Blood Magic active (1 round)');
            expect((itDict as Record<string, string>)[`situational.situation.${c}`]).toContain('Magia del Sangue');
        }
    });
    it('Elemental secondario: tipo di danno dall\'influenza scelta', () => {
        const c = sorc(8, [cross('elemental', { secondaryExemplar: 'fire' })]);
        expect(getSecondaryExemplar(c)).toBe('fire');
        expect(getBloodMagicDamageModifiers(c, 2)).toEqual([]); // senza scelta vale la stirpe primaria
        expect(getBloodMagicDamageModifiers(setBloodMagicChoice(c, 'bloodline_elemental'), 2)[0].name).toBe('Blood Magic (fire)');
        expect(getBloodMagicDamageModifiers(setBloodMagicChoice(sorc(8, [cross('elemental')]), 'bloodline_elemental'), 2)).toEqual([]);
    });
    it('il planner propone l\'influenza del lignaggio secondario variabile', () => {
        const c = sorc(8, [cross('draconic')]);
        const slots = getFeaturePlanChoices(c, { t: k => k, getName: e => e.name, language: 'en' });
        const slot = slots.find(s => s.id.startsWith('crossblooded-exemplar'));
        expect(slot?.options.length).toBe(4);
        const next = slot!.select(c, 'primal');
        expect(getSecondaryExemplar(next)).toBe('primal');
    });
});

describe('Greater Crossblooded Evolution', () => {
    const base = (picks: Record<string, string>) => sorc(18, [cross('undead'), { featId: 'greater-crossblooded-evolution', choiceMap: picks }]);
    it('offre i Doni del lignaggio secondario e aggiunge quelli scelti al repertorio (max 3)', () => {
        const c0 = base({});
        const options = getCrossbloodGiftOptions(c0);
        expect(options.length).toBeGreaterThan(3);
        const picks = Object.fromEntries(options.slice(0, 4).map((o, i) => [`crossGift${i}`, o.spellId]));
        const c = base(picks);
        expect(getCrossbloodGiftPicks(c)).toHaveLength(3);
        const out = processClassSpellExtras(c);
        for (const o of options.slice(0, 3)) expect(out.spellcasting!.knownSpells).toContain(o.spellId);
        expect(out.spellcasting!.knownSpells).not.toContain(options[3].spellId);
    });
    it('scartando il talento i Doni scompaiono dal repertorio (builder-mode)', () => {
        const options = getCrossbloodGiftOptions(base({}));
        const withFeat = processClassSpellExtras(base({ crossGift0: options[0].spellId }));
        expect(withFeat.spellcasting!.knownSpells).toContain(options[0].spellId);
        const without = processClassSpellExtras({ ...withFeat, feats: withFeat.feats.filter(f => f.featId !== 'greater-crossblooded-evolution') });
        expect(without.spellcasting!.knownSpells).not.toContain(options[0].spellId);
    });
    it('ignora Doni non validi per il lignaggio secondario', () => {
        expect(getCrossbloodGiftPicks(base({ crossGift0: 'non-esiste' }))).toEqual([]);
    });
    it('il planner ha 3 slot di scelta del dono', () => {
        const slots = getFeaturePlanChoices(base({}), { t: k => k, getName: e => e.name, language: 'en' });
        expect(slots.filter(s => s.id.startsWith('greater-crossblooded-gift'))).toHaveLength(3);
    });
});

describe('Crossblooded Evolution: etichette italiane (QA-M2 bug 3)', () => {
    it('i 18 lignaggi della scelta sono in italiano come la scelta primaria, la descrizione non mostra "Bloodline"', () => {
        const labelsIt = { t: (k: string) => italian[k] || k, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        const slot = getFeatPlanChoices(sorc(8, [cross('draconic')]), labelsIt).find(s => s.id.startsWith('feat-0-bloodline'))!;
        expect(slot.options).toHaveLength(18);
        const labels = slot.options.map(o => o.label);
        expect(labels).toEqual(expect.arrayContaining(['Aberrante', 'Angelica', 'Demoniaca', 'Draconica']));
        expect(labels.some(l => /^(Aberrant|Angelic|Demonic|Draconic|Undead)$/.test(l))).toBe(false);
        expect(slot.options.find(o => o.value === 'draconic')?.label).toBe('Draconica');
        expect(italian['sorcerer.evolution.arcaneSignature']).not.toMatch(/Learn a Spell|Arcane Evolution/);
        expect(italian['sorcerer.evolution.occultSpell']).not.toMatch(/Occult Evolution/);
    });
});
