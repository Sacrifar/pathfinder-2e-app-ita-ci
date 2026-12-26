/**
 * Lotto K1 (D1, D5): test di caratterizzazione del danno del Colpo.
 * Per ogni fixture QA (scripts/qa/fixtures) e per alcuni personaggi costruiti a mano salva, Colpo per Colpo, la carta (`getStrikeLine`),
 * il dettaglio (`calculateDamageBreakdown`) e la formula tirata (`buildWeaponStrikeViews`). Il refactoring dell'assemblaggio del danno non deve
 * cambiare nessun numero: l'istantanea (`__snapshots__/strikeDamage.json`) cambia solo per i difetti dichiarati (D1 bombe, D5 riga dei malus),
 * e in quel caso il test dei difetti sotto, rosso prima del fix, spiega la differenza.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../data/i18n';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import type { Buff } from '../types/character';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { calculateDamageBreakdown } from './damageBreakdown';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const FIXTURES = path.resolve(__dirname, '../../scripts/qa/fixtures');

function loadFixture(file: string): Character | null {
    try {
        const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
        const one = Array.isArray(raw) ? raw[0] : raw;
        if (!one || typeof one !== 'object' || !('abilityScores' in one || 'classId' in one)) return null;
        return prepareStoredCharacter(one);
    } catch {
        return null;
    }
}

/** Tutto ciò che il danno di un Colpo mostra, in una forma stabile da confrontare. */
function strikeSnapshot(character: Character) {
    const out: Record<string, unknown> = {};
    const weapons = getWeapons();
    const items = getEquippedStrikeItems(character, weapons);
    items.forEach((item, i) => {
        const key = `${i}:${item.id}`;
        try {
            const line = getStrikeLine(character, item, { language: 'en', t: k => k });
            const breakdown = calculateDamageBreakdown(character, item.weaponData, item.isTwoHanded, item as unknown as EquippedItem);
            const views = buildWeaponStrikeViews(character, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '');
            const pick = (v: typeof views.view | undefined) => v && ({
                damage: v.damage, diceGroupTypes: v.diceGroupTypes, extraTypedDice: v.extraTypedDice, extraTypedDamage: v.extraTypedDamage, labelTypedDamage: v.labelTypedDamage,
            });
            out[key] = { card: line.damageText, breakdown, view: pick(views.view), thrown: pick(views.thrown) };
        } catch (e) {
            out[key] = { error: String((e as Error).message) };
        }
    });
    return out;
}

const buff = (id: string, selector: Buff['selector'], type: Buff['type'], bonus: number): Buff => ({ id, name: id, selector, type, bonus } as Buff);
const w = (name: string) => getWeapons().find(x => x.name === name)!;
const entry = (name: string, runes: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): EquippedItem => {
    const weapon = w(name);
    return { id: weapon.id, instanceId: `i-${weapon.id}`, name: weapon.name, quantity: 1, wielded: true, runes, ...extra } as unknown as EquippedItem;
};
const base = (patch: Partial<Character>): Character => ({
    ...createEmptyCharacter(), level: 8, abilityScores: { str: 18, dex: 14, con: 12, int: 10, wis: 10, cha: 10 }, ...patch,
} as Character);

