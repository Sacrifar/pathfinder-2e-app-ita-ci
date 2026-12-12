/**
 * Frammenti inglesi delle righe composte di uno statblock creatura (creature N4): sensi speciali, parentesi delle velocità,
 * note dei linguaggi, delle abilità, delle difese, di CA, PF e tiri salvezza, note degli incantesimi, effetti dei Colpi.
 *
 * Quasi tutti i frammenti sono il NOME di qualcosa che l'app ha già tradotto: una capacità (della stessa creatura o di un'altra),
 * un incantesimo, un'azione, un tratto. Questo modulo li risolve con quei nomi, senza tabelle nuove:
 *  1. la capacità della stessa creatura con il suo `nameIt` (come gli effetti dei Colpi, glossario riga 303);
 *  2. il nome cercato senza badare a maiuscole e apostrofi tra quelli già tradotti (`abilityNameIt`, incantesimi, azioni),
 *     con le regole per famiglie che `abilityNameIt` ha già (Rigenerazione N (Disattivata da …), Guarigione Rapida, «+N di stato
 *     a tutti i tiri salvezza contro …», Telepatia N, «+N a Intuire le Intenzioni»).
 * Voce sconosciuta = resta com'è (mai una frase mezza tradotta). Solo VISUALIZZAZIONE: la creatura salvata resta in inglese.
 */
import { getContentNameIt } from '../data/translations';
import { creatureNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { abilityNameIt } from './summonLocalization';

/** Capacità della creatura con il nome già reso (`nameIt`): la fonte che vince sulle altre. */
export type OwnAbility = { name: string; nameIt?: string };

/** Dove cercare un nome: capacità (con le loro regole per famiglie), incantesimi, azioni, oggetti (veleni: «Lethargy Poison»). */
export type NameSource = 'ability' | 'spell' | 'action' | 'equipment';

/** Parole che nei nomi Foundry restano minuscole («Speak with Plants», «Command an Animal», «Heed the Fettered»). */
const SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'with', 'in', 'on', 'to', 'by', 'for', 'and', 'or', 'from', 'upon', 'across', 'through', 'into', 'at', 'as']);

