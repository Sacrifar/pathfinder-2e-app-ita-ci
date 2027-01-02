/**
 * I PF temporanei dati da un effetto finiscono con l'effetto, in qualunque modo finisca; restano quelli di un'altra fonte.
 * «Most temporary Hit Points last for a limited duration… You can have temporary Hit Points from only one source at a time»
 * (Player Core, Temporary Hit Points). Si guarda il valore della scheda dopo il ricalcolo, come nella pagina.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries, classes, getArmor } from '../data';
import { getSuggestedEffects } from './effectSuggestions';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect, endTimedEffectsOnRest, removeLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { acceptAllyOffer, reconcileAllyEffects } from './allyEffects';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import type { ReceivedOffer } from './allyOffers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);
const card = (name: string, id = 'card', rank?: number): ActiveEffect => {
    const def = getEffectByName(name)!;
    return createActiveEffect(def, id, { rank: rank ?? defaultEffectRank(def), choices: defaultEffectChoices(def) });
};
const on = (c: Character, name: string, id?: string, rank?: number) => recalculateCharacter(activateLibraryEffect(c, card(name, id, rank)));
const temp = (c: Character) => c.hitPoints.temporary;
/** Il campo «PF temporanei» della finestra dei PF */
const typed = (c: Character, temporary: number) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, temporary } });
const endTurn = (c: Character) => recalculateCharacter(tickTurnEffects(c));
const startTurn = (c: Character) => recalculateCharacter(applyTurnStartEffects(c));
const off = (c: Character, id = 'card') => recalculateCharacter(removeLibraryEffect(c, id));

describe('Libreria del Guardiano', () => {
    function guardian(featId: string, level: number) {
        return recalculateCharacter({ ...base(), classId: classes.find(c => c.name === 'Guardian')!.id,
            level, feats: [{ featId, level, source: 'class' }], equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id });
    }

    it('Armored Courage dal quarto, riduce la paura una sola volta e scade al decimo round', () => {
        for (const featId of ['armored-courage', 'eje2BkIpxCrf39E9']) {
            const c = { ...guardian(featId, 4), conditions: [{ id: 'TBSHQspnbcqxsmjL', value: 2 }] };
            const name = 'Armored Courage';
            expect(getSuggestedEffects(c).some(s => s.def.name === name)).toBe(true);
            expect(temp(on({ ...c, equippedArmor: undefined }, name))).toBe(0);
            expect(temp(on({ ...c, level: 3 }, name))).toBe(0);
            const active = on(c, name);
            expect([temp(active), active.conditions[0]?.value, active.activeEffects?.[0]?.roundsRemaining]).toEqual([4, 1, 10]);
            expect(recalculateCharacter(active).conditions[0]?.value).toBe(1);
            let during = typed(active, 2);
            for (let i = 1; i < 10; i++) during = startTurn(endTurn(during));
            expect(temp(during)).toBe(2);
            expect(temp(startTurn(endTurn(during)))).toBe(0);
            const stronger = on(typed({ ...c, conditions: [{ id: 'frightened', value: 1 }] }, 7), name);
            expect(stronger.conditions).toEqual([]);
            expect(temp(off(stronger))).toBe(7);
        }
    });

    it('Tough Cookie a metà PF o meno, arrotonda per difetto e finisce a fine incontro', () => {
        for (const featId of ['tough-cookie', 'RNBr91uB7lX9DldN']) {
            const c = guardian(featId, 10);
            const name = 'Tough Cookie';
            expect(getSuggestedEffects(c).some(s => s.def.name === name)).toBe(true);
            const use = (current: number, max: number) => on({ ...c, hitPoints: { ...c.hitPoints, current, max, maxOverride: max } }, name);
            expect(temp(use(65, 128))).toBe(0);
            expect(temp(use(63, 127))).toBe(63);
            expect(temp(use(64, 128))).toBe(64);
            const active = use(25, 128);
            expect([temp(active), active.activeEffects?.[0]?.roundsRemaining]).toEqual([64, 10]);
            expect(temp(recalculateCharacter(applyCombatResetEffects(active)))).toBe(64);
            expect(temp(recalculateCharacter(applyCombatResetEffects(endTurn(active))))).toBe(0);
        }
    });
});

