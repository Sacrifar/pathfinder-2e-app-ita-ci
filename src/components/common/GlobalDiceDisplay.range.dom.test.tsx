// @vitest-environment happy-dom
/**
 * Incremento di gittata nella finestra dei dadi dell'arma (percorso reale: pannello, scelta, pulsanti d'attacco, hook): il giocatore dichiara l'incremento
 * 1-6 (Player Core, Range: -2 per incremento oltre il primo, oltre il sesto impossibile) e il tiro porta la penalita'; Triangulate armato dice
 * «nessuna penalita' al 2°, -3 al 3°»; una finestra senza dati di gittata (mischia) non ha la scelta.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { clearArmedModifiers, getArmedForScope, scopedModifierId, setArmedModifier } from '../../utils/optionalRollStore';
import { DEFAULT_RANGE_RULES } from '../../utils/weaponRange';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const triangulate: OptionalRollModifier = {
    id: 'k:range:triangulate', name: 'Triangulate', bonus: 0, bonusType: 'untyped', selectors: ['ranged-attack'], conditions: [], source: 'Triangulate',
    rangeRule: { ignoreUpTo: 2, plus: 1 },
};
const bow = (over: Partial<WeaponRollData> = {}): WeaponRollData => ({
    weaponId: 'bow', scopeKey: 'k', weaponName: 'Shortbow', damage: '1d6', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: true,
    range: { incrementFt: 60, rules: DEFAULT_RANGE_RULES }, optionalModifiers: [], ...over,
});
const select = () => container.querySelector('select') as HTMLSelectElement | null;
const attackButton = (n: 1 | 2 | 3) => Array.from(container.querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').startsWith(n === 1 ? 'Attack (1d20' : `Attack ${n} (MAP`))!;
const last = () => api.rolls[api.rolls.length - 1];
const open = async (w: WeaponRollData) => { await act(async () => { api.openDiceBoxWithWeapon(w); }); };
const attack = async (n: 1 | 2 | 3) => { await act(async () => { attackButton(n).click(); }); };
const choose = async (increment: number) => { await act(async () => { const s = select()!; s.value = String(increment); s.dispatchEvent(new Event('change', { bubbles: true })); }); };

beforeEach(async () => {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('scelta dell\'incremento di gittata nella finestra dell\'arma', () => {
    it('offre solo gli incrementi 1-6 (mai il 7°), con la penalita\' di ognuno, e dice dove il tiro diventa impossibile', async () => {
        await open(bow());
        const options = Array.from(select()!.options).map(o => o.textContent);
        expect(options).toHaveLength(6);
        expect(options[0]).toMatch(/^1 .*no penalty$/);
        expect(options.slice(1).map(o => o!.match(/·\s*(-\d+)$/)?.[1])).toEqual(['-2', '-4', '-6', '-8', '-10']);
        expect(container.textContent).toMatch(/Beyond 360 ft the attack is impossible/);
    });

    it('incremento 1 (di partenza): nessuna penalita\'; il 3°: -4 sul tiro d\'attacco, scritto nell\'etichetta', async () => {
        await open(bow());
        await attack(1);
        expect(last().formula).toBe('1d20+10');
        expect(last().label).not.toMatch(/Range increment/);
        await choose(3);
        await attack(1);
        expect(last().formula).toBe('1d20+6');
        expect(last().label).toMatch(/Range increment 3: -4/);
    });

    it('la scelta resta tra gli attacchi della finestra e si somma alla penalita\' di attacco multiplo (2° attacco, 2° incremento: 10 - 5 - 2)', async () => {
        await open(bow());
        await choose(2);
        await attack(2);
        expect(last().formula).toBe('1d20+3');
    });

    it('Triangulate armato: nessuna penalita\' al 2° incremento, -3 al 3° e -9 al 6°; disarmato la regola di base', async () => {
        await open(bow({ optionalModifiers: [triangulate] }));
        await choose(3);
        await attack(1);
        expect(last().formula).toBe('1d20+6'); // -4 senza la spunta
        await act(async () => { setArmedModifier(triangulate, true); });
        await attack(1);
        expect(last().formula).toBe('1d20+7'); // -3
        // una spunta vale per un solo tiro: si arma di nuovo per ogni attacco
        await choose(2);
        await act(async () => { setArmedModifier(triangulate, true); });
        await attack(1);
        expect(last().formula).toBe('1d20+10'); // nessuna penalita' al 2°
        await choose(6);
        await act(async () => { setArmedModifier(triangulate, true); });
        await attack(1);
        expect(last().formula).toBe('1d20+1'); // -9
    });

    it('B22: il titolo del pulsante «Attacco» segue le spunte armate e coincide con la formula tirata (senza spenderle)', async () => {
        const bless: OptionalRollModifier = { id: scopedModifierId('k', 'bless-t'), name: 'Spunta +2', bonus: 2, bonusType: 'status', selectors: ['ranged-attack'], conditions: [], source: 'Spunta +2' };
        const curse: OptionalRollModifier = { id: scopedModifierId('k', 'curse-t'), name: 'Spunta -12', bonus: -12, bonusType: 'circumstance', selectors: ['ranged-attack'], conditions: [], source: 'Spunta -12' };
        await open(bow({ optionalModifiers: [bless, curse] }));
        expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+10\)/);
        await act(async () => { setArmedModifier(bless, true); });
        expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+12\)/);
        // il titolo non spende la spunta: resta armata finché non si tira
        expect(getArmedForScope('k')).toHaveLength(1);
        await attack(1);
        expect(last().formula).toBe('1d20+12');
        // la spunta è stata spesa: il titolo torna a 10; una penalità grande porta il segno meno
        expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+10\)/);
        await act(async () => { setArmedModifier(curse, true); });
        expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20-2\)/);
        await attack(1);
        expect(last().formula).toBe('1d20-2');
    });

    it('B22: il titolo conta anche la spunta che il tiro arma da solo (armOnAttack), senza armarla', async () => {
        const auto: OptionalRollModifier = { id: scopedModifierId('k', 'auto-t'), name: 'Auto +1', bonus: 1, bonusType: 'circumstance', selectors: ['ranged-attack'], conditions: [], source: 'Auto +1', armOnAttack: true };
        await open(bow({ optionalModifiers: [auto] }));
        expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+11\)/);
        expect(getArmedForScope('k')).toHaveLength(0);
        await attack(1);
        expect(last().formula).toBe('1d20+11');
    });

    it('l\'incremento scelto torna a 1 alla chiusura, a una nuova apertura e al cambio d\'arma', async () => {
        await open(bow());
        await choose(3);
        expect(select()!.value).toBe('3');
        await act(async () => { (container.querySelector('.dice-box-close') as HTMLButtonElement).click(); });
        await open(bow());
        expect(select()!.value).toBe('1');
        // una nuova apertura senza chiudere (stessa arma) e un'altra arma ripartono da 1
        await choose(4);
        await open(bow());
        expect(select()!.value).toBe('1');
        await choose(5);
        await open(bow({ weaponId: 'bow2', scopeKey: 'k2', weaponName: 'Longbow' }));
        expect(select()!.value).toBe('1');
        await attack(1);
        expect(last().formula).toBe('1d20+10');
    });

    it('i titoli dei pulsanti d\'attacco portano la penalita\' di gittata scelta (e nessuna al 1°)', async () => {
        await open(bow());
        expect(attackButton(1).getAttribute('title')).not.toMatch(/Range increment/);
        await choose(3);
        for (const n of [1, 2, 3] as const) expect(attackButton(n).getAttribute('title')).toMatch(/Range increment 3: -4$/);
    });

    it('un\'arma da lancio usabile anche in mischia (pugnale): parte in mischia, senza penalita\'; solo «lanciato» applica l\'incremento', async () => {
        const dagger = (): WeaponRollData => bow({ weaponId: 'dagger', weaponName: 'Dagger', isRanged: false, range: { incrementFt: 10, rules: DEFAULT_RANGE_RULES, canMelee: true } });
        await open(dagger());
        expect(select()!.value).toBe('0');
        expect(select()!.options[0].textContent).toBe('Melee (not thrown)');
        expect(container.textContent).not.toMatch(/the attack is impossible/); // in mischia nessun massimo
        await choose(1);
        expect(container.textContent).toMatch(/the attack is impossible/);
        await choose(0);
        expect(select()!.options).toHaveLength(7);
        await attack(1);
        expect(last().formula).toBe('1d20+10');
        expect(last().label).not.toMatch(/Range increment/);
        await attack(2);
        expect(last().formula).toBe('1d20+5'); // solo il MAP
        expect(attackButton(1).getAttribute('title')).not.toMatch(/Range increment/);
        await choose(3);
        await attack(1);
        expect(last().formula).toBe('1d20+6');
        expect(last().label).toMatch(/Range increment 3: -4/);
        await choose(0);
        await attack(1);
        expect(last().formula).toBe('1d20+10');
    });

    describe('una mischia lanciata e\' un Colpo a distanza (due Colpi nella stessa finestra: mischia e lanciato)', () => {
        const tick = (id: string, name: string, bonus: number, selectors: string[]): OptionalRollModifier => ({ id: scopedModifierId('k', id), name, bonus, bonusType: 'circumstance', selectors: selectors as OptionalRollModifier['selectors'], conditions: [], source: name });
        const meleeAtk = tick('melee-atk', 'Solo mischia att', 1, ['attack']);
        const meleeDmg = tick('melee-dmg', 'Solo mischia dan', 1, ['melee-damage']);
        const rangedAtk = tick('ranged-atk', 'Solo distanza att', 2, ['ranged-attack']);
        const rangedDmg = tick('ranged-dmg', 'Solo distanza dan', 3, ['ranged-damage']);
        // Spunte generiche (selettori damage / attack, che ogni modo accetta) presenti in UN solo elenco: se restano armate nell'altro modo si applicherebbero non viste
        const meleeGen = tick('melee-gen', 'Generica mischia', 1, ['damage']);
        const thrownGen = tick('thrown-gen', 'Generica lanciato', 2, ['attack']);
        // Forza alta (9), Destrezza bassa (5); danno 1d6+4 in mischia, 1d8+4 e un dado critico +1d10 lanciato (formule diverse: si vede quale Colpo e' stato tirato)
        const hammer = (): WeaponRollData => bow({
            weaponId: 'light-hammer', weaponName: 'Light Hammer', isRanged: false, attackBonus: 9, damage: '1d6+4', optionalModifiers: [meleeAtk, meleeDmg, meleeGen],
            range: { incrementFt: 20, rules: DEFAULT_RANGE_RULES, canMelee: true },
            thrown: { attackBonus: 5, damage: '1d8+4', criticalDice: '+1d10', isRanged: true, optionalModifiers: [rangedAtk, rangedDmg, thrownGen], existingBonuses: { attack: [], damage: [] }, degreeStatics: [] },
        });
        const crit = async () => { await act(async () => { (container.querySelector('button.crit-btn') as HTMLButtonElement).click(); }); };
        const damage = async () => { await act(async () => { (container.querySelector('button.damage-btn:not(.crit-btn)') as HTMLButtonElement).click(); }); };
        const arm = async (m: OptionalRollModifier) => { await act(async () => { setArmedModifier(m, true); }); };
        const tickNames = () => ['Solo mischia att', 'Solo mischia dan', 'Solo distanza att', 'Solo distanza dan'].filter(n => container.textContent?.includes(n));

        it('il bonus d\'attacco: mischia 9, lanciato 5 (Destrezza); il titolo del pulsante lo dice', async () => {
            await open(hammer());
            expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+9\)/);
            await attack(1);
            expect(last().formula).toBe('1d20+9');
            await choose(1);
            expect(attackButton(1).getAttribute('title')).toMatch(/^Attack \(1d20\+5\)/);
            await attack(1);
            expect(last().formula).toBe('1d20+5');
            await choose(3);
            await attack(2);
            expect(last().formula).toBe('1d20-4'); // 5 - MAP 5 - gittata 4
        });

        it('le spunte mostrate sono quelle del Colpo scelto: in mischia le sue, lanciato quelle a distanza', async () => {
            await open(hammer());
            expect(tickNames()).toEqual(['Solo mischia att', 'Solo mischia dan']);
            await choose(2);
            expect(tickNames()).toEqual(['Solo distanza att', 'Solo distanza dan']);
            await choose(0);
            expect(tickNames()).toEqual(['Solo mischia att', 'Solo mischia dan']);
        });

        it('l\'attacco prende solo le spunte del Colpo scelto; una spunta dell\'altro elenco si disarma al cambio (non vale non vista)', async () => {
            await open(hammer());
            await arm(meleeAtk);
            await attack(1);
            expect(last().formula).toBe('1d20+10'); // 9 + 1 della spunta di mischia
            await arm(meleeAtk);
            await choose(1); // si passa al lanciato: la spunta di mischia armata si disarma
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await attack(1);
            expect(last().formula).toBe('1d20+5');
            await arm(rangedAtk);
            await attack(1);
            expect(last().formula).toBe('1d20+7'); // 5 + 2 della spunta a distanza
        });

        it('il danno lanciato usa i selettori a distanza (ranged-damage), non quelli di mischia; tornando in mischia riprende i suoi', async () => {
            await open(hammer());
            await arm(meleeDmg);
            await damage();
            expect(last().formula).toBe('1d6+4+1'); // mischia: +1 della spunta melee-damage
            await choose(1);
            await arm(rangedDmg);
            await damage();
            expect(last().formula).toBe('1d8+4+3'); // lanciato: la sua formula (1d8) e +3 della spunta ranged-damage, non l'altra
            await choose(0); // dopo un tiro lanciato (il tiro conserva i due Colpi) si torna in mischia
            await arm(meleeDmg);
            await damage();
            expect(last().formula).toBe('1d6+4+1');
        });

        it('il danno critico lanciato ha il suo dado critico (+1d10) e la sua formula; quello di mischia no', async () => {
            await open(hammer());
            await crit();
            expect(last().formula).not.toMatch(/1d10/);
            expect(last().formula).toMatch(/1d6/); // dadi normali, tirati una volta
            expect(last().formula).not.toMatch(/2d6/);
            expect(last()).toMatchObject({ doubled: true });
            await choose(2);
            await crit();
            expect(last().formula).toMatch(/1d8/);
            expect(last().formula).not.toMatch(/2d8/);
            expect(last().formula).toMatch(/1d10/); // il dado critico sta in coda, fuori dalla moltiplicazione
            expect(last()).toMatchObject({ doubled: true, undoubledDice: 1, undoubledText: expect.stringContaining('1d10') });
            await choose(0);
            await crit();
            expect(last().formula).not.toMatch(/1d10/); // tornato in mischia: i dati di mischia, anche dopo un tiro lanciato
            expect(last().formula).toMatch(/1d6/);
            expect(last().undoubledDice).toBeUndefined();
        });

        it('una spunta generica armata in mischia non entra nel danno lanciato (si disarma al cambio), e viceversa', async () => {
            await open(hammer());
            await arm(meleeGen);
            await choose(1);
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await damage();
            expect(last().formula).toBe('1d8+4'); // senza il +1 della spunta generica di mischia
            await arm(thrownGen);
            await choose(0);
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await attack(1);
            expect(last().formula).toBe('1d20+9'); // senza il +2 della spunta generica del lanciato
        });

        it('riapertura: una spunta armata nel lanciato (selettore generico) non resta armata, invisibile, quando la finestra riparte in mischia', async () => {
            await open(hammer());
            await choose(1);
            await arm(thrownGen);
            expect(getArmedForScope('k').map(m => m.id)).toEqual([thrownGen.id]);
            // chiusa senza tirare e riaperta: parte in mischia, l'elenco del lanciato non e' mostrato
            await act(async () => { (container.querySelector('.dice-box-close') as HTMLButtonElement).click(); });
            await open(hammer());
            expect(select()!.value).toBe('0');
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await attack(1);
            expect(last().formula).toBe('1d20+9');
            // riaperta senza chiudere: lo stesso
            await choose(1);
            await arm(thrownGen);
            await open(hammer());
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await attack(1);
            expect(last().formula).toBe('1d20+9');
        });
    });

    describe('le spunte «solo entro il primo incremento» (Flying Blade, Final Shot, Point Blank Stance) leggono l\'incremento scelto', () => {
        const first: OptionalRollModifier = { id: scopedModifierId('k', 'first'), name: 'Primo incremento', bonus: 2, bonusType: 'circumstance', selectors: ['ranged-damage'], conditions: ['target:range-increment:1'], source: 'Primo incremento' };
        const always: OptionalRollModifier = { id: scopedModifierId('k', 'always'), name: 'Sempre', bonus: 1, bonusType: 'status', selectors: ['ranged-damage'], conditions: [], source: 'Sempre' };
        const archer = () => bow({ damage: '1d8+3', optionalModifiers: [first, always] });
        const shown = () => ['Primo incremento', 'Sempre'].filter(n => container.textContent?.includes(n));
        const dmg = async () => { await act(async () => { (container.querySelector('button.damage-btn:not(.crit-btn)') as HTMLButtonElement).click(); }); };

        it('al 1° incremento la spunta c\'e\'; dal 2° al 6° no; tornando al 1° ricompare (anche dopo un tiro, che conserva i dati risolti)', async () => {
            await open(archer());
            expect(shown()).toEqual(['Primo incremento', 'Sempre']);
            await choose(3);
            expect(shown()).toEqual(['Sempre']);
            await dmg();
            await choose(1);
            expect(shown()).toEqual(['Primo incremento', 'Sempre']);
            await choose(6);
            expect(shown()).toEqual(['Sempre']);
        });

        // arms (or disarms) a tick the way the player does: the click on its checkbox in the window
        const clickTick = async (name: string) => {
            const label = Array.from(container.querySelectorAll('label.optional-tick')).find(l => l.textContent?.includes(name));
            expect(label, `tick ${name} shown`).toBeDefined();
            await act(async () => { (label!.querySelector('input[type="checkbox"]') as HTMLInputElement).click(); });
        };

        it('una spunta armata (con il clic) al 1° incremento si disarma passando al 3° e non entra nel danno; al 1° armata di nuovo vale', async () => {
            await open(archer());
            await clickTick('Primo incremento');
            expect(getArmedForScope('k').map(m => m.id)).toEqual([first.id]);
            await dmg();
            expect(last().formula).toBe('1d8+3+2');
            await clickTick('Primo incremento');
            expect(getArmedForScope('k').map(m => m.id)).toEqual([first.id]);
            await choose(3);
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]);
            await dmg();
            expect(last().formula).toBe('1d8+3');
            await choose(1);
            expect(getArmedForScope('k').map(m => m.id)).toEqual([]); // tornata al 1°, la spunta c'e' ma non si arma da sola
            await clickTick('Primo incremento');
            await dmg();
            expect(last().formula).toBe('1d8+3+2');
        });

        it('chiusa al 3° dopo aver armato la spunta al 1°, la riapertura riparte dal 1° con la spunta mostrata e NON armata', async () => {
            await open(archer());
            await clickTick('Primo incremento');
            await choose(3);
            expect(select()!.value).toBe('3');
            await act(async () => { (container.querySelector('.dice-box-close') as HTMLButtonElement).click(); });
            await open(archer());
            expect(select()!.value).toBe('1');
            expect(shown()).toEqual(['Primo incremento', 'Sempre']);
            expect(getArmedForScope('k')).toEqual([]);
        });
    });

    it('un\'arma senza dati di gittata (mischia): nessuna scelta e nessuna penalita\'', async () => {
        await open(bow({ range: undefined, isRanged: false }));
        expect(select()).toBeNull();
        await attack(1);
        expect(last().formula).toBe('1d20+10');
    });
});
