/**
 * Guardia a cricchetto (QA n241, KO #9; lotto «condizioni-accordate»): un link a una condizione senza etichetta,
 * `@UUID[Compendium.pf2e.conditionitems.Item.Hidden]`, l'app lo mostra col nome base maschile singolare («Nascosto»).
 * Dopo un soggetto femminile o plurale serve l'etichetta accordata: «le creature @UUID[…Hidden]{Nascoste}». Lo stesso vale per
 * un'etichetta già scritta al maschile singolare («La creatura è …{Spaventato 2}» → «{Spaventata 2}»).
 *
 * Il rilevatore è euristico: un indizio di plurale o di femminile (le creature, gli alleati, sono, diventano, gettate,
 * la creatura, la rende…) nella stessa frase, poco prima del link. I casi che restano veri falsi positivi
 * (soggetto «tu» o «il bersaglio», condizione usata come nome di regola, aggettivo invariabile) sono dichiarati uno per uno
 * in `condizioni-accordate-baseline.json`. Un caso nuovo fa fallire il test; un caso della baseline che sparisce va tolto
 * (la baseline può solo scendere). I testi delle creature (`creatures-*`) non hanno link a condizioni e sono fuori dalla scansione.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import baselineFile from './condizioni-accordate-baseline.json';

const I18N = resolve(__dirname, '../data/i18n');
const FILES = ['actions', 'backgrounds', 'conditions', 'equipment-combat', 'equipment', 'feats', 'spells'].map(f => `${f}.it.json`);

/** Nomi base al maschile singolare (conditionNameTranslations) che cambiano al femminile o al plurale. */
const MASCULINE = 'Accecato|Rotto|Maldestro|Occultato|Confuso|Controllato|Abbagliato|Assordato|Condannato|Prosciugato|Sovraccarico|Infiacchito|Affascinato|Affaticato|Spaventato|Afferrato|Nascosto|Immobilizzato|Osservato|Impreparato|Paralizzato|Pietrificato|Prono|Velocizzato|Trattenuto|Nauseato|Rallentato|Stordito|Stupefatto|Privo di Sensi|Non Individuato|Inosservato|Ferito';
/** Un link senza etichetta, o con un'etichetta al maschile singolare («{Spaventato 2}»): `m[2]` è l'etichetta, se c'è. */
const LINK = new RegExp(String.raw`@UUID\[Compendium\.pf2e\.conditionitems\.Item\.([A-Za-z-]+)\](?:(?!\{)|\{((?:${MASCULINE})(?:\s+\d+)?)\})`, 'g');
/** Etichetta di una condizione attaccata alla parola dopo («{Abbagliata}per»): Edit che perde lo spazio finale. */
const GLUED = /conditionitems\.Item\.[A-Za-z-]+\]\{[^}]*\}[A-Za-zÀ-ÿ]/g;
const PLURAL = /(?:\b(?:creature|alleati|alleate|nemici|nemiche|bersagli|avversari|loro|tutti|tutte|entrambi|entrambe)\b|\b(?:sono|diventano|vengono|restano|rimangono|cadono|siete|diventate|rimanete|siano|diventino|rendendole|rendendoli|le\s+rende|li\s+rende)\b|\b\w+(?:ate|ati|ute|uti|ite|iti)\s*$)[^.;:]{0,25}$/i;
const FEMININE = /(?:\b(?:la|una|questa|quella|tale)\s+(?:creatura|vittima|persona|preda)\b|\bcreatura\b|\bla\s+rende\b|\brendendola\b|\bprona\b)[^.;:]{0,25}$/i;
/** «la condizione Nascosto», «di Prono», «lo stato Afferrato»: il nome della condizione, non un aggettivo. */
const NOUN_USE = /(?:condizion[ei]|di|la|lo|il|stato)\s*$/i;

/** Testo visibile prima del link: le etichette al posto dei link, i link senza etichetta col nome dell'oggetto, niente tag. */
const visible = (s: string) => s
    .replace(/@UUID\[[^\]]*\](\{([^}]*)\})?/g, (m: string, _l: string | undefined, label: string | undefined) => label ?? m.replace(/.*\.Item\.([^\]]*)\]/, '$1'))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ');

