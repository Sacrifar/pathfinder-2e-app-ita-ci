import type { ItemSpellCategory } from './define';

/**
 * A catalyst casts nothing by itself: it is spent while its user casts the named spell from another source, and changes that spell.
 * Each excluded catalyst is written here by name.
 */
const MODIFIES_A_CAST = 'Catalyst: it casts nothing by itself, it is spent while casting the spell from another source and changes it';

const EXCLUDED_CATALYSTS = [
    'Amphisbaena Spittle', 'Backdraft Bead', 'Bougainvillea Blossom (Greater)', 'Bougainvillea Blossom (Lesser)', 'Bougainvillea Blossom (Major)',
    'Bougainvillea Blossom (Moderate)', 'Consecrated Shield', "Courier's Cryptex", 'Deadlock Mint', 'Deadlock Mint (Greater)', 'Defiled Costa',
    'Defiled Costa (Greater)', 'Demon Bone Tiles (Brimorak)', 'Demon Bone Tiles (Pusk)', 'Demon Bone Tiles (Seraptis)', 'Dischoran Rubble',
    'Discordant Strings', 'Dragon Breath Scale', 'Dragon Eye', 'Dragon Scute (Greater)', 'Dragon Scute (Lesser)', 'Dragon Scute (Moderate)',
    'Dragon Throat Scale', 'Echoing Theater', 'Euphoric Loop', 'Euphoric Loop (Greater)', 'Feral Linguist', 'Feral Linguist (Greater)',
    'Ghostcracker', 'Ghostly Legerdemain', 'Gravemist Taper', 'Hundred Stings', 'Irritating Seedpod', 'Irritating Seedpod (Greater)',
    'Irritating Seedpod (Lesser)', 'Irritating Seedpod (Major)', 'Leaden Weight', 'Literate Lemur', "Mistwalker's Instinct",
    'Necrotic Cap (Greater)', 'Necrotic Cap (Lesser)', 'Necrotic Cap (Major)', 'Necrotic Cap (Moderate)', 'Nevercold', 'Nevercold (Compressed)',
    'Nevercold (Refined)', 'Nightpitch', 'Odious Token', 'Preserved Alecost', 'Seventh Prism (Pentagonal)', 'Seventh Prism (Triangular)',
    'Steel Cloud Road', 'Stolen Countenance', "Undertaker's Spade", 'Void Salts', "Vulture's Wing", "Warden's Eye", 'Wolliped Fleece',
    'Wood-Rotted Root (Greater)', 'Wood-Rotted Root (Lesser)', 'Wood-Rotted Root (Major)', 'Wood-Rotted Root (Moderate)',
];

export const CATALYSTS: ItemSpellCategory = {
    items: [],
    excluded: Object.fromEntries(EXCLUDED_CATALYSTS.map(name => [name, MODIFIES_A_CAST])),
    otherCasts: {},
};