const synthetic: Record<string, () => Character> = {
    'rune-striking-property': () => base({ equipment: [entry('Longsword', { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming', 'frost', 'holy'] })] }),
    'buff-status-circostanza': () => base({ buffs: [buff('a', 'damage', 'status', 2), buff('b', 'damage', 'circumstance', 1), buff('c', 'damage', 'item', 1)], equipment: [entry('Longsword'), entry('Shortbow')] }),
    'condizione-indebolito': () => base({ conditions: [{ id: 'enfeebled', value: 2 }], equipment: [entry('Longsword'), entry('Javelin'), entry('Shortbow')] }),
    'condizione-indebolito-e-buff': () => base({ conditions: [{ id: 'enfeebled', value: 2 }], buffs: [buff('a', 'damage', 'status', -1)], equipment: [entry('Longsword')] }),
    'bomba-piatta': () => base({ equipment: [entry('Acid Flask (Lesser)')] }),
    'bomba-piatta-bonus-manuale': () => base({ equipment: [entry('Acid Flask (Lesser)', {}, { customization: { bonusDamage: 3 } })] }),
    'personalizzazione-extra': () => base({
        equipment: [entry('Longsword', {}, { customization: { bonusDamage: 2, extraDamage: [{ amount: '1d6', damageType: 'fire' }, { amount: '3', damageType: 'slashing' }, { amount: '2', damageType: 'precision' }, { amount: '4', damageType: 'cold' }] } })],
    }),
    'bomba-piatta-extra-dadi': () => base({
        equipment: [entry('Acid Flask (Lesser)', {}, { customization: { extraDamage: [{ amount: '1d6', damageType: 'fire' }, { amount: '2', damageType: 'acid' }] } })],
    }),
    'ascia-signori-nanici-orco': () => axeOrc(),
    'senz-armi': () => base({}),
};

/** Orco con l'Ascia dei Signori Nanici in mano: l'Indebolito 4 è una condizione derivata, mai salvata. */
function axeOrc(): Character {
    const orc = ancestries.find(a => a.name === 'Orc' || a.name === 'Half-Orc')!;
    const axe = w('Axe of the Dwarven Lords') ?? getGear().find(g => g.name === 'Axe of the Dwarven Lords')!;
    return base({ ancestryId: orc.id, equipment: [{ id: axe.id, instanceId: 'ascia', name: axe.name, quantity: 1, bulk: 0, worn: true, invested: true, wielded: { hands: 1 } } as unknown as EquippedItem] });
}

describe('lotto K1 · D1: la bomba a danno piatto riceve i dadi extra sulla carta (rosso prima del fix)', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('Acid Flask con extra 1d6 fuoco + 2 acido: la carta mostra gli stessi dadi e lo stesso piatto della finestra', () => {
        const c = synthetic['bomba-piatta-extra-dadi']();
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === w('Acid Flask (Lesser)').id)!;
        const card = getStrikeLine(c, item, { language: 'en', t: k => k }).damageText;
        const window = buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '').view.damage;
        expect(window).toBe('1+1d6+2');
        expect(card).toBe('1+2 acid +1d6 fire');
        expect((card.match(/\d+d\d+/g) ?? []).sort()).toEqual((window.match(/\d+d\d+/g) ?? []).sort());
    });
});

describe('lotto K1 · bomba con bonus manuale (rosso prima del fix)', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('Acid Flask con +3 manuale: carta e finestra lo contano', () => {
        const c = synthetic['bomba-piatta-bonus-manuale']();
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === w('Acid Flask (Lesser)').id)!;
        const card = getStrikeLine(c, item, { language: 'en', t: k => k }).damageText;
        const window = buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '').view.damage;
        expect(window.replace(/\s/g, '')).toBe('1+3');
        expect(card).toBe('1+3 acid');
        expect(calculateDamageBreakdown(c, item.weaponData, item.isTwoHanded, item as unknown as EquippedItem).total).toBe('1+3');
    });
});

describe('lotto K1 · D5: il dettaglio usa le condizioni effettive', () => {
    it('Indebolito 4 derivato dall\'Ascia dei Signori Nanici: una sola riga «Penalità» da −4, e il totale è quello della finestra', () => {
        const c = axeOrc();
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === w('Axe of the Dwarven Lords').id)!;
        const b = calculateDamageBreakdown(c, item.weaponData, item.isTwoHanded, item as unknown as EquippedItem);
        expect(b.buffs.map(x => [x.labelIt, x.value])).toEqual([['Penalità', '-4']]);
        const window = buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '').view.damage;
        expect(b.total.replace(/\s/g, '')).toBe(window.replace(/\s/g, ''));
    });
});

describe('lotto K1: caratterizzazione del danno del Colpo', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('istantanea di tutte le fixture QA e dei personaggi costruiti', async () => {
        const all: Record<string, unknown> = {};
        for (const file of fs.readdirSync(FIXTURES).filter(f => f.endsWith('.json')).sort()) {
            const c = loadFixture(file);
            if (c) all[`fixture:${file}`] = strikeSnapshot(c);
        }
        for (const [name, make] of Object.entries(synthetic)) all[`synthetic:${name}`] = strikeSnapshot(make());
        await expect(JSON.stringify(all, null, 1)).toMatchFileSnapshot('./__snapshots__/strikeDamage.json');
    });
});
