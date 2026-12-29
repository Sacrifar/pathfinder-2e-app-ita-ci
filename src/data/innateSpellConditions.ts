/**
 * Condizioni di lancio degli incantesimi innati che il registro non può esprimere: stanno solo nella description della fonte
 * («you can target only yourself», «only while…»). Una tabella sola, applicata a ogni riga da getInnateSpellsFromSource (anche
 * a quelle scelte dal giocatore o da una variante). La guardia (innateSpellConditions.test.ts) rilegge le description: una
 * fonte con una restrizione e senza voce qui (né motivo per non averla) fa fallire il test.
 */
export interface InnateCondition {
    /** Chiave breve sotto `spells.innate.condition.` (i18n EN e IT) */
    key: string;
    /** Nomi inglesi degli incantesimi a cui vale; senza, vale per tutti quelli della fonte */
    spells?: string[];
    /** Effetto della libreria (`_id`) che deve essere attivo per lanciare: lo stato ha già il suo interruttore sulla scheda */
    effectId?: string;
    /** Stato senza un effetto in libreria: spunta sulla riga (voce di `activeToggles`), senza la quale non si lancia */
    stateToggle?: string;
    /** Talento (`_id`) che toglie la condizione: attivo al livello attuale, la riga non ha più il limite (solo fonti di retaggio) */
    liftedByFeat?: string;
}

/** «Effect: Daydream Trance» (la trance di Sleepwalker Dedication) */
const DAYDREAM_TRANCE = 'RATDyLyxXN3qmOas';
/** «Effect: Starlit Transformation» (la forma di sentinella) */
const SENTINEL_FORM = 'JmAYeBSVvr5QMNis';

const one = (key: string, ...spells: string[]): InnateCondition[] => [{ key, ...(spells.length ? { spells } : {}) }];
const self = (...spells: string[]) => one('selfOnly', ...spells);

