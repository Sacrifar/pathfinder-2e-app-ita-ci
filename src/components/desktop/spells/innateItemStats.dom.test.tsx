// @vitest-environment happy-dom
/**
 * Un incantesimo che l'oggetto chiama «innato» usa i numeri degli innati, non quelli della classe. Player Core p. 298: «you're trained in the spell attack modifier
 * and spell DC statistics», esperto dal 12°, e il Carisma se la fonte non dice altro. Riga, finestra dei dadi e stampa scrivono lo stesso numero.
 * Words of Unraveling: «If you couldn't already cast occult spells, these spells use Intelligence as your spellcasting ability».
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { getArmor, getGear, getShields, getSpellById, getSpells, getWeapons } from '../../../data/pf2e-loader';
import { getSpellGrantingItem } from '../../../data/spellGrantingItems';
import { it as dictionary } from '../../../i18n/it';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types/character';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../../utils/customItems';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from '../../../utils/itemGrantedSpellList';
import { prepareStoredCharacter } from '../../../utils/prepareStoredCharacter';
import { buildSpellPageLines } from '../../../utils/printSpellPage';
import { getSpellPrintData } from '../../../utils/printSpells';
import { getInnateOwnStripRows, getItemRowStats } from '../../../utils/spellPanelStats';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../../../utils/spellcastingInitializer';
import { getSpellcastingStats } from '../../../utils/spellStats';
import { SpellsPanel } from '../SpellsPanel';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ATTACK = dictionary['stats.spellAttack'];
const DC = dictionary['stats.spellDC'];
const BROOCH = '4ObrlZ5GhCPA2E2s';
const LASH = 'kcelf6IHl3L9VXXg';
const item = (id: string, name: string): EquippedItem => ({ id, instanceId: id, name, bulk: 0, quantity: 1, invested: true, worn: true }) as unknown as EquippedItem;
const brooch = () => item(BROOCH, "Hunter's Brooch");
const pg = (cls: string, level: number, over: Partial<Character> = {}, scores: Partial<Character['abilityScores']> = {}): Character => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ...over } as Character);
    return { ...c, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores } };
};

let api: ReturnType<typeof useDiceRoller>;
let container: HTMLDivElement;
let root: Root | undefined;
const Probe = () => { api = useDiceRoller(); return null; };
async function itemsSection(character: Character): Promise<HTMLElement> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Probe />{createElement(SpellsPanel, { character, onCharacterUpdate: () => { /* fermo */ } })}</DiceRollerProvider></LanguageProvider>); });
    const innate = [...container.querySelectorAll<HTMLButtonElement>('.subtab-btn')].find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
    return container.querySelector<HTMLElement>('.item-granted-spells')!;
}
const spans = (el: Element) => [...el.querySelectorAll('span')].map(s => (s.textContent ?? '').replace(/\s+/g, ' ').trim());

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('Hunter\'s Brooch: Vitality Lash «as an innate divine spell»', () => {
    it.each([
        ['Fighter', 12, {}, 16, 26],
        ['Fighter', 11, {}, 13, 23],
        ['Wizard', 12, { int: 20 }, 16, 26],
        ['Wizard', 11, { int: 20 }, 15, 25],
        ['Wizard', 12, { int: 20, cha: 14 }, 18, 28],
    ] as const)('%s di %i°: riga, finestra dei dadi e stampa', async (cls, level, scores, attack, dc) => {
        const c = pg(cls, level, { equipment: [brooch()] }, scores);
        const section = await itemsSection(c);
        const row = section.querySelector<HTMLElement>('.spell-row')!;
        expect(spans(row)).toContain(`${ATTACK} +${attack}`);
        expect(spans(row)).toContain(`${DC} ${dc}`);
        expect(section.querySelector('.item-stats-strip'), 'i numeri di classe non si scrivono sopra una sezione di soli innati').toBeNull();
        await act(async () => { row.querySelector<HTMLButtonElement>('.spell-cast-btn')!.click(); });
        expect([api.pendingSpellData!.spellAttack, api.pendingSpellData!.spellDC]).toEqual([attack, dc]);
        const lines = buildSpellPageLines(getSpellPrintData(c), 'it');
        expect(lines.filter(l => l.kind === 'item-stats')).toEqual([expect.objectContaining({ attack, dc })]);
    });

    it('il danno che dipende dalla caratteristica segue il Carisma; tolto l\'investimento la riga sparisce, riaprendo resta', () => {
        const c = pg('Wizard', 12, { equipment: [brooch()] }, { int: 20, cha: 14 });
        expect(getItemRowStats(c, BROOCH, LASH)).toMatchObject({ keyAbility: 'cha', keyMod: 2 });
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
        expect(getItemRowStats({ ...reopened, abilityScores: c.abilityScores }, BROOCH, LASH)).toMatchObject({ attack: 18, dc: 28 });
        expect(getItemGrantedSpellEntries({ ...c, equipment: [{ ...brooch(), invested: false }] })).toEqual([]);
    });
});

