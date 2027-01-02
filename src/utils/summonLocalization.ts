import { catalogNameMatches } from '../data/formerCatalogNames';
/**
 * Nomi italiani (non ufficiali) delle creature evocate e dei loro Colpi.
 *
 * Dati: `src/data/i18n/creatures-summon.json` (nomi, tipi di drago, qualificatori, Colpi). Voce assente = nome inglese.
 * I Colpi che sono armi (Shortsword, Dagger, Composite Longbow...) usano il nome gia' tradotto in equipment.it.json.
 * Sono solo funzioni di resa: la creatura salvata sul personaggio resta in inglese (le traduzioni si caricano in ritardo
 * e la lingua puo' cambiare), la lingua si applica a schermo.
 */
import type { GMMonster } from '../data/gmMonsters';
import { findGlossaryEntry } from '../data/monsterAbilityGlossary';
import abilitiesIt from '../data/i18n/creatures-summon-abilities.json';
import { getContentNameIt } from '../data/translations';
import { it as itStrings } from '../i18n/it';
import { bestiaryFamilyNameIt, bestiaryFamilyTextIt } from './bestiaryFamilies';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { convertFeetInItalianText } from './formatDistance';
import { autoAdjustedName } from './monsterAdjustments';
import { localizeSpellDamage } from './spellText';
import { summonAbilityNameIt, summonTextIt } from './summonTexts';
import { TRAIT_IT } from './traitLabel';

const abilities: Readonly<Record<string, string>> = abilitiesIt.abilities;
const senses: Readonly<Record<string, string>> = abilitiesIt.senses;
const saveKinds: Readonly<Record<string, string>> = abilitiesIt.saveKinds;
const bonusTypes: Readonly<Record<string, string>> = abilitiesIt.bonusTypes;
const regenerationBreakers: Readonly<Record<string, string>> = abilitiesIt.regenerationBreakers;

/** Condizioni tra parentesi di «Fast Healing N (…)»: frase italiana minuscola. */
const fastHealingConditions: Readonly<Record<string, string>> = {
    'While Touching Metal': 'mentre tocca il metallo',
    'While Touching Fire': 'mentre tocca il fuoco',
    'In Open Air': "all'aria aperta",
    // Come la voce esatta «Fast Healing 2 (In Shadow)» di creatures-summon-abilities.json
    'In Shadow': "all'ombra",
    'in Shadow': "all'ombra",
    'While Underground': 'sottoterra',
    'While Underwater': "sott'acqua",
};

// Nomi delle creature: la tabella sta nel modulo foglia `creatureNames.ts` (lo leggono anche i pannelli dell'iniziativa della scheda)
export { creatureNameIt };

/**
 * Nome italiano di un Colpo: tabella delle parti del corpo, poi armi/oggetti gia' tradotti; altrimenti l'inglese.
 * Un oggetto con il grado davanti («Greater Thunderstone», «Major Acid Flask») ha il nome dei dati con il grado tra parentesi
 * («Thunderstone (Greater)» = «Pietra Tonante (Superiore)»: QA n241 FL6).
 */
export function strikeNameIt(name: string): string {
    const graded = /^(Lesser|Moderate|Greater|Major|True) (.+)$/.exec(name.trim());
    return strikeTableNameIt(name) ?? getContentNameIt('equipment', name)
        ?? (graded ? getContentNameIt('equipment', `${graded[2]} (${graded[1]})`) : undefined) ?? name;
}

