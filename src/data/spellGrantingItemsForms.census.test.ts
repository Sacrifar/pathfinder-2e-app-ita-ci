/**
 * Censimento degli oggetti che nominano una forma di battaglia (guardia, fix-oggetti-forme): ogni oggetto del catalogo la cui
 * description cita una famiglia di `getBattleForms()` deve darla davvero nella linguetta Forma (utils/itemBattleForms.ts),
 * oppure stare in `EXCLUDED` con il suo motivo. Un oggetto nuovo nei dati fa diventare rosso questo file: va registrato in
 * spellGrantingItemsForms.ts (o letto dalla sua lista, se è un bastone) oppure escluso con il motivo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from './pf2e-loader';
import { getBattleForms } from './battleForms';
import { getClassIdByName } from './classMetadata';
import { getAllSpellGrantingItems, getSpellGrantingItem } from './spellGrantingItems';
import { FORM_SPELL_GRANTING_ITEMS } from './spellGrantingItemsForms';
import { readCast } from './itemSpells/activationText';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../utils/spellcastingInitializer';
import { STAFF_FORM_LIMITS, getItemFormGrants, itemGrantCovers } from '../utils/itemBattleForms';
import { getCatalogStaves, getStaffDefinition } from '../utils/staves';

const COMPANION = 'The form goes on the animal companion that wears it: the Form tab holds the character\'s own forms';
const OWN_MORPH = 'The rune gives its own morph effect (jaws or claws), it does not cast the spell it names';
const CATALYST = 'Catalyst spent while casting Animal Form from another source: it does not cast the spell';
const NOT_THE_SPELL = 'The text says «in animal form» about a creature the item turns into: no spell is cast on the character';

/** Chiusa: ogni voce è ancora citata dal censimento e non dà nessuna forma al personaggio */
const EXCLUDED: Record<string, string> = {
    'Collar of Inconspicuousness': COMPANION,
    'Fanged (Greater)': OWN_MORPH,
    'Fanged (Major)': OWN_MORPH,
    'Feral Linguist': CATALYST,
    'Feral Linguist (Greater)': CATALYST,
    'Pyrite Rat': NOT_THE_SPELL,
    'Wondrous Figurine (Golden Lions)': NOT_THE_SPELL,
    'Wondrous Figurine (Jade Serpent)': NOT_THE_SPELL,
    'Wondrous Figurine (Onyx Dog)': NOT_THE_SPELL,
    'Wondrous Figurine (Rubber Bear)': NOT_THE_SPELL,
};

const families = () => [...new Set(getBattleForms().map(f => f.family))];
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Incantesimi del registro per cui il testo dell'oggetto non scrive un rango */
const NO_RANK_IN_TEXT: string[] = [
    'Bloodhammer Reserve → Animal Form', 'Bloodhammer Reserve Select → Animal Form',
    'Curious Teardrop → Curse of Lost Time', 'Curious Teardrop → Ferrous Form',
    'Pistol of Wonder → Dinosaur Form', 'Robe of Stone → Elemental Form', 'Tea Fancies → Pest Form',
    "Wyrm's Wingspan → Dragon Wings", "Wyrm's Wingspan (Greater) → Dragon Form", "Wyrm's Wingspan (Greater) → Dragon Wings", "Wyrm's Wingspan (Major) → Dragon Wings",
];

const describedText = (id: string): string => {
    const found = [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()].find(i => i.id === id) as { rawDescription?: string; description?: string };
    return found.rawDescription || found.description || '';
};

function mentions(): Array<{ id: string; name: string; family: string }> {
    const patterns = families().map(f => [f, new RegExp(`(?<![A-Za-z])${escape(f)}(?![A-Za-z])`, 'i')] as const);
    const byId = new Map([...getGear(), ...getWeapons(), ...getArmor(), ...getShields()].map(i => [i.id, i as { id: string; name: string; rawDescription?: string; description?: string }]));
    return [...byId.values()].flatMap(item => {
        const text = item.rawDescription || item.description || '';
        return patterns.filter(([, re]) => re.test(text)).map(([family]) => ({ id: item.id, name: item.name, family }));
    });
}

/** Un druido e un chierico di livello 20 (primale, e divina per Devil Form del Hell Staff) con l'oggetto addosso, per ogni sua scelta */
const holders = (id: string, name: string): Character[] => {
    const values = getSpellGrantingItem(id)?.choices.map(c => c.value) ?? [''];
    return ['Druid', 'Cleric'].flatMap(className => values.map(value => {
        const item = { id, instanceId: `i-${id}`, name, bulk: 0, quantity: 1, invested: true, ...(value ? { spellGrant: { selectedChoice: value } } : {}) } as EquippedItem;
        // Un cuore incantato va applicato: a un'arma impugnata, che ogni cuore accetta
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const equipment = getSpellGrantingItem(id)?.affix
            ? [{ id: sword.id, instanceId: 'i-host', name: sword.name, bulk: 0, wielded: { hands: 1 } } as EquippedItem, { ...item, affixedTo: 'i-host' }]
            : [item];
        return recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 20, equipment } as Character));
    }));
};
const gives = (id: string, name: string, family: string) => holders(id, name).some(c => getItemFormGrants(c).some(g => g.family === family));

