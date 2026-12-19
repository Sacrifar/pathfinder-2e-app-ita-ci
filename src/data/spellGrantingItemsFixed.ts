import type { ItemSpellUse, SpellGrantingItem } from './spellGrantingItems';

/**
 * Invested items whose description states a fixed spell and frequency ("you can cast X as an innate spell", audit item 7.7).
 * Each has a single choice, which is selected automatically (the spell goes into the known spells while the item is
 * invested, see recalcSpells.processSpellGrantingItems). Item ids are Foundry _ids; the comment gives the item.
 *
 * Items whose Activate action casts a fixed spell (kind 'activation') are listed the same way, with the activation text.
 *
 * Not modelled: Ring of the Ram
 * (force blast activation, no spell), Winged Sandals (Gentle Landing triggers automatically when falling), spellhearts
 * (Vigilant Eye, Warding Statuette, ...: affixed, not invested), General's Word
 * (wielded weapon, not invested), Heartstone (hags only), Aeon Stones with chosen or stored effects, Helm of the Tides, Sack of Hydra's Teeth.
 * Wands, scrolls and staves are NOT here: they are held, not invested, and have their own modules (utils/wands.ts, namedWands.ts, scrolls.ts, staves.ts; rows in
 * utils/itemGrantedSpellList.ts and the Staves section, access check and Trick Magic Item in utils/itemSpellAccess.ts). Other "Cast a Spell" activations stay unmodelled.
 */

// Spell ids (Foundry _id, comment = slug)
const S = {
    detectMagic: 'gpzpAAAJ1Lza2JVl', // detect-magic
    telekineticHand: 'pwzdSlJgYqN7bs2w', // telekinetic-hand
    prestidigitation: 'Qw3fnUlaUbnn7ipC', // prestidigitation
    vitalityLash: 'kcelf6IHl3L9VXXg', // vitality-lash
    ghostSound: 'atlgGNI1E1Ox3O3a', // ghost-sound
    figment: '0zU8CPejjQFnhZFI', // figment
    message: 'vLzFcIaSXs7YTIqJ', // message
    guidance: 'izcxFQFwf3woCnFs', // guidance
    sigil: 'AUctDF2fqPZN2w4W', // sigil
    shield: 'TVKNbcgTee19PXZR', // shield
    readAura: 'OhD2Z6rIGGD5ocZA', // read-aura
    augury: '41TZEjhO6D1nWw2X', // augury
    grease: 'Wu0xFpewMKRK3HG8', // grease
    sending: 'R9xqCBblkS5KE4y7', // sending
    darkness: '4GE2ZdODgIQtg51c', // darkness
    translate: 'vTQvfYu2llKQedmY', // translate
    truesight: 'uqlxMQQeSGWEVjki', // truesight
    translocate: 'VlNcjmYyu95vOUe8', // translocate
    shareLife: 'd7Lwx6KAs47MtF0q', // share-life
    unfetteredMovement: 'aqRYNoSvxsVfqglH', // unfettered-movement
    honeyedWords: 'JyxTmqjYYn63V5LY', // honeyed-words
    vaporForm: 'V8wXOsoejQhe6CyG', // vapor-form
    hypnotize: 'K2WpC3FFoHrqX9Q5', // hypnotize
    prismaticSpray: 'd6o52BnjViNz7Gub', // prismatic-spray
    avatar: 'ckUOoqOM7Kg7VqxB', // avatar
    runicWeapon: 'TFitdEOpQC4SzKQQ', // runic-weapon
    runicBody: 'EE7Q5BHIrfWNCPtT', // runic-body
    onewithPlants: 'dileJ0Yxqg76LMvu', // one-with-plants
    fieldOfLife: 'x5rGOmhDRDVQPrnW', // field-of-life
    invisibility: 'XXqE1eY3w3z6xJCB', // invisibility
    dispelMagic: '9HpwDN4MYQJnW0LG', // dispel-magic
    animalMessenger: 'yhz9fF69uwRhnHix', // animal-messenger
    wallOfStone: 'kOa055FIrO9Smnya', // wall-of-stone
    dreamMessage: 'yM3KTTSAIHhyuP14', // dream-message
};

