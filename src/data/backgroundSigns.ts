// Cosmic Caravan (Travel Guide pp. 122–123), with the Remaster spells from sign-bound.json.
export const CARAVAN_SIGNS = {
    thrush:         { name: 'The Thrush', nameIt: 'Il Tordo', ability: 'dex', spellId: 'atlgGNI1E1Ox3O3a', frequency: 'at-will' }, // Ghost Sound
    'lantern-bearer': { name: 'The Lantern Bearer', nameIt: 'La Portalanterna', ability: 'wis', spellId: 'WBmvzNDfpwka3qT4', frequency: 'at-will' }, // Light
    newlyweds:      { name: 'The Newlyweds', nameIt: 'Gli Sposi Novelli', ability: 'cha', spellId: 'vLA0q0WOK2YPuJs6', frequency: 'once-per-day' }, // Charm
    bridge:         { name: 'The Bridge', nameIt: 'Il Ponte', ability: 'con', spellId: '5esP2GVzvxWsMgaX', frequency: 'once-per-week' }, // Environmental Endurance
    daughter:       { name: 'The Daughter', nameIt: 'La Figlia', ability: 'cha', spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will' }, // Guidance
    rider:          { name: 'The Rider', nameIt: 'Il Cavaliere', ability: 'str', spellId: 'WPKJOhEihhcIm2uQ', frequency: 'once-per-week' }, // Marvelous Mount
    patriarch:      { name: 'The Patriarch', nameIt: 'Il Patriarca', ability: 'str', spellId: 'tXa5vOu5giBNCjdR', frequency: 'at-will' }, // Know the Way
    wagon:          { name: 'The Wagon', nameIt: 'Il Carro', ability: 'con', spellId: 'KcLVELhCUcKXxiKE', frequency: 'once-per-week' }, // Tailwind
    pack:           { name: 'The Pack', nameIt: 'Il Branco', ability: 'dex', spellId: 'BBvV7qoXGdw09q1C', frequency: 'once-per-week' }, // Speak with Animals
    mother:         { name: 'The Mother', nameIt: 'La Madre', ability: 'wis', spellId: 'EfFMLVbmkBWmzoLF', frequency: 'once-per-week' }, // Clear Mind
    'star-gazer':   { name: 'The Star Gazer', nameIt: "L'Osservatore Stellare", ability: 'int', spellId: 'Gb7SeieEvd0pL2Eh', frequency: 'once-per-week' }, // Sure Strike
    stranger:       { name: 'The Stranger', nameIt: 'Lo Straniero', ability: 'cha', spellId: 'vLzFcIaSXs7YTIqJ', frequency: 'at-will' }, // Message
    follower:       { name: 'The Follower', nameIt: 'Il Seguace', ability: 'int', spellId: 'SnjhtQYexDtNDdEg', frequency: 'at-will' }, // Stabilize
} as const;

// Keep the d6 order of Harrow-Led.
export const HARROW_SUITS = {
    hammers: { name: 'Hammers', nameIt: 'Martelli', ability: 'str' },
    keys: { name: 'Keys', nameIt: 'Chiavi', ability: 'dex' },
    shields: { name: 'Shields', nameIt: 'Scudi', ability: 'con' },
    books: { name: 'Books', nameIt: 'Libri', ability: 'int' },
    stars: { name: 'Stars', nameIt: 'Stelle', ability: 'wis' },
    crowns: { name: 'Crowns', nameIt: 'Corone', ability: 'cha' },
} as const;

export function savedSign<T>(table: Record<string, T>, key?: string): T | undefined {
    return typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}
