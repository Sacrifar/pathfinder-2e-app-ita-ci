/**
 * sf2 toggle basse, lotto 2: Execution (promemoria sul Colpo in mischia contro il Condannato) e Spinebreaker / Submission Hold
 * (promemoria sul tiro di Atletica per Afferrare contro afferrato/trattenuto).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { generalPanelModifiers } from './weaponOptionalModifiers';
import { clearArmedModifiers, getArmedForScope, setArmedModifier, applyArmedModifiers } from './optionalRollStore';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (level: number, featNames: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats: featNames.map(featEntry) } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const strikeTicks = (c: Character, name: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, `test:${name}`);

describe('Execution (Gray Gardener 14): 8d6 precisione con TS base, promemoria sul Colpo in mischia', () => {
    const c = build(14, ['Vigilante Dedication', 'Harsh Judgement', 'Execution']);
    it('tick sul Colpo in mischia: niente dadi ne\' bonus nel totale, il testo dice 8d6 precisione, TS base su Tempra contro la CD piu\' alta, morte, immunita\' 1 giorno', () => {
        const m = strikeTicks(c, 'Longsword').find(x => x.id.includes('strike-execution'))!;
        expect(m).toBeDefined();
        expect(m.bonus).toBe(0);
        expect(m.dice).toBeUndefined();
        expect(m.selectors).toEqual(['damage']);
        expect(m.degreeNote).toMatch(/8d6/);
        expect(m.degreeNote).toMatch(/condemned foe/);
        expect(m.degreeNote).toMatch(/basic Fortitude/);
        expect(m.degreeNote).toMatch(/1 day/);
        // la morte solo se e' l'esecuzione a portarlo a 0 PF e solo se gli serve la testa; piu' teste: di solito solo l'ultima
        expect(m.degreeNote).toMatch(/reduced to 0 Hit Points by the execution and requires a head to live/);
        expect(m.degreeNote).toMatch(/several heads.*last head/);
        expect(m.degreeNote).toMatch(/temporarily immune/);
        expect(m.degreeNoteIt).toMatch(/l'esecuzione lo porta a 0 Punti Ferita e ha bisogno della testa/);
        expect(m.degreeNoteIt).toMatch(/più teste.*l'ultima/);
        expect(m.degreeNoteIt).toMatch(/temporaneamente immune/);
        expect(m.degreeNoteIt).toMatch(/8d6/);
        expect(m.degreeNoteIt).toMatch(/Giudizio Severo/);
        expect(m.sourceIt).toBe('Esecuzione');
    });
    it('solo Colpi in mischia e solo con il talento', () => {
        expect(strikeTicks(c, 'Shortbow').some(x => x.id.includes('strike-execution'))).toBe(false);
        expect(strikeTicks(build(14, ['Vigilante Dedication', 'Harsh Judgement']), 'Longsword').some(x => x.id.includes('strike-execution'))).toBe(false);
    });
    it('sopra il livello del talento non conta (invariante del builder)', () => {
        expect(strikeTicks(build(10, ['Vigilante Dedication', 'Harsh Judgement', 'Execution']), 'Longsword').some(x => x.id.includes('strike-execution'))).toBe(false);
    });
});

describe('Spinebreaker (Lottatore 10) e Submission Hold (Lottatore 8): promemoria sul tiro di Atletica per Afferrare', () => {
    const ath = (c: Character) => getOptionalRollModifiers(c, 'skill-athletics');
    const c = build(10, ['Wrestler Dedication', 'Spinebreaker', 'Submission Hold']);
    it('compaiono sul tiro di Atletica con la condizione Afferrare e il promemoria con gli effetti (successo / critico)', () => {
        const sp = ath(c).find(m => m.id.includes('wrestler-spinebreaker'))!;
        const sh = ath(c).find(m => m.id.includes('wrestler-submission-hold'))!;
        expect(sp.conditions).toEqual(['action:grapple']);
        expect(sp.bonus).toBe(0);
        expect(sp.degreeNote).toMatch(/Clumsy 1 until the end of its next turn/);
        expect(sp.degreeNote).toMatch(/Clumsy 2/);
        expect(sp.degreeNoteIt).toMatch(/Maldestro 1/);
        expect(sp.sourceIt).toBe('Spezzaschiena');
        expect(sh.degreeNote).toMatch(/Enfeebled 1 until the end of its next turn/);
        expect(sh.degreeNote).toMatch(/Enfeebled 2/);
        expect(sh.degreeNoteIt).toMatch(/Indebolito 1/);
        expect(sh.sourceIt).toBe('Presa di Sottomissione');
    });
    it('compaiono nella sezione «tiro» del pannello situazionale (nessun filtro scarta i tick di sola nota con bonus 0), con la condizione Afferrare', () => {
        const panel = generalPanelModifiers(listOptionalRollModifiers(c));
        const ids = panel.map(m => m.id);
        expect(ids).toContain('wrestler-spinebreaker');
        expect(ids).toContain('wrestler-submission-hold');
        expect(panel.find(m => m.id === 'wrestler-spinebreaker')!.degreeNote).toBeTruthy();
    });
    it('sono due azioni diverse: armarne una spegne l\'altra', () => {
        const sp = ath(c).find(m => m.id.includes('wrestler-spinebreaker'))!;
        const sh = ath(c).find(m => m.id.includes('wrestler-submission-hold'))!;
        clearArmedModifiers();
        try {
            setArmedModifier(sp, true);
            setArmedModifier(sh, true);
            expect(getArmedForScope(undefined).map(m => m.id)).toEqual([sh.id]);
            // non cambiano il numero del tiro, ma la nota dell'unica spunta armata (Presa di Sottomissione) finisce nell'etichetta del tiro
            const roll = applyArmedModifiers('skill-athletics', 9, [], undefined, undefined, false);
            expect(roll.modifier).toBe(9);
            expect(roll.used.map(m => m.id)).toEqual([sh.id]);
            expect(roll.labelSuffix).toContain('Submission Hold');
            expect(roll.labelSuffix).not.toContain('Spinebreaker');
        } finally {
            clearArmedModifiers();
        }
    });
    it('non compaiono su altre prove ne\' senza il talento ne\' sotto il suo livello', () => {
        expect(getOptionalRollModifiers(c, 'skill-acrobatics').some(m => m.id.includes('wrestler-'))).toBe(false);
        expect(ath(build(10, ['Wrestler Dedication'])).some(m => m.id.includes('wrestler-'))).toBe(false);
        const low = ath(build(8, ['Wrestler Dedication', 'Spinebreaker', 'Submission Hold'])).map(m => m.id);
        expect(low.some(id => id.includes('wrestler-spinebreaker'))).toBe(false);
        expect(low.some(id => id.includes('wrestler-submission-hold'))).toBe(true);
    });
});