interface FixedItemDef {
    id: string;
    name: string;
    spells: string[];
    /** Fixed rank of the spell(s). Cantrips MUST use 0 (never 1): a cantrip heightens automatically to half the level. */
    rank: number;
    /** Spells of the item at another rank than `rank` */
    ranks?: Record<string, number>;
    frequency: SpellGrantingItem['frequency'];
    printedStats?: SpellGrantingItem['printedStats'];
    /** Text shown in the item's spell options */
    note: string;
    noteIt: string;
    /** 'activation': the spell is cast by an Activate action of the item, not an innate spell (shown as such) */
    kind?: 'activation';
    /** Spells cast by an Activate action of an item that also lends spells: rows with their own rank and uses, never known spells */
    acts?: ReadonlyArray<{ spell: string; rank: number; frequency: SpellGrantingItem['frequency']; usesWith?: ItemSpellUse['usesWith'] }>;
    /** Spells of `spells` with uses other than the item's `frequency` */
    uses?: Record<string, ItemSpellUse>;
    /** Aeon stones: the spells of the resonant power, there only with the stone slotted in a wayfinder (ItemSpellUse.resonant) */
    resonant?: string[];
}

/** Primeval Mistletoe, «Activate—Anoint»: one activation every 10 minutes, for Runic Weapon or Runic Body */
const ANOINT: Record<string, ItemSpellUse> = {
    [S.runicWeapon]: { frequency: '10min', useKey: S.runicWeapon },
    [S.runicBody]: { frequency: '10min', useKey: S.runicWeapon },
};

const AT_WILL = { frequency: 'unlimited' as const, note: 'at will', noteIt: 'a volontà' };
const ONCE_DAY = { frequency: 'daily' as const, note: 'once per day', noteIt: 'una volta al giorno' };
const ONCE_DAY_RESONANT = { frequency: 'daily' as const, note: 'once per day (resonant power: only with the stone in a wayfinder)', noteIt: 'una volta al giorno (potere risonante: solo con la pietra in un Trovastrada)' };

const DAILY_ACT = { frequency: 'daily' as const, kind: 'activation' as const, note: 'Activate, once per day', noteIt: 'Attivazione, una volta al giorno' };

/** Cloak of Elvenkind: «If you're also wearing Boots of Elvenkind», twice per day */
const WITH_ELVEN_BOOTS = { itemIds: ['T00Xa9aDwHxd60Zh', '8NgA4PFFXZPZ9SSg'], uses: 2 }; // boots-of-elvenkind (and greater)

