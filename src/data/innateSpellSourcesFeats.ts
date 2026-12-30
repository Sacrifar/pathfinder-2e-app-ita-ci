import type { InnateSpellFrequency, InnateSpellGrant, InnateSpellSource, InnateTradition } from './innateSpellSources';
import { dragonPool, sinPool } from './innateSpellPools';
import { DISCIPLE_DRAGON_FORM } from '../utils/innateRows';
import { getSpellById } from './pf2e-loader';
import { getSpellBySlug } from '../utils/spellSlug';

/**
 * Talenti che dicono di dare un incantesimo come innato e che mancavano dai registri (la guardia è
 * innateSpellFeatsCoverage.test.ts). Chiave = `_id` Foundry del talento (lo slug, nel commento, lo risolve
 * resolveInnateSourceKey); `spellId` = `_id` dell'incantesimo. Da innateSpellSources.ts, che unisce il record, solo tipi.
 *
 * Il rango è scritto solo dove il testo lo fissa o lo fa salire: senza, la riga mostra il rango base dell'incantesimo
 * (i trucchetti salgono già col livello). Frequenza non detta = 1 al giorno; «1 all'ora» e «ogni 10 minuti» = un uso
 * che il giocatore si ridà al tavolo (InnateSpell.period).
 * «Scegli a ogni lancio» = una riga per incantesimo e un uso in comune (`either`). La forma ammessa di un incantesimo di
 * forma sta in `formOnly` (letta dalla linguetta Forma).
 * Limiti non modellati (restano nella description): le condizioni di lancio («solo nello stato di maledizione»).
 */

/** Rango = metà del livello per eccesso */
const HALF_LEVEL = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19].map(minLevel => ({ minLevel, rank: Math.ceil(minLevel / 2) }));
const steps = (...pairs: [number, number][]) => pairs.map(([minLevel, rank]) => ({ minLevel, rank }));

/** La tradizione decisa dalla domanda di Speaker in Training */
const SPEAKER_IN_TRAINING: InnateSpellSource['traditionFromFeat'] = {
    featId: 'gVCP5lZEWviHMGdV', flag: 'speakerInTraining', traditions: { faithspeaker: 'divine', greenspeaker: 'primal' },
};

type Extra = Pick<InnateSpellGrant, 'heightenedRank' | 'heightenedRankByLevel' | 'minLevel' | 'castRanks' | 'castCost' | 'conditionKey' | 'voidHealing' | 'rankBySkill' | 'formOnly'>;
const g = (spellId: string, frequency: InnateSpellFrequency, tradition: InnateTradition, extra: Extra = {}): InnateSpellGrant =>
    ({ spellId, frequency, tradition, ...extra });

const src = (id: string, name: string, spells: InnateSpellGrant[], extra: Partial<InnateSpellSource> = {}): InnateSpellSource =>
    ({ id, type: 'feat', name, spells, ...extra });

/** Un incantesimo da scegliere in un elenco */
const pick = (id: string, name: string, spellIds: string[], frequency: InnateSpellFrequency, tradition: InnateTradition,
    ranks: Pick<InnateSpellGrant, 'heightenedRank' | 'heightenedRankByLevel'> = {}, extra: Partial<InnateSpellSource> = {}): InnateSpellSource =>
    src(id, name, [], { spellSelection: { frequency, tradition, filter: { spellIds }, ...ranks }, ...extra });

/** «X o Y una volta al giorno», scelto a ogni lancio: ogni incantesimo ha la sua riga e dividono un uso solo */
const either = (id: string, name: string, spellIds: string[], tradition: InnateTradition, extra: Extra = {}): InnateSpellSource =>
    src(id, name, spellIds.map(spellId => g(spellId, 'once-per-day', tradition, extra)), { sharedUse: true });

/** Il talento ha già la sua domanda (ChoiceSet Foundry, che salva lo slug): qui solo la concessione di ciò che si è scelto */
const asked = (id: string, name: string, frequency: InnateSpellFrequency, tradition: InnateTradition): InnateSpellSource =>
    ({ id, type: 'feat', name, spells: choice => {
        const spell = getSpellById(choice) ?? getSpellBySlug(choice);
        return spell ? [g(spell.id, frequency, tradition)] : [];
    } });

const ANY_TRADITION: InnateTradition[] = ['arcane', 'divine', 'occult', 'primal'];

