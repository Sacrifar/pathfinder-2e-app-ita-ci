/**
 * Nomi italiani (non ufficiali) delle creature e dei Colpi, FOGLIA: solo le tabelle `creatures-summon.json` e (tramite `creatureOriginal.ts`,
 * anch'esso foglia) `creatures-original.json`, nessun altro modulo dell'app.
 * Sta qui, e non in `summonLocalization.ts`, perché lo usano anche i pannelli dell'iniziativa della scheda del giocatore, che non devono
 * portarsi dietro dizionari, traduzioni dei contenuti e lotti dei testi.
 */
import creaturesIt from '../data/i18n/creatures-summon.json';
import { CREATURE_NAME_LOT_FILES } from './creatureNameLots';
import { isLeftOriginal } from './creatureOriginal';

/** Nomi e Colpi: tabella storica (`creatures-summon.json`) più i file dei lotti dei nomi (`creature-names/lotto-N.json`). Una chiave sta in un
 * file solo (guardia: `creatureNameLots.test.ts`). */
const names: Readonly<Record<string, string>> = Object.assign({}, creaturesIt.names, ...CREATURE_NAME_LOT_FILES.map(file => file.names));
const dragonKinds: Readonly<Record<string, string>> = creaturesIt.dragonKinds;
const qualifiers: Readonly<Record<string, string>> = creaturesIt.qualifiers;
const strikes: Readonly<Record<string, string>> = Object.assign({}, creaturesIt.strikes, ...CREATURE_NAME_LOT_FILES.map(file => file.strikes));

/** I dati Foundry scrivono lo stesso nome con maiuscole diverse («Terra-cotta Soldier» / «Terra-Cotta Soldier», «Hound Of Tindalos» /
 * «Hound of Tindalos»): ripiego senza maiuscole quando la chiave esatta manca, così basta una voce sola. Indice costruito alla prima ricerca. */
let namesByLowerCase: Map<string, string> | undefined;
function nameIgnoringCase(base: string): string | undefined {
    namesByLowerCase ??= new Map(Object.entries(names).map(([en, it]) => [en.toLowerCase(), it]));
    return namesByLowerCase.get(base.toLowerCase());
}

/** Tutti i nomi italiani delle creature (tabella storica + lotti), per le guardie. */
export function allCreatureNamesIt(): Readonly<Record<string, string>> {
    return names;
}

/** Nome base di una creatura, senza i gruppi tra parentesi in coda: "Giant Rat (BB) (Adult)" -> "Giant Rat". */
export function creatureBaseName(name: string): string {
    return splitQualifiers(name).base;
}

/** "Giant Rat (BB) (Adult, Spellcaster)" -> base "Giant Rat" + gruppi tra parentesi in coda. */
function splitQualifiers(name: string): { base: string; groups: string[] } {
    const groups: string[] = [];
    let base = name.trim();
    for (let match = /^(.*?)\s*\(([^()]*)\)$/.exec(base); match && match[1]; match = /^(.*?)\s*\(([^()]*)\)$/.exec(base)) {
        groups.unshift(match[2]);
        base = match[1];
    }
    return { base, groups };
}

/** Qualificatori che concordano col nome («Runa Vivente (Arcana)»). */
const qualifiersByName: Readonly<Record<string, Readonly<Record<string, string>>>> = creaturesIt.qualifiersByName;
/** Qualificatori con un numero: «Level 14» -> «Livello 14». */
const NUMBERED_IT: Readonly<Record<string, string>> = { Level: 'Livello', Tier: 'Fascia', Quest: 'Missione' };

/** Un gruppo tra parentesi: i termini noti (Adult, Spellcaster...) si traducono, tag di fonte e numeri (BB, PFS 3-98, 1-2) restano. */
function qualifierIt(group: string, base: string): string {
    return group.split(',').map(piece => {
        const trimmed = piece.trim();
        return qualifiersByName[base]?.[trimmed]
            ?? qualifiers[trimmed]
            ?? trimmed.replace(/^(Level|Tier|Quest) (?=\d)/, (_, word: string) => `${NUMBERED_IT[word]} `);
    }).join(', ');
}

/** «Weak» / «Elite» davanti al nome dei dati: aggettivo in coda come «Conte Vampiro Evasivo Debole» (glossario: weak = Debole, elite = Élite). */
const ADJUSTMENT_PREFIX_IT: Readonly<Record<string, string>> = { Weak: 'Debole', Elite: 'Élite' };

function baseNameIt(base: string): string | undefined {
    const direct = names[base] ?? nameIgnoringCase(base);
    if (direct) return direct;
    // "Black Dragon" -> "Drago Nero", "Horned Archdragon" -> "Arcidrago Cornuto" (Adult / Young / Spellcaster sono qualificatori)
    const dragon = /^(.+) (Dragon|Archdragon)$/.exec(base);
    if (dragon) {
        const kind = dragonKinds[dragon[1]];
        if (kind) return `${dragon[2] === 'Dragon' ? 'Drago' : 'Arcidrago'} ${kind}`;
    }
    // "Weak Spider Swarm" -> "Sciame di Ragni Debole", solo se il resto del nome ha una resa
    const adjusted = /^(Weak|Elite) (.+)$/.exec(base);
    if (adjusted) {
        const rest = baseNameIt(adjusted[2]);
        if (rest) return `${rest} ${ADJUSTMENT_PREFIX_IT[adjusted[1]]}`;
    }
    // Nome lasciato in originale per scelta (creatures-original.json): il nome resta com'è, ma qualificatori e Weak/Elite si traducono
    // («Kasesh (Stone)» -> «Kasesh (Pietra)»); senza questo ramo tutto il nome restava inglese
    if (isLeftOriginal('names', base)) return base;
    return undefined;
}

/** Il nome base (senza parentesi in coda) ha una resa decisa? Vale anche una resa uguale all'inglese («Shade», «Jann») o «resta in originale». */
export function hasCreatureBaseNameIt(base: string): boolean {
    return baseNameIt(base) !== undefined;
}

/** Nome italiano di una creatura; senza traduzione, il nome inglese invariato. */
export function creatureNameIt(name: string): string {
    const { base, groups } = splitQualifiers(name);
    const translated = baseNameIt(base);
    if (!translated) return name;
    return groups.length ? `${translated} ${groups.map(group => `(${qualifierIt(group, base)})`).join(' ')}` : translated;
}

/** Nome italiano di un Colpo dalla sola tabella dei Colpi (senza il ripiego sulle armi di `equipment.it.json`); `undefined` se manca. */
export function strikeTableNameIt(name: string): string | undefined {
    return strikes[name];
}
