// @vitest-environment happy-dom
/**
 * Seguito dei tiri di guarigione: incantesimi, pannello e finestra dei dadi veri.
 * - i tag diversi del testo sono tiri diversi (alternative, o cura e danno), mai sommati;
 * - le cure scritte solo nel testo aprono la finestra anche da un oggetto e hanno la formula nella cella;
 * - Guarire Cavalcatura: 10 PF per rango di Imposizione delle Mani sulla cavalcatura.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getGear, getSpells } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { localizedRollLabel } from '../../utils/rollLabel';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { buildSpellRollData } from '../desktop/spells/buildSpellRollData';
import { getSpellTextCell } from '../desktop/spells/spellTextRollFormulas';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { getSorcerousPotencyModifier } from '../../utils/sorcererPotency';
import { getHeightenedSpellData } from '../../utils/spellHeightening';
import { spellshapeBindingKey } from '../../utils/spellshapeBar';
import { getAmpNumerics } from '../../utils/psychicAmps';
import { SpellsPanel } from '../desktop/SpellsPanel';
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

beforeAll(async () => { await loadContentTranslations(); }, 300_000);
beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
const windowButtons = () => Array.from(container.querySelector('.weapon-actions-section')?.querySelectorAll<HTMLButtonElement>('button.damage-btn') ?? [])
    .map(b => ({ el: b, text: b.textContent!.trim(), title: b.getAttribute('title') ?? '' }));
const texts = () => windowButtons().map(b => b.text);
const lastRoll = () => api.rolls[api.rolls.length - 1];
const sharedLabel = (language: 'it' | 'en') => localizedRollLabel(lastRoll(), key => (language === 'it' ? itDict : enDict)[key], language);

const spellOf = (name: string) => getSpells().find(s => s.name === name)!;
const character = (level: number, extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level, ...extra });

const rollData = (c: Character, name: string, heightenedLevel?: number, attack = false, spell = spellOf(name)) => buildSpellRollData({
    character: c, spell, heightenedLevel, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
    mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 20, spellDC: 30 }, language: 'it', t: key => key,
    getName: s => s.nameIt || s.name, spellRequiresAttackRoll: () => attack, bloodragerCastDrained: () => undefined,
}).spellData;

const mount = async (children: React.ReactNode = null, language = 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{children}<GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
const open = async (c: Character, name: string, heightenedLevel?: number, attack = false) => {
    const data = rollData(c, name, heightenedLevel, attack);
    await mount();
    await act(async () => { api.openDiceBoxWithSpell(data); });
};

const openAt = async (name: string, rank: number, attack: boolean) => {
    const base = spellOf(name);
    const spell = { ...base, ...getHeightenedSpellData(base, rank), baseRank: base.rank, rank, heightenedLevel: rank };
    const data = rollData(character(rank * 2), name, rank, attack, spell);
    await mount();
    await act(async () => { api.openDiceBoxWithSpell(data); });
};

describe('danno da catalogo nella finestra dei dadi', () => {
    it.each([3, 4, 5, 6, 7, 8, 9, 10])('Onda di Annientamento Elementale al %i°', async rank => {
        await openAt('Elemental Annihilation Wave', rank, false);
        const n = Math.floor((rank - 1) / 2);
        const [button] = windowButtons();
        expect(button.title).toContain(`${n}d6 fuoco + ${3 * n}d6 contundente`);
        await click(button.el);
        expect(lastRoll().total).toBe(16 * n);
    });

    it.each([
        ['Illusory Creature', 5, ['6d4']],
        ["Life's Flowing River", 5, ['5d6']],
        ['Psychic Outburst', 6, ['7d10', '9d10']],
        ['Forceful Hand', 7, []], ['Forceful Hand', 8, ['7d8']], ['Forceful Hand', 9, ['7d8', '6d8']],
        ['Fungal Hyphae', 3, []], ['Fungal Hyphae', 6, ['3d8']],
        ["Concealment's Curtain", 7, []], ["Concealment's Curtain", 8, ['6d6']],
        ['Rusting Grasp', 4, ['8d6', '2d6', '2d6', '1d6']],
        ['Rusting Grasp', 6, ['12d6', '2d6', '2d6', '1d6']],
    ] as const)('%s al %i° offre i dadi del rango', async (name, rank, dice) => {
        await openAt(name, rank, false);
        expect(windowButtons().map(b => b.title.match(/\d+d\d+/)?.[0])).toEqual(dice);
    });

    it('Elemental Breath al 7° distribuisce esattamente due dadi fra i due tipi', async () => {
        await openAt('Elemental Breath', 7, false);
        expect(windowButtons().map(b => b.title.match(/\d+d10/g))).toEqual([
            ['8d10'], ['7d10'], ['9d10'], ['7d10'],
            ...Array(2).fill([['5d10', '3d10'], ['4d10', '4d10'], ['3d10', '5d10']]).flat(),
        ]);
        await click(windowButtons()[4].el);
        expect(lastRoll().total).toBe(48);
    });

    it.each([
        ['Exploding Earth', 4, '6d6', '2d6', 24, 8],
        ['Percussive Impact', 5, '8d8', '2d4', 40, 6],
        ['Acid Splash', 5, '3d6', '2', 12, 2],
    ] as const)('%s lascia lo spargimento a parte anche dopo critico e triplo', async (name, rank, direct, splash, total, apart) => {
        await openAt(name, rank, true);
        const separate = () => windowButtons().filter(b => b.text === 'Danno da spargimento');
        expect(separate()).toHaveLength(1);
        expect(separate()[0].title).toContain(splash);
        if (name === 'Acid Splash') expect(separate()[0].title).toContain('2 acido da spargimento');
        for (const factor of [1, 2, 3]) {
            const button = windowButtons()[factor - 1];
            expect(button.title).toContain(direct);
            expect(button.title).not.toContain('spargimento');
            await click(button.el);
            expect(lastRoll().total).toBe(total * factor);
            await click(separate()[0].el);
            expect(lastRoll().total).toBe(apart);
            expect(lastRoll().label).toContain('Danno da spargimento');
        }
    });

    it('Blinding Foam a 8 separa il persistente e lo moltiplica solo col proprio pulsante', async () => {
        await openAt('Blinding Foam', 8, true);
        expect(windowButtons()).toHaveLength(6);
        for (const factor of [1, 2, 3]) {
            await click(windowButtons()[factor - 1].el);
            expect(lastRoll().total).toBe(54 * factor);
            const persistent = windowButtons()[2 + factor];
            expect(persistent.title).toContain('2d6 acido persistente');
            await click(persistent.el);
            expect(lastRoll().total).toBe(8 * factor);
        }
    });

    it('Teeth to Terror al 5° separa le due parti mentali senza aggiungere critici', async () => {
        await openAt('Teeth to Terror', 5, false);
        expect(texts()).toEqual(['Danno', 'Danno persistente']);
        await click(windowButtons()[0].el);
        expect(lastRoll().formula).toBe('4d4 mental');
        await click(windowButtons()[1].el);
        expect(lastRoll().formula).toBe('2d4 persistent mental');
    });

    it.each([[5, 3], [11, 6]])('Purging Toxins al livello %i tira il rango', async (level, rank) => {
        await open(character(level), 'Purging Toxins');
        await click(windowButtons()[0].el);
        expect(lastRoll().total).toBe(rank);
    });
});

describe('alternative scritte nel testo: un pulsante ciascuna, mai sommate', () => {
    it.each([
        ['Curse of Death', 9, ['Danno 4d6 vuoto', 'Danno 8d6 vuoto', 'Danno 12d6 vuoto']],
        ['Touch of Death', 15, ['Danno 40', 'Danno 80']],
        ['Phantasmal Killer', 9, ['Danno 4d6 mentale', 'Danno 8d6 mentale', 'Danno 12d6 mentale']],
    ])('%s al livello %i', async (name, level, expected) => {
        await open(character(level), name);
        expect(texts()).toEqual(expected);
        await click(windowButtons()[1].el);
        expect(lastRoll().formula).not.toContain('+');
        expect(lastRoll().label).toBe(`Tiro del danno: ${spellOf(name).nameIt}`);
    });

    it.each([
        [undefined, ['30 fire', '40 acid', '50 electricity', '25 poison']],
        [6, ['40 fire', '50 acid', '60 electricity', '35 poison']],
    ])('Raggio Cromatico al rango %s: i quattro colori, ognuno con critico e triplo', async (rank, formulas) => {
        await open(character(13), 'Chromatic Ray', rank, true);
        const buttons = windowButtons();
        expect(buttons).toHaveLength(12);
        // anche «Critico» e «Triplo» dicono quale raggio moltiplicano
        const number = formulas[1].split(' ')[0];
        expect(buttons.slice(3, 6).map(b => b.text)).toEqual([`Danno ${number} acido`, `Critico ${number} acido`, `Triplo (×3) ${number} acido`]);
        for (const [i, formula] of formulas.entries()) {
            await click(windowButtons()[i * 3].el);
            expect(lastRoll().formula).toBe(formula);
        }
        await click(windowButtons()[1].el);
        expect(lastRoll().total).toBe(2 * Number.parseInt(formulas[0], 10));
    });

    it('Respiro Elementale: le due parti legate da «and» restano un tiro solo', () => {
        const rolls = rollData(character(9), 'Elemental Breath').textRolls!.map(r => r.damage);
        expect(rolls).toContain('3d10 cold + 3d10 bludgeoning');
        expect(rolls).toContain('3d10 piercing + 3d10 slashing');
    });
});

describe('cura e danno nel testo: pulsanti separati con la loro parola', () => {
    it.each([
        ['Life-Giving Form', 11, ['Guarigione 6d8 vitalità', 'Danno 3d4 vitalità']],
        ['Life-Giving Form', 13, ['Guarigione 7d8 vitalità', 'Danno 3d4+1 vitalità']],
        ['Tree of Life and Death', 9, ['Danno 5d4 vuoto', 'Guarigione 5d4 vitalità']],
    ])('%s al livello %i', async (name, level, expected) => {
        await open(character(level), name);
        expect(texts()).toEqual(expected);
        const healing = windowButtons().find(b => b.text.startsWith('Guarigione'))!;
        await click(healing.el);
        expect(lastRoll().label).toBe(`Guarigione: ${spellOf(name).nameIt}`);
    });

    for (const rank of [8, 9, 10]) {
        it.each([
            ['Rainbow Fumarole', '50 fuoco', 50, '2d6', 8],
            ['Summon Elemental Herald', '10d6 fuoco', 40, '3d6', 12],
            ['Summon Elemental Herald', '6d6 fuoco', 24, '3d6', 12],
            ['Holy Host', '4d6 tagliente', 16, '2d6', 8],
        ] as const)(`%s al ${rank}° separa %s dal persistente`, async (name, direct, total, dice, later) => {
            await openAt(name, rank, false);
            const initial = () => windowButtons().filter(b => b.title.includes(direct));
            expect(initial()).toHaveLength(1);
            await click(initial()[0].el);
            expect(lastRoll().total).toBe(total);
            expect(lastRoll().formula).not.toContain('persistent');
            expect(initial()[0].title).not.toContain('persistente');
            const separate = windowButtons().filter(b => b.title.includes(dice + ' fuoco persistente'));
            expect(separate).toHaveLength(1);
            await click(separate[0].el);
            expect(lastRoll().total).toBe(later);
            expect(lastRoll().label).toContain('Danno persistente');
            expect(initial()).toHaveLength(1);
        });
    }

    it.each(['it', 'en'])('Presa Arrugginente distingue i due bersagli su tutti i pulsanti (%s)', async language => {
        await mount(null, language);
        await act(async () => { api.openDiceBoxWithSpell(rollData(character(8), 'Rusting Grasp', 4)); });
        const [creature, item] = language === 'it' ? [/creatura o pericolo/i, /oggetto/i] : [/creature or hazard/i, /item/i];
        const targets = [creature, item, creature, item];
        expect(windowButtons()).toHaveLength(4);
        for (const [i, b] of windowButtons().entries()) {
            expect(b.text).toMatch(targets[i]);
            expect(b.title).toMatch(targets[i]);
            await click(b.el);
            expect(lastRoll().label).toMatch(targets[i]);
            expect(sharedLabel('it')).toContain(i % 2 ? 'Oggetto' : 'Creatura o pericolo');
            expect(sharedLabel('en')).toContain(i % 2 ? 'Item' : 'Creature or hazard');
        }
    });

    it('formula mista ripetuta, un pulsante per parte e bersaglio anche a dadi uguali', async () => {
        const damage = '3d6 fire + 1d6 persistent fire + 1 splash fire';
        const textRolls = ['spell.targetCreatureOrHazard', 'spell.targetItem', 'spell.targetItem'].map(targetKey => ({ damage, targetKey }));
        await mount();
        await act(async () => { api.openDiceBoxWithSpell({ ...rollData(character(8), 'Rusting Grasp', 4), damage, textRolls }); });
        expect(windowButtons()).toHaveLength(6);
        for (const target of ['Creatura o pericolo', 'Oggetto']) {
            const buttons = windowButtons().filter(b => b.text.includes(target));
            expect(buttons).toHaveLength(3);
            for (const [i, part] of damage.split(' + ').entries()) {
                expect(buttons[i].title).toContain(target);
                await click(buttons[i].el);
                expect(lastRoll().formula).toBe(part);
                expect(lastRoll().label).toContain(target);
            }
        }
    });

    it.each(['Acid Arrow', 'Shocking Grasp'])('%s moltiplica solo il danno iniziale', async name => {
        await openAt(name, 2, true);
        const buttons = windowButtons();
        expect(buttons.filter(b => /persistente/.test(b.title))).toHaveLength(1);
        expect(buttons).toHaveLength(4);
        await click(buttons[2].el);
        expect(lastRoll().total).toBe(name === 'Acid Arrow' ? 45 : 63);
    });

    it('Schiera Sacra: la cura del testo non è tra i danni', () => {
        const rolls = rollData(character(15), 'Holy Host').textRolls!;
        expect(rolls.filter(r => r.healing).map(r => r.damage)).toEqual(['4d10+16']);
        expect(rolls.map(r => r.damage)).toContain('4d6 slashing + 2d6 persistent fire');
    });

    it('un buff ai danni entra nel danno e non nella cura', () => {
        const buffed = character(11, { buffs: [{ id: 'b', name: 'Buff', bonus: 3, type: 'status', selector: 'damage' }] as unknown as Character['buffs'] });
        expect(rollData(buffed, 'Life-Giving Form').textRolls).toEqual([{ damage: '6d8 vitality', healing: true }, { damage: '3d4+3 vitality' }]);
    });
});

describe('Guarire Cavalcatura: 10 PF per rango sulla cavalcatura', () => {
    const champion = (level: number, feat = true) => character(level, {
        classId: getClassIdByName('Champion')!,
        feats: feat ? [{ featId: 'heal-mount', level: 8, source: 'class', slotType: 'class' }] as unknown as Character['feats'] : [],
    });

    it.each([[8, 24, 40], [14, 42, 70]])('al livello %i: cura %i, sulla cavalcatura %i', async (level, normal, mounted) => {
        await open(champion(level), 'Lay on Hands');
        expect(texts()).toEqual(['Danno', 'Guarigione', 'Guarigione (cavalcatura)']);
        await click(windowButtons()[2].el);
        expect(lastRoll().total).toBe(mounted);
        expect(lastRoll().label).toBe('Guarigione: Imposizione delle Mani (cavalcatura)');
        await click(windowButtons()[1].el);
        expect(lastRoll().total).toBe(normal);
    });

    it('senza il talento, o sotto l’8° livello, niente pulsante', () => {
        expect(rollData(champion(14, false), 'Lay on Hands').mountHealing).toBeUndefined();
        expect(rollData(champion(6), 'Lay on Hands').mountHealing).toBeUndefined();
        expect(rollData(champion(14), 'Touch of the Void').mountHealing).toBeUndefined();
    });
});

describe('la nota delle cure alternative è della riga di Faro Vitale', () => {
    const NOTE = 'Dopo la quarta l\'incantesimo finisce.';

    it('sotto i quattro pulsanti di Faro Vitale c’è', async () => {
        await open(character(9), 'Vital Beacon');
        expect(container.querySelector('.weapon-actions-section')!.textContent).toContain(NOTE);
    });

    it('sta su una riga intera della griglia dei pulsanti, dopo il quarto, non in una cella', async () => {
        await open(character(9), 'Vital Beacon');
        const note = container.querySelector('.weapon-actions-grid > .healing-steps-note')!;
        expect(note?.textContent).toContain(NOTE);
        expect(note.previousElementSibling?.textContent).toContain('Guarigione 4');
        // jsdom non impagina: la regola si legge dal foglio di stile
        const css = readFileSync(resolve(__dirname, '../../styles/components.css'), 'utf8');
        const rule = /:where\(\.weapon-actions-grid\) > \.healing-steps-note\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(rule).toContain('grid-column: 1 / -1;');
    });

    // QA n271: altezze diverse e terne spezzate su due righe
    it('più tiri dal testo: Danno / Critico / Triplo in un gruppo per tiro, e righe della stessa altezza', async () => {
        await open(character(13), 'Chromatic Ray', undefined, true);
        const triples = [...container.querySelectorAll('.weapon-actions-grid > .text-roll.text-roll-triple')];
        expect(triples.map(t => [...t.children].map(b => b.textContent!.trim().split(' ')[0]))).toEqual(Array(4).fill(['Danno', 'Critico', 'Triplo']));
        const css = readFileSync(resolve(__dirname, '../../styles/components.css'), 'utf8');
        expect(/:where\(\.weapon-actions-grid\):has\(> \.text-roll\)\s*\{([^}]*)\}/.exec(css)?.[1]).toContain('grid-auto-rows: 1fr;');
        expect(/:where\(\.weapon-actions-grid\) > \.text-roll-triple\s*\{([^}]*)\}/.exec(css)?.[1]).toContain('grid-template-columns: repeat(3, minmax(0, 1fr));');
    });

    it('senza tiro per colpire ogni pulsante del testo è una cella della griglia (Esercito Sacrilego: 16)', async () => {
        await open(character(19), 'Unholy Army');
        expect(container.querySelectorAll('.weapon-actions-grid > button.text-roll')).toHaveLength(16);
    });

    // QA n271: il sanguinamento è persistente anche nel nome del pulsante
    it.each([
        ['it', ['Danno 2d6 sanguinamento persistente', 'Danno 4d6 sanguinamento persistente']],
        ['en', ['Damage 2d6 persistent bleed', 'Damage 4d6 persistent bleed']],
    ])('Esercito Sacrilego (%s): i pulsanti dicono «sanguinamento persistente»', async (language, expected) => {
        const data = rollData(character(19), 'Unholy Army');
        await mount(null, language);
        await act(async () => { api.openDiceBoxWithSpell(data); });
        expect(texts().filter(text => /bleed|sanguinamento/.test(text))).toEqual(expected);
    });

    it('Blossoming Gore: il danno del dato è sanguinamento persistente, un solo pulsante che tira 10', async () => {
        await open(character(9), 'Blossoming Gore');
        expect(windowButtons().map(b => b.title)).toEqual(['Tiro del danno: 10 sanguinamento persistente']);
        await click(windowButtons()[0].el);
        expect(lastRoll().formula).toContain('10');
    });

    it('un’altra serie di cure senza nota propria non la eredita', async () => {
        const data = rollData(character(9), 'Vital Beacon');
        await mount();
        await act(async () => { api.openDiceBoxWithSpell({ ...data, healingStepsNoteKey: undefined }); });
        expect(texts()).toHaveLength(4);
        expect(container.querySelector('.weapon-actions-section')!.textContent).not.toContain(NOTE);
    });
});

describe('B1700 · danni in prosa al grado di lancio', () => {
    const physical = (dice: string) => ['bludgeoning', 'piercing', 'slashing'].map(type => `${dice} ${type}`);
    const cases: Array<[string, string[], string[], Record<number, string[]>]> = [
        ['Spirit Object', ['oggetto'], ['object'], { 1: physical('2d4'), 2: physical('4d4'), 10: physical('20d4') }],
        ['Unravel Knowledge', ['primo uso', 'base'], ['first use', 'basic'], {
            3: ['3d8 mental', '3d4 mental'], 4: ['4d8 mental', '4d4 mental'], 10: ['10d8 mental', '10d4 mental'],
        }],
        ['Unsettling Perspective', ['Volontà'], ['Will'], { 4: ['2d10 mental'], 5: ['2d10 mental'], 6: ['3d10 mental'], 10: ['5d10 mental'] }],
        ['Phantasmal Custodians', ['pugno'], ['fist'], { 3: ['1d6 force'], 6: ['1d6 force'] }],
        ['Sacred Beasts', ['animale'], ['animal'], { 1: physical('2d6'), 2: physical('4d6'), 10: physical('20d6') }],
        ['Threefold Limb', ['Ghiaccio', 'Acqua', 'Vapore'], ['Ice', 'Water', 'Steam'], {
            1: ['2d6 cold', '2d6 bludgeoning', '2d6 fire'], 2: ['4d6 cold', '4d6 bludgeoning', '4d6 fire'],
        }],
        ['Avenging Wildwood', ['rami'], ['branches'], { 2: physical('2d8'), 3: physical('2d8'), 4: physical('3d8'), 10: physical('6d8') }],
        ['Blazing Bolt', ['1 azione', '2–3 azioni'], ['1 action', '2–3 actions'], {
            2: ['2d6 fire', '4d6 fire'], 3: ['3d6 fire', '6d6 fire'], 10: ['10d6 fire', '20d6 fire'],
        }],
        ['Flame Wisp', ['Colpo'], ['Strike'], { 2: ['1d4 fire'], 3: ['1d4 fire'], 4: ['2d4 fire'], 10: ['5d4 fire'] }],
        ['Iron Gut', ['oggetto'], ['object'], { 2: ['1d6'], 3: ['1d6'] }],
        ['One with Plants', ['pianta'], ['plant'], { 2: ['10d6'], 10: ['10d6'] }],
        ['Cup of Dust', ['fallimento', 'fallimento critico'], ['failure', 'critical failure'], {
            3: ['1d4', '2d4'], 5: ['1d4', '2d4'], 6: ['2d4', '4d4'], 8: ['2d4', '4d4'], 9: ['3d4', '6d4'],
        }],
        ['One with Stone', ['pietra'], ['stone'], { 3: ['10d6'], 10: ['10d6'] }],
        ['Soul Cutter', ['1 azione', '2–3 azioni'], ['1 action', '2–3 actions'], {
            3: ['3d6 spirit', '6d6 spirit'], 4: ['4d6 spirit', '8d6 spirit'], 10: ['10d6 spirit', '20d6 spirit'],
        }],
        ['Unseasonable Squall', ['fallimento critico'], ['critical failure'], { 3: ['2d6 bludgeoning'], 10: ['2d6 bludgeoning'] }],
        ['Cinder Swarm', ['Formiche', 'Lucciole'], ['Ants', 'Fireflies'], {
            4: ['3d6 piercing', '3d6 fire'], 5: ['5d6 piercing', '5d6 fire'], 10: ['15d6 piercing', '15d6 fire'],
        }],
        ['Phantasmal Protagonist', ['Eroe'], ['Hero'], { 4: ['4d6+6 mental'], 5: ['5d6+6 mental'], 10: ['10d6+6 mental'] }],
        ['Plasma Whirl', ['1 azione', '2–3 azioni'], ['1 action', '2–3 actions'], {
            5: ['2d6 electricity + 2d6 fire', '5d6 electricity + 5d6 fire'],
            6: ['2d6 electricity + 2d6 fire', '5d6 electricity + 5d6 fire'],
            7: ['3d6 electricity + 3d6 fire', '7d6 electricity + 7d6 fire'],
            9: ['4d6 electricity + 4d6 fire', '9d6 electricity + 9d6 fire'],
        }],
        ['Ravening Maw', ['9 m'], ['30 feet'], { 5: ['5d4 mental'], 6: ['6d4 mental'], 10: ['10d4 mental'] }],
        ['Bound in Death', ['Mantieni'], ['Sustain'], { 6: ['6d8'], 7: ['6d8'], 8: ['9d8'], 10: ['12d8'] }],
        ['Puppet Strings', ['forzato'], ['forced'], { 7: physical('7d6'), 10: physical('7d6') }],
        ['Storm of Vengeance', ['Pioggia', 'Grandine', 'Fulmine · per bersaglio · Riflessi base'], ['Rain', 'Hail', 'Lightning · per bolt · basic Reflex'], {
            9: ['4d8 acid', '4d10 bludgeoning', '7d6 electricity'], 10: ['4d8 acid', '4d10 bludgeoning', '7d6 electricity'],
        }],
        ['Upheaval', ['crollo'], ['collapse'], { 9: ['11d6 bludgeoning'], 10: ['11d6 bludgeoning'] }],
    ];

    const strikes = ['Spirit Object', 'Avenging Wildwood', 'Phantasmal Protagonist', 'Puppet Strings'];
    const secondary = ['Spirit Object', 'Unravel Knowledge', 'Phantasmal Custodians', 'Flame Wisp', 'Iron Gut',
        'One with Plants', 'Cup of Dust', 'One with Stone', 'Phantasmal Protagonist', 'Ravening Maw', 'Bound in Death'];

    for (const [name, itLabels, enLabels, ranks] of cases) {
        it('B1702 · bonus del lancio e bonus ai Colpi · ' + name, () => {
            const [rankText, formulas] = Object.entries(ranks)[0];
            const rank = Number(rankText);
            const initial = !secondary.includes(name);
            const psychic = character(2 * rank, {
                classId: getClassIdByName('Psychic')!,
                psychicUnleashPsyche: { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 },
            });
            const buffed = character(2 * rank, {
                buffs: [{ id: 'b', name: 'Buff', bonus: 2, type: 'status', selector: 'damage' }] as unknown as Character['buffs'],
            });
            const cell = (c: Character) => getSpellTextCell(c, spellOf(name), rank, {
                show: s => s, labels: { damage: 'Damage', healing: 'Healing' },
            });
            for (const c of [psychic, buffed]) {
                const data = rollData(c, name, rank);
                if (!initial && strikes.includes(name) && c === buffed) {
                    const expected = name === 'Spirit Object' ? physical('2d4+2') : ['4d6+8 mental'];
                    expect.soft(data.damage).toBe(expected[0]);
                    expect.soft(data.textRolls?.map(r => r.damage)).toEqual(expected);
                    expect.soft(cell(c)).toBe(expected.join(' / '));
                } else if (initial) {
                    expect(data.damage).not.toBe(formulas[0]);
                    expect(cell(c)).not.toBe(cell(character(2 * rank)));
                } else {
                    expect.soft(data.damage).toBe(formulas[0]);
                    expect.soft(data.textRolls?.map(r => r.damage)).toEqual(formulas);
                    expect.soft(cell(c)).toBe(cell(character(2 * rank)));
                }
            }
            const sorcerer = character(2 * rank, { classId: getClassIdByName('Sorcerer')! });
            const modifiers = rollData(sorcerer, name, rank).optionalModifiers ?? [];
            const spell = spellOf(name);
            const slot = spell.rank > 0 && !spell.traits.some(t => ['focus', 'cantrip'].includes(t));
            const potency = getSorcerousPotencyModifier(sorcerer, rank)!;
            expect(modifiers.some(m => m.id === potency.id)).toBe(initial && slot);
            if (!initial && !strikes.includes(name)) expect(modifiers.filter(m => m.selectors.includes('spell-damage'))).toEqual([]);
        });

        it.each(['it', 'en'])('%s · ' + name, async language => {
            await mount(null, language);
            const base = spellOf(name);
            const attack = base.traits.includes('attack');
            const labels = language === 'it' ? itLabels : enLabels;
            for (const [key, formulas] of Object.entries(ranks)) {
                const rank = Number(key);
                const spell = { ...base, ...getHeightenedSpellData(base, rank), baseRank: base.rank, rank, heightenedLevel: rank };
                const data = rollData(character(rank * 2), name, rank, attack, spell);
                await act(async () => { api.openDiceBoxWithSpell(data); });
                const count = attack || strikes.includes(name) ? 3 : 1;
                if (strikes.includes(name)) expect(container.querySelector('.weapon-actions-section .attack-btn')).toBeNull();
                expect(windowButtons(), key).toHaveLength(formulas.length * count + Number(name === 'Cinder Swarm'));
                for (const [i, formula] of formulas.entries()) {
                    const label = labels[i] ?? labels[0];
                    const button = windowButtons()[i * count];
                    expect(button.text).toContain(label);
                    expect(button.title).toContain(label);
                    await click(button.el);
                    expect(lastRoll().formula).toBe(formula);
                    expect(lastRoll().label).toContain(label);
                    expect(sharedLabel('it')).toContain(itLabels[i] ?? itLabels[0]);
                    expect(sharedLabel('en')).toContain(enLabels[i] ?? enLabels[0]);
                    if (name === 'Plasma Whirl') expect(lastRoll().total).toBe(8 * parseInt(formula));
                    if (count === 3) {
                        const total = lastRoll().total;
                        for (const factor of [2, 3]) {
                            const multiplied = windowButtons()[i * count + factor - 1];
                            expect(multiplied.text).toContain(label);
                            await click(multiplied.el);
                            expect(lastRoll().total).toBe(total * factor);
                        }
                    }
                }
                if (name === 'Cinder Swarm') {
                    await click(windowButtons()[2].el);
                    expect(lastRoll().formula).toBe('2d6 persistent fire');
                }
            }
        });
    }

    const deferredStrikes = [
        { name: 'Spirit Object', rank: 1, base: 6, title: '2d4+1', buffed: '2d4+2' },
        { name: 'Phantasmal Protagonist', rank: 4, base: 22, title: '4d6+7', buffed: '4d6+8' },
    ];

    it.each(deferredStrikes)('B1702 · $name offre e consuma l’Inno su ogni Colpo, anche critico', async ({ name, rank, base, title }) => {
        await open(character(rank * 2, { classId: getClassIdByName('Bard')! }), name, rank);
        const anthem = () => Array.from(container.querySelectorAll('.weapon-actions-section .optional-tick'))
            .find(label => label.textContent?.includes('Inno di Coraggio'))?.querySelector('input');
        expect(anthem()).toBeTruthy();
        for (const [i, button] of windowButtons().entries()) {
            const factor = i % 3 + 1;
            await click(anthem()!);
            expect(anthem()!.checked).toBe(true);
            expect(windowButtons()[i - factor + 1].title).toContain(title);
            await click(button.el);
            expect(lastRoll().total).toBe((base + 1) * factor);
            expect(anthem()!.checked).toBe(false);
            await click(windowButtons()[i].el);
            expect(lastRoll().total).toBe(base * factor);
        }
    });

    it.each(deferredStrikes)('B1702 · $name mantiene il +2 di stato, senza cumularlo con Inno o Psiche', async ({ name, rank, base, buffed }) => {
        const buffs = [{ id: 'b', name: 'Buff', bonus: 2, type: 'status', selector: 'damage' }] as unknown as Character['buffs'];
        for (const cls of ['Bard', 'Psychic']) {
            await open(character(rank * 2, {
                classId: getClassIdByName(cls)!, buffs,
                psychicUnleashPsyche: { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 },
            }), name, rank);
            expect(container.querySelector('.weapon-actions-section')!.textContent).not.toContain('Inno di Coraggio');
            expect(windowButtons()[0].title).toContain(buffed);
            await click(windowButtons()[1].el);
            expect(lastRoll().total).toBe((base + 2) * 2);
        }
    });

    it.each(deferredStrikes)('B1702 · $name non usa né consuma Potenza Stregonesca già armata', async ({ name, rank, base }) => {
        const c = character(rank * 2, { classId: getClassIdByName('Sorcerer')! });
        await open(c, name, rank);
        const bonus = getSorcerousPotencyModifier(c, rank)!;
        try {
            await act(async () => { setArmedModifier(bonus, true); });
            for (const [i, button] of windowButtons().entries()) {
                await click(button.el);
                expect(lastRoll().total).toBe(base * (i % 3 + 1));
                expect(getArmedModifiers().map(m => m.id)).toContain(bonus.id);
            }
        } finally {
            await act(async () => { clearArmedModifiers(); });
        }
    });

    it('B1702 · senza Colpo, Flame Wisp non usa né consuma un bonus armato', async () => {
        const c = character(4, { classId: getClassIdByName('Sorcerer')! });
        await open(c, 'Flame Wisp', 2);
        const bonus = { ...getSorcerousPotencyModifier(c, 2)!, id: 'test:bonus', castBound: false };
        try {
            await act(async () => { setArmedModifier(bonus, true); });
            await click(windowButtons()[0].el);
            expect(lastRoll().formula).toBe('1d4 fire');
            expect(getArmedModifiers().map(m => m.id)).toContain(bonus.id);
        } finally {
            await act(async () => { clearArmedModifiers(); });
        }
    });

    it.each(['it', 'en'])('%s · fallimento critico del rito, un solo pugno senza bonus del PG', async language => {
        const c = character(11, {
            buffs: [{ id: 'b', name: 'Buff', bonus: 3, type: 'status', selector: 'damage' }] as unknown as Character['buffs'],
            spellcasting: { ...createEmptyCharacter().spellcasting!, rituals: [spellOf('Phantasmal Custodians').id, spellOf('Rune Trap').id] },
        });
        await mount(<SpellsPanel character={c} onCharacterUpdate={() => undefined} />, language);
        const buttons = container.querySelectorAll('.ritual-facts button');
        expect(buttons).toHaveLength(1);
        expect(buttons[0].textContent).toContain(language === 'it' ? 'fallimento critico' : 'critical failure');
        await click(buttons[0]);
        expect(lastRoll().formula).toBe('1d6 force');
    });

    it('dalla bacchetta, Dardo Ardente di 4° tira per raggio e non somma i bersagli', async () => {
        const row = await wandRow('Blazing Bolt', 'Wizard');
        expect(cellTitle(row)).toContain('4d6 / 8d6 fuoco');
        await click(row.querySelector('[data-testid="item-spell-cast"]')!);
        expect(texts()).toHaveLength(6);
        await click(windowButtons()[3].el);
        expect(lastRoll().formula).toBe('8d6 fire');
    });

    it('Spiritual Secret unisce i tre tipi fisici diventati identici, ma conserva le tre forme distinte', async () => {
        const witch = (name: string) => character(13, {
            classId: getClassIdByName('Witch')!, castSpellshape: 'spiritual-secret', castSpellshapeSpell: spellshapeBindingKey(name, 'class'),
        });
        await open(witch('Spirit Object'), 'Spirit Object');
        expect(windowButtons().filter(b => !b.el.classList.contains('crit-btn'))).toHaveLength(1);
        expect(windowButtons()).toHaveLength(3);
        await click(windowButtons()[0].el);
        expect(lastRoll().formula).toBe('14d4 spirit');
        expect(rollData(witch('Threefold Limb'), 'Threefold Limb', 3, true).textRolls).toHaveLength(3);
        await open(witch('Threefold Limb'), 'Threefold Limb', 3, true);
        expect(windowButtons()).toHaveLength(9);
        for (const [i, form] of ['Ghiaccio', 'Acqua Liquida', 'Vapore'].entries()) {
            const button = windowButtons()[3 * i];
            expect(button.text).toContain(form);
            await click(button.el);
            expect(lastRoll().formula).toBe('6d6 spirit');
            expect(lastRoll().label).toContain(form);
        }
        expect(rollData(character(1), 'Spirit Object').textRolls?.map(r => r.damage)).toEqual(physical('2d4'));
        expect(rollData(character(13), 'Spirit Object').textRolls?.map(r => r.damage)).toEqual(physical('14d4'));
    });

    it('Telekinetic Rend ha già il tiro per tipo nel pannello Amp', () => {
        expect([1, 2, 3, 10].map(rank => getAmpNumerics('telekinetic-rend', 'standard', rank).map(n => n.value)))
            .toEqual([['1d6'], ['1d6'], ['2d6'], ['5d6']]);
    });

    it.each(['Telekinetic Rend', 'Rune Trap', 'Umbral Extraction', 'Reflective Scales', 'Control Sand', 'Ethereal Jaunt'])(
        '%s non riceve un nuovo tiro al grado del lancio', name => {
            for (const rank of [Math.max(1, spellOf(name).rank), 10]) {
                const data = rollData(character(rank * 2), name, rank);
                expect(data.damage).toBeUndefined();
                expect(data.textRolls).toBeUndefined();
            }
        },
    );
});

const WAND = 'Magic Wand (4th-Rank Spell)';
const withWand = (spellName: string, caster: 'Cleric' | 'Wizard'): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-wand-text', level: 10, classId: getClassIdByName(caster)!,
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', spellcastingType: 'prepared', keyAbility: caster === 'Cleric' ? 'wis' : 'int', tradition: caster === 'Cleric' ? 'divine' : 'arcane', knownSpells: [] },
        equipment: [{ id: getGear().find(g => g.name === WAND)!.id, instanceId: 'wand-1', name: WAND, bulk: 0, quantity: 1, wand: { spellId: spellOf(spellName).id } }],
    } as Character);
};
const wandRow = async (spellName: string, caster: 'Cleric' | 'Wizard' = 'Cleric') => {
    await mount(<SpellsPanel character={withWand(spellName, caster)} onCharacterUpdate={() => undefined} />);
    await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''))!);
    return container.querySelector('.item-granted-spells .spell-row')!;
};
// the cell draws the damage types as icons: the words are in its title, «Guarigione: …»
const cellTitle = (row: Element) => row.querySelector('.spell-row-damage')!.getAttribute('title');

describe('dalla bacchetta: cella con la formula e finestra dei dadi che si apre', () => {
    it('Faro Vitale: «4d10 / 4d8 / 4d6 / 4d4 vitalità» e quattro pulsanti dopo «Lancia»', async () => {
        const row = await wandRow('Vital Beacon');
        expect(cellTitle(row)).toBe('Guarigione: 4d10 / 4d8 / 4d6 / 4d4 vitalità');
        await click(row.querySelector('[data-testid="item-spell-cast"]')!);
        expect(texts()).toEqual(['Guarigione 1 (4d10)', 'Guarigione 2 (4d8)', 'Guarigione 3 (4d6)', 'Guarigione 4 (4d4)']);
    });

    it('un incantesimo di danno scritto solo nel testo (Assassino Fantasma) apre la finestra', async () => {
        const row = await wandRow('Phantasmal Killer', 'Wizard');
        await click(row.querySelector('[data-testid="item-spell-cast"]')!);
        expect(texts()).toHaveLength(3);
    });
});

describe('cella delle cure scritte solo nel testo (riga innata)', () => {
    it.each([
        ['Divinity Leech', 17, '6d6'],
        ["Scrounger's Glee", 15, '4d4'],
        ['Unblinking Flame Aura', 15, '24'],
        ['Vital Beacon', 9, '4d10 / 4d8 / 4d6 / 4d4 vitalità'],
    ])('%s al livello %i: %s, non «—»', async (name, level, cell) => {
        const base = createEmptyCharacter();
        await mount(<SpellsPanel character={character(level, {
            spellcasting: { ...base.spellcasting!, innateSpells: [{ spellId: spellOf(name).id, uses: 1, maxUses: 1, source: 'Test', sourceType: 'feat', tradition: 'occult' }] },
        })} onCharacterUpdate={() => undefined} />);
        expect(cellTitle(container.querySelector('.spell-row')!)).toBe(`Guarigione: ${cell}`);
    });
});