/**
 * Secondo rilevatore (soggetto lontano): «La creatura subisce danni pieni ed è {Stordito 1}», «Una creatura che fallisce il tiro
 * salvezza cade anche Prono». Nella frase che precede il link (dal punto, dai due punti, dal punto e virgola o da un tag) cerca
 * l'ultimo soggetto non retto da una preposizione: se è femminile o plurale, il link va accordato. Un soggetto maschile singolare
 * più vicino («rendendo il nemico», «sei», «facendolo») lo annulla.
 */
const SENTENCE_TEXT = (s: string) => s
    .replace(/@UUID\[[^\]]*\](\{([^}]*)\})?/g, (m: string, _l: string | undefined, label: string | undefined) => label ?? m.replace(/.*\.Item\.([^\]]*)\]/, '$1'))
    .replace(/@(?:Damage|Check|Template)\[[^\]]*\](\{[^}]*\})?/g, ' X ')
    .replace(/<[^>]*>/g, ' . ')
    .replace(/\s+/g, ' ');
const PREP = String.raw`(?:a|di|da|in|con|su|per|tra|fra|contro|verso|entro|ai|alle|agli|al|dalle|dai|dagli|delle|dei|degli|alla|della|dalla|sulla|sulle|sui|nella|nelle|negli|nei|tutta)`;
const PREP_BEFORE = new RegExp(String.raw`(?:\b${PREP}|\b(?:dell|all|dall|sull|nell)')\s*$`, 'i');
/** Soggetti possibili, con il genere: p plurale, f femminile singolare, m maschile singolare (annulla). */
const SUBJECTS: Array<[string, 'p' | 'f' | 'm']> = [
    [String.raw`\b(?:tutte\s+le|le|queste|quelle|altre|tali|due|tre|alcune|eventuali|tue|sue)\s+(?:\p{L}+\s+)?(?:creature|vittime|persone|prede)\b|\besse\b`, 'p'],
    [String.raw`\b(?:tutti\s+gli|tutti\s+i|gli|i|questi|quelli|altri|tali|due|tre|alcuni|eventuali|tuoi|suoi)\s+(?:\p{L}+\s+)?(?:alleati|nemici|bersagli|avversari|attaccanti)\b|\bessi\b`, 'p'],
    [String.raw`\b(?:la|una|ogni|qualsiasi|qualunque|ciascuna|questa|quella|tale|la\s+tua|la\s+sua|nessuna)\s+(?:\p{L}+\s+)?(?:creatura|vittima|persona|preda)\b|\bessa\b|\brendendola\b`, 'f'],
    [String.raw`\b(?:il|un|ogni|qualsiasi|qualunque|ciascun|questo|quel|tale|il\s+tuo|il\s+suo|nessun)\s+(?:\p{L}+\s+)?(?:bersaglio|nemico|alleato|avversario|personaggio|portatore|possessore|attaccante|famiglio|compagno|eidolon|gigante|drago|demone)\b`, 'm'],
    [String.raw`\b(?:tu|sei|diventi|resti|rimani|ti|cadi|vieni|subisci|fallisci|facendolo|rendendolo|lo\s+rende)\b`, 'm'],
];
const SUBJECT = new RegExp(SUBJECTS.map(([r]) => `(${r})`).join('|'), 'giu');

function farSubject(text: string, at: number): 'p' | 'f' | null {
    const sentence = SENTENCE_TEXT(text.slice(Math.max(0, at - 600), at)).split(/[.;:!?](?:\s|$)/).pop() ?? '';
    let last: 'p' | 'f' | 'm' | null = null;
    for (const s of sentence.matchAll(SUBJECT)) {
        if (PREP_BEFORE.test(sentence.slice(0, s.index))) continue;
        last = SUBJECTS[s.slice(1).findIndex(g => g !== undefined)][1];
    }
    return last === 'm' ? null : last;
}

/** Casi del rilevatore in un testo: «Condizione|ultime parole prima del link». */
export function unagreedConditions(text: string): string[] {
    const found: string[] = [];
    for (const m of text.matchAll(LINK)) {
        const before = visible(text.slice(Math.max(0, m.index - 160), m.index)).slice(-60);
        if (NOUN_USE.test(before)) continue;
        if (PLURAL.test(before) || FEMININE.test(before) || farSubject(text, m.index)) found.push(`${m[1]}${m[2] ? `{${m[2]}}` : ''}|${before.slice(-40).trim()}`);
    }
    return found;
}