/** Regole per famiglie di capacita' con numeri o parentesi; `undefined` se nessuna si applica. */
function abilityByRule(name: string): string | undefined {
    let m = /^([+-]\d+) (Status|Circumstance|Item) (?:to|To) All Saves (?:vs\.|Vs\.) (.+)$/.exec(name);
    if (m) {
        const kind = saveKinds[m[3]];
        if (kind) return `${m[1]} ${bonusTypes[m[2]]} a tutti i tiri salvezza contro ${kind}`;
        // Tipo non in tabella: le famiglie del bestiario ne conoscono altri (paura, effetti di morte...); altrimenti inglese
        return bestiaryFamilyNameIt(name, abilityNameIt);
    }
    if (senses[name]) return senses[name];
    m = /^(.+?)(?: \((Imprecise|Precise)\))? (\d+ feet)$/.exec(name);
    if (m && senses[m[1]]) {
        const precision = m[2] ? ` (${m[2] === 'Imprecise' ? 'impreciso' : 'preciso'})` : '';
        return `${senses[m[1]]}${precision} ${convertFeetInItalianText(m[3])}`;
    }
    m = /^(.+) Venom$/.exec(name);
    if (m) {
        const creature = creatureNameIt(m[1]);
        return creature !== m[1] ? `Veleno di ${creature}` : undefined;
    }
    m = /^Construct Armor(?: \(Hardness (\d+)\))?$/.exec(name);
    if (m) return m[1] ? `Armatura del Costrutto (Durezza ${m[1]})` : 'Armatura del Costrutto';
    m = /^(Improved )?Push(?: \((\d+ feet)\)| (\d+ feet))$/.exec(name);
    if (m) return `Spingere${m[1] ? ' Migliorato' : ''} ${convertFeetInItalianText(m[2] ?? m[3])}`;
    m = /^Telepathy \((\d+ feet)\)$/i.exec(name);
    if (m) return `Telepatia (${convertFeetInItalianText(m[1])})`;
    if (/^Telepathy \(Touch Only\)$/i.test(name)) return 'Telepatia (solo contatto)';
    m = /^Push or Pull (\d+ feet)$/i.exec(name);
    if (m) return `Spingere o Tirare ${convertFeetInItalianText(m[1])}`;
    m = /^Fast Healing (\d+)(?: \((.+)\))?$/.exec(name);
    if (m) {
        const condition = m[2] ? fastHealingConditions[m[2]] : undefined;
        if (!m[2]) return `Guarigione Rapida ${m[1]}`;
        return condition ? `Guarigione Rapida ${m[1]} (${condition})` : undefined;
    }
    m = /^Regeneration (\d+) \(Deactivated by (.+)\)$/.exec(name);
    if (m) {
        const breakers = m[2].split(/,? or |, /).map(word => regenerationBreakers[word.trim()]);
        // Un breaker sconosciuto lascia tutto in inglese (come Fast Healing e Veleno): niente frasi miste
        if (breakers.some(breaker => !breaker)) return undefined;
        return `Rigenerazione ${m[1]} (Disattivata da ${breakers.join(', ').replace(/, ([^,]+)$/, ' o $1')})`;
    }
    m = /^Planar Adaptation \((.+)\)$/.exec(name);
    if (m) return `Adattamento Planare (${TRAIT_IT[m[1].toLowerCase()] ?? m[1]})`;
    return bestiaryFamilyNameIt(name, abilityNameIt);
}

/**
 * Nome italiano di una capacita' di una creatura: tabella propria, regole per famiglie, glossario dei mostri (numero in coda
 * conservato), poi i nomi gia' tradotti di azioni e talenti. Senza traduzione, il nome inglese.
 */
