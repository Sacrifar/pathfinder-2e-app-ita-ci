/**
 * Etichette delle scelte degli oggetti (modalità: stagione dello Scialle, testa della Chimera's Claw, senso della
 * Visiera Pharasmina…) e degli atomi di predicato che le nominano ("chimeras-claw:dragon-head").
 *
 * Il valore della scelta è lo slug Foundry (le etichette Foundry sono chiavi di localizzazione assenti dal repo):
 * una sola tabella IT per valore, con ripiego sull'inglese (frase con l'iniziale maiuscola). Le traduzioni italiane
 * sono non ufficiali: coerenti con docs/GLOSSARIO-IT.md.
 */
import { skills as skillDefinitions } from '../data/skills';
import { localizeTrait, traitNameIt } from './traitLabel';
import { foundryOptionLabelTranslationsIt, getContentNameItBySlug } from '../data/translations';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { foundrySlug } from './foundrySlug';
import { inShownOrder } from './planOptionOrder';

/** I nomi che le opzioni di una famiglia di chiavi Foundry hanno già («deaths-head» -> chiave «…DeathsHead»): una sola fonte per scheda e condizioni */
function optionNames(family: string, values: string[]): Record<string, string> {
    return Object.fromEntries(values.map(value => [value, foundryOptionLabelTranslationsIt[family + value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')]]));
}

/** Italiano dei valori di scelta che non sono già un tipo di danno, un'abilità o un tratto. */
export const CHOICE_LABEL_IT: Record<string, string> = {
    // Specialità di Artigianato Specialistico e marchi di Hold Mark: gli stessi nomi delle opzioni del talento
    ...optionNames('PF2E.SpecificRule.SpecialtyCrafting.', ['alchemy', 'artistry', 'blacksmithing', 'bookmaking', 'glassmaking', 'leatherworking', 'pottery', 'shipbuilding', 'stonemasonry', 'tailoring', 'weaving', 'woodworking']),
    ...optionNames('PF2E.SpecificRule.Orc.HoldMark.', ['burning-sun', 'deaths-head', 'defiled-corpse', 'empty-hand']),
    // Chimera's Claw / Chimera Flail
    'cat-head': 'Testa di gatto',
    'dragon-head': 'Testa di drago',
    'goat-head': 'Testa di capra',
    lion: 'Leone',
    goat: 'Capra',
    // Chimera Flail: capacità delle teste (nomi dal testo tradotto dell'oggetto, equipment-combat.it.json) e condizioni "già usata"
    'bursting-breath-used': 'Soffio Esplosivo usato',
    // (gli stessi nomi della riga del pannello: rollOptionToggleName.ts, nomi approvati dall'utente nel fix QA giro I-2)
    'pouncing-whirl': 'Turbine Balzante',
    'pouncing-whirl-used': 'Turbine Balzante usato',
    'stride-half': 'Mezza Falcata',
    'charging-horns': "Corna all'Assalto",
    'charging-horns-used': "Corna all'Assalto usate",
    // Specialità dell'Esecutore Virtuoso (predicato "action:perform:<specialità>")
    acting: 'Recitazione',
    comedy: 'Commedia',
    dance: 'Danza',
    keyboards: 'Tastiere',
    oratory: 'Oratoria',
    percussion: 'Percussioni',
    singing: 'Canto',
    strings: 'Archi',
    winds: 'Fiati',
    // Esibizione del Ballerino Virtuoso ("action:perform:opera" / "action:perform:act")
    opera: 'Opera',
    act: 'Recitazione',
    // Altre specialità di Esibirsi e opzioni di predicato di talenti (Virtuoso, Oracolo): termini già usati nei testi tradotti
    // (tabella delle specialità di Prestazione Virtuosa, Esibirsi, Predizione del Futuro, profezia)
    'play-an-instrument': 'Suonare uno Strumento',
    'story-telling': 'Narrazione',
    'fortune-telling': 'Predizione del Futuro',
    lute: 'Liuto',
    prophecy: 'Profezia',
    // Pharasmin Visor
    'pierce-the-night': 'Penetrare la notte',
    'reveal-the-unseen': "Rivelare l'invisibile",
    'see-through-death': 'Vedere oltre la morte',
    // Shawl of Seasons
    spring: 'Primavera',
    summer: 'Estate',
    fall: 'Autunno',
    winter: 'Inverno',
    // Cloak of Waves & Clouds
    fly: 'Volo',
    swim: 'Nuoto',
    // Codex of Destruction and Renewal
    destruction: 'Distruzione',
    renewal: 'Rinnovamento',
    // Dragon Breath Scale
    conspirator: 'Cospiratore',
    diabolic: 'Diabolico',
    empyreal: 'Empireo',
    fortune: 'Fortuna',
    horned: 'Cornuto',
    mirage: 'Miraggio',
    omen: 'Presagio',
    // Faith Tattoo
    none: 'Nessuna',
    // Four-Ways Dogslicer (rune di proprietà)
    flaming: 'Fiammeggiante',
    frost: 'Gelida',
    shock: 'Folgorante',
    // Mechanical Torch
    cone: 'Cono',
    radius: 'Emanazione',
    // Shadow Signet
    'fortitude-dc': 'CD su Tempra',
    'reflex-dc': 'CD su Riflessi',
    // Conoscenze degli oggetti eroici
    'demon-lore': 'Conoscenza (Demoni)',
    'architecture-lore': 'Conoscenza (Architettura)',
    'warfare-lore': 'Conoscenza (Guerra)',
    // Toggle degli oggetti (pannello situazionale)
    'current-season': 'Stagione corrente',
    'change-of-seasons': 'Cambio di stagione',
    // Farlight Stone (il valore è il colore esadecimale)
    '#0000ff': 'Blu',
    '#43d6d6': 'Ciano',
    '#00ff00': 'Verde',
    '#4b0082': 'Indaco',
    '#ff00ff': 'Magenta',
    '#ffa400': 'Arancione',
    '#ff0000': 'Rosso',
    '#9400d3': 'Viola',
    '#aaaaaa': 'Bianco',
    '#fafa00': 'Giallo',
};

/**
 * Qualificatori di azione ("action:administer-first-aid:stabilize" -> chiave "administer-first-aid:stabilize"): chiave =
 * azione + qualificatore, perché lo stesso slug può significare altro altrove ("stabilize" è anche la scelta di Stabilizzare
 * il tuo flusso temporale). I termini sono quelli dei testi tradotti delle azioni (Prestare Primo Soccorso: Stabilizzare /
 * Arrestare l'Emorragia).
 */
export const ACTION_QUALIFIER_IT: Record<string, string> = {
    'administer-first-aid:stabilize': 'Stabilizzare',
    'administer-first-aid:stop-bleeding': "Arrestare l'Emorragia",
    'craft:alchemical': 'Alchemico',
    'craft:woodworking': 'Falegnameria',
    'craft:paint': 'Pittura',
    'impersonate:living': 'Vivente',
};

/**
 * Scelte delle migliorie dell'Automa e simili nei predicati ("enhancement:arcane-locomotion:increase" -> chiave
 * "arcane-locomotion:increase"): chiave = talento + scelta, perché lo stesso slug cambia significato da un talento all'altro
 * ("increase" è una velocità in Locomozione Arcana, una resistenza in Resistenza Magica). Le scelte già valide da sole
 * (es. "swim" -> Nuoto) restano anche in CHOICE_LABEL_IT; 'arcane-locomotion:swim' è qui perché serve all'etichetta del
 * select del piano (chiave Foundry ArcaneLocomotionSwimSpeed). Abilità: nomi della tabella delle abilità (Arcano, Artigianato),
 * gradi come in `proficiency.*` (Esperto, Maestro); velocità di scalata come `situational.speedType.climb` (Scalata).
 */
export const FEAT_CHOICE_IT: Record<string, string> = {
    // Locomozione Arcana: tipo di velocità aggiuntiva; "increase" = +1,5 m alla Velocità terrestre e la velocità scelta pari ad essa
    'arcane-locomotion:climb': 'Scalata',
    'arcane-locomotion:swim': 'Nuoto',
    'arcane-locomotion:increase': 'Velocità aumentata',
    // Resistenza Magica: "all" = resistenza 5 agli altri due tipi di energia, "increase" = la resistenza scelta sale a 1 + metà livello
    'magical-resistance:all': 'Tutte le resistenze',
    'magical-resistance:increase': 'Resistenza aumentata',
    // Conoscenza Automa: grado di Arcano / Artigianato portato a esperto (o maestro se lo era già)
    'automaton-lore:arc-expert': 'Arcano Esperto',
    'automaton-lore:cra-expert': 'Artigianato Esperto',
    'automaton-lore:arc-master': 'Arcano Maestro',
    'automaton-lore:cra-master': 'Artigianato Maestro',
};

/** Inglese delle sole scelte la cui abbreviazione non si legge da sola ("arc-expert" -> "Arcana Expert"); le altre usano il ripiego prettificato. */
export const FEAT_CHOICE_EN: Record<string, string> = {
    'automaton-lore:arc-expert': 'Arcana Expert',
    'automaton-lore:cra-expert': 'Crafting Expert',
    'automaton-lore:arc-master': 'Arcana Master',
    'automaton-lore:cra-master': 'Crafting Master',
};

/** Etichetta della scelta di un talento ("arcane-locomotion:increase") in `language`; `undefined` se non in tabella. */
export function featChoiceLabel(featAndChoice: string, language: string): string | undefined {
    const key = featAndChoice.toLowerCase();
    return language === 'it' ? FEAT_CHOICE_IT[key] : FEAT_CHOICE_EN[key];
}

/** Nome italiano del qualificatore di un'azione ("craft:woodworking"), `undefined` se non noto. */
export function actionQualifierIt(actionAndQualifier: string): string | undefined {
    return ACTION_QUALIFIER_IT[actionAndQualifier.toLowerCase()];
}

/** Colori di Farlight Stone in inglese (altrimenti si vedrebbe il valore esadecimale). */
const CHOICE_LABEL_EN: Record<string, string> = {
    '#0000ff': 'Blue', '#43d6d6': 'Cyan', '#00ff00': 'Green', '#4b0082': 'Indigo', '#ff00ff': 'Magenta',
    '#ffa400': 'Orange', '#ff0000': 'Red', '#9400d3': 'Violet', '#aaaaaa': 'White', '#fafa00': 'Yellow',
    'fortitude-dc': 'Fortitude DC', 'reflex-dc': 'Reflex DC',
};

const skillNameIt = (slug: string): string | undefined => skillDefinitions.find(s => s.id === slug)?.nameIt;

/** Frase inglese: "pierce-the-night" -> "Pierce the night" (comportamento storico del select). */
export function humanizeChoiceValue(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, ' ');
}

/**
 * Nome italiano di un valore/atomo di scelta (solo tabella, abilità e tratti), `undefined` se non noto.
 * Non usa `t`: serve anche ai predicati del pannello situazionale.
 */
export function choiceLabelIt(slug: string): string | undefined {
    const key = slug.toLowerCase();
    return CHOICE_LABEL_IT[key] ?? skillNameIt(key) ?? traitNameIt(key);
}

/** Label of the select of an item choice (`gear.itemChoice.<flag>`; generic "Choice" when the flag has none). */
export function itemChoiceFlagLabel(flag: string, t: (key: string) => string): string {
    const key = `gear.itemChoice.${flag}`;
    const label = t(key);
    return label !== key ? label : t('gear.itemChoice.default');
}

/**
 * Etichetta di un valore di scelta in `language`. Ordine: tipo di danno (`damage.<valore>`, già nei dizionari UI),
 * tabella IT / abilità / tratto, ripiego inglese. In inglese non cambia nulla salvo colori e CD (prima valore grezzo).
 */
export function localizeChoiceValue(value: string, language: string, t: (key: string) => string): string {
    const key = value.toLowerCase();
    const damageKey = `damage.${key}`;
    const damage = t(damageKey);
    if (damage !== damageKey) return damage;
    // Tratto versatile con la lettera del danno (Shield Augmentation: «versatile-s»): come sulla carta dell'arma, «Versatile T» in italiano (tagliente), «Versatile S» in inglese
    if (/^versatile-[bps]$/.test(key)) return localizeTrait(key, language, t, true);
    if (language === 'it') {
        const it = choiceLabelIt(key);
        if (it) return it;
        // The value is the slug of an item (Magical Commander's Banner: the banner's grade): the item's Italian name
        const item = key.includes('-') ? getContentNameItBySlug('equipment', key) : undefined;
        if (item) return item;
    } else if (CHOICE_LABEL_EN[key]) {
        return CHOICE_LABEL_EN[key];
    } else if (key.includes('-')) {
        // Item slug: its real English name, with parentheses and apostrophes («Knave's Standard (Greater)»)
        const item = englishItemName(key);
        if (item) return item;
    }
    return humanizeChoiceValue(value);
}

/** The options of an item's pick as its menu lists them: in Italian, by the shown name when the English list is alphabetical */
export function itemChoiceOptions(options: readonly string[], language: string, t: (key: string) => string): Array<{ value: string; label: string }> {
    const shown = options.map(value => ({ value, label: localizeChoiceValue(value, language, t) }));
    // For the order, the English of a damage type or trait is its own value: no dictionary (it would come back into the startup chunk)
    return inShownOrder(shown, options.map(value => localizeChoiceValue(value, 'en', key => key)), language);
}

let itemNamesBySlug: Map<string, string> | undefined;

function englishItemName(slug: string): string | undefined {
    itemNamesBySlug ??= new Map([...getWeapons(), ...getArmor(), ...getShields(), ...getGear()].map(item => [foundrySlug(item.name), item.name]));
    return itemNamesBySlug.get(slug);
}
