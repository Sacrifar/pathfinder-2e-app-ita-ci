import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { validateMemberOffers } from '../services/allyOffersValidation';
import { limitPublishedOffers } from '../services/gmSessionCharacter';
import {
    addManualAllyOffer, getAllyOffers, normalizeManualAllyOffer, removeManualAllyOffer, tickManualAllyOffers, toggleSuspendedAura,
    type AllyBuffEntry, type ReceivedOffer,
} from './allyOffers';
import { acceptAllyOffer, reconcileAllyEffects } from './allyEffects';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';

const champion = classes.find(c => c.name === 'Champion')!;
const AURA = 'aura:champion:aura-of-life';
const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
const build = (feats: CharacterFeat[] = [feat('aura-of-life', 14)]): Character =>
    ({ ...createEmptyCharacter(), classId: champion.id, level: 14, feats }) as Character;

describe('toggleSuspendedAura', () => {
    it('aura sospesa -> getAllyOffers senza quella voce; riattivata -> torna', () => {
        const c = build();
        expect(getAllyOffers(c).map(o => o.key)).toEqual([AURA]);
        const off = toggleSuspendedAura(c, AURA);
        expect(off.suspendedAuras).toEqual([AURA]);
        expect(getAllyOffers(off)).toEqual([]);
        const on = toggleSuspendedAura(off, AURA);
        expect(getAllyOffers(on).map(o => o.key)).toEqual([AURA]);
        expect(on.suspendedAuras).toBeUndefined();
    });

    it('sospendere un\'aura non posseduta non fa comparire altro; chiave non-aura o sconosciuta -> stesso oggetto', () => {
        const c = build([]);
        expect(getAllyOffers(toggleSuspendedAura(c, AURA))).toEqual([]);
        expect(toggleSuspendedAura(c, 'spell:bless')).toBe(c);
        expect(toggleSuspendedAura(c, 'aura:inventata')).toBe(c);
    });

    it('immutabile: il personaggio di partenza non cambia', () => {
        const c = build();
        const snapshot = JSON.stringify(c);
        toggleSuspendedAura(c, AURA);
        expect(JSON.stringify(c)).toBe(snapshot);
    });
});