export const INNATE_CONDITIONS: Record<string, InnateCondition[]> = {
    // Solo su di sé
    'ZPK2Un5ChzeNc9Dx': self(), // cautious-curiosity
    '0Anj61DzUimJ1uMS': self('Fly'), // elytron-surki
    'RJUOhUSxkNuZabQi': self(), // fade-presence
    'IOlvpmeIwlk0IACr': self('Mask of Terror'), // fossil-rider
    'VF5XFpzBlqUFd8Mw': self(), // glass-skin
    'jVrTWydQgDxiGGGF': self('Silence'), // infiltration-automaton
    '1i2Ms9egpbnzuUjQ': self(), // kaijus-footfalls
    'xSOpBaHbrjiaQsME': self(), // linguistic-revival
    'cpsyKarYRHiOF0Nd': self(), // none-shall-know
    '8ukixWL8MBJOhPbW': self(), // pinch-time
    'JQ5djMcP4YoNDbmY': self(), // prey-disguise
    'sif4YKLU414BBNis': self(), // primal-proportions
    'Kz4E8heU12IGcYoi': self(), // righteous-resistance
    'e8DABlCNZ0h0i9OA': self(), // sash-of-the-wind
    '3YByhZJi93ie5F45': self(), // shaitan-skin
    'Eoy0zhpf8tYrTHN4': self(), // shory-aeromancer
    'dCCVqIcYrhCp3Bzl': self('Silence'), // sound-mirror
    'rjPSDCxSbWuQ6LaR': self(), // swamp-gas-form
    'Rbp08BSSzwpkWVjh': self(), // terrifying-countenance
    'fiA3rfqPcCKFCI83': self(), // towering-growth
    '9YyVanrpH0yqAti8': self(), // tricky-gremlin
    'gio13ryyv0SJFHPb': self(), // truespeech
    'gYfUa0h1Xp9r1GmT': self(), // undead-hunter
    'CFNjlHpVUit4ygaf': self(), // unfettered-growth
    'RFXzsfEgz7WbDCQO': self(), // unhampered-passage
    'qr1E37Tla555tvIO': [{ key: 'selfOnly', spells: ['Invisibility'] }, { key: 'primaryTarget', spells: ['Disguise Magic'] }], // fade-away
    'XmvIQ4iJ2euOgLYb': one('mortalHerald'),
    'qGJ9vZbDpYPdD1UR': one('nodalRegeneration'),
    'ruRhslwl9ReaVcY4': one('riverAdaptation'),
    'WlVPcOUu1GfbRSZy': one('fearsomeForm'),
    'XeFMWjJkZy2O7lou': one('cloudWalk'),

    // Stati del personaggio: il lancio aspetta l'effetto o la spunta
    'fhwO3N3VoZ0ZpfjU': [{ key: 'curseMaelstrom', stateToggle: 'innate-state:curse-maelstrom' }], // accursed-magic
    'lH8FwUM9bX9rpVsa': [{ key: 'daydreamTrance', spells: ['Sleep'], effectId: DAYDREAM_TRANCE }], // dream-magic
    'lCE4VYWM2HRPHocD': [{ key: 'sentinelForm', effectId: SENTINEL_FORM }], // desperate-wish

    // Stati, oggetti e luoghi che la scheda non conosce
    'sSdlbJYQQD2TwIIb': one('headGem'), // light-bending-jewel
    'XVQ0grwx919KQ6ak': one('headGem'), // awakened-jewel
    'kHZ6OCP0Yj2xBvHB': one('ancestorGem'), // spiritual-echo
    'f8gIyes8j3A5GEzy': one('seatOfPower'),
    'D6bncWAOvFYX7hCE': one('stridentCommand'),
    'RrtqD8WmoUumauJD': one('warmask'), // mask-of-power
    'psr9lxsnj9aOiqlK': one('territory'), // sacral-monarch
    'gtJNO66wsTD2KOjN': one('stellarDance', 'Guidance'), // figure-of-the-north-star
    'UJdKgw8rbpkyoaeR': one('falsePriest'), // false-priest-form
    'l80R1OduACbaeKtR': one('phoenix'), // phoenixs-flight
    'UOL44Qm1rOVD5TFg': one('underwaterVolcano'),
    '3OmL54xnVTx1pW25': one('flamesOfVision', 'Clairvoyance'),
    'n4JiVs3f72XS99f6': one('scarletStrands'),
    'ACeqRSWr4CEwLZgO': one('oneObject'), // shadow-pact
    'Y5w2BOMeZpbSC6Ss': one('oneSpirit'), // spiritual-headhunter

    // Bersaglio
    'u94fcPT5Oukqzql5': one('azarketiPurification'),
    'ttWl0hOh9cdk7Zko': one('receivePrayers', 'Breath of Life'),
    'ClVSyZxWk5L5KVLd': one('aberrationsOnly'), // aberration-kinship
    'G8WgbujrrnMQUQ8E': one('elvesOnly'), // share-thoughts
    'IlzUi1viWgeRolU8': one('vanaraOnly'), // legendary-size
    'JBjRGWVtVaxLckfH': one('notSelf'), // mentor-of-legends
    'LQ5YW01UD9hGKk0l': one('mindlessUndead'), // corpse-tenders-font
    'JeMGDAD5s9AXCZ2G': one('animalsOnly', 'Calm'), // animal-magic
    'lfw7OFBNN7joVftG': one('devilTarget'), // proscribe-devilry
    'ErKwliHplziJY2BW': one('objectOnly', 'Veil of Privacy'), // greater-magical-scholastics

    // Cosa si ottiene
    'ejGRaQTZYWFSFIW0': one('patronGlamour'),
    'Q1lGguNI4SqPwgVn': one('dragonPrince'),
    // kirakor-sprite; con Fey Cantrips «can use figment to create sounds or visions»
    'gfXSF1TafBAmZo2u': [{ key: 'soundsOnly', spells: ['Figment'], liftedByFeat: 'gozOYxLVx7PQvOSj' }],
    'UquGIEFKhutgJsEz': one('stoneOnly'), // stonegate

    // Viaggi
    'opeP0JF9WGmNG0pb': one('avatarsAudience'),
    '4KxG9QC6jPn2CJeZ': one('deityRealm'), // enter-divine-realm
    'TH4mB4nyHqmBAOnR': one('jotunsTransposition'),
    'ABx8keV4c43gEmeN': one('pierceTheLight'),
    'h9b5CId7S7gV7j2t': one('axialRecall'),
    '8SfjlmLJZzPy5JyB': one('firstWorld'), // answer-the-first-worlds-call
    'UKHIKipBvOGhzcSQ': one('firstWorld'), // homeward-bound
    'LG8ylR9FDWKtDfvV': one('firstWorld'), // walk-the-gremlin-road
    'LoZY48txEgHZxewj': one('earthRoads'), // azaersis-roads
    'wfOGyLnuVMFo7Rwy': one('boneyard'), // boneyards-call
    'TafPYNuDBD2GEAxQ': one('exemplarPlane'), // ascendant-blood
    'NKCeu18Y8VoZyfsX': one('hellmouth', 'Interplanar Teleport'), // commandeer-hellmouth

    // Evocazioni limitate
    'kYYB7ziQZjlgQWWu': one('blackBear'), // call-ursine-ally
    'qf25HIPLdGVjui88': one('purpleWorm'), // call-the-worm
    'w7dOgJvqAqyqSeSQ': one('devilsOnly'), // devil-allies
    'AGEr2Zby6Nc5g0bR': one('summonEarth'), // stone-guardian
    '569SxRBvTCDiHlbW': one('summonAir'),
    'lrTRELs8uDpVpsk0': one('summonEarth'),
    'cIJfKlbfKezdDbwK': one('summonFire'),
    'j5AFlrvDipO0s7UW': one('summonMetal'),
    'Fn8dEIcUZVxuWJgN': one('summonWater'),
    'Mjt89h8hvZS4nl0P': one('summonWood'),
    'L231BR4815B6hwKT': one('nephilimKin'),

    // Forme limitate (le singole forme sono anche bloccate nella linguetta Forma da `formOnly` del registro)
    'Gf8tvmmv7e72A2ws': one('formWater'), // form-of-the-sea
    'GYvaR6ZD8ZKdQWrF': one('formEarth'), // stone-form
    'FBhBnyGX0Uje0tbJ': one('formAir'), // storm-form
    'GDyYYA91A3r80Oec': one('formSnake', 'Animal Form'), // form-of-the-beloved-mother
    'eR0sifECG27CC4do': one('formDisciple'), // shape-of-the-dragon
    '1fVKWWYjlVtOECku': one('formCloudDragon'), // shape-of-the-cloud-dragon
    'ytgmam8COVq8B7Do': one('formCanine', 'Animal Form'), // ancestors-rage
    'iRpVW1DPKVxlzIzt': one('formWolf', 'Animal Form'), // night-magic
    'UWOSRX6FH6MZDlEw': one('formCrocodile', 'Animal Form'), // ancestral-form
    'oItG5dqlPEi8wNnR': one('formBird', 'Aerial Form'), // trickster-tengu
    'dIIqejy4JAVuF0I8': one('formCat', 'Pest Form'), // fey-influence (Cat Sith)
    'IzNyByUBNH94MDOr': one('formBluebird', 'Pest Form'), // fey-ascension (Cursed Bluebird)
    'ehiLW2Kjl5csT3fk': one('formExemplar'), // form-of-the-dragon
};

/** La condizione di lancio che la fonte mette su quell'incantesimo, se ne ha una */
export function getInnateCondition(sourceKey: string, spellName: string | undefined): InnateCondition | undefined {
    return INNATE_CONDITIONS[sourceKey]?.find(c => !c.spells || (!!spellName && c.spells.includes(spellName)));
}
