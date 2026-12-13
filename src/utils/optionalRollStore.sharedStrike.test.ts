/**
 * Spunta condivisa di un'arma (`sharedAcross` attacco + danno: Mira Mortale) — tabella degli stati e degli eventi.
 *
 * Stati della spunta nel negozio (il «danno usato per primo» si spende subito, quindi «entrambi usati» = spenta):
 *   OFF      spenta (non armata)
 *   FRESH    armata, nessun tiro l'ha ancora usata
 *   ATK      armata, il tiro d'attacco l'ha usata (resta il danno)
 *   (DMG     solo danno usato: non puo' piu' dare nulla a un attacco, quindi la spunta si spende e lo stato torna OFF)
 *
 * Eventi (e cosa entra nel tiro, stato dopo, casella = «armata nel negozio»):
 *   evento           | OFF                  | FRESH                    | ATK
 *   Attacco          | 10, OFF              | 8 (−2), ATK              | nuovo Colpo: spesa, 10, OFF
 *   Danno / critico  | 1d6, OFF             | 1d6+4, OFF (danno 1°)    | 1d6+4, OFF (Colpo completo)
 *   spunta tolta     | OFF                  | OFF                      | OFF (tiri serviti dimenticati)
 *   spunta rimessa   | FRESH                | (gia' armata: nulla)     | (gia' armata: nulla)
 *   chiusura finestra| OFF                  | FRESH (non iniziata)     | OFF (iniziata: spesa)
 *   riapertura       | come chiusura, poi la finestra ripropone la spunta
 *   altra arma       | nulla                | nulla                    | nulla (scope diverso)
 * Casella a meta' Colpo (c): resta accesa finche' la spunta puo' ancora dare qualcosa (FRESH, ATK); a danno gia' tirato non puo' piu' darne
 * (l'attacco successivo apre un altro Colpo) e si spegne subito. Il title dell'Attacco e il tiro usano la stessa selezione (`acceptForNewStrike`).
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
    acceptForNewStrike, applyArmedModifiers, applyArmedToFormula, beginStrike, beginWeaponWindow, clearArmedModifiers, finishCastModifiers, getArmedModifiers, scopedModifierId, setArmedModifier,
} from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';

afterEach(() => clearArmedModifiers());

const aim: OptionalRollModifier = {
    id: scopedModifierId('k', 'strike-deadly-aim'), name: 'Deadly Aim', source: 'Deadly Aim', conditions: [], bonus: 4, bonusType: 'circumstance',
    selectors: ['ranged-attack', 'damage'], bonusBySelector: { 'ranged-attack': -2 }, sharedAcross: ['ranged-attack', 'damage'],
};
const isArmed = () => getArmedModifiers().some(m => m.id === aim.id);

type Ev = 'atk' | 'dmg' | 'crit' | 'off' | 'on' | 'close' | 'reopen' | 'other' | 'castEnd';
/** One event: what a roll got (the title of the Attack button and the roll that follows), or nothing */
const run = (events: Ev[]): { log: string[]; armed: boolean } => {
    const log: string[] = [];
    for (const e of events) {
        if (e === 'atk') {
            // title first (spends nothing), then the roll, exactly as the dice window does
            const title = applyArmedModifiers('ranged-attack', 10, [], 'k', acceptForNewStrike('k'), false).modifier;
            beginStrike('k');
            const roll = applyArmedModifiers('ranged-attack', 10, [], 'k').modifier;
            expect(title).toBe(roll); // the number the button shows is the one the roll uses
            log.push(`atk ${roll}`);
        }
        else if (e === 'dmg' || e === 'crit') log.push(`${e} ${applyArmedToFormula('ranged-damage', '1d6', [], 'k', e === 'crit').formula}`);
        else if (e === 'off') setArmedModifier(aim, false);
        else if (e === 'on') setArmedModifier(aim, true);
        else if (e === 'close') { beginWeaponWindow('other', []); finishCastModifiers(); }
        else if (e === 'reopen') beginWeaponWindow('k', [aim]);
        else if (e === 'other') beginStrike('other');
        else finishCastModifiers();
    }
    return { log, armed: isArmed() };
};

