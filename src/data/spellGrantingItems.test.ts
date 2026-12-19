import { describe, it, expect } from 'vitest';
import { pickLocalized, SPELL_GRANTING_ITEMS } from './spellGrantingItems';
import { getSpells, getSpellById } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { getContentNameIt } from './translations';
import attenuator from './pf2e/equipment/gate-attenuator.json';
import greater from './pf2e/equipment/gate-attenuator-greater.json';
import major from './pf2e/equipment/gate-attenuator-major.json';
import { getItemGrantedSpellEntries } from '../utils/itemGrantedSpellList';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';

describe('pickLocalized', () => {
    it('EN usa sempre l\'inglese', () => {
        expect(pickLocalized('en', 'Element', 'Elemento')).toBe('Element');
    });
    it('IT usa l\'italiano con fallback inglese', () => {
        expect(pickLocalized('it', 'Element', undefined)).toBe('Element');
        expect(pickLocalized('it', 'Element', 'Elemento')).toBe('Elemento');
    });
});

const GREATER = 'RC3axCXEWwiSEEUl';
const MAJOR = 'Nd6h6E5HfsIXu0Rn';
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const wearing = (id: string, element: string, spellcasting: object = {}): Character => ({
    ...createEmptyCharacter(), level: 20,
    equipment: [{ id, name: 'x', quantity: 1, invested: true, spellGrant: { selectedChoice: element } }],
    spellcasting: { ...createEmptyCharacter().spellcasting, ...spellcasting },
}) as unknown as Character;
const known = (c: Character) => c.spellcasting?.knownSpells ?? [];