describe('offerte manuali (B/C)', () => {
    it('senza offerte manuali nessuna B/C, anche con aure presenti', () => {
        const offers = getAllyOffers(build());
        expect(offers.every(o => o.kind === 'aura')).toBe(true);
    });

    it('addManualAllyOffer: composizione e capacita\' compaiono con la categoria giusta', () => {
        let c = addManualAllyOffer(build([]), { key: 'spell:bless', rounds: 3 });
        c = addManualAllyOffer(c, { key: 'ability:cavalier:cavaliers-banner' });
        const offers = getAllyOffers(c);
        expect(offers).toEqual([
            { key: 'spell:bless', kind: 'spell', rounds: 3 },
            { key: 'ability:cavalier:cavaliers-banner', kind: 'ability' },
        ]);
    });

    it('chiave aura o sconosciuta -> rifiutata, personaggio invariato', () => {
        const c = build();
        expect(addManualAllyOffer(c, { key: AURA })).toBe(c);
        expect(addManualAllyOffer(c, { key: 'spell:inventato' })).toBe(c);
        expect(addManualAllyOffer(c, { key: undefined as unknown as string })).toBe(c);
    });

    it('rank scartato per le voci senza maxRank; rounds limitati; rounds non validi in aggiunta valgono il default del catalogo', () => {
        const key = 'spell:bless';
        const over = getAllyOffers(addManualAllyOffer(build([]), { key, rounds: 99, rank: 99 }))[0];
        expect(over.rounds).toBe(10);
        expect(over.rank).toBeUndefined();
        expect(getAllyOffers(addManualAllyOffer(build([]), { key, rounds: -4 }))[0].rounds).toBe(10);
        expect(getAllyOffers(addManualAllyOffer(build([]), { key, rounds: 1.5 }))[0].rounds).toBe(10);
        // voce senza durata nel catalogo: nessun rounds
        const banner = getAllyOffers(addManualAllyOffer(build([]), { key: 'ability:cavalier:cavaliers-banner', rounds: 5 }))[0];
        expect(banner.rounds).toBeUndefined();
    });

    it('scelte sconosciute scartate; la stessa chiave offerta due volte sostituisce la precedente', () => {
        let c = addManualAllyOffer(build([]), { key: 'spell:bless', choices: { falso: 'x' }, rounds: 2 });
        expect(c.manualAllyOffers).toEqual([{ key: 'spell:bless', rounds: 2 }]);
        c = addManualAllyOffer(c, { key: 'spell:bless', rounds: 7 });
        expect(c.manualAllyOffers).toEqual([{ key: 'spell:bless', rounds: 7 }]);
    });

    it('removeManualAllyOffer toglie la voce; assente -> stesso oggetto', () => {
        const c = addManualAllyOffer(build([]), { key: 'spell:bless' });
        expect(removeManualAllyOffer(c, 'spell:bless').manualAllyOffers).toBeUndefined();
        expect(removeManualAllyOffer(c, 'spell:altro')).toBe(c);
    });

    it('rank per una voce scalabile: dentro [minRank, maxRank] e al massimo ceil(livello / 2)', () => {
        const entry: AllyBuffEntry = { ...ALLY_BUFF_CATALOG.find(e => e.key === 'spell:bless')!, minRank: 2, maxRank: 6 };
        const rankAt = (level: number, rank: number) => normalizeManualAllyOffer({ level }, entry, { rank })?.rank;
        expect(rankAt(14, 99)).toBe(6);
        expect(rankAt(14, 1)).toBe(2);
        expect(rankAt(9, 99)).toBe(5);
        expect(rankAt(14, 4.9)).toBe(4);
        // livello basso: il grado massimo lanciabile (1) e' sotto il minimo della voce (2): il concedente non puo' lanciarla, niente offerta
        expect(normalizeManualAllyOffer({ level: 1 }, entry, { rank: 99 })).toBeUndefined();
        expect(rankAt(3, 99)).toBe(2);
        expect(normalizeManualAllyOffer({ level: 14 }, entry, {})?.rank).toBeUndefined();
    });

    it('offerta senza rounds su una voce con durata: pubblicata con la durata del catalogo e il tick la scala', () => {
        const c = { ...build([]), manualAllyOffers: [{ key: 'spell:bless' }] } as Character;
        expect(getAllyOffers(c)[0].rounds).toBe(10);
        expect(tickManualAllyOffers(c).manualAllyOffers).toEqual([{ key: 'spell:bless', rounds: 9 }]);
    });

    it('rounds rovinati (non interi o <= 0) arrivati da dati non migrati -> offerta non pubblicata', () => {
        for (const rounds of [0, -1, 1.5, NaN]) {
            const c = { ...build([]), manualAllyOffers: [{ key: 'spell:bless', rounds }] } as Character;
            expect(getAllyOffers(c)).toEqual([]);
        }
    });

    it('andata e ritorno: offerta -> pubblicazione -> convalida di chi riceve, senza perdere nulla', () => {
        const c = addManualAllyOffer(build([]), { key: 'spell:bless', rank: 1, rounds: 3 });
        const received = validateMemberOffers(limitPublishedOffers(getAllyOffers(c)));
        expect(received).toEqual([{ key: 'spell:bless', kind: 'spell', rounds: 3 }]);
        const banner = addManualAllyOffer(c, { key: 'ability:cavalier:cavaliers-banner' });
        expect(validateMemberOffers(limitPublishedOffers(getAllyOffers(banner))).map(o => o.key))
            .toEqual(['spell:bless', 'ability:cavalier:cavaliers-banner']);
    });

    it('andata e ritorno con rounds rovinati da un import: migrazione scarta l\'offerta, nulla arriva a chi riceve', () => {
        for (const rounds of [0, 1.5]) {
            const migrated = migrateCharacter({ ...build([]), manualAllyOffers: [{ key: 'spell:bless', rounds }, { key: 'composition:courageous-anthem' }] });
            const received = validateMemberOffers(limitPublishedOffers(getAllyOffers(migrated)));
            expect(received.map(o => o.key)).toEqual(['composition:courageous-anthem']);
        }
    });

    it('una voce manuale con chiave aura/sconosciuta arrivata da dati importati non viene pubblicata', () => {
        const c = { ...build([]), manualAllyOffers: [{ key: AURA }, { key: 'spell:inventato' }, { key: 'spell:bless' }, { key: 'spell:bless' }] } as Character;
        expect(getAllyOffers(c).map(o => o.key)).toEqual(['spell:bless']);
    });

    it('immutabile', () => {
        const c = build([]);
        const snapshot = JSON.stringify(c);
        const next = addManualAllyOffer(c, { key: 'spell:bless', rounds: 3 });
        const nextSnapshot = JSON.stringify(next);
        removeManualAllyOffer(next, 'spell:bless');
        tickManualAllyOffers(next);
        expect(JSON.stringify(c)).toBe(snapshot);
        expect(JSON.stringify(next)).toBe(nextSnapshot);
    });
});

