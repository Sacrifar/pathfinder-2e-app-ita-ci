import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { migrateCharacter } from '../types/character';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getTactics } from '../data/tactics';
import { recalculateCharacter } from './characterRecalculator';
import { applyEncounterEndEffects } from './turnEffects';
import { getCharacterActions } from './characterActions';
import { getPrintActions } from './printActions';
import { getTacticDC } from './tacticDC';
import { TACTIC_USE, getTacticNumbers, isTacticUsed, resetTacticUsesOnRest, resetTenMinuteTactics, restoreTactic, spendTactic } from './tacticUse';

const raw = import.meta.glob('../data/pf2e/actions/class/commander/*.json', { eager: true, import: 'default' }) as
    Record<string, { name: string; system: { frequency?: { per: string }; description: { value: string }; traits: { value: string[] } } }>;

const sheet = (className: string, level: number, extra: Partial<Character> = {}, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), id: 'use', level, classId: getClassIdByName(className)!, feats, ...extra });
const byName = (name: string) => getTactics().find(t => t.name === name)!;

describe('tabella dell’uso delle tattiche', () => {
    const tactics = Object.values(raw).filter(a => a.system.traits.value.includes('tactic'));

    it('le frequenze sono quelle dei dati', () => {
        const fromData = Object.fromEntries(tactics.filter(a => a.system.frequency)
            .map(a => [a.name, a.system.frequency!.per === 'day' ? 'day' : '10min']));
        const fromTable = Object.fromEntries(Object.entries(TACTIC_USE).filter(([, u]) => u.frequency).map(([n, u]) => [n, u.frequency]));
        expect(fromTable).toEqual(fromData);
    });

    it('ogni tattica con un TS contro la CD di classe ha la sua riga', () => {
        const fromData = tactics.filter(a => {
            const text = a.system.description.value;
            return /against:class-spell|against your class DC|@Check\[(fortitude|reflex|will)/i.test(text);
        }).map(a => a.name).sort();
        expect(Object.entries(TACTIC_USE).filter(([, u]) => u.saves).map(([n]) => n).sort()).toEqual(fromData);
    });
});

describe('CD e numeri', () => {
    it('Comandante di classe: la CD di classe (10 + Int + competenza + livello), e con spaventato cala', () => {
        // i punteggi si impongono dopo il ricalcolo, che li rifà dai potenziamenti
        const c: Character = { ...sheet('Commander', 5), abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } };
        const dc = getTacticDC(c)!;
        expect(dc).toBe(10 + 4 + 5 + 2);
        expect(getTacticDC({ ...c, conditions: [{ id: 'frightened', value: 2 }] } as Character)).toBe(dc - 2);
    });

    it('Dedizione: la CD di classe da comandante, non quella del guerriero', () => {
        const feat = getFeats().find(f => f.name === 'Commander Dedication')!;
        const built = sheet('Fighter', 4, {}, [{ featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' }]);
        const c: Character = { ...built, abilityScores: { str: 18, dex: 10, con: 10, int: 14, wis: 10, cha: 10 } };
        // addestrato: 10 + Int 2 + 2 + livello 4
        expect(getTacticDC(c)).toBe(18);
    });

    it('Piranha: resistenza ignorata = livello; Cercare e Distruggere: metà livello', () => {
        const c = sheet('Commander', 17);
        expect(getTacticNumbers(c, 'Piranha Assault')).toEqual([{ key: 'tactics.use.resistanceIgnored', n: 17 }]);
        expect(getTacticNumbers(c, 'Seek and Destroy')).toEqual([{ key: 'tactics.use.precision', n: 8 }]);
        expect(getTacticNumbers(c, 'Strike Hard!')).toEqual([]);
    });
});

describe('Azioni e stampa: solo le tattiche preparate', () => {
    const roaring = () => byName('Roaring Charge').id;
    const names = (c: Character) => getCharacterActions(c, 'en').filter(a => a.traits.includes('tactic')).map(a => a.name);

    it('Comandante di classe: solo le preparate, non le 37', () => {
        expect(names(sheet('Commander', 19, { tactics: { known: [roaring()], prepared: [roaring()] } }))).toEqual(['Roaring Charge']);
        expect(names(sheet('Commander', 19))).toEqual([]);
    });

    it('Dedizione: la tattica preparata compare anche a lei', () => {
        const feat = getFeats().find(f => f.name === 'Commander Dedication')!;
        const hard = byName('Strike Hard!').id;
        const c = sheet('Fighter', 4, { tactics: { known: [hard], prepared: [hard] } }, [{ featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' }]);
        expect(names(c)).toEqual(['Strike Hard!']);
    });

    it('la stampa porta la CD nel testo, nella lingua della scheda', () => {
        const c = sheet('Commander', 19, { tactics: { known: [roaring()], prepared: [roaring()] } });
        const row = (language: 'en' | 'it') => getPrintActions(c, language).find(r => r.id === roaring())!.descriptionPlain;
        expect(row('it').startsWith(`TS su Volontà contro CD ${getTacticDC(c)}.`)).toBe(true);
        expect(row('en').startsWith(`Will save vs. DC ${getTacticDC(c)}.`)).toBe(true);
    });
});

describe('usi limitati', () => {
    const daily = () => byName("Valkyrie's Charge").id;
    const tenMinutes = () => byName('Roaring Charge').id;
    const spent = () => spendTactic(spendTactic(sheet('Commander', 19), daily()), tenMinutes());

    it('si segnano una volta e si possono restituire', () => {
        const c = spent();
        expect([isTacticUsed(c, daily()), isTacticUsed(c, tenMinutes())]).toEqual([true, true]);
        expect(spendTactic(c, daily())).toBe(c);
        expect(restoreTactic(restoreTactic(c, daily()), tenMinutes()).usedTactics).toBeUndefined();
    });

    it('10 minuti: tornano solo quelle da 10 minuti; riposo lungo: tutte; fine incontro: quelle da 10 minuti', () => {
        expect(resetTenMinuteTactics(spent()).usedTactics).toEqual([daily()]);
        expect(resetTacticUsesOnRest(spent()).usedTactics).toBeUndefined();
        expect(applyEncounterEndEffects(spent()).usedTactics).toEqual([daily()]);
    });

    it('il salvataggio tiene la lista e scarta ciò che non è una lista di id', () => {
        expect(migrateCharacter(spent()).usedTactics).toEqual([daily(), tenMinutes()]);
        expect(migrateCharacter({ ...sheet('Commander', 1), usedTactics: 'x' as unknown as string[] }).usedTactics).toBeUndefined();
    });
});
