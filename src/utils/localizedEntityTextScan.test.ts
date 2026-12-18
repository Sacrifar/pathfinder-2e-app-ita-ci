/**
 * Guardia (lotto I5, candidato strumento di fix-qa-giro-h-f): i componenti che mostrano `.name` o `.description` di un'entità di gioco
 * (talenti, azioni, incantesimi, oggetti, tattiche, condizioni, effetti…) senza passare dai punti di localizzazione mostrano l'inglese anche in italiano
 * (è il difetto di TacticsPanel). La scansione legge i sorgenti di `components/` e `pages/` (esclusi i test) e segnala:
 *   - `{x.name}` / `{x.description}` nel JSX, e `__html: x.description`, dove l'ultimo segmento di `x` contiene una parola da entità di gioco
 *     (feat, action, spell, item, tactic, ability, condition, effect, trait, weapon, armor, shield, rune, material…);
 *   - solo sulle RIGHE senza segno di localizzazione (`nameIt`, `descriptionIt`, `useLocalized*`, `ln(`, `getContentNameIt`, `language ===`, `translat`…).
 * Dal lotto L2 la scansione legge l'AST del compilatore TypeScript (`localizedTextAst.ts`), non le righe: vede i ternari sulla lingua e le espressioni su più righe,
 * i `${x.name}` nei template, e un `nameIt` altrove nella riga non esenta più un `{x.name}` nudo. Restano limiti: vede solo l'espressione diretta con un nome di
 * variabile da entità (non `const n = x.name; … {n}`); le funzioni senza parametro lingua che restituiscono inglese le copre `jsxEnglishCallsScan.test.ts`,
 * i valori di `it.ts` rimasti inglesi `src/i18n/itDictionaryEnglishScan.test.ts`.
 * I casi noti stanno in `KNOWN`.
 * Un'entità in whitelist porta il MOTIVO: «non è contenuto di gioco» (testo scritto dall'utente, dato che in italiano non esiste) oppure «da correggere».
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { ENGLISH_GAME_WORD, findLanguageTernaries, literalTexts, parseSource, splitAccess, unwrap, walkNodes } from './localizedTextAst';

const SRC = resolve(__dirname, '..');
const ENTITY_WORD = /(feat|action|spell|item|tactic|ability|condition|effect|trait|weapon|armor|shield|junction|gate|power|ikon|stance|rune|material|edge|talent|hazard)/i;

/** `file:espressione` → motivo. «dato dell'utente» = testo scritto a mano, mai tradotto; «da correggere» = da localizzare in un lotto a parte. */
const KNOWN: Record<string, string> = {
    'components/print/PrintPage5.tsx:ability.name': 'già localizzato a monte: `name` è calcolato in utils/printCompanions.ts nella lingua della stampa',
    'components/print/PrintPage5.tsx:effect.name': 'già localizzato a monte: `name` di danni d\'area e cura è scelto in utils/printCompanions.ts nella lingua della stampa',
    'components/desktop/ActiveConditions.tsx:effect.name': 'già localizzato a monte: `name` è calcolato con `effectNameIt(def)` in libraryEffects',
    'components/desktop/RangerModal.tsx:edgeInfo.description': 'già localizzato a monte: `description` è scelto con `language === \'it\'` in edgeInfo',
    'components/desktop/GMItemLibrary.tsx:entry.item.name': 'dato dell\'utente: la libreria del GM contiene solo oggetti personalizzati (createCustomEquippedItem), il nome lo scrive il GM e non ha traduzione',
    'components/desktop/GMTreasurePanel.tsx:entry.item.name': 'dato dell\'utente: stessa libreria di oggetti personalizzati del GM (elenco a tendina del tesoro)',
    'components/browse/ContentBrowser.tsx:item.name': 'voluto: è il nome originale inglese mostrato accanto al nome italiano (`language === \'it\' && item.nameIt && item.nameIt !== item.name`, tooltip «nome originale»); la guardia lo vede da quando legge l\'AST (prima la riga con `nameIt` lo esentava)',
    'components/desktop/RangerModal.tsx:edgeInfo.edge.name': 'voluto: «Nome italiano (Name inglese)», il nome originale tra parentesi accanto a quello italiano (`language === \'it\' ? `${edgeInfo.edge.nameIt} (${edgeInfo.edge.name})``)',
    'components/print/PrintSheet.tsx:ac.shield.name': 'già localizzato a monte: `name` è calcolato in utils/printSheet.ts con localizedName / getEquippedShieldDisplayName',
};

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (entry.name.endsWith('.tsx') && !/\.test\./.test(entry.name)) out.push(full);
    }
    return out;
}

