/**
 * The runes inside an Italian weapon or armor name agree with it, as on the Remaster wiki: «Spada d'Arme Poderosa +1», «Spadone Poderoso
 * Infuocato +1», «Guanti d'Arme Poderosi +1». A rune whose name is a noun («Ferimento», «Tocco Fantasma») stays as the catalog writes it.
 */
export type ItalianNounForm = 'ms' | 'fs' | 'mp' | 'fp';

const words = (text: string) => new Set(text.trim().split(/\s+/));

/** First words of the names whose ending does not tell gender and number (all the weapons and armor of the catalog: runeNameAgreementIt.test.ts) */
const FORMS: Readonly<Record<ItalianNounForm, ReadonlySet<string>>> = {
    ms: words(`dandpatta gada kama khakkhara kusarigama marchiotempra monarca spaccaterra spazzalama succhiavita tagliapaura tonfa
        affettacani ammazzamaghi chakri frantisogni frantumamorti gi kukri lamingranaggi lanciamaledizioni mikazuki nodachi o-yoroi poi sai
        spezzacolli spezzaincantesimi spezzanefandi spezzascudi squartacavalli tagliaincantesimi tekko-kagi tirapugni tosasiepi urumi wakizashi`),
    fs: words('calamità croce eclissi falange falce fame incudine iride luce mano pelle retribuzione rete spirale veste'),
    mp: new Set(),
    fp: words(`armi asce balestre biglie catene cesoie falci fasciature fiamme fibbie fruste lame lance mazze nocche pellicce piastre pistole
        placche punte ruote scaglie schegge spade spire tasche vesti zanne`),
};

/** Gender and number of an item name, from its first word («Grande Ascia»: from the noun). A foreign word is masculine, as Italian does. */
export function italianNounForm(name: string): ItalianNounForm {
    const [first = '', second = ''] = name.trim().toLowerCase().replace(/[(),«»]/g, ' ').trim().split(/\s+/);
    const whole = first === 'grande' && second ? second : first;
    for (const word of [whole, whole.split('-')[0]]) {
        for (const form of ['ms', 'fs', 'fp'] as const) if (FORMS[form].has(word)) return form;
    }
    const noun = whole.split('-')[0];
    if (/(?:[^aeiou]a|[aeiou]a|trice|[sz]ione)$/.test(noun)) return 'fs';
    return noun.endsWith('i') ? 'mp' : 'ms';
}

/** Runes whose first word is an adjective (or a participle) */
const ADJECTIVES = words(`adattivo affilata alata amaro anarchico ancorato animata annichilente assetato assiomatico assorbente astrale atroce autorizzato
    autosigillante cenerina corrosiva demolitrice deviante emostatico energizzante estendente etereo folgorante fulgida gelida immortale
    implacabile impossibile inamovibile incisiva infuocata ingannevole magnetizzante malleabile misericordiosa mobile pacificante persuasivo
    planante poderosa portatile resiliente resistente richiamato ritornante sacra sacrilega schiacciante sciamante scivolosa snervante speranzosa
    subacqueo terrificante tonante trasformativo tremolante uncinata vitalizzante vorticoso zannato`);
const GRADE = /^(?:Inferiore|Minore|Moderat[oa]|Superiore|Maggiore|Suprem[oa]|Mitic[oa])$/;

function inflect(word: string, form: ItalianNounForm): string {
    const plural = form[1] === 'p';
    if (word.endsWith('trice')) return form === 'fs' ? word : `${word.slice(0, -5)}${form === 'ms' ? 'tore' : form === 'mp' ? 'tori' : 'trici'}`;
    if (word.endsWith('e')) return plural ? `${word.slice(0, -1)}i` : word;
    if (!/[oa]$/.test(word)) return word;
    const stem = word.slice(0, -1);
    if (!plural) return stem + (form === 'ms' ? 'o' : 'a');
    if (form === 'fp') return /[cg]$/.test(stem) ? `${stem}he` : `${stem}e`;
    return /g$/.test(stem) ? `${stem}hi` : `${stem}i`;
}

/** «Infuocata (Superiore)» next to «Guanti d'Arme» → «Infuocati Superiori»; the grade loses its parenthesis */
export function agreeRuneNameIt(rune: string, form: ItalianNounForm): string {
    const parts = rune.replace(/\s*\(([^()]*)\)/g, ' $1').trim().split(' ');
    if (!ADJECTIVES.has(parts[0].toLowerCase())) return parts.join(' ');
    return parts.map((part, i) => (i === 0 || GRADE.test(part) ? inflect(part, form) : part)).join(' ');
}