describe('finestra di dettaglio di una riga innata', () => {
    it('il danno pari al modificatore di caratteristica usa il Carisma della riga, non l\'Intelligenza della classe', async () => {
        const dust = getSpells().find(s => s.name === 'Ancient Dust')!;
        const amulet = {
            ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Amuleto della Polvere', grantedSpells: [{ spellId: dust.id, frequency: 'once-per-day', tradition: 'occult' }] }),
            invested: true, worn: true,
        } as EquippedItem;
        await itemsSection(pg('Wizard', 12, { equipment: [amulet] }, { int: 20, cha: 14 }));
        const row = [...container.querySelectorAll<HTMLElement>('.spell-row')].find(r => r.textContent?.includes('Amuleto della Polvere'))!;
        expect(spans(row).some(s => s.startsWith('2d6+2 ')), row.textContent ?? '').toBe(true);
        await act(async () => { row.click(); });
        expect(container.querySelector('.detail-stat-box .damage-text')?.textContent).toMatch(/\+2\b/);
        expect(container.querySelector('.detail-stat-box .damage-text')?.textContent).not.toMatch(/\+5\b/);
    });
});

describe('la regola è il testo dell\'oggetto', () => {
    type Raw = { id: string; name: string; rawDescription?: string };
    const catalog = [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()] as Raw[];
    /** Le righe «oggetto → incantesimo» che la scheda può mostrare, con i numeri degli innati oppure no */
    const rows = catalog.flatMap(i => (getSpellGrantingItem(i.id)?.choices ?? [])
        .flatMap(choice => [choice.spellId, ...(choice.extraSpellIds ?? [])].filter((id): id is string => !!id)).map(spellId => ({ i, spellId })));
    const c = () => pg('Wizard', 12, {}, { int: 20 });
    const caster = c();
    const isInnate = (itemId: string, spellId: string) => getItemRowStats(caster, itemId, spellId)?.keyAbility === 'cha';

    it('L3.3–4: Desiderio usa il Carisma del mago, il Globo mantiene la CD stampata', async () => {
        const blade = { ...item('C3vAFRWoeGbMQTAH', 'Luck Blade (Wishing)'), wielded: { hands: 1 as const } };
        const orb = { ...item('L8OButuVM3PFxgrZ', 'Orb of Dragonkind'), spellGrant: { selectedChoice: 'black' } };
        const section = await itemsSection(pg('Wizard', 12, { equipment: [blade, orb] }, { int: 20, cha: 14 }));
        const row = (name: string) => [...section.querySelectorAll('.spell-row')].find(r => r.textContent?.includes(name))!;
        expect(spans(row('Oscurità'))).toContain(`${DC} 40`);
        expect(spans(row('Desiderio'))).toEqual(expect.arrayContaining([`${ATTACK} +18`, `${DC} 28`]));
    });

    it('L3.5: il Patto e Axuma mostrano due lanci di Paura anche sulla scheda stampata', async () => {
        const pact = { ...item('fzScFR5aAl0YhtDd', 'Pact of the Herald and Host'), spellGrant: { selectedChoice: 'occult' } };
        const character = pg('Fighter', 12, { equipment: [pact], feats: [{
            featId: 'CxTtzIPni048jK3U', level: 11, source: 'class', slotType: 'class', customSlot: true, choiceMap: { rank1: 'fear' },
        }] });
        await itemsSection(character);
        expect([...container.querySelectorAll('.spell-row')].filter(r => r.textContent?.includes('Paura'))).toHaveLength(2);
        const [grant] = getItemGrantedSpellEntries(character);
        const spent = spendItemGrantedSpell(character, grant.castItemKey!, grant.spellId);
        const printed = getSpellPrintData(prepareStoredCharacter(JSON.parse(JSON.stringify(spent))));
        expect(printed.itemSpells).toMatchObject([{ spell: { name: 'Fear' }, left: 0, maxCasts: 1 }]);
        expect(printed.innate.rows).toMatchObject([{ spell: { name: 'Fear' }, displayUses: 1, displayMax: 1 }]);
    });

    it('nessun oggetto senza la parola «innate» cambia numeri', () => {
        expect(rows.filter(({ i, spellId }) => !/innate/i.test(i.rawDescription ?? '') && isInnate(i.id, spellId)).map(({ i }) => i.name)).toEqual([]);
    });

    it('gli oggetti che chiamano innato il loro incantesimo, e solo quell\'incantesimo', () => {
        const innate = new Map<string, string[]>();
        for (const { i, spellId } of rows) if (isInnate(i.id, spellId)) innate.set(i.name, [...new Set([...(innate.get(i.name) ?? []), getSpellById(spellId)!.name])]);
        // CD stampata prioritaria per Dragonclaw Scutcheon (35) e Orb of Dragonkind (40). Blackaxe («you can use any of your
        // innate spells through the link») e Amaranthine Pavise («saving throws against the innate spells … of demons»), dove la parola non parla del loro incantesimo
        const named = rows.filter(({ i }) => /innate/i.test(i.rawDescription ?? '')).map(({ i }) => i.name);
        expect([...new Set(named)].filter(name => !innate.has(name)).sort()).toEqual(['Amaranthine Pavise', 'Blackaxe', 'Dragonclaw Scutcheon', 'Orb of Dragonkind']);
        expect(Object.fromEntries([...innate].sort(([a], [b]) => a.localeCompare(b)))).toEqual({
            'Aeon Stone (Agate Ellipsoid)': ['Augury'],
            'Aeon Stone (Clear Quartz Octagon)': ['Mending'],
            'Aeon Stone (Crescent)': ['Forbidding Ward'],
            'Aeon Stone (Cymophane Cabochon)': ['See the Unseen'],
            'Aeon Stone (Delaying)': ['Heal'],
            'Aeon Stone (Dusty Rose Prism)': ['Shield'],
            'Aeon Stone (Envisioning)': ['Translate'],
            'Aeon Stone (Formulating)': ['Phantasmal Minion'],
            'Aeon Stone (Gold Nodule)': ['Translate'],
            'Aeon Stone (Lavender and Green Ellipsoid)': ['Detect Magic', 'Read Aura'],
            'Aeon Stone (Nourishing)': ['Air Bubble'],
            'Aeon Stone (Pale Lavender Ellipsoid)': ['Read Aura'],
            'Aeon Stone (Pink Rhomboid)': ['Stabilize'],
            'Aeon Stone (Polished Pebble)': ['Grease'],
            'Aeon Stone (Preserving)': ['Stabilize'],
            'Aeon Stone (Repairing)': ['Mending'],
            'Aeon Stone (Smoothing)': ['Guidance'],
            'Aeon Stone (Sprouting)': ['Tangle Vine'],
            'Amulet of the Hellcat': ['Light'],
            "Charlatan's Gloves": ['Telekinetic Hand'],
            "Charlatan's Gloves (Greater)": ['Telekinetic Hand'],
            'Cloak of Elvenkind': ['Ghost Sound'],
            'Cloak of Elvenkind (Greater)': ['Ghost Sound'],
            'Cloak of Illusions': ['Figment'],
            'Cloak of Illusions (Greater)': ['Figment'],
            'Crown of the Master': ['Figment'],
            'Crown of the Master (Greater)': ['Figment'],
            'Crushing Bough Bracers': ['Timber'],
            'Elder Seed': ['Enlarge', 'Speak with Animals', 'Speak with Plants', 'Web'],
            'Elemental Wayfinder (Air)': ['Gentle Landing'],
            "Hunter's Brooch": ['Vitality Lash'],
            'Luck Blade (Wishing)': ['Wish'],
            "Mage's Hat": ['Prestidigitation'],
            "Mage's Hat (Greater)": ['Prestidigitation'],
            "Magical Medal (Griffon's Heart)": ['Forbidding Ward'],
            "Messenger's Ring": ['Message'],
            "Messenger's Ring (Greater)": ['Message'],
            'Nosoi Charm': ['Sending'],
            'Nosoi Charm (Greater)': ['Sending'],
            'Pact of the Herald and Host': ['Fear'],
            'Passage Charm': ['Darkness'],
            'Pendant of the Occult': ['Guidance'],
            'Pendant of the Occult (Greater)': ['Guidance'],
            'Phoenix Cinder': ['Ignition'],
            'Ring of Minor Arcana': ['Detect Magic', 'Telekinetic Hand', 'Prestidigitation'],
            'Ring of Sigils': ['Sigil'],
            'Ring of Sigils (Greater)': ['Sigil'],
            "Taljjae's Mask (The Grandmother)": ['Heal', 'Breath of Life'],
            "Taljjae's Mask (The Hermit)": ['Spirit Blast', 'Flame Strike'],
            "Taljjae's Mask (The Wanderer)": ['Air Walk', 'Unfettered Movement'],
            "Watcher's Armband": ['Ring of Truth'],
        });
    });

    it('un\'attivazione dello stesso oggetto tiene i numeri di chi lancia; un numero stampato resta quello', () => {
        const animalMessenger = 'yhz9fF69uwRhnHix', dominate = '4DaHIgtMBTyxebY3';
        expect(getItemRowStats(c(), 'HAtj6AGCIZHpD7Nl', animalMessenger)).toBeUndefined();
        const crown = getSpellGrantingItem('StxHhiQ0FRWxJol6')!;
        const printed = Object.keys(crown.printedStats!.dc as Record<string, number>)[0] ?? dominate;
        expect(getItemRowStats(c(), 'StxHhiQ0FRWxJol6', printed)).toMatchObject({ dc: 30 });
    });
});

