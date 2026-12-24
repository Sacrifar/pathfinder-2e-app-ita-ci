import { describe, expect, it } from 'vitest';
import {
    FOLLOW_TURN_STORAGE_KEY,
    followAfterManualChoice,
    followTurnTarget,
    isTypingTarget,
    readFollowTurn,
    shouldFocusLookupOnSlash,
    writeFollowTurn,
} from './gmFollowTurn';

const rows = [
    { id: 'row-g1', monsterId: 'goblin' },
    { id: 'row-g2', monsterId: 'goblin' },
    { id: 'row-orfano', monsterId: 'sparito' },
    { id: 'row-libero' },
];
const known = ['goblin', 'ogre'];

describe('followTurnTarget', () => {
    it('turno su una riga con monsterId X → mostro X e riga scelta = quella riga', () => {
        expect(followTurnTarget({ follow: true, currentTurn: 'row-g2', rows, knownMonsterIds: known }))
            .toEqual({ selectedId: 'goblin', chosenCombatantId: 'row-g2' });
    });
    it('turno di un PG (id che non è una riga) → nessun cambio', () => {
        expect(followTurnTarget({ follow: true, currentTurn: 'uid-giocatore', rows, knownMonsterIds: known })).toBeNull();
    });
    it('turno vuoto → nessun cambio', () => {
        expect(followTurnTarget({ follow: true, currentTurn: '', rows, knownMonsterIds: known })).toBeNull();
    });
    it('riga senza monsterId → nessun cambio', () => {
        expect(followTurnTarget({ follow: true, currentTurn: 'row-libero', rows, knownMonsterIds: known })).toBeNull();
    });
    it('mostro non più nel bestiario → nessun cambio', () => {
        expect(followTurnTarget({ follow: true, currentTurn: 'row-orfano', rows, knownMonsterIds: known })).toBeNull();
    });
    it('interruttore spento → nessun cambio', () => {
        expect(followTurnTarget({ follow: false, currentTurn: 'row-g1', rows, knownMonsterIds: known })).toBeNull();
    });
});

describe('followAfterManualChoice', () => {
    const current = { selectedId: 'goblin', combatantId: 'row-g1' };
    it('un altro mostro scelto a mano spegne l\'interruttore', () => {
        expect(followAfterManualChoice(true, current, { selectedId: 'ogre' })).toBe(false);
    });
    it('un altro combattente dello stesso mostro spegne l\'interruttore', () => {
        expect(followAfterManualChoice(true, current, { combatantId: 'row-g2' })).toBe(false);
    });
    it('la scelta di ciò che è già mostrato lo lascia acceso', () => {
        expect(followAfterManualChoice(true, current, { selectedId: 'goblin' })).toBe(true);
        expect(followAfterManualChoice(true, current, { combatantId: 'row-g1' })).toBe(true);
    });
    it('già spento resta spento', () => {
        expect(followAfterManualChoice(false, current, { selectedId: 'goblin' })).toBe(false);
    });
});

describe('ricordo dell\'interruttore', () => {
    const fake = (value: string | null) => ({ getItem: (k: string) => (k === FOLLOW_TURN_STORAGE_KEY ? value : null) });
    it('attivo di default', () => {
        expect(readFollowTurn(fake(null))).toBe(true);
        expect(readFollowTurn(fake('1'))).toBe(true);
    });
    it('«0» = spento', () => {
        expect(readFollowTurn(fake('0'))).toBe(false);
    });
    it('storage che lancia → attivo e nessuna eccezione', () => {
        expect(readFollowTurn({ getItem: () => { throw new Error('bloccato'); } })).toBe(true);
        expect(() => writeFollowTurn(false, { setItem: () => { throw new Error('bloccato'); } })).not.toThrow();
    });
    it('scrive 1/0', () => {
        const saved: Record<string, string> = {};
        writeFollowTurn(false, { setItem: (k, v) => { saved[k] = v; } });
        expect(saved[FOLLOW_TURN_STORAGE_KEY]).toBe('0');
        writeFollowTurn(true, { setItem: (k, v) => { saved[k] = v; } });
        expect(saved[FOLLOW_TURN_STORAGE_KEY]).toBe('1');
    });
});

describe('scorciatoia «/»', () => {
    it('fuori da un campo dà il fuoco alla ricerca', () => {
        expect(shouldFocusLookupOnSlash({ key: '/' }, { tagName: 'BODY' })).toBe(true);
        expect(shouldFocusLookupOnSlash({ key: '/' }, null)).toBe(true);
    });
    it('dentro input, textarea, select o contenteditable no', () => {
        for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT', 'input']) {
            expect(shouldFocusLookupOnSlash({ key: '/' }, { tagName })).toBe(false);
        }
        expect(shouldFocusLookupOnSlash({ key: '/' }, { tagName: 'DIV', isContentEditable: true })).toBe(false);
        expect(isTypingTarget({ tagName: 'BUTTON' })).toBe(false);
    });
    it('con modificatori, altri tasti, evento già gestito o modale aperta no', () => {
        expect(shouldFocusLookupOnSlash({ key: '/', ctrlKey: true }, { tagName: 'BODY' })).toBe(false);
        expect(shouldFocusLookupOnSlash({ key: '/', metaKey: true }, { tagName: 'BODY' })).toBe(false);
        expect(shouldFocusLookupOnSlash({ key: '/', altKey: true }, { tagName: 'BODY' })).toBe(false);
        expect(shouldFocusLookupOnSlash({ key: 'a' }, { tagName: 'BODY' })).toBe(false);
        expect(shouldFocusLookupOnSlash({ key: '/', defaultPrevented: true }, { tagName: 'BODY' })).toBe(false);
        expect(shouldFocusLookupOnSlash({ key: '/' }, { tagName: 'BODY' }, true)).toBe(false);
    });
});
