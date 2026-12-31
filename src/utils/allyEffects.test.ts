import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { createActiveEffect } from './effectInstances';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { acceptAllyOffer, allyEffectId, findAllyEffect, reconcileAllyEffects, ROUNDS_MARGIN } from './allyEffects';
import type { ReceivedOffer } from './allyOffers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
    } as Character);

const anthem = (extra: Partial<ReceivedOffer> = {}): ReceivedOffer =>
    ({ key: 'composition:courageous-anthem', kind: 'composition', fromUid: 'u-mario', fromName: 'Mario', ...extra });
const bless = (extra: Partial<ReceivedOffer> = {}): ReceivedOffer =>
    ({ key: 'spell:bless', kind: 'spell', fromUid: 'u-anna', fromName: 'Anna', ...extra });
const aura = (): ReceivedOffer =>
    ({ key: 'aura:champion:aura-of-life', kind: 'aura', fromUid: 'u-luisa', fromName: 'Luisa' });

const attackBonus = (c: Character) => getBuffBonus(c.buffs, 'attack');
const sources = (c: Character) => c.buffs.filter(b => b.source?.startsWith('effect:')).map(b => b.source);

describe('acceptAllyOffer', () => {
    it('Inno di Coraggio da Mario -> +1 stato al colpo, sorgente effect:Courageous Anthem, marcatore fromAlly', () => {
        const base = build();
        expect(attackBonus(base)).toBe(0);
        const accepted = build({ activeEffects: acceptAllyOffer(base, anthem()).activeEffects });
        expect(accepted.activeEffects).toHaveLength(1);
        expect(accepted.activeEffects![0].fromAlly).toEqual({ uid: 'u-mario', name: 'Mario', key: 'composition:courageous-anthem' });
        expect(attackBonus(accepted)).toBe(1);
        expect(accepted.buffs.find(b => b.selector === 'attack' && b.source?.startsWith('effect:'))).toMatchObject({ source: 'effect:Courageous Anthem', type: 'status', bonus: 1 });
    });

    it('con Eroismo gia attivo (+1 stato) il colpo resta +1, non +2', () => {
        const heroism = getEffectByName('Heroism')!;
        const withHeroism = build({ activeEffects: [createActiveEffect(heroism, 'h1', { rank: 3 })] });
        expect(attackBonus(withHeroism)).toBe(1);
        const both = build({ activeEffects: acceptAllyOffer(withHeroism, anthem()).activeEffects });
        expect(both.activeEffects).toHaveLength(2);
        expect(sources(both)).toEqual(expect.arrayContaining(['effect:Heroism', 'effect:Courageous Anthem']));
        expect(attackBonus(both)).toBe(1);
    });

    it('doppia accettazione della stessa (uid, key): un solo effetto, stesso oggetto', () => {
        const once = acceptAllyOffer(build(), anthem());
        const twice = acceptAllyOffer(once, anthem());
        expect(twice).toBe(once);
        expect(twice.activeEffects).toHaveLength(1);
        expect(twice.activeEffects![0].id).toBe(allyEffectId('u-mario', 'composition:courageous-anthem'));
    });

    it('stessa chiave da due concedenti diversi: due effetti, ma il bonus dello stesso tipo non si somma', () => {
        const both = build({ activeEffects: acceptAllyOffer(acceptAllyOffer(build(), anthem()), anthem({ fromUid: 'u-anna', fromName: 'Anna' })).activeEffects });
        expect(both.activeEffects).toHaveLength(2);
        expect(attackBonus(both)).toBe(1);
    });

    it('chiave sconosciuta (non in catalogo): nessun cambiamento, mai regole dalla rete', () => {
        const c = build();
        expect(acceptAllyOffer(c, anthem({ key: 'spell:inventato' }))).toBe(c);
        const hostile = { ...anthem(), rules: [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 99 }] } as ReceivedOffer;
        expect(getBuffBonus(build({ activeEffects: acceptAllyOffer(c, hostile).activeEffects }).buffs, 'ac')).toBe(0);
    });

    it('roundsRemaining = min(offer.rounds ?? catalogo, catalogo) + margine; 999 e valori non validi stanno nel catalogo', () => {
        // Benedizione: durata 10 nel catalogo
        expect(acceptAllyOffer(build(), bless({ rounds: 3 })).activeEffects![0].roundsRemaining).toBe(3 + ROUNDS_MARGIN);
        expect(acceptAllyOffer(build(), bless()).activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
        expect(acceptAllyOffer(build(), bless({ rounds: 999 })).activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
        for (const rounds of [0, -2, 1.5, Number.NaN]) {
            expect(acceptAllyOffer(build(), bless({ rounds })).activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
        }
        // Inno di Coraggio: durata 1 nel catalogo, tetto di rete 4 round (Lingering Composition, B466); senza round chiesti vale 1
        expect(acceptAllyOffer(build(), anthem({ rounds: 999 })).activeEffects![0].roundsRemaining).toBe(4 + ROUNDS_MARGIN);
        expect(acceptAllyOffer(build(), anthem({})).activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
    });

    it('una voce senza durata nel catalogo (aura) non ha roundsRemaining, anche se l\'offerta ne dichiara', () => {
        expect(acceptAllyOffer(build(), { ...aura(), rounds: 5 }).activeEffects![0].roundsRemaining).toBeUndefined();
    });

    it('un\'aura senza durata resta attiva dopo i tick', () => {
        const c = acceptAllyOffer(build(), aura());
        expect(c.activeEffects).toHaveLength(1);
        expect(tickTurnEffects(c)).toBe(c);
    });

    it('Aura di Vita da due alleati (e con la propria): resistenza al vuoto effettiva 5, non 10 ne\' righe sommate', () => {
        const voidRes = (c: Character) => c.resistances.filter(r => r.type === 'void');
        const one = build({ activeEffects: acceptAllyOffer(build(), aura()).activeEffects });
        expect(one.activeEffects).toHaveLength(1);
        expect(voidRes(one).map(r => r.value)).toEqual([5]);

        const two = build({ activeEffects: acceptAllyOffer(acceptAllyOffer(build(), aura()), { ...aura(), fromUid: 'u-anna', fromName: 'Anna' }).activeEffects });
        expect(two.activeEffects).toHaveLength(2);
        expect(voidRes(two).map(r => r.value)).toEqual([5]);

        const aol = getEffectByName('Aura of Life')!;
        const own = createActiveEffect(aol, 'mine', { rank: aol.level });
        const three = build({ activeEffects: [own, ...two.activeEffects!] });
        expect(three.activeEffects).toHaveLength(3);
        expect(voidRes(three).map(r => r.value)).toEqual([5]);
    });
});

describe('reconcileAllyEffects', () => {
    const accepted = () => build({ activeEffects: acceptAllyOffer(build(), anthem()).activeEffects });
    const key = 'composition:courageous-anthem';

    it('offerta ritirata da un concedente fresco -> effetto tolto e bonus sparito', () => {
        const c = accepted();
        expect(attackBonus(c)).toBe(1);
        const after = build({ activeEffects: reconcileAllyEffects(c, { 'u-mario': [] }, ['u-mario']).activeEffects });
        expect(after.activeEffects).toHaveLength(0);
        expect(attackBonus(after)).toBe(0);
        // concedente fresco senza nessun documento di offerte = ritiro
        expect(reconcileAllyEffects(c, {}, ['u-mario']).activeEffects).toHaveLength(0);
    });

    it('concedente fresco che elenca ancora la chiave: nessun cambiamento', () => {
        const c = accepted();
        expect(reconcileAllyEffects(c, { 'u-mario': [{ key }] }, ['u-mario'])).toBe(c);
    });

    it('concedente scaduto -> l\'effetto resta, marcato unconfirmed, e il bonus c\'e\' ancora', () => {
        const c = accepted();
        const stale = reconcileAllyEffects(c, {}, []);
        expect(stale.activeEffects).toHaveLength(1);
        expect(stale.activeEffects![0].fromAlly).toEqual({ uid: 'u-mario', name: 'Mario', key, unconfirmed: true });
        expect(attackBonus(build({ activeEffects: stale.activeEffects }))).toBe(1);
        // gia marcato: stesso oggetto
        expect(reconcileAllyEffects(stale, {}, [])).toBe(stale);
    });

    it('offerta tornata (concedente di nuovo fresco): unconfirmed tolto', () => {
        const stale = reconcileAllyEffects(accepted(), {}, []);
        const back = reconcileAllyEffects(stale, { 'u-mario': [{ key }] }, ['u-mario']);
        expect(back.activeEffects![0].fromAlly).toEqual({ uid: 'u-mario', name: 'Mario', key });
        expect('unconfirmed' in back.activeEffects![0].fromAlly!).toBe(false);
    });

    it('concedente scaduto che torna fresco ma senza l\'offerta: effetto tolto', () => {
        const stale = reconcileAllyEffects(accepted(), {}, []);
        expect(reconcileAllyEffects(stale, { 'u-mario': [] }, ['u-mario']).activeEffects).toHaveLength(0);
    });

    it('tocca solo gli effetti degli alleati: quelli propri restano', () => {
        const heroism = getEffectByName('Heroism')!;
        const mine = createActiveEffect(heroism, 'h1', { rank: 3 });
        const c = acceptAllyOffer(build({ activeEffects: [mine] }), anthem());
        const after = reconcileAllyEffects(c, {}, ['u-mario']);
        expect(after.activeEffects).toEqual([mine]);
        const noAlly = build({ activeEffects: [mine] });
        expect(reconcileAllyEffects(noAlly, {}, ['u-mario'])).toBe(noAlly);
    });

    it('ogni concedente a modo suo: Mario scaduto, Luisa fresca che ha ritirato', () => {
        const c = acceptAllyOffer(accepted(), aura());
        expect(c.activeEffects).toHaveLength(2);
        const after = reconcileAllyEffects(c, { 'u-luisa': [] }, ['u-luisa']);
        expect(after.activeEffects).toHaveLength(1);
        expect(findAllyEffect(after, 'u-mario', key)?.fromAlly?.unconfirmed).toBe(true);
        expect(findAllyEffect(after, 'u-luisa', 'aura:champion:aura-of-life')).toBeUndefined();
    });
});

describe('roundsRemaining e inizio del turno di chi riceve', () => {
    it('roundsRemaining 2 (Benedizione, 1 round + margine): al secondo inizio turno l\'effetto e il suo bonus spariscono', () => {
        const c = build({ activeEffects: acceptAllyOffer(build(), bless({ rounds: 1 })).activeEffects });
        expect(c.activeEffects![0].roundsRemaining).toBe(2);
        expect(attackBonus(c)).toBe(1);
        const one = applyTurnStartEffects(c);
        expect(one.activeEffects![0].roundsRemaining).toBe(1);
        expect(attackBonus(build({ activeEffects: one.activeEffects }))).toBe(1);
        const two = applyTurnStartEffects(one);
        expect(two.activeEffects).toEqual([]);
        expect(attackBonus(build({ activeEffects: two.activeEffects }))).toBe(0);
    });

    it('composizione rilanciata ogni turno: offerta rounds 1, tick, riconferma -> ancora presente e +1 dopo il ricalcolo', () => {
        const key = 'composition:courageous-anthem';
        let c = build({ activeEffects: acceptAllyOffer(build(), anthem({ rounds: 1 })).activeEffects });
        for (let turn = 0; turn < 5; turn++) {
            c = applyTurnStartEffects(c);
            expect(c.activeEffects).toHaveLength(1);
            c = reconcileAllyEffects(c, { 'u-mario': [{ key, rounds: 1 }] }, ['u-mario']);
            expect(c.activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
        }
        expect(attackBonus(build({ activeEffects: c.activeEffects }))).toBe(1);
    });

    it('senza riconferma l\'effetto scade da solo; rounds 999 della riconferma e\' limitato al catalogo; riconferma identica = stesso oggetto', () => {
        const key = 'composition:courageous-anthem';
        const c = acceptAllyOffer(build(), anthem({ rounds: 1 }));
        expect(reconcileAllyEffects(c, { 'u-mario': [{ key, rounds: 1 }] }, ['u-mario'])).toBe(c);
        expect(applyTurnStartEffects(applyTurnStartEffects(c)).activeEffects).toEqual([]);
        const ticked = applyTurnStartEffects(c);
        expect(reconcileAllyEffects(ticked, { 'u-mario': [{ key, rounds: 999 }] }, ['u-mario']).activeEffects![0].roundsRemaining).toBe(4 + ROUNDS_MARGIN);
    });

    it('la riconferma non da\' durata a una voce che non ne ha (aura)', () => {
        const c = acceptAllyOffer(build(), aura());
        expect(reconcileAllyEffects(c, { 'u-luisa': [{ key: 'aura:champion:aura-of-life', rounds: 4 }] }, ['u-luisa'])).toBe(c);
    });

    it('gli effetti senza roundsRemaining non toccano il tick: si segna solo il turno visto, poi stesso oggetto', () => {
        const heroism = getEffectByName('Heroism')!;
        const c = build({ activeEffects: [createActiveEffect(heroism, 'h1', { rank: 3 })] });
        const seen = tickTurnEffects(c);
        expect(seen.activeEffects).toEqual([{ ...c.activeEffects![0], seenTurn: true }]);
        expect(tickTurnEffects(seen)).toBe(seen);
    });
});

describe('migrateCharacter conserva fromAlly e roundsRemaining', () => {
    it('round trip JSON', () => {
        const c = acceptAllyOffer(build(), bless({ rounds: 4 }));
        const stale = reconcileAllyEffects(c, {}, []);
        const migrated = migrateCharacter(JSON.parse(JSON.stringify(stale)));
        expect(migrated.activeEffects).toEqual(stale.activeEffects);
        expect(migrated.activeEffects![0].fromAlly?.unconfirmed).toBe(true);
        expect(migrated.activeEffects![0].roundsRemaining).toBe(4 + ROUNDS_MARGIN);
    });

    it('fromAlly malformato viene scartato, l\'effetto resta', () => {
        const c = acceptAllyOffer(build(), anthem());
        const dirty = JSON.parse(JSON.stringify(c));
        dirty.activeEffects[0].fromAlly = { uid: 5 };
        dirty.activeEffects[0].roundsRemaining = 'x';
        const migrated = migrateCharacter(dirty);
        expect(migrated.activeEffects).toHaveLength(1);
        expect(migrated.activeEffects![0].fromAlly).toBeUndefined();
        expect(migrated.activeEffects![0].roundsRemaining).toBeUndefined();
    });
});
