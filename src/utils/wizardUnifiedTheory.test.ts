import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries, getFeatById } from '../data';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { en } from '../i18n/en';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getSpellbookSpells } from './wizardSpellbook';
import { hasUnifiedMagicalTheory, getUmtFeatEntry, UMT_SCHOOL_ID } from './wizardUnifiedTheory';

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const wizard = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Wizard')!.id, ...patch,
});
const slotsOf = (ch: Character) => getFeaturePlanChoices(ch, labels);

describe('Teoria Magica Unificata: scelte nel piano', () => {
    it('B2064 · W08, cambiando talento o scuola esce anche Pet, salvo altre fonti', () => {
        const start = wizard({ level: 8 });
        const choose = (c: Character, slot: string, value: string) =>
            recalculateCharacter(slotsOf(c).find(s => s.id === slot)!.select(c, value));
        const umt = choose(start, 'wizard-school', UMT_SCHOOL_ID);
        const pick = (c: Character, name: string) => choose(c, 'wizard-umt-feat',
            slotsOf(c).find(s => s.id === 'wizard-umt-feat')!.options.find(o => o.label === name)!.value);
        const pets = (c: Character) => c.feats.filter(f => getFeatById(f.featId)?.id === 'pet');
        const counter = pick(umt, 'Counterspell (Prepared)');
        const familiar = pick(counter, 'Familiar');
        expect(pets(familiar)).toHaveLength(1);
        const saved = prepareStoredCharacter(JSON.parse(JSON.stringify(familiar)));
        for (const c of [familiar, saved]) {
            const back = pick(c, 'Counterspell (Prepared)');
            expect(pets(back)).toEqual([]);
            expect(pets(pick(back, 'Familiar'))).toHaveLength(1);
            const other = getAllArcaneSchools().find(s => s.name === 'School of Battle Magic')!;
            expect(pets(choose(c, 'wizard-school', other.id))).toEqual([]);
        }
        const shared = pick({ ...counter, feats: [...counter.feats, { featId: 'pet', level: 1, source: 'general' }] }, 'Familiar');
        expect(pets(pick(shared, 'Counterspell (Prepared)'))).toMatchObject([{ source: 'general' }]);
    });

    it('le due scelte compaiono solo con quella scuola', () => {
        const ch = wizard();
        expect(slotsOf(ch).some(s => s.id.startsWith('wizard-umt'))).toBe(false);
        const school = slotsOf(ch).find(s => s.id === 'wizard-school')!;
        const umt = school.options.find(o => o.value === UMT_SCHOOL_ID || /Unified/.test(o.label))!;
        expect(umt).toBeTruthy();
        const withUmt = school.select(ch, umt.value);
        expect(hasUnifiedMagicalTheory(withUmt)).toBe(true);
        expect(slotsOf(withUmt).filter(s => s.id.startsWith('wizard-umt')).map(s => s.id)).toEqual(['wizard-umt-feat', 'wizard-umt-spell']);
    });

    it('talento e incantesimo extra vengono registrati e ripuliti cambiando scuola', () => {
        const ch = wizard();
        const school = slotsOf(ch).find(s => s.id === 'wizard-school')!;
        const umtValue = school.options.find(o => /Unified/.test(o.label))!.value;
        let c = school.select(ch, umtValue);
        const featSlot = slotsOf(c).find(s => s.id === 'wizard-umt-feat')!;
        const spellSlot = slotsOf(c).find(s => s.id === 'wizard-umt-spell')!;
        expect(featSlot.options.length).toBeGreaterThan(0);
        expect(spellSlot.options.length).toBeGreaterThan(0);
        c = featSlot.select(c, featSlot.options[0].value);
        c = spellSlot.select(c, spellSlot.options[0].value);
        expect(getUmtFeatEntry(c)).toMatchObject({ featId: featSlot.options[0].value, level: 1, slotType: 'class', source: 'bonus' });
        expect(c.wizardUmtSpell).toBe(spellSlot.options[0].value);
        expect(getSpellbookSpells(c).some(e => e.spellId === spellSlot.options[0].value && e.source === 'feat')).toBe(true);
        // cambio dell'incantesimo: il precedente esce dallo spellbook
        const second = spellSlot.options[1].value;
        c = slotsOf(c).find(s => s.id === 'wizard-umt-spell')!.select(c, second);
        expect(getSpellbookSpells(c).filter(e => e.source === 'feat').map(e => e.spellId)).toEqual([second]);
        // altra scuola: scelte ripulite
        const other = getAllArcaneSchools().find(s => s.name === 'School of Battle Magic')!;
        const back = slotsOf(c).find(s => s.id === 'wizard-school')!.select(c, other.id);
        expect(getUmtFeatEntry(back)).toBeUndefined();
        expect(back.wizardUmtSpell).toBeUndefined();
        expect(getSpellbookSpells(back).some(e => e.source === 'feat')).toBe(false);
    });
});