/** Chiave di confronto: senza maiuscole, apostrofi e trattini («shepherds touch» = «Shepherd's Touch»). */
export const nameKey = (text: string): string => text.toLowerCase().replace(/['’]/g, '').replace(/[-\s]+/g, ' ').trim();

function titleCase(text: string, keepSmall: boolean): string {
    return text.split(/(\s+|-)/).map((word, index) => {
        if (!/[a-z]/i.test(word)) return word;
        const lower = word.toLowerCase();
        if (keepSmall && index > 0 && SMALL_WORDS.has(lower)) return lower;
        // La prima lettera, anche dopo una parentesi («(deactivated» -> «(Deactivated»)
        return lower.replace(/[a-z]/, letter => letter.toUpperCase());
    }).join('');
}

/** Le grafie da provare: com'è, con le maiuscole dei nomi Foundry, tutto maiuscolo, e con l'apostrofo caduto («Heretics Smite» → «Heretic's Smite»). */
function spellings(text: string): string[] {
    const trimmed = text.trim();
    const title = titleCase(trimmed, true);
    const out = [trimmed, title, titleCase(trimmed, false)];
    const words = title.split(' ');
    words.forEach((word, index) => {
        if (/^[A-Z][a-z]{2,}s$/.test(word) && !/ss$/.test(word)) {
            out.push([...words.slice(0, index), `${word.slice(0, -1)}'s`, ...words.slice(index + 1)].join(' '));
        }
    });
    return [...new Set(out)];
}

function lookup(spelling: string, source: NameSource): string | undefined {
    if (source === 'ability') {
        const it = abilityNameIt(spelling);
        return it !== spelling ? it : undefined;
    }
    return getContentNameIt(source, spelling);
}

/**
 * Nome italiano già esistente di un frammento: prima la capacità della stessa creatura, poi le fonti indicate, nell'ordine.
 * `undefined` se nessuna fonte lo conosce.
 */
export function knownNameIt(text: string, sources: readonly NameSource[], own: readonly OwnAbility[] = []): string | undefined {
    const key = nameKey(text);
    if (!key) return undefined;
    const mine = own.find(ability => ability.nameIt && ability.nameIt !== ability.name && nameKey(ability.name) === key);
    if (mine?.nameIt) return mine.nameIt;
    for (const spelling of spellings(text)) {
        for (const source of sources) {
            const it = lookup(spelling, source);
            if (it) return it;
        }
    }
    return undefined;
}

/** In una riga scritta in minuscolo («void healing», «earth glide») il nome italiano resta minuscolo come le altre voci. */
export function sameCase(english: string, italian: string): string {
    return /[A-Z]/.test(english) ? italian : italian.toLowerCase();
}

/** Divide su un separatore solo fuori dalle parentesi; i separatori restano nell'elenco (posizioni dispari). */
export function splitKeepingSeparators(text: string, separator: RegExp): string[] {
    const out: string[] = [];
    let depth = 0;
    let start = 0;
    const sticky = new RegExp(separator.source, 'y');
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (depth === 0) {
            sticky.lastIndex = i;
            const match = sticky.exec(text);
            if (match && match[0].length > 0) {
                out.push(text.slice(start, i), match[0]);
                i += match[0].length - 1;
                start = i + 1;
            }
        }
    }
    out.push(text.slice(start));
    return out;
}

/** Traduce ogni voce di un elenco («a, b; c») con `piece`, lasciando separatori e spazi al loro posto. */
export function mapListPieces(text: string, separator: RegExp, piece: (raw: string) => string): string {
    return splitKeepingSeparators(text, separator).map((part, index) => {
        if (index % 2 === 1) return part;
        const trimmed = part.trim();
        if (!trimmed) return part;
        return part.replace(trimmed, piece(trimmed));
    }).join('');
}

/**
 * Un nome solo (capacità o incantesimo) nella grafia della riga; invariato se sconosciuto. Anche tra parentesi («(fast healing 5)»)
 * e con un numero in coda che la regola della capacità non conosce («planar fast healing 5» = «guarigione rapida planare 5»).
 */
export function nameOrSame(raw: string, sources: readonly NameSource[], own: readonly OwnAbility[] = []): string {
    const wrapped = /^\((.+)\)$/.exec(raw.trim());
    if (wrapped) {
        const inner = nameOrSame(wrapped[1], sources, own);
        return inner === wrapped[1] ? raw : `(${inner})`;
    }
    const it = knownNameIt(raw, sources, own);
    if (it) return sameCase(raw, it);
    const numbered = /^([A-Za-z][A-Za-z' -]*?)\s+(\d+)$/.exec(raw.trim());
    const head = numbered ? knownNameIt(numbered[1], sources, own) : undefined;
    return head ? `${sameCase(raw, head)} ${numbered![2]}` : raw;
}

/*
 * Tabelle delle frasi (creature N4, approvate dall'utente il 2026-12-03 in blocco: docs/report/creature-n4.md, tabelle B e C).
 * Chiave = testo inglese in minuscolo, apostrofo dritto («cant» corretto in «can't» prima della ricerca).
 */

/** Sensi senza nome altrove (tabella C2). */
export const SENSE_NAMES_IT: Readonly<Record<string, string>> = {
    hungersense: 'senso della fame', 'crystal sense': 'percezione dei cristalli', 'smell magic': 'fiuto della magia',
    'detect alignment': "individuazione dell'allineamento",
    // approvati dall'utente il 2026-12-03 (Green Man, Ravener)
    plantsense: 'senso delle piante', soulsense: 'senso delle anime',
};

/** Note tra parentesi dei sensi (tabella B2), dopo il bonus. */
export const SENSE_NOTES_IT: Readonly<Record<string, string>> = {
    'to detect lies and illusions': 'per individuare menzogne e illusioni', 'to hear things': 'per udire',
    // Residui creature (2026-12-06): note dei sensi dei PNG, anche senza parentesi
    'to find traps': 'per trovare trappole', 'to find concealed objects': 'per trovare oggetti nascosti', 'to detect lies': 'per individuare le menzogne',
    'to detect illusions': 'per individuare le illusioni', 'to detect snares and hazards': 'per individuare lacci e pericoli',
    'to notice ailments': 'per notare i malanni', 'to smell and taste': 'per annusare e assaggiare', 'to spot fish': 'per avvistare i pesci',
    'to eavesdrop': 'per origliare', 'for initiative': "all'iniziativa", initiative: "all'iniziativa", 'when rolling initiative': "quando tira l'iniziativa",
    'vs. traps': 'contro le trappole', 'in animal form': 'in forma animale',
    'to sense motive or vs. conceal an object': 'a Intuire le Intenzioni o contro Nascondere un Oggetto',
};

/** «tremorsense (imprecise) within their entire bound X» (tabella B2): il luogo. */
export const SENSE_BOUND_PLACES_IT: Readonly<Record<string, string>> = {
    home: 'in tutta la casa a cui è vincolato', yard: 'in tutto il cortile a cui è vincolato',
    'granary or storeroom': 'in tutto il granaio o la dispensa a cui è vincolato',
};

/** Dettagli delle velocità (tabella B3). */
export const SPEED_DETAILS_IT: Readonly<Record<string, string>> = {
    'burrow sand only': 'scavo solo nella sabbia', 'ice burrow only': 'scavo solo nel ghiaccio',
    'climb on stone only': 'scalata solo sulla pietra', 'ice climb only': 'scalata solo sul ghiaccio',
};

/** Termini di difesa senza voce altrove (tabella B4). */
export const DEFENSE_EXTRA_IT: Readonly<Record<string, string>> = {
    spells: 'incantesimi', 'fortune effects': 'effetti di fortuna', 'misfortune effects': 'effetti di sfortuna', salt: 'sale',
    peachwood: 'legno di pesco', 'vorpal adamantine': 'adamantio vorpal',
};

/** Note delle abilità dopo il bonus: «(+2 in water)» (tabella B1). */
export const SKILL_NOTES_IT: Readonly<Record<string, string>> = {
    'in water': 'in acqua', 'in forest': 'nella foresta', 'in forests': 'nelle foreste', 'in undergrowth': 'nel sottobosco',
    'in coral reefs': 'nelle barriere coralline', 'in snow': 'nella neve', 'in sand': 'nella sabbia', 'in smoke': 'nel fumo',
    'in deserts': 'nei deserti', 'in swamps': 'nelle paludi', 'in mountains': 'in montagna', 'in rocky areas': 'in zone rocciose',
    'in rocky terrain': 'su terreno roccioso', 'in rocky or barren terrain': 'su terreno roccioso o brullo',
    'in ice and snow': 'su ghiaccio e neve', 'in ice or snow': 'su ghiaccio o neve', 'in icy areas': 'in zone ghiacciate',
    'in snowy areas': 'in zone innevate', 'in aquatic terrain': 'in ambiente acquatico', 'in underwater vegetation': 'nella vegetazione sommersa',
    'in urban environments': 'in ambiente urbano', 'in metallic environments': 'in ambienti metallici', 'in sewers': 'nelle fogne',
    'in trash': 'tra i rifiuti', 'in trash and rubbish': 'tra rifiuti e detriti', 'in vegetation': 'nella vegetazione',
    'in grass or undergrowth': "nell'erba o nel sottobosco", 'in tall grass or undergrowth': "nell'erba alta o nel sottobosco",
    'in undergrowth or rocky areas': 'nel sottobosco o in zone rocciose', 'in forests or swamps': 'nelle foreste o nelle paludi',
    'amid decaying plant matter or fungus': 'tra vegetali in decomposizione o funghi', underwater: "sott'acqua", underground: 'sottoterra',
    jumping: 'nei salti', climbing: 'per scalare', woodworking: 'nella lavorazione del legno', traps: 'con le trappole',
    'for paintings': 'per i dipinti', 'vs. arthropods': 'contro gli artropodi', 'vs. plants': 'contro le piante', 'with vermin': 'con i parassiti',
    'with metal objects': 'con oggetti di metallo', 'with a frozen shell': 'con il guscio ghiacciato', 'sculpting flesh': 'per modellare la carne',
    'when using bone': 'usando le ossa', 'when using voice imitation': 'usando Imitazione della Voce',
    'when tracking aberrations': 'per Seguire Tracce di aberrazioni', 'while inside its jar': 'quando è nella sua giara',
    'within their bound home': 'nella casa a cui è vincolato', 'to sing': 'per cantare', 'to weave': 'per tessere',
    'to imitate stone': 'per imitare la pietra', 'to jump': 'a Saltare', 'to jump or swim': 'a Saltare o Nuotare',
    'to high jump or long jum': 'a Salto in Alto o Salto in Lungo', 'to track a bleeding creature': 'a Seguire Tracce di una creatura sanguinante',
    'to hide and sneak while in a tree': 'a Nascondersi e Muoversi Furtivamente su un albero', 'to hide in dim light': 'a Nascondersi in luce fioca',
    'to command an animal that is a reptile': 'a Comandare un Animale rettile',
    'to impersonate a small mound or island in its native environment': "a Impersonare una piccola collina o un'isola nel suo ambiente",
    'to impersonate while inhabiting a body': 'a Impersonare mentre Abita un Corpo',
    // QA n241: la parte prima di «while» in «in dungeons while wearing camouflage suit»
    'in dungeons': 'nei dungeon',
    // QA n242 (Drusilla, «+19 to Impersonate…»): le note rimaste in inglese in tutte le creature dell'indice (nomi delle azioni come in translations.ts)
    'against animals': 'contro gli animali', 'against demons': 'contro i demoni', 'against devils': 'contro i diavoli',
    'against humanoids': 'contro gli umanoidi', 'against sleeping creatures': 'contro le creature addormentate',
    'among junk or debris': 'tra rottami o detriti', 'for alchemy and medication': "per l'alchimia e i medicinali",
    'for blacksmithing': 'per la forgiatura', 'for checks to recall knoweldge': 'per le prove per Ricordare Conoscenza',
    'for firearms': 'per le armi da fuoco', 'for items with the healing trait': 'per gli oggetti con il tratto guarigione',
    'for oratory': "per l'oratoria", 'for poison': 'per i veleni', 'for poisons': 'per i veleni', 'for shoes': 'per le scarpe',
    'for siege weapons': "per le armi d'assedio", 'for sleight of hand': 'per i giochi di prestigio',
    'for stringed instruments': 'per gli strumenti a corda', 'for toys': 'per i giocattoli', 'for visual arts': 'per le arti visive',
    'in acidic surroundings': 'in ambienti acidi', 'in animal form': 'in forma animale', 'in pest form': 'in forma di parassita',
    'in arctic terrain': 'su terreno artico', 'in areas of rusty objects': 'in zone con oggetti arrugginiti',
    'in blood or water': "nel sangue o nell'acqua", 'in darkness or smoke': "nell'oscurità o nel fumo",
    'in dim light or darker': "in luce fioca o nell'oscurità", 'in dim light or darkness': "in luce fioca o nell'oscurità",
    'in forests and snow': 'nelle foreste e nella neve', 'in forests and swamps': 'nelle foreste e nelle paludi',
    'in forests or grasslands': 'nelle foreste o nelle praterie', 'in forests or jungles': 'nelle foreste o nelle giungle',
    'in fungal environs': 'in ambienti fungini', 'in fungal swamps': 'nelle paludi fungine', 'in fungal terrain': 'su terreno fungino',
    'in grasslands': 'nelle praterie', 'in jungles and flower fields': 'nelle giungle e nei campi fioriti', 'in lair': 'nella tana',
    'in lava': 'nella lava', 'in moist areas': 'in zone umide', 'in moist environments': 'in ambienti umidi',
    'in moonlight': 'al chiaro di luna', 'in oceans and forests': 'negli oceani e nelle foreste',
    'in rocky environments': 'in ambienti rocciosi', 'in ruins': 'tra le rovine', 'in sandy terrain': 'su terreno sabbioso',
    'in seaweed or rocky areas': 'tra le alghe o in zone rocciose', 'in sewers and scrapyards': 'nelle fogne e nelle discariche',
    'in stony or icy areas': 'in zone pietrose o ghiacciate', 'in tanglebriar': 'nel Tanglebriar', 'in tar pits': 'nelle pozze di catrame',
    'in the shooting gallery': 'nel tiro a segno', 'in thick vegetation': 'nella vegetazione fitta', 'in tundra': 'nella tundra',
    'in water or mud': "nell'acqua o nel fango", 'in wooded or underground areas': 'in zone boscose o sotterranee',
    'shoving with maul': 'a Spingere con un maglio', 'to appear as an inanimate object': 'per sembrare un oggetto inanimato',
    'to balance on slippery ice': "a Mantenere l'Equilibrio sul ghiaccio scivoloso",
    'to climb in hybrid or spider form': 'a Scalare in forma ibrida o di ragno', 'to climb in spider or hybrid form': 'a Scalare in forma di ragno o ibrida',
    'to climb in true form or spider form': 'a Scalare in forma vera o di ragno', 'to command their wyvern': 'a Comandare la propria viverna',
    'to craft alchemical items': 'a Fabbricare oggetti alchemici', 'to craft jewelry': 'a Fabbricare gioielli',
    'to craft snares': 'a Fabbricare trappole artigianali', 'to craft traps': 'a Fabbricare trappole',
    'to craft traps and snares': 'a Fabbricare trappole e trappole artigianali', 'to make traps': 'per costruire trappole',
    'to create forgeries': 'a Creare una Falsificazione', 'to create or evaluate visual art': "per creare o valutare opere d'arte visiva",
    'to deliver sermons': 'per tenere sermoni', 'to demoralize with threatening lunge': 'a Demoralizzare con Affondo Minaccioso',
    'to disarm a metal item': 'a Disarmare un oggetto di metallo', 'to disarm magic staves and wands': 'a Disarmare bastoni e bacchette magici',
    'to disarm stone or metal objects': 'a Disarmare oggetti di pietra o di metallo',
    'to disarm, grapple, or avoid being disarmed': 'a Disarmare, Afferrare o evitare di essere disarmato',
    'to hide in dim light or darkness': "a Nascondersi in luce fioca o nell'oscurità", 'to hide in sewage': 'a Nascondersi nei liquami',
    'to hide in snow or ice': 'a Nascondersi nella neve o nel ghiaccio',
    'to hide or sneak among inscriptions': 'a Nascondersi o Muoversi Furtivamente tra le iscrizioni',
    'to impersonate a cloak, sheet, or ray': 'a Impersonare un mantello, un lenzuolo o una razza',
    'to impersonate a forgettable background character': 'a Impersonare un personaggio secondario che nessuno ricorda',
    'to impersonate a human version of themselves': 'a Impersonare una versione umana di sé',
    'to impersonate a past self': 'a Impersonare un sé del passato', 'to impersonate a peasant or laborer': 'a Impersonare un contadino o un manovale',
    'to impersonate a zombie': 'a Impersonare uno zombie', 'to impersonate clothing': 'a Impersonare un indumento',
    'to jump or climb': 'a Saltare o Scalare', 'to make an impressions': 'a Fare Buona Impressione', 'to manuver in flight': 'a Manovrare in Volo',
    'to navigate': 'per navigare', 'to pose as a harmless pet': 'per fingersi un animaletto innocuo',
    'to shove with shield raised': 'a Spingere con lo scudo alzato', 'to spout prophecy': 'per declamare profezie',
    'to track a creature at half its hit points or fewer': 'a Seguire Tracce di una creatura con metà dei suoi Punti Ferita o meno',
    'to track anyone involved in the desecration that created them': 'a Seguire Tracce di chiunque abbia preso parte alla profanazione che lo ha creato',
    'to trip and tangle': 'a Sgambettare e Impigliare',
    'to tumble through spaces of medium or larger creatures': 'a Rotolare Attraverso gli spazi di creature Medie o più grandi',
    'to weaving': 'per tessere', 'with demons': 'con i demoni', "with entertainer's cincture": "con la Cintura dell'Intrattenitore",
    "with liar's lexicon": 'con il Lessico del Bugiardo', 'with members of own faith': 'con i membri della propria fede',
    'with sculpture': 'per la scultura', 'with spirits': 'con gli spiriti', 'with spirits and haunts': 'con gli spiriti e le infestazioni',
    'with tesla coil': 'con la bobina di Tesla', 'with violin': 'con il violino',
};

/** Parentesi delle Conoscenze dello statblock: «Lore (any one subcategory)» (tabella B1). */
export const LORE_NOTES_IT: Readonly<Record<string, string>> = {
    'any one subcategory': 'una sottocategoria a scelta', 'any one': 'una a scelta', 'any one region or settlement': 'una regione o un insediamento a scelta',
    'any two specific locations': 'due luoghi specifici a scelta', 'any three specific locations': 'tre luoghi specifici a scelta',
    'any four specific locations': 'quattro luoghi specifici a scelta', 'any five subcategories': 'cinque sottocategorie a scelta',
    'all subcategories': 'tutte le sottocategorie', all: 'tutte', 'any one god': 'una divinità a scelta',
    'applies only to the dungeon they live in': 'solo il dungeon in cui vive', 'applies to the place the ghost is bound to': 'il luogo a cui il fantasma è vincolato',
    'applies to the place the mob is bound to': 'il luogo a cui la folla è vincolata', "applies to the arboreal archive's territory": "il territorio dell'archivio arboreo",
    'applies only to their home ruins': 'solo le rovine in cui vive',
    // Residui creature (2026-12-06): PNG, Cranium Preserver, draghi della salamoia, Silene/Waldgeist, Peri…
    'any one related to their trade': 'una legata al loro mestiere', 'any known by its preserved heads': 'una qualsiasi conosciuta dalle sue teste conservate',
    "associated with the guardian's need": 'legata al bisogno del guardiano', "applies to the leader's own cult": 'il culto del capo',
    "for the cultist's own cult": 'il culto del cultista', 'home region or settlement': 'regione o insediamento di origine',
    'applies only to the dungeon it lives in': 'solo il dungeon in cui vive', "applies to diggen's rest": "Diggen's Rest",
    'any three': 'tre a scelta', 'any one celestial plane': 'un Piano Celeste a scelta', 'its home settlement or country': 'il suo insediamento o paese di origine',
    'regarding their home settlement': 'il loro insediamento di origine', 'one settlement the dragon controls': 'un insediamento controllato dal drago',
    'applies only to the woodland the waldgeist is bonded to': 'solo il bosco a cui il waldgeist è legato',
    'any one subcategory related to their job, such as alcohol lore, baking lore, or household lore':
        'una sottocategoria legata al loro lavoro, come Alcolici, Panificazione o Economia Domestica',
    // QA n242: «Art Lore (+13 for visual arts)» del Forlorn Artist (NPC Core), nota con il bonus dentro il nome della Conoscenza
    '+13 for visual arts': '+13 per le arti visive',
};

/** Nomi di abilità dello statblock che sono una frase intera (tabella B1). */
export const SKILL_NAMES_EXTRA_IT: Readonly<Record<string, string>> = {
    'one or more lore skills related to a specific plane': 'una o più Conoscenze relative a un piano specifico',
    'lore about a magical creature type': 'Conoscenza (un tipo di creatura magica)', 'all lores': 'Tutte le Conoscenze',
    'ghoran memories': 'Memorie dei Ghoran', craft: 'Artigianato',
};

/** Voci delle note della CA dopo il numero: «(22 with shield raised)» (tabella B5). */
export const AC_NOTES_IT: Readonly<Record<string, string>> = {
    'when broken': 'quando è Rotto', 'with shield raised': 'con lo scudo alzato', 'with trash shield raised': 'con lo scudo di rifiuti alzato',
    'with guard raised': 'con la guardia alzata', 'with shed scales': 'dopo aver perso le scaglie', 'against prey': 'contro la preda',
    'from inside the dimensional pit': "dall'interno della Fossa Dimensionale", 'while inhabiting a body': 'mentre Abita un Corpo',
    'plus all-around vision after shed armor': "più visione totale dopo Disfarsi dell'Armatura",
    // QA n252 (ricontrollo): le altre condizioni della CA nei dati. «Mage Armor» è il nome vecchio di Mystic Armor = Armatura Mistica (spells.it.json)
    'with shield': 'con lo scudo', 'with shields raised': 'con gli scudi alzati', 'if shield raised': 'se lo scudo è alzato',
    'with platter raised': 'con il vassoio alzato', 'with bundle': 'con il fagotto', 'behind cover': 'dietro copertura',
    'if rune is disabled': 'se la runa è disattivata', 'in moonlight': 'alla luce della luna', 'in animal form': 'in forma animale',
    'when crumbling': 'quando si sgretola', 'when custom armor is broken': "quando l'armatura personalizzata è Rotta",
    'after construct armor breaks': "dopo che l'armatura del costrutto si rompe",
    'with mage armor': 'con Armatura Mistica', 'without mage armor': 'senza Armatura Mistica',
    'with mystic armor': 'con Armatura Mistica', 'without mystic armor': 'senza Armatura Mistica',
    concealed: 'Occultato', 'guardian construct armor': 'armatura del costrutto guardiano',
    'without alien vestment': 'senza la veste aliena', 'without defensive camouflage': 'senza il camuffamento difensivo',
};

/**
 * Stati delle note «while X» / «when X» (QA n240 FL2, QA n241 FL7-FL9): la parte dopo «while» o «when», alla terza persona, resa come
 * «mentre <stato>» o «quando <stato>» (`conditionPhraseIt`, anche con «not»: «mentre non abita…»). Vale per CA, abilità, velocità e tiri salvezza.
 * «Dug In» è lo stato dopo l'azione Dig In = Rafforzare la Posizione (Bestia Intagliata). Uno stato ignoto lascia la voce invariata.
 */
export const WHILE_STATE_IT: Readonly<Record<string, string>> = {
    'dug in': 'ha Rafforzato la Posizione', 'inhabiting a body': 'Abita un Corpo', 'in armored apotheosis form': 'è in forma di Apoteosi Corazzata',
    'withdrawn into its shell': 'è ritirato nel guscio', waterlogged: 'è zuppo d\'acqua', 'touching metal': 'tocca il metallo',
    // il nome del mezzo resta in originale (decisione utente 2026-12-05)
    'inhabiting a centaur body': 'abita un corpo di centauro', 'piloting solar jian ii': 'pilota Solar Jian II',
    // QA n241: note delle abilità, delle velocità e dei TS (azioni con il nome dell'app: Seguire Tracce, Rotolare Attraverso, Spingere)
    'posing as a mundane wooden statue': 'finge di essere una comune statua di legno',
    'pretending to be a mundane stump or log': 'finge di essere un comune ceppo o tronco',
    'buried in a bog': 'è sepolto in una palude', 'buried in silt': 'è sepolto nel limo', 'submerged in mud or water': "è immerso nel fango o nell'acqua",
    underwater: "è sott'acqua", still: 'è immobile', skinless: 'è senza pelle', 'among papers': 'è tra le carte', 'in the forest': 'è nella foresta',
    'in the swardlands': 'è nelle Swardlands', 'attached to the throne': 'è attaccato al trono',
    jumping: 'salta', swimming: 'nuota', dancing: 'danza', singing: 'canta', painting: 'dipinge', orating: 'declama', juggling: 'fa giocoleria',
    'fortune-telling': 'predice il futuro', 'acting or miming': 'recita o mima', 'acting, orating, performing comedy, or singing': 'recita, declama, fa commedia o canta',
    'playing the lute': 'suona il liuto', 'playing an instrument': 'suona uno strumento', tracking: 'Segue Tracce', 'tumbling through': 'Rotola Attraverso',
    'crafting poison': 'crea veleni', 'crafting gadgets': 'crea congegni', 'repairing mechanical devices': 'ripara congegni meccanici',
    'manipulating a corpse': 'manipola un cadavere', 'shoving with their aqueous maul': 'Spinge con il suo maglio acqueo',
    'wearing camouflage suit': 'indossa la tuta mimetica', 'water striding or swimming': "cammina sull'acqua o nuota", driving: 'guida',
};

/**
 * «while X» → «mentre X», «when X» → «quando X», anche con «not» («while not Inhabiting a Centaur Body» → «mentre non abita un corpo di centauro»).
 * `undefined` se non è una nota di questo tipo o se lo stato non è in `WHILE_STATE_IT` (la voce resta inglese, mai mezza tradotta).
 */
export function conditionPhraseIt(text: string): string | undefined {
    const m = /^(while|when)\s+(not\s+)?(.+)$/i.exec(text.trim());
    const state = m ? WHILE_STATE_IT[phraseKey(m[3])] : undefined;
    if (!m || !state) return undefined;
    return `${m[1].toLowerCase() === 'while' ? 'mentre' : 'quando'} ${m[2] ? 'non ' : ''}${state}`;
}

/** Contro chi vale un bonus senza voce nelle tabelle dei TS (tabella B7). */
export const SAVE_AGAINST_EXTRA_IT: Readonly<Record<string, string>> = {
    evil: 'gli effetti del male', 'evil creatures': 'le creature malvagie', 'grapple, reposition, or shove': 'Afferrare, Riposizionare o Spingere',
};

/** Voci della nota dei linguaggi (tabella B8). */
export const LANGUAGE_NOTES_EXTRA_IT: Readonly<Record<string, string>> = {
    "can't speak any language": 'non può parlare alcuna lingua', "can't speak any languages": 'non può parlare alcuna lingua',
    "can't speak": 'non può parlare', "muan can't speak any language": 'Muan, non può parlare alcuna lingua', 'one spoken by its creator (typically common)': 'una parlata dal suo creatore (di solito il Comune)',
    'any one spoken in life by their murderer (typically common)': 'una parlata in vita dal suo assassino (di solito il Comune)',
    'plus one regional language': 'più una lingua regionale', 'plus two others': 'più altre due', 'one other language': "un'altra lingua",
    'two other languages': 'altre due lingue', 'five additional common languages': 'altre cinque lingue comuni',
    'seven additional common languages': 'altre sette lingue comuni', 'all common languages': 'tutte le lingue comuni',
    'three additional mortal languages': 'altre tre lingue mortali', 'plus any one language they knew while alive': 'più una lingua che conosceva in vita',
    'plus any two languages they knew while alive': 'più due lingue che conosceva in vita', 'one language their creator speaks': 'una lingua parlata dal suo creatore',
    'two languages their creator speaks': 'due lingue parlate dal suo creatore', 'any one ancient language': 'una lingua antica a scelta',
    'one or more planar languages': 'una o più lingue planari', 'skeletal lore languages': 'le lingue di Conoscenza (Scheletri)',
    'one other language the champion knew in life usually jistkan': "un'altra lingua che il campione conosceva in vita, di solito il Jistkan",
    'one other language the stalker knew in life usually jistkan': "un'altra lingua che il persecutore conosceva in vita, di solito il Jistkan",
    'such as jistkan': 'come il Jistkan', touch: 'contatto', 'touch only': 'solo contatto', 'fungi only': 'solo funghi', 'gourds only': 'solo zucche',
    'trees only': 'solo alberi', 'munavris only': 'solo munavri', 'myceloids and those afflicted by purple pox only': 'solo miceloidi e chi è affetto dal vaiolo viola',
    'universal language': 'lingua universale',
    // QA n252: frasi intere delle note dei linguaggi
    'speak with plants fungi only': 'parlare con le piante, solo funghi', 'telepathy (with its creator only) 100 feet': 'telepatia 30 m (solo con il suo creatore)',
    'cannot speak any language': 'non può parlare alcuna lingua', "can't speak any langauge": 'non può parlare alcuna lingua', 'cannot read': 'non sa leggere',
    'can speak pre-recorded phrases only': 'può dire solo frasi preregistrate', 'can speak only destrachan': 'può parlare solo Destrachan',
    'can speak and understand only simple words': 'può parlare e capire solo parole semplici', 'can speak only through simulacra': 'può parlare solo attraverso simulacri',
    'pidgin of the three languages': 'un pidgin delle tre lingue', 'or sakvroth for darklands variants': 'o Sakvroth per le varianti delle Terre Oscure',
    'varies by mephit': 'varia in base al mephit', "knows what you're thinking": 'sa cosa stai pensando',
    'any one language spoken in life by their murderer': 'una lingua parlata in vita dal suo assassino',
    'languages spoken by the adventurers (typically common, dwarven, elven, and goblin)': 'le lingue parlate dagli avventurieri (di solito Comune, Nanico, Elfico e Goblin)',
    'one language known in life': 'una lingua conosciuta in vita', 'plus any two ancient languages': 'più due lingue antiche',
    'any four languages (typically ancient languages)': 'quattro lingue a scelta (di solito lingue antiche)',
    'all languages spoken by their collective identities': 'tutte le lingue parlate dalle loro identità collettive',
    'unlimited range to other stolen identities worn by cultists of vulot': 'portata illimitata verso le altre identità rubate indossate dai cultisti di Vulot',
    'same type as leshy': 'dello stesso tipo del leshy',
    // Nomi già esistenti con la grafia dei dati: Tongues è il nome pre-Remaster di Truespeech; «indominable» è un refuso
    tongues: 'parola verace', 'indominable oration': 'orazione indomabile',
};

/** «X Only» nelle note degli incantesimi (tabella B9): chi o cosa. */
export const SPELL_ONLY_IT: Readonly<Record<string, string>> = {
    self: 'su sé stesso', 'self and rider': 'su sé stesso e il cavaliere', 'self and mount': 'su sé stesso e la cavalcatura',
    'self and locked soul': "su sé stesso e l'anima imprigionata", animals: 'animali', fire: 'fuoco', arthropods: 'artropodi', visual: 'visivo',
    fungi: 'funghi', gourds: 'zucche', trees: 'alberi', 'flowering trees': 'alberi in fiore', flowering: 'in fiore', sweets: 'dolci', spiders: 'ragni',
    demons: 'demoni', monkey: 'scimmia', 'swarm creatures': 'creature sciame', nature: 'natura', asteroids: 'asteroidi', evil: 'malvagio',
    'air or water': 'aria o acqua', 'fire elemental': 'elementale del fuoco',
    plants: 'piante', 'plants and fungi': 'piante e funghi', 'within cursed domain': 'nel Dominio Maledetto',
    // QA n249 (lotto note): chi o cosa, con le stesse scelte dei nomi già in uso (Caccia Selvaggia, Dimensione del Tempo, Primo Mondo, daimoni)
    'against evil': 'contro creature malvagie', 'aquatic animals': 'animali acquatici', 'augur velstrac': 'velstrac augure', 'bee swarms': "sciami d'api", 'canine form': 'forma canina',
    'cave bear or woolly rhinoceros': 'orso delle caverne o rinoceronte lanoso', chaotic: 'caotico', lawful: 'legale', good: 'buono',
    'good or evil': 'buono o malvagio', 'cherry tree': 'ciliegio', 'cherry trees': 'ciliegi',
    'creatures with the wild hunt trait': 'creature con il tratto Caccia Selvaggia', curse: 'maledizione', 'fire or spirit': 'fuoco o spirituale',
    'giant arthropods': 'artropodi giganti', 'giant fly or giant tick': 'mosca gigante o zecca gigante', insects: 'insetti',
    'items that grant flight': 'oggetti che conferiscono il volo', 'male human': 'umano maschio', ravens: 'corvi', scorpions: 'scorpioni',
    'self and soul caged creatures': "su sé stesso e creature con l'anima imprigionata", 'silver objects': "oggetti d'argento",
    'troop and mounts': 'truppa e cavalcature', undead: 'non morti', 'unmtamed form': 'Forma Selvaggia', 'untamed form': 'Forma Selvaggia', war: 'guerra',
    'within amneros': 'in Amneros', 'within tanglebriar': 'a Tanglebriar', wood: 'legno',
    'plant creatures': 'creature vegetali', 'root vegetables': 'ortaggi a radice', 'with jin-hae': 'con Jin-Hae',
    'tumbleweeds and scrubland brush': 'erbe rotolanti e sterpaglia', 'astral or material plane': 'il Piano Astrale o il Piano Materiale',
    'biting ants': 'formiche mordaci', daemons: 'daimoni', 'remove frightened': 'per rimuovere Spaventato', 'water elementals': "elementali dell'acqua",
    weeds: 'erbacce', zombie: 'zombie', 'shadows and greater shadows': 'ombre e ombre superiori', shadows: 'ombre', dinosaurs: 'dinosauri',
    mochi: 'mochi', suzu: 'suzu', tonta: 'Tonta', water: 'acqua', earth: 'terra', acid: 'acido', gems: 'gemme', 'forest terrain': 'terreno forestale',
    auditory: 'uditivo', 'willing targets': 'bersagli consenzienti', 'dimension of time and universe': "la Dimensione del Tempo e l'Universo",
    'first world and the universe': "il Primo Mondo e l'Universo", 'self plus skiff and passengers': 'su sé stesso, la barca e i passeggeri',
    // QA n252: «X only» nelle note dei linguaggi («speak with plants (weeds only)», «telepathy (… only)») e dei sensi («detect alignment (good only)»)
    succulents: 'piante grasse', 'plants with vines': 'piante con rampicanti', corn: 'mais', 'carnivorous plants': 'piante carnivore',
    'golden bamboo': 'bambù dorato', 'minkaian honeysuckle': 'caprifoglio minkaiano', mint: 'menta', wisteria: 'glicine', seaweed: 'alghe', sunflowers: 'girasoli',
    'chaotic and lawful': 'caotico e legale', 'other moonflowers': 'altri Fiori Lunari', "other aslynn's eyes": "altri Occhi di Aslynn",
    wraithvines: 'Liane dei Wraith', 'with eidolon': "con l'eidolon", 'with spectral thralls': 'con i servitori spettrali', 'with its creator': 'con il suo creatore',
    images: 'immagini', idovik: 'idovik', 'ashen swale': 'Ashen Swale',
};

/** «Treat as X» nelle note degli incantesimi (QA n252, Summon Animal dell'Uomo-Ape di Bellis): cosa sono, gli sciami trattati come altri. */
export const SPELL_TREAT_AS_IT: Readonly<Record<string, string>> = {
    'wasp swarms': 'sciami di vespe', 'bee swarms': "sciami d'api",
};

/** Contro cosa vale la CA di una nota («22 vs. traps», QA n252), con l'articolo. */
export const AC_AGAINST_IT: Readonly<Record<string, string>> = {
    traps: 'le trappole', 'ranged attacks': 'gli attacchi a distanza', 'reactions and ranged weapon attacks': 'le reazioni e gli attacchi a distanza con armi',
    'non-magical': 'gli attacchi non magici', 'non-magical attacks': 'gli attacchi non magici', 'melee attacks': 'gli attacchi in mischia',
    'attacks of opportunity': 'gli attacchi di opportunità', 'area effects': 'gli effetti ad area',
};

/**
 * «(22 vs. traps)» → «22 vs. traps»: la nota intera avvolta in una sola coppia di parentesi (come nei dati di Strisce Blu) si mostra come le altre,
 * senza parentesi. Resta com'è se le parentesi non avvolgono tutto il testo («(a) (b)», «Riflessi (…); …») o non sono bilanciate.
 */
export function unwrapWholeParentheses(text: string): string {
    const trimmed = text.trim();
    if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) return text;
    let depth = 0;
    for (let i = 0; i < trimmed.length; i += 1) {
        if (trimmed[i] === '(') depth += 1;
        else if (trimmed[i] === ')') {
            depth -= 1;
            if (depth === 0 && i < trimmed.length - 1) return text;
            if (depth < 0) return text;
        }
    }
    return depth === 0 ? trimmed.slice(1, -1).trim() : text;
}

/**
 * Toglie le parentesi doppie o annidate di una riga: «((non può parlare alcuna lingua), telepatia 30 m)» → «(non può parlare alcuna lingua, telepatia 30 m)»,
 * «(parlare con gli animali (solo insetti))» → «(parlare con gli animali: solo insetti)». Una parentesi interna all'inizio del gruppo o dopo «,» e «;»
 * si apre da sola; dopo del testo diventa «: ». Parentesi non bilanciate: il testo resta com'è.
 */
export function flattenParentheses(text: string): string {
    if (!text.includes('(')) return text;
    const stack: Array<'real' | 'skip' | 'colon'> = [];
    let out = '';
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === '(') {
            // L'acutezza dei sensi («fiuto (impreciso) 9 m») resta tra parentesi
            if (stack.includes('real') && !/^(?:impreciso|vago|preciso|imprecise|vague|precise)\)/i.test(text.slice(i + 1))) {
                const before = out.trimEnd().slice(-1);
                if (!before || '(,;'.includes(before)) stack.push('skip');
                else {
                    out = `${out.trimEnd()}${/^(?:di solito|come|ad esempio|tipicamente)\b/i.test(text.slice(i + 1)) ? ', ' : ': '}`;
                    stack.push('colon');
                }
            } else { stack.push('real'); out += ch; }
        } else if (ch === ')') {
            const kind = stack.pop();
            if (kind === undefined) return text;
            if (kind === 'real') out += ch;
        } else out += ch;
    }
    return stack.length ? text : out;
}