const DEFS: FixedItemDef[] = [
    { id: '4ObrlZ5GhCPA2E2s', name: "Hunter's Brooch", spells: [S.vitalityLash], rank: 0, ...AT_WILL },
    { id: '3RPYWoUv1VKGjJ7i', name: 'Ring of Minor Arcana', spells: [S.detectMagic, S.telekineticHand, S.prestidigitation], rank: 0, ...AT_WILL },
    { id: 'LKdgj4UVmOvUwkZu', name: "Charlatan's Gloves", spells: [S.telekineticHand], rank: 0, ...AT_WILL },
    { id: 't8RXms7xq8atF9W7', name: "Charlatan's Gloves (Greater)", spells: [S.telekineticHand], rank: 0, ...AT_WILL },
    { id: 'MNBnZn0b80Q7yHJM', name: 'Cloak of Elvenkind', spells: [S.ghostSound], rank: 0, ...AT_WILL, acts: [{ spell: S.invisibility, rank: 2, frequency: 'daily', usesWith: WITH_ELVEN_BOOTS }], note: 'at will; Activate, once per day (twice if you also wear Boots of Elvenkind): Invisibility', noteIt: 'a volontà; Attivazione, una volta al giorno (due se indossi anche gli Stivali Elfici): Invisibilità' },
    { id: 'ZelCRLDI6M5IfjAI', name: 'Cloak of Elvenkind (Greater)', spells: [S.ghostSound], rank: 0, ...AT_WILL, acts: [{ spell: S.invisibility, rank: 4, frequency: 'daily', usesWith: WITH_ELVEN_BOOTS }], note: 'at will; Activate, once per day (twice if you also wear Boots of Elvenkind): 4th-rank Invisibility', noteIt: 'a volontà; Attivazione, una volta al giorno (due se indossi anche gli Stivali Elfici): Invisibilità di rango 4' },
    { id: '0HvjITehMdaFYUkb', name: 'Cloak of Illusions', spells: [S.figment], rank: 0, ...AT_WILL, acts: [{ spell: S.invisibility, rank: 2, frequency: 'daily' }], note: 'at will; Activate, once per day: Invisibility', noteIt: 'a volontà; Attivazione, una volta al giorno: Invisibilità' },
    { id: 'I0XiBnHFCXi64XiD', name: 'Cloak of Illusions (Greater)', spells: [S.figment], rank: 0, ...AT_WILL, acts: [{ spell: S.invisibility, rank: 4, frequency: 'daily' }], note: 'at will; Activate, once per day: 4th-rank Invisibility', noteIt: 'a volontà; Attivazione, una volta al giorno: Invisibilità di rango 4' },
    { id: 'SswqJqeAWGtX3tTF', name: "Mage's Hat", spells: [S.prestidigitation], rank: 0, ...AT_WILL },
    { id: 'Hd1AfC08ytBg67Ey', name: "Mage's Hat (Greater)", spells: [S.prestidigitation], rank: 0, ...AT_WILL },
    { id: 'HAtj6AGCIZHpD7Nl', name: "Messenger's Ring", spells: [S.message], rank: 0, ...AT_WILL, acts: [{ spell: S.animalMessenger, rank: 2, frequency: 'daily' }], note: 'at will; Activate, once per day: Animal Messenger', noteIt: 'a volontà; Attivazione, una volta al giorno: Messaggero Animale' },
    { id: 'b9YHyjOL4sg7tjI4', name: "Messenger's Ring (Greater)", spells: [S.message], rank: 0, ...AT_WILL, acts: [{ spell: S.animalMessenger, rank: 2, frequency: 'daily' }, { spell: S.sending, rank: 5, frequency: 'hour' }], note: 'at will; Activate: Animal Messenger once per day, Sending once per hour', noteIt: 'a volontà; Attivazioni: Messaggero Animale una volta al giorno, Trasmissione una volta all\'ora' },
    { id: 'zPhqmCvWyHO8i9ws', name: 'Pendant of the Occult', spells: [S.guidance], rank: 0, ...AT_WILL },
    { id: '1bvH8zFQvDYky9tr', name: 'Pendant of the Occult (Greater)', spells: [S.guidance], rank: 0, ...AT_WILL, acts: [{ spell: S.dreamMessage, rank: 4, frequency: 'daily' }], note: 'at will; Activate, once per day: 4th-rank Dream Message', noteIt: 'a volontà; Attivazione, una volta al giorno: Messaggio Onirico di rango 4' },
    { id: 'yzc8Sll1YMWq8PpR', name: 'Ring of Sigils', spells: [S.sigil], rank: 0, ...AT_WILL },
    { id: 'Ld6K4snDzKbNXy2g', name: 'Ring of Sigils (Greater)', spells: [S.sigil], rank: 0, ...AT_WILL },
    // Aeon stones (fix-investiti-2): «The resonant power allows you to cast …» = `resonant`; Dusty Rose Prism (Shield) and Agate Ellipsoid (Augury)
    // cast their spell without a wayfinder, the resonant power only improves it
    { id: 'TKr8IL5F3cxsfHPH', name: 'Aeon Stone (Dusty Rose Prism)', spells: [S.shield], rank: 1, ...AT_WILL },
    { id: 'B4R0LK8bgw0Vjtf0', name: 'Aeon Stone (Pale Lavender Ellipsoid)', spells: [S.readAura], rank: 0, ...AT_WILL, resonant: [S.readAura], acts: [{ spell: S.dispelMagic, rank: 6, frequency: 'daily' }], note: 'at will (resonant power: only with the stone in a wayfinder); reaction, once per day: 6th-rank Dispel Magic against a spell targeting you (counteract +22, then a DC 5 flat check or the stone turns dull)', noteIt: 'a volontà (potere risonante: solo con la pietra in un Trovastrada); reazione, una volta al giorno: Dissolvi Magia di rango 6 contro un incantesimo che ti bersaglia (modificatore di controbilanciamento +22, poi prova semplice CD 5 o la pietra si spegne)' },
    { id: '47FmnpSOE96SJ8H4', name: 'Aeon Stone (Agate Ellipsoid)', spells: [S.augury], rank: 2, ...ONCE_DAY },
    { id: 'PlB4I1LFOpRYwvEg', name: 'Aeon Stone (Polished Pebble)', spells: [S.grease], rank: 1, ...ONCE_DAY_RESONANT, resonant: [S.grease] },
    { id: 'odSvUKzphdwvDqgE', name: 'Aeon Stone (Gold Nodule)', spells: [S.translate], rank: 2, ...ONCE_DAY_RESONANT, resonant: [S.translate] },
    { id: 'J7vQowV531Sz73Gw', name: 'Aeon Stone (Black Pearl)', spells: [S.sending], rank: 5, ...ONCE_DAY_RESONANT, resonant: [S.sending] },
    // Items whose Activate action casts a fixed spell (GM Core / Treasure Vault, invested): the spell is listed while invested
    { id: 'mNgScZVAq037JuNb', name: 'Amulet of the Third Eye', spells: [S.truesight], rank: 6, ...DAILY_ACT },
    { id: 'uiJAR3jQbQHhiP3Q', name: "Charlatan's Cape", spells: [S.translocate], rank: 4, ...DAILY_ACT },
    { id: '3jd8wUCHH5WhCTEJ', name: 'Crown of the Companion', spells: [S.shareLife], rank: 2, ...DAILY_ACT },
    { id: 'kjFFmqci69k2zMXF', name: 'Daredevil Boots (Greater)', spells: [S.unfetteredMovement], rank: 4, ...DAILY_ACT },
    { id: 'OTeONq4r10Xm6gSy', name: 'Ring of Lies', spells: [S.honeyedWords], rank: 4, ...DAILY_ACT },
    { id: '3HR6rJT9NrIRUwe2', name: 'Shadowmist Cape', spells: [S.vaporForm], rank: 4, ...DAILY_ACT },
    { id: 'BSIdE57Zuvv5iX93', name: 'Perfected Robes', spells: [S.avatar], rank: 10, ...DAILY_ACT },
    { id: 'h7OCAvvnUnCIM9Aj', name: "Troubadour's Cap", spells: [S.hypnotize, S.prismaticSpray], rank: 3, ranks: { [S.prismaticSpray]: 7 }, ...DAILY_ACT, printedStats: { dc: { [S.hypnotize]: 37, [S.prismaticSpray]: 35 } }, uses: { [S.hypnotize]: { frequency: 'hour' } }, note: 'Activate: Hypnotize (DC 37) once per hour, Prismatic Spray (DC 35) once per day', noteIt: 'Attivazione: Ipnotizzare (CD 37) una volta ogni ora, Spruzzo Prismatico (CD 35) una volta al giorno' },
    { id: 'J5MqY1P3JWrezcQX', name: 'Primeval Mistletoe', spells: [S.runicWeapon, S.runicBody, S.onewithPlants], rank: 1, ranks: { [S.onewithPlants]: 2 }, ...DAILY_ACT, uses: ANOINT, note: 'Activate: Runic Weapon / Runic Body once per 10 minutes, One with Plants once per day', noteIt: 'Attivazione: Arma Runica / Corpo Runico una volta ogni 10 minuti, Unione con le Piante una volta al giorno' },
    { id: 'HZDkF6MlNQ6yYobD', name: 'Primeval Mistletoe (Greater)', spells: [S.runicWeapon, S.runicBody, S.onewithPlants], rank: 6, ranks: { [S.onewithPlants]: 2 }, ...DAILY_ACT, uses: ANOINT, acts: [{ spell: S.fieldOfLife, rank: 6, frequency: 'daily' }], note: 'Activate: 6th-rank Runic Weapon / Runic Body once per 10 minutes; One with Plants and Field of Life (Sustain up to 1 minute) once per day each', noteIt: 'Attivazione: Arma Runica / Corpo Runico di rango 6 una volta ogni 10 minuti; Unione con le Piante e Campo di Vita (Mantenere fino a 1 minuto) una volta al giorno ciascuno' },
    { id: 'PAPA06Oe9TgKqh4B', name: 'Passage Charm', spells: [S.darkness], rank: 2, frequency: 'daily', uses: { [S.darkness]: { uses: 2 } }, acts: [{ spell: S.wallOfStone, rank: 5, frequency: 'daily' }], note: 'Darkness twice per day; Activate, once per day, in darkness or dim light: 5th-rank Wall of Stone made of shadow (24 hours)', noteIt: 'Oscurità due volte al giorno; Attivazione, una volta al giorno, al buio o con luce fioca: Muro di Pietra di rango 5 fatto d\'ombra (24 ore)' },
];

