/**
 * sf2 QA giro 2, R5: termini italiani approvati dall'utente il 2026-11-20 (tratto adjustment, opzioni di Boost Modulation, Angel Form).
 * I test passano dalle funzioni che producono i testi a schermo, con i dizionari veri.
 */
import { describe, it, expect } from 'vitest';
import { localizeTrait } from './traitLabel';
import { localizeFoundryOptionLabel } from './featChoiceLabels';
import { getBattleFormChoiceOptionLabel, getBattleFormStrikeName } from './battleFormTab';
import { grantedStrikeFromRule } from './grantedUnarmedStrikes';
import { recalculateCharacter } from './characterRecalculator';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getArmor, getFeats, getGear, getShields } from '../data/pf2e-loader';
import { getBattleForms } from '../data/battleForms';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'it' ? itDict : en) as Record<string, string>)[k] ?? k;
const name = (e: { name: string; nameIt?: string }) => e.nameIt ?? e.name;

describe('R5: termini approvati', () => {
    it('tratto adjustment = Regolazione in italiano (dizionario vero), invariato in inglese', () => {
        expect(localizeTrait('adjustment', 'it', dict('it'), true)).toBe('Regolazione');
        expect(localizeTrait('adjustment', 'en', dict('en'), true)).toMatch(/adjustment/i);
    });

    it('Boost Modulation: le 7 opzioni del JSON si mostrano con il tipo di danno che danno, la stessa parola del select di Potenziamento Offensivo', () => {
        const feat = getFeats().find(f => f.id === 'boost-modulation')! as unknown as { rules?: Array<{ key?: string; suboptions?: Array<{ label: string; value: string }> }> };
        const sub = (feat.rules ?? []).find(r => r.key === 'RollOption' && r.suboptions)?.suboptions;
        expect(sub, 'il caricatore espone le regole del talento').toHaveLength(7);
        for (const language of ['it', 'en'] as const) {
            const t = dict(language);
            for (const s of sub!) {
                expect(localizeFoundryOptionLabel(s.label, language, t, name), `${s.label} (${language})`).toBe(t(`damage.${s.value}`));
            }
        }
        expect(localizeFoundryOptionLabel('PF2E.SpecificRule.Inventor.OffensiveBoost.Chill', 'it', dict('it'), name)).toBe(itDict['damage.cold' as keyof typeof itDict]);
        expect(dict('it')('damage.cold')).not.toBe('damage.cold');
    });

    it('Colpo dello Scudo del Leone (regola vera): «Testa di Leone» in italiano, nome inglese invariato', () => {
        const shield = getGear().find(g => g.name === "Lion's Shield") ?? getShields().find(s => s.name === "Lion's Shield");
        const rule = (shield as unknown as { rules?: Array<Record<string, unknown>> }).rules?.find(r => r.key === 'Strike');
        expect(rule, 'la regola Strike dello Scudo del Leone').toBeTruthy();
        const w = grantedStrikeFromRule(rule!, 'lions-shield')!;
        expect(w.nameIt).toBe('Testa di Leone');
        expect(w.name).toBe('Lions Head');
    });

    it('Forma dell\'Angelo (Deva Monadico): il Colpo «Holy Mace» è «Mazza Sacra» in italiano', () => {
        expect(getBattleFormStrikeName('holy-mace', 'it', 'Holy Mace')).toBe('Mazza Sacra');
        expect(getBattleFormStrikeName('holy-mace', 'en', 'Holy Mace')).toBe('Holy Mace');
    });

    it('Armor Expertise: la fonte della resistenza di specializzazione ha il nome italiano dei dati', () => {
        expect(getClassFeatureNameIt('Armor Expertise')).toBe('Esperienza con le Armature');
        const armor = getArmor().find(a => a.name === 'Breastplate')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), level: 11, classId: getClassIdByName('Fighter')!, equippedArmor: armor.id,
        } as unknown as Character);
        const res = (c.resistances ?? []).filter(r => r.id.startsWith('derived:classFeature:armor-specialization'));
        expect(res.length).toBeGreaterThan(0);
        expect(res.every(r => r.source?.nameIt === 'Esperienza con le Armature')).toBe(true);
    });

    it('Angel Form (tab Forma): Choral = Corale in italiano; Balisse, Kuribu, Tennin invariati; in inglese nessuna differenza', () => {
        const def = getBattleForms().find(f => f.name === 'Angel Form')!;
        const choice = def.choices.find(c => c.options.some(o => o.key === 'choral'))!;
        expect(choice.options.map(o => o.key).sort()).toEqual(['balisse', 'choral', 'kuribu', 'tennin']);
        const label = (language: 'en' | 'it') => choice.options.map(o => getBattleFormChoiceOptionLabel(o.key, o.label, language, dict(language)));
        expect(label('it')).toEqual(choice.options.map(o => (o.key === 'choral' ? 'Corale' : o.key.charAt(0).toUpperCase() + o.key.slice(1))));
        expect(label('en')).toEqual(choice.options.map(o => o.key.charAt(0).toUpperCase() + o.key.slice(1)));
    });
});
