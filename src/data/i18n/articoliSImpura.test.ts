/**
 * QA n263 («Puoi tentare un Sgambettare»): davanti a s impura, sc, z, gn, ps, x l'articolo è «uno», «lo», «gli» (e «dello», «agli»,
 * «quegli»), mai «un», «il», «i», «del», «dei», «quei». La scansione legge i testi italiani come si vedono a schermo: un rimando
 * `@UUID` senza etichetta vale il nome italiano della voce a cui punta, perché è lì che l'errore si nasconde.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Nomi italiani delle voci puntate dai rimandi: tabelle `names` dei JSON e `translations.ts`. */
function italianNames(): Record<string, string> {
    const names: Record<string, string> = {};
    for (const file of ['actions', 'spells', 'feats', 'equipment', 'equipment-combat', 'conditions']) {
        Object.assign(names, (JSON.parse(readFileSync(resolve(SRC, `data/i18n/${file}.it.json`), 'utf8')) as { names?: Record<string, string> }).names);
    }
    const translations = readFileSync(resolve(SRC, 'data/translations.ts'), 'utf8');
    for (const match of translations.matchAll(/'((?:[^'\\\n]|\\.)+)':\s*(?:\{\s*nameIt:\s*)?(['"])((?:(?!\2)[^\\\n]|\\.)+)\2/g)) {
        names[match[1]] ??= match[3].replace(/\\/g, '');
    }
    return names;
}

const NAMES = italianNames();
const asShown = (text: string) => text.replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\](?!\{)/g, (all, name: string) => NAMES[name] ?? all);

const WORD = String.raw`(?:[Ss](?=[bcdfghlmnpqrtvwz])|[Zz](?=[a-zàèéìòù])|[Gg]n(?=[a-zàèéìòù])|[Pp]s(?=[a-zàèéìòù])|[Xx](?=[a-zàèéìòù]))[A-Za-zàèéìòù'-]+`;
const ARTICLE = String.raw`(?<![A-Za-zàèéìòù'’\\/])(?:[Uu]n|[Ii]l|[Dd]el|[Aa]l|[Dd]al|[Nn]el|[Ss]ul|[Qq]uel|[Bb]uon|[Aa]lcun|[Nn]essun|[Cc]iascun|[Ii]|[Dd]ei|[Aa]i|[Dd]ai|[Nn]ei|[Ss]ui|[Qq]uei)`;
const BETWEEN = String.raw`(?:\s|<(?:em|strong|i|b)>|\*|«|@UUID\[[^\]]*\]\{)+`;
const WRONG = new RegExp(ARTICLE + BETWEEN + WORD, 'g');

/** Falsi positivi veri: «Dei» sono gli dèi (soggetto o complemento), «I» è il numero ordinale di Abrogail I. */
const ALLOWED = ['Dei sconvolge', 'dei stessi', 'I stese'];

const wrongArticles = (text: string) => [...asShown(text).matchAll(WRONG)].map(match => match[0]).filter(hit => !ALLOWED.includes(hit));

/** Stringhe italiane di un JSON: i campi `en` (testo inglese di confronto) e le chiavi (nomi inglesi) non si leggono. */
function jsonStrings(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    if (!value || typeof value !== 'object') return [];
    return Object.entries(value).filter(([key]) => key !== 'en' && key !== 'name' && key !== 'id').flatMap(([, entry]) => jsonStrings(entry));
}

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = resolve(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });
}

/** JSON italiani, dizionario dell'interfaccia e i `.ts` di `data` e `utils` (con le cartelle `…It`), dove stanno i testi italiani scritti a mano. */
function italianFiles(): string[] {
    const topLevel = (dir: string) => readdirSync(resolve(SRC, dir)).filter(file => file.endsWith('.ts')).map(file => resolve(SRC, dir, file));
    return [
        ...walk(resolve(SRC, 'data/i18n')).filter(file => file.endsWith('.json')),
        resolve(SRC, 'i18n/it.ts'),
        ...topLevel('data'),
        ...topLevel('utils'),
        ...readdirSync(resolve(SRC, 'data'), { withFileTypes: true }).filter(entry => entry.isDirectory() && /It(Parts)?$/.test(entry.name))
            .flatMap(entry => walk(resolve(SRC, 'data', entry.name))),
    ].filter(file => !file.endsWith('.test.ts'));
}

const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('articoli davanti a s impura, z, gn, ps, x', () => {
    it('la scansione riconosce l\'errore anche dietro un rimando senza etichetta', () => {
        expect(wrongArticles('Puoi tentare un @UUID[Compendium.pf2e.actionspf2e.Item.Trip].')).toEqual(['un Sgambettare']);
        expect(wrongArticles('con i gnomi e dei <em>psicopompi</em>')).toEqual(['i gnomi', 'dei <em>psicopompi']);
        expect(wrongArticles('Puoi tentare uno Sgambettare con gli gnomi; uso/i speso/i')).toEqual([]);
    });

    it('nessun testo italiano ha l\'articolo sbagliato', () => {
        const offenders = italianFiles().flatMap(file => {
            const source = readFileSync(file, 'utf8');
            const texts = file.endsWith('.json') ? jsonStrings(JSON.parse(source)) : [withoutComments(source)];
            return texts.flatMap(wrongArticles).map(hit => `${relative(SRC, file)}: ${hit}`);
        });
        expect(offenders).toEqual([]);
    });
});
