/** File sorgente scansionati dagli audit sugli id di talento (featSlugUnknown, featSlugConstants, featSlugClassFeature): src/utils, src/data, src/components, src/pages, src/hooks e src/services (.ts e .tsx), test esclusi. */
import fs from 'node:fs';
import path from 'node:path';
import type { ClassFeatureRef } from './featSlugConstantsLib';

export const SRC = path.resolve(__dirname, '..');
/** Logica di gioco (dove stanno i rilevatori) e, dal lotto sf2-audit-componenti, anche l'interfaccia (componenti, pagine, hook, servizi). */
export const CODE_ROOTS = ['utils', 'data'];
export const UI_ROOTS = ['components', 'pages', 'hooks', 'services'];
export const ROOTS = [...CODE_ROOTS, ...UI_ROOTS];
/** Dati e codice legacy dentro src/data che non sono rilevatori (come featSlugUnknown). */
export const SKIP_DIRS = new Set(['pf2e', 'generated', 'i18n', 'module', 'scripts', 'util', 'custom-items',
    // Helper di test (`withArchetypeFeats`, le fixture QA): costruiscono personaggi di prova con gli slug dei talenti, non sono rilevatori; come i `*.test.ts`, gia' esclusi
    '__fixtures__']);

export function listSources(dir: string): string[] {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) out.push(...listSources(full));
        } else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec|generated)\.tsx?$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) out.push(full);
    }
    return out;
}

/** Slug di un privilegio dal nome, come il loader dei talenti (pf2e-loader.ts): minuscolo, spazi → trattini, parentesi tolte; l'apostrofo resta. */
export const classFeatureSlug = (name: string): string => name.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');

export interface ClassFeatureRefs { byId: Map<string, ClassFeatureRef>; bySlug: Map<string, ClassFeatureRef> }

/**
 * I privilegi di classe come li carica l'app (src/data/classFeatures.ts: `class-features/**\/*.json`, quindi anche le sottocartelle magus, summoner,
 * thaumaturge, necromancer, runesmith, animist, bard, mythic-callings…): `_id`, nome, classi (tratti), slug dal NOME (non dal nome del file: i file
 * perdono l'apostrofo, `thiefs-calling.json` e' «Thief's Calling»). Ignora `_folders.json` e i file senza `_id`.
 */
export function loadClassFeatureRefs(): ClassFeatureRefs {
    const byId = new Map<string, ClassFeatureRef>();
    const bySlug = new Map<string, ClassFeatureRef>();
    const walk = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) { walk(full); continue; }
            if (!entry.name.endsWith('.json') || entry.name.startsWith('_')) continue;
            const j = JSON.parse(fs.readFileSync(full, 'utf8')) as { _id?: string; name?: string; system?: { traits?: { value?: string[] } } };
            if (!j._id || !j.name) continue;
            const ref: ClassFeatureRef = { id: j._id, slug: classFeatureSlug(j.name), name: j.name, classes: j.system?.traits?.value ?? [] };
            byId.set(ref.id, ref);
            if (!bySlug.has(ref.slug)) bySlug.set(ref.slug, ref);
        }
    };
    walk(path.join(SRC, 'data', 'pf2e', 'class-features'));
    return { byId, bySlug };
}

/** Tutti i sorgenti scansionati: percorso relativo a src (con `/`) e testo. */
export function readSources(): Array<{ rel: string; source: string }> {
    const out: Array<{ rel: string; source: string }> = [];
    for (const root of ROOTS) {
        for (const file of listSources(path.join(SRC, root))) {
            out.push({ rel: path.relative(SRC, file).split(path.sep).join('/'), source: fs.readFileSync(file, 'utf8') });
        }
    }
    return out;
}