function scan(): string[] {
    const out: string[] = [];
    for (const file of FILES) {
        const json = JSON.parse(readFileSync(resolve(I18N, file), 'utf8')) as Record<string, Record<string, unknown>>;
        for (const section of Object.values(json)) {
            for (const [id, text] of Object.entries(section)) {
                if (typeof text === 'string') for (const c of unagreedConditions(text)) out.push(`${file}|${id}|${c}`);
            }
        }
    }
    return out.sort();
}

const BASELINE: string[] = [...(baselineFile.casi as string[])].sort();

describe('condizioni accordate nelle traduzioni (cricchetto)', () => {
    it('il rilevatore vede «le creature Nascosto» e non le etichette accordate (autocontrollo)', () => {
        const hidden = '@UUID[Compendium.pf2e.conditionitems.Item.Hidden]';
        expect(unagreedConditions(`bersagliare le creature ${hidden} a 5`)).toHaveLength(1);
        expect(unagreedConditions(`Con un fallimento, la creatura è ${hidden}.`)).toHaveLength(1);
        expect(unagreedConditions(`Tutte le creature nell'area diventano ${hidden}{Nascoste}.`)).toEqual([]);
        expect(unagreedConditions(`Ottieni la condizione ${hidden}.`)).toEqual([]);
        expect(unagreedConditions(`Il bersaglio è ${hidden}.`)).toEqual([]);
        const frightened = '@UUID[Compendium.pf2e.conditionitems.Item.Frightened]';
        expect(unagreedConditions(`La creatura è ${frightened}{Spaventato 2}.`)).toEqual(['Frightened{Spaventato 2}|La creatura è']);
        expect(unagreedConditions(`La creatura è ${frightened}{Spaventata 2}.`)).toEqual([]);
        // soggetto lontano (secondo lotto)
        const stunned = '@UUID[Compendium.pf2e.conditionitems.Item.Stunned]';
        expect(unagreedConditions(`<strong>Fallimento</strong> La creatura subisce danni pieni ed è ${stunned}{Stordito 1}.`)).toHaveLength(1);
        expect(unagreedConditions(`Una creatura che fallisce il tiro salvezza cade anche @UUID[Compendium.pf2e.conditionitems.Item.Prone].`)).toHaveLength(1);
        expect(unagreedConditions(`I nemici nell'area devono riuscire in un tiro salvezza o diventare ${frightened}{Spaventato 1}.`)).toHaveLength(1);
        expect(unagreedConditions(`La creatura subisce danni pieni ed è ${stunned}{Stordita 1}.`)).toEqual([]);
        expect(unagreedConditions(`La creatura ti colpisce con un'arma da mischia, ma sei ${frightened}{Spaventato 1}.`)).toEqual([]);
        expect(unagreedConditions(`La creatura muore, rendendo il nemico ${frightened}{Spaventato 1}.`)).toEqual([]);
        expect(unagreedConditions(`Questo talismano protegge dalle creature malvagie chi lo porta, rendendo impossibile cadere @UUID[Compendium.pf2e.conditionitems.Item.Prone].`)).toEqual([]);
    });

    it('nessuna etichetta di condizione attaccata alla parola dopo', () => {
        const glued: string[] = [];
        for (const file of FILES) for (const m of readFileSync(resolve(I18N, file), 'utf8').matchAll(GLUED)) glued.push(`${file}: ${m[0]}`);
        expect(glued).toEqual([]);
        expect('conditionitems.Item.Dazzled]{Abbagliata}per'.match(GLUED)).toHaveLength(1);
        expect('conditionitems.Item.Dazzled]{Abbagliata} per'.match(GLUED)).toBeNull();
    });

    it('nessun caso nuovo fuori dalla baseline dei falsi positivi dichiarati', () => {
        const baseline = new Set(BASELINE);
        expect(scan().filter(k => !baseline.has(k))).toEqual([]);
    });

    it('la baseline può solo scendere: nessuna voce che il rilevatore non trova più', () => {
        const found = new Set(scan());
        expect(BASELINE.filter(k => !found.has(k))).toEqual([]);
        expect(BASELINE.length).toBeLessThanOrEqual(baselineFile.massimo);
    });
});
