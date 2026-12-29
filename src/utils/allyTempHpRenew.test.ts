/**
 * Fase 7, lotto L7d: i PF temporanei dell'aura del Legno ricevuta si rinnovano all'inizio di ogni turno del ricevente
 * (Foundry `onTurnStart`) senza sommarsi: PF temporanei = max(attuali, valore dell'effetto al grado corrente).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { acceptAllyOffer, allyEffectRenewsTempHp, canRenewAllyTempHp, reconcileAllyEffects, renewAllyTempHp } from './allyEffects';
import { _resetTurnMarksForTests, applyTurnStartEffects, claimTurnMark, clearTurnMarks, turnMark, turnMarkKeys } from './turnEffects';
import type { ReceivedOffer } from './allyOffers';

const WOOD = 'aura:kineticist:wood-aura-junction';
const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);
const withTemp = (c: Character, temporary: number): Character => ({ ...c, hitPoints: { ...c.hitPoints, temporary } });
const wood = (rank: number, uid = 'u-kin'): Character =>
    recalculateCharacter(acceptAllyOffer(base(), { key: WOOD, kind: 'aura', rank, fromUid: uid, fromName: 'Kin' } as ReceivedOffer));

describe('renewAllyTempHp: aura del Legno ricevuta', () => {
    it("all'accettazione i PF temporanei sono il grado (scaglione 2), poi a 0 il rinnovo li riporta a 2", () => {
        const received = wood(2);
        expect(received.hitPoints.temporary).toBe(2);
        expect(allyEffectRenewsTempHp(received.activeEffects![0])).toBe(true);
        const spent = withTemp(received, 0);
        const renewed = renewAllyTempHp(spent);
        expect(renewed.hitPoints.temporary).toBe(2);
        expect(renewed.hitPoints.current).toBe(spent.hitPoints.current);
    });

    it('con PF temporanei piu\' alti (5) non cambia nulla: stesso oggetto, mai ridotti e mai sommati', () => {
        const high = withTemp(wood(2), 5);
        expect(renewAllyTempHp(high)).toBe(high);
        const equal = withTemp(wood(2), 2);
        expect(renewAllyTempHp(equal)).toBe(equal);
    });

    it('con PF temporanei piu\' bassi (1) li porta al valore (3 al terzo scaglione), non 1+3', () => {
        const renewed = renewAllyTempHp(withTemp(wood(3), 1));
        expect(renewed.hitPoints.temporary).toBe(3);
    });

    it('il valore segue il grado corrente dell\'effetto (grado cambiato dalla riconciliazione)', () => {
        const received = wood(1);
        const promoted = { ...received, activeEffects: received.activeEffects!.map(e => ({ ...e, rank: 3 })) };
        expect(renewAllyTempHp(withTemp(promoted, 0)).hitPoints.temporary).toBe(3);
    });

    it('il grado cambia passando per reconcileAllyEffects (il concedente sale di scaglione): il rinnovo usa il grado nuovo', () => {
        const received = wood(1);
        const reconciled = reconcileAllyEffects(received, { 'u-kin': [{ key: WOOD, rank: 3 }] }, ['u-kin']);
        expect(reconciled.activeEffects![0].rank).toBe(3);
        expect(renewAllyTempHp(withTemp(reconciled, 0)).hitPoints.temporary).toBe(3);
        // senza la riconciliazione il rinnovo resta al grado vecchio
        expect(renewAllyTempHp(withTemp(received, 0)).hitPoints.temporary).toBe(1);
    });

    it('conserva tutto il resto del personaggio (buff, condizioni): il pulsante lo applica al personaggio completo, non a una copia ridotta', () => {
        const full = withTemp({ ...wood(2), buffs: [{ id: 'b1', name: 'Buff' }] } as unknown as Character, 0);
        const renewed = renewAllyTempHp(full, { effectId: full.activeEffects![0].id, includeUnconfirmed: true });
        expect(renewed.buffs).toEqual(full.buffs);
        expect(renewed.buffs).toHaveLength(1);
        expect(renewed.hitPoints.temporary).toBe(2);
        expect({ ...renewed, hitPoints: full.hitPoints }).toEqual({ ...full, hitPoints: full.hitPoints });
    });

    it('canRenewAllyTempHp: vero solo se i PF temporanei attuali sono sotto il valore dell\'effetto', () => {
        const received = wood(2);
        const id = received.activeEffects![0].id;
        expect(canRenewAllyTempHp(withTemp(received, 0), id)).toBe(true);
        expect(canRenewAllyTempHp(withTemp(received, 1), id)).toBe(true);
        expect(canRenewAllyTempHp(withTemp(received, 2), id)).toBe(false);
        expect(canRenewAllyTempHp(withTemp(received, 7), id)).toBe(false);
        expect(canRenewAllyTempHp(received, 'altro')).toBe(false);
    });

    it('un effetto unconfirmed (concedente non fresco) non rinnova da solo; col pulsante (includeUnconfirmed) si', () => {
        const received = wood(2);
        const stale = withTemp({
            ...received,
            activeEffects: received.activeEffects!.map(e => ({ ...e, fromAlly: { ...e.fromAlly!, unconfirmed: true } })),
        }, 0);
        expect(renewAllyTempHp(stale)).toBe(stale);
        expect(renewAllyTempHp(stale, { includeUnconfirmed: true }).hitPoints.temporary).toBe(2);
    });

    it('effectId: rinnova solo l\'istanza indicata; un id sconosciuto non cambia nulla', () => {
        const spent = withTemp(wood(2), 0);
        const id = spent.activeEffects![0].id;
        expect(renewAllyTempHp(spent, { effectId: id }).hitPoints.temporary).toBe(2);
        expect(renewAllyTempHp(spent, { effectId: 'altro' })).toBe(spent);
    });

    it('due aure del Legno di concedenti diversi: vale la piu\' alta, non la somma', () => {
        const first = wood(1, 'u-a');
        const both = recalculateCharacter(acceptAllyOffer(first, { key: WOOD, kind: 'aura', rank: 3, fromUid: 'u-b', fromName: 'B' } as ReceivedOffer));
        expect(renewAllyTempHp(withTemp(both, 0)).hitPoints.temporary).toBe(3);
    });

    it('un effetto ricevuto senza il flag (Chiamata alle Armi) e un personaggio senza effetti: stesso oggetto', () => {
        const call = withTemp(recalculateCharacter(acceptAllyOffer(base(), { key: 'spell:call-to-arms', kind: 'spell', rank: 2, fromUid: 'u-a', fromName: 'A' } as ReceivedOffer)), 0);
        expect(allyEffectRenewsTempHp(call.activeEffects![0])).toBe(false);
        expect(renewAllyTempHp(call)).toBe(call);
        const empty = base();
        expect(renewAllyTempHp(empty)).toBe(empty);
    });

    it('all\'inizio del turno (applyTurnStartEffects) i PF temporanei si rinnovano; senza aura il personaggio non cambia', () => {
        const spent = withTemp(wood(2), 0);
        expect(applyTurnStartEffects(spent).hitPoints.temporary).toBe(2);
        const high = withTemp(wood(2), 5);
        expect(applyTurnStartEffects(high).hitPoints.temporary).toBe(5);
        const plain = base();
        expect(applyTurnStartEffects(plain)).toBe(plain);
    });
});

describe('segni anti-doppione dei turni (useTurnEffects)', () => {
    // La mappa dei segni solo in memoria e' di modulo (isolate: false): si azzera anche se un'asserzione fallisce
    beforeEach(() => { _resetTurnMarksForTests(); });
    afterEach(() => { _resetTurnMarksForTests(); });

    const fakeStorage = () => {
        const data = new Map<string, string>();
        return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    };

    it('lo stesso turno della stessa sessione si gestisce una volta sola; un altro codice di sessione no', () => {
        const s = fakeStorage();
        const key = turnMarkKeys('c1').start;
        expect(claimTurnMark(s, key, turnMark('ABC', '1:u1'))).toBe(true);
        expect(claimTurnMark(s, key, turnMark('ABC', '1:u1'))).toBe(false);
        // nuova sessione, stesso round e stesso giocatore: e' un turno nuovo
        expect(claimTurnMark(s, key, turnMark('XYZ', '1:u1'))).toBe(true);
        expect(claimTurnMark(s, key, turnMark('XYZ', '2:u1'))).toBe(true);
    });

    it('azzerando il combattimento i segni di inizio e fine turno si cancellano: il primo turno del combattimento nuovo non e\' un doppione', () => {
        const s = fakeStorage();
        const keys = turnMarkKeys('c1');
        claimTurnMark(s, keys.start, turnMark('ABC', '1:u1'));
        claimTurnMark(s, keys.tick, turnMark('ABC', '1:u1'));
        claimTurnMark(s, turnMarkKeys('c2').start, turnMark('ABC', '1:u2'));
        clearTurnMarks(s, 'c1');
        expect(s.data.has(keys.start)).toBe(false);
        expect(s.data.has(keys.tick)).toBe(false);
        expect(s.data.has(turnMarkKeys('c2').start)).toBe(true);
        expect(claimTurnMark(s, keys.start, turnMark('ABC', '1:u1'))).toBe(true);
    });

    it('con la quota piena claimTurnMark non lancia e il turno non si ripete finche\' la pagina resta aperta (B608)', () => {
        const full = {
            getItem: () => null,
            setItem: () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); },
            removeItem: () => {},
        };
        const key = turnMarkKeys('c-full').start;
        expect(() => claimTurnMark(full, key, turnMark('ABC', '1:u1'))).not.toThrow();
        expect(claimTurnMark(full, key, turnMark('ABC', '1:u1'))).toBe(false);
        // un altro turno e' nuovo; azzerando il combattimento anche il segno in memoria si dimentica
        expect(claimTurnMark(full, key, turnMark('ABC', '2:u1'))).toBe(true);
        clearTurnMarks(full, 'c-full');
        expect(claimTurnMark(full, key, turnMark('ABC', '2:u1'))).toBe(true);
    });
});
