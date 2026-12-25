/**
 * Priorità nei pareggi d'iniziativa (tiebreakPriority 0): Elven Instincts, Ambush Awareness, Chronoskimmer Dedication.
 * Il talento si legge dalla scheda, viaggia nel membro pubblicato e `initiativeOrder` mette il giocatore prima del mostro a parità di totale.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { hasInitiativeTiebreak, INITIATIVE_TIEBREAK_FEAT_SLUGS } from './initiativeTiebreak';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { initiativeOrder, sortInitiative, type InitiativeEntry, type SessionRoll } from '../services/gmSessionLogic';

const rawId = (slug: string) => getFeats().find(f => f.id === slug)!.rawId as string;
const withFeat = (slug: string | null, over: Partial<Character> = {}, featLevel = 2, byRaw = false): Character => ({
    ...createEmptyCharacter(),
    level: 5,
    ...(slug ? { feats: [{ featId: byRaw ? rawId(slug) : slug, level: featLevel }] } : {}),
    ...over,
} as unknown as Character);

describe('hasInitiativeTiebreak', () => {
    it('i tre talenti esistono nei dati', () => {
        for (const slug of INITIATIVE_TIEBREAK_FEAT_SLUGS) expect(rawId(slug), slug).toBeTruthy();
    });
    it('ognuno dei tre talenti da la priorita\' (slug e _id Foundry)', () => {
        for (const slug of INITIATIVE_TIEBREAK_FEAT_SLUGS) {
            expect(hasInitiativeTiebreak(withFeat(slug)), `${slug} (slug)`).toBe(true);
            expect(hasInitiativeTiebreak(withFeat(slug, {}, 2, true)), `${slug} (_id)`).toBe(true);
        }
    });
    it('senza i talenti non c\'e\'', () => {
        expect(hasInitiativeTiebreak(withFeat(null))).toBe(false);
        expect(hasInitiativeTiebreak(withFeat('toughness'))).toBe(false);
    });
    it('invariante del builder: sotto il livello del talento non vale, il talento resta e al ritorno vale', () => {
        const c = withFeat('ambush-awareness', { level: 4 }, 5);
        expect(hasInitiativeTiebreak(c)).toBe(false);
        expect(c.feats).toHaveLength(1);
        expect(hasInitiativeTiebreak({ ...c, level: 5 })).toBe(true);
    });
    it('viene pubblicata con le statistiche del membro (sempre un booleano)', () => {
        expect(getSessionCharacterStats(withFeat('elven-instincts')).tiebreakFirst).toBe(true);
        expect(getSessionCharacterStats(withFeat(null)).tiebreakFirst).toBe(false);
    });
});

describe('ordine d\'iniziativa con la priorita\' nei pareggi', () => {
    const entry = (id: string, total: number, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id, total, isMonster: false, dex: 0, order: 0, ...extra });
    it('a parita\' di totale chi ha la priorita\' agisce prima del mostro (che di norma vince i pareggi) e del giocatore senza priorita\'', () => {
        const rows = [entry('monster', 15, { isMonster: true }), entry('player', 15), entry('tiebreak', 15, { tiebreakFirst: true })];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['tiebreak', 'monster', 'player']);
    });
    it('non cambia l\'ordine quando i totali sono diversi', () => {
        const rows = [entry('tiebreak', 14, { tiebreakFirst: true }), entry('monster', 15, { isMonster: true })];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['monster', 'tiebreak']);
    });
    it('senza la priorita\' l\'ordine di prima: mostri, poi Destrezza', () => {
        const rows = [entry('p-low', 12, { dex: 1 }), entry('p-high', 12, { dex: 3 }), entry('m', 12, { isMonster: true })];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['m', 'p-high', 'p-low']);
    });
    it('initiativeOrder legge la priorita\' dal membro e la porta nella riga', () => {
        const roll = (uid: string, total: number): SessionRoll => ({ id: uid, uid, kind: 'initiative', total, timestamp: 1 } as unknown as SessionRoll);
        const order = initiativeOrder(
            [{ uid: 'a', characterName: 'A', dex: 2 }, { uid: 'b', characterName: 'B', dex: 0, tiebreakFirst: true }],
            [roll('a', 18), roll('b', 18)],
            [entry('goblin', 18, { isMonster: true })],
        );
        expect(order.map(e => e.id)).toEqual(['b', 'goblin', 'a']);
        expect(order[0].tiebreakFirst).toBe(true);
        expect(order[2].tiebreakFirst).toBeUndefined();
    });
});

describe('testi del segnaposto nel pannello', () => {
    it('stringhe en/it presenti', () => {
        for (const k of ['gm.sessionTiebreakFirst', 'gm.sessionTiebreakFirstHint']) {
            expect((en as Record<string, string>)[k], `en ${k}`).toBeTruthy();
            expect((italian as Record<string, string>)[k], `it ${k}`).toBeTruthy();
        }
    });
});
