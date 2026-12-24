import { describe, expect, it } from 'vitest';
import { applyAdjustment } from './monsterAdjustments';
import { createGMMonster } from '../data/gmMonsters';
import { creatureNameIt } from './summonLocalization';
import { localizeMonsterRoll, sessionNameIt, shownEntryName, writtenMonsterName } from './sessionNames';

describe('sessionNameIt: il nome salvato in sessione, reso in italiano', () => {
    it('creatura della tabella, con copia numerata, omonimo con lettera, qualificatori e Élite/Debole', () => {
        expect(sessionNameIt('Giant Rat')).toBe('Ratto Gigante');
        expect(sessionNameIt('Giant Rat 2')).toBe('Ratto Gigante 2');
        expect(sessionNameIt('Giant Rat #3')).toBe('Ratto Gigante #3');
        expect(sessionNameIt('Giant Rat B')).toBe('Ratto Gigante B');
        expect(sessionNameIt('Black Dragon (Adult)')).toBe('Drago Nero (Adulto)');
        expect(sessionNameIt('Giant Rat (Elite)')).toBe('Ratto Gigante (Élite)');
        expect(sessionNameIt('Giant Rat (Weak) 2')).toBe('Ratto Gigante (Debole) 2');
        expect(sessionNameIt('Giant Rat (Élite)')).toBe('Ratto Gigante (Élite)');
    });
    it('un nome sconosciuto o scritto dal GM resta com\'è', () => {
        expect(sessionNameIt('Goblin Gioielliere Inventato')).toBe('Goblin Gioielliere Inventato');
        expect(sessionNameIt('Sparky 2')).toBe('Sparky 2');
        expect(sessionNameIt('Capo (Élite)')).toBe('Capo (Élite)');
        expect(sessionNameIt('')).toBe('');
        expect(sessionNameIt('A')).toBe('A');
    });
});

describe('shownEntryName: chi e quando', () => {
    const row = { name: 'Giant Rat 2', isMonster: true, monsterId: 'm1' };
    it('solo in italiano, solo per le righe di mostri del bestiario', () => {
        expect(shownEntryName(row, 'it')).toBe('Ratto Gigante 2');
        expect(shownEntryName(row, 'en')).toBe('Giant Rat 2');
        expect(shownEntryName({ ...row, monsterId: undefined }, 'it')).toBe('Giant Rat 2');
        expect(shownEntryName({ ...row, isMonster: false }, 'it')).toBe('Giant Rat 2');
    });
    it('sul dispositivo del GM un mostro creato a mano non si ribattezza', () => {
        expect(shownEntryName(row, 'it', new Set(['m1']))).toBe('Giant Rat 2');
        expect(shownEntryName(row, 'it', new Set(['altro']))).toBe('Ratto Gigante 2');
    });
});

describe('writtenMonsterName: il nome che entra in sessione', () => {
    const monster = { name: 'Giant Rat', nameIt: '' };
    it('come prima: il nome italiano scritto dal GM in italiano, altrimenti l\'inglese', () => {
        expect(writtenMonsterName(monster, 'it')).toBe('Giant Rat');
        expect(writtenMonsterName(monster, 'en')).toBe('Giant Rat');
        expect(writtenMonsterName({ name: 'Giant Rat', nameIt: 'Il Ratto del GM' }, 'it')).toBe('Il Ratto del GM');
        expect(writtenMonsterName({ name: 'Giant Rat', nameIt: 'Il Ratto del GM' }, 'en')).toBe('Giant Rat');
        expect(writtenMonsterName({ name: '', nameIt: 'Solo Italiano' }, 'en')).toBe('Solo Italiano');
    });
    it('il «(Élite)» composto dall\'app è una traduzione dell\'app: in sessione resta il nome inglese', () => {
        const result = applyAdjustment({ ...createGMMonster(), name: 'Giant Rat', hp: 8 }, 'elite');
        if (!result.ok) throw new Error('aggiustamento rifiutato');
        expect(result.monster.nameIt).toBe('Giant Rat (Élite)');
        expect(writtenMonsterName(result.monster, 'it')).toBe('Giant Rat (Elite)');
        // Il GM che scrive il nome italiano nell'editor toglie il segno nameItAuto (rev. #521 M1): il nome è suo
        expect(writtenMonsterName({ ...result.monster, nameIt: 'Ratto del GM (Élite)', nameItAuto: undefined }, 'it')).toBe('Ratto del GM (Élite)');
    });
});