describe.each(['words-of-unraveling', 'JgidFws6bOoGQcti'])('Words of Unraveling (%s)', id => {
    const feats = [
        { featId: 'eldritch-researcher-dedication', level: 2, source: 'archetype' },
        { featId: id, level: 12, source: 'archetype' },
    ] as unknown as Character['feats'];
    const curses = (c: Character) => c.spellcasting!.innateSpells!.filter(s => s.sourceKey === 'JgidFws6bOoGQcti');
    const numbers = (c: Character) => curses(c).map(s => getSpellcastingStats(c, { kind: 'innate', keyAbility: s.keyAbility, tradition: s.tradition })).map(s => [s.spellAttack, s.spellDC]);

    it('Guerriero di 12° con Int +4 e Car +0: +20 e CD 30, nella striscia sua; anche dopo giù e su di livello', () => {
        const c = pg('Fighter', 12, { feats }, { int: 18 });
        expect(numbers(c)).toEqual(Array(3).fill([20, 30]));
        expect(getInnateOwnStripRows(c, curses(c)).map(r => [r.tradition, r.stats.spellAttack, r.stats.spellDC])).toEqual([['occult', 20, 30]]);
        const down = recalculateCharacter({ ...c, level: 1 });
        expect(curses(down)).toEqual([]);
        const up = recalculateCharacter({ ...down, level: 12 });
        expect(numbers({ ...up, abilityScores: c.abilityScores })).toEqual(Array(3).fill([20, 30]));
    });

    it('chi lancia già incantesimi occulti (Bardo) tiene il Carisma', () => {
        const bard = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 12, feats } as Character);
        const c = recalculateCharacter(updateSpellSlotsForLevel(bard));
        expect(c.spellcasting!.tradition).toBe('occult');
        expect(numbers({ ...c, abilityScores: { ...c.abilityScores, int: 10, cha: 18 } })).toEqual(Array(3).fill([20, 30]));
    });
});
