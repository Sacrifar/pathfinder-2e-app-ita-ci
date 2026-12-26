/**
 * Talenti che l'oracolo non modella: quali misure di base possono toccare (oracolo.md §5). Le regole grezze di Foundry e la
 * descrizione servono SOLO a decidere cosa non giudicare, mai a calcolare l'effetto.
 * Due errori opposti, tutti e due da evitare:
 *   - maschera troppo stretta → una regola che vale a riposo resta giudicata senza il suo effetto: se l'app la dimentica,
 *     app e oracolo sbagliano insieme (falso uguale). Dove la maschera non sa, maschera.
 *   - maschera troppo larga → misure non toccate escono dal confronto senza motivo (correttivo 1 della #819, M1).
 */
import { ABILITA, slug } from './abilita';
import { grezziConEtichetta, grezzo, grezzoPerId, type Grezzo } from './datiGrezzi';
import type { Arma } from './tipi';

/** Schemi di chiavi: nome esatto, con `*` per qualunque tratto (`skill:*`, `skill:*-lore`) */
export type Schema = string;
type Regola = Record<string, unknown>;
type SceltePerFlag = Record<string, string>;

const TUTTE_ABILITA: Schema[] = ['skill:*', 'training:*'];
const SAPIENZE: Schema[] = ['skill:*-lore', 'training:*-lore'];
const SALVEZZE: Schema[] = ['fortitude', 'reflex', 'will'];
const PROF_SALVEZZE: Schema[] = ['proficiency:fortitude', 'proficiency:reflex', 'proficiency:will'];
const PROF_ARMATURE: Schema[] = ['proficiency:unarmored', 'proficiency:light', 'proficiency:medium', 'proficiency:heavy'];
const PROF_ARMI: Schema[] = ['proficiency:unarmed', 'proficiency:simple', 'proficiency:martial', 'proficiency:advanced'];
const COLPI: Schema[] = ['attack:*', 'damage:*', 'dice:*', 'faces:*', 'map:*', 'tipo:*', 'componente:*'];
const MAGIA: Schema[] = ['spellAttack', 'spellDC', 'proficiency:spellAttack', 'proficiency:spellDC', 'cantrips', 'focusPoints',
    'spellSlots:*', 'repertoire:*'];
const ARMATURA: Schema[] = ['ac', 'speed', 'skill:*', 'training:*'];

/** Tutte le chiavi di un solo Colpo nella misura del banco */
export const schemiColpo = (id: string): Schema[] =>
    ['attack:', 'damage:', 'dice:', 'faces:', 'soloExtra:', 'precisione:', 'primaDelMinimo:'].map(p => p + id)
        .concat(['map:', 'tipo:', 'componente:'].map(p => `${p}${id}:*`));

/** Riferimento di Foundry alla scelta di un ChoiceSet dello stesso talento */
const RIF_SCELTA = /\{item\|flags\.system\.rulesSelections\.([A-Za-z0-9_-]+)\}/g;

/** Mette al posto dei riferimenti le scelte salvate; quelli senza scelta restano come sono */
function risolvi(testo: string, scelte: SceltePerFlag, minuscolo = true): string {
    return testo.replace(RIF_SCELTA, (rif, flag: string) => {
        const v = scelte[flag];
        return v ? (minuscolo ? v.toLowerCase() : v) : rif;
    });
}

/** Selettori che nessuna misura di base legge: azioni singole (Climb, Swim), cure ricevute, viaggio */
const SELETTORI_MUTI = new Set(['travel-speed', 'climb', 'swim', 'healing-received']);