/** Piani delle note degli incantesimi (tabelle B9 e C4), con l'articolo. */
export const SPELL_PLANES_IT: Readonly<Record<string, string>> = {
    'astral plane': 'il Piano Astrale', 'elemental planes': 'i Piani Elementali', universe: "l'Universo", void: 'il Vuoto', netherworld: "l'Oltretomba",
    boneyard: "l'Ossario",
    // QA n249 (lotto note): gli altri piani delle note (nomi come in translations.ts e nei testi delle creature)
    'material plane': 'il Piano Materiale', 'shadow plane': 'il Piano delle Ombre', 'ethereal plane': 'il Piano Etereo', 'first world': 'il Primo Mondo',
    'plane of fire': 'il Piano del Fuoco', 'plane of earth': 'il Piano della Terra', hell: "l'Inferno", leng: 'Leng',
    'harrowed realm': "il Regno dell'Harrow",
};

/** Note intere degli incantesimi (tabella B9). */
export const SPELL_NOTES_IT: Readonly<Record<string, string>> = {
    "doesn't require secondary casters": 'non richiede incantatori secondari', 'no secondary caster required': 'non richiede incantatori secondari',
    'once per week': 'una volta a settimana', 'once per year': "una volta all'anno",
    'target is transformed into rusty iron, not stone': 'il bersaglio diventa ferro arrugginito, non pietra',
    'wall is made of rusty iron, not stone': 'il muro è di ferro arrugginito, non di pietra',
    'appears as a burnt, dead tree': 'appare come un albero morto e bruciato', 'image resembles the brainchild': "l'immagine somiglia alla creatura generata",
    'to plane indicated by locate target only': 'solo verso il piano indicato dal bersaglio localizzato',
    'self plus skiff and passengers only, astral, ethereal, and unholy planes only': 'solo su sé stesso, la barca e i passeggeri; solo Piano Astrale, Piano Etereo e piani empi',
    // QA n249: note con una frase intera (Eumenide, Bhuta). «Tar Root» resta in originale come Tanglebriar; chiave planare come negli oggetti
    'no planar key required for amneros and the plane the quarry is on': 'non serve una chiave planare per Amneros e per il piano in cui si trova la preda',
    "only while within the tar root's cursed domain": 'solo mentre è nel Dominio Maledetto del Tar Root',
    'only while within the area to which the bhuta is bound': "solo mentre è nell'area a cui è legato il bhuta",
    // QA n249 (lotto note): frasi che non finiscono con «only» o con un pezzo che non è una voce da sola
    'a swarm of sluagh reapers': 'uno sciame di mietitori sluagh', 'can choose uncommon and rare metals': 'può scegliere metalli non comuni e rari',
    "causes those who are affected to believe they're being turned inside out": 'fa credere a chi ne è colpito di essere rivoltato come un guanto',
    'creates a flesh-eating swarm of red nindoru butterflies': 'crea uno sciame mangiacarne di farfalle nindoru rosse',
    "doesn't require secondary casters and can target a willing creature of any level": 'non richiede incantatori secondari e può bersagliare una creatura consenziente di qualsiasi livello',
    'drawing in moisture rather than blood': "assorbendo umidità invece del sangue", 'loblobi can dismiss the spell': "Loblobi può Congedare l'incantesimo",
    'only to move': 'solo per spostare', 'or soil small amounts of water': "o sporcare piccole quantità d'acqua",
    'only to the first world or the material plane': 'solo verso il Primo Mondo o il Piano Materiale',
    "only within terimor's tower": 'solo nella Torre di Terimor', 'self-only': 'solo su sé stesso', 'spiders instead of snakes': 'ragni invece di serpenti',
    'target must be a rodent': 'il bersaglio deve essere un roditore', 'to material or shadow': 'verso il Piano Materiale o il Piano delle Ombre',
    'transforms a creature into a harmless fungus-infested animal': 'trasforma una creatura in un animale inoffensivo infestato da funghi',
    'and evil planes only': 'e solo piani malvagi', 'and zombies': 'e zombie', 'and plants only': 'e solo piante', 'or rattling sounds only': 'o solo suoni di sonagli',
    'hail only each round': 'solo grandine a ogni round', 'manifests snowfall instead of mist': 'manifesta una nevicata invece della nebbia',
    'only when in bright light': 'solo quando è in luce intensa', 'and only to an area in bright light': "e solo verso un'area in luce intensa",
    'echo the past': 'Eco del Passato', 'from heartstone': 'dalla pietracuore', 'to any location in armag\'s tomb': 'verso qualsiasi luogo nella Tomba di Armag',
    "to and from the vazgorlu's demiplane only": 'solo da e verso il Semipiano di Vazgorlu',
    'self plus skiff and passengers only': 'solo su sé stesso, la barca e i passeggeri',
    // QA n253: le altre note ancora in inglese in tutto il catalogo (voci singole e frasi intere con le virgole)
    'all alignments': 'tutti gli allineamenti', 'all alignments simultaneously': 'tutti gli allineamenti contemporaneamente',
    'already cast': 'già lanciato', 'cannot currently cast': 'al momento non può lanciarlo', amped: 'con amp',
    'attuned element': 'Elemento Sintonizzato', 'blood magic': 'Magia del Sangue',bludgeoning: 'contundente', water: 'acqua', air: 'aria', cold: 'freddo',
    brass: 'ottone', 'can choose uncommon metals': 'può scegliere metalli non comuni', coven: 'Congrega',heartstone: 'pietracuore',
    'creates fungus': 'crea un fungo', 'deals cold damage': 'infligge danni da freddo', 'emotional focus': 'Focalizzazione Emotiva', focus: 'di focalizzazione',
    'greater possession': 'Possessione Superiore', 'image resembles kugaptee': "l'immagine somiglia a Kugaptee", oathrisen: 'risorto del giuramento',
    'range touch': 'gittata: contatto', 'release light': 'Rilasciare la Luce', ritual: 'rituale', self: 'su sé stesso',
    'self plus willing rider': 'su sé stesso e un cavaliere consenziente', wand: 'bacchetta', zombie: 'zombie',
    'animal, fungi, and plants only': 'solo animali, funghi e piante',
    'chiming, clinking, or rattling sounds only': 'solo tintinnii, scampanellii o rumori di sonagli',
    'crawling hands, zombies': 'mani striscianti, zombie', 'mummies, skeletons, and zombies': 'mummie, scheletri e zombie',
    'giant cockroach, giant fly or giant tick only': 'solo scarafaggio gigante, mosca gigante o zecca gigante',
    'only to move, clean, or soil small amounts of water': "solo per spostare, pulire o sporcare piccole quantità d'acqua",
    'target must be a rodent, serpent, or similar animal considered troublesome by humans':
        'il bersaglio deve essere un roditore, un serpente o un animale simile che gli umani considerano molesto',
    'self plus skiff and passengers only, astral, ethereal, and evil planes only':
        'solo su sé stesso, la barca e i passeggeri; solo Piano Astrale, Piano Etereo e piani malvagi',
};