describe('PF temporanei di un effetto: finiscono con l\'effetto', () => {
    it('a inizio turno (Vivacious Bravado: fino all\'inizio del tuo prossimo turno)', () => {
        const hero = on(base(), 'Vivacious Bravado');
        expect(temp(hero)).toBeGreaterThan(0);
        const gone = startTurn(endTurn(hero));
        expect(gone.activeEffects).toHaveLength(0);
        expect(temp(gone)).toBe(0);
    });

    it('a fine turno (Life-Giving Magic: fino alla fine del tuo prossimo turno), anche se in parte spesi', () => {
        const hero = typed(on(base(), 'Life-Giving Magic'), 1);
        const during = startTurn(hero);
        expect(temp(during)).toBe(1);
        const gone = endTurn(during);
        expect(gone.activeEffects).toHaveLength(0);
        expect(temp(gone)).toBe(0);
    });

    it('allo spegnimento a mano della carta', () => {
        const hero = on(base(), 'Heroes\' Call');
        expect(temp(hero)).toBe(16);
        expect(temp(off(typed(hero, 9)))).toBe(0);
    });

    it('col riposo lungo, per un effetto a round', () => {
        const hero = on(base(), 'Endure', 'card', 3);
        expect(temp(hero)).toBe(15);
        expect(temp(recalculateCharacter(endTimedEffectsOnRest(hero)))).toBe(0);
    });

    it('a fine combattimento, per un effetto a cui resta un round', () => {
        const hero = on(base(), 'Vivacious Bravado');
        expect(temp(hero)).toBeGreaterThan(0);
        expect(temp(recalculateCharacter(applyCombatResetEffects(hero)))).toBe(0);
    });

    it('quando l\'alleato ritira l\'offerta', () => {
        const offer = { key: 'spell:call-to-arms', kind: 'spell', rank: 4, fromUid: 'u-a', fromName: 'A' } as ReceivedOffer;
        const hero = recalculateCharacter(acceptAllyOffer(base(), offer));
        expect(temp(hero)).toBe(4);
        expect(temp(recalculateCharacter(reconcileAllyEffects(hero, { 'u-a': [] }, ['u-a'])))).toBe(0);
    });
});

describe('PF temporanei di un\'altra fonte: restano', () => {
    it('quelli più alti che c\'erano già', () => {
        const hero = on(typed(base(), 30), 'Heroes\' Call');
        expect(temp(off(hero))).toBe(30);
    });

    it('quelli più alti arrivati dopo', () => {
        const hero = typed(on(base(), 'Heroes\' Call'), 40);
        expect(temp(off(hero))).toBe(40);
    });

    it('spesi tutti quelli dell\'effetto, quelli scritti dopo restano', () => {
        const hero = typed(typed(on(base(), 'Heroes\' Call'), 0), 6);
        expect(temp(off(hero))).toBe(6);
    });

    it('di un secondo effetto più alto: spegnere il primo non li tocca, spegnere il secondo sì', () => {
        const both = on(on(base(), 'Endure', 'low', 1), 'Heroes\' Call', 'high');
        expect(temp(both)).toBe(16);
        expect(temp(off(both, 'low'))).toBe(16);
        expect(temp(off(both, 'high'))).toBe(0);
    });

    it('scheda salvata senza il campo: spegnere l\'effetto non tocca i PF temporanei', () => {
        const hero = on(base(), 'Heroes\' Call');
        const { tempHpFromEffect: _owner, ...old } = hero;
        expect(temp(off(migrateCharacter(old)))).toBe(16);
    });
});

