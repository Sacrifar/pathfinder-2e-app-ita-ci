/**
 * Italian catalog names that have changed since a sheet could save them (a crafting project and the Inventor's armor boost save the item's
 * NAME, in the interface language of that day), each with the item's English name, which never changes. Armor is not here: neither saves it.
 */
export const FORMER_ITALIAN_ITEM_NAMES: ReadonlyMap<string, string> = new Map([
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
    ['Sigillo del Domatore (Superiore)', "Beastmaster's Sigil (Greater)"],
    ['Sigillo del Domatore (Maggiore)', "Beastmaster's Sigil (Major)"],
    ['Ricordo Fortunato', 'Lucky Keepsake'],
    ['Cascata del Sacerdote Guerriero', "Warpriest's Cascade"],
    ['Cascata del Sacerdote Guerriero (Superiore)', "Warpriest's Cascade (Greater)"],
    ['Cascata del Sacerdote Guerriero (Maggiore)', "Warpriest's Cascade (Major)"],
    ['Confabulatore', 'Confabulator'],
    ['Stendardo Velocizzato', 'Quickened Standard'],
    // Traits and character terms (batch 3b, docs/report/nomi-lotto3b.md); the ranks are in `RANK_WORD`
    ['Libro Ganjay (Ingombro 1)', 'Ganjay Book (1 bulk book)'],
    ['Libro Ganjay (Ingombro L)', 'Ganjay Book (Light bulk book)'],
    ['Grimorio (Vuoto)', 'Spellbook (Blank)'],
    ["Grimorio dell'Incantesimo Ridondante", 'Spellbook of Redundant Enchantment'],
    ['Gorgiera del Ruggito Primordiale', 'Gorget of the Primal Roar'],
    ['Polline Primordiale', 'Primal Pollen'],
    ['Portapergamene Primordiale della Semplicità', 'Primal Scroll Case of Simplicity'],
    ['Simbolo Primordiale', 'Primal Symbol'],
    ['Attrezzi da Ladro (Grimaldelli Occultabili)', "Thieves' Tools (Concealable Picks)"],
    ['Attrezzi da Ladro (Occultabili)', "Thieves' Tools (Concealable)"],
    ['Empio', 'Unholy'],
    ['Abilità Empia', 'Unholy Skill'],
    ['Acqua Empia', 'Unholy Water'],
    ['Tatuaggio Protettivo (Diavolo)', 'Warding Tattoo (Fiend)'],
]);

/** «Bacchetta Arborea (Rango 2)», «Pergamena di Incantesimo di 3° rango»: about 200 wands and scrolls, now «Grado / grado» */
const RANK_WORD = /(?<!\p{L})([Rr])ango(?!\p{L})/gu;

/** The item a saved name points at, in English or in the Italian of any day: the current names win over the former ones. */
export function findItemBySavedName<T extends { name: string; nameIt?: string }>(items: readonly T[], savedName: string): T | undefined {
    const named = (name: string | undefined) => (name ? items.find(item => item.name === name || item.nameIt === name) : undefined);
    return named(savedName)
        ?? named(FORMER_ITALIAN_ITEM_NAMES.get(savedName))
        ?? named(savedName.replace(RANK_WORD, (_, r: string) => (r === 'R' ? 'Grado' : 'grado')));
}
