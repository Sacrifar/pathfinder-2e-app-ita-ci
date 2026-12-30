/**
 * Etichette d'interfaccia: tutte le coppie inglese/italiano scritte nei sorgenti (dizionari `en.ts`/`it.ts`, campi `x`/`xIt`, `{ en, it }`,
 * `language === 'it' ? … : …`, tabelle `…_IT`), lette dall'albero TypeScript e non dall'app, e i termini di regola che ogni coppia nomina.
 * Punto 2 dei controlli su tutti i dati: se l'inglese nomina un tratto, un'abilità, un grado, un tipo di danno, una condizione o una velocità,
 * l'italiano usa la parola del glossario. Le parole vietate le controlla già `glossarioVietati.test.ts` (solo dizionari e `*.it.json`).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

export interface Coppia {
    /** Chiave del dizionario, oppure file e inizio del testo inglese: resta la stessa se le righe si spostano */
    dove: string;
    en: string;
    it: string;
}

const SRC = join(process.cwd(), 'src');
/** Dati di Foundry, prove e strumenti: non sono testi dell'interfaccia */
const SALTA = /^(?:data\/(?:pf2e|generated|module|scripts|util)|audit|certificazione|utils\/__fixtures__|utils\/__reference__)$/;
/** Testi scritti nel sorgente che il giocatore non legge: `getAllStances` li sostituisce con la descrizione del talento */
const NON_MOSTRATI = /^utils\/monkStances\.ts$/;

function sorgenti(cartella: string): string[] {
    return readdirSync(join(SRC, cartella), { withFileTypes: true }).flatMap(e => {
        const relativo = cartella ? `${cartella}/${e.name}` : e.name;
        if (e.isDirectory()) return SALTA.test(relativo) ? [] : sorgenti(relativo);
        return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$|\.d\.ts$/.test(e.name) ? [relativo] : [];
    });
}

/** Il testo di una stringa; le parti calcolate di un modello diventano «{}» */
function testo(n: ts.Expression): string | undefined {
    if (ts.isAsExpression(n) || ts.isParenthesizedExpression(n)) return testo(n.expression);
    if (ts.isStringLiteralLike(n)) return n.text;
    return ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map(s => `{}${s.literal.text}`).join('') : undefined;
}

function testiDi(n: ts.ObjectLiteralExpression): Map<string, string> {
    const m = new Map<string, string>();
    for (const p of n.properties) {
        if (!ts.isPropertyAssignment(p) || !(ts.isIdentifier(p.name) || ts.isStringLiteralLike(p.name))) continue;
        const v = testo(p.initializer);
        if (v !== undefined) m.set(p.name.text, v);
    }
    return m;
}

/** Le chiavi inglesi che possono accompagnare una chiave italiana: `it` → `en`, `nameIt` → `name`/`nameEn`, `name_it` → `name`/`name_en` */
function chiaviInglesi(k: string): string[] {
    if (k === 'it') return ['en'];
    if (/It$/.test(k)) return [k.slice(0, -2), `${k.slice(0, -2)}En`];
    return /_it$/.test(k) ? [k.slice(0, -3), `${k.slice(0, -3)}_en`] : [];
}