describe('Gate Attenuator', () => {
    it('usa lo stesso nome italiano di equipment.it.json', () => {
        const names = Object.values(SPELL_GRANTING_ITEMS).filter(i => i.name.startsWith('Gate Attenuator'));
        expect(names.length).toBeGreaterThan(0);
        for (const n of names) expect(n.nameIt).toMatch(/^Attenuatore del Portale/);
    });

    // Rage of Elements p. 224: ogni elemento lancia l'incantesimo scritto nella description dell'oggetto
    it.each([
        ['ioiMUDqv85BI4shY', 'Gate Attenuator', 1, 7, 17],
        [GREATER, 'Gate Attenuator (Greater)', 5, 18, 28],
        [MAJOR, 'Gate Attenuator (Major)', 8, 27, 37],
    ] as const)('%s %s: per ogni elemento l\'incantesimo, il rango e i numeri della description', (id, name, rank, attack, dc) => {
        const raw = [attenuator, greater, major].find(j => j._id === id)!;
        expect(raw.name).toBe(name);
        const written = [...raw.system.description.value.matchAll(/<strong>(air|earth|fire|metal|water|wood)<\/strong>\s*@UUID\[[^\]]*\.Item\.([^\]]+)\]/g)].map(m => [m[1], spellId(m[2])]);
        expect(written).toHaveLength(6);
        const def = SPELL_GRANTING_ITEMS[id];
        expect(def?.choices.map(c => [c.value, c.spellId])).toEqual(written);
        expect(def.choices.map(c => c.spellRank)).toEqual(written.map(() => rank));
        expect(def.printedStats).toEqual({ attack, dc, impulseForMatchingElement: true });
    });

    it('la nota italiana di ogni elemento nomina l\'incantesimo come lo chiama l\'app', async () => {
        await loadContentTranslations();
        const wrong: string[] = [];
        for (const id of ['ioiMUDqv85BI4shY', GREATER, MAJOR]) {
            for (const c of SPELL_GRANTING_ITEMS[id].choices) {
                const name = getContentNameIt('spell', getSpellById(c.spellId!)!.name)!;
                const written = /^Lancia (.+) \(rango \d+\)$/.exec(c.descriptionIt!)?.[1];
                if (written !== name) wrong.push(`${written} → ${name}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it('superiore su Terra salvato con Pressure Zone: dopo il ricalcolo ha Sand Form', () => {
        const old = [spellId('Pressure Zone')];
        const after = recalculateCharacter(wearing(GREATER, 'earth', { knownSpells: old, itemGrantedSpells: old }));
        expect(known(after)).toContain(spellId('Sand Form'));
        expect(known(after)).not.toContain(spellId('Pressure Zone'));
    });

    // Incantesimi che nessun salvataggio vecchio ha ricevuto dall'oggetto: se li si conosce, sono imparati a mano
    it.each([[MAJOR, 'Earthquake'], [MAJOR, 'Whirlwind'], [GREATER, 'Sand Form']])('%s: %s imparato a mano resta con l\'oggetto in inventario', (id, name) => {
        const after = recalculateCharacter(wearing(id, 'fire', { knownSpells: [spellId(name)] }));
        expect(known(after)).toContain(spellId(name));
    });
});

// Il ripiego «oggetto in inventario» serve solo ai salvataggi nati prima di itemGrantedSpells (revisione #380)
describe('pulizia dei salvataggi vecchi', () => {
    const ATTENUATOR = 'ioiMUDqv85BI4shY';
    const unworn = (c: Character): Character => ({ ...c, equipment: c.equipment.map(e => ({ ...e, invested: false })) });

    it.each([['non investito', unworn], ['attunato a un altro elemento', (c: Character) => c]] as const)('un incantesimo imparato a mano resta ricalcolo dopo ricalcolo, oggetto %s', (_label, state) => {
        const first = recalculateCharacter(state(wearing(ATTENUATOR, 'fire')));
        const learned = { ...first, spellcasting: { ...first.spellcasting!, knownSpells: [...known(first), spellId('Snowball')] } };
        expect(known(recalculateCharacter(recalculateCharacter(learned)))).toContain(spellId('Snowball'));
    });

    it('un salvataggio senza il campo fa ancora la pulizia, e scrive il campo', () => {
        const old = unworn(wearing(ATTENUATOR, 'water', { knownSpells: [spellId('Snowball')] }));
        expect(old.spellcasting).not.toHaveProperty('itemGrantedSpells');
        const after = recalculateCharacter(old);
        expect(known(after)).not.toContain(spellId('Snowball'));
        expect(after.spellcasting?.itemGrantedSpells).toEqual([]);
    });
});

describe('rango degli incantesimi concessi', () => {
    const ranksOf = (id: string, choice?: string) => Object.fromEntries(getItemGrantedSpellEntries({
        equipment: [{ id, name: 'x', quantity: 1, invested: true, ...(choice ? { spellGrant: { selectedChoice: choice } } : {}) }],
    } as unknown as Character).map(e => [getSpellById(e.spellId)!.name, e.rank]));

    it('Cappello del Trovatore: Hypnotize 3, Prismatic Spray 7', () => {
        expect(ranksOf('h7OCAvvnUnCIM9Aj')).toEqual({ Hypnotize: 3, 'Prismatic Spray': 7 });
    });

    it('Primeval Mistletoe: One with Plants resta di rango 2 (anche nel superiore, che alza solo Anoint al 6)', () => {
        expect(ranksOf('J5MqY1P3JWrezcQX')).toEqual({ 'Runic Weapon': 1, 'Runic Body': 1, 'One with Plants': 2 });
        // il superiore ha in più «Cultivate»: Campo di Vita, al suo rango (6)
        expect(ranksOf('HZDkF6MlNQ6yYobD')).toEqual({ 'Runic Weapon': 6, 'Runic Body': 6, 'One with Plants': 2, 'Field of Life': 6 });
    });

    it('nessun oggetto concede un incantesimo sotto il suo rango base', () => {
        const low: string[] = [];
        for (const item of Object.values(SPELL_GRANTING_ITEMS)) {
            for (const c of item.choices) {
                for (const e of getItemGrantedSpellEntries({ equipment: [{ id: item.id, name: 'x', quantity: 1, invested: true, spellGrant: { selectedChoice: c.value } }] } as unknown as Character)) {
                    const base = getSpellById(e.spellId)?.rank;
                    if (base === undefined || (base > 0 && (e.rank ?? 0) < base)) low.push(`${item.name} ${c.value}: ${getSpellById(e.spellId)?.name ?? e.spellId} ${e.rank} < ${base}`);
                }
            }
        }
        expect(low).toEqual([]);
    });
});
