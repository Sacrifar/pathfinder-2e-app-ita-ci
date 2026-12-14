// @vitest-environment happy-dom
/**
 * Mazzo dei critici nella finestra dei dadi (regola opzionale `variantRules.criticalDeck`): la scheda registra l'host del mazzo, la finestra
 * offre la carta sul tiro per colpire (Colpo, bomba, incantesimo con tiro per colpire, impulso) con la riga del tipo d'attacco.
 * Il 3D non parte in happy-dom; Math.random decide il d20 (0.999 → 20, 0 → 1) e la carta pescata (0 → la prima rimasta).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import type { SpellRollData, WeaponRollData } from '../../types/dice';
import type { CriticalDeckState } from '../../types/character';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { setCriticalDeckHost } from '../../utils/criticalDeckHost';
import { loadCriticalDeckIt } from '../../utils/criticalDeck';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
let deck: CriticalDeckState | undefined;
let unregister: (() => void) | undefined;
let random: ReturnType<typeof vi.spyOn>;
const Probe = () => { api = useDiceRoller(); return null; };

const weapon = (over: Partial<WeaponRollData> = {}): WeaponRollData => ({
    weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, ...over,
});
const spell = (over: Partial<SpellRollData> = {}): SpellRollData => ({
    spellId: 's', spellName: 'Ignition', rank: 1, damage: '2d4 fire', spellAttack: 9, spellDC: 19, castTime: '2', requiresAttackRoll: true, ...over,
});

const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
const enableRule = () => { unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; } }); };
/** Opens the dice window and waits for the (failing) 3D library: until then the outcome of a roll stays hidden, as while the dice fly */
const open = async (fn: () => void) => {
    await act(async () => { fn(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 150)); });
};

const section = () => container.querySelector('.critical-deck-section') as HTMLElement | null;
const q = (selector: string) => container.querySelector(selector) as HTMLButtonElement | null;
const suggestion = () => q('button.critical-deck-suggest');
const manualHit = () => q('button.critical-deck-manual-hit');
const manualFumble = () => q('button.critical-deck-manual-fumble');
const card = () => container.querySelector('.critical-deck-card') as HTMLElement | null;
const rowTitles = () => [...container.querySelectorAll('.critical-deck-card .critical-deck-row-title')].map(e => e.textContent);
const rowColumns = () => [...container.querySelectorAll('.critical-deck-card .critical-deck-row-column')].map(e => e.textContent);
const attackButtons = () => [...container.querySelectorAll('.weapon-actions-grid button.attack-btn')] as HTMLButtonElement[];
const click = async (element: Element | null) => { expect(element).toBeTruthy(); await act(async () => { (element as HTMLButtonElement).click(); }); };
/** Attacks with the first attack button of the window; `die` is the natural d20 */
const attack = async (die: number) => {
    random.mockReturnValue((die - 1) / 20);
    await click(attackButtons()[0]);
    random.mockReturnValue(0);
};

// The section is a lazy chunk of the dice window: loaded once here so that the tests do not wait for its first transform
beforeAll(async () => { await loadContentTranslations(); await loadCriticalDeckIt(); await import('./CriticalDeckSection'); });
beforeEach(() => { deck = undefined; random = vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    unregister?.();
    unregister = undefined;
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Mazzo dei critici: regola spenta', () => {
    it('niente mazzo nella finestra, neanche su un 20 naturale', async () => {
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        expect(section()).toBeNull();
    });
});

