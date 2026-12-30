// @vitest-environment happy-dom
/**
 * Finalizzatori dello Spadaccino nella finestra dei dadi dell'arma (percorso reale: spunte armate, pulsanti, hook, esito): sul fallimento il pulsante Danno
 * tira solo i dadi del tick, DIMEZZATI con Finalizzatore Sicuro (`halfOnMiss`, come Certain Stratagem) e INTERI con Finalizzatore Preciso (`fullOnMiss`);
 * il tick di Finalizzatore in Ritirata sul tiro d'attacco porta la nota «Fai un Passo» fino all'esito sotto il tiro (solo sul fallimento).
 * Il 3D non parte in happy-dom: Math.random a 0 = ogni d6 vale 1 e il d20 vale 1 (il totale 5d6 e' 5, mezzo 2).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { clearArmedModifiers, getArmedModifiers, scopedModifierId, setArmedModifier, subscribeConsumedModifiers } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';
import { buildQaFixture } from '../../utils/__fixtures__/qaFixtureBuilder';
import { QA_SPECS } from '../../utils/__fixtures__/qaFixtures';
import { getFighterStrikeModifiers } from '../../utils/fighterStrikeModifiers';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const tick = (over: Partial<OptionalRollModifier>): OptionalRollModifier => ({
    id: scopedModifierId('k', 'finisher'), name: 'Confident Finisher', bonus: 0, dice: '5d6', bonusType: 'precision', selectors: ['damage'], conditions: ['finisher', 'attack-failure'],
    source: 'Confident Finisher', sourceIt: 'Finalizzatore Sicuro', ...over,
});
const retreatingTick = (): OptionalRollModifier => ({
    id: scopedModifierId('k', 'retreating'), name: 'Retreating Finisher', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: ['finisher'],
    source: 'Retreating Finisher', sourceIt: 'Finalizzatore in Ritirata',
    outcomeNotes: [{ outcomes: ['failure'], text: 'You Step as a free action', textIt: 'Fai un Passo come azione gratuita' }],
});
const rapier = (optionalModifiers: OptionalRollModifier[]): WeaponRollData => ({
    weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, optionalModifiers,
});
const critButton = () => container.querySelector('button.crit-btn') as HTMLButtonElement;
const damageButton = () => Array.from(container.querySelectorAll('button')).find(b => b.classList.contains('damage-btn') && !b.classList.contains('crit-btn'))!;
const attackButton = () => container.querySelector('button.attack-btn') as HTMLButtonElement; // the first one: the attack without a multiple attack penalty
const last = () => api.rolls[api.rolls.length - 1];
const open = async (w: WeaponRollData) => { await act(async () => { api.openDiceBoxWithWeapon(w); }); };
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};

beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('pulsante Danno con il tick del Finalizzatore armato (il tiro d\'attacco ha fallito)', () => {
    it('Finalizzatore Sicuro (halfOnMiss): solo i 5d6 del tick, dimezzati, etichetta con il ½', async () => {
        await mount('en');
        const t = tick({ halfOnMiss: true });
        await open(rapier([t]));
        await act(async () => { setArmedModifier(t, true); });
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('5d6');
        expect(last().halved).toBe(true);
        expect(last().total).toBe(2); // 5 dadi da 1 = 5, dimezzato (arrotondato per difetto)
        expect(last().label).toContain('Confident Finisher ½');
        expect(last().label).not.toContain('+4');
    });

    it('Finalizzatore Preciso (fullOnMiss): gli stessi 5d6 INTERI, nessun ½', async () => {
        await mount('en');
        const t = tick({ fullOnMiss: true, name: 'Precise Finisher', sourceIt: 'Finalizzatore Preciso' });
        await open(rapier([t]));
        await act(async () => { setArmedModifier(t, true); });
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('5d6');
        expect(last().halved).toBeUndefined();
        expect(last().total).toBe(5);
        expect(last().label).toContain('Precise Finisher');
        expect(last().label).not.toContain('½');
    });

    it('in italiano l\'etichetta usa il nome italiano del talento (Sicuro con ½, Preciso senza)', async () => {
        await mount('it');
        const half = tick({ halfOnMiss: true });
        await open(rapier([half]));
        await act(async () => { setArmedModifier(half, true); });
        await act(async () => { damageButton().click(); });
        expect(last().label).toContain('Finalizzatore Sicuro ½');
        const full = tick({ fullOnMiss: true, name: 'Precise Finisher', id: scopedModifierId('k', 'precise') });
        await act(async () => { setArmedModifier(full, true); });
        await act(async () => { damageButton().click(); });
        expect(last().label).toContain('Finalizzatore Preciso');
        expect(last().label).not.toContain('½');
    });

    // INVERTITO di proposito (regola unica di fine Colpo): il Danno critico e' un colpito, quindi SPENDE la spunta del fallimento (anche senza un attacco tirato
    // nell'app) tenendola fuori dalla formula; il Danno che segue e' quello pieno dell'arma, non piu' i dadi dimezzati.
    it('Danno critico non prende MAI il tick del fallimento: lo spende (fuori dalla formula); il Danno dopo e\' quello pieno', async () => {
        await mount('en');
        const t = tick({ halfOnMiss: true });
        await open(rapier([t]));
        await act(async () => { setArmedModifier(t, true); });
        await act(async () => { critButton().click(); });
        expect(last().formula).toBe('1d6+4'); // the weapon's own critical damage (1d6+4 rolled once, total doubled), none of the tick's dice
        expect(last().doubled).toBe(true);
        // un solo d6 sul tavolo, e il totale è esattamente (d6 + 4) × 2
        expect(last().rolls).toHaveLength(1);
        expect(last().rolls[0].results).toHaveLength(1);
        expect(last().total).toBe((last().rolls[0].results[0] + 4) * 2);
        expect(last().formula).not.toBe('5d6');
        expect(last().halved).toBeUndefined();
        expect(last().label).not.toContain('Confident Finisher');
        expect(getArmedModifiers().some(m => m.id === t.id)).toBe(false);
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+4');
        expect(last().halved).toBeUndefined();
    });

    it('l\'etichetta del Danno col tick dice che e\' solo il danno del fallimento (EN e IT), anche per Stratagemma Certo; le altre spunte di danno non entrano e restano armate', async () => {
        await mount('en');
        const other: OptionalRollModifier = { id: scopedModifierId('k', 'other'), name: 'Other', bonus: 3, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Other' };
        const certain = tick({ halfOnMiss: true, name: 'Certain Stratagem', source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo' });
        await open(rapier([certain, other]));
        await act(async () => { setArmedModifier(certain, true); setArmedModifier(other, true); });
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('5d6');
        expect(last().label).toContain('only the failure damage, no weapon damage');
        expect(last().label).toContain('½');
        expect(getArmedModifiers().some(m => m.id === other.id)).toBe(true);
    });

    it('in italiano l\'etichetta dice «solo il danno del fallimento, senza il danno dell\'arma»', async () => {
        await mount('it');
        const t = tick({ halfOnMiss: true });
        await open(rapier([t]));
        await act(async () => { setArmedModifier(t, true); });
        await act(async () => { damageButton().click(); });
        expect(last().label).toContain('solo il danno del fallimento, senza il danno dell\'arma');
    });

    // Finisher (Player Core 2): «Effects added on a failure don't apply on a critical failure». Stratagemma Certo dice «miss», che comprende il critico
    describe('fallimento critico noto (CA scritta: 10 o più sopra il totale)', () => {
        const typeAc = async (value: string) => {
            const input = container.querySelector('.save-outcome input') as HTMLInputElement;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        };
        const missedBy = async (t: OptionalRollModifier, ac: string) => {
            vi.mocked(Math.random).mockReturnValue(0.45); // d20 = 10 (un 1 naturale abbasserebbe il grado), totale 20
            await mount('en');
            await open(rapier([t]));
            await act(async () => { await new Promise(r => setTimeout(r, 500)); }); // i dadi 3D falliti: l'esito compare
            await act(async () => { attackButton().click(); });
            await typeAc(ac);
            await act(async () => { setArmedModifier(t, true); });
            await act(async () => { damageButton().click(); });
        };

        it.each([
            ['Finalizzatore Sicuro', { halfOnMiss: true }],
            ['Finalizzatore Preciso', { fullOnMiss: true }],
        ])('%s: nessun danno da fallimento, il Danno è quello dell\'arma e la spunta è spesa', async (_name, over) => {
            const t = tick({ ...over, onFailureOnly: true });
            await missedBy(t, '30'); // 20 contro 30: fallimento critico
            expect(last().formula).toBe('1d6+4');
            expect(last().halved).toBeUndefined();
            expect(getArmedModifiers().some(m => m.id === t.id)).toBe(false);
        });

        it('su un fallimento semplice il Finalizzatore tira ancora i suoi dadi', async () => {
            await missedBy(tick({ halfOnMiss: true, onFailureOnly: true }), '25');
            expect(last().formula).toBe('5d6');
        });

        it('Stratagemma Certo («miss») tira ancora la metà dei suoi dadi', async () => {
            await missedBy(tick({ halfOnMiss: true, name: 'Certain Stratagem', source: 'Certain Stratagem' }), '30');
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
        });
    });

    describe('Stratagemma Certo: Escogita attiva -> tiro -> manco -> nota visibile', () => {
        const devise: OptionalRollModifier = {
            id: scopedModifierId('k', 'devise'), name: 'Devise a Stratagem', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: ['devise-a-stratagem'], source: 'Devise a Stratagem',
            outcomeNotes: [{ outcomes: ['failure', 'criticalFailure'], source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo', text: 'You deal half your Strategic Strike damage (5d6 halved)', textIt: 'Infliggi metà del danno del Colpo Strategico (5d6 dimezzati)' }],
        };
        const certain = (): OptionalRollModifier => tick({ id: scopedModifierId('k', 'certain'), halfOnMiss: true, name: 'Certain Stratagem', source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo' });
        const typeAc = async (value: string) => {
            const input = container.querySelector('.save-outcome input') as HTMLInputElement;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        };
        it('lo stocco senza Int non riceve metà danno, anche con la spunta armata dopo il tiro', async () => {
            await mount('en');
            const c = { ...certain(), requiresAttackNote: true };
            await open(rapier([devise, c]));
            await act(async () => { await new Promise(r => setTimeout(r, 500)); });
            await act(async () => { attackButton().click(); });
            await typeAc('40');
            await act(async () => { setArmedModifier(c, true); });
            expect(damageButton().title).not.toContain('½');
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(getArmedModifiers().some(m => m.id === c.id)).toBe(false);
        });

        const start = async (armCertainFirst: boolean) => {
            await mount('en');
            vi.spyOn(Math, 'random').mockReturnValue(0.45); // d20 = 10, total 20
            const c = certain();
            await open(rapier([devise, c]));
            await act(async () => { await new Promise(r => setTimeout(r, 500)); });
            await act(async () => { setArmedModifier(devise, true); if (armCertainFirst) setArmedModifier(c, true); });
            await act(async () => { attackButton().click(); });
            return c;
        };

        it('Escogita armata (flusso naturale), tiro, manco: la nota compare; poi si arma la spunta del danno e il Danno tira la meta\' dei dadi', async () => {
            const c = await start(false);
            await typeAc('25'); // 20 against 25: a miss
            const list = container.querySelector('.save-outcome-notes')?.textContent ?? '';
            expect(list).toContain('half your Strategic Strike damage');
            expect(list).toContain('Certain Stratagem');
            await act(async () => { setArmedModifier(c, true); });
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
        });

        it('sul colpito (20 contro CA 15) non c\'e\' la nota; e la spunta del danno armata PRIMA del tiro non dimezza il Danno: danno pieno dell\'arma', async () => {
            const c = await start(true);
            await typeAc('15'); // a hit
            expect(container.querySelector('.save-outcome-notes')?.textContent ?? '').toBe('');
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(last().halved).toBeUndefined();
            expect(getArmedModifiers().some(m => m.id === c.id)).toBe(false); // the Strike is resolved: the tick is spent
        });

        it('due turni: turno 1 colpito (tick armato prima) -> danno pieno; turno 2 colpito senza CA digitata -> danno pieno, il tick non resta armato a falsare il Colpo dopo', async () => {
            const c = await start(true);
            await typeAc('15'); // turn 1: a hit
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            // turn 2: a new attack roll, no AC typed (the player just hits): the Damage is the whole weapon damage, not the halved dice of a stale tick
            await act(async () => { attackButton().click(); });
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(last().halved).toBeUndefined();
            expect(getArmedModifiers().some(m => m.id === c.id)).toBe(false);
        });

        it('colpito noto e Danno critico: anche li\' il Colpo e\' risolto, il tick del fallimento si spende e non entra nel danno critico', async () => {
            const c = await start(true);
            await typeAc('15'); // a hit
            await act(async () => { critButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(getArmedModifiers().some(m => m.id === c.id)).toBe(false);
        });

        it('due spunte «metà danno se manchi» armate sulla stessa arma (Stratagemma Certo + Finalizzatore Sicuro): sul colpito noto si spendono TUTTE', async () => {
            const c = await start(true);
            const second = tick({ id: scopedModifierId('k', 'confident'), halfOnMiss: true, name: 'Confident Finisher', sourceIt: 'Finalizzatore Sicuro' });
            await act(async () => { setArmedModifier(second, true); });
            expect(getArmedModifiers().filter(m => m.id === c.id || m.id === second.id)).toHaveLength(2);
            await typeAc('15'); // a hit
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4'); // the whole weapon damage, none of the on-miss dice
            expect(last().halved).toBeUndefined();
            expect(getArmedModifiers().some(m => m.id === c.id || m.id === second.id)).toBe(false); // neither stays armed to halve the next Strike
            // the next Strike without a known outcome: no stale tick
            await act(async () => { attackButton().click(); });
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
        });

        it('il colpito di un altro tiro contro la CA (un attacco d\'impulso senza arma) non vale per l\'arma A: il filtro sullo scopeKey (senza, il Danno di A sarebbe pieno)', async () => {
            const c = await start(true);
            // an attack roll against the AC with no weapon in it: the last roll against an AC, but not of A's scope
            await act(async () => { api.rollDice('1d20+9', 'Impulse Attack: Elemental Blast', { degreeRoll: { rules: [], dcLabel: 'ac' } }); });
            await typeAc('15'); // the IMPULSE hits: not A's outcome
            const dmg = damageButton();
            expect(dmg).toBeDefined(); // the weapon's buttons are still in the window
            await act(async () => { dmg.click(); });
            // A's attack is not known to have hit: its armed «if you miss» tick counts as a miss. Without the filter the impulse's hit would be taken for A's: full damage
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
            expect(getArmedModifiers().some(m => m.id === c.id)).toBe(false);
        });

        // REGOLA UNICA: un Colpo finisce col Danno (uno dei due pulsanti), con un nuovo Attacco della stessa arma o quando i tiri della finestra si svuotano
        // (chiusura, un'altra riga); allora si spendono TUTTE le spunte «se manchi» dell'arma, ma solo se l'attacco di quel Colpo e' stato tirato nell'app.
        const closeWindow = async () => { await act(async () => { container.querySelector<HTMLElement>('.dice-box-close')!.click(); }); };
        const armed = (c: OptionalRollModifier) => getArmedModifiers().some(m => m.id === c.id);

        it('regola unica 1: armo, Attacco (senza CA), Danno -> dadi dimezzati, spunta spesa (la spunta armata prima dell\'attacco sopravvive all\'attacco)', async () => {
            const c = await start(true);
            expect(armed(c)).toBe(true); // armed before the attack and still there after it
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
            expect(armed(c)).toBe(false);
        });

        it('regola unica 2: armo, Attacco (mancato con CA), Danno -> dimezzato, spesa (il colpito con CA e\' nel test «sul colpito» sopra)', async () => {
            const c = await start(true);
            await typeAc('25'); // a miss
            await act(async () => { damageButton().click(); });
            expect(last().halved).toBe(true);
            expect(armed(c)).toBe(false);
        });

        it('regola unica 3: armo, Attacco, Danno Critico (con o senza CA): la spunta resta fuori dalla formula ed e\' spesa', async () => {
            const c = await start(true);
            await act(async () => { critButton().click(); }); // no AC typed
            expect(last().formula).toBe('1d6+4');
            expect(armed(c)).toBe(false);
            await act(async () => { api.clearRolls(); }); // a new window of the same weapon
            await open(rapier([c]));
            await act(async () => { setArmedModifier(c, true); });
            await act(async () => { attackButton().click(); });
            await typeAc('25'); // a miss
            await act(async () => { critButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(armed(c)).toBe(false);
        });

        it('regola unica 4: armo, Attacco, Attacco 2, Danno -> danno pieno (il secondo Attacco chiude il primo Colpo e ne spende la spunta)', async () => {
            const c = await start(true);
            await act(async () => { container.querySelectorAll<HTMLButtonElement>('button.attack-btn')[1].click(); });
            expect(armed(c)).toBe(false);
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(last().halved).toBeUndefined();
        });

        it('regola unica 4b: Attacco 1 mancato senza Danno, armo DOPO (per il Colpo 2), Attacco 2 (senza CA), Danno -> dadi dimezzati, poi spunta spesa (una spunta armata dopo l\'attacco sopravvive al Colpo)', async () => {
            const c = await start(false);
            await typeAc('25'); // a miss, no damage rolled
            await act(async () => { setArmedModifier(c, true); }); // armed after the attack 1: it belongs to the next Strike
            await act(async () => { container.querySelectorAll<HTMLButtonElement>('button.attack-btn')[1].click(); });
            expect(armed(c)).toBe(true); // Attack 2 does not spend it
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
            expect(armed(c)).toBe(false);
        });

        it('regola unica 10: armo, Attacco, «Svuota» (clearRolls) -> la spunta non e\' piu\' armata', async () => {
            const c = await start(true);
            expect(armed(c)).toBe(true);
            await act(async () => { container.querySelector<HTMLElement>('.clear-all-btn')!.click(); });
            expect(armed(c)).toBe(false);
        });

        it('regola unica 9b: armo, Attacco, apro un incantesimo o un\'ALTRA arma a pannello aperto -> la spunta non e\' piu\' armata', async () => {
            const c = await start(true);
            await act(async () => { api.openDiceBoxWithWeapon({ ...rapier([]), scopeKey: 'other', weaponId: 'dagger', weaponName: 'Dagger' }); });
            expect(armed(c)).toBe(false);
            await act(async () => { api.clearRolls(); });
            const c2 = tick({ id: scopedModifierId('k', 'certain2'), halfOnMiss: true });
            await act(async () => { api.openDiceBoxWithWeapon(rapier([c2])); });
            await act(async () => { setArmedModifier(c2, true); });
            await act(async () => { attackButton().click(); });
            expect(armed(c2)).toBe(true);
            await act(async () => { api.openDiceBoxWithSpell({ spellId: 's1', spellName: 'Ray of Frost', rank: 1, damage: '2d6 cold', spellAttack: 7, spellDC: 17, castTime: '2', requiresAttackRoll: true, scopeKey: 'spell:x' }); });
            expect(armed(c2)).toBe(false);
        });

        it('regola unica 11: Potenza Stregonesca e una spunta d\'impulso armate, un listener dei consumi registrato: Attacco dell\'arma e chiusura della finestra le lasciano armate e non chiamano il listener', async () => {
            const potency: OptionalRollModifier = { id: 'class:sorcerous-potency', name: 'Sorcerous Potency', bonus: 2, bonusType: 'status', selectors: ['spell-damage', 'spell-healing'], sharedAcross: ['spell-damage', 'spell-healing'], conditions: [], source: 'Sorcerous Potency' };
            const impulseTick: OptionalRollModifier = { id: 'impulse:tick', name: 'Impulse tick', bonus: 1, bonusType: 'circumstance', selectors: ['impulse-attack'], conditions: [], source: 'Impulse tick' };
            const listener = vi.fn();
            const off = subscribeConsumedModifiers(listener);
            try {
                const c = await start(true);
                await act(async () => { setArmedModifier(potency, true); setArmedModifier(impulseTick, true); });
                listener.mockClear();
                await closeWindow();
                expect(armed(c)).toBe(false); // the Strike ended: its own tick is spent, silently
                expect(armed(potency)).toBe(true);
                expect(armed(impulseTick)).toBe(true);
                expect(listener).not.toHaveBeenCalled();
            } finally { off(); }
        });

        it('regola unica 9: armo, Attacco, apro un\'altra riga (impulso) a pannello aperto, senza chiudere -> la spunta non e\' piu\' armata', async () => {
            const c = await start(true);
            expect(armed(c)).toBe(true);
            await act(async () => { api.openDiceBoxWithImpulse({ impulseType: 'attack', impulseName: 'Elemental Blast', element: 'fire', attackBonus: 9, damage: '2d6', isAgile: false, isMelee: false, isTwoActions: false, scopeKey: 'impulse:x' }); });
            expect(armed(c)).toBe(false);
        });

        it('regola unica 5: armo, Attacco, chiudo, riapro, Danno -> danno pieno, casella spenta (la CA si perde: serve rimettere la spunta per il danno del mancato)', async () => {
            const c = await start(true);
            await typeAc('25'); // a known miss
            await closeWindow();
            expect(armed(c)).toBe(false);
            await open(rapier([c]));
            expect((container.querySelector('.optional-tick input[type="checkbox"]') as HTMLInputElement).checked).toBe(false);
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('1d6+4');
            expect(last().halved).toBeUndefined();
        });

        it('regola unica 6: armo, nessun Attacco nell\'app, Danno -> dadi dimezzati (la spunta e\' la sua, vale come mancato)', async () => {
            await mount('en');
            const c = certain();
            await open(rapier([c]));
            await act(async () => { setArmedModifier(c, true); });
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
            expect(armed(c)).toBe(false);
        });

        it('regola unica 7: armo, chiudo senza tiri -> la spunta resta armata (nessun attacco da chiudere)', async () => {
            await mount('en');
            const c = certain();
            await open(rapier([c]));
            await act(async () => { setArmedModifier(c, true); });
            await closeWindow();
            expect(armed(c)).toBe(true);
        });

        it('regola unica 8: un\'altra arma non e\' toccata (la spunta di un\'altra arma resta armata dopo Attacco e Danno)', async () => {
            await mount('en');
            const mine = certain();
            const theirs = tick({ id: scopedModifierId('other', 'certain'), halfOnMiss: true });
            await open(rapier([mine]));
            await act(async () => { setArmedModifier(mine, true); setArmedModifier(theirs, true); });
            await act(async () => { attackButton().click(); });
            await act(async () => { damageButton().click(); });
            expect(armed(mine)).toBe(false);
            expect(armed(theirs)).toBe(true);
        });

        it('senza la CA digitata (esito sconosciuto) la spunta armata vale come "ho mancato": il Danno tira la meta\' dei dadi', async () => {
            await start(true);
            await act(async () => { damageButton().click(); });
            expect(last().formula).toBe('5d6');
            expect(last().halved).toBe(true);
        });
    });

    it('senza il tick armato il danno e\' quello normale dell\'arma', async () => {
        await mount('en');
        await open(rapier([tick({ halfOnMiss: true })]));
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+4');
        expect(last().halved).toBeUndefined();
    });
});

describe('tick di Finalizzatore in Ritirata sul tiro d\'attacco: la nota arriva sotto l\'esito', () => {
    it('tira l\'attacco con il tick armato: il tiro porta la nota e l\'esito (CA digitata) la mostra solo sul fallimento', async () => {
        await mount('en');
        vi.spyOn(Math, 'random').mockReturnValue(0.45); // d20 = 10 (+10 = 20): ne' 1 ne' 20 naturale, il grado dipende solo dalla CA
        const t = retreatingTick();
        await open(rapier([t]));
        // The 3D library never loads here: once its init has failed the roll shows its value at once (`diceFailedRef`), and the outcome with it
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await act(async () => { setArmedModifier(t, true); });
        await act(async () => { attackButton().click(); });
        expect(last().degreeRoll?.notes).toEqual([expect.objectContaining({ outcomes: ['failure'], text: 'You Step as a free action', source: 'Retreating Finisher' })]);
        expect(last().label).toContain('Retreating Finisher');
        expect(last().label).not.toContain('+0');
        const list = () => container.querySelector('.save-outcome-notes')?.textContent ?? '';
        expect(list()).toContain('On a failure');
        expect(list()).toContain('You Step as a free action');
        const input = container.querySelector('.save-outcome input') as HTMLInputElement;
        const type = async (v: string) => act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await type('30'); // totale 20 contro CA 30: fallimento critico (-10)
        expect(list()).toBe('');
        await type('25'); // 20 contro 25: fallimento (-5)
        expect(list()).toContain('You Step as a free action');
        expect(list()).not.toContain('On a failure');
        await type('20'); // 20 contro 20: successo
        expect(list()).toBe('');
    });

    it('fase 2: la nota di una spunta di DANNO armata (Assalto Brutale) e le note sempre accese del Colpo (Colpo Disperato) arrivano sotto l\'esito del tiro per colpire', async () => {
        await mount('en');
        const brutal: OptionalRollModifier = {
            id: scopedModifierId('k', 'brutal'), name: 'Brutal Finish', bonus: 0, dice: '1d8', bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Brutal Finish',
            outcomeNotes: [{ outcomes: ['failure'], text: 'You deal 1d8 damage; your turn then ends', textIt: 'Infliggi 1d8 danni; poi il tuo turno termina' }],
        };
        const data = { ...rapier([brutal]), outcomeNotes: [{ outcomes: ['failure' as const, 'criticalFailure' as const], text: 'You release your weapon', textIt: 'Lasci cadere l\'arma', source: 'Desperate Swing', sourceIt: 'Colpo Disperato' }] };
        await open(data);
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await act(async () => { setArmedModifier(brutal, true); });
        await act(async () => { attackButton().click(); });
        expect(last().degreeRoll?.notes?.map(n => n.source)).toEqual(['Brutal Finish', 'Desperate Swing']);
        const list = container.querySelector('.save-outcome-notes')?.textContent ?? '';
        expect(list).toContain('You deal 1d8 damage');
        expect(list).toContain('You release your weapon');
        expect(list).toContain('Desperate Swing');
        // the damage tick did not go into the attack roll: no dice in its formula
        expect(last().formula).toBe('1d20+10');
    });

    it('fase 2: in italiano la fonte senza nome italiano esplicito si traduce (Assalto Brutale), con quello esplicito si usa', async () => {
        await mount('it');
        const brutal: OptionalRollModifier = {
            id: scopedModifierId('k', 'brutal'), name: 'Brutal Finish', bonus: 0, dice: '1d8', bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Brutal Finish',
            outcomeNotes: [{ outcomes: ['failure'], text: 'x', textIt: 'Infliggi 1d8 danni' }],
        };
        const data = { ...rapier([brutal]), outcomeNotes: [{ outcomes: ['failure' as const], text: 'y', textIt: 'Lasci cadere l\'arma', source: 'Desperate Swing', sourceIt: 'Colpo Disperato' }] };
        await open(data);
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await act(async () => { setArmedModifier(brutal, true); });
        await act(async () => { attackButton().click(); });
        const list = container.querySelector('.save-outcome-notes')?.textContent ?? '';
        expect(list).toContain('Infliggi 1d8 danni (Assalto Brutale)');
        expect(list).toContain('Lasci cadere l\'arma (Colpo Disperato)');
    });

    it('fase 2: una spunta rimasta armata per un altro Colpo della stessa finestra (non nell\'elenco del Colpo in uso) non porta la sua nota', async () => {
        await mount('en');
        // a damage tick (the attack roll does not consume it), armed for this scope but not in the list of the Strike in use
        const foreign: OptionalRollModifier = { ...retreatingTick(), id: scopedModifierId('k', 'foreign-thrown-tick'), name: 'Twirling Throw', source: 'Twirling Throw', selectors: ['damage'] };
        await open(rapier([]));
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await act(async () => { setArmedModifier(foreign, true); });
        await act(async () => { attackButton().click(); });
        expect(last().degreeRoll?.notes?.some(n => n.source === 'Twirling Throw') ?? false).toBe(false);
    });

    // D15 (QA giro 2): Assalto Brutale del Guerriero (Q01, spada bastarda a due mani) con la CA digitata
    describe('Assalto Brutale: esito noto sul Danno', () => {
        const brutal = (): OptionalRollModifier => {
            const sword = { damage: '1d12', traits: ['two-hand-d12'], range: null };
            const tickOf = getFighterStrikeModifiers(buildQaFixture(QA_SPECS.find(s => s.no === 1)!), sword as never).find(m => m.id === 'fighter:brutal-finish')!;
            return { ...tickOf, id: scopedModifierId('k', 'brutal-finish') };
        };
        const bastard = (optionalModifiers: OptionalRollModifier[]): WeaponRollData => ({
            weaponId: 'bastard-sword', scopeKey: 'k', weaponName: 'Bastard Sword', damage: '1d12+7', damageType: 'slashing', attackBonus: 10, isTwoHanded: true, isAgile: false, isRanged: false, optionalModifiers,
        });
        const typeAc = async (value: string) => {
            const input = container.querySelector('.save-outcome input') as HTMLInputElement;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        };
        const run = async (ac: string, language: 'en' | 'it' = 'en') => {
            await mount(language);
            vi.spyOn(Math, 'random').mockReturnValue(0.45); // d20 = 10, total 20
            const t = brutal();
            await open(bastard([t]));
            await act(async () => { await new Promise(r => setTimeout(r, 500)); });
            await act(async () => { setArmedModifier(t, true); });
            await act(async () => { attackButton().click(); });
            await typeAc(ac);
            await act(async () => { damageButton().click(); });
            return t;
        };

        it('fallimento (20 contro CA 25): solo il dado del fallimento, etichetta «Assalto Brutale» e «solo il danno del fallimento»', async () => {
            const t = await run('25', 'it');
            expect(last().formula).toBe('1d12');
            expect(last().label).toContain('Assalto Brutale');
            expect(last().label).toContain('solo il danno del fallimento, senza il danno dell\'arma');
            expect(getArmedModifiers().some(m => m.id === t.id)).toBe(false);
        });

        it('fallimento in inglese: etichetta con «only the failure damage»', async () => {
            await run('25', 'en');
            expect(last().formula).toBe('1d12');
            expect(last().label).toContain('only the failure damage, no weapon damage');
        });

        it('colpito (20 contro CA 15): danno pieno dell\'arma più il dado in più, nessun ramo del fallimento', async () => {
            await run('15');
            expect(last().formula).toBe('1d12+7+1d12');
            expect(last().label).not.toContain('only the failure damage');
        });

        it('fallimento critico (20 contro CA 31): nessun ramo D15 (non è il fallimento), la formula non è il solo dado', async () => {
            await run('31');
            expect(last().label).not.toContain('only the failure damage');
            expect(last().formula).toBe('1d12+7+1d12');
        });
    });

    it('senza il tick armato il tiro non ha note', async () => {
        await mount('en');
        await open(rapier([retreatingTick()]));
        await act(async () => { attackButton().click(); });
        expect(last().degreeRoll?.notes).toBeUndefined();
        expect(container.querySelector('.save-outcome-notes')?.children.length ?? 0).toBe(0);
    });
});
