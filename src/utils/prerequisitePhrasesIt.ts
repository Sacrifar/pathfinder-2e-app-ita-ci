import { skills as skillDefs } from '../data/skills';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { ancestryFeatureTranslations, ancestryTranslations, classTranslations, getContentNameIt, getLoreNameIt, heritageTranslations, loreSubtypeTranslations } from '../data/translations';
import { traitNameIt } from './traitLabel';
import { contentTranslationFiles } from '../data/i18n';
import { PREREQUISITES_FIXED_IT, normalizePrerequisiteKey } from './prerequisiteFixedIt';

/**
 * Regole di frase per i prerequisiti dei talenti (lotto L3): ogni regola compone la resa italiana solo con termini già tradotti altrove
 * (competenze, abilità, sottoclassi, nomi di talenti/azioni/incantesimi, Sorgente Curativa/Dannosa, sacro/empio). Un testo con una parte
 * senza resa NON viene tradotto a metà: la funzione dà `undefined` e il testo resta inglese (elenco in docs/report/lotto-l3-testi.md).
 */

const PROFICIENCY_IT: Record<string, string> = { trained: 'addestrato', expert: 'esperto', master: 'maestro', legendary: 'leggendario' };
const SAVE_IT: Record<string, string> = { fortitude: 'Tempra', reflex: 'Riflessi', will: 'Volontà' };

/** «a, b o c»: i testi inglesi separano con virgola, «or» e «and» (con o senza virgola di Oxford) */
function splitList(text: string): string[] {
    return text.split(/\s*,\s*(?:(?:or|and)\s+)?|\s+(?:or|and)\s+/i).map(p => p.trim()).filter(Boolean);
}

function joinIt(parts: string[], word: 'o' | 'e'): string {
    return parts.length < 2 ? parts[0] ?? '' : `${parts.slice(0, -1).join(', ')} ${word} ${parts[parts.length - 1]}`;
}

const listWord = (text: string): 'o' | 'e' => (/\band\b/i.test(text) && !/\bor\b/i.test(text) ? 'e' : 'o');

const skillIt = (name: string): string | undefined => skillDefs.find(s => s.name.toLowerCase() === name.trim().toLowerCase())?.nameIt;

/** «Fortitude» → «Tempra», «Arcana» → «Arcano», «Warfare Lore» → «Sapienza (Guerra)» (solo se il sottotipo ha già una resa) */
function skillOrLoreIt(name: string): string | undefined {
    const skill = skillIt(name);
    if (skill) return skill;
    const lore = /^(.+?) Lore$/i.exec(name.trim());
    if (lore && loreSubtypeTranslations[lore[1].trim()]) return getLoreNameIt(name.trim());
    return undefined;
}

const sanitize = (t: string) => t.trim().replace(/\s+/g, ' ').replace(/[.]$/, '');

/** Nomi di sottoclasse (racket, metodologia, istinto…) indicizzati per tipo italiano */
interface SubclassIndex { typeIt: string; options: Map<string, string> }
let subclassIndex: Map<string, SubclassIndex> | null = null;

const SUBCLASS_TYPE_WORDS: Record<string, { clazz: string; type: string; typeIt: string }> = {
    racket: { clazz: 'Rogue', type: 'Racket', typeIt: 'racket' },
    methodology: { clazz: 'Investigator', type: 'Methodology', typeIt: 'metodologia' },
    doctrine: { clazz: 'Cleric', type: 'Doctrine', typeIt: 'dottrina' },
    cause: { clazz: 'Champion', type: 'Cause', typeIt: 'causa' },
    mystery: { clazz: 'Oracle', type: 'Mystery', typeIt: 'mistero' },
    'fatal method': { clazz: 'Necromancer', type: 'Fatal Method', typeIt: 'metodo fatale' },
    'grim fascination': { clazz: 'Necromancer', type: 'Grim Fascination', typeIt: 'fascinazione macabra' },
    'research field': { clazz: 'Alchemist', type: 'Research Field', typeIt: 'campo di ricerca' },
    innovation: { clazz: 'Inventor', type: 'Innovation', typeIt: 'innovazione' },
};

function subclassOptions(word: string): SubclassIndex | undefined {
    if (!subclassIndex) {
        subclassIndex = new Map();
        for (const [word2, def] of Object.entries(SUBCLASS_TYPE_WORDS)) {
            const type = CLASS_SPECIALIZATIONS_BY_NAME[def.clazz]?.find(t => t.name === def.type);
            if (!type) continue;
            const options = new Map<string, string>();
            for (const o of type.options) {
                if (!o.nameIt || o.nameIt === o.name) continue;
                // «Armor Innovation» = «Innovazione Armatura»: nelle liste resta solo il nome («armatura»)
                const short = def.type === 'Innovation' ? { en: o.name.replace(/ Innovation$/, ''), it: o.nameIt.replace(/^Innovazione /, '') } : { en: o.name, it: o.nameIt };
                options.set(short.en.toLowerCase(), short.it);
            }
            subclassIndex.set(word2, { typeIt: def.typeIt, options });
        }
    }
    return subclassIndex.get(word);
}