/** Chiave delle tabelle delle frasi: minuscolo, apostrofi dritti, «cant» → «can't», spazi semplici. */
export const phraseKey = (text: string): string => text.trim().toLowerCase().replace(/[’]/g, "'").replace(/\bcant\b/g, "can't").replace(/\s+/g, ' ');

/** Separatori delle note di CA e PF: «;» e «,» fuori dalle parentesi. */
const NOTE_SEPARATORS = /;\s*|,\s*/;

/** Una voce della nota dei PF: soglie e segmenti delle truppe (tabella B6), poi il nome di una capacità. */
function hpNotePieceIt(piece: string, own: readonly OwnAbility[]): string {
    let m = /^(Thresholds?\s+)?(\d+) \((\d+) segments?\)$/i.exec(piece);
    if (m) return `${m[1] ? (/s\s*$/i.test(m[1]) ? 'Soglie ' : 'Soglia ') : ''}${m[2]} (${m[3]} segmenti)`;
    m = /^\((\d+) (segments?|squares?)\)$/i.exec(piece);
    if (m) return `(${m[1]} ${/^seg/i.test(m[2]) ? 'segmenti' : 'quadretti'})`;
    m = /^(\d+) \(froglets, immune to area damage\)(\)?)$/i.exec(piece);
    if (m) return `${m[1]} (ranocchi, immuni ai danni ad area)${m[2]}`;
    // Refuso dei dati
    m = /^absolute regneration (\d+)$/i.exec(piece);
    if (m) return `rigenerazione assoluta ${m[1]}`;
    return nameOrSame(piece, ['ability'], own);
}