/** Le coppie di un sorgente (non del dizionario) */
export function coppieDi(file: string, sorgente: string): Coppia[] {
    const albero = ts.createSourceFile(file, sorgente, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const coppie: Coppia[] = [];
    const metti = (en: string | undefined, it: string | undefined): void => {
        if (en !== undefined && it !== undefined && en !== it) coppie.push({ dove: `${file} | ${en.slice(0, 70)}`, en, it });
    };
    const visita = (n: ts.Node): void => {
        if (ts.isObjectLiteralExpression(n)) {
            const m = testiDi(n);
            for (const [k, v] of m) metti(chiaviInglesi(k).map(b => m.get(b)).find(x => x !== undefined), v);
            let q: ts.Node = n.parent;
            while (ts.isAsExpression(q) || ts.isSatisfiesExpression(q)) q = q.parent;
            if (ts.isVariableDeclaration(q) && /(?:It|IT)$/.test(q.name.getText(albero))) for (const [k, v] of m) metti(k, v);
        } else if (ts.isConditionalExpression(n)) {
            const c = n.condition.getText(albero);
            const [si, no] = [testo(n.whenTrue), testo(n.whenFalse)];
            if (/={2,3}\s*['"]it['"]\s*\)?$|\bisIt(?:alian)?$|^it$/.test(c)) metti(no, si);
            else if (/={2,3}\s*['"]en['"]\s*\)?$|!={1,2}\s*['"]it['"]\s*\)?$/.test(c)) metti(si, no);
        }
        ts.forEachChild(n, visita);
    };
    visita(albero);
    return coppie;
}

/** Il dizionario di una lingua: l'oggetto più grande del file */
function dizionario(file: string): Map<string, string> {
    const albero = ts.createSourceFile(file, readFileSync(join(SRC, file), 'utf8'), ts.ScriptTarget.Latest, true);
    let grande = new Map<string, string>();
    const visita = (n: ts.Node): void => {
        if (ts.isObjectLiteralExpression(n)) { const m = testiDi(n); if (m.size > grande.size) grande = m; }
        ts.forEachChild(n, visita);
    };
    visita(albero);
    return grande;
}

/** Tutte le coppie dell'app, ognuna una volta */
export function tutteLeCoppie(): Coppia[] {
    const it = dizionario('i18n/it.ts');
    const dalDizionario = [...dizionario('i18n/en.ts')].flatMap(([k, en]) => { const v = it.get(k); return v !== undefined && v !== en ? [{ dove: k, en, it: v }] : []; });
    const daiSorgenti = sorgenti('').filter(f => f !== 'i18n/en.ts' && f !== 'i18n/it.ts' && !NON_MOSTRATI.test(f)).flatMap(f => coppieDi(f, readFileSync(join(SRC, f), 'utf8')));
    const viste = new Set<string>();
    return [...dalDizionario, ...daiSorgenti].filter(c => { const chi = `${c.en}\0${c.it}`; return !viste.has(chi) && !!viste.add(chi); });
}

export interface Termine { nome: string; en: RegExp; it: RegExp }

const termine = (nome: string, en: string, it: string): Termine =>
    ({ nome, en: new RegExp(`(?<![\\w-])(?:${en})(?![\\w-])`, 'i'), it: new RegExp(`(?<!\\p{L})(?:${it})`, 'iu') });
/** Le abilità col nome di una parola comune contano solo dove sono abilità («Nature check», l'etichetta «Nature») */
const abilita = (en: string): string => `${en}(?= (?:check|skill|DC|modifier)s?)|^${en}$`;
/** Un tipo di danno conta davanti a «damage» o quando è tutta l'etichetta */
const danno = (en: string, it: string): Termine => termine(`danno ${en}`, `${en}(?: splash| persistent)? damage|^${en}$`, it);

/** Termine inglese e radice della parola italiana; la prova controlla che stiano insieme nel glossario */
export const TERMINI: Termine[] = [
    // Abilità, tiri salvezza, attributi
    termine('Acrobatics', 'Acrobatics', 'Acrobazia'), termine('Arcana', abilita('Arcana'), 'Arcano'), termine('Athletics', 'Athletics', 'Atletica'), termine('Crafting', abilita('Crafting'), 'Artigianato'),
    termine('Deception', 'Deception', 'Inganno'), termine('Diplomacy', 'Diplomacy', 'Diplomazia'), termine('Intimidation', 'Intimidation', 'Intimidazione'), termine('Lore', '(?<!Gathered )Lore', 'Sapienz'),
    termine('Medicine', 'Medicine', 'Medicina'), termine('Nature', abilita('Nature'), 'Natura'), termine('Occultism', 'Occultism', 'Occultismo'), termine('Performance', '(?<!Versatile )Performance', 'Esibizion'),
    termine('Religion', 'Religion', 'Religione'), termine('Society', abilita('Society'), 'Società'), termine('Stealth', 'Stealth', 'Furtività'), termine('Survival', 'Survival', 'Sopravvivenza'), termine('Thievery', 'Thievery', 'Furto'),
    termine('Perception', 'Perception', 'Percezione'), termine('Fortitude', 'Fortitude', 'Tempra'), termine('Reflex', 'Reflex', 'Riflessi'), termine('Will', 'Will(?= (?:save|DC|saving))|^Will$', 'Volontà|VOL$'),
    termine('Strength', 'Strength', 'Forza'), termine('Dexterity', 'Dexterity', 'Destrezza'), termine('Constitution', 'Constitution', 'Costituzione'), termine('Intelligence', 'Intelligence', 'Intelligenza'),
    termine('Wisdom', 'Wisdom', 'Saggezza'), termine('Charisma', 'Charisma', 'Carisma'),
    // Gradi, bonus, velocità, magia, tiri
    termine('untrained', 'untrained', 'senza addestramento'), termine('trained', 'trained', 'addestra'), termine('expert', 'expert(?=(?: in| proficiency| rank|$|[,/)]))', 'espert'),
    termine('master', 'master(?! of)(?=(?: in| proficiency| rank|$|[,/)]))', 'maestr'), termine('legendary', 'legendary', 'leggendari'),
    termine('status', 'status (?:bonus|penalty)', 'di status'), termine('circumstance', 'circumstance (?:bonus|penalty|penalties)', 'di circostanza'), termine('item bonus', 'item bonus', 'di oggetto|dell.oggetto'),
    termine('Speed', 'Speeds?', 'Velocità'), termine('spell slot', 'spell slots?', 'slot'), termine('Focus Point', 'Focus Points?', 'Punt[oi] Focalizzazione'), termine('Refocus', 'Refocus', 'Rifocalizz'),
    termine('focus spell', 'focus spells?', 'incantesim[oi] di focalizzazione'), termine('cantrip', 'cantrips?', 'trucchett'), termine('ritual', 'rituals?', 'ritual|rit[oi](?!\\p{L})'), termine('counteract', 'counteract', 'contrast'),
    termine('Flat check', 'flat checks?', 'prov[ae] semplic'), termine('saving throw', 'saving throws?', 'tir[oi] salvezza|TS'), termine('attack roll', 'attack rolls?', 'tir[oi] per colpire|per colpire'),
    termine('Hit Point', 'Hit Points?', 'Punt(?:[oi]|o/i) Ferita|PF'), termine('resistance', 'resistances?', 'resistenz'), termine('weakness', 'weakness(?:es)?', 'debolezz'), termine('immunity', 'immunit(?:y|ies)|immune', 'immun'),
    termine('Bulk', 'Bulk', 'Volume'), termine('hardness', 'Hardness', 'Durezza'), termine('emanation', 'emanation', 'emanazion'), termine('reaction', 'reactions?', 'reazion'), termine('free action', 'free actions?', 'azion[ei] gratuit'),
    // Capacità e tratti
    termine('Rage', 'Rage', 'Furia'), termine('Sneak Attack', 'Sneak Attacks?', 'Attacc(?:o|hi) Furtiv'), termine('Reactive Strike', 'Reactive Strikes?', 'Colp[oi] Reattiv'), termine('Strike', '(?<!Reactive )Strikes?(?! (?:like|damage))', 'Colp'),
    termine('Stride', 'Stride', 'Avanz'), termine('familiar', '(?<!how )familiars?', 'famigli'), termine('animal companion', 'animal companions?', 'compagn[oi] animal'), termine('eidolon', 'eidolons?', 'eidolon'),
    termine('Ancestry', 'ancestry', 'stirp'), termine('Heritage', 'heritages?', 'lignagg'), termine('Bloodline', 'bloodlines?', 'line[ae] di sangue'), termine('Dedication', 'dedications?', 'dedizion'), termine('Archetype', 'archetypes?', 'archetip'),
    termine('uncommon', 'uncommon', 'non comun'), termine('rare', 'rare', 'rar[oaie]'), termine('unique', 'unique', 'unic'),
    // Tipi di danno
    danno('acid', 'acid'), danno('cold', 'freddo'), danno('electricity', 'elettric'), danno('fire', 'fuoco'), danno('sonic', 'sonor'), danno('force', 'forza'), danno('vitality', 'vitalità'), danno('void', 'vuoto'), danno('mental', 'mental'),
    danno('poison', 'velen'), danno('spirit', 'spirit'), danno('bludgeoning', 'contundent'), danno('piercing', 'perforant'), danno('slashing', 'taglient'), danno('bleed', 'sanguinament'), danno('precision', 'precisione'),
    termine('danno splash', 'splash damage', 'spargimento'), termine('persistent', 'persistent', 'persistent'),
    // Condizioni
    ...Object.entries({
        Blinded: 'Accecat', Broken: 'Rott', Clumsy: 'Maldestr', Concealed: 'Occulta(?:t|ment)', Confused: 'Confus', Controlled: 'Controllat', Dazzled: 'Abbagliat', Deafened: 'Assordat', Doomed: 'Condannat',
        Drained: 'Risucchiat', Dying: 'Morent', Encumbered: 'Ingombrat', Enfeebled: 'Indebolit', Fascinated: 'Affascinat', Fatigued: 'Affatica(?:t|ment)', Fleeing: 'In Fuga', Frightened: 'Spaventat', Grabbed: 'Afferrat',
        Hidden: 'Nascost', Immobilized: 'Immobilizza', Invisible: 'Invisibil', 'Off-Guard': 'Impreparat', Paralyzed: 'Paralizzat', Petrified: 'Pietrificat', Prone: 'Pron|a terra', Quickened: 'Accelerat',
        Restrained: 'Trattenut', Sickened: 'Nauseat', Slowed: 'Rallentat', Stunned: 'Stordit', Stupefied: 'Sbigottit', Unconscious: 'Priv[oiae] di sensi|perd\\p{L}+ i sensi', Undetected: 'Non Individuat', Wounded: 'Ferit',
    }).map(([en, it]) => termine(en, en, it)),
];

/** I segnaposti («{archetype}») e le annotazioni non sono parole della frase; delle annotazioni si legge solo l'etichetta */
const frase = (t: string): string => t.replace(/@\w+\[[^\]]*\]/g, ' ').replace(/\[\[[^\]]*\]\]/g, ' ').replace(/\{[a-z]\w*\}/g, ' ');

/**
 * Termini che nelle descrizioni del catalogo sono anche parole comuni («the strength of leather», «a rare flower», «hidden secret»): lì non si
 * cercano, perché darebbero soprattutto falsi allarmi. Nelle etichette sì. Le condizioni vere nelle descrizioni sono collegamenti.
 */
const PAROLE_COMUNI = /^(?:Acrobatics|Strength|Intelligence|Lore|Performance|untrained|trained|uncommon|rare|unique|Rage|familiar|Heritage|Ancestry|Bloodline|Archetype|weakness|hardness|Bulk|Speed|Strike|Stride|reaction|emanation|persistent|Broken|Concealed|Confused|Controlled|Doomed|Drained|Dying|Fascinated|Fleeing|Frightened|Hidden|Invisible|Petrified|Prone|Unconscious|Undetected|Wounded|Blinded|Deafened|Grabbed|Stunned)$/;
export const TERMINI_NEI_TESTI: Termine[] = TERMINI.filter(t => !PAROLE_COMUNI.test(t.nome));

/**
 * Coppie che non sono la traduzione una dell'altra: chiave tecnica o nome con sotto la descrizione intera (`«Rage»: '<p>…</p>'`), e testi
 * italiani scritti come riassunto di una descrizione lunga (le rune).
 */
export function confrontabile({ en, it }: Pick<Coppia, 'en' | 'it'>): boolean {
    if (it.startsWith('<p>') && !en.startsWith('<')) return false;
    if (/^[\w.-]*[:.][\w:.-]*$/.test(en)) return false;
    return en.length < 120 || it.length >= en.length * 0.65;
}

const domande = (t: string): number => t.split('?').length;

/** Una lettera accentata rovinata da una conversione («la velocit? normale», «Ã¨», «�»): il pezzo di testo, o `undefined` */
export function accentoRovinato({ en, it }: Pick<Coppia, 'en' | 'it'>): string | undefined {
    const m = /.{0,15}(?:\uFFFD|Ã.|â€).{0,10}/u.exec(it) ?? (domande(it) > domande(en) ? /\p{L}+\?(?:\p{L}| \p{Ll}).{0,10}/u.exec(it) : null);
    return m?.[0];
}

/** I termini nominati in inglese, e quelli che in italiano non hanno la parola del glossario */
export function terminiDi({ en, it }: Pick<Coppia, 'en' | 'it'>, termini: readonly Termine[] = TERMINI): { nominati: string[]; mancanti: string[] } {
    const [a, b] = [frase(en), frase(it)];
    const nominati = termini.filter(t => t.en.test(a));
    return { nominati: nominati.map(t => t.nome), mancanti: nominati.filter(t => !t.it.test(b)).map(t => t.nome) };
}
