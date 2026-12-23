import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { ancestries, getFeats } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';
import { localizePrerequisite, localizeUnmetPrerequisites } from './spellText';

beforeAll(async () => { await loadContentTranslations(); });

const CASES: Array<[string, string]> = [
    // Dedications named in the QA report (M1)
    ['Charisma +2 or ability to cast spells from spell slots', 'Carisma +2 o capacità di lanciare incantesimi con slot incantesimo'],
    ['trained in medium armor and martial weapons', 'addestrato nelle armature medie e nelle armi marziali'],
    ['trained in martial weapons', 'addestrato nelle armi marziali'],
    ['trained in at least one skill to Decipher Writing', "addestrato in almeno un'abilità per Decifrare Scritti"],
    // Assurance (S21)
    ['trained in at least one skill', "addestrato in almeno un'abilità"],
    // Same family
    ['Wis +2 or ability to cast divine spells', 'Saggezza +2 o capacità di lanciare incantesimi divini'],
    ['Intelligence +2 or Charisma +2', 'Intelligenza +2 o Carisma +2'],
    ['Strength +2 or Dexterity +2', 'Forza +2 o Destrezza +2'],
    ['ability to cast spells', 'capacità di lanciare incantesimi'],
    ['Able to cast spells', 'capacità di lanciare incantesimi'],
    ["you're able to cast spells", 'capacità di lanciare incantesimi'],
    ['able to cast spells using spell slots', 'capacità di lanciare incantesimi con slot incantesimo'],
    ['ability to cast 6th-rank or higher spells from spell slots', 'capacità di lanciare incantesimi di rango 6 o superiore con slot incantesimo'],
    ['able to cast animate dead with a spell slot', 'capacità di lanciare Evoca Non Morto con uno slot incantesimo'],
    ['ability to cast summon undead', 'capacità di lanciare Evoca Non Morto'],
    ['able to cast at least one necromancy spell', 'capacità di lanciare almeno un incantesimo di necromanzia'],
    ['trained in light armor', 'addestrato nelle armature leggere'],
    ['trained in heavy armor', 'addestrato nelle armature pesanti'],
    ['trained in light armor and simple weapons', 'addestrato nelle armature leggere e nelle armi semplici'],
    ['trained in all martial weapons', 'addestrato in tutte le armi marziali'],
    ['trained in martial weapons and either Diplomacy or Intimidation', 'addestrato nelle armi marziali e in Diplomazia o Intimidazione'],
    ['expert in unarmored defense', 'esperto nella difesa senza armatura'],
    ['expert in Perception', 'esperto in Percezione'],
    ['good alignment', 'allineamento buono'],
    ['evil alignment', 'allineamento malvagio'],
    ['trained in Arcana, Nature, Occultism, or\nReligion', 'addestrato in Arcano, Natura, Occultismo o Religione'],
    // Already covered before: must not regress
    ['trained in Acrobatics', 'addestrato in Acrobazia'],
    ['Charisma +3', 'Carisma +3'],
];

describe('Dedication prerequisites in Italian', () => {
    it.each(CASES)('%s', (en, it_) => {
        expect(localizePrerequisite(en, 'it')).toBe(it_);
        expect(localizePrerequisite(en, 'en')).toBe(en);
    });

    it('leaves unknown alternatives and free text untouched', () => {
        expect(localizePrerequisite('Charisma +2 or something unknown', 'it')).toBe('Charisma +2 or something unknown');
        expect(localizePrerequisite('trained in martial weapons and Banana', 'it')).toBe('trained in martial weapons and Banana');
    });

    it('shows the localized text in the unmet-prerequisites message', () => {
        const human = ancestries.find(a => a.name === 'Human')!;
        const c: Character = { ...createEmptyCharacter(), level: 2, ancestryId: human.id };
        const feat = getFeats().find(f => f.name === 'Cathartic Mage Dedication')!;
        expect(feat).toBeDefined();
        const result = checkPrerequisites(feat, c);
        if (!result.met) {
            expect(localizeUnmetPrerequisites(result.unmet, 'it')).toContain('capacità di lanciare incantesimi con slot incantesimo');
        }
    });

    it('no Dedication prerequisite of the "trained in <armor/weapons>" / "ability to cast" family stays in English', () => {
        const stuck: string[] = [];
        for (const f of getFeats().filter(x => (x.traits ?? []).includes('dedication'))) {
            for (const p of f.prerequisites ?? []) {
                if (/^(?:trained|expert|master|legendary) in (?:(?:all|light|medium|heavy|simple|martial|advanced)\b|unarmored)|ability to cast|able to cast|^[A-Z][a-z]{2,11} \+\d+ or /i.test(p) && localizePrerequisite(p, 'it') === p) stuck.push(p);
            }
        }
        expect(stuck).toEqual([]);
    });
});