/** «thief racket», «empiricism or interrogation methodology», «armor, construct, or weapon innovation»: tipo + nomi già tradotti */
export function subclassPhrase(t: string): string | undefined {
    const m = /^(.+?) (racket|methodology|doctrine|cause|mystery|fatal method|grim fascination|research field|innovation)$/i.exec(t);
    if (!m) return undefined;
    const index = subclassOptions(m[2].toLowerCase());
    if (!index) return undefined;
    const names = splitList(m[1]).map(p => index.options.get(p.toLowerCase()));
    if (!names.length || !names.every(Boolean)) return undefined;
    const plural = names.length > 1 && m[2].toLowerCase() === 'innovation';
    return `${plural ? 'innovazioni' : index.typeIt} ${joinIt(names as string[], listWord(m[1]))}`;
}

/** Nome di talento/azione/incantesimo già tradotto, anche con iniziali minuscole nel testo inglese */
function contentNameIt(name: string): string | undefined {
    const small = new Set(['of', 'the', 'and', 'in', 'to', 'a', 'an', 'or', 'on', 'for']);
    const titled = name.trim().split(/\s+/).map((w, i) => (i > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
    for (const category of ['action', 'spell', 'feat'] as const) {
        for (const candidate of [name.trim(), titled]) {
            const it = getContentNameIt(category, candidate);
            if (it && it !== candidate) return it;
        }
    }
    return undefined;
}

/** Fisso «testo inglese in minuscolo senza punto finale» → resa. Solo frasi fatte di termini già tradotti. */
const PHRASES: Record<string, string> = {
    holy: 'sacro', unholy: 'sacrilego',
    'holy or unholy': 'sacro o sacrilego', 'holy or unholy trait': 'tratto sacro o sacrilego',
    "you aren't holy": 'non sei sacro', 'you are not holy': 'non sei sacro', "you aren't unholy": 'non sei sacrilego', 'you are unholy': 'sei sacrilego',
    'you do not have the holy trait': 'non hai il tratto sacro',
    'you are not sanctified with the holy or unholy trait': 'non sei santificato con il tratto sacro o sacrilego',
    'healing font': 'Sorgente Curativa', 'harmful font': 'Sorgente Dannosa', 'harmful font or healing font': 'Sorgente Dannosa o Sorgente Curativa',
    'lay on hands': 'Imposizione delle Mani',
    'you follow a deity': 'segui una divinità', 'you follow a good-aligned deity': 'segui una divinità di allineamento buono',
    'you worship a good-aligned deity': 'adori una divinità di allineamento buono', 'you follow a good-aligned deity or patron': 'segui una divinità o un patrono di allineamento buono',
    "can't have a patron deity": 'non puoi avere una divinità patrona',
    'you have a swim speed': 'hai una Velocità di nuoto', "you don't have a swim speed": 'non hai una Velocità di nuoto',
    'you have a focus pool': 'hai una riserva di focalizzazione',
    'you have a versatile heritage': 'hai un lignaggio versatile',
    'darkvision': 'scurovisione',
    'divine spells': 'incantesimi divini', 'arcane spells': 'incantesimi arcani', 'occult spells': 'incantesimi occulti', 'primal spells': 'incantesimi primevi',
    'ability to cast spells from slots': 'capacità di lanciare incantesimi con slot incantesimo',
    'spellcasting class feature': 'privilegio di classe da incantatore',
    'spellbook': 'libro degli incantesimi',
    'living creature': 'creatura vivente',
    'medium size': 'taglia Media', 'medium or small size': 'taglia Media o Piccola',
    'master proficiency in a weapon': 'competenza da maestro in un’arma',
    'expert in at least one saving throw': 'esperto in almeno un tiro salvezza',
    'expert in any kind of weapon or unarmed attack': "esperto in qualsiasi tipo di arma o attacco senz'armi",
    'expert in any kind of weapon or unarmed attacks': "esperto in qualsiasi tipo di arma o attacco senz'armi",
    'at least two stances': 'almeno due posizioni', 'at least one stance feat': 'almeno un talento di posizione',
    'one or more domain spells': 'uno o più incantesimi di dominio',
    'trained in light, medium, or heavy armor': 'addestrato nelle armature leggere, medie o pesanti',
    'trained in martial firearms': 'addestrato nelle armi da fuoco marziali',
    'expert in medium or heavy armor': 'esperto nelle armature medie o pesanti',
    'claw unarmed attack': "attacco senz'armi con artigli", 'jaws unarmed attack': "attacco senz'armi con le fauci",
    'fangs unarmed attack': "attacco senz'armi con le zanne", 'tusks unarmed attack': "attacco senz'armi con le zanne",
    "you have a hand free and aren't already wielding a spectral dagger": 'hai una mano libera e non stai già impugnando un pugnale spettrale',
    "you've been reduced to 0 hit points while engulfed by an ooze": 'sei stato ridotto a 0 Punti Ferita mentre eri inghiottito da una melma',
    'you speak muan': 'parli Muan',
    "you're not a fey": 'non sei un fatato',
    'you have died at least once': 'sei morto almeno una volta',
    'you are cursed or have previously been cursed': 'sei maledetto o lo sei stato in passato',
    'you have multiple animal companions': 'hai più compagni animali',
    "you can't already use the rage action": 'non puoi già usare l’azione Furia',
    'you are not immune to diseases or poisons': 'non sei immune alle malattie o ai veleni',
    "you aren't immune to diseases or poisons": 'non sei immune alle malattie o ai veleni',
    'your eidolon is a phantom': 'il tuo eidolon è un fantasma',
    'your entity is a demon': 'la tua entità è un demone', 'your entity is a fey': 'la tua entità è un fatato',
    'your entity is an aberration or outer entity': 'la tua entità è un’aberrazione o un’entità esterna',
    'your animal shape has a fly speed': 'la tua forma animale ha una Velocità di volo', 'your animal shape has a swim speed': 'la tua forma animale ha una Velocità di nuoto',
    'your animal shape grants a claw unarmed attack': "la tua forma animale concede un attacco senz'armi con artigli",
    'your animal shape grants a fangs or jaws unarmed attack': "la tua forma animale concede un attacco senz'armi con zanne o fauci",
    'your animal shape grants an antler, horn, or tusk unarmed attack': "la tua forma animale concede un attacco senz'armi con palchi, corna o zanne",
    'precise strike 6d6': 'Colpo Preciso 6d6',
    'sneak attack 2d6': 'Attacco Furtivo 2d6',
    'you have been in a psychic duel': 'hai partecipato a un duello psichico',
    // Lotto L4 (termini approvati dall'utente il 2026-11-24)
    "champion's aura": 'aura del Campione',
    'warden spells': 'incantesimi del Custode',
    'counterspell': 'Controincantesimo',
    'exactly one kinetic element': 'esattamente un elemento cinetico', 'two or more kinetic elements': 'due o più elementi cinetici',
    'passed the hellknight test': 'aver superato la Prova dei Cavalieri Infernali',
    "you've refused to take or have failed the hellknight test": "hai rifiutato di sostenere la Prova dei Cavalieri Infernali o l'hai fallita",
    // cause: i vecchi nomi pre-Remaster (paladin/redeemer/liberator) sono le cause Giustizia, Redenzione, Liberazione
    'paladin cause': 'causa della Giustizia', 'redeemer cause': 'causa della Redenzione', 'liberator cause': 'causa della Liberazione',
    'unarmed attack with your tail': "attacco senz'armi con la coda", 'unarmed attack with your tongue': "attacco senz'armi con la lingua",
    'you have permanent wings (such as from an ancestry or graft)': "hai ali permanenti (per esempio da una stirpe o da un innesto)",
    'horse animal companion': 'compagno animale cavallo',
};

/** Vecchi nomi pre-Remaster degli incantesimi → nome Remaster già nei dati (verificato sulle description dei talenti Truffatore Magico) */
const OLD_SPELL_NAMES: Record<string, string> = {
    'mage hand': 'Telekinetic Hand', 'obscuring mist': 'Mist', 'cloudkill': 'Toxic Cloud', 'dancing lights': 'Light',
    'floating disk': 'Carryall', 'vampiric touch': 'Vampiric Feast',
};

/** Parti del corpo degli attacchi senz'armi dei compagni animali (parole comuni, come nelle carte dei compagni in pets.ts: foot «zampa», pincer «chela»; talon e claw hanno la stessa resa «artiglio», come pets.ts) */
const BODY_PART_IT: Record<string, string> = {
    claw: 'artiglio', talon: 'artiglio', fist: 'pugno', pincer: 'chela', tail: 'coda', wings: 'ali', jaws: 'fauci', fangs: 'zanne',
    antlers: 'palchi', horn: 'corno', head: 'testa', foot: 'zampa', hoof: 'zoccolo',
};

/** Animali mannari (were-): «<animale> mannaro» (tigre è femminile) */
const WERE_IT: Record<string, string> = {
    wolf: 'lupo mannaro', bear: 'orso mannaro', rat: 'ratto mannaro', bat: 'pipistrello mannaro', boar: 'cinghiale mannaro',
    crocodile: 'coccodrillo mannaro', moose: 'alce mannaro', shark: 'squalo mannaro', tiger: 'tigre mannara',
};

/** Cause del Campione (nomi già nei dati) */
const CAUSE_IT: Record<string, string> = {
    grandeur: 'Grandiosità', justice: 'Giustizia', liberation: 'Liberazione', redemption: 'Redenzione', desecration: 'Dissacrazione', iniquity: 'Iniquità', obedience: 'Obbedienza',
};

/** Mente subconscia dello Psichico (nomi già nei dati) */
const SUBCONSCIOUS_IT: Record<string, string> = {
    'emotional acceptance': 'Accettazione Emotiva', 'gathered lore': 'Sapere Accumulato', 'precise discipline': 'Disciplina Precisa', 'wandering reverie': 'Fantasticheria Vagante',
};

/** Elementi cinetici: «l'aria», «il fuoco»… */
const ELEMENT_IT: Record<string, string> = { air: "l'aria", earth: 'la terra', fire: 'il fuoco', metal: 'il metallo', water: "l'acqua", wood: 'il legno' };

const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** «Guarigione e Danno»: due incantesimi con nome già tradotto */
function both(a: string, b: string): string | undefined {
    const x = contentNameIt(a), y = contentNameIt(b);
    return x && y ? `${x} e ${y}` : undefined;
}

/** Prima lettera maiuscola quando la frase fissa è un periodo («Sei empio.»): la frase inglese ha l'iniziale maiuscola o un soggetto «you» */
function asSentence(it: string, original: string): string {
    return /^you\b/i.test(original) || /^your\b/i.test(original) ? `${cap1(it)}.` : it;
}

// ── Lotto T1 ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Regole per i prerequisiti che si compongono solo di nomi già tradotti (verificati con una scansione di sola lettura su talenti, incantesimi, azioni,
// oggetti, retaggi, privilegi, tratti e glossario: docs/report/lotto-t1-proposte.md). Tutto o niente: una parte senza resa lascia il testo inglese.

const TRADITION_PLURAL_IT: Record<string, string> = { arcane: 'arcani', divine: 'divini', occult: 'occulti', primal: 'primevi' };
const TRADITION_SINGULAR_IT: Record<string, string> = { arcane: 'arcano', divine: 'divino', occult: 'occulto', primal: 'primevo' };

let heritageNames: Map<string, string> | null = null;
/** Nome italiano di un retaggio, di un privilegio di ascendenza o di un'ascendenza (maiuscole indifferenti) */
function heritageNameIt(name: string): string | undefined {
    if (!heritageNames) {
        heritageNames = new Map();
        for (const map of [heritageTranslations, ancestryFeatureTranslations, ancestryTranslations] as Array<Record<string, { nameIt: string }>>) {
            // anche i nomi uguali all'inglese (Kitsune, Nagaji…): sono la resa fissata dal dizionario
            for (const [en, v] of Object.entries(map)) if (v.nameIt && !heritageNames.has(en.toLowerCase())) heritageNames.set(en.toLowerCase(), v.nameIt);
        }
    }
    return heritageNames.get(name.trim().toLowerCase());
}

/** Nomi di equipaggiamento (armature, armi) già tradotti (maiuscole indifferenti nel testo inglese) */
let equipmentLower: Map<string, string> | null = null;
let equipmentVersion = -1;
const equipmentIt = (name: string): string | undefined => {
    // l'indice si ricostruisce quando le traduzioni di massa crescono (si caricano in modo differito)
    const size = Object.keys(contentTranslationFiles.equipment.names).length;
    if (!equipmentLower || equipmentVersion !== size) {
        equipmentLower = new Map();
        for (const [en, it] of Object.entries(contentTranslationFiles.equipment.names)) if (it && it !== en) equipmentLower.set(en.toLowerCase(), it);
        equipmentVersion = size;
    }
    // i nomi degli oggetti hanno le iniziali maiuscole (glossario): «addestrato in Armatura Completa dei Cavalieri Infernali»
    return equipmentLower.get(name.trim().toLowerCase());
};

const classNameIt = (name: string): string | undefined => {
    const it = (classTranslations as Record<string, { nameIt: string }>)[name.trim().replace(/^./, c => c.toUpperCase())]?.nameIt;
    return it && it !== name ? it : undefined;
};

/** «a, b o c» con i nomi risolti; `undefined` se uno non ha resa */
function namesList(text: string, resolve: (name: string) => string | undefined): string | undefined {
    const parts = splitList(text);
    const names = parts.map(resolve);
    return parts.length > 0 && names.every(Boolean) ? joinIt(names as string[], listWord(text)) : undefined;
}

const T1_FIXED: Record<string, string> = {
    'construct companion': 'compagno costrutto',
    'ability to cast a ritual': 'capacità di lanciare un rituale',
    'ability to create or control undead': 'capacità di creare o controllare non morti',
    'able to create or control undead': 'capacità di creare o controllare non morti',
    'ability to permanently create or control undead': 'capacità di creare o controllare non morti in modo permanente',
    'at least one summon spell in your spellbook or repertoire': 'almeno un incantesimo con il tratto convocazione nel tuo libro degli incantesimi o nel tuo repertorio',
    'bloodline spell': 'incantesimo della linea di sangue',
    'deity who grants harm divine font': 'divinità che concede la Sorgente Dannosa',
    'deity who grants heal divine font': 'divinità che concede la Sorgente Curativa',
    'deity that allows clerics to have both fonts': 'divinità che permette ai chierici di avere entrambe le sorgenti',
    'worship a deity with a divine font that grants heal': 'adori una divinità con una sorgente divina che concede Guarigione',
    'deity with a simple or unarmed attack favored weapon': "divinità la cui arma preferita è un'arma semplice o un attacco senz'armi",
    "trained with your deity's favored weapon": "addestrato con l'arma preferita della tua divinità",
    "expert in your deity's favoured weapon": "esperto nell'arma preferita della tua divinità",
    "expert in at least one of your order's favored weapons": "esperto in almeno una delle armi preferite del tuo ordine",
    'you have a fiendish patron deity': 'hai una divinità patrona nefanda',
    'must worship a deity that lists "holy" or "unholy" in their sanctification': 'devi adorare una divinità che elenca «sacro» o «sacrilego» nella sua santificazione',
    'trained in at least one skill and expert in at least one skill': "addestrato in almeno un'abilità ed esperto in almeno un'abilità",
    'master in crafting, performance, or a lore skill': "maestro in Artigianato, Esibizione o un'abilità di Sapienza",
    'master in religion or your deity\'s divine skill': "maestro in Religione o nell'abilità divina della tua divinità",
    'spell repertoire or ability to prepare spells': 'repertorio di incantesimi o capacità di preparare incantesimi',
    'any oracle mystery': "qualsiasi mistero dell'oracolo",
    'you have a spellcasting class feature with the divine or primal tradition': 'hai un privilegio di classe da incantatore con la tradizione divina o primeva',
    'assurance in that skill': "Garanzia in quell'abilità",
};

/** Regole del lotto T1: `undefined` se non si applicano o se una parte non ha resa. */
/** Affiliazioni ai rami del Mago (chiave in minuscolo): stessi nomi di `BRANCH_NAME_IT` in wizardArcaneSchool.ts. */
const WIZARD_AFFILIATION_IT: Record<string, string> = {
    'cascade bearers': 'affiliazione ai Portatori della Cascata',
    'emerald boughs': 'affiliazione ai Rami di Smeraldo',
    'rain-scribes': 'affiliazione agli Scrivani della Pioggia',
    'tempest-sun mages': 'affiliazione ai Maghi del Sole-Tempesta',
};

function t1Phrase(t: string): string | undefined {
    // Lotto T2: i testi con resa fissata a mano (nomi e frasi approvati, prerequisiteFixedIt.ts)
    const approved = PREREQUISITES_FIXED_IT[normalizePrerequisiteKey(t)];
    if (approved) return approved;
    const key = t.toLowerCase();
    const fixed = T1_FIXED[key];
    if (fixed) return fixed;

    // Etnie e affiliazioni (nomi propri invariati, decisione del coordinatore 2026-11-25: ethnicity = «etnia», affiliation = «affiliazione»): «Nidalese ethnicity», «Cascade Bearers affiliation»
    const ethnicity = /^(.+?) ethnicity$/i.exec(t);
    if (ethnicity) return `etnia ${joinIt(splitList(ethnicity[1]).map(n => n.replace(/^Tian-Uae$/, 'Tian-Yae')), listWord(ethnicity[1]))}`;
    const affiliation = /^(.+?) affiliation$/i.exec(t);
    if (affiliation) {
        // Rami della Scuola della Saggezza Radicata del Mago: tradotti ovunque come nel modale (decisione dell'utente 2026-11-25, lotto N2)
        const wizardBranch = WIZARD_AFFILIATION_IT[affiliation[1].replace(/^Rain Scribes$/i, 'Rain-Scribes').toLowerCase()];
        return wizardBranch ?? `affiliazione ${affiliation[1].replace(/^Rain-Scribes$/, 'Rain Scribes')}`;
    }

    // Nome di un retaggio, di un privilegio di ascendenza o di un'ascendenza (da solo o in elenco): «Hunter automaton», «snaptongue tripkee», «awakened mind»
    const heritage = namesList(t, heritageNameIt);
    if (heritage) return heritage;

    // «class granting no more Hit Points per level than 8 + your Constitution modifier»
    const hp = /^class granting no more Hit Points per level than (\d+) \+ your Constitution modifier$/i.exec(t);
    if (hp) return `classe che concede non più di ${hp[1]} Punti Ferita + il tuo modificatore di Costituzione per livello`;

    // «bloodline that grants divine or occult spells», «arcane or primal patron»
    const bloodline = /^bloodline (?:that|the) grants? ((?:arcane|divine|occult|primal)(?:(?:,| or| and)\s*(?:or |and )?(?:arcane|divine|occult|primal))*) spells$/i.exec(t);
    if (bloodline) {
        const names = [...bloodline[1].matchAll(/arcane|divine|occult|primal/gi)].map(m => TRADITION_PLURAL_IT[m[0].toLowerCase()]);
        return `linea di sangue che concede incantesimi ${joinIt(names, listWord(bloodline[1]))}`;
    }
    const patron = /^(arcane or primal|divine or occult) patron$/i.exec(t);
    if (patron) return `patrono ${joinIt(patron[1].split(' or ').map(x => TRADITION_SINGULAR_IT[x.toLowerCase()]), 'o')}`;

    // «ability to cast at least one polymorph spell», «ability to cast at least one spell with the darkness trait», «can cast at least one spell with the vitality trait»
    const castTrait = /^(ability to cast|can cast) at least one (?:(\w+) spell|spell with the (\w+) trait)$/i.exec(t);
    if (castTrait) {
        const trait = traitNameIt((castTrait[2] ?? castTrait[3]).toLowerCase());
        if (trait) return `${/^ability/i.test(castTrait[1]) ? 'capacità di lanciare' : 'puoi lanciare'} almeno un incantesimo con il tratto ${trait.toLowerCase()}`;
    }

    // «at least one primal innate spell», «… innate spell from a gnome heritage or ancestry feat», «… arcane or occult innate spell gained from a gnome heritage or gnome ancestry feat»
    const innate = /^at least one (?:(arcane or occult|primal) )?innate spell(?: (?:from|gained from) (?:an? )?([\w-]+) (?:heritage or (?:\2 )?ancestry feat|ancestry feat))?$/i.exec(t);
    if (innate) {
        const tradition = innate[1] ? joinIt(innate[1].split(' or ').map(x => TRADITION_SINGULAR_IT[x.toLowerCase()]), 'o') : undefined;
        const ancestry = innate[2] ? heritageNameIt(innate[2]) : undefined;
        if (!innate[2] || ancestry) {
            const source = innate[2] ? (/heritage or/i.test(t) ? `lignaggio o talento di stirpe ${ancestry!.toLowerCase()}` : `talento di stirpe ${ancestry!.toLowerCase()}`) : '';
            return `almeno un incantesimo innato${tradition ? ` ${tradition}` : ''}${source ? ` ottenuto da un ${source}` : ''}`;
        }
    }

    // «<nome del retaggio> or at least one primal innate spell from a gnome heritage or feat»
    const kijimuna = /^(.+?) heritage or at least one primal innate spell from a gnome heritage or feat$/i.exec(t);
    if (kijimuna) {
        const name = heritageNameIt(kijimuna[1]);
        if (name) return `lignaggio ${name} o almeno un incantesimo innato primevo da un lignaggio o talento gnomo`;
    }

    // Competenza in abilità con la scelta legata alla tradizione o al lignaggio: «legendary in Arcana or Religion, depending on your chosen tradition»
    const depending = /^(trained|expert|master|legendary) in (.+?),? depending on (your chosen tradition|bloodline)$/i.exec(t);
    if (depending) {
        const skills = namesList(depending[2], p => skillIt(p));
        if (skills) return `${PROFICIENCY_IT[depending[1].toLowerCase()]} in ${skills}, a seconda ${/bloodline/i.test(depending[3]) ? 'della linea di sangue' : 'della tradizione scelta'}`;
    }
    // «legendary in the skill associated with your eidolon's tradition»
    const associated = /^(trained|expert|master|legendary) in the skill associated with your (eidolon|patron)'s tradition$/i.exec(t);
    if (associated) return `${PROFICIENCY_IT[associated[1].toLowerCase()]} nell'abilità associata alla tradizione del tuo ${associated[2].toLowerCase() === 'eidolon' ? 'eidolon' : 'patrono'}`;
    // «legendary in either Arcana or Nature and master in the other»
    const either = /^(legendary|master) in either (\w+) or (\w+) and (master|expert) in the other$/i.exec(t);
    if (either) {
        const a = skillIt(either[2]), b = skillIt(either[3]);
        const second = PROFICIENCY_IT[either[4].toLowerCase()];
        if (a && b) return `${PROFICIENCY_IT[either[1].toLowerCase()]} in ${a} o ${b} ${second === 'esperto' ? 'ed' : 'e'} ${second} nell'altra`;
    }
    // «legendary in Thievery or master in Arcana, Nature, Occultism, or Religion»
    const mixed = /^(legendary) in (\w+) or (master) in (.+)$/i.exec(t);
    if (mixed) {
        const first = skillIt(mixed[2]), others = namesList(mixed[4], p => skillIt(p));
        if (first && others) return `leggendario in ${first} o maestro in ${others}`;
    }
    // «master in a Decipher Writing skill»
    const skillWithAction = /^(trained|expert|master|legendary) in a (.+?) skill$/i.exec(t);
    if (skillWithAction && !/^lore$/i.test(skillWithAction[2])) {
        const action = getContentNameIt('action', skillWithAction[2]);
        if (action) return `${PROFICIENCY_IT[skillWithAction[1].toLowerCase()]} in un'abilità con l'azione ${action}`;
    }
    // «master in Crafting, Quick Repair»: un'abilità e un talento già tradotti
    const skillAndFeat = /^(trained|expert|master|legendary) in (\w+), (.+)$/i.exec(t);
    if (skillAndFeat) {
        const skill = skillIt(skillAndFeat[2]), feat = contentNameIt(skillAndFeat[3]);
        if (skill && feat) return `${PROFICIENCY_IT[skillAndFeat[1].toLowerCase()]} in ${skill}, ${feat}`;
    }

    // Competenza in un'armatura o un'arma con nome già tradotto: «trained in Hellknight plate», «expert in Hellknight half plate or Hellknight plate»
    const gear = /^(trained|expert|master|legendary) in (.+)$/i.exec(t);
    if (gear) {
        const names = namesList(gear[2], equipmentIt);
        if (names) return `${PROFICIENCY_IT[gear[1].toLowerCase()]} in ${names}`;
    }
    // «trained in the weapon you chose for Unconventional Weaponry»
    const chosen = /^(trained|expert|master|legendary) in the weapon you chose for (.+)$/i.exec(t);
    if (chosen) {
        const feat = contentNameIt(chosen[2]);
        if (feat) return `${PROFICIENCY_IT[chosen[1].toLowerCase()]} nell'arma scelta per ${feat}`;
    }

    // «Opening Stance (Fighter)», «Reflexive Stance (Monk)»: nome del talento e classe già tradotti
    const withClass = /^(.+?) \((\w+)\)$/.exec(t);
    if (withClass) {
        const feat = contentNameIt(withClass[1]), clazz = classNameIt(withClass[2]);
        if (feat && clazz) return `${feat} (${clazz})`;
        // «Iruxi Armaments (Claws)»: parte del corpo già tradotta
        const part = { claws: 'Artigli', fangs: 'Zanne', tail: 'Coda' }[withClass[2].toLowerCase()];
        const armaments = contentNameIt(withClass[1]);
        if (armaments && part) return `${armaments} (${part})`;
    }

    // «Pickpocket skill feat», «leaf leshy heritage or Cat Fall skill feat»
    const skillFeat = /^(?:(.+?) heritage or )?(.+?) skill feat$/i.exec(t);
    if (skillFeat) {
        const feat = contentNameIt(skillFeat[2]);
        const heritageName = skillFeat[1] ? heritageNameIt(skillFeat[1]) : undefined;
        if (feat && (!skillFeat[1] || heritageName)) return `${heritageName ? `lignaggio ${heritageName} o ` : ''}talento di abilità ${feat}`;
    }

    // «dispel magic in your spell repertoire»
    const repertoire = /^(.+?) in your spell repertoire$/i.exec(t);
    if (repertoire) {
        const spell = contentNameIt(repertoire[1]);
        if (spell) return `${spell} nel tuo repertorio di incantesimi`;
    }

    // «Blessed Counterstrike feat or Retributive Strike reaction, champion's reaction that grants … (including the … causes)»
    const counter = /^(.+?) feat or (.+?) reaction, (champion's reaction that grants .+)$/i.exec(t);
    if (counter) {
        const feat = contentNameIt(counter[1]), action = contentNameIt(counter[2]), rest = localizePrerequisitePhrase(counter[3]);
        if (feat && action && rest) return `talento ${feat} o reazione ${action}, ${rest}`;
    }

    // «Two of the five elemental stances (Ironblood Stance, Mountain Stance, …, and Tangled Forest Stance)»
    const stances = /^two of the five elemental stances \((.+)\)$/i.exec(t);
    if (stances) {
        const names = namesList(stances[1], contentNameIt);
        if (names) return `due delle cinque posizioni elementali (${names.replace(/ o ([^,]+)$/, ' e $1')})`;
    }

    return undefined;
}

/**
 * `true` se il testo ha una resa fissata a mano (frase fissa L3/L4 o tabella approvata T2): quella resa (di solito in minuscolo, come frase) vince sul nome di un
 * privilegio di classe con lo stesso nome («Ki Spells» = «Incantesimi Ki» come nome del privilegio, «incantesimi ki» come prerequisito), lotto N2.
 */
export function hasFixedPrerequisitePhrase(text: string): boolean {
    const t = sanitize(text);
    return PHRASES[t.toLowerCase()] !== undefined || PREREQUISITES_FIXED_IT[normalizePrerequisiteKey(t)] !== undefined;
}

/**
 * Frasi dei prerequisiti dei talenti che si compongono solo di termini già tradotti; `undefined` quando non c'è una regola o una parte non ha resa.
 */
export function localizePrerequisitePhrase(text: string): string | undefined {
    const t = sanitize(text);
    const key = t.toLowerCase();
    const fixed = PHRASES[key];
    if (fixed) return asSentence(fixed, t);

    // «worship Milani» / «you worship Milani» (nomi propri invariati)
    const worship = /^(?:you )?worships? ([A-Z][\w'-]*(?: [A-Z][\w'-]*)*)$/.exec(t);
    if (worship) return asSentence(`adori ${worship[1]}`, t);

    const subclass = subclassPhrase(t);
    if (subclass) return subclass;

    // «at least 100 years old»
    const age = /^at least (\d+) years old$/i.exec(t);
    if (age) return `almeno ${age[1]} anni di età`;

    // «expert in Fortitude saves», «expert in Will», «master in Fortitude or Reflex saves»
    const save = /^(trained|expert|master|legendary) in (fortitude|reflex|will)(?: saves?| saving throws?)?$/i.exec(t);
    if (save) return `${PROFICIENCY_IT[save[1].toLowerCase()]} nei tiri salvezza su ${SAVE_IT[save[2].toLowerCase()]}`;
    const saves = /^(trained|expert|master|legendary) in ((?:fortitude|reflex|will)(?:\s*(?:,|or|and)\s*(?:or |and )?(?:fortitude|reflex|will))+)(?: saves?)?$/i.exec(t);
    if (saves) {
        const names = [...saves[2].matchAll(/fortitude|reflex|will/gi)].map(m => SAVE_IT[m[0].toLowerCase()]);
        return `${PROFICIENCY_IT[saves[1].toLowerCase()]} nei tiri salvezza su ${joinIt(names, listWord(saves[2]))}`;
    }

    // «master in a Recall Knowledge skill», «expert in a skill used to Recall Knowledge», «trained in a skill with the Recall Knowledge action»
    const recall = /^(trained|expert|master|legendary) in a (?:recall knowledge skill|skill (?:used to|with the) recall knowledge(?: action| skill)?)$/i.exec(t);
    if (recall) {
        const action = getContentNameIt('action', 'Recall Knowledge');
        if (action) return `${PROFICIENCY_IT[recall[1].toLowerCase()]} in un'abilità con l'azione ${action}`;
    }

    // «trained in Legal Lore», «master in Warfare Lore», «expert in Crafting or Cooking Lore», «trained in Crafting, Herbalism Lore, or Medicine»
    const prof = /^(trained|expert|master|legendary)(?: (?:in|at))? (?:either )?(.+)$/i.exec(t);
    if (prof) {
        const parts = splitList(prof[2]);
        // «Crafting or Cooking Lore»: «Lore» finale condiviso da una voce che non è un'abilità («Cooking»)
        const sharedLore = /\bLore$/i.test(parts[parts.length - 1] ?? '');
        const names = parts.map((p, i) => skillOrLoreIt(p) ?? (sharedLore && i < parts.length - 1 ? skillOrLoreIt(`${p} Lore`) : undefined));
        if (parts.length && names.every(Boolean)) return `${PROFICIENCY_IT[prof[1].toLowerCase()]} in ${joinIt(names as string[], listWord(prof[2]))}`;
    }

    // «Acrobat, Celebrity, Dandy, or Gladiator Dedication»: ogni nome è un talento Dedizione già tradotto
    const dedication = /^(.+?) Dedication$/i.exec(t);
    if (dedication) {
        const names = splitList(dedication[1]).map(p => getContentNameIt('feat', `${p} Dedication`));
        if (names.length && names.every(Boolean)) return joinIt(names as string[], listWord(dedication[1]));
    }

    // Nome di talento, azione o incantesimo già tradotto (anche in minuscolo e in elenco: «Intercept Attack or Shield Block»)
    const single = contentNameIt(t);
    if (single) return single;
    const alternatives = splitList(t);
    if (alternatives.length > 1) {
        const names = alternatives.map(contentNameIt);
        if (names.every(Boolean)) return joinIt(names as string[], listWord(t));
    }

    // «ability to cast <incantesimo>»: l'incantesimo con nome già tradotto
    const cast = /^(?:ability to cast|able to cast|you can cast) (?:the )?(.+?)(?: cantrip)?$/i.exec(t);
    if (cast) {
        const old = OLD_SPELL_NAMES[cast[1].trim().toLowerCase()];
        const spell = old ? contentNameIt(old) : /^heal and harm$/i.test(cast[1].trim()) ? both('Heal', 'Harm') : contentNameIt(cast[1]);
        if (spell) return `capacità di lanciare ${spell}`;
    }

    // «werewolf»…: animale mannaro
    const were = /^were(\w+)$/i.exec(t);
    if (were && WERE_IT[were[1].toLowerCase()]) return WERE_IT[were[1].toLowerCase()];

    // «emotional acceptance subconscious mind»
    const mind = /^(.+?) subconscious mind$/i.exec(t);
    if (mind && SUBCONSCIOUS_IT[mind[1].toLowerCase()]) return `mente subconscia ${SUBCONSCIOUS_IT[mind[1].toLowerCase()]}`;

    // «air is in your elemental philosophy»
    const philosophy = /^(air|earth|fire|metal|water|wood) is in your elemental philosophy$/i.exec(t);
    if (philosophy) return `${cap1(ELEMENT_IT[philosophy[1].toLowerCase()])} fa parte della tua filosofia elementale.`;

    // «champion's reaction that grants an ally resistance to an enemy's damage (including the grandeur, justice, liberation, and redemption causes)»
    const reaction = /^champion's reaction that grants (an ally resistance to an enemy's damage|extra damage with your Strikes) \(including the (.+?) causes\)$/i.exec(t);
    if (reaction) {
        const causes = splitList(reaction[2]).map(c => CAUSE_IT[c.toLowerCase()]);
        if (causes.every(Boolean)) {
            const effect = /^an ally/i.test(reaction[1]) ? 'concede a un alleato resistenza al danno di un nemico' : 'concede danni extra con i tuoi Colpi';
            return `reazione del Campione che ${effect} (comprese le cause ${joinIt(causes as string[], 'e')})`;
        }
    }

    // «fly Speed of at least 20 feet» (metri: 1,5 m ogni 5 piedi)
    const speed = /^(fly|swim|climb|land) speed of at least (\d+) feet$/i.exec(t);
    if (speed) {
        const kind = { fly: 'volo', swim: 'nuoto', climb: 'scalata', land: 'terra' }[speed[1].toLowerCase() as 'fly'];
        return `Velocità di ${kind} di almeno ${String(Number(speed[2]) * 0.3).replace('.', ',')} m`;
    }

    // «can cast 3rd rank spells»
    const rank = /^can cast (\d+)(?:st|nd|rd|th) rank spells$/i.exec(t);
    if (rank) return `puoi lanciare incantesimi di ${rank[1]}° grado`;

    // «animal companion with a claw, fist, pincer, or talon unarmed attack», «animal companion with wings»
    const companion = /^animal companion with (?:an? )?(.+?)( unarmed attack)?$/i.exec(t);
    // senza «unarmed attack» solo «wings»: i pezzi «animal companion with a jaws» di un «or» vanno trattati dal testo intero
    if (companion && (companion[2] || /^wings$/i.test(companion[1]))) {
        const parts = splitList(companion[1]).map(p => BODY_PART_IT[p.toLowerCase()]);
        if (parts.length && parts.every(Boolean)) {
            const unique = [...new Set(parts as string[])];
            return companion[2] ? `compagno animale con attacco senz'armi (${joinIt(unique, listWord(companion[1]))})` : `compagno animale con ${joinIt(unique, listWord(companion[1]))}`;
        }
    }

    const t1 = t1Phrase(t);
    return t1 ? asSentence(t1, t) : undefined;
}