// Avenging Runelord: gli incantesimi nominati dal talento; quelli del peccato li aggiunge sinPool
const RUNELORD_SPELLS = ['pZTqGY1MLRjgKasV', 'aAbfKn8maGjJjk2W', 'EE7Q5BHIrfWNCPtT', 'TFitdEOpQC4SzKQQ', 'jwK43yKsHTkJQvQ9', 'R9xqCBblkS5KE4y7', 'uqlxMQQeSGWEVjki'];
/** Expanded Runelord Magic: in più Contingency e Spell Riposte */
const EXPANDED_RUNELORD_SPELLS = [...RUNELORD_SPELLS, 'WG91Z5TiR6oO5FOw', '9igi8LcrNQKwljK7'];
/** Advanced Runelord Magic: in più Foresight e Unrelenting Observation */
const ADVANCED_RUNELORD_SPELLS = [...EXPANDED_RUNELORD_SPELLS, 'qsNeG9KZpODSACMq', 'y2cQYLr5mljDSu1G'];
// Anarchic Arcana: la tabella 1d12
const ANARCHIC_SPELLS = ['9h9YCncqah6VNsKf', '3JG1t3T4mWn6vTke', '5KobTMrZeZxuXMgl', '2qGqa33E4GPUCbMV', '2oH5IufzdESuYxat', 'tlSE7Ly8vi1Dgddv',
    'wzLkNU3AAqOSKFPR', 'Fr58LDSrbndgld9n', 'jwK43yKsHTkJQvQ9', '1xbFBQDRs0hT5xZ9', 'PjhUmyKnq6K5uDby', 'mrDi3v933gsmnw25'];

/** La scelta di Fey Influence è salvata come JSON `{"creature":…,"spell":…}` (lo slug dell'incantesimo si risolve nel registro) */
const feyPick = (choice: string): { creature?: string; spell?: string } => {
    try { return choice.startsWith('{') ? JSON.parse(choice) : {}; } catch { return {}; }
};

/** Fey Ascension: incantesimi per creatura (le altre creature non ne danno) */
const FEY_ASCENSION: Record<string, InnateSpellGrant[]> = {
    anteater: [g('slow', 'once-per-day', 'primal')],
    'cursed-bluebird': [g('pest-form', 'once-per-day', 'primal', { heightenedRank: 4 })],
    faun: [g('charm', 'once-per-day', 'primal'), g('sleep', 'once-per-day', 'primal'), g('triple-time', 'once-per-day', 'primal')],
    gremlin: [g('mad-monkeys', 'once-per-day', 'primal')],
};

const ENLARGE = 'wzctak6BxOW8xvFV';

/** Due scelte per rango (Dracomancer) dall'elenco del drago del benefattore, che dà anche la tradizione; senza drago, come prima */
const dracomancer = (id: string, name: string, ranks: [number, number], fromFeat?: string): InnateSpellSource => src(id, name, [], {
    spellSelections: ranks.map(rank => ({
        key: `rank${rank}`, label: `Rank ${rank}`, labelIt: `Grado ${rank}`, frequency: 'once-per-day' as const, filter: { rank },
    })),
    traditionChoice: ANY_TRADITION,
    pool: dragonPool(fromFeat),
});