describe('Mazzo dei critici: Colpo', () => {
    it('prima del tiro c\'è solo la pesca a mano; sul 20 naturale compare il tasto del colpo critico', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        expect(manualHit()).toBeTruthy();
        expect(manualFumble()).toBeTruthy();
        expect(suggestion()).toBeNull();
        await attack(20);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        expect(card()).toBeNull();
    });

    it('a riposo niente spinge giù i tasti dell\'arma: la pesca a mano sta sotto; sul critico il tasto e la carta stanno col risultato', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        const grid = () => container.querySelector('.weapon-actions-grid')!;
        const isBefore = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        expect(container.querySelector('.critical-deck-result')).toBeNull();
        expect(isBefore(grid(), section()!)).toBe(true);
        await attack(20);
        expect(isBefore(suggestion()!, grid())).toBe(true);
        await click(suggestion());
        expect(isBefore(card()!, grid())).toBe(true);
    });

    it('la pesca mostra la riga del tipo di danno, salva il mazzo; le altre righe solo a richiesta', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        await click(suggestion());
        expect(rowTitles()).toEqual(['Forearm Piercing']);
        expect(rowColumns()).toEqual(['Piercing']);
        expect(card()!.textContent).toContain('drops one weapon');
        expect(deck).toEqual({ hit: [1], last: { kind: 'hit', number: 1, column: 'piercing' } });
        expect(card()!.textContent).toContain('52');
        await click(q('button.critical-deck-all-rows'));
        expect(rowTitles()).toEqual(['Crunch', 'Forearm Piercing', 'Surprise Opening', 'Allergic reaction']);
    });

    it('la carta resta durante i tiri di danno; il «×3» resta; la seconda pesca non ripete la carta', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        await click(suggestion());
        await click(q('button.crit-btn:not(.triple-btn)'));
        expect(rowTitles()).toEqual(['Forearm Piercing']);
        expect(q('button.triple-btn')).toBeTruthy();
        // already drawn for this attack: the highlighted button becomes «another card»
        expect(suggestion()).toBeNull();
        await click(manualHit());
        expect(deck!.hit).toEqual([1, 2]);
        expect(rowTitles()).toEqual(['Surprise Opening']);
    });

    it('un nuovo tiro per colpire toglie la carta vecchia; «ultima carta» la riapre', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        await click(suggestion());
        await attack(10);
        expect(card()).toBeNull();
        expect(suggestion()).toBeNull();
        await click(q('button.critical-deck-last'));
        expect(rowTitles()).toEqual(['Forearm Piercing']);
        expect(deck!.hit).toEqual([1]);
    });

    // Decisione utente 2026-12-02: la carta esce solo sul dado naturale (20, o 19 con la soglia allargata; 1 per il fallimento).
    // Il grado resta quello delle regole: con la CA digitata il naturale deve anche essere un critico.
    const degree = async (value: 0 | 1 | 2 | 3) => { await act(async () => { api.setRollOutcomeDegree(api.rolls[api.rolls.length - 1].id!, value); }); };

    // Decisione utente 2026-12-03 (riscrive «un 20 che resta un successo no»): ogni 20 naturale offre la carta; il grado resta quello vero
    it('con la CA digitata: un 20 critico offre la carta, e anche un 20 che resta un successo (il grado resta «successo»)', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        await degree(3);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        await attack(20);
        await degree(2);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        expect(api.rolls[api.rolls.length - 1].isCritSuccess).toBe(false);
    });

    it('critico per +10 con un 15 (CA digitata): niente tasto evidenziato, il tiro resta un critico e il ×2 resta; la pesca a mano resta', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(15);
        await degree(3);
        expect(suggestion()).toBeNull();
        expect(api.rolls[api.rolls.length - 1].isCritSuccess).toBe(true);
        expect(q('button.crit-btn:not(.triple-btn)')).toBeTruthy();
        expect(manualHit()).toBeTruthy();
        expect(manualFumble()).toBeTruthy();
    });

    it('fallimento critico per −10 con un 5 (CA digitata): niente tasto evidenziato; l\'1 naturale con fallimento critico sì', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(5);
        await degree(0);
        expect(suggestion()).toBeNull();
        await attack(1);
        await degree(0);
        expect(suggestion()!.textContent).toContain('Draw critical fumble card');
    });

    it('1 naturale che contro la CA è solo un fallimento: la carta del fallimento esce lo stesso (decisione utente 2026-12-03); un 1 che colpisce no', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(1);
        await degree(1);
        expect(suggestion()!.textContent).toContain('Draw critical fumble card');
        // il grado resta quello delle regole: fallimento, non fallimento critico
        expect(api.rolls[api.rolls.length - 1].isCritFailure).toBe(false);
        await click(suggestion());
        expect(deck!.fumble).toEqual([1]);
        await attack(1);
        await degree(2);
        expect(suggestion()).toBeNull();
        expect(manualFumble()).toBeTruthy();
    });

    it('19 con la soglia del critico a 19 (runa Affilata): carta senza CA e con la CA che colpisce; senza soglia il 19 critico per +10 no', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon({ critOnNatural: 19 })); });
        await attack(19);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        await attack(19);
        await degree(3);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        await attack(19);
        await degree(1);
        expect(suggestion()).toBeNull();
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(19);
        await degree(3);
        expect(suggestion()).toBeNull();
    });

    it('Variante mortale accesa: il critico per +10 con un 15 offre la carta, il fallimento per −10 con un 5 anche', async () => {
        unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; }, deadly: true });
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(15);
        await degree(3);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        await attack(5);
        await degree(0);
        expect(suggestion()!.textContent).toContain('Draw critical fumble card');
    });

    // «Colpo alla Testa» (carta 32, riga perforante): «must succeed at a @Check[fortitude] or die»
    const onlyCard32 = () => ({ hit: Array.from({ length: 53 }, (_, i) => i + 1).filter(n => n !== 32) });

    it('CD sulla carta del colpo critico: la CD di classe del PG (host della scheda)', async () => {
        deck = onlyCard32();
        unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; }, attackerDc: () => 27 });
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        await click(suggestion());
        expect(rowTitles()).toEqual(['Head Shot']);
        expect(card()!.textContent).toMatch(/DC 27/);
    });

    it('CD sulla carta: il Colpo di una creatura porta la sua CD (difficile per il livello), non quella di classe della scheda', async () => {
        deck = onlyCard32();
        unregister = setCriticalDeckHost({ characterId: 'gm', read: () => deck, write: next => { deck = next; }, attackerDc: () => 27 });
        await mount('it');
        random.mockReturnValue(0.95);
        await open(() => { api.rollDice('1d20+12', 'Lupo: Fauci', { deckAttack: { hit: 'piercing', fumble: 'unarmed' }, deckAttacker: { level: 5, dc: 22 } }); });
        random.mockReturnValue(0);
        await click(suggestion());
        expect(card()!.textContent).toMatch(/CD 22/);
        expect(card()!.textContent).not.toMatch(/CD 27/);
    });

    it('CD sulla carta del fallimento critico che chiede un tiro salvezza («Hand it Over», carta 44, mischia): la CD di classe del PG', async () => {
        deck = { fumble: Array.from({ length: 53 }, (_, i) => i + 1).filter(n => n !== 44) };
        unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; }, attackerDc: () => 27 });
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(1);
        await click(suggestion());
        expect(rowTitles()).toEqual(['Hand it Over']);
        expect(card()!.textContent).toMatch(/DC 27/);
    });

    it('una creatura senza CD nota (compagno): nessuna CD aggiunta', async () => {
        deck = onlyCard32();
        unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; }, attackerDc: () => 27 });
        await mount('en');
        random.mockReturnValue(0.95);
        await open(() => { api.rollDice('1d20+12', 'Wolf: Jaws', { deckAttack: { hit: 'piercing', fumble: 'unarmed' }, deckAttacker: {} }); });
        random.mockReturnValue(0);
        await click(suggestion());
        expect(rowTitles()).toEqual(['Head Shot']);
        expect(card()!.textContent).not.toMatch(/DC \d/);
    });

    it('GM: il 20 naturale di un mostro di 5° offre la carta solo se nessun PG del tavolo è sopra il 5°', async () => {
        let levels: Array<number | undefined> = [3, 6];
        unregister = setCriticalDeckHost({ characterId: 'gm', read: () => deck, write: next => { deck = next; }, targetLevels: () => levels });
        await mount('en');
        const monsterAttack = () => api.rollDice('1d20+12', 'Wolf: Jaws', { deckAttack: { hit: 'piercing', fumble: 'unarmed' }, deckAttacker: { level: 5, dc: 22 } });
        random.mockReturnValue(0.95);
        await open(monsterAttack);
        expect(suggestion()).toBeNull();
        expect(manualHit()).toBeTruthy();
        levels = [3, 5];
        await act(async () => { monsterAttack(); });
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
        // the fumble follows the same rule: with a PC above the monster only the manual draw
        levels = [3, 6];
        random.mockReturnValue(0);
        await act(async () => { monsterAttack(); });
        expect(suggestion()).toBeNull();
        levels = [5];
        await act(async () => { monsterAttack(); });
        expect(suggestion()!.textContent).toContain('Draw critical fumble card');
    });

    it('«tira due volte»: conta il dado tenuto, non lo scartato (sfortuna 20 e 15 → 15: niente carta anche col critico per +10)', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        // two d20 in a row: 20 then 15; misfortune keeps 15
        random.mockReturnValueOnce(19 / 20).mockReturnValueOnce(14 / 20);
        await act(async () => { api.rollDice('1d20+30', 'Rapier: Attack Roll', { deckAttack: { hit: 'piercing', fumble: 'melee' }, rollTwice: 'lower' }); });
        expect(api.rolls[api.rolls.length - 1].rolls[0].results).toEqual([15]);
        await degree(3);
        expect(suggestion()).toBeNull();
        // fortune with 4 and 20: keeps 20, the card is offered
        random.mockReturnValueOnce(3 / 20).mockReturnValueOnce(19 / 20);
        await act(async () => { api.rollDice('1d20+30', 'Rapier: Attack Roll', { deckAttack: { hit: 'piercing', fumble: 'melee' }, rollTwice: 'higher' }); });
        expect(api.rolls[api.rolls.length - 1].rolls[0].results).toEqual([20]);
        expect(suggestion()!.textContent).toContain('Draw critical hit card');
    });

    it('fallimento critico: carta del mazzo dei fallimenti con la colonna della mischia', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(1);
        expect(suggestion()!.textContent).toContain('Draw critical fumble card');
        await click(suggestion());
        expect(rowTitles()).toEqual(['Meant to do That']);
        expect(rowColumns()).toEqual(['Melee']);
        expect(deck).toEqual({ fumble: [1], last: { kind: 'fumble', number: 1, column: 'melee' } });
    });

    it('arma a distanza → colonna «a distanza»; attacco senz\'armi → «senz\'armi»; bomba → «bomba o incantesimo»', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon({ isRanged: true })); });
        await attack(1);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Ranged']);
        await open(() => { api.openDiceBoxWithWeapon(weapon({ unarmed: true, damageType: 'bludgeoning' })); });
        await attack(1);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Unarmed']);
        await open(() => { api.openDiceBoxWithWeapon(weapon({ bomb: true, isRanged: true, damageType: 'fire' })); });
        await attack(20);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Bomb or Spell']);
    });

    it('un\'arma con danni non fisici mostra tutte le righe', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon({ damageType: 'fire' })); });
        await attack(20);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Bludgeoning', 'Piercing', 'Slashing', 'Bomb or Spell']);
        expect(q('button.critical-deck-all-rows')).toBeNull();
    });

    it('pesca a mano prima del tiro (dadi veri): la riga segue l\'arma della finestra', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon({ damageType: 'slashing' })); });
        await click(manualHit());
        expect(rowColumns()).toEqual(['Slashing']);
    });
});