describe('PF temporanei: la stessa carta riaccesa', () => {
    it('una trance rinnovata ridà il totale e non lo perde al ricalcolo', () => {
        const first = on(base(), 'Enter Spirit Trance', 'one');
        const full = temp(first);
        expect(full).toBeGreaterThan(0);
        const again = on(typed(first, 2), 'Enter Spirit Trance', 'two');
        expect(again.activeEffects).toHaveLength(1);
        expect(temp(again)).toBe(full);
        expect(temp(off(again, 'two'))).toBe(0);
    });

    it('due carte uguali: vale la più nuova, spegnere la vecchia non toglie nulla', () => {
        const both = on(on(base(), 'Heroes\' Call', 'one'), 'Heroes\' Call', 'two');
        expect(temp(off(both, 'one'))).toBe(16);
        expect(temp(off(both, 'two'))).toBe(0);
    });

    it('salvata e ricaricata, lo spegnimento li toglie ancora', () => {
        const hero = on(base(), 'Heroes\' Call');
        const loaded = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(hero))));
        expect(temp(off(loaded))).toBe(0);
    });
});

/** «…1 temporary Hit Point that lasts until the start of its next turn» (Wood Gate, Aura Junction): l'aura se ne va, i PF no */
describe('PF temporanei: aura del Legno ricevuta', () => {
    const wood = { key: 'aura:kineticist:wood-aura-junction', kind: 'aura', rank: 3, fromUid: 'u-kin', fromName: 'Kin' } as ReceivedOffer;
    const accepted = () => recalculateCharacter(acceptAllyOffer(base(), wood));
    const withdrawn = (c: Character) => recalculateCharacter(reconcileAllyEffects(c, { 'u-kin': [] }, ['u-kin']));
    const CARD = 'ally:u-kin:aura:kineticist:wood-aura-junction';

    it('ritirata, restano fino all\'inizio del tuo turno successivo', () => {
        const gone = withdrawn(accepted());
        expect(gone.activeEffects).toHaveLength(0);
        expect(temp(gone)).toBe(3);
        const ownTurnOver = endTurn(typed(gone, 2));
        expect(temp(ownTurnOver)).toBe(2);
        expect(temp(startTurn(ownTurnOver))).toBe(0);
    });

    it('rinnovati a inizio turno e poi ritirata: restano anche quelli, fino al turno dopo', () => {
        const renewed = startTurn(typed(accepted(), 0));
        expect(temp(renewed)).toBe(3);
        const gone = withdrawn(renewed);
        expect(temp(gone)).toBe(3);
        expect(temp(startTurn(gone))).toBe(0);
    });

    it('accettata con la riserva spenta e ritirata prima di un turno: restano lo stesso fino al turno', () => {
        const gone = withdrawn(accepted());
        expect(temp(recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(gone)))))).toBe(3);
    });

    it('tolta la carta con la X, stessa regola', () => {
        const gone = off(accepted(), CARD);
        expect(temp(gone)).toBe(3);
        expect(temp(startTurn(gone))).toBe(0);
    });

    it('a fine combattimento e col riposo lungo non restano', () => {
        const gone = withdrawn(accepted());
        expect(temp(recalculateCharacter(applyCombatResetEffects(gone)))).toBe(0);
        expect(temp(recalculateCharacter(endTimedEffectsOnRest(gone)))).toBe(0);
    });

    it('col riposo lungo se ne vanno anche con l\'aura ancora accesa, che resta', () => {
        const rested = recalculateCharacter(endTimedEffectsOnRest(accepted()));
        expect(rested.activeEffects).toHaveLength(1);
        expect(temp(rested)).toBe(0);
    });

    it('riaccettata prima del turno, riprende il legame e a inizio turno li rinnova', () => {
        const back = recalculateCharacter(acceptAllyOffer(withdrawn(accepted()), wood));
        expect(temp(back)).toBe(3);
        expect(temp(startTurn(typed(back, 1)))).toBe(3);
    });

    it('un valore più alto arrivato mentre aspettano resta', () => {
        const higher = typed(withdrawn(accepted()), 9);
        expect(temp(startTurn(higher))).toBe(9);
    });

    it('un effetto più alto acceso mentre aspettano se li prende, e finisce con la sua regola', () => {
        const hero = on(withdrawn(accepted()), 'Heroes\' Call', 'high');
        expect(temp(hero)).toBe(16);
        expect(temp(off(hero, 'high'))).toBe(0);
    });

    it('nel turno in cui un effetto più alto scade, l\'aura dà comunque i suoi', () => {
        const hero = endTurn(on(accepted(), 'Vivacious Bravado'));
        expect(temp(startTurn(hero))).toBe(3);
    });
});