export const FEAT_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    CxTtzIPni048jK3U: src('CxTtzIPni048jK3U', "Axuma's Awakening", [], { // axumas-awakening
        nameIt: 'Risveglio di Axuma', validateSelections: true,
        spellSelections: [0, 0, 1, 2].map((rank, i) => ({
            key: rank ? `rank${rank}` : `cantrip${i + 1}`,
            label: rank ? `${rank === 1 ? '1st' : '2nd'}-rank arcane spell` : `Arcane cantrip ${i + 1}`,
            labelIt: rank ? `Incantesimo arcano di ${rank}° grado` : `Trucchetto arcano ${i + 1}`,
            frequency: rank ? 'once-per-day' : 'at-will', tradition: 'arcane',
            filter: { traditions: ['arcane'], rank },
        })),
    }),
    // ---- Forme ----
    'Gf8tvmmv7e72A2ws': src('Gf8tvmmv7e72A2ws', 'Form of The Sea', [g('1K6AYGisvo9gqdhs', 'once-per-day', 'primal', { heightenedRank: 7, formOnly: ['water'] })]), // form-of-the-sea: Elemental Form (acqua)
    'GYvaR6ZD8ZKdQWrF': src('GYvaR6ZD8ZKdQWrF', 'Stone Form', [g('1K6AYGisvo9gqdhs', 'once-per-day', 'primal', { heightenedRank: 7, formOnly: ['earth'] })]), // stone-form: Elemental Form (terra)
    'FBhBnyGX0Uje0tbJ': src('FBhBnyGX0Uje0tbJ', 'Storm Form', [g('1K6AYGisvo9gqdhs', 'once-per-day', 'primal', { heightenedRank: 7, formOnly: ['air'] })]), // storm-form: Elemental Form (aria)
    'TtSLIMiNw1hqMui5': src('TtSLIMiNw1hqMui5', 'Skeletal Transformation', [g('wp09USMB3GIW1qbp', 'once-per-day', 'divine', { heightenedRank: 5, castRanks: [3, 4, 5] })]), // skeletal-transformation: Animal Form, 3°, 4° o 5° scelto al lancio
    // Slither is cast together with Animal Form (one more action): its own row and use, not a shared one, so casting the form does not take it away
    'GDyYYA91A3r80Oec': src('GDyYYA91A3r80Oec', 'Form of the Beloved Mother', [
        g('wp09USMB3GIW1qbp', 'once-per-day', 'occult', { heightenedRank: 5, formOnly: ['snake'] }),
        g('xFp4EwVcYwSG336t', 'once-per-day', 'occult', { heightenedRank: 5, conditionKey: 'spells.innate.condition.withAnimalForm' }),
    ]), // form-of-the-beloved-mother: Animal Form (serpente) + Slither
    'eR0sifECG27CC4do': src('eR0sifECG27CC4do', 'Shape of the Dragon', [g('5c692cCcTDXjSEzk', 'once-per-day', 'arcane', { heightenedRank: 7, heightenedRankByLevel: steps([16, 8], [18, 9]), formOnly: [DISCIPLE_DRAGON_FORM] })]), // shape-of-the-dragon
    '1fVKWWYjlVtOECku': src('1fVKWWYjlVtOECku', 'Shape of the Cloud Dragon', [g('5c692cCcTDXjSEzk', 'once-per-day', 'arcane', { heightenedRank: 7, heightenedRankByLevel: steps([16, 8], [18, 9]), formOnly: ['cloud'] })]), // shape-of-the-cloud-dragon
    'l80R1OduACbaeKtR': src('l80R1OduACbaeKtR', "Phoenix's Flight", [g('8AMvNVOUEtxBCDvJ', 'once-per-day', 'occult', { formOnly: ['phoenix'] })]), // phoenix's-flight: Monstrosity Form (fenice)
    'Ekk2iEYMAXYT3EK2': pick('Ekk2iEYMAXYT3EK2', 'Merge with the Source', // merge-with-the-source: Angel/Daemon/Demon/Devil (divino), Elemental/Plant (primevo)
        ['E3zIZ4pjlOuWeGRz', 'aSDfGcUOUVGU5m1g', 'dKbv80rlAWVpz83C', 'dR53f0p15EW7D0xC', '1K6AYGisvo9gqdhs', 'zCcfPS4y5SrZzU2x'], 'once-per-day', 'divine', { heightenedRank: 7 },
        // ognuno solo le forme della sua tradizione; senza Speaker in Training (eredità Budding Speaker) la tradizione si chiede
        { traditionChoice: ['divine', 'primal'], spellsFollowTradition: true, traditionFromFeat: SPEAKER_IN_TRAINING }),

    // ---- Trucchetti ----
    // arcane-sense: Detect Magic di 1° rango, 3° da maestro in Arcano, 4° da leggendario
    'blMeVamjGz4ODWxq': src('blMeVamjGz4ODWxq', 'Arcane Sense', [g('gpzpAAAJ1Lza2JVl', 'at-will', 'arcane', { heightenedRank: 1, rankBySkill: { skill: 'arcana', master: 3, legendary: 4 } })]),
    'N3xyK9keDm00oUY6': src('N3xyK9keDm00oUY6', 'Inner Fire (Naari)', [g('6DfLZBl8wKIV03Iq', 'at-will', 'primal')], { traditionChoice: ['primal', 'arcane'] }), // inner-fire-naari: Ignition
    'eeXyNpzNvPcuOflc': src('eeXyNpzNvPcuOflc', 'Springsoul', [g('uZK2BYzPnxUBnDjr', 'at-will', 'primal')], { traditionChoice: ['primal', 'arcane'] }), // springsoul: Tangle Vine
    'xunnqCkAszIlanLF': src('xunnqCkAszIlanLF', 'No Hands, No Problem', [g('pwzdSlJgYqN7bs2w', 'at-will', 'arcane')], { traditionChoice: ['arcane', 'occult'] }), // no-hands,-no-problem: Telekinetic Hand
    'yWawboNWFoJMVl0g': src('yWawboNWFoJMVl0g', 'Soul Warden Dedication', [g('kcelf6IHl3L9VXXg', 'at-will', 'divine')], { keyAbility: 'wis' }), // soul-warden-dedication: Vitality Lash
    'douVMHDuQQv8U8aq': src('douVMHDuQQv8U8aq', 'Lingering Chill', [g('IxhGEKl63R4QBvkj', 'at-will', 'primal')]), // lingering-chill: Frostbite
    'bTQVvkEuPj9QAiAi': src('bTQVvkEuPj9QAiAi', 'Time Mage Dedication', [g('BvNbDwFYaidKJG9j', 'at-will', 'arcane')], { traditionChoice: ANY_TRADITION }), // time-mage-dedication: Time Sense
    'Dq4JSejEdCzGNeTc': asked('Dq4JSejEdCzGNeTc', 'Arcane Tattoos', 'at-will', 'arcane'), // arcane-tattoos
    'UsJtnrqWOs7puRZa': asked('UsJtnrqWOs7puRZa', 'Dragon Spit', 'at-will', 'arcane'), // dragon-spit
    // kitsune-spell-familiarity: Daze, Forbidding Ward o Figment (il testo pre-Remaster dice Ghost Sound, che nel Remaster è Figment: le scelte salvate valgono ancora)
    'Zz7isE8Td2xDWqR8': pick('Zz7isE8Td2xDWqR8', 'Kitsune Spell Familiarity', ['4gBIw4IDrSfFHik4', 'RA7VKcen3p56rVyZ', '0zU8CPejjQFnhZFI'], 'at-will', 'divine', {},
        { renamedPicks: { 'atlgGNI1E1Ox3O3a': '0zU8CPejjQFnhZFI', 'ghost-sound': '0zU8CPejjQFnhZFI' } }),
    'mW9uhe3RorEJg6Mn': pick('mW9uhe3RorEJg6Mn', 'Nagaji Spell Familiarity', ['4gBIw4IDrSfFHik4', 'gpzpAAAJ1Lza2JVl', 'pwzdSlJgYqN7bs2w'], 'at-will', 'occult'), // nagaji-spell-familiarity
    'va2ftf1UpJ01LXVD': pick('va2ftf1UpJ01LXVD', 'Touch of the Sea', ['dDiOnjcsBFbAvP6t', 'eSL5hVT9gXrnRLtd'], 'at-will', 'primal'), // touch-of-the-sea

    // ---- Un incantesimo fisso ----
    'J8BSHRkmP3QLknwF': src('J8BSHRkmP3QLknwF', 'Beast Speaker', [g('BBvV7qoXGdw09q1C', 'at-will', 'primal', { heightenedRank: 2 })]), // beast-speaker: Speak with Animals costante
    'AGEr2Zby6Nc5g0bR': src('AGEr2Zby6Nc5g0bR', 'Stone Guardian', [g('lpT6LotUaQPfinjj', 'once-per-day', 'primal', { heightenedRankByLevel: HALF_LEVEL })]), // stone-guardian: Summon Elemental (terra)
    '3omfgwa6waDNj0Eg': src('3omfgwa6waDNj0Eg', 'Animal Soul Siblings', [g('BBvV7qoXGdw09q1C', 'once-per-day', 'primal')]), // animal-soul-siblings
    'sif4YKLU414BBNis': src('sif4YKLU414BBNis', 'Primal Proportions', [g('wzctak6BxOW8xvFV', 'once-per-10-minutes', 'primal', { heightenedRank: 2, heightenedRankByLevel: steps([12, 4]) })]), // primal-proportions: Enlarge
    'cdeVm8fTDzrP71Sw': src('cdeVm8fTDzrP71Sw', 'Lorefinder', [g('LQzlKbYjZSMFQawP', 'once-per-day', 'occult', { heightenedRankByLevel: steps([14, 5]) })]), // lorefinder: Locate
    '2leK1eGVcIBTmx6J': src('2leK1eGVcIBTmx6J', 'Unseen Passage', [g('zlnXpME1T2uvn8Lr', 'once-per-day', 'primal', { heightenedRankByLevel: HALF_LEVEL })]), // unseen-passage: Vanishing Tracks
    'u94fcPT5Oukqzql5': src('u94fcPT5Oukqzql5', 'Azarketi Purification', [g('qXTB7Ec9yYh5JPPV', 'once-per-10-minutes', 'primal')]), // azarketi-purification: Cleanse Cuisine
    'pt4oMtjAVGFQHtVw': src('pt4oMtjAVGFQHtVw', "Catrina's Presence", [g('b515AZlB0sridKSq', 'twice-per-day', 'divine', { heightenedRank: 2 })]), // catrina's-presence: Calm
    'ZTIM5YyCiNxIO3Mp': src('ZTIM5YyCiNxIO3Mp', 'Lingering Echoes', [g('FM3SmEW8N1FCRjqt', 'once-per-day', 'occult')]), // lingering-echoes: Talking Corpse
    'mlFDIQuh84VLj5IC': src('mlFDIQuh84VLj5IC', 'Plant Soul Siblings', [g('qvwIwJ9QBihy8R0t', 'once-per-day', 'primal')]), // plant-soul-siblings
    'XeFMWjJkZy2O7lou': src('XeFMWjJkZy2O7lou', 'Cloud Walk', [g('b5sGjGlBf58f8jn0', 'once-per-hour', 'arcane')]), // cloud-walk: Air Walk
    'VF5XFpzBlqUFd8Mw': src('VF5XFpzBlqUFd8Mw', 'Glass Skin', [g('2BV2yYPfVJ5zirZt', 'once-per-day', 'primal', { heightenedRankByLevel: steps([18, 6]) })]), // glass-skin: Mountain Resilience
    'EFowS1mD93OmBxqu': src('EFowS1mD93OmBxqu', "Prophet's Lockbox", [g('PERUlvKPtF7dMzN4', 'once-per-day', 'occult', { heightenedRank: 5 })]), // prophet's-lockbox
    // mortal-herald-dedication: Heal a metà livello per difetto; Harm (wdA52…) per chi ha la guarigione dal vuoto
    'XmvIQ4iJ2euOgLYb': src('XmvIQ4iJ2euOgLYb', 'Mortal Herald Dedication', ([['rfZpqmj0AIIdkVIs', false], ['wdA52JJnsuQWeyqz', true]] as const)
        .map(([spellId, voidHealing]) => g(spellId, 'once-per-day', 'divine', { voidHealing, heightenedRankByLevel: steps([12, 6], [14, 7], [16, 8], [18, 9], [20, 10]) }))),
    '7Lx8rsEbBJkg6C17': src('7Lx8rsEbBJkg6C17', 'Gift of the Moon', [g('YtesyvfAIwXOqISq', 'once-per-day', 'primal', { heightenedRank: 5, heightenedRankByLevel: steps([15, 6], [20, 10]) })]), // gift-of-the-moon: Moon Frenzy
    'aEcK9cX64xDrbzwH': src('aEcK9cX64xDrbzwH', 'I Sense Malevolence', [g('3ehSrqTAm7IPqbIZ', 'once-per-day', 'occult', { heightenedRank: 6 })]), // i-sense-malevolence: Spirit Sense
    'xSOpBaHbrjiaQsME': src('xSOpBaHbrjiaQsME', 'Linguistic Revival', [g('SwUiVavHKMWG7t5K', 'once-per-day', 'occult', { heightenedRank: 5 })]), // linguistic-revival: Truespeech
    'b5j3boj1iEcXSB9f': src('b5j3boj1iEcXSB9f', 'Reimagine', [g('y0Vy7iNL3ET8K00C', 'once-per-day', 'occult')]), // reimagine: Dreaming Potential
    'ACeqRSWr4CEwLZgO': src('ACeqRSWr4CEwLZgO', 'Shadow Pact', [g('TUj8eugNqAvB1vVR', 'at-will', 'divine', { heightenedRank: 5 })]), // shadow-pact: Creation quando si vuole (1 danno)
    'Y5w2BOMeZpbSC6Ss': src('Y5w2BOMeZpbSC6Ss', 'Spiritual Headhunter', [g('FM3SmEW8N1FCRjqt', 'once-per-day', 'primal')]), // spiritual-headhunter
    'NPVi1iPfY1GpiC8A': src('NPVi1iPfY1GpiC8A', 'Stone Soul Siblings', [g('YIMampGpij4Y30yE', 'once-per-day', 'primal')]), // stone-soul-siblings
    'wHxXVknciaD4X8Ch': src('wHxXVknciaD4X8Ch', 'Unrivaled Builder', [g('TUj8eugNqAvB1vVR', 'once-per-day', 'primal', { heightenedRank: 5 })]), // unrivaled-builder: Creation
    'kC92uxCvrxDkrCpO': src('kC92uxCvrxDkrCpO', 'Borrow Memories', [g('9BnhadUO8FMLmeZ3', 'once-per-day', 'occult')]), // borrow-memories: Mind Probe
    '8nCxI2SZ64UmMuRZ': src('8nCxI2SZ64UmMuRZ', 'Entities From Afar', [g('i1TvBID5QLyXrUCa', 'once-per-day', 'occult', { heightenedRankByLevel: steps([16, 6], [18, 7], [20, 8]) })], { keyAbilityIfNotCasting: { tradition: 'occult', keyAbility: 'int' } }), // entities-from-afar: Summon Entity
    'aOYnK0xe9DKFtx7d': src('aOYnK0xe9DKFtx7d', 'Innocent Butterfly', [g('VUMtDHr8CRwwr3Mj', 'once-per-day', 'arcane')]), // innocent-butterfly
    'ttWl0hOh9cdk7Zko': src('ttWl0hOh9cdk7Zko', 'Receive Prayers', [g('Hnc7eGi7vyZenAIm', 'once-per-day', 'divine', { heightenedRank: 5 })]), // receive-prayers: Breath of Life
    'F7Ao9p17ocf3JVvy': src('F7Ao9p17ocf3JVvy', 'Shadow Power', [g('IqJ9URobmJ9L9UBG', 'once-per-day', 'occult', { heightenedRankByLevel: steps([13, 6], [15, 7], [17, 8], [19, 9]) })]), // shadow-power: Shadow Blast, un rango sotto gli incantesimi di focalizzazione
    'jSu9h6UvZtUJ7InD': src('jSu9h6UvZtUJ7InD', 'Fey Life', [g('hs7h8f4Z1ZNdUt3s', 'once-per-day', 'primal', { heightenedRank: 7, heightenedRankByLevel: steps([18, 8], [20, 9]) })]), // fey-life: Summon Fey
    'DFA3qFdvSD5uHBKI': src('DFA3qFdvSD5uHBKI', 'Realm Strider', [g('VlNcjmYyu95vOUe8', 'at-will', 'divine', { heightenedRank: 4 })]), // realm-strider: Translocate
    'ZXLbIgL3NNplgnuB': src('ZXLbIgL3NNplgnuB', 'Shared Dream', [g('rwCh2qTYPA44KEoK', 'once-per-day', 'occult')]), // shared-dream: Dream Council
    'TafPYNuDBD2GEAxQ': src('TafPYNuDBD2GEAxQ', 'Ascendant Blood', [g('5bTt2CvYHPvaR7QQ', 'twice-per-week', 'arcane')], { traditionChoice: ANY_TRADITION, traditionFromDragonblood: true }), // ascendant-blood: Interplanar Teleport
    'LoZY48txEgHZxewj': src('LoZY48txEgHZxewj', "Azaersi's Roads", [g('5bTt2CvYHPvaR7QQ', 'twice-per-week', 'primal')]), // azaersi's-roads
    '715iDDXFPguSO9Or': src('715iDDXFPguSO9Or', 'Bend Space', [g('69L70wKfGDY66Mk9', 'once-per-day', 'occult')]), // bend-space: Teleport
    'fjzxzlHhiORtV7Ll': src('fjzxzlHhiORtV7Ll', 'Boneyard Acquaintance', [g('jQdm301h6e8hIY4U', 'once-per-day', 'divine', { heightenedRank: 9 })]), // boneyard-acquaintance: Spiritual Guardian
    'TH4mB4nyHqmBAOnR': src('TH4mB4nyHqmBAOnR', "Jotun's Transposition", [g('5bTt2CvYHPvaR7QQ', 'twice-per-week', 'occult')]), // jotun's-transposition
    'qGJ9vZbDpYPdD1UR': src('qGJ9vZbDpYPdD1UR', 'Nodal Regeneration', [g('2Vkd1IxylPceUAAF', 'once-per-day', 'primal')]), // nodal-regeneration: Regenerate (tradizione non detta: primevo, come gli altri surki)
    'ABx8keV4c43gEmeN': src('ABx8keV4c43gEmeN', 'Pierce the Light', [g('5bTt2CvYHPvaR7QQ', 'twice-per-week', 'occult')]), // pierce-the-light
    '20eTy6lRpCnMymTp': src('20eTy6lRpCnMymTp', "This is What it's Like to Die", [g('MJx7DmjsWYzDZ3a4', 'once-per-day', 'occult')]), // this-is-what-it's-like-to-die: Phantasmagoria
    'hBCK5r3Jjd719Ydk': src('hBCK5r3Jjd719Ydk', 'This Time, Bring the Body', [g('D2nPKbIS67m9199U', 'once-per-day', 'occult', { heightenedRank: 9 })]), // this-time,-bring-the-body: Ethereal Jaunt
    'drcZf55HVsTnnTcF': src('drcZf55HVsTnnTcF', 'Soul Vessel Mount', [g('GYmXvS9NJ7QwfWGg', 'once-per-day', 'divine', { castCost: 'mythicPoint' })]), // soul-vessel-mount: Seize Soul
    'Rbp08BSSzwpkWVjh': src('Rbp08BSSzwpkWVjh', 'Terrifying Countenance', [g('O6VQC1Bs4aSYDa6R', 'once-per-day', 'occult')]), // terrifying-countenance: Mask of Terror
    'opeP0JF9WGmNG0pb': src('opeP0JF9WGmNG0pb', "Avatar's Audience", [g('5bTt2CvYHPvaR7QQ', 'once-per-day', 'divine')]), // avatar's-audience
    '4KxG9QC6jPn2CJeZ': src('4KxG9QC6jPn2CJeZ', 'Enter Divine Realm', [g('5bTt2CvYHPvaR7QQ', 'once-per-day', 'divine')]), // enter-divine-realm
    'Ju03TtaUBaaJ0Yq7': src('Ju03TtaUBaaJ0Yq7', 'Moment of Apotheosis', [g('ckUOoqOM7Kg7VqxB', 'once-per-day', 'divine')]), // moment-of-apotheosis: Avatar

    // ---- Più incantesimi fissi ----
    'RJUOhUSxkNuZabQi': src('RJUOhUSxkNuZabQi', 'Fade Presence', [ // fade-presence
        g('XXqE1eY3w3z6xJCB', 'once-per-hour', 'occult', { heightenedRank: 2 }), g('gIdDLrbswTV3OBJy', 'once-per-hour', 'occult', { heightenedRank: 2 }),
    ]),
    'dCCVqIcYrhCp3Bzl': src('dCCVqIcYrhCp3Bzl', 'Sound Mirror', [ // sound-mirror: Silence, Ventriloquism, Figment
        g('gIdDLrbswTV3OBJy', 'once-per-day', 'occult', { heightenedRank: 2 }), g('yV7Ouzaoe7DHLESI', 'once-per-day', 'occult', { heightenedRank: 1 }), g('0zU8CPejjQFnhZFI', 'at-will', 'occult'),
    ]),
    'jBHDVsTVOBeoMoO4': src('jBHDVsTVOBeoMoO4', 'Greater Magical Edification', [ // greater-magical-edification: Translate, Mindlink, Secret Page
        g('vTQvfYu2llKQedmY', 'once-per-day', 'occult'), g('D442XMADp01qJ7Cs', 'once-per-day', 'occult'), g('VVAZPCvd4d90qVA1', 'once-per-day', 'occult', { heightenedRankByLevel: HALF_LEVEL }),
    ]),
    'DPaZurhC9uyIWPcu': src('DPaZurhC9uyIWPcu', 'Magical Adaptation', [ // magical-adaptation: Darkvision, Gecko Grip, Water Breathing (4°)
        g('pZTqGY1MLRjgKasV', 'once-per-day', 'primal'), g('5KobTMrZeZxuXMgl', 'once-per-day', 'primal'), g('MZGkMsPBztFN0pUO', 'once-per-day', 'primal', { heightenedRank: 4 }),
    ]),
    'AE1td51wdCoBuBDm': src('AE1td51wdCoBuBDm', 'Celestial Rebirth', [ // celestial-rebirth: Breath of Life, Heal, Raise Dead (ogni lancio costa 1 Punto Mitico)
        g('Hnc7eGi7vyZenAIm', 'once-per-day', 'divine', { heightenedRank: 5 }), g('rfZpqmj0AIIdkVIs', 'twice-per-day', 'divine', { heightenedRank: 7 }),
        g('IkGYwHRLhkuoGReG', 'at-will', 'divine', { heightenedRank: 10, castCost: 'mythicPoint' }),
    ]),
    'fhwO3N3VoZ0ZpfjU': src('fhwO3N3VoZ0ZpfjU', 'Accursed Magic', [ // accursed-magic: Claim Curse, Seal Fate (10°), Inevitable Disaster (12°)
        g('5OcZ3HBkrRFhSWCz', 'once-per-day', 'occult'), g('gfKhtVsXF3HKSdmY', 'once-per-day', 'occult', { minLevel: 10 }), g('8THDHP0UC7SgOYYF', 'once-per-day', 'occult', { minLevel: 12 }),
    ], { keyAbility: 'wis' }),

    // ---- A scelta ----
    'xlPT1vT8pkgV3iCp': either('xlPT1vT8pkgV3iCp', "Colugo's Traversal", ['TTwOKGqmZeKSyNMH', 'Q7QQ91vQtyi1Ux36'], 'primal', { heightenedRankByLevel: steps([9, 3]) }), // colugo's-traversal
    'llWKddRiyUHouaZx': either('llWKddRiyUHouaZx', 'Empathic Calm', ['b515AZlB0sridKSq', '8xRzLhwGL7Dgy3EZ'], 'occult', { heightenedRankByLevel: HALF_LEVEL }), // empathic-calm
    'ceQ09tTO4M7qwHXv': either('ceQ09tTO4M7qwHXv', "The Moon Weaver's Art", ['2oH5IufzdESuYxat', 'nX85Brzax9f650aK'], 'occult'), // the-moon-weaver's-art
    'lH8FwUM9bX9rpVsa': pick('lH8FwUM9bX9rpVsa', 'Dream Magic', ['yM3KTTSAIHhyuP14', 'o4lRVTwSxnOOn5vl'], 'once-per-day', 'occult', { heightenedRank: 4 }, { keyAbility: 'wis' }), // dream-magic
    'Q1lGguNI4SqPwgVn': src('Q1lGguNI4SqPwgVn', 'Dragon Prince', [g('JcobNl4iE9HmMYtE', 'once-per-day', 'arcane', { heightenedRank: 3, heightenedRankByLevel: steps([12, 4], [15, 5], [18, 6]) })]), // dragon-prince: un rango in più al 12° e ogni 3 livelli
    'PajUTojvRtTTEPPQ': either('PajUTojvRtTTEPPQ', 'Ancestral Healer', ['EfFMLVbmkBWmzoLF', 'Et8RSCLx8w7uOLvo'], 'occult', { heightenedRank: 4 }), // ancestral-healer
    'sSdlbJYQQD2TwIIb': either('sSdlbJYQQD2TwIIb', 'Light-Bending Jewel', ['XXqE1eY3w3z6xJCB', 'VlNcjmYyu95vOUe8'], 'occult', { heightenedRank: 4 }), // light-bending-jewel
    'KVF2c1ixGkbG6Idi': pick('KVF2c1ixGkbG6Idi', 'Font of Life or Death', ['rfZpqmj0AIIdkVIs', 'wdA52JJnsuQWeyqz'], 'three-per-day', 'divine', { heightenedRank: 8 }), // font-of-life-or-death
    'f8gIyes8j3A5GEzy': either('f8gIyes8j3A5GEzy', 'Seat of Power', ['SUKaxVZW2TlM8lu0', 'Et8RSCLx8w7uOLvo'], 'divine', { heightenedRank: 4 }), // seat-of-power
    'oENdQsSog4pPugVA': either('oENdQsSog4pPugVA', 'Reprisal of the Fallen', ['hghGRzOSzEl4UXdS', 'FEsuyf203wTNE2et'], 'occult', { heightenedRank: 9 }), // reprisal-of-the-fallen
    'kHZ6OCP0Yj2xBvHB': pick('kHZ6OCP0Yj2xBvHB', 'Spiritual Echo', ['3ehSrqTAm7IPqbIZ', 'HTou8cG05yuSkesj', '4GE2ZdODgIQtg51c', 'TUj8eugNqAvB1vVR', 'TaaMEYdZXQXF0Sks'], 'once-per-day', 'occult', { heightenedRank: 4 }), // spiritual-echo
    'JlkkYedPyWLShuka': pick('JlkkYedPyWLShuka', 'Kitsune Spell Expertise', ['LiGbewa9pO0yjbsY', 'YvXKGlHOt7mdW2jZ', 'Ucf8eynbZMfUucjE'], 'once-per-day', 'divine', { heightenedRank: 5 }), // kitsune-spell-expertise
    'iJrjzLnLJkvQgrbS': either('iJrjzLnLJkvQgrbS', 'Hurricane Swing', ['9AAkVUCwF6WVNNY2', 'g8QqHpv2CWDwmIm1'], 'primal', { heightenedRank: 6, conditionKey: 'spells.innate.condition.slashingCritical' }), // hurricane-swing (si lancia dopo un critico)
    // «Use mythic proficiency to determine any attack rolls or spell DCs» (the three Runelord Magic feats)
    'Af7vcTToxetHThj4': pick('Af7vcTToxetHThj4', 'Avenging Runelord Dedication', RUNELORD_SPELLS, 'once-per-day', 'arcane', { heightenedRankByLevel: HALF_LEVEL },
        { pool: sinPool(RUNELORD_SPELLS, 6), mythicProficiency: true }), // avenging-runelord-dedication
    'UTgVD8LwSjFVMlqc': pick('UTgVD8LwSjFVMlqc', 'Expanded Runelord Magic', EXPANDED_RUNELORD_SPELLS, 'once-per-day', 'arcane', { heightenedRankByLevel: HALF_LEVEL },
        { pool: sinPool(EXPANDED_RUNELORD_SPELLS, 7, 'Af7vcTToxetHThj4'), mythicProficiency: true }), // expanded-runelord-magic
    'JL8t7JFnv1xygVrU': pick('JL8t7JFnv1xygVrU', 'Advanced Runelord Magic', ADVANCED_RUNELORD_SPELLS, 'once-per-day', 'arcane', { heightenedRankByLevel: HALF_LEVEL },
        { pool: sinPool(ADVANCED_RUNELORD_SPELLS, 9, 'Af7vcTToxetHThj4'), mythicProficiency: true }), // advanced-runelord-magic
    'ngNzsvIpnj1iLfSC': src('ngNzsvIpnj1iLfSC', 'Anarchic Arcana', [], { // anarchic-arcana: i due tiri di 1d12 delle preparazioni
        spellSelections: [1, 2].map(roll => ({
            key: `roll${roll}`, label: `Roll ${roll}`, labelIt: `Tiro ${roll}`, frequency: 'once-per-day' as const, tradition: 'divine' as const, heightenedRank: 2, filter: { spellIds: ANARCHIC_SPELLS },
        })),
    }),
    'lbiFj4At5BxotaNY': dracomancer('lbiFj4At5BxotaNY', 'Dracomancer', [1, 2]), // dracomancer
    'I9cJYC7anz7HmpcJ': dracomancer('I9cJYC7anz7HmpcJ', 'Elite Dracomancer', [3, 4], 'lbiFj4At5BxotaNY'), // elite-dracomancer

    // ---- Fate ed Enlarge a due varianti ----
    'dIIqejy4JAVuF0I8': { // fey-influence: l'incantesimo della creatura scelta
        id: 'dIIqejy4JAVuF0I8', type: 'feat', name: 'Fey Influence',
        spells: choice => { const spell = feyPick(choice).spell; return spell ? [g(spell, 'once-per-day', 'primal')] : []; },
    },
    'IzNyByUBNH94MDOr': { // fey-ascension: la stessa creatura di Fey Influence
        id: 'IzNyByUBNH94MDOr', type: 'feat', name: 'Fey Ascension',
        spells: choice => FEY_ASCENSION[feyPick(choice).creature ?? ''] ?? [],
        choiceFromFeat: { featId: 'dIIqejy4JAVuF0I8', flag: 'feyInfluence' },
    },
    'CFNjlHpVUit4ygaf': src('CFNjlHpVUit4ygaf', 'Unfettered Growth', [], { // unfettered-growth: Enlarge, scelta permanente
        variants: [
            { value: 'rank2', labelKey: 'featChoice.enlargeRank2', grants: [g(ENLARGE, 'twice-per-day', 'primal', { heightenedRank: 2 })] },
            { value: 'rank4', labelKey: 'featChoice.enlargeRank4', grants: [g(ENLARGE, 'once-per-day', 'primal', { heightenedRank: 4 })] },
        ],
    }),

    // ---- Centauri «Speaker»: divino (Faithspeaker) o primevo (Greenspeaker) ----
    'gVCP5lZEWviHMGdV': { // speaker-in-training: Bless o Fleet Step secondo la domanda del talento (Faithspeaker / Greenspeaker)
        id: 'gVCP5lZEWviHMGdV', type: 'feat', name: 'Speaker in Training',
        spells: choice => choice === 'faithspeaker' ? [g('XSujb7EsSwKl19Uu', 'once-per-day', 'divine')]
            : choice === 'greenspeaker' ? [g('aEM2cttJ2eYcLssW', 'once-per-day', 'primal')] : [],
    },
    'J7j6sSIdkwMwoZTx': src('J7j6sSIdkwMwoZTx', "Speaker's Defense", [], { // speaker's-defense
        traditionChoice: ['divine', 'primal'], // chiesta solo senza Speaker in Training (eredità Budding Speaker)
        traditionFromFeat: SPEAKER_IN_TRAINING,
        spellsByTradition: {
            divine: [g('d7Lwx6KAs47MtF0q', 'once-per-day', 'divine'), g('HTou8cG05yuSkesj', 'once-per-day', 'divine')], // Share Life, Status
            primal: [g('J6vNvrUT3b1hx2iA', 'once-per-day', 'primal'), g('5esP2GVzvxWsMgaX', 'once-per-day', 'primal')], // Entangling Flora, Environmental Endurance
        },
    }),
};