/** `undefined` / `null` / `''`: un ramo che non produce un nome da mostrare. */
function isEmptyLiteral(expr: ts.Expression): boolean {
    const e = unwrap(expr);
    return (ts.isIdentifier(e) && e.text === 'undefined') || e.kind === ts.SyntaxKind.NullKeyword || (ts.isStringLiteralLike(e) && e.text === '');
}

/** Il ternario (anche tra parentesi) e' l'operando sinistro di `??` o `||`: il ripiego sul nome inglese c'e' fuori dal ternario. */
function isFallbackedOperand(node: ts.Expression): boolean {
    let cur: ts.Node = node;
    while (cur.parent && ts.isParenthesizedExpression(cur.parent)) cur = cur.parent;
    const parent = cur.parent;
    if (!parent || !ts.isBinaryExpression(parent) || parent.left !== cur) return false;
    return parent.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || parent.operatorToken.kind === ts.SyntaxKind.BarBarToken;
}

/** Ritorna le voci «file:espressione» trovate (per un file senza segni di localizzazione). */
export function scanSource(file: string, source: string): string[] {
    const found: string[] = [];
    const sf = parseSource(file, source);
    const rawEntityText = (expr: ts.Expression): void => {
        // `{x.name}` / `__html: x.description` nudi: l'espressione e' tutta qui, quindi niente la localizza (nemmeno un `nameIt` su un'altra espressione della riga o del blocco)
        const access = splitAccess(expr);
        if (!access || (access.last !== 'name' && access.last !== 'description')) return;
        const lastSegment = access.base.split(/\??\./).pop() ?? '';
        if (ENTITY_WORD.test(lastSegment)) found.push(`${file}:${access.base}.${access.last}`);
    };
    walkNodes(sf, node => {
        // Figlio del JSX (non un attributo: `key={…}`, `name={…}`) e `__html: …`
        if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) rawEntityText(node.expression);
        if (ts.isPropertyAssignment(node) && node.name.getText(sf) === '__html') rawEntityText(node.initializer);
        // `${x.name}` dentro un template (titolo, aria-label, riga di testo)
        if (ts.isTemplateSpan(node)) rawEntityText(node.expression);
        // Elenchi Lore nudi: `loreSkills.map(skill => <span>{skill}</span>)` (anche su più righe): in italiano resta «Architecture Lore», serve `getLoreNameIt`
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'map') {
            const target = node.expression.expression.getText(sf).replace(/\s+/g, '');
            const callback = node.arguments[0];
            if (/lore/i.test(target.split('.').pop() ?? '') && callback && ts.isArrowFunction(callback) && callback.parameters.length >= 1) {
                const param = callback.parameters[0].name.getText(sf);
                const body = ts.isBlock(callback.body) ? undefined : unwrap(callback.body);
                if (body && ts.isJsxElement(body) && body.children.some(c => ts.isJsxExpression(c) && c.expression && c.expression.getText(sf) === param)) {
                    found.push(`${file}:${target}.map(${param}) (nome Lore senza getLoreNameIt)`);
                }
            }
        }
    });
    for (const { node, italian, english } of findLanguageTernaries(sf)) {
        // `language === 'it' ? x.nameIt : x.name` senza ripiego: se `nameIt` (facoltativo) manca, in italiano il nome resta vuoto. Serve `x.nameIt || x.name`, `?? x.name` o `&& x.nameIt`.
        // A posto: il ternario e' l'operando sinistro di un `??`/`||` (`(language === 'it' ? x?.nameIt : undefined) ?? x.name`) oppure l'altro ramo non e' un nome (`undefined`)
        const access = splitAccess(italian);
        if (access && (access.last === 'nameIt' || access.last === 'descriptionIt') && ENTITY_WORD.test(access.base.split(/\??\./).pop() ?? '')
            && !isFallbackedOperand(node) && !isEmptyLiteral(english)) {
            found.push(`${file}:${access.base}.${access.last} (ternario senza ripiego)`);
        }
        // Ramo italiano con una parola inglese di gioco dentro («Incantesimo Vessel»), anche su più righe, in un template o in un ternario annidato
        for (const text of literalTexts(italian)) {
            const word = ENGLISH_GAME_WORD.exec(text)?.[1];
            if (word) found.push(`${file}:'${text}' (parola inglese «${word}» nel ramo italiano)`);
        }
    }
    return found;
}

