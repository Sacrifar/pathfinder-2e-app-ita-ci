/**
 * Name of a toggle that comes from a Foundry `RollOption` rule (the group title in the situational panel).
 *
 * The atom (`fighters-fork:fluid-length`) is only a slug. The name the player should read is, in order:
 *  1. the rule's own Foundry label (`PF2E.SpecificRule.Equipment.FightersFork.FluidLengthLabel`): Italian from `ROLL_OPTION_LABEL_IT`,
 *     English prettified from the key («Fluid Length»);
 *  2. without a label, the (translated) name of the one item / feat that owns the option (`chimeras-claw` → the item).
 * An option owned by several sources with different labels (`spellshape`) has no single name: undefined, the panel keeps its own fallback.
 *
 * The index is read lazily (never at module level: the game data is loaded after the start).
 */
import { getArmor, getFeats, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { localizeSourceName } from './sourceNameLabel';
import { localizeTrait } from './traitLabel';

/** Italian text of the Foundry labels of toggleable roll options (unofficial translations, glossary names). */
export const ROLL_OPTION_LABEL_IT: Record<string, string> = {
    'PF2E.SpecificRule.Equipment.FightersFork.FluidLengthLabel': 'Lunghezza Fluida',
    // Le due sedie di Howl of the Wild (Sopramarina e dello Scavatore) hanno la stessa etichetta; «Sedia» come in equipment.it.json
    'PF2E.SpecificRule.Equipment.Chair.ToggleLabel': 'Sedia',
    // Interruttore degli strumenti musicali (Aracnoliuto): etichetta dell'interfaccia, approvata dal coordinatore
    'PF2E.SpecificRule.PlayingItem': 'Strumento in uso',
};

interface OptionInfo { labels: Set<string>; sources: Set<string> }
let index: Map<string, OptionInfo> | null = null;

function buildIndex(): Map<string, OptionInfo> {
    const map = new Map<string, OptionInfo>();
    const sources = [...getGear(), ...getFeats(), ...getWeapons(), ...getArmor(), ...getShields()] as Array<{ name: string; rules?: unknown[] }>;
    for (const src of sources) {
        for (const raw of src.rules ?? []) {
            const rule = raw as Record<string, unknown>;
            if (rule.key !== 'RollOption' || rule.toggleable !== true || typeof rule.option !== 'string') continue;
            const info = map.get(rule.option) ?? { labels: new Set<string>(), sources: new Set<string>() };
            if (typeof rule.label === 'string') info.labels.add(rule.label);
            info.sources.add(src.name);
            map.set(rule.option, info);
        }
    }
    return map;
}

/** Reset of the lazy index (tests with different data). */
export function resetRollOptionIndex(): void { index = null; }

/** «PF2E.SpecificRule.Equipment.FightersFork.FluidLengthLabel» → «Fluid Length» (the suffix words Label / Toggle / Prompt / RollOptionLabel are dropped) */
export function prettifyFoundryLabel(key: string): string {
    const parts = key.split('.');
    let last = parts[parts.length - 1];
    // «ToggleLabel», «RollOptionLabel»: drop every suffix word, then the name is what is left (or the part before when nothing is)
    for (let guard = 0; guard < 3; guard++) last = last.replace(/(RollOption|Label|Toggle|Title|Prompt)$/, '');
    if (!last && parts.length > 1) last = parts[parts.length - 2];
    return last.replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim();
}

/**
 * Names fixed per atom, for the toggles whose Foundry label is a prompt shared by several options («…CodexofDestructionAndRenewal.Prompt» serves both
 * `spell-type` and `worldsphere-type`) or a generic word («…Amp.Toggle»). Each Italian name comes from a name already in the data:
 *  - amp-spell «Amp»: `psychic.amp.tab` (it.ts); blood-magic «Magia del Sangue»: `sorcerer.bloodMagic`; second-blood-magic: `sorcerer.bloodMagicSecond`;
 *  - spell-shift «Mutaincantesimi»: «Dedizione Mutaincantesimi» (translations.ts, Spellshifter Dedication); spell-trickster «Truffatore Magico»: glossary;
 *  - spell-type: «Codice della Distruzione e del Rinnovamento» (equipment.it.json); worldsphere-type: «Gravità della Sfera del Mondo» (Worldsphere Gravity);
 *  - unstable-state «Funzione Instabile»: `invDistract.noUnstable` (it.ts, «funzione instabile»); walking-cauldron-walking: «Calderone Ambulante» (equipment.it.json).
 * To approve (no name in the data, proposed from the glossary): alternate-amp «Amp alternativo», environment:severe-cold «Freddo intenso» (cold = freddo).
 */
const ROLL_OPTION_NAME: Record<string, { it: string; en: string }> = {
    // Exemplar transcendence actions and Compliant Gold's reach (names of the actions / feat in actions.it.json, feats.it.json)
    'rejoin-in-flight': { it: 'Ricongiungersi in Volo', en: 'Rejoin in Flight' },
    'burn-out-of-time': { it: 'Bruciare Fuori dal Tempo', en: 'Burn out of Time' },
    'heaven-rains-an-ending': { it: 'Il Cielo Porta una Fine', en: 'Heaven Rains an Ending' },
    'fracture-mountains': { it: 'Fratturare le Montagne', en: 'Fracture Mountains' },
    'flowing-spirit-strike': { it: 'Colpo dello Spirito Fluente', en: 'Flowing Spirit Strike' },
    'alternate-amp': { it: 'Amp alternativo', en: 'Alternate Amp' },
    'amp-spell': { it: 'Amp', en: 'Amp' },
    'blood-magic': { it: 'Magia del Sangue', en: 'Blood Magic' },
    'second-blood-magic': { it: 'Secondo effetto di Magia del Sangue', en: 'Second Blood Magic' },
    'environment:severe-cold': { it: 'Freddo intenso', en: 'Severe Cold' },
    'spell-shift': { it: 'Mutaincantesimi', en: 'Spellshifter' },
    // Switch of a library effect: the index below reads feats and items only
    'one-with-the-spirits-damage': { it: 'Danno spirituale (Uno con gli Spiriti)', en: 'Spirit damage (One with the Spirits)' },
    'spell-trickster': { it: 'Truffatore Magico', en: 'Spell Trickster' },
    'spell-type': { it: 'Codice della Distruzione e del Rinnovamento', en: 'Codex of Destruction and Renewal' },
    'worldsphere-type': { it: 'Gravità della Sfera del Mondo', en: 'Worldsphere Gravity' },
    'unstable-state': { it: 'Funzione Instabile', en: 'Unstable Function' },
    'walking-cauldron-walking': { it: 'Calderone Ambulante', en: 'Walking Cauldron' },
    // Interruttori che accendono un terreno (Root Boots, Violin of the Waves, Staff of the Dreamlands): l'etichetta Foundry è un testo inglese.
    // Nomi approvati dall'utente il 2026-11-26; come condizione l'atomo resta «Terreno: …»
    'terrain:forest': { it: 'Foresta', en: 'Forests' },
    'terrain:ocean': { it: "Vicino all'oceano", en: 'Near the Ocean' },
    'terrain:dreamlands': { it: 'Nelle Terre dei Sogni', en: 'In the Dreamlands' },
    // Azione «Take Cover» (translations.ts: «Andare in Copertura») con lo scudo torre alzato: riga del pannello situazionale (lotto I4)
    'take-cover': { it: 'Andare in Copertura', en: 'Take Cover' },
    // Copertura maggiore da prono (errataSystem coverRules): il bonus alla CA vale solo contro gli attacchi a distanza
    'self:effect:cover-vs-ranged': { it: 'Contro attacchi a distanza', en: 'Against ranged attacks' },
    // Decisa dal coordinatore: l'etichetta Foundry è un testo letterale e l'attivazione non ha una resa nei dati (l'oggetto: «Balestra da Guerra Jistkan», equipment.it.json)
    'bolt-of-war': { it: 'Balestra da Guerra Jistkan – Dardo di Guerra', en: 'Jistkan War Crossbow - Bolt of War' },
    // Iris of the Sky, «Activate—Sear the Sky»: l'oggetto ha il nome dei dati («Iride del Cielo», equipment.it.json); «Ardere il Cielo» (Sear the Sky) approvato dall'utente
    'solar-flame': { it: 'Iride del Cielo – Ardere il Cielo', en: 'Iris of the Sky - Sear the Sky' },
    // Interruttori propri delle armi (fix QA giro I, revisione di #210): «oggetto (equipment.it.json) – attivazione», nomi approvati dall'utente
    'drink-life': { it: 'Lama Succhiasangue – Bere la Vita', en: 'Blood-Drinker Blade - Drink Life' },
    'chop-down': { it: 'Intagliatore – Abbattere', en: 'Carver-cutter - Chop Down' },
    'chimera-flail:pouncing-whirl': { it: 'Flagello della Chimera – Turbine Balzante', en: 'Chimera Flail - Pouncing Whirl' },
    'chimera-flail:stride-half': { it: 'Flagello della Chimera – Avanzare a Metà', en: 'Chimera Flail - Stride Half' },
    'chimera-flail:charging-horns': { it: "Flagello della Chimera – Corna all'Assalto", en: 'Chimera Flail - Charging Horns' },
    'chimera-flail:bursting-breath-used': { it: 'Flagello della Chimera – Soffio Esplosivo usato', en: 'Chimera Flail - Bursting Breath Used' },
    'chimera-flail:pouncing-whirl-used': { it: 'Flagello della Chimera – Turbine Balzante usato', en: 'Chimera Flail - Pouncing Whirl Used' },
    'chimera-flail:charging-horns-used': { it: "Flagello della Chimera – Corna all'Assalto usate", en: 'Chimera Flail - Charging Horns Used' },
    'alkenstar-criminal': { it: 'Difensore del Ducato – Concentrato su un criminale di Alkenstar', en: 'Duchy Defender - Focused on an Alkenstar Criminal' },
    'lit-fire-poi': { it: 'Poi di Fuoco – Acceso', en: 'Fire Poi - Lit' },
    'grow-icicles': { it: 'Martello del Ghiacciaio – Far Crescere Ghiaccioli', en: 'Glacier Hammer - Grow Icicles' },
    'reactive-snap': { it: "Clava a Testa d'Idra – Morso Reattivo", en: 'Hydra Head Club - Reactive Snap' },
    'mageslayer': { it: 'Ammazzamaghi – contro incantatori arcani', en: 'Mageslayer - vs. Arcane casters' },
    'target:oathbow': { it: 'Arco del Giuramento – Il bersaglio è quello giurato', en: "Oathbow - Target is Oathbow's sworn target" },
    'retribution-axe': { it: "Ascia della Retribuzione – Il bersaglio è l'ultima creatura che ti ha ferito", en: 'Retribution Axe - Target was last creature to damage you' },
    'stoke-flames': { it: 'Spada Fumante – Attizzare le Fiamme', en: 'Smoking Sword - Stoke Flames' },
    'electrify': { it: 'Martello della Tempesta – Elettrizzare', en: 'Storm Hammer - Electrify' },
    'hunters-bow-extra-dice': { it: 'Arco del Cacciatore – Dadi Extra', en: "Hunter's Bow - Extra Dice" },
    'used-elemental-form': { it: 'Lama Dorata di Mzali – Forma Elementale usata', en: 'Golden Blade of Mzali - Elemental Form Used' },
    'tear-teeth': { it: 'Mazza Rosso Sangue – Strappare i Denti', en: 'Blood Red Bludgeon - Tear Teeth' },
    // «Doppio Colpo Velenoso» approvato dall'utente il 2026-11-27
    'twin-venom-strike': { it: "Fasce alle Mani dell'Anfisbena – Doppio Colpo Velenoso", en: 'Amphisbaena Handwraps - Twin Venom Strike' },
    'expanded-buckler': { it: 'Scudo di Virgulto – Brocchiere Espanso', en: 'Sapling Shield - Expanded Buckler' },
    'unexpected-strike': { it: 'Marchio della Testa Fessa – Colpo Inaspettato', en: 'Cleft Head Marking - Unexpected Strike' },
    'bored-weapon': { it: 'Cacciatore Vanitoso – Annoiato', en: 'Boastful Hunter - Bored' },
    'insulted-weapon': { it: 'Cacciatore Vanitoso – Insultato', en: 'Boastful Hunter - Insulted' },
};

/**
 * The activation part of a weapon switch's name («Lama Succhiasangue – Bere la Vita» → «Bere la Vita»), for the «only if» / «not:» conditions that name the same atom: one atom, one name
 * (the situational row and the conditions of the dice window say the same). Only the fixed names that carry an «item – activation» form; undefined for any other atom.
 */
export function weaponSwitchActivationName(atom: string, language: string): string | undefined {
    const fixed = ROLL_OPTION_NAME[atom];
    if (!fixed) return undefined;
    const it = language === 'it';
    const name = it ? fixed.it : fixed.en;
    const sep = it ? ' – ' : ' - ';
    const i = name.indexOf(sep);
    return i > 0 ? name.slice(i + sep.length) : undefined;
}

/** True when the atom has a name fixed in the table above (a translated one, not the English text of the Foundry key) */
export function hasFixedRollOptionName(atom: string): boolean { return atom in ROLL_OPTION_NAME; }

/** Atoms whose Italian name is a proposal still to be approved (no name in the data or the glossary) */
export const ROLL_OPTION_NAMES_TO_APPROVE = ['alternate-amp', 'environment:severe-cold'] as const;

/** Name of items that share one option with a name per rank («Sapling Shield (Greater)», «Wand of Widening (3rd-Rank Spell)»): the name without the rank, when it is the same for all */
function commonSourceName(sources: Set<string>, language: string): string | undefined {
    const names = new Set([...sources].map(s => localizeSourceName(s, language).replace(/\s*\([^)]*\)\s*$/, '')));
    return names.size === 1 ? [...names][0] : undefined;
}

export function rollOptionToggleName(atom: string, language: string): string | undefined {
    const fixed = ROLL_OPTION_NAME[atom];
    if (fixed) return language === 'it' ? fixed.it : fixed.en;
    index ??= buildIndex();
    const info = index.get(atom);
    if (!info) return undefined;
    if (info.labels.size === 1) {
        const key = [...info.labels][0];
        if (language === 'it' && ROLL_OPTION_LABEL_IT[key]) return ROLL_OPTION_LABEL_IT[key];
        // «PF2E.TraitSpellshape»: a trait, named as everywhere else (Italian from the trait table)
        const trait = /^PF2E\.Trait(\w+)$/.exec(key)?.[1];
        if (trait) return localizeTrait(trait.charAt(0).toLowerCase() + trait.slice(1), language, undefined, true);
        return key.startsWith('PF2E.') ? prettifyFoundryLabel(key) : key;
    }
    if (info.labels.size === 0 && info.sources.size === 1) return localizeSourceName([...info.sources][0], language);
    if (info.labels.size === 0) return commonSourceName(info.sources, language);
    return undefined;
}
