/**
 * Guardia (fix QA giro L): proprietà italiane scritte nel codice (`nameIt: '…'`, `textIt: \`…\``, `sourceIt`, `descriptionIt`, `labelIt`…)
 * con una parola inglese di gioco («Spellstrike Devastante») o una distanza in piedi («5 ft») dentro.
 * È il limite che lasciò passare le righe del Magus «Spellstrike Devastante: Emanazione di 5 ft…»: non sono un ternario sulla lingua né un
 * valore di `it.ts`, ma un letterale in una proprietà `…It` di un oggetto restituito da una funzione. L'AST vede la proprietà e il suo letterale
 * (anche a capo, in un template o in un ternario annidato).
 * Una voce in `KNOWN` («file:proprietà:testo») porta il MOTIVO. Lista completa con `SCAN_IT_REPORT=1`.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { ENGLISH_FUNCTION_WORD, ENGLISH_GAME_WORD, englishRuleWordPattern, literalTexts, parseSource, walkNodes } from './localizedTextAst';
import { TRAIT_IT } from './traitLabel';
import { getAncestries, getWeapons } from '../data/pf2e-loader';

/** Tratti e tipi di bonus inglesi (deadly, concussive, reach, status…) ricavati da `TRAIT_IT`: in italiano hanno un'altra forma. */
/** Slug dei gruppi di tratti che NON sono tratti d'arma (ascendenze, elementi, energie, tradizioni, santificazione): dalla configurazione Foundry, letta come testo. */
function nonWeaponTraitSlugs(): Set<string> {
    const text = readFileSync(join(resolve(__dirname, '..'), 'data', 'scripts', 'config', 'traits.ts'), 'utf8');
    const slugs = new Set<string>();
    for (const group of ['ancestryTraits', 'elementTraits', 'energyDamageTypes', 'magicTraditions', 'sanctificationTraits']) {
        const block = new RegExp(`const ${group} = \\{([\\s\\S]*?)\\n\\};`).exec(text)?.[1] ?? '';
        for (const m of block.matchAll(/^\s*"?([a-z-]+)"?:/gm)) slugs.add(m[1]);
    }
    return slugs;
}
/** Slug dei tratti d'arma presenti nei dati (senza i parametri -d8, -20…), esclusi i gruppi che non sono tratti d'arma. */
// la configurazione Foundry è più vecchia dei dati (manca kholo, tripkee…): si aggiungono i nomi delle ascendenze dei dati e le parole che in italiano esistono («brace» = brace)
const NON_WEAPON = new Set([
    ...nonWeaponTraitSlugs(),
    ...getAncestries().map(a => a.name.toLowerCase().replace(/\s+/g, '-')),
    'brace', 'arcane', 'divine', 'occult', 'primal', 'geniekin', 'shadow', 'tech',
]);
const DATA_TRAIT_SLUGS = [...new Set(getWeapons().flatMap(w => w.traits ?? []).map(slug => slug.replace(/-(?:d\d+|\d+|[pbs])$/, '')))].filter(slug => !NON_WEAPON.has(slug));
const RULE_WORD = englishRuleWordPattern(TRAIT_IT, DATA_TRAIT_SLUGS);