describe('localizeMonsterRoll: il registro nella lingua di chi legge', () => {
    const stored = {
        id: 'r1', monsterId: 'm1', monsterName: 'Giant Rat 2', label: 'Giant Rat 2: Jaws - Attack (1st)',
        labelParts: [{ s: 'Giant Rat 2: ' }, { s: 'Jaws' }, { s: ' - ' }, { k: 'gm.rollAttack' }, { s: ' (' }, { k: 'gm.attackNth1' }, { s: ')' }],
    };
    it('traduce il nome della creatura e i Colpi della tabella; il resto resta com\'è', () => {
        const shown = localizeMonsterRoll(stored, 'it');
        expect(shown.label).toBe('Ratto Gigante 2: Jaws - Attack (1st)');
        expect(shown.labelParts[0]).toEqual({ s: 'Ratto Gigante 2: ' });
        expect(shown.labelParts[1]).toEqual({ s: creatureNameIt('Giant Rat') === 'Ratto Gigante' ? 'Fauci' : 'Jaws' });
        expect(shown.labelParts.slice(2)).toEqual(stored.labelParts.slice(2));
        // il tiro salvato non cambia
        expect(stored.labelParts[1]).toEqual({ s: 'Jaws' });
    });
    it('in inglese, senza monsterId, per un mostro creato a mano o senza parti', () => {
        expect(localizeMonsterRoll(stored, 'en')).toBe(stored);
        expect(localizeMonsterRoll({ ...stored, monsterId: undefined }, 'it')).toEqual({ ...stored, monsterId: undefined });
        expect(localizeMonsterRoll(stored, 'it', new Set(['m1']))).toBe(stored);
        const old = { id: 'r2', monsterId: 'm1', monsterName: 'Giant Rat', label: 'Giant Rat: Initiative' };
        expect(localizeMonsterRoll(old, 'it').label).toBe('Ratto Gigante: Initiative');
        // i tiri del promemoria dei danni persistenti (solo etichetta, con monsterId e monsterName)
        const persistent = { id: 'r3', monsterId: 'm1', monsterName: 'Giant Rat 2', label: 'Giant Rat 2: Persistent damage fire' };
        expect(localizeMonsterRoll(persistent, 'it').label).toBe('Ratto Gigante 2: Persistent damage fire');
        expect(localizeMonsterRoll(persistent, 'en')).toBe(persistent);
        expect(localizeMonsterRoll({ ...old, monsterName: 'Zzz', label: 'Zzz: Initiative' }, 'it').label).toBe('Zzz: Initiative');
    });
});

describe('QA ondata 3 giro 2, CC4: due mostri fatti a mano «Wolf» sul dispositivo del GM', () => {
    it('restano «Wolf 1» e «Wolf 2»; la copia dell\'archivio con lo stesso nome salvato si legge «Lupo 2»', () => {
        expect(creatureNameIt('Wolf')).toBe('Lupo');
        const handMade = new Set(['a', 'b']);
        expect(shownEntryName({ name: 'Wolf 1', isMonster: true, monsterId: 'a' }, 'it', handMade)).toBe('Wolf 1');
        expect(shownEntryName({ name: 'Wolf 2', isMonster: true, monsterId: 'b' }, 'it', handMade)).toBe('Wolf 2');
        // caso del QA: uno a mano («a») e una copia dell'archivio («c», con fonte): è voluto
        expect(shownEntryName({ name: 'Wolf 2', isMonster: true, monsterId: 'c' }, 'it', handMade)).toBe('Lupo 2');
    });
});