/**
 * Nota dei PF (dopo `tidyStatNote`): «void healing, rejuvenation» → «guarigione del vuoto, ringiovanimento»,
 * «regeneration 20 (deactivated by cold iron)» → «rigenerazione 20 (disattivata da ferro freddo)», «Thresholds 60 (3 segments)» →
 * «Soglie 60 (3 segmenti)». Voci ignote invariate.
 */
export function monsterHpNoteIt(note: string, own: readonly OwnAbility[] = []): string {
    if (!note) return note;
    return mapListPieces(note, NOTE_SEPARATORS, piece => hpNotePieceIt(piece, own));
}

/** Una voce della nota della CA (tabella B5): «22 with shield raised», «see Spirit Hunter», «+1 status vs. unholy creatures», un nome. */
function acNotePieceIt(piece: string, own: readonly OwnAbility[]): string {
    const wrapped = /^\((.*)\)$/.exec(piece);
    if (wrapped) return `(${mapListPieces(wrapped[1], NOTE_SEPARATORS, inner => acNotePieceIt(inner, own))})`;
    // «AC 13 when broken»: la sigla inglese diventa «CA»
    const acPrefix = /^AC (\d.*)$/.exec(piece);
    if (acPrefix) return `CA ${acNotePieceIt(acPrefix[1], own)}`;
    // Creature a segmenti: «(3 segments)», «Thresholds 80 (3 segments)»
    const segments = /^(Thresholds )?(\d+) \((\d+) segments?\)$/i.exec(piece);
    if (segments) return `${segments[1] ? 'Soglie ' : ''}${segments[2]} (${segments[3]} ${segments[3] === '1' ? 'segmento' : 'segmenti'})`;
    const segmentsOnly = /^(\d+) segments?$/i.exec(piece);
    if (segmentsOnly) return `${segmentsOnly[1]} ${segmentsOnly[1] === '1' ? 'segmento' : 'segmenti'}`;
    // Voce senza numero («with mage armor», «concealed»)
    if (AC_NOTES_IT[phraseKey(piece)]) return AC_NOTES_IT[phraseKey(piece)];
    let m = /^(\d+) (.+)$/.exec(piece);
    if (m && AC_NOTES_IT[phraseKey(m[2])]) return `${m[1]} ${AC_NOTES_IT[phraseKey(m[2])]}`;
    // «29 with Parry Dance»: la CA con una capacità o un incantesimo noti
    m = /^(\d+) (with|without) (.+)$/i.exec(piece);
    const named = m ? knownNameIt(m[3], ['ability', 'spell'], own) : undefined;
    if (m && named) return `${m[1]} ${m[2].toLowerCase() === 'with' ? 'con' : 'senza'} ${named}`;
    // «22 vs. traps», «or 36 vs. non-magical» (QA n252): la CA contro un tipo di attacco
    m = /^(or )?(\d+) (?:vs\.?|against) (.+)$/i.exec(piece);
    if (m && AC_AGAINST_IT[phraseKey(m[3])]) return `${m[1] ? 'o ' : ''}${m[2]} contro ${AC_AGAINST_IT[phraseKey(m[3])]}`;
    // «24 while Dug In», «while Touching Metal»: la CA vale in uno stato (QA n240 FL2)
    m = /^(?:(\d+) )?((?:while|when) .+)$/i.exec(piece);
    const state = m ? conditionPhraseIt(m[2]) : undefined;
    if (m && state) return `${m[1] ? `${m[1]} ` : ''}${state}`;
    m = /^see (.+)$/i.exec(piece);
    if (m) {
        const name = knownNameIt(m[1], ['ability', 'spell'], own);
        return name ? `vedi ${name}` : piece;
    }
    // «+1 status vs. unholy creatures»: la regola dei TS, senza «a tutti i tiri salvezza»
    m = /^([+-]\d+) (status|circumstance|item) vs\.? (.+)$/i.exec(piece);
    if (m) {
        const it = knownNameIt(`${m[1]} ${m[2]} to all saves vs. ${m[3]}`, ['ability'], own);
        return it?.includes(' a tutti i tiri salvezza ') ? it.replace(' a tutti i tiri salvezza ', ' ') : piece;
    }
    return nameOrSame(piece, ['ability'], own);
}