export function abilityNameIt(name: string): string {
    const exact = abilities[name];
    if (exact) return exact;
    const byRule = abilityByRule(name);
    if (byRule) return byRule;
    const glossary = findGlossaryEntry(name);
    // Solo il nome nudo o con un numero in coda: le parentesi (es. «Regeneration 20 (deactivated by acid)») non sono coperte
    const plain = /^([^\d(]+?)(?:\s+(\d[\d\s+/-]*))?$/.exec(name);
    if (glossary && plain) {
        const label = itStrings[`gmCheat.monster.${glossary.slug}.name`];
        if (label) return plain[2] ? `${label} ${plain[2].trim()}` : label;
    }
    // I `names` dei lotti riempiono solo i buchi: mai sopra le altre fonti
    return getContentNameIt('action', name) ?? getContentNameIt('feat', name) ?? summonAbilityNameIt(name) ?? name;
}

const SAVE_IT: Readonly<Record<string, string>> = { fortitude: 'Tempra', reflex: 'Riflessi', will: 'Volontà' };

/**
 * Testo italiano di un'azione/capacità di una creatura evocata, per le famiglie ricorrenti degli animali:
 * - il testo è il solo nome dell'azione («Knockdown», «Grab»): il nome italiano;
 * - Pack Attack («The wolf's Strikes deal 1d4 extra damage to creatures within reach of at least two of the wolf's allies.»);
 * - Constrict («1d6 bludgeoning damage, basic fortitude save DC 18 Constrict»).
 * Un testo fuori dalle famiglie resta `undefined` (si mostra l'inglese: niente frasi inventate).
 */
export function actionTextIt(action: { name: string; text: string }): string | undefined {
    return actionTextFamilyIt(action) ?? summonTextIt(action.text ?? '');
}

/** Solo le famiglie a regola (senza la tabella dei lotti): lo usa anche lo script di estrazione per sapere cosa manca. */
export function actionTextFamilyIt(action: { name: string; text: string }): string | undefined {
    const text = (action.text ?? '').trim();
    if (!text) return undefined;
    if (text === action.name.trim()) return abilityNameIt(action.name);
    let m = /^The .+?(?:'s|'|) (?:Strikes|attack) deals? (\d+d\d+(?:[+-]\d+)?) extra (precision )?damage to creatures within (?:the )?reach of at least two of (?:the )?.+? allies\.?$/i.exec(text);
    if (m) return `I Colpi della creatura infliggono ${m[1]} danni extra${m[2] ? ' di precisione' : ''} alle creature entro portata di almeno due suoi alleati.`;
    m = /^(\d+d\d+(?:[+-]\d+)?) ([a-z]+)(?: damage)?, basic (fortitude|reflex|will) save DC (\d+)(?: .+)?$/i.exec(text);
    if (m) return `${m[1]} ${localizeSpellDamage(m[2], 'it')}, tiro salvezza base su ${SAVE_IT[m[3].toLowerCase()]} CD ${m[4]}`;
    return bestiaryFamilyTextIt(action, abilityNameIt) ?? withGlossaryTailIt(action, text);
}

/**
 * Testo seguito dal nome della capacità («…creatures. Sneak Attack»): è il `@Localize[PF2E.NPC.Abilities.Glossary.X]` appiattito dei dati.
 * Si traduce il corpo con le famiglie e si accoda il nome italiano; senza resa del corpo o del nome resta `undefined` (tutto in inglese).
 */
function withGlossaryTailIt(action: { name: string; text: string }, text: string): string | undefined {
    const name = action.name.trim();
    if (!text.endsWith(`. ${name}`)) return undefined;
    const nameIt = abilityNameIt(name);
    if (nameIt === name) return undefined;
    const body = actionTextFamilyIt({ name, text: text.slice(0, -name.length).trim() });
    return body ? `${body} ${nameIt}` : undefined;
}

/** Nome da mostrare nella lingua scelta. */
export function localizedCreatureName(name: string, language: string): string {
    return language === 'it' ? creatureNameIt(name) : name;
}

const italianCollator = new Intl.Collator('it');

/**
 * Elenco nell'ordine del selettore: in italiano a parita' di livello conta il nome mostrato (non quello inglese);
 * in inglese l'elenco resta com'e' (gia' ordinato per livello e nome).
 */
export function sortByShownName<T extends { name: string; id: string; level: number }>(entries: readonly T[], language: string): readonly T[] {
    if (language !== 'it') return entries;
    return [...entries].sort((a, b) => a.level - b.level
        || italianCollator.compare(creatureNameIt(a.name), creatureNameIt(b.name))
        || italianCollator.compare(a.id, b.id));
}

/** True se il nome inglese o quello italiano contiene il testo cercato (senza maiuscole). */
export function creatureNameMatches(name: string, needle: string): boolean {
    return catalogNameMatches('creatures', { name, nameIt: creatureNameIt(name) }, needle);
}

/** «fast healing 2 (in shadow)» (qualunque maiuscola) -> «Guarigione Rapida 2 (all'ombra)»; undefined se non e' Guarigione Rapida o la condizione non e' nota. */
function fastHealingIt(text: string): string | undefined {
    const m = /^fast healing (\d+)(?: \((.+)\))?$/i.exec(text.trim());
    if (!m) return undefined;
    if (!m[2]) return `Guarigione Rapida ${m[1]}`;
    const key = Object.keys(fastHealingConditions).find(k => k.toLowerCase() === m[2].toLowerCase());
    return key ? `Guarigione Rapida ${m[1]} (${fastHealingConditions[key]})` : undefined;
}

/**
 * B25: la Guarigione Rapida in italiano (stessa tabella delle evocazioni, `fastHealingConditions`): la capacita' con la sua condizione e
 * la riga «PF» (`hpNote`, «fast healing 2 (in shadow)»).
 */
export function localizeArchiveFastHealing(monster: GMMonster, language: string): GMMonster {
    if (language !== 'it') return monster;
    const hpNote = monster.hpNote?.split(/(\s*;\s*)/).map(part => fastHealingIt(part) ?? part).join('');
    const actions = monster.actions.map(action => {
        const nameIt = fastHealingIt(action.name);
        return nameIt && !action.nameIt ? { ...action, nameIt } : action;
    });
    const changed = hpNote !== monster.hpNote || actions.some((a, i) => a !== monster.actions[i]);
    return changed ? { ...monster, ...(hpNote !== undefined ? { hpNote } : {}), actions } : monster;
}

/**
 * Guarigione Rapida piu' nomi e testi delle capacita' dove la traduzione esiste (tabelle, regole per famiglie, glossario, lotti del
 * bestiario); dove manca resta l'inglese, voce per voce. Nome della creatura e Colpi NON cambiano.
 * Non e' la resa a schermo (quella e' `localizeMonsterForDisplay`): l'Archivio la passa allo statblock come `logMonster`, cosi' il registro
 * dei tiri scrive gli stessi nomi di prima.
 */
export function localizeArchiveAbilities(monster: GMMonster, language: string): GMMonster {
    if (language !== 'it') return monster;
    const base = localizeArchiveFastHealing(monster, language);
    const actions = base.actions.map(action => {
        const nameIt = action.nameIt || abilityNameIt(action.name);
        const textIt = action.textIt || actionTextIt(action);
        const next = {
            ...action,
            ...(nameIt && nameIt !== action.name ? { nameIt } : {}),
            ...(textIt && textIt !== action.text ? { textIt } : {}),
        };
        return next.nameIt === action.nameIt && next.textIt === action.textIt ? action : next;
    });
    return actions.some((a, i) => a !== base.actions[i]) ? { ...base, actions } : base;
}

/** Nome italiano di un mostro: quello scritto o salvato vince, salvo il «X (Élite)» composto da `applyAdjustment` sul nome inglese. */
function monsterNameIt(monster: GMMonster): string {
    // Nome composto dall'app: sempre la traduzione corrente, anche se quella salvata è invecchiata (segno `nameItAuto`, rev. #521 M1)
    const adjusted = autoAdjustedName(monster);
    if (adjusted) return `${creatureNameIt(adjusted.base)} (${adjusted.suffixIt})`;
    return monster.nameIt || creatureNameIt(monster.name);
}

/**
 * LA resa a schermo di uno statblock (carta evocata, anteprima, Archivio, mostri del GM). In italiano: nome, Colpi, nomi e testi delle
 * capacita', Guarigione Rapida; dove manca la traduzione resta l'inglese. In inglese e' lo stesso oggetto.
 * `name` e `text` restano inglesi: glossario, ricariche, manovre e tiri li leggono cosi'. Cio' che scrive il GM (`nameIt`, `textIt`) vince.
 * E' una copia di SOLA RESA: non va salvata (chi salva o scrive in sessione usa il mostro originale).
 */
export function localizeMonsterForDisplay(monster: GMMonster, language: string): GMMonster {
    if (language !== 'it') return monster;
    const base = localizeArchiveFastHealing(monster, language);
    return {
        ...base,
        nameIt: monsterNameIt(base),
        attacks: base.attacks.map(attack => ({ ...attack, nameIt: attack.nameIt || monsterStrikeNameIt(attack.name, base.actions) })),
        actions: base.actions.map(action => ({ ...action, nameIt: action.nameIt || abilityNameIt(action.name), textIt: action.textIt || actionTextIt(action) })),
    };
}

/**
 * Nome italiano di un Colpo di una creatura: tabella dei Colpi e armi; se nessuna delle due lo conosce e la creatura ha una capacità con
 * lo stesso nome inglese (l'oggetto che descrive l'attacco: «Battle-Grapple Innovation» di Zovi, «False Weapon», «Splatter»), il nome
 * italiano di quella capacità, così Colpo e capacità si leggono uguali (QA n244). Solo la stessa creatura: un Colpo omonimo di una
 * capacità altrui non cambia.
 */
function monsterStrikeNameIt(name: string, actions: GMMonster['actions']): string {
    const strike = strikeNameIt(name);
    if (strike !== name) return strike;
    const same = actions.find(action => action.name === name);
    return same ? same.nameIt || abilityNameIt(name) : strike;
}

/**
 * Una copia dell'archivio nel bestiario si riconosce solo da `source` (il titolo della pubblicazione: c'e' in tutte le creature dei pack;
 * l'id e' nuovo). Un mostro senza fonte e' creato a mano e non si traduce: un nome che coincide con uno delle tabelle resta suo.
 */
export const isArchiveCopy = (monster: GMMonster): boolean => Boolean(monster.source?.trim());

/** Resa di un mostro del bestiario del GM: quella comune per le copie dell'archivio, il mostro com'e' per quelli creati a mano. */
export function localizeSavedMonster(monster: GMMonster, language: string): GMMonster {
    return isArchiveCopy(monster) ? localizeMonsterForDisplay(monster, language) : monster;
}

/** Nome da mostrare negli elenchi e negli avvisi per un mostro del bestiario o appena copiato; '' se non ha nome. */
export function shownMonsterName(monster: GMMonster, language: string): string {
    if (language !== 'it') return monster.name || monster.nameIt;
    return (isArchiveCopy(monster) ? monsterNameIt(monster) : monster.nameIt) || monster.name;
}