describe('censimento degli oggetti che nominano una forma di battaglia', () => {
    it('ogni oggetto dà la forma nella linguetta oppure è nella lista degli esclusi', () => {
        const found = mentions();
        // 64 oggetti ai dati 8.6.1 (lo stesso numero contando i file JSON): meno vuol dire che il censimento ha smesso di vedere qualcosa
        expect(new Set(found.map(m => m.id)).size).toBeGreaterThanOrEqual(64);
        const missing = found.filter(m => !EXCLUDED[m.name] && !gives(m.id, m.name, m.family)).map(m => `${m.name} → ${m.family}`);
        expect(missing).toEqual([]);
    });

    it('la lista degli esclusi è chiusa: ogni voce esiste ancora e non dà forme', () => {
        const found = mentions();
        expect(Object.keys(EXCLUDED).filter(name => !found.some(m => m.name === name))).toEqual([]);
        expect(found.filter(m => EXCLUDED[m.name] && gives(m.id, m.name, m.family)).map(m => m.name)).toEqual([]);
    });

    it('gli incantesimi di forma degli oggetti restano dell\'oggetto, con limiti che esistono nel catalogo', () => {
        const problems: string[] = [];
        for (const entry of getAllSpellGrantingItems()) {
            for (const choice of entry.choices) {
                const spell = choice.spellId ? getSpellById(choice.spellId) : undefined;
                const defs = getBattleForms().filter(f => f.family === spell?.name);
                if (defs.length === 0) continue;
                const where = `${entry.name} [${choice.value}]`;
                if (!entry.listOnly) problems.push(`${where}: senza listOnly l'incantesimo finisce tra quelli del personaggio`);
                const covered = defs.filter(def => itemGrantCovers({ family: def.family, variants: choice.form?.variants }, def));
                if (!covered.some(def => def.rank <= (choice.spellRank ?? spell!.rank))) problems.push(`${where}: nessuna forma al rango dell'oggetto`);
                for (const v of choice.form?.variants ?? []) if (!defs.some(d => d.variant === v)) problems.push(`${where}: variante ${v} assente`);
                for (const [flag, keys] of Object.entries(choice.form?.choices ?? {})) {
                    for (const key of keys) if (!covered.some(d => d.choices.some(c => c.flag === flag && c.options.some(o => o.key === key)))) problems.push(`${where}: opzione ${flag}=${key} assente`);
                }
            }
        }
        expect(problems).toEqual([]);
    });

    it('rango e frequenza di ogni oggetto del registro sono quelli della sua description', () => {
        const problems: string[] = [];
        const unstated: string[] = [];
        for (const entry of Object.values(FORM_SPELL_GRANTING_ITEMS)) {
            // tutte le scelte dell'oggetto (elemento, animale) lanciano gli stessi incantesimi, allo stesso rango
            const [main] = entry.choices;
            for (const spellId of [main.spellId!, ...(main.extraSpellIds ?? [])]) {
                const spell = getSpellById(spellId)!;
                const where = `${entry.name} → ${spell.name}`;
                const { rank, halfLevel, frequency } = readCast(describedText(entry.id), spell.name);
                if (rank === undefined) unstated.push(where);
                for (const choice of entry.choices) {
                    const registered = choice.spellRanks?.[spellId] ?? choice.spellRank;
                    // GM Core: «If no rank is listed … at its lowest rank»
                    if (registered !== (rank ?? spell.rank)) problems.push(`${where}: rango ${registered}, la description dice ${rank ?? `il minimo (${spell.rank})`}`);
                    // da metà livello solo l'incantesimo di cui il testo lo dice
                    if (spellId === main.spellId && !!choice.rankFromHalfLevel !== halfLevel) problems.push(`${where}: rango da metà livello ${!!choice.rankFromHalfLevel}, la description dice ${halfLevel}`);
                    // a consumable is used up: it has no frequency to read
                    const uses = choice.spellUses?.[spellId]?.frequency ?? entry.frequency;
                    if (!entry.consumed && uses !== frequency) problems.push(`${where}: frequenza ${uses}, la description dice ${frequency}`);
                }
            }
        }
        expect(problems).toEqual([]);
        // chiusa nei due sensi: un rango che smette di essere letto non passa come «il minimo»
        expect(unstated.sort()).toEqual([...NO_RANK_IN_TEXT].sort());
    });

    it('ogni nota di un bastone su una forma ha il suo limite', () => {
        const names = families();
        const unmapped = getCatalogStaves().flatMap(staff => (getStaffDefinition(staff.id)?.spells ?? [])
            .filter(s => s.qualifier && names.includes(s.spell.name) && !STAFF_FORM_LIMITS[s.qualifier])
            .map(s => `${staff.name}: ${s.spell.name} (${s.qualifier})`));
        expect(unmapped).toEqual([]);
    });
});
