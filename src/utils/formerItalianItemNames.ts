import { LOT_5_FORMER_NAMES } from './formerItalianItemNamesLot5';

/**
 * Italian catalog names that have changed since a sheet could save them (a crafting project and the Inventor's armor boost save the item's
 * NAME, in the interface language of that day), each with the item's English name, which never changes. A former name may point at two items
 * («Flagello» was both Bane and Flail). Some former names are today's name of ANOTHER item («Falcione» was the Falchion, today it is the Glaive).
 */
export const FORMER_ITALIAN_ITEM_NAMES: ReadonlyMap<string, readonly string[]> = (() => {
    const names = new Map<string, string[]>();
    const add = (former: string, english: string) => names.set(former, [...(names.get(former) ?? []), english]);
    for (const [former, english] of [
        // Material grades (B1559)
        ['Sfera in Lega (Squisita Alta Qualità)', 'Alloy Orb (Exquisite High-Grade)'],
        ['Sfera in Lega (Squisita Qualità Standard)', 'Alloy Orb (Exquisite Standard-Grade)'],
        ['Sfera in Lega (Alta Qualità)', 'Alloy Orb (High-Grade)'],
        ['Sfera in Lega (Bassa Qualità)', 'Alloy Orb (Low-Grade)'],
        ['Sfera in Lega (Qualità Standard)', 'Alloy Orb (Standard-Grade)'],
        ['Cotta di Maglia Elfica (Alta Qualità)', 'Elven Chain (High-Grade)'],
        ['Cotta di Maglia Elfica (Qualità Standard)', 'Elven Chain (Standard-Grade)'],
        ['Ferro da Cialde (Mitral di Alta Qualità)', 'Waffle Iron (High-grade Mithral)'],
        // Runes (C13)
        ['Colpo Potente Mitico', 'Mythic Striking'],
        ['Resiliente Mitico', 'Mythic Resilient'],
        ["Potenziamento dell'Arma Mitico", 'Mythic Weapon Potency'],
        ["Potenziamento dell'Armatura Mitico", 'Mythic Armor Potency'],
        // Official names, batches 1-3a (docs/report/nomi-lotto3a.md)
        ['Fioretto', 'Rapier'],
        ['Pistola Fioretto', 'Rapier Pistol'],
        ['Munizioni (Pistola Fioretto)', 'Rounds (Rapier Pistol)'],
        ['Fioretto Brillante', 'Brilliant Rapier'],
        ["Fioretto d'oro con ametiste", 'Gold rapier with amethysts'],
        ['Veste della Stirpe', 'Bloodline Robe'],
        ['Sigillo del Domatore', "Beastmaster's Sigil"],
        ['Ricordo Fortunato', 'Lucky Keepsake'],
        ['Cascata del Sacerdote Guerriero', "Warpriest's Cascade"],
        ['Confabulatore', 'Confabulator'],
        ['Stendardo Velocizzato', 'Quickened Standard'],
        // Traits and character terms (batch 3b, docs/report/nomi-lotto3b.md); the ranks are in `RANK_WORD`
        ['Libro Ganjay (Ingombro 1)', 'Ganjay Book (1 bulk book)'],
        ['Libro Ganjay (Ingombro L)', 'Ganjay Book (Light bulk book)'],
        ['Grimorio (Vuoto)', 'Spellbook (Blank)'],
        ["Grimorio dell'Incantesimo Ridondante", 'Spellbook of Redundant Enchantment'],
        ['Polline Primordiale', 'Primal Pollen'],
        ['Portapergamene Primordiale della Semplicità', 'Primal Scroll Case of Simplicity'],
        ['Simbolo Primordiale', 'Primal Symbol'],
        ['Attrezzi da Ladro (Grimaldelli Occultabili)', "Thieves' Tools (Concealable Picks)"],
        ['Attrezzi da Ladro (Occultabili)', "Thieves' Tools (Concealable)"],
        ['Empio', 'Unholy'],
        ['Abilità Empia', 'Unholy Skill'],
        ['Acqua Empia', 'Unholy Water'],
        ['Piastre Empie', 'Unholy Plate'],
        // Found by comparing the whole catalog with the git history (docs/report/nomi-ricerca.md)
        ['Carapace di Surki Corazzato', 'Hardshell Surki Carapace'],
        ['Gettone Piuma (Forziere) (Munizioni)', 'Feather Token (Chest) (Ammunition)'],
        ['Gettone Piuma (Scala) (Munizioni)', 'Feather Token (Ladder) (Ammunition)'],
        ['Tatuaggio Protettivo (Diavolo)', 'Warding Tattoo (Fiend)'],
    ]) add(former, english);
    for (const line of LOT_5_FORMER_NAMES.trim().split('\n')) {
        const [former, english] = line.split('|');
        add(former, english);
    }
    return names;
})();