describe('Mira Mortale: tabella stati x eventi', () => {
    // [descrizione, eventi (dopo la spunta armata), tiri attesi, spunta armata alla fine]
    const table: Array<[string, Ev[], string[], boolean]> = [
        ['FRESH + Attacco: −2, resta il danno (ATK)', ['atk'], ['atk 8'], true],
        ['ATK + Danno: +4, Colpo completo, spenta', ['atk', 'dmg'], ['atk 8', 'dmg 1d6+4'], false],
        ['ATK + Critico: +4 nel danno critico, spenta', ['atk', 'crit'], ['atk 8', 'crit 1d6+4'], false],
        ['FRESH + Danno per primo: +4, poi non puo\' dare nulla a un attacco: spenta subito (c)', ['dmg'], ['dmg 1d6+4'], false],
        ['(a) solo danno e poi Attacco: title e tiro senza −2', ['dmg', 'atk'], ['dmg 1d6+4', 'atk 10'], false],
        ['ATK + secondo Attacco = nuovo Colpo: spesa, niente −2 (title = tiro)', ['atk', 'atk'], ['atk 8', 'atk 10'], false],
        ['ATK + Danno + Danno: il secondo e\' senza (gia\' spesa)', ['atk', 'dmg', 'dmg'], ['atk 8', 'dmg 1d6+4', 'dmg 1d6'], false],
        ['(b) ATK, tolta e rimessa: riaperta, il secondo Attacco ha di nuovo −2', ['atk', 'off', 'on', 'atk'], ['atk 8', 'atk 8'], true],
        ['(b) ATK, tolta e rimessa, poi il Danno: +4 (un Colpo nuovo completo)', ['atk', 'off', 'on', 'atk', 'dmg'], ['atk 8', 'atk 8', 'dmg 1d6+4'], false],
        ['ATK, tolta e basta: niente piu\' bonus', ['atk', 'off', 'dmg'], ['atk 8', 'dmg 1d6'], false],
        ['ATK, rimessa senza averla tolta: nessun azzeramento, l\'Attacco dopo apre un altro Colpo', ['atk', 'on', 'atk'], ['atk 8', 'atk 10'], false],
        ['FRESH, tolta e rimessa: ancora FRESH', ['off', 'on', 'atk'], ['atk 8'], true],
        ['FRESH + chiusura + riapertura: non iniziata, resta armata per il Colpo dopo', ['close', 'reopen', 'atk'], ['atk 8'], true],
        ['ATK + chiusura (sul suo stesso scope: riapertura) spende: niente −2 al Colpo nuovo', ['atk', 'reopen', 'atk'], ['atk 8', 'atk 10'], false],
        ['ATK + fine del lancio (finestra chiusa): spesa', ['atk', 'castEnd', 'dmg'], ['atk 8', 'dmg 1d6'], false],
        ['ATK + Colpo di un\'altra arma: non spende questa', ['atk', 'other', 'dmg'], ['atk 8', 'dmg 1d6+4'], false],
    ];
    it.each(table)('%s', (_d, events, expectedLog, armedAtEnd) => {
        setArmedModifier(aim, true);
        const { log, armed } = run(events);
        expect(log).toEqual(expectedLog);
        expect(armed).toBe(armedAtEnd);
    });

    it('spunta `weapon:` a tre rami, danno tirato per primo: resta armata (iniziata) e senza la selezione comune title e tiro divergono; con essa coincidono', () => {
        const three: OptionalRollModifier = { ...aim, id: scopedModifierId('k', 'three-branch'), sharedAcross: ['ranged-attack', 'damage', 'strike-extra'] };
        setArmedModifier(three, true);
        expect(applyArmedToFormula('ranged-damage', '1d6', [], 'k').formula).toBe('1d6+4');
        expect(getArmedModifiers().some(m => m.id === three.id)).toBe(true); // a branch ('strike-extra') is left that is not an attack: not spent yet
        // the title WITHOUT the common selection (the old behaviour) would promise −2; the roll opens a new Strike and spends the tick first
        const legacyTitle = applyArmedModifiers('ranged-attack', 10, [], 'k', undefined, false).modifier;
        const title = applyArmedModifiers('ranged-attack', 10, [], 'k', acceptForNewStrike('k'), false).modifier;
        beginStrike('k');
        const roll = applyArmedModifiers('ranged-attack', 10, [], 'k').modifier;
        expect(legacyTitle).toBe(8);
        expect(title).toBe(10);
        expect(roll).toBe(10);
    });

    it('OFF: nessun evento di tiro cambia niente (spunta mai armata)', () => {
        const { log, armed } = run(['atk', 'dmg', 'crit']);
        expect(log).toEqual(['atk 10', 'dmg 1d6', 'crit 1d6']);
        expect(armed).toBe(false);
    });

    it('OFF + spunta messa: FRESH', () => {
        expect(run(['on']).armed).toBe(true);
    });

    it('la spunta di un incantesimo (id non `weapon:`) condivisa tra danno e cura NON si azzera ne\' si spende a meta\' lancio (Potenza stregonesca)', () => {
        const potency: OptionalRollModifier = { id: 'class:sorcerous-potency', name: 'Sorcerous Potency', bonus: 2, bonusType: 'status', selectors: ['spell-damage', 'spell-healing'], sharedAcross: ['spell-damage', 'spell-healing'], conditions: [], source: 'Sorcerous Potency' };
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-damage', '2d8', []).formula).toBe('2d8+2');
        setArmedModifier(potency, false);
        setArmedModifier(potency, true); // togliere e rimettere a meta' lancio non la riapre
        expect(applyArmedToFormula('spell-damage', '2d8', []).formula).toBe('2d8');
        expect(applyArmedToFormula('spell-healing', '2d8', []).formula).toBe('2d8+2');
    });
});