/** Nota della CA: «all-around vision» → «visione totale», «(13 when broken); construct armor» → «(13 quando è rotto); armatura del costrutto». */
export function monsterAcNoteIt(note: string, own: readonly OwnAbility[] = []): string {
    if (!note) return note;
    return flattenParentheses(mapListPieces(unwrapWholeParentheses(note), NOTE_SEPARATORS, piece => acNotePieceIt(piece, own)));
}

/** «Astral Plane, Elemental Planes, or the Universe» → «il Piano Astrale, i Piani Elementali o l'Universo»; `undefined` se un piano è ignoto. */
function planesIt(list: string): string | undefined {
    const planes = list.split(/,?\s+or\s+|,\s*/).map(plane => SPELL_PLANES_IT[phraseKey(plane).replace(/^the /, '')]);
    if (!planes.length || planes.some(plane => !plane)) return undefined;
    return planes.join(', ').replace(/, ([^,]+)$/, ' o $1');
}

/** Una voce della nota di un incantesimo (tabella B9). */
function spellNotePieceIt(piece: string, own: readonly OwnAbility[]): string {
    const key = phraseKey(piece);
    if (SPELL_NOTES_IT[key]) return SPELL_NOTES_IT[key];
    let m = /^to (or from )?(?:the )?(.+) only$/.exec(key);
    if (m) {
        const planes = planesIt(m[2]);
        if (planes) return `solo ${m[1] ? 'da o verso' : 'verso'} ${planes}`;
    }
    m = /^(.+) only$/.exec(key);
    if (m) {
        const who = SPELL_ONLY_IT[m[1]];
        if (who) return `solo ${who}`;
        // Una creatura («Phistophilus Only»): il nome dalla tabella delle creature, o il nome inglese se è lasciato in originale
        const english = titleCase(m[1], true);
        const creature = creatureNameIt(english);
        if (creature !== english || isLeftOriginal('names', english)) return `solo ${creature}`;
    }
    // «3rd», «Constant 3rd» (QA n253): il rango dell'incantesimo
    m = /^(constant )?(\d+)(?:st|nd|rd|th)$/.exec(key);
    if (m) return `${m[1] ? 'costante, ' : ''}${m[2]}° rango`;
    // «Treat as Wasp Swarms» (QA n252): trattali come gli sciami indicati
    m = /^treat as (.+)$/.exec(key);
    if (m && SPELL_TREAT_AS_IT[m[1]]) return `trattali come ${SPELL_TREAT_AS_IT[m[1]]}`;
    m = /^see (.+)$/i.exec(piece);
    if (m) {
        const name = knownNameIt(m[1], ['ability', 'spell'], own);
        if (name) return `vedi ${name}`;
    }
    return piece;
}

/**
 * Nota di un incantesimo innato o preparato: «Self Only» → «solo su sé stesso», «See Dominate» → «vedi Dominare»,
 * «to the Netherworld or the Universe only» → «solo verso l'Oltretomba o l'Universo», «DC 23» → «CD 23». Voci ignote invariate.
 */
export function monsterSpellNoteIt(note: string, own: readonly OwnAbility[] = []): string {
    if (!note) return note;
    const whole = SPELL_NOTES_IT[phraseKey(note)];
    if (whole) return whole;
    // Un elenco di piani con le sue virgole («to Astral Plane, Elemental Planes, or the Universe only»): la nota intera
    const planes = /^to /i.test(note.trim()) ? spellNotePieceIt(note.trim(), own) : note;
    if (planes !== note.trim()) return planes;
    return mapListPieces(note, /,\s*/, piece => spellNotePieceIt(piece, own)).replace(/\bDC (\d+)/g, 'CD $1');
}