// Player Core, «Durations»: «If a spell's duration is given in rounds, the number of rounds remaining decreases by 1 at the start of
// each of the spellcaster's turns, ending when the duration reaches 0.»
describe('tick dei round delle offerte', () => {
    it('Inno di Coraggio: il ricevente lo ha ancora nei turni nemici e lo perde all\'inizio del turno di chi l\'ha offerto', () => {
        const key = 'composition:courageous-anthem';
        const bard = addManualAllyOffer(build([]), { key });
        const received = acceptAllyOffer(build([]), { ...getAllyOffers(bard)[0], fromUid: 'u-bard', fromName: 'Bard' } as ReceivedOffer);
        const align = (to: Character, from: Character) => reconcileAllyEffects(to, { 'u-bard': getAllyOffers(from) }, ['u-bard']);

        const bardEnded = tickTurnEffects(bard);
        expect(getAllyOffers(bardEnded).map(o => o.key)).toEqual([key]);
        expect(align(received, bardEnded).activeEffects).toHaveLength(1);

        const bardStartsAgain = applyTurnStartEffects(bardEnded);
        expect(getAllyOffers(bardStartsAgain)).toEqual([]);
        expect(align(received, bardStartsAgain).activeEffects ?? []).toHaveLength(0);
    });

    it('rounds: 3 -> cala all\'inizio di ogni turno di chi offre, mai alla fine, e a 0 sparisce', () => {
        let c = addManualAllyOffer(build([]), { key: 'spell:bless', rounds: 3 });
        expect(tickTurnEffects(c).manualAllyOffers?.map(o => o.rounds)).toEqual([3]);
        c = applyTurnStartEffects(c);
        expect(getAllyOffers(c)[0].rounds).toBe(2);
        c = applyTurnStartEffects(c);
        expect(getAllyOffers(c)[0].rounds).toBe(1);
        c = applyTurnStartEffects(c);
        expect(getAllyOffers(c)).toEqual([]);
        expect(c.manualAllyOffers).toBeUndefined();
    });

    it('finito il combattimento (iniziativa azzerata) le offerte fino a 1 minuto cadono, quelle senza durata restano', () => {
        let c = addManualAllyOffer(build([]), { key: 'composition:courageous-anthem' });
        c = addManualAllyOffer(c, { key: 'spell:bless' });
        c = addManualAllyOffer(c, { key: 'ability:cavalier:cavaliers-banner' });
        expect(applyCombatResetEffects(tickTurnEffects(c)).manualAllyOffers?.map(o => o.key)).toEqual(['ability:cavalier:cavaliers-banner']);
    });

    it('ogni voce del catalogo con una durata dura quanto dice: N inizi turno di chi offre', () => {
        for (const entry of ALLY_BUFF_CATALOG.filter(e => e.rounds !== undefined)) {
            let c = { ...build([]), manualAllyOffers: [{ key: entry.key, rounds: entry.rounds }] } as Character;
            expect(tickTurnEffects(c).manualAllyOffers, entry.key).toEqual([{ key: entry.key, rounds: entry.rounds, seenTurn: true }]);
            for (let turn = 1; turn < entry.rounds!; turn++) c = applyTurnStartEffects(c);
            expect(c.manualAllyOffers?.map(o => ({ key: o.key, rounds: o.rounds })), entry.key).toEqual([{ key: entry.key, rounds: 1 }]);
            expect(applyTurnStartEffects(c).manualAllyOffers, entry.key).toBeUndefined();
        }
    });

    it('le offerte senza rounds restano; nessuna offerta -> stesso oggetto', () => {
        const c = addManualAllyOffer(build([]), { key: 'ability:cavalier:cavaliers-banner' });
        expect(tickManualAllyOffers(c)).toBe(c);
        expect(tickTurnEffects(c).manualAllyOffers).toEqual(c.manualAllyOffers!.map(o => ({ ...o, seenTurn: true })));
        const empty = build([]);
        expect(tickManualAllyOffers(empty)).toBe(empty);
    });

    it('con offerte miste scade solo quella a 0', () => {
        let c = addManualAllyOffer(build([]), { key: 'composition:courageous-anthem' });
        c = addManualAllyOffer(c, { key: 'ability:cavalier:cavaliers-banner' });
        c = tickManualAllyOffers(c);
        expect(c.manualAllyOffers?.map(o => o.key)).toEqual(['ability:cavalier:cavaliers-banner']);
    });
});

describe('migrateCharacter conserva i campi', () => {
    it('conserva suspendedAuras e manualAllyOffers validi, scarta il resto', () => {
        const c = migrateCharacter({
            ...build(),
            suspendedAuras: [AURA, AURA, 5],
            manualAllyOffers: [
                { key: 'spell:bless', rank: 2, rounds: 4, choices: { a: 'b', c: 3 } }, { key: 7 }, null,
                { key: 'composition:courageous-anthem', rounds: 0 }, { key: 'ability:cavalier:cavaliers-banner', rounds: 2.5 },
            ],
        });
        expect(c.suspendedAuras).toEqual([AURA]);
        expect(c.manualAllyOffers).toEqual([{ key: 'spell:bless', rank: 2, choices: { a: 'b' }, rounds: 4 }]);
    });

    it('campi assenti o vuoti restano assenti; tipo sbagliato -> assente', () => {
        const c = migrateCharacter({ ...build(), suspendedAuras: [], manualAllyOffers: 'x' });
        expect(c.suspendedAuras).toBeUndefined();
        expect(c.manualAllyOffers).toBeUndefined();
        expect('suspendedAuras' in migrateCharacter(build())).toBe(false);
    });
});