/** Selettori delle regole numeriche di Foundry → misure. Un selettore che non si sa leggere maschera tutto. */
function daSelettore(sel: string): Schema[] {
    const s = sel.toLowerCase();
    if (/\{item\|/.test(s)) return ['*'];
    const abilita = s.replace(/-check$/, '');
    if (ABILITA[abilita] || abilita.endsWith('-lore')) return ['skill:' + abilita];
    if (s === 'ac') return ['ac'];
    if (s === 'hp' || s === 'hp-per-level') return ['maxHP'];
    if (s === 'perception' || s === 'perception-check') return ['perception', 'initiative'];
    if (s === 'initiative') return ['initiative'];
    if (s === 'saving-throw') return SALVEZZE;
    if (SALVEZZE.includes(s)) return [s];
    if (/^(skill-check|skill|.*-skill-check)$/.test(s)) return TUTTE_ABILITA;
    if (/^(str|dex|con|int|wis|cha)-based$/.test(s)) return ['*'];
    if (/spell-(attack|dc)|spell-damage|^spell/.test(s)) return MAGIA;
    if (/^class(-dc)?$|class-dc$/.test(s)) return ['classDC'];
    if (SELETTORI_MUTI.has(s)) return [];
    if (/speed/.test(s)) return ['speed'];
    if (/attack|strike|damage|unarmed|melee|ranged|weapon/.test(s)) return [...COLPI, 'spellAttack'];
    return ['*'];
}

/** Percorsi di `ActiveEffectLike` → misure. Una scelta non salvata maschera tutta la famiglia che il percorso nomina. */
function daPercorso(path: string): Schema[] {
    const p = path.toLowerCase();
    // `system.skills.bardic-lore` (Bardic Lore) non ha il punto dopo il nome: il caso che mascherava tutte le abilità.
    const abilita = /system\.skills\.([a-z-]+)(\.|$)/.exec(p);
    if (abilita) return ['skill:' + abilita[1], 'training:' + abilita[1]];
    if (/system\.skills\.\{item\|/.test(p)) return TUTTE_ABILITA;
    const salvezza = /system\.saves\.([a-z]+)(\.|$)/.exec(p);
    if (salvezza) return [salvezza[1], 'proficiency:' + salvezza[1]];
    if (/system\.saves\.\{item\|/.test(p)) return [...SALVEZZE, ...PROF_SALVEZZE];
    if (/system\.perception/.test(p)) return ['perception', 'initiative', 'proficiency:perception'];
    // Competenza in un'arma base precisa (Viking Shieldbearer: spada lunga o ascia): non tocca il pugno né le categorie.
    if (/system\.proficiencies\.attacks\.weapon-base-/.test(p)) return ['proficiency:weapon-base-*'];
    if (/system\.proficiencies\.attacks\.\{item\|/.test(p)) return [...PROF_ARMI, ...COLPI];
    const att = /system\.proficiencies\.attacks\.([a-z-]+)/.exec(p);
    if (att) return ['proficiency:' + att[1], ...COLPI];
    if (/system\.proficiencies\.defenses\.\{item\|/.test(p)) return [...PROF_ARMATURE, 'ac'];
    const dif = /system\.proficiencies\.defenses\.([a-z-]+)/.exec(p);
    if (dif) return ['proficiency:' + dif[1], 'ac'];
    if (/classdc|class-dc|proficiencies\.classdcs/.test(p)) return ['classDC', 'proficiency:classDC'];
    // `aliases.witch` = `occult` (patrono della Strega): dice con quale tradizione si legge la competenza negli incantesimi della
    // classe. È un nome, non un grado: al più cambia la magia.
    if (/spellcasting|proficiencies\.(spell|aliases\.)/.test(p)) return MAGIA;
    if (/attributes\.hp(\.max)?$/.test(p)) return ['maxHP'];
    if (/attributes\.speed|movement/.test(p)) return ['speed'];
    if (/system\.build\.attributes|system\.abilities/.test(p)) return ['*'];
    if (/system\.build\.languages/.test(p)) return ['language'];
    if (/^inventory\.bulk|bonusencumbrancebulk|bonuslimitbulk/.test(p)) return ['bulk'];
    // Scelta non salvata in un percorso intero (Canny Acumen senza scelta): non si sa cosa tocca.
    if (/\{item\|/.test(p)) return ['*'];
    // Dati descrittivi, risorse e flag letti solo da altre regole dello stesso talento (Adopted Ancestry, Diehard, Gang Up,
    // Pet, Multilingual, Breath Control): nessuna misura di base li legge.
    if (/^flags\.|^system\.(details|traits|resources|attributes\.hp\.recovery)/.test(p)) return [];
    if (/^system\.attributes\.(dying|wounded|doomed|flanking|familiarabilities|reach|handsfree)\b/.test(p)) return [];
    return ['*'];
}

/**
 * Quello che il PG ha già al livello del calcolo, senza i talenti che la maschera deve leggere: serve a non coprire un effetto che
 * non cambia niente. Senza, ogni addestramento conta come nuovo.
 */
export interface StatoPG {
    livello: number;
    /** gradi della tabella di classe e dei talenti modellati, per categoria (`martial`, `light`, `will`) */
    gradi: Partial<Record<string, number>>;
    /** slug dei talenti del PG presi fino a quel livello, ognuno con le sue scelte e, se non è modellato, la sua maschera */
    talenti: readonly string[];
    /** slug dei talenti che l'oracolo calcola, e che quindi non hanno una maschera loro */
    modellati?: readonly string[];
}

/** Percorso di un grado → categoria (`system.proficiencies.attacks.simple.rank` → `simple`) */
const GRADO_DI = /^system\.(?:proficiencies\.(?:attacks|defenses)\.(unarmed|simple|martial|advanced|unarmored|light|medium|heavy)|saves\.(fortitude|reflex|will)|(perception))\.rank$/;

/**
 * La regola porta un grado a un valore che il PG ha già (Magus Dedication: addestrato nelle armi semplici, che il Ladro ha dal 1°):
 * `upgrade` tiene il più alto, quindi non cambia niente. Un valore calcolato o un altro modo contano come un cambiamento.
 */
function nonAlza(r: Regola, path: string, pg: StatoPG | undefined): boolean {
    const m = GRADO_DI.exec(path);
    const categoria = m && (m[1] ?? m[2] ?? m[3]);
    return !!pg && !!categoria && r.mode === 'upgrade' && typeof r.value === 'number' && (pg.gradi[categoria] ?? 0) >= r.value;
}

/**
 * La regola vale da un livello che il PG non ha ancora (Weapon Proficiency: esperto dall'11°, `{gte: [self:level, 11]}`). Solo una
 * condizione diretta del predicato, dove tutte devono essere vere: dentro `or` e `not` non si legge.
 */
function nonAncora(predicato: unknown, pg: StatoPG | undefined): boolean {
    return !!pg && Array.isArray(predicato) && predicato.some(x => {
        const gte = (x as { gte?: unknown } | null)?.gte;
        return Array.isArray(gte) && gte[0] === 'self:level' && typeof gte[1] === 'number' && pg.livello < gte[1];
    });
}

// ---------------------------------------------------------------------------------------------------------------------
// Predicati (B2): un modificatore con predicato si salta solo se il predicato è falso a riposo.

/** Prefissi delle opzioni del tiro che esistono solo in una situazione: falsi sul numero a riposo */
const SITUAZIONALI_PREFISSI = ['action:', 'target:', 'origin:', 'substitute:', 'spellshape:', 'self:effect:', 'self:condition:',
    'terrain:', 'check:', 'damage:', 'item:damage:', 'item:tag:', 'item:granter:', 'parent:', 'encounter', 'inflicts:'];
/** Opzioni del pugno a riposo (PC p. 279: agile, finesse, nonlethal, unarmed) */
const PUGNO_OPZIONI = new Set(['item:slug:fist', 'item:base:fist', 'item:category:unarmed', 'item:group:brawling', 'item:melee',
    'item:trait:agile', 'item:trait:finesse', 'item:trait:nonlethal', 'item:trait:unarmed', 'item:unarmed', 'item:damage:type:bludgeoning']);
/** Le stesse, come opzioni nude del tiro del pugno */
const TRATTI_PUGNO = new Set(['agile', 'finesse', 'nonlethal', 'unarmed', 'melee']);

/**
 * Opzioni del tiro di un Colpo a riposo: `vere` (opzioni `item:` e nude), `note` le famiglie di `item:` che l'oracolo
 * conosce per intero (un'opzione assente di una famiglia nota è falsa; una di famiglia ignota è vera, cioè maschera).
 */
export interface OpzioniColpo { vere: Set<string>; note: (a: string) => boolean }

/**
 * Del danno l'oracolo dà solo il tipo (`item:damage:type:`). Dadi e facce (`item:damage:die:faces:6` di Deadly Simplicity e
 * Powerful Lash) cambiano con le rune e i talenti: sottofamiglie ignote, quindi vere (correttivo 2 della #823, R15).
 */
const dannoNonRisolto = (x: string) => x.startsWith('item:damage') && !x.startsWith('item:damage:type:');

/**
 * Un oggetto con rune o potenziamento ha tratti che non stanno nel JSON: holy e unholy li danno ai Colpi (GMC p. 238-239),
 * e Foundry può aggiungere quelli delle rune d'energia e magical. La famiglia `trait` allora non è nota (correttivo 2, C1).
 */
// Anche la sola runa Poderosa: striking.json ha il tratto magical (correttivo 3, C1 bis).
const conRune = (a: Arma | undefined) => !!a && ((a.rune?.length ?? 0) > 0 || (a.potenza ?? 0) > 0 || (a.colpo ?? 0) > 0);
const diTratto = (x: string) => x === 'item:trait' || x.startsWith('item:trait:');

/**
 * `item:deity-favored`: l'arma prediletta della divinità del PG (Deadly Simplicity). Con la divinità nelle scelte si risolve
 * sul tipo base; senza, non è nota e conta come vera (correttivo 3 della #823, R15: il pugno di Irori).
 */
const PREDILETTA = 'item:deity-favored';

const PUGNO_COLPO: OpzioniColpo = { vere: new Set([...PUGNO_OPZIONI, ...TRATTI_PUGNO]), note: x => !dannoNonRisolto(x) && x !== PREDILETTA };

/** Il pugno del PG: con le fasce incise i tratti non sono noti; la predilezione si risolve con la divinità */
export function opzioniPugno(o?: OggettiPG): OpzioniColpo {
    const fasce = Object.values(o?.colpi ?? {}).find(a => a.nome === 'fist');
    const pred = o?.predilette;
    const vere = pred?.includes('fist') ? new Set([...PUGNO_COLPO.vere, PREDILETTA]) : PUGNO_COLPO.vere;
    return { vere, note: x => x === PREDILETTA ? !!pred : PUGNO_COLPO.note(x) && !(conRune(fasce) && diTratto(x)) };
}

/**
 * Opzioni del tiro di un'arma impugnata (correttivo 1 della #823, R7): slug, tipo base, categoria, gruppo, tratti, mischia
 * o distanza, tipo del danno. Le altre opzioni `item:` (rune, mani, materiale, dadi) non si sanno: contano come vere.
 * - `item:base:` è il tipo base del JSON (`sling` per la Whip-Tongue Sling), `item:slug:` l'oggetto (correttivo 2, R7).
 * - Mischia o distanza è il Colpo, non l'arma: il pugnale lanciato è un Colpo a distanza (PC p. 283, righe 21738-21740;
 *   correttivo 2, R16). Gli usi delle rune guardano invece la natura dell'arma (`oggetti.ts`).
 */
export function opzioniArma(a: Arma, predilette?: string[]): OpzioniColpo {
    const tratti = a.tratti.flatMap(t => [t, t.replace(/-(d?\d+|[bps])$/, '')]);
    const vere = new Set([`item:slug:${a.nome}`, `item:base:${a.base ?? a.nome}`, `item:category:${a.categoria}`,
        ...(predilette?.includes(a.base ?? a.nome) ? [PREDILETTA] : []),
        a.distanza ? 'item:ranged' : 'item:melee', ...tratti.map(t => 'item:trait:' + t), ...tratti, a.distanza ? 'ranged' : 'melee',
        ...(a.gruppo ? [`item:group:${a.gruppo}`] : []), ...(a.tipoDanno ? [`item:damage:type:${a.tipoDanno}`] : []),
        ...(a.categoria === 'unarmed' ? ['item:unarmed'] : [])]);
    const famiglie = ['slug', 'base', 'category', 'melee', 'ranged', 'unarmed', 'damage', 'tag', 'granter',
        ...(conRune(a) ? [] : ['trait']), ...(a.gruppo ? ['group'] : []), ...(predilette ? ['deity-favored'] : [])];
    return { vere, note: x => !dannoNonRisolto(x) && famiglie.some(f => x === 'item:' + f || x.startsWith(`item:${f}:`)) };
}

/**
 * Il predicato di una regola può essere vero sul numero a riposo (scheda, nessuna situazione)?
 * - le opzioni con prefisso di situazione (azione, bersaglio, origine…) sono false;
 * - le opzioni senza prefisso vengono dal tiro (tratti dell'effetto: `curse`, `trap`) o da un `RollOption` del talento:
 *   un interruttore è spento, un'opzione fissa è accesa;
 * - `item:` è il Colpo (il pugno, o `colpo` per un'arma impugnata) solo se la regola tocca i Colpi; altrove è l'oggetto
 *   dell'effetto, quindi falso;
 * - un prefisso che non si conosce (`proficiency:`, `class:`, `feat:`, `skill:…:rank`, `self:level`, `armor:`) è stato del PG:
 *   vero, cioè la regola maschera. `not` è vero salvo che neghi un'opzione accesa.
 */
export function predicatoARiposo(predicato: unknown, regole: readonly Regola[], suColpi = false, classe?: string, colpo: OpzioniColpo = PUGNO_COLPO): boolean {
    const opzioni = regole.filter(r => r.key === 'RollOption');
    const interruttori = new Set(opzioni.filter(r => r.toggleable).map(r => String(r.option)));
    const accese = new Set(opzioni.filter(r => !r.toggleable && !r.predicate).map(r => String(r.option)));
    const atomo = (a: string): boolean => {
        if (accese.has(a)) return true;
        if (interruttori.has(a)) return false;
        if (a.startsWith('item:')) return suColpi && (colpo.vere.has(a) || !colpo.note(a));
        if (SITUAZIONALI_PREFISSI.some(p => a.startsWith(p))) return false;
        // La classe del PG, quando si sa (verifica 1, R22)
        if (classe && a.startsWith('class:')) return a === 'class:' + classe;
        // Foundry mette i tratti dell'arma e melee come opzioni nude del tiro: sul pugno sono vere (verifica 1, C1)
        if (suColpi && colpo.vere.has(a)) return true;
        if (!a.includes(':')) return false;
        return true;
    };
    const valuta = (p: unknown): boolean => {
        if (typeof p === 'string') return atomo(p);
        if (Array.isArray(p)) return p.every(valuta);
        if (p && typeof p === 'object') {
            const [op, arg] = Object.entries(p)[0] ?? [];
            if (op === 'not') return !(typeof arg === 'string' && accese.has(arg));
            if (op === 'or') return (arg as unknown[]).some(valuta);
            if (op === 'and') return (arg as unknown[]).every(valuta);
            if (op === 'nor' || op === 'nand') return true;
            if (['gte', 'gt', 'lte', 'lt', 'eq'].includes(op)) return atomo(String((arg as unknown[])[0]));
        }
        return true;
    };
    return valuta(predicato);
}

const vuoto = (p: unknown) => !p || (Array.isArray(p) && p.length === 0);

// ---------------------------------------------------------------------------------------------------------------------
// Testo

/** Proprietà di un `ItemAlteration` che non cambiano numeri */
const ALTERAZIONI_INNOCUE = new Set(['description', 'other-tags', 'frequency-max', 'pd-recovery-dc', 'range-increment', 'rarity',
    'focus-point-cost', 'area-size', 'duration', 'badge-label']);

const NOMI_ABILITA = Object.keys(ABILITA);
const GRADO = /\b(trained|expert|master|legendary|proficiency rank)\b/i;

/**
 * Effetti scritti solo nel testo: addestramenti, competenze, incantesimi, CD di classe.
 * - `abilitaSpiegate`: le regole del talento trattano già le abilità (ChoiceSet sulle abilità, percorsi `system.skills`,
 *   selettori di abilità). Allora i nomi di abilità vicini a una parola di grado non mascherano: sono prerequisiti o
 *   condizioni (Bardic Lore e Occultism).
 * - `sceltaNelleRegole`: il talento ha un ChoiceSet sulle abilità. Allora le frasi generiche («a skill», Assurance) sono la
 *   scelta che le regole consumano. Senza (Bard, Druid, Magus Dedication: «you instead become trained in a skill of your
 *   choice» per un'abilità già addestrata) l'abilità sostitutiva sta solo nel testo, e la frase maschera.
 */
/**
 * Soglie di grado scritte come condizione («If you're a master in Acrobatics», Nimble Crawl): nominano un'abilità senza
 * addestrarla, quindi non mascherano (verifica 1 della #819, R5). Nessun flag `i`: i nomi di abilità hanno la maiuscola.
 */
const SOGLIA = /\b[Ii]f you(?:'re|’re| are| were)(?: already)? (?:an? )?(?:trained|expert|master|legendary) (?:in|at) [A-Z][\w-]*(?: [A-Z][\w-]*)*/g;

function daTesto(testo: string, abilitaSpiegate: boolean, sceltaNelleRegole: boolean, loreNelleRegole: boolean, pg?: StatoPG, ogg?: OggettiPG): Schema[] {
    const intero = testo.replace(/<[^>]+>/g, ' ').replace(/@UUID\[[^\]]*\](\{([^}]*)\})?/g, ' $2 ').replace(/\s+/g, ' ');
    // I gradi si leggono nelle sole frasi sul PG; magia, CD di classe e PF (che l'eidolon condivide) nel testo intero.
    const frasi = intero.split(/(?<=[.!?])\s+/).flatMap(parteDelPG);
    const t = frasi.join(' ');
    const out: Schema[] = [];
    const senzaSoglie = t.replace(SOGLIA, ' ');
    if (GRADO.test(senzaSoglie) && !abilitaSpiegate) {
        for (const a of NOMI_ABILITA) if (new RegExp('\\b' + a + '\\b', 'i').test(senzaSoglie)) out.push('skill:' + a, 'training:' + a);
        for (const m of senzaSoglie.matchAll(/\b([A-Z][a-z]+(?: [A-Z][a-z]+)*) Lore\b/g)) out.push('skill:' + slug(m[1] + ' lore'), 'training:' + slug(m[1] + ' lore'));
    }
    if (GRADO.test(t) && !sceltaNelleRegole) {
        // Frasi generiche, una frase alla volta: se la frase parla di Sapienze (Additional Lore: «an additional skill
        // increase … only to the chosen Lore subcategory») mascherano le sole Sapienze, salvo che le regole nominino già
        // la Sapienza (Bardic Lore, C2). «apparition skills» (Animist Dedication, N2): le abilità dell'apparizione
        // sintonizzata ogni giorno, che la scheda non sceglie.
        for (const f of frasi) {
            const generica = /\b(skill|skills) of your choice|\b(an?|one|two|three|additional) (?:\w+ )?skills?\b|\bchosen skill\b|\bLore skill\b|\bLore subcategory\b|\bsubcategory of Lore\b|\bapparition skills?\b/i;
            if (!generica.test(f)) continue;
            if (!/\bLore\b/.test(f)) out.push(...TUTTE_ABILITA);
            else if (!loreNelleRegole) out.push(...SAPIENZE);
        }
    }
    for (const f of frasi) {
        if (!GRADO.test(f)) continue;
        if (/\bPerception\b/.test(f) && !/\bPerception DC\b/.test(f)) out.push('perception', 'initiative', 'proficiency:perception');
        // I TS del PG, non il «Will DC» del bersaglio né il verbo «will» (B1): nome con la maiuscola seguito da save.
        if (!/\bDCs?\b/.test(f)) {
            for (const m of f.matchAll(/\b(Fortitude|Reflex|Will) (saves?|saving throws?)\b/g)) out.push(m[1].toLowerCase(), 'proficiency:' + m[1].toLowerCase());
            if (/\b(all|your) saving throws\b/i.test(f)) out.push(...SALVEZZE, ...PROF_SALVEZZE);
        }
        // Una competenza in armature o armi nomina la categoria (PC p. 400): «metal armor» (Specialty Crafting) o una sola arma
        // a scelta (Viking Shieldbearer) non toccano CA né pugno.
        if (/\b(light|medium|heavy|all) armor\b|unarmored|armor proficiency/i.test(f)) out.push('ac', ...PROF_ARMATURE);
        out.push(...armiDaTesto(f, t, pg, ogg));
    }
    if (/class DC/i.test(intero)) out.push('classDC', 'proficiency:classDC');
    if (/\bspell(s|casting)?\b|cantrips?/i.test(intero)) out.push(...MAGIA);
    if (/maximum Hit Points|Hit Points increase/i.test(intero)) out.push('maxHP');
    // La Velocità del PG, frase per frase: quella dell'animale (Pet: «Increase one of the pet's Speeds») non è sua (Codex R10), né
    // quella di altri («increase their land Speed», Elemental Eidolon).
    if (frasi.some(f => /\bSpeed\b/.test(f) && /increase|bonus/i.test(f) && !/\b(pet|familiar|companion|eidolon|minion|its)\b|\btheir (?:\w+ )?Speeds?\b/i.test(f))) out.push('speed');
    if (/sneak attack/i.test(intero)) out.push('sneakAttack');
    return out;
}

/**
 * Frase che parla di una creatura del PG e non del PG: il soggetto è l'eidolon, il famiglio o il compagno («Your eidolon is trained in
 * unarmed attacks…»). Se nella frase c'è «you», o la creatura dà qualcosa, la frase conta come del PG.
 */
const diUnaCreatura = (f: string) => /^(?:At \w+ level, )?(?:your|the) (?:eidolon|familiar|animal companion|companion|pet|mount)\b/i.test(f)
    && !/\byou\b/i.test(f) && !/\b(?:grants?|gives?|provides?)\b/i.test(f);

/** Dove una frase cambia soggetto e passa a una cosa del PG: «…, and your Speed increases», «…; your proficiency rank…» */
const NUOVO_SOGGETTO = /(?:[;:,]|\b(?:and|but|while)\b)\s+(?=(?:(?:and|but|while) )?(?:(?:all|both|each)(?: of)? )?your (?!(?:eidolon|familiar|animal companion|companion|pet|mount)\b))/i;

/**
 * La parte di una frase che parla del PG: tutta, o quello che segue la creatura quando il soggetto cambia. Un elenco di cose del PG
 * («shares your level, your saving throws») si legge come un soggetto nuovo: nel dubbio si copre.
 */
function parteDelPG(f: string): string[] {
    if (!diUnaCreatura(f)) return [f];
    const taglio = NUOVO_SOGGETTO.exec(f);
    return taglio ? [f.slice(taglio.index + taglio[0].length)] : [];
}

const CATEGORIE_ARMI = ['unarmed', 'simple', 'martial', 'advanced'] as const;
const VALORE_GRADO: Record<string, number> = { trained: 1, expert: 2, master: 3, legendary: 4 };

/**
 * Il grado più alto che il testo può dare al livello del PG. Una frase che vale da un livello più alto («If you are at least 11th level…»)
 * non conta ancora.
 */
function gradoMassimo(t: string, livello: number): number {
    const attive = t.split(/(?<=[.!?])\s+/).filter(f => {
        const da = /^(?:If you(?:'re|’re| are) at least|At) (\d+)(?:st|nd|rd|th) level/i.exec(f)?.[1];
        return !da || livello >= Number(da);
    });
    return Math.max(...[...attive.join(' ').matchAll(/\b(trained|expert|master|legendary)\b/gi)].map(m => VALORE_GRADO[m[1].toLowerCase()]), 0);
}

/**
 * Competenza nelle armi scritta in una frase. Con i gradi del PG si coprono solo le categorie nominate che possono salire, e i loro
 * Colpi (Weapon Proficiency per chi ha le armi da guerra: un'arma avanzata a scelta). Un testo che parla di competenza in generale
 * («your proficiency rank increases…») può arrivare a qualunque arma e grado: copre tutto.
 */
function armiDaTesto(f: string, t: string, pg?: StatoPG, ogg?: OggettiPG): Schema[] {
    if (!/\b(simple|martial|advanced|all) weapons?\b|unarmed|weapon proficiency|weapon specialization/i.test(f)) return [];
    const nominate = CATEGORIE_ARMI.filter(c => new RegExp('\\b' + c + '\\b', 'i').test(f));
    if (!pg || !nominate.length || /proficienc/i.test(t) || /\ball weapons?\b|weapon specialization/i.test(f)) return [...COLPI, ...PROF_ARMI];
    const restano: string[] = nominate.filter(c => (pg.gradi[c] ?? 0) < gradoMassimo(t, pg.livello));
    const colpi = ogg?.colpi ? Object.entries(ogg.colpi).flatMap(([id, a]) => restano.includes(a.categoria) ? schemiColpo(id) : []) : COLPI;
    return restano.length ? [...restano.map(c => 'proficiency:' + c), ...colpi] : [];
}

// ---------------------------------------------------------------------------------------------------------------------
// Regole grezze

const NESSUNO = new Set(['Note', 'RollOption', 'ChoiceSet', 'CriticalSpecialization', 'Sense', 'Weakness',
    'Immunity', 'EphemeralEffect', 'TokenEffectIcon', 'TokenLight', 'Aura', 'ActorTraits', 'CreatureSize', 'TempHP',
    'SubstituteRoll', 'RollTwice', 'AdjustDegreeOfSuccess', 'SpecialResource', 'TokenImage', 'LoseHitPoints', 'FastHealing',
    // la caratteristica e i preparativi di Artigianato (Alchemist Dedication): nessuna misura della scheda (Codex R7)
    'CraftingAbility', 'CraftingEntry']);

const SITUAZIONALI = new Set(['FlatModifier', 'AdjustModifier', 'DamageDice', 'DamageAlteration']);
const SU_COLPI = (selettori: string[], chiave: string) =>
    chiave === 'DamageDice' || chiave === 'DamageAlteration' || selettori.some(s => /attack|strike|damage|unarmed|melee|ranged|weapon/i.test(s));

/** Il talento risolto da un `GrantItem`: uuid di compendio, `_id` o nome */
function concesso(uuid: string): Grezzo | undefined {
    const nome = /Item\.(.+)$/.exec(uuid)?.[1] ?? uuid;
    // Anche le azioni per `_id`: le tattiche del Commander (verifica 1, R22)
    if (/^[A-Za-z0-9]{16}$/.test(nome)) return grezzoPerId('feats', nome) ?? grezzoPerId('class-features', nome) ?? grezzoPerId('actions', nome);
    return grezzo('feats', slug(nome)) ?? grezzo('class-features', slug(nome)) ?? grezzo('actions', slug(nome));
}

/** Una concessione che è tutta e solo la risposta a un ChoiceSet dello stesso oggetto */
const SOLO_SCELTA = /^\{item\|flags\.system\.rulesSelections\.([A-Za-z0-9_-]+)\}$/;

/**
 * Gli oggetti che una concessione a scelta può dare, letti dal filtro del ChoiceSet.
 * - `divinita`: il filtro offre divinità, che non hanno regole (vedi `maschera`).
 * - Con un'etichetta (`item:tag:sorcerer-bloodline`) l'elenco è chiuso: con la scelta salvata si cerca lì, per `_id`, per nome o per nome
 *   breve (`aberrant` per «Bloodline: Aberrant»); senza, può essere uno qualunque, e la maschera è la somma. Le condizioni del filtro
 *   che non sono etichette si ignorano, così l'elenco è semmai più largo.
 * - Nessun oggetto: la scelta salvata nell'elenco non c'è. Non si indovina cercandola altrove per nome, e la concessione resta non risolta.
 * - `undefined`: la concessione non è una scelta da un elenco chiuso.
 */
function daScelta(uuid: string, regole: readonly Regola[], scelte: SceltePerFlag): 'divinita' | readonly Grezzo[] | undefined {
    const flag = SOLO_SCELTA.exec(uuid)?.[1];
    if (!flag) return undefined;
    const offerte = regole.filter(r => r.key === 'ChoiceSet' && r.flag === flag).map(r => r.choices as { filter?: unknown[]; itemType?: string } | undefined);
    if (offerte.length && offerte.every(o => Array.isArray(o?.filter) && o.itemType === 'deity')) return 'divinita';
    // Più elenchi con lo stesso flag (alternativi, con predicati opposti) si sommano; se uno non è chiuso, non lo è la concessione
    const elenchi = offerte.map(o => Array.isArray(o?.filter) && o.itemType !== 'deity' ? elencoChiuso(o.filter) : undefined);
    if (!elenchi.length || !elenchi.every((e): e is Grezzo[] => !!e)) return undefined;
    const tutti = [...new Set(elenchi.flat())];
    const scelta = scelte[flag]?.replace(/^Compendium\..*\.Item\./, '');
    if (!scelta) return tutti;
    const trovati = tutti.filter(g => g._id === scelta || [g.name, g.name.replace(/^[^:]+: /, '')].some(n => slug(n) === slug(scelta)));
    return trovati.length === 1 ? trovati : [];
}

/** Gli oggetti che il filtro di un ChoiceSet offre, se è fatto di etichette; `undefined` se nessuna condizione lo chiude */
function elencoChiuso(filtro: readonly unknown[]): Grezzo[] | undefined {
    const etichetta = (x: unknown) => typeof x === 'string' && x.startsWith('item:tag:') ? x.slice(9) : undefined;
    // Ogni condizione è un'etichetta, un'alternativa fra etichette (`or`, le tattiche del Commander) o un'etichetta esclusa (`not`)
    const chieste: string[][] = [], escluse: string[] = [];
    for (const x of filtro) {
        const { or, not } = (x && typeof x === 'object' ? x : {}) as { or?: unknown; not?: unknown };
        const fra = (Array.isArray(or) ? or : [x]).map(etichetta);
        if (fra.length && fra.every((e): e is string => !!e)) chieste.push(fra);
        const no = etichetta(not);
        if (no) escluse.push(no);
    }
    if (!chieste.length) return undefined;
    const ha = (g: Grezzo, e: string) => !!g.system.traits?.otherTags?.includes(e);
    return chieste[0].flatMap(grezziConEtichetta).filter(g => chieste.every(fra => fra.some(e => ha(g, e))) && !escluse.some(e => ha(g, e)));
}

/** Il testo esclude quello che la divinità darebbe a un Chierico: resta l'abilità, non l'arma prediletta (PC p. 217, righe 16871-16880) */
const SOLO_ABILITA_DIVINA = /\bdon['’]t gain any other abilities from your choice of deity\b/i;

/** Il talento ha un ChoiceSet sulle abilità: la scelta di «a skill» è nelle regole (Assurance, Skill Training) */
const sceglieAbilita = (regole: readonly Regola[]) => regole.some(r => r.key === 'ChoiceSet' && /skill/i.test(JSON.stringify(r.choices ?? '')));

/**
 * Le regole del talento cambiano già i gradi delle abilità? (vedi daTesto) Solo una scelta di abilità o un percorso
 * `system.skills`: un modificatore su un'abilità (Kitharodian Actor, Blackjacket) non addestra, e non deve spegnere gli
 * addestramenti scritti nel testo (verifica 1 della #819, N1).
 */
function trattaAbilita(regole: readonly Regola[]): boolean {
    return sceglieAbilita(regole) || regole.some(r => r.key === 'ActiveEffectLike' && /system\.skills/.test(String(r.path ?? '')));
}

/** Le regole nominano una Sapienza precisa (Bardic Lore: `system.skills.bardic-lore`) */
const loreNelleRegole = (regole: readonly Regola[]) =>
    regole.some(r => r.key === 'ActiveEffectLike' && /system\.skills\.[a-z-]+-lore\b/.test(String(r.path ?? '')));

/** Oggetti del PG che i predicati `item:` dei talenti possono nominare */
export interface OggettiPG {
    colpi?: Record<string, Arma>;
    armatura?: boolean;
    /** armi predilette della divinità del PG (`system.weapons`), se la divinità è nelle scelte */
    predilette?: string[];
}

/**
 * Slug dei Colpi che il talento o i suoi prerequisiti creano (regola `Strike`: il lash di Thlipit Contestant Dedication,
 * prerequisito di Powerful Lash).
 */
function colpiDelTalento(g: Grezzo): Set<string> {
    const da = (x?: Grezzo) => (x?.system.rules ?? []).flatMap(r => r.key === 'Strike' && typeof r.slug === 'string' ? [r.slug] : []);
    const prerequisiti = (g.system.prerequisites as { value?: Array<{ value?: unknown }> } | undefined)?.value ?? [];
    return new Set([...da(g), ...prerequisiti.flatMap(p => da(grezzo('feats', slug(String(p.value ?? '')))))]);
}

/**
 * Una regola i cui selettori nominano tutti un Colpo del talento (`lash-damage`) tocca solo quel Colpo, anche se il predicato
 * non si sa leggere: maschera i Colpi del PG con quel nome, e nessun altro (correttivo 3 della #823, R17).
 * `undefined`: i selettori non sono di un Colpo preciso.
 */
function soloColpiPropri(selettori: string[], propri: Set<string>, o: OggettiPG | undefined): Schema[] | undefined {
    if (!selettori.length || !propri.size) return undefined;
    const nomi = selettori.map(s => /^([a-z0-9-]+)-(damage|attack)$/.exec(s.toLowerCase())?.[1]);
    if (!nomi.every((n): n is string => !!n && propri.has(n))) return undefined;
    return Object.entries(o?.colpi ?? {}).flatMap(([id, a]) => nomi.includes(a.nome) || nomi.includes(a.base ?? '') ? schemiColpo(id) : []);
}

/**
 * Colpi con un'arma impugnata su cui il predicato è vero (correttivo 1 della #823, R7: Guerrilla Weaponry su
 * `item:base:blowgun`). Il pugno ha già la sua valutazione: qui solo le armi, ognuna con le sue chiavi.
 */
function colpiArmati(predicato: unknown, regole: readonly Regola[], o: OggettiPG | undefined, classe?: string): Schema[] {
    return Object.entries(o?.colpi ?? {}).flatMap(([id, a]) =>
        a.nome !== 'fist' && predicatoARiposo(predicato, regole, true, classe, opzioniArma(a, o?.predilette)) ? schemiColpo(id) : []);
}

/**
 * Resistenza di un talento (R5: Hellbound Aspirant, fuoco pari a metà livello): l'oracolo non la calcola, ma una runa
 * della stessa resistenza non deve restare giudicata da sola. Il tipo è la scelta salvata; senza, tutte le resistenze.
 */
function daResistenza(r: Regola, scelte: SceltePerFlag): Schema[] {
    const tipi = ([] as unknown[]).concat(r.type ?? []).map(t => risolvi(String(t), scelte));
    return tipi.length && tipi.every(t => /^[a-z-]+$/.test(t)) ? tipi.map(t => 'resistance:' + t) : ['resistance:*'];
}

/** Quello che resta uguale scendendo nelle concessioni */
interface Lettura {
    visti: Set<string>;
    ignote: string[];
    /** gli schemi che vengono dalle concessioni, qui o più sotto */
    concesse: Schema[];
    classe?: string;
    ogg?: OggettiPG;
    pg?: StatoPG;
    soloAbilitaDivina?: boolean;
}

/**
 * La copia concessa può valere qualcosa in più di quella che il PG ha già? Sì se il talento si prende più volte (Skill Training), e se è
 * modellato con una scelta: il modello applica solo la scelta della copia del PG e non lascia una maschera (Canny Acumen da Shiny Button
 * Eyes, sulla Percezione). Quante copie il PG abbia non basta a escluderlo: non si sa da dove arrivi ognuna.
 */
function altraCopia(x: Grezzo, pg: StatoPG): boolean {
    const volte = x.system.maxTakable;
    if (volte !== undefined && volte !== 1) return true;
    // Dove il campo manca lo dice il testo: «You can select this feat more than once»
    if (/\bfeat (?:more than once|multiple times|a second time|twice|again)\b/i.test(x.system.description?.value ?? '')) return true;
    return !!pg.modellati?.includes(slug(x.name)) && !!x.system.rules?.some(r => r.key === 'ChoiceSet');
}

/** Misure che una regola `GrantItem` può toccare: quelle dell'oggetto concesso, o di tutti quelli possibili se la scelta non è salvata */
function daConcessione(g: Grezzo, r: Regola, scelte: SceltePerFlag, lettura: Lettura): Schema[] {
    const { ignote, classe, pg } = lettura;
    const regole = g.system.rules ?? [];
    // Una concessione con predicato falso a riposo non arriva (le tattiche dalla terza in poi solo per il Commander,
    // `class:commander` in tactics.json: verifica 1, R22).
    if (!vuoto(r.predicate) && !predicatoARiposo(r.predicate, regole, false, classe)) return [];
    const uuid = risolvi(String(r.uuid ?? ''), scelte, false);
    const compendio = /Compendium\.pf2e\.([a-z-]+)\./.exec(uuid)?.[1];
    // Una condizione concessa (Eternal Composition: Quickened) vale nella situazione dell'effetto, non a riposo.
    if (compendio === 'conditionitems') return [];
    if (compendio === 'spells-srd') return MAGIA;
    const possibili = daScelta(String(r.uuid ?? ''), regole, scelte);
    // Una divinità non ha regole: dà l'abilità (`system.skill`), incantesimi e l'arma prediletta, che può essere anche il pugno.
    if (possibili === 'divinita') return [...TUTTE_ABILITA, ...MAGIA, ...(lettura.soloAbilitaDivina ? [] : [...PROF_ARMI, ...COLPI])];
    const uno = possibili || /\{item\|/.test(uuid) ? undefined : concesso(uuid);
    const figli = possibili ?? (uno ? [uno] : []);
    // Concessione non risolta (scelta non salvata, oggetto fuori dai dati): non si sa cosa tocca.
    if (!figli.length) {
        ignote.push(`GrantItem non risolto: ${uuid}`);
        return ['*'];
    }
    // Un talento che il PG ha già come voce propria (Multitalented → la Dedizione) ha la sua maschera, con le sue scelte: qui le scelte
    // non si vedono, e la concessione sembrerebbe non risolta.
    const proprio = (x: Grezzo) => x.type === 'feat' && slug(x.name) !== slug(g.name) && !!pg?.talenti.includes(slug(x.name)) && !!grezzo('feats', slug(x.name))
        && !altraCopia(x, pg);
    return figli.flatMap(x => proprio(x) ? [] : maschera(x, scelte, lettura));
}

function maschera(g: Grezzo, scelte: SceltePerFlag, lettura: Lettura): Schema[] {
    const { visti, ignote, classe, ogg, pg } = lettura;
    // Lo stesso oggetto concesso due volte si legge una volta sola
    if (visti.has(g._id)) return [];
    visti.add(g._id);
    const testo = g.system.description?.value ?? '';
    const sotto: Lettura = { ...lettura, soloAbilitaDivina: lettura.soloAbilitaDivina || SOLO_ABILITA_DIVINA.test(testo) };
    const regole = g.system.rules ?? [];
    const out: Schema[] = [];
    const propri = colpiDelTalento(g);
    for (const r of regole) {
        const chiave = String(r.key);
        if (nonAncora(r.predicate, pg)) continue;
        const selettori = ([] as unknown[]).concat(r.selector ?? r.selectors ?? []).map(s => risolvi(String(s), scelte));
        const soloPropri = soloColpiPropri(selettori, propri, ogg);
        if (soloPropri) { out.push(...soloPropri); continue; }
        if (SITUAZIONALI.has(chiave) && !vuoto(r.predicate)) {
            const suColpi = SU_COLPI(selettori, chiave);
            if (!predicatoARiposo(r.predicate, regole, suColpi, classe, opzioniPugno(ogg))) {
                // Falso sul pugno: può essere vero sull'arma impugnata, e maschera solo quel Colpo.
                if (suColpi) out.push(...colpiArmati(r.predicate, regole, ogg, classe));
                continue;
            }
        }
        if (chiave === 'Resistance') { out.push(...daResistenza(r, scelte)); continue; }
        if (chiave === 'GrantItem') {
            const concesse = daConcessione(g, r, scelte, sotto);
            out.push(...concesse);
            lettura.concesse.push(...concesse);
        } else if (chiave === 'ActiveEffectLike') {
            const path = risolvi(String(r.path ?? ''), scelte);
            if (!nonAlza(r, path, pg)) out.push(...daPercorso(path));
        }
        else if (chiave === 'BaseSpeed') out.push('speed');
        else if (chiave === 'MartialProficiency') out.push(...PROF_ARMI, ...COLPI);
        else if (chiave === 'DamageDice' || chiave === 'DamageAlteration') out.push(...COLPI);
        else if (chiave === 'ItemAlteration') {
            const tipo = String(r.itemType ?? '');
            if (ALTERAZIONI_INNOCUE.has(String(r.property))) continue;
            // `{item|id}` è l'oggetto stesso che porta la regola: un talento, un privilegio o un'azione (Manifest Eidolon aggiunge a sé
            // il tratto della tradizione), mai un'arma o un'armatura del PG. Fa eccezione chi crea un Colpo: il Colpo ha lo stesso id
            // (Bestial Manifestation dà Letale all'artiglio).
            if (r.itemId === '{item|id}' && !regole.some(x => x.key === 'Strike')) continue;
            const suArmi = tipo === 'weapon' || !tipo;
            if (!vuoto(r.predicate) && !predicatoARiposo(r.predicate, regole, suArmi, classe, opzioniPugno(ogg))) {
                // Il predicato può nominare l'arma impugnata o l'armatura indossata, che a riposo ci sono (R7).
                if (suArmi) out.push(...colpiArmati(r.predicate, regole, ogg, classe));
                else if (tipo === 'armor' && ogg?.armatura && /\bitem:/.test(JSON.stringify(r.predicate))) out.push(...ARMATURA);
                continue;
            }
            if (['feat', 'action', 'spell', 'effect'].includes(tipo)) continue;
            out.push(...(suArmi ? COLPI : tipo === 'armor' ? ARMATURA : ['*']));
        } else if (chiave === 'AdjustStrike') {
            if (String(r.property) !== 'range-increment') out.push(...COLPI);
        } else if (chiave === 'Striking' || chiave === 'WeaponPotency' || chiave === 'MultipleAttackPenalty') out.push(...COLPI);
        else if (chiave === 'Strike') {
            // Un Colpo nuovo non cambia il pugno, salvo che lo sostituisca.
            if (r.slug === 'fist' || r.replaceAll || r.replaceBasicUnarmed) out.push(...COLPI);
        } else if (NESSUNO.has(chiave)) continue;
        else if (selettori.length) out.push(...selettori.flatMap(daSelettore));
        else { out.push('*'); ignote.push(`regola sconosciuta: ${chiave}`); }
    }
    out.push(...daTesto(testo, trattaAbilita(regole), sceglieAbilita(regole), loreNelleRegole(regole), pg, ogg));
    return out;
}

/**
 * Misure che un talento grezzo può toccare; `scelte` per flag (`skill` → `arcana`), dalle scelte salvate del talento.
 * `trovato` falso: il JSON del talento non c'è; `ignote`: le regole che la maschera non sa leggere e che quindi mascherano
 * tutto (Codex R7: «tutto mascherato» per file assente e per regola sconosciuta si leggono separati).
 * `classe`: la classe del PG, per i predicati `class:` (senza, un predicato di classe conta come vero, cioè maschera).
 * `oggetti`: armi impugnate e armatura indossata, per i predicati `item:` che non sono del pugno.
 * `pg`: gradi e talenti che il PG ha già a quel livello (senza, ogni addestramento e ogni concessione contano come nuovi).
 * `concesse`: la parte di `schemi` che viene dagli oggetti concessi.
 */
export function mascheraTalento(slugTalento: string, scelte: SceltePerFlag = {}, classe?: string, oggetti?: OggettiPG, pg?: StatoPG): Maschera {
    const g = grezzo('feats', slugTalento);
    return g ? mascheraGrezzo(g, scelte, classe, oggetti, pg) : { schemi: ['*'], trovato: false, ignote: [], concesse: ['*'] };
}

export interface Maschera { schemi: Schema[]; trovato: boolean; ignote: string[]; concesse: Schema[] }

/** Come `mascheraTalento`, da un oggetto già letto (le prove con talenti sintetici) */
export function mascheraGrezzo(g: Grezzo, scelte: SceltePerFlag = {}, classe?: string, oggetti?: OggettiPG, pg?: StatoPG): Maschera {
    const ignote: string[] = [], concesse: Schema[] = [];
    const schemi = maschera(g, scelte, { visti: new Set(), ignote, concesse, classe, ogg: oggetti, pg });
    const tratti = g.system.traits?.value ?? [];
    if (tratti.includes('dedication')) schemi.push('classDC', 'proficiency:classDC', ...MAGIA);
    return { schemi: [...new Set(schemi)], trovato: true, ignote: [...new Set(ignote)], concesse: [...new Set(concesse)] };
}

const schemaRegex = new Map<string, RegExp>();
export function copre(schemi: readonly Schema[], chiave: string): boolean {
    return schemi.some(s => {
        if (s === '*' || s === chiave) return true;
        if (!s.includes('*')) return false;
        let re = schemaRegex.get(s);
        if (!re) schemaRegex.set(s, re = new RegExp('^' + s.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$'));
        return re.test(chiave);
    });
}