describe('Mazzo dei critici: incantesimi, tiri nella carta, italiano', () => {
    it('incantesimo con tiro per colpire: «bomba o incantesimo» sul critico, «incantesimo» sul fallimento; senza tiro per colpire niente mazzo', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithSpell(spell()); });
        await attack(20);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Bomb or Spell']);
        await attack(1);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Spell']);
        await open(() => { api.openDiceBoxWithSpell(spell({ requiresAttackRoll: false })); });
        expect(section()).toBeNull();
    });

    it('un danno scritto sulla carta si tira con il suo pulsante e la carta resta', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithSpell(spell()); });
        await attack(20);
        await click(suggestion());
        const button = q('button.critical-deck-roll');
        expect(button!.textContent).toContain('1d8 poison');
        await click(button);
        const roll = api.rolls[api.rolls.length - 1];
        expect(roll.formula).toBe('1d8 poison');
        expect(roll.total).toBe(1);
        expect(roll.label).toContain('Allergic reaction');
        expect(rowTitles()).toEqual(['Allergic reaction']);
        expect(attackButtons().length).toBeGreaterThan(0);
    });

    it('con le altre righe aperte, anche il loro danno si tira (arma versatile: il giocatore usa un\'altra riga)', async () => {
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await click(manualHit());
        expect(q('button.critical-deck-roll')).toBeNull();
        await click(q('button.critical-deck-all-rows'));
        expect(q('button.critical-deck-roll')!.textContent).toContain('1d8 poison');
    });

    it('un tiro per colpire fatto dalla scheda (forma da combattimento) ha il mazzo; una prova fatta dopo non lo mostra', async () => {
        enableRule();
        await mount('en');
        random.mockReturnValue(0.95);
        await open(() => { api.rollDice('1d20+12', 'Fangs: Attack Roll', { deckAttack: { hit: 'piercing', fumble: 'unarmed' } }); });
        random.mockReturnValue(0);
        await click(suggestion());
        expect(rowColumns()).toEqual(['Piercing']);
        await act(async () => { api.rollDice('1d8+4', 'Fangs: Damage Roll'); });
        expect(rowColumns()).toEqual(['Piercing']);
        await act(async () => { api.rollDice('1d20+5', 'Athletics'); });
        expect(section()).toBeNull();
    });

    it('in italiano: titolo, colonna, testo e pulsanti tradotti', async () => {
        enableRule();
        await mount('it');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await attack(20);
        expect(suggestion()!.textContent).toContain('Pesca la carta del colpo critico');
        await click(suggestion());
        expect(rowTitles()).toEqual(['Avambraccio Trafitto']);
        expect(rowColumns()).toEqual(['Perforante']);
        expect(card()!.textContent).toContain('lascia cadere un\'arma');
        expect(`${section()!.textContent} ${container.querySelector('.critical-deck-result')!.textContent}`).not.toMatch(/Piercing|critical|card/i);
    });

    it('l\'ultima carta del mazzo: la pesca dopo rimescola e lo dice', async () => {
        deck = { hit: Array.from({ length: 53 }, (_, i) => i + 1) };
        enableRule();
        await mount('en');
        await open(() => { api.openDiceBoxWithWeapon(weapon()); });
        await click(manualHit());
        expect(deck!.hit).toEqual([1]);
        expect(card()!.textContent).toContain('shuffled');
    });
});