const SRC = resolve(__dirname, '..');
/** Distanza in piedi: «5 ft», «10-ft», «30 feet», «5 piedi» (in italiano le distanze sono in metri). */
const FEET = /\d+(?:[.,]\d+)?\s*-?\s*(?:ft|feet|foot|piedi|piede)(?![\p{L}\p{N}])|(?<![\p{L}\p{N}.,/])(?<!Pugno\s(?:da|a)\s)(?:\d+-\d+\/\d+|\d[\d.,/]*|un[ao]?|mezz[oa]|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|dodici|quindici|venti|trenta|quaranta|cinquanta|cento|mille|qualche|poche|alcune|molte)\s+(?:pollic[ei]|libbr[ae]|lbs?|onc(?:e|ia)|gallon[ei]|pint[ae]|iard[ae]|inch(?:es)?|pounds?|ounces?|gallons?|pints?|yards?)(?![\p{L}\p{N}])(?!\s+(?:verde|invece|al\s+pub))|\d\s?°\s?F\b/iu;
const SKIP_DIRS = new Set(['pf2e', 'module', 'generated', 'node_modules', 'util', 'scripts', '__reference__', 'audit']);
/** `nameIt`, `textIt`, `sourceIt`, `descriptionIt`, `labelIt`… (non `it` da solo né `edit`/`limit`: serve una maiuscola prima di «It»). */
const IT_PROPERTY = /^[a-z]\w*It$/;

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) walk(full, out);
        } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.|\.d\.ts$/.test(entry.name) && !/^(en|it)\.ts$/.test(entry.name)) out.push(full);
    }
    return out;
}

/** Tutti i letterali dentro un valore (anche dopo `.trim()`, `.replace(…)`, in una concatenazione), senza entrare nelle funzioni annidate. */
function deepLiterals(expr: ts.Expression): string[] {
    const out: string[] = [];
    const visit = (node: ts.Node): void => {
        if (ts.isFunctionLike(node)) return;
        // di una proprietà conta il valore, non il nome (chiavi inglesi di una tabella `{ 'Bard Spellcasting': 'Incantesimi del Bardo' }`)
        if (ts.isPropertyAssignment(node)) { visit(node.initializer); return; }
        if (ts.isStringLiteralLike(node)) out.push(node.text);
        else if (ts.isTemplateExpression(node)) out.push(...literalTexts(node));
        if (!ts.isTemplateExpression(node)) ts.forEachChild(node, visit);
        else node.templateSpans.forEach(span => visit(span.expression));
    };
    visit(expr);
    return out;
}

/** Voci «file:proprietà: «testo» (motivo)» trovate nel sorgente. */
export function scanItalianProps(file: string, source: string): string[] {
    const found: string[] = [];
    const sf = parseSource(file, source);
    walkNodes(sf, node => {
        // proprietà `nameIt: '…'` oppure variabile `const bonusIt = '…'` (il testo italiano costruito a parte e poi inserito nell'oggetto)
        const isProp = ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && IT_PROPERTY.test(node.name.text);
        // la variabile è un testo (stringa, template, ternario…), non una tabella: `const classFeatureNamesIt = { 'Bard Spellcasting': … }` ha le chiavi inglesi per costruzione
        const isVar = ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && IT_PROPERTY.test(node.name.text) && !!node.initializer
            && !ts.isObjectLiteralExpression(node.initializer) && !ts.isArrayLiteralExpression(node.initializer);
        if (!isProp && !isVar) return;
        const decl = node as ts.PropertyAssignment | ts.VariableDeclaration;
        const propName = decl.name.getText(sf);
        for (const text of deepLiterals(decl.initializer!)) {
            const word = ENGLISH_GAME_WORD.exec(text)?.[1] ?? ENGLISH_FUNCTION_WORD.exec(text.toLowerCase())?.[1] ?? RULE_WORD.exec(text)?.[1];
            const feet = FEET.exec(text)?.[0];
            if (word) found.push(`${file}:${propName}: «${text.slice(0, 60)}» (parola inglese «${word}»)`);
            if (feet) found.push(`${file}:${propName}: «${text.slice(0, 60)}» (distanza in piedi «${feet}»)`);
        }
    });
    return found;
}

/** Casi noti: espressione sul testo segnalato (`file:proprietà: «testo…» (…)`) → motivo. Voci «da correggere» = testi italiani ancora inglesi, fuori dal perimetro del fix QA L. */
const KNOWN: Array<{ pattern: RegExp; motivo: string }> = [
    { pattern: /^utils\/kineticistPlanChoices\.ts:typeIt: «impulse»/, motivo: 'chiave interna, non testo: `typeIt` è il tipo di giunzione (impulse/critical/…) che sceglie la descrizione italiana, mai mostrata' },
];