/** Marks the resonant spells on their uses (a spell with no other use gets an entry with just the mark) */
const withResonant = (uses: Record<string, ItemSpellUse>, resonant: string[] | undefined): Record<string, ItemSpellUse> =>
    Object.fromEntries([...new Set([...Object.keys(uses), ...(resonant ?? [])])].map(id => [id, resonant?.includes(id) ? { ...uses[id], resonant: true } : uses[id]]));

export const FIXED_SPELL_GRANTING_ITEMS: Record<string, SpellGrantingItem> = Object.fromEntries(DEFS.map(d => [d.id, {
    id: d.id,
    name: d.name,
    choiceLabel: 'Spell',
    choiceLabelIt: 'Incantesimo',
    frequency: d.frequency,
    requiresInvestment: true,
    ...(d.printedStats ? { printedStats: d.printedStats } : {}),
    choices: [{
        value: 'fixed',
        label: 'Granted spell',
        labelIt: 'Incantesimo concesso',
        spellId: d.spells[0],
        extraSpellIds: [...d.spells.slice(1), ...(d.acts ?? []).map(a => a.spell)],
        spellRank: d.rank,
        ...(d.ranks || d.acts ? { spellRanks: { ...d.ranks, ...Object.fromEntries((d.acts ?? []).map(a => [a.spell, a.rank])) } } : {}),
        ...(d.acts || d.uses || d.resonant ? { spellUses: withResonant({ ...d.uses, ...Object.fromEntries((d.acts ?? []).map(a => [a.spell, { frequency: a.frequency, ...(a.usesWith ? { usesWith: a.usesWith } : {}) }])) }, d.resonant) } : {}),
        ...(d.acts ? { listOnlySpells: d.acts.map(a => a.spell) } : {}),
        description: d.kind === 'activation' ? `${d.note} (while invested)` : `Innate spell, ${d.note} (while invested)`,
        descriptionIt: d.kind === 'activation' ? `${d.noteIt} (finché investito)` : `Incantesimo innato, ${d.noteIt} (finché investito)`,
    }],
} satisfies SpellGrantingItem]));
