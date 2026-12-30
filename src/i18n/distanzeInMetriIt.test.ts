import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { findLanguageTernaries, lineOf, parseSource, walkNodes } from '../utils/localizedTextAst';
import { getAncestries, getHeritages } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { CLASS_FEATURE_DESCRIPTIONS_IT, getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { CLASS_SPECIALIZATIONS_BY_NAME, getKineticistJunctionsForElement } from '../data/classSpecializations';
import { getFeats, getSpells, getGear, getWeapons, getArmor, getActions, getBackgrounds, getConditions } from '../data/pf2e-loader';
import { parsePF2EAnnotations } from '../utils/pf2eAnnotationParser';
import { getAllArcaneSchools, getArcaneSchoolDescription } from '../utils/wizardArcaneSchool';
import { getAllArcaneTheses, getArcaneThesisDescription } from '../utils/wizardArcaneThesis';
import { getImplementBenefitText } from '../utils/thaumaturgeImplement';
import { THAUMATURGE_IMPLEMENT_BENEFITS_IT } from '../data/thaumaturgeImplementBenefitsIt';

/* Decisione utente 2026-11-15: in italiano le distanze sono in metri (1,5 m = 5 ft). Molti testi sorgente sono scritti in piedi e
 * l'app li converte quando li produce (`convertFeetInItalianText`): la guardia guarda quindi cio' che arriva a schermo, non i file. */
const FEET = /\d[-\s]*(?:ft\b|feet\b|foot\b|piedi\b|piede\b)/i;

/** Eccezione motivata: nelle forme di battaglia «Mischia 1 piede» e' il Colpo con il piede («Melee [one-action] foot»), dove «1» e' il
 * simbolo dell'azione e non una distanza. Solo in quella posizione. */
const FOOT_STRIKE = /\b(Mischia|Corpo a corpo) 1 piede\b/g;

/** Il testo che si legge: annotazioni risolte, tag e riferimenti tolti (i nomi inglesi dentro un @UUID non si vedono). */
const visible = (html: string) => parsePF2EAnnotations(html, 'it').replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').replace(FOOT_STRIKE, '$1 piede');

const offenders = (entries: [string, string | undefined][]) => entries.flatMap(([key, text]) => {
    const shown = text ? visible(text) : '';
    const found = FEET.exec(shown);
    return found ? [`${key}: …${shown.slice(Math.max(0, found.index - 50), found.index + 20)}…`] : [];
});

/** Solo i testi davvero tradotti: dove manca l'italiano l'app mostra l'inglese, che resta in piedi. */
const translated = (list: readonly { name: string; description?: string; descriptionIt?: string }[]): [string, string | undefined][] =>
    list.filter(x => x.descriptionIt && x.descriptionIt !== x.description).map(x => [x.name, x.descriptionIt]);

beforeAll(async () => { await loadContentTranslations(); }, 60000);

describe('in italiano le distanze sono in metri', () => {
    it('privilegi di classe (i sorgenti sono in piedi: contano quelli convertiti)', () => {
        const names = Object.keys(CLASS_FEATURE_DESCRIPTIONS_IT);
        expect(names.length).toBeGreaterThan(100);
        // La guardia vede davvero i piedi: sui sorgenti non convertiti ne trova
        expect(offenders(names.map(name => [name, CLASS_FEATURE_DESCRIPTIONS_IT[name]])).length).toBeGreaterThan(10);
        expect(offenders(names.map(name => [name, getClassFeatureDescriptionIt(name)]))).toEqual([]);
        expect(visible(getClassFeatureDescriptionIt('Armor Innovation') ?? '')).toMatch(/\+1,5 m|\+3 m/);
    });

    it('specializzazioni di classe, giunzioni del Cinetista, scuole e tesi del Mago', () => {
        const options = Object.values(CLASS_SPECIALIZATIONS_BY_NAME).flat().flatMap(type => type.options ?? []);
        const junctions = ['air', 'earth', 'fire', 'metal', 'water', 'wood'].flatMap(getKineticistJunctionsForElement);
        expect(options.length).toBeGreaterThan(100);
        expect(offenders([...options, ...junctions].map(o => [o.id, o.descriptionIt]))).toEqual([]);
        expect(offenders(getAllArcaneSchools().map(s => [s.id, getArcaneSchoolDescription(s.id, 'it')]))).toEqual([]);
        expect(offenders(getAllArcaneTheses().map(t => [t.id, getArcaneThesisDescription(t.id, 'it')]))).toEqual([]);
    });

    it('benefici degli strumenti del Taumaturgo', () => {
        const tiers = ['initiate', 'adept', 'intensify', 'paragon'] as const;
        const entries = Object.keys(THAUMATURGE_IMPLEMENT_BENEFITS_IT)
            .flatMap(id => tiers.map((tier): [string, string] => [`${id} ${tier}`, getImplementBenefitText(id, tier, 'it')]));
        expect(entries.length).toBeGreaterThan(20);
        expect(offenders(entries.filter(([key, text]) => text !== getImplementBenefitText(key.split(' ')[0], key.split(' ')[1] as (typeof tiers)[number], 'en')))).toEqual([]);
    });

    it('ascendenze ed eredità', () => {
        expect(offenders(translated(getAncestries()))).toEqual([]);
        expect(offenders(translated(getHeritages()))).toEqual([]);
    });

    it('talenti, incantesimi, oggetti, azioni, background e condizioni tradotti', () => {
        const lists = [getFeats(), getSpells(), getGear(), getWeapons(), getArmor(), getActions(), getBackgrounds(), getConditions()];
        const all = lists.flatMap(list => translated(list as readonly { name: string; description?: string; descriptionIt?: string }[]));
        expect(all.length).toBeGreaterThan(2000);
        expect(offenders(all)).toEqual([]);
        // Anche i nomi sono testo italiano («Catena (3 m)»): solo quelli tradotti
        const names = lists.flatMap(list => (list as readonly { name: string; nameIt?: string }[])
            .filter(x => x.nameIt && x.nameIt !== x.name).map((x): [string, string | undefined] => [x.name, x.nameIt]));
        expect(names.length).toBeGreaterThan(2000);
        expect(offenders(names)).toEqual([]);
    }, 120000);

    /* QA E1-6: «VELOCITÀ 25» in Sfoglia. La scritta nasce nel componente: i testi dei dati qui sopra non la vedono. Una velocità (in piedi
     * nei dati) si scrive con `formatDistance` o `formatSpeed`, e un numero composto con «ft» sta solo in un ramo inglese. */
    it('nei componenti e nelle pagine nessuna velocità grezza e nessun «ft» fuori dai rami inglesi', () => {
        const radice = join(__dirname, '..');
        const walkFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => {
            const p = join(dir, e.name);
            if (e.isDirectory()) return walkFiles(p);
            return /\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) ? [p] : [];
        });
        const offendersIn = (path: string, source: string): string[] => {
            const tree = parseSource(path, source);
            const english = findLanguageTernaries(tree).map(t => t.english);
            const found: string[] = [];
            /** I valori che un'espressione può stampare così come sono: lei stessa, o i rami di `??`, `||`, `&&` e di una scelta */
            const printed = (e: ts.Expression): ts.Expression[] => {
                if (ts.isParenthesizedExpression(e)) return printed(e.expression);
                if (ts.isBinaryExpression(e) && ['??', '||'].includes(e.operatorToken.getText(tree))) return [...printed(e.left), ...printed(e.right)];
                // a sinistra di `&&` c'è la condizione, che non si stampa
                if (ts.isBinaryExpression(e) && e.operatorToken.getText(tree) === '&&') return printed(e.right);
                if (ts.isConditionalExpression(e)) return [...printed(e.whenTrue), ...printed(e.whenFalse)];
                return [e];
            };
            const rawSpeed = (e: ts.Expression) => (ts.isPropertyAccessExpression(e) && (/^(?:speed|flySpeed|swimSpeed|climbSpeed)$/.test(e.name.text)
                || (/^(?:land|fly|swim|climb|burrow)$/.test(e.name.text) && /speeds?$/i.test(e.expression.getText(tree)))));
            /** Il testo che passa da `convertFeetInItalianText` arriva a schermo in metri */
            const converted = (node: ts.Node): boolean => {
                for (let up: ts.Node | undefined = node.parent; up; up = up.parent) {
                    if (ts.isCallExpression(up) && up.expression.getText(tree) === 'convertFeetInItalianText') return true;
                }
                return false;
            };
            walkNodes(tree, node => {
                if (english.some(branch => node.pos >= branch.pos && node.end <= branch.end) || converted(node)) return;
                // un figlio di un elemento (non un attributo) o un pezzo di un template
                const shown = ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)) ? node.expression
                    : ts.isTemplateSpan(node) ? node.expression : undefined;
                if (shown) found.push(...printed(shown).filter(rawSpeed).map(e => `${path}:${lineOf(tree, e)} velocità grezza: ${e.getText(tree)}`));
                if (ts.isTemplateSpan(node) && /^\s?(?:ft|feet|piedi)\b|^-(?:foot|feet)\b/.test(node.literal.text)) found.push(`${path}:${lineOf(tree, node)} «ft» composto: …${node.literal.text.slice(0, 20)}`);
            });
            return found;
        };
        // la guardia vede le due forme
        expect(offendersIn('Prova.tsx', 'const A = () => <span>{t("stats.speed")} {ancestry.speed}</span>;').length).toBe(1);
        expect(offendersIn('Prova.tsx', 'const a = `${s.speeds.land} ft`;').length).toBe(2);
        expect(offendersIn('Prova.tsx', 'const A = () => <Box speed={c.speed.land}>{formatDistance(c.speed, language)}</Box>;')).toEqual([]);
        expect(offendersIn('Prova.tsx', "const a = language === 'it' ? formatDistance(n, 'it') : `${n}-foot emanation`;")).toEqual([]);
        const files = ['components', 'pages'].flatMap(dir => walkFiles(join(radice, dir)));
        expect(files.length).toBeGreaterThan(200);
        expect(files.flatMap(f => offendersIn(f.slice(radice.length + 1).replace(/\\/g, '/'), readFileSync(f, 'utf8')))).toEqual([]);
    });

    /* Le tabelle italiane scritte in piedi (regola di stile del README di classFeatureDescriptionsIt) arrivano a schermo in metri solo
     * perché chi le legge le converte: i controlli sopra guardano i lettori di oggi, questi due fermano un lettore o un testo nuovo. */
    describe('sorgenti scritti a mano', () => {
        const SRC = join(__dirname, '..');
        const SKIP_DIRS = /^(?:data\/(?:pf2e|generated|module|scripts|util|custom-items)|audit|utils\/__fixtures__)$/;
        /** Tabelle scritte in piedi: i file che le definiscono sono esclusi, i lettori devono convertire */
        const RAW_SOURCES = /^data\/(?:classFeatureDescriptionsIt\/|heritageDescriptionsItParts\/|(?:classSpecializationDescriptionsIt|heritageDescriptionsIt|ancestryDescriptionsIt|wizardSchoolDescriptionsIt|thaumaturgeImplementBenefitsIt)\.ts$)/;
        const RAW_NAMES = new Set([
            'CLASS_FEATURE_DESCRIPTIONS_IT', 'FOUNDRY_SPEC_DESCRIPTIONS_IT', 'WIZARD_EXTRA_SCHOOL_DESCRIPTIONS_IT', 'THAUMATURGE_IMPLEMENT_BENEFITS_IT',
            'KINETICIST_GATE_MODE_DESCRIPTIONS_IT', 'heritageDescriptionsIt', 'ancestryDescriptionsIt',
            'getKineticistGateElementDescriptionIt', 'getKineticistJunctionDescriptionIt', 'getKineticistGateJunctionDescriptionIt',
        ]);

        const walkSources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => {
            const p = join(dir, e.name);
            const rel = p.slice(SRC.length + 1).replace(/\\/g, '/');
            if (e.isDirectory()) return SKIP_DIRS.test(rel) ? [] : walkSources(p);
            return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) && !RAW_SOURCES.test(rel) ? [rel] : [];
        });
        const files = () => walkSources(SRC).map((rel): [string, string] => [rel, readFileSync(join(SRC, rel), 'utf8')]);

        const converted = (node: ts.Node, tree: ts.SourceFile): boolean => {
            for (let up: ts.Node | undefined = node.parent; up; up = up.parent) {
                if (ts.isCallExpression(up) && /^convertFeetInItalian(?:Text|Record)$/.test(up.expression.getText(tree))) return true;
            }
            return false;
        };

        const rawReads = (path: string, source: string): string[] => {
            const tree = parseSource(path, source);
            const found: string[] = [];
            walkNodes(tree, node => {
                if (!ts.isIdentifier(node) || !RAW_NAMES.has(node.text) || ts.isImportSpecifier(node.parent) || converted(node, tree)) return;
                found.push(`${path}:${lineOf(tree, node)} ${node.text} letto senza conversione`);
            });
            return found;
        };

        /** Un letterale sta in un posto italiano: tutto `i18n/it.ts`, un campo `…It` / `it`, una tabella `…_IT`, il ramo `language === 'it'` */
        const inItalianPlace = (node: ts.Node, tree: ts.SourceFile, path: string): boolean => {
            if (path === 'i18n/it.ts') return true;
            for (let up = node; up.parent; up = up.parent) {
                const parent = up.parent;
                if (ts.isPropertyAssignment(parent) && /It$|^it$|_IT$/.test(parent.name.getText(tree))) return true;
                if (ts.isVariableDeclaration(parent) && /It$|_IT$|^it$/.test(parent.name.getText(tree))) return true;
                if (ts.isConditionalExpression(parent) && parent.whenTrue === up && /===\s*'it'|\bisIt\b/.test(parent.condition.getText(tree))) return true;
            }
            return false;
        };

        /** «ft» e «feet» sempre; «foot» e «piedi» solo dopo un numero (da soli sono il piede del corpo) */
        const FEET_WORD = /\bft\b|\bfeet\b|\d[-\s]*(?:foot|piedi|piede)\b|^-foot\b/i;

        const feetInItalianPlaces = (path: string, source: string): string[] => {
            const tree = parseSource(path, source);
            const found: string[] = [];
            walkNodes(tree, node => {
                const literal = ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
                // la chiave di una tabella è l'inglese da cercare, non un testo mostrato
                if (!literal || (ts.isPropertyAssignment(node.parent) && node.parent.name === node)) return;
                const text = (node as ts.LiteralLikeNode).text;
                if (!FEET_WORD.test(text) || !inItalianPlace(node, tree, path) || converted(node, tree)) return;
                found.push(`${path}:${lineOf(tree, node)} ${text.slice(0, 80)}`);
            });
            return found;
        };

        it('le tabelle italiane in piedi si leggono solo dentro la conversione', () => {
            expect(rawReads('Prova.ts', 'const a = CLASS_FEATURE_DESCRIPTIONS_IT[name];').length).toBe(1);
            expect(rawReads('Prova.ts', "import { heritageDescriptionsIt } from './h';\nconst a = convertFeetInItalianText(heritageDescriptionsIt[name]);")).toEqual([]);
            const all = files();
            expect(all.length).toBeGreaterThan(500);
            expect(all.flatMap(([path, source]) => rawReads(path, source))).toEqual([]);
        }, 60000);

        it('nessun «ft» negli altri testi italiani scritti a mano', () => {
            expect(feetInItalianPlaces('Prova.ts', "const a = { descriptionIt: 'entro 15 ft' };").length).toBe(1);
            expect(feetInItalianPlaces('Prova.ts', 'const NOTE_IT = { x: `raggio ${n} ft` };').length).toBe(1);
            expect(feetInItalianPlaces('i18n/it.ts', "export const it = { 'monk.ft': 'ft' };").length).toBe(1);
            expect(feetInItalianPlaces('Prova.ts', "const NOTE_IT = { 'within 30 feet': 'entro 9 m, a piedi uniti' };")).toEqual([]);
            expect(files().flatMap(([path, source]) => feetInItalianPlaces(path, source))).toEqual([]);
        }, 60000);

        it('a schermo: l\'Eidolon elementale d\'acqua ha le Velocità in metri', () => {
            const text = visible(getClassFeatureDescriptionIt('Elemental Eidolon') ?? '');
            expect(text).toContain('Velocità sul terreno del tuo eidolon è ridotta a 4,5 m');
            expect(text).toContain('Velocità di nuoto di 7,5 m');
        });
    });

    it('testi delle creature: nessun campo italiano in piedi', () => {
        const files = import.meta.glob<{ default: unknown }>('../data/i18n/creatures-*-texts/*.json', { eager: true });
        const found: string[] = [];
        const walk = (node: unknown, key: string, file: string) => {
            if (typeof node === 'string') { if (key !== 'en' && key !== 'name' && key !== '_nota' && FEET.test(node)) found.push(`${file} ${key}: ${node.slice(0, 80)}`); return; }
            if (Array.isArray(node)) node.forEach(item => walk(item, key, file));
            else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) if (k !== 'creatures') walk(v, k, file);
        };
        expect(Object.keys(files).length).toBeGreaterThan(3);
        for (const [file, mod] of Object.entries(files)) walk(mod.default, '', file);
        expect(found).toEqual([]);
    });
});