describe('Guardia: le proprietà italiane nel codice non hanno parole inglesi né piedi (fix QA giro L)', () => {
    it('il rilevatore vede «Spellstrike Devastante» e «5 ft» in nameIt/textIt, e non un testo pulito', () => {
        const bad = "const x = { nameIt: 'Spellstrike Devastante', textIt: `Emanazione di 5 ft attorno al bersaglio: ${dmg}` };";
        expect(scanItalianProps('x.ts', bad)).toEqual([
            "x.ts:nameIt: «Spellstrike Devastante» (parola inglese «Spellstrike»)",
            'x.ts:textIt: «Emanazione di 5 ft attorno al bersaglio: » (distanza in piedi «5 ft»)',
        ]);
        expect(scanItalianProps('x.ts', "const x = { nameIt: 'Colpo Magico Devastante', textIt: `Emanazione di ${formatDistance(5, 'it')}: ${dmg}` };")).toEqual([]);
        // altre misure anglosassoni (2026-12-06): pollici, libbre, galloni, °F; «Pugno da un Pollice» e il pollice verde non contano
        expect(scanItalianProps('x.ts', "const x = { textIt: 'Pesa 5 libbre e misura 3 pollici; 2 galloni; 70° F' };")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const x = { sourceIt: 'Pugno da un Pollice, un pollice verde, pesa 2,5 kg e 30 cm' };")).toEqual([]);
        // tratti e tipi di bonus inglesi, parole funzionali inglesi, e variabili `…It` (non le tabelle con chiavi inglesi)
        expect(scanItalianProps('x.ts', "const x = { sourceIt: 'contundente, deadly d8' };")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const x = { textIt: 'arma da fuoco concussive' };")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const bonusIt = ` +${n} status (Cascata Arcana)`;")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const x = { noteIt: 'Attivazione: One with Plants and more' };")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const x = { textIt: 'letale d8, di status, accurata, portata' };")).toEqual([]);
        expect(scanItalianProps('x.ts', "const namesIt = { 'Bard Spellcasting': 'Incantesimi del Bardo' };")).toEqual([]);
        // a capo, in un ternario, e proprietà che non finiscono in «It»
        expect(scanItalianProps('x.ts', "const x = { sourceIt: ok\n  ? 'Colpo Magico'\n  : 'Spellstrike Frantumante' };")).toHaveLength(1);
        expect(scanItalianProps('x.ts', "const x = { limit: 'Spellstrike 5 ft', it: 'Spellstrike' };")).toEqual([]);
    });

    it('nessuna proprietà italiana nuova con parole inglesi o piedi fuori dalla whitelist, e la whitelist non ha voci morte', () => {
        const found: string[] = [];
        for (const file of walk(SRC)) {
            const rel = file.slice(SRC.length + 1).replace(/\\/g, '/');
            found.push(...scanItalianProps(rel, readFileSync(file, 'utf8')));
        }
        if (process.env.SCAN_IT_REPORT) console.info(`[proprietà It] ${found.length}\n${found.join('\n')}`);
        const unknown = found.filter(entry => !KNOWN.some(k => k.pattern.test(entry)));
        const dead = KNOWN.filter(k => !found.some(entry => k.pattern.test(entry))).map(k => String(k.pattern));
        for (const k of KNOWN) expect(k.motivo.length, String(k.pattern)).toBeGreaterThan(10);
        expect(unknown, `Proprietà italiane con parole inglesi o piedi (traduci, usa formatDistance(…, 'it') o aggiungi a KNOWN con il motivo):\n${unknown.join('\n')}`).toEqual([]);
        expect(dead, `Voci in KNOWN che la scansione non trova più (toglile):\n${dead.join('\n')}`).toEqual([]);
    });
});