describe('Guardia: nome e descrizione di entità di gioco nei componenti passano dalla localizzazione', () => {
    it('il rilevatore vede il caso di TacticsPanel (nome e descrizione grezzi) e non un file che localizza', () => {
        const bad = '<h4>{tactic.name}</h4><p dangerouslySetInnerHTML={{ __html: tactic.description }} />';
        expect(scanSource('X.tsx', bad)).toEqual(['X.tsx:tactic.name', 'X.tsx:tactic.description']);
        expect(scanSource('X.tsx', '<h4>{ln(tactic)}</h4><p>{language === \'it\' ? tactic.descriptionIt || tactic.description : tactic.description}</p>')).toEqual([]);
        expect(scanSource('X.tsx', '<p>{language === \'it\' && tactic.nameIt ? tactic.nameIt : tactic.name}</p>')).toEqual([]);
        expect(scanSource('X.tsx', '<p>{language === \'it\' ? tactic.nameIt ?? tactic.name : tactic.name}</p>')).toEqual([]);
        expect(scanSource('X.tsx', '<h4>{character.name}</h4>')).toEqual([]);
    });

    it('un ternario sulla lingua SENZA ripiego sul nome inglese è segnalato (resterebbe vuoto se `nameIt` manca)', () => {
        expect(scanSource('X.tsx', '<p>{language === \'it\' ? tactic.nameIt : tactic.name}</p>')).toEqual(['X.tsx:tactic.nameIt (ternario senza ripiego)']);
        expect(scanSource('X.tsx', '<p>{language === \'it\' ? tactic.descriptionIt : tactic.description}</p>')).toEqual(['X.tsx:tactic.descriptionIt (ternario senza ripiego)']);
    });

    it('un elenco di abilita\' Lore reso nudo e una parola inglese di gioco nel ramo italiano sono segnalati (QA giro I, 11a)', () => {
        const rawLore = '{loreSkills.map(skill => (\n  <span key={skill} className="b">{skill}</span>\n))}';
        expect(scanSource('X.tsx', rawLore)).toEqual(['X.tsx:loreSkills.map(skill) (nome Lore senza getLoreNameIt)']);
        // con getLoreNameIt il figlio non e' piu' `{skill}` nudo
        expect(scanSource('X.tsx', '{loreSkills.map(skill => <span>{language === \'it\' ? getLoreNameIt(skill) || skill : skill}</span>)}')).toEqual([]);
        // le stesse forme su altri elenchi (non Lore) non sono toccate
        expect(scanSource('X.tsx', '{traits.map(trait => <span>{trait}</span>)}')).toEqual([]);
        expect(scanSource('X.tsx', '<h3>{language === \'it\' ? \'Incantesimo Vessel\' : \'Vessel Spell\'}</h3>')).toEqual(['X.tsx:\'Incantesimo Vessel\' (parola inglese «Vessel» nel ramo italiano)']);
        expect(scanSource('X.tsx', '<h3>{language === \'it\' ? \'Competenze Lore\' : \'Lore Skills\'}</h3>')).toEqual(['X.tsx:\'Competenze Lore\' (parola inglese «Lore» nel ramo italiano)']);
        expect(scanSource('X.tsx', '<h3>{language === \'it\' ? \'Abilità di Conoscenza\' : \'Lore Skills\'}</h3>')).toEqual([]);
    });

    it('lotto L2: la guardia legge l\'AST, quindi vede anche i casi su più righe e con un segno di localizzazione altrove nella riga', () => {
        // espressione nuda a capo
        expect(scanSource('X.tsx', '<h4>{\n  tactic.name\n}</h4>')).toEqual(['X.tsx:tactic.name']);
        // il `nameIt` su un'altra espressione della stessa riga non esenta piu' il `{x.name}` nudo (limite (a) del lotto I5)
        expect(scanSource('X.tsx', '<p title={tactic.nameIt}>{tactic.name}</p>')).toEqual(['X.tsx:tactic.name']);
        // ternario nudo su più righe
        expect(scanSource('X.tsx', '<p>{language === \'it\'\n  ? tactic.nameIt\n  : tactic.name}</p>')).toEqual(['X.tsx:tactic.nameIt (ternario senza ripiego)']);
        // `!==`: il ramo italiano e' il secondo
        expect(scanSource('X.tsx', '<p>{language !== \'it\' ? tactic.name : tactic.nameIt}</p>')).toEqual(['X.tsx:tactic.nameIt (ternario senza ripiego)']);
        // parola inglese in un ramo italiano a capo / in un template / in un ternario annidato
        expect(scanSource('X.tsx', '<h3>{language === \'it\'\n  ? \'Incantesimo\'\n    + \' Vessel\'\n  : \'Vessel Spell\'}</h3>')).toEqual(['X.tsx:\' Vessel\' (parola inglese «Vessel» nel ramo italiano)']);
        expect(scanSource('X.tsx', '<h3>{language === \'it\' ? `Gate ${n}` : `Gate ${n}`}</h3>')).toEqual(['X.tsx:\'Gate \' (parola inglese «Gate» nel ramo italiano)']);
        // restano puliti: ripiego fuori dal ternario, ramo inglese vuoto, nome Lore passato dalla funzione
        expect(scanSource('X.tsx', '<p>{(language === \'it\' ? findRune(n)?.nameIt : undefined) ?? n}</p>')).toEqual([]);
        expect(scanSource('X.tsx', '<p>{(language === \'it\' ? tactic.nameIt : undefined) || tactic.name}</p>')).toEqual([]);
        expect(scanSource('X.tsx', '<p>{loreSkills.map(skill => (\n  <span>{getLoreNameIt(skill)}</span>\n))}</p>')).toEqual([]);
    });

    it('nessuna voce nuova fuori dalla whitelist, e la whitelist non ha voci morte', () => {
        const found = new Set<string>();
        for (const root of ['components', 'pages']) {
            for (const file of walk(join(SRC, root))) {
                const rel = file.slice(SRC.length + 1).replace(/\\/g, '/');
                scanSource(rel, readFileSync(file, 'utf8')).forEach(entry => found.add(entry));
            }
        }
        const unknown = [...found].filter(entry => !(entry in KNOWN)).sort();
        const dead = Object.keys(KNOWN).filter(entry => !found.has(entry)).sort();
        expect(unknown, `Mostrano .name/.description di un'entità di gioco senza localizzazione (usa useLocalizedName/useLocalizedDescription o aggiungi a KNOWN con il motivo):\n${unknown.join('\n')}`).toEqual([]);
        expect(dead, `Voci in KNOWN che la scansione non trova più (toglile):\n${dead.join('\n')}`).toEqual([]);
    });
});