/** «Bacchetta Arborea (Rango 2)», «Pergamena di Incantesimo di 3° rango»: about 200 wands and scrolls, now «Grado / grado» */
const RANK_WORD = /(?<!\p{L})([Rr])ango(?!\p{L})/gu;

/** «Pozione Curativa (Minore)» → its name and its grade */
const GRADED_NAME = /^(.*\S) (\([^()]*\))$/;

let formerByEnglish: Map<string, string[]> | undefined;

/** The Italian names an item had before, for the search: the same table and rules as `findItemBySavedName`, read the other way round. */
export function formerItalianNamesOfItem({ name, nameIt }: { name: string; nameIt?: string }): readonly string[] {
    if (!formerByEnglish) {
        formerByEnglish = new Map();
        for (const [former, english] of FORMER_ITALIAN_ITEM_NAMES) {
            for (const item of english) formerByEnglish.set(item, [...(formerByEnglish.get(item) ?? []), former]);
        }
    }
    const names = [...(formerByEnglish.get(name) ?? [])];
    const base = GRADED_NAME.exec(name)?.[1];
    const grade = nameIt && GRADED_NAME.exec(nameIt)?.[2];
    if (base && grade) names.push(...(formerByEnglish.get(base) ?? []).filter(former => !former.endsWith(')')).map(former => `${former} ${grade}`));
    if (nameIt && /\brank\b/i.test(name)) {
        const former = nameIt.replace(/(?<!\p{L})([Gg])rado(?!\p{L})/gu, (_, g: string) => (g === 'G' ? 'Rango' : 'rango'));
        if (former !== nameIt) names.push(former);
    }
    return names;
}

/**
 * The item a saved name points at, in English or in the Italian of any day. New sheets save the English name (a crafting project) or the inventory
 * entry (the armor boost), so a saved Italian name is always one of before: a former name wins over today's name of another item, also when
 * its own item is not among `items`. A few names were written with the curly apostrophe («Resistenza all’Energia»), today they are all straight.
 */
export function findItemBySavedName<T extends { name: string; nameIt?: string }>(items: readonly T[], savedName: string): T | undefined {
    if (!savedName) return undefined;
    return findByName(items, savedName) ?? (savedName.includes('’') ? findByName(items, savedName.replace(/’/g, "'")) : undefined);
}

function findByName<T extends { name: string; nameIt?: string }>(items: readonly T[], savedName: string): T | undefined {
    const english = items.find(item => item.name === savedName);
    if (english) return english;
    const former = FORMER_ITALIAN_ITEM_NAMES.get(savedName);
    if (former) return items.find(item => former.includes(item.name));
    const [, base, grade] = GRADED_NAME.exec(savedName) ?? [];
    const formerBase = base ? FORMER_ITALIAN_ITEM_NAMES.get(base) : undefined;
    const graded = formerBase && items.find(item => item.nameIt?.endsWith(` ${grade}`) && formerBase.some(name => item.name.startsWith(`${name} (`)));
    if (graded) return graded;
    const today = savedName.replace(RANK_WORD, (_, r: string) => (r === 'R' ? 'Grado' : 'grado'));
    return items.find(item => item.nameIt === savedName) ?? items.find(item => item.nameIt === today);
}
