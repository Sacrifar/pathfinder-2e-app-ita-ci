import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { getGameData } from '../data/gameDataStore';
import { flattenStrings, listItalianJsonFiles, readJsonFile, stripMarkup, type ItalianString } from './glossarioLib';
import { it as itDict } from './it';
import { en as enDict } from './en';

/**
 * Counteract = «controbilanciare» (docs/GLOSSARIO-IT.md, decisione 2026-11-16; report docs/report/controbilanciare.md).
 * 1. Un testo italiano con «contrast…» il cui inglese contiene «counteract» è un residuo della vecchia resa: va portato a
 *    «controbilanciare». L'inglese si abbina per `_id` Foundry (chiavi `descriptions/<_id>` dei `*.it.json`), per chiave (it.ts ↔ en.ts)
 *    e, nei moduli di codice, per vicinanza (la stringa inglese subito prima della chiave `*It`).
 *    I «contrast…» che traducono «counter» (Controincantesimo, «Attivazione—Contrasta») o un senso comune («disegni contrastanti»)
 *    restano: dove convivono con un «counteract» nella stessa voce stanno nella lista chiusa ECCEZIONI con il numero esatto.
 * 2. Il nome della prova e dei suoi numeri è «prova / modificatore / rango / livello di controbilanciamento», mai «… di controbilanciare»
 *    né «… di contrasto». La regola 2 legge anche i testi delle creature (`creatures-*`); la regola 1 no (lotti a parte).
 */

const RE_CONTRAST = /\bcontrast[a-zàèéìòù]*/gi;
const RE_COUNTERACT = /counteract/i;
// «tentativo di controbilanciare <oggetto>» resta un verbo: solo i nomi dei numeri della prova («in grado di» non è un nome)
// Altre forme sbagliate del nome (revisione della PR #476): «modificatore/rango per controbilanciare», «un controbilanciare di 4° rango»,
// «tiro di controbilanciamento» (è una prova), «ai fini del controbilanciare». «la CD per controbilanciare questi effetti» resta: è un verbo.
const RE_NOME_PROVA = new RegExp([
    String.raw`\b(?:prov[ae]|modificator[ei]|rang(?:o|hi)|livell[oi]|(?<!\bin\s)grado)\s+di\s+(?:controbilanciare|contrast[a-zàèéìòù]*)`,
    String.raw`\b(?:modificator[ei]|rang(?:o|hi))\s+per\s+controbilanciare`,
    String.raw`\bun\s+controbilanciare`,
    String.raw`\btir[oi]\s+di\s+controbilanciamento`,
    String.raw`\bai\s+fini\s+del\s+controbilanciare`,
].join('|'), 'gi');

/** Testo visibile: senza tag e tiri inline (`[[/r 1d20+11 #Counteract]]`); l'etichetta dei collegamenti (`@UUID[…]{testo}`) resta, si legge a schermo. */
const visibile = (t: string) => stripMarkup(t.replace(/\[\[[^\]]*\]\]/g, ' ').replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, ' $1 '));
const conta = (t: string) => (visibile(t).match(RE_CONTRAST) ?? []).length;

/** Voci miste: «contrast…» che traduce «counter» o ha senso comune, accanto a un «counteract» già reso. Lista CHIUSA, numero esatto. */
const ECCEZIONI: Record<string, { n: number; motivo: string }> = {
    'src/data/i18n/backgrounds.it.json#descriptions/TaIF4CqKl8ffT3Lo': { n: 1, motivo: 'Blight Survivor: «contrastare la corruzione demoniaca» = senso comune (EN «combat»)' },
    'src/data/i18n/equipment.it.json#descriptions/dvHvLFTbjnsE0xoN': { n: 2, motivo: 'Countering Charm: «ciondoli contrastanti» (nome dell\'oggetto, «countering charms») e «Attivazione—Contrasta» (EN «Activate—Counter»)' },
    'src/data/i18n/equipment.it.json#descriptions/cBKrXbxM02MlycpV': { n: 1, motivo: 'Ring of Counterspells: «disegni geometrici contrastanti» = senso comune' },
    'src/data/i18n/feats.it.json#descriptions/EpBG4CFMNSZQx7vI': { n: 1, motivo: 'Counterspell (Prepared): «per contrastare il lancio» traduce «to counter the … casting»' },
    'src/data/i18n/feats.it.json#descriptions/H5uZqYVClk3s62ce': { n: 1, motivo: 'Remediate: «contrastare forze opposte» traduce «counterbalance opposing forces»' },
    'src/data/i18n/feats.it.json#descriptions/deoHKUzpzT7iwWhL': { n: 2, motivo: 'Counterspell (Spontaneous): «per contrastarlo» / «per contrastare il lancio» traducono «to counter»' },
    'src/data/i18n/feats.it.json#descriptions/QKC9iiR4Epj1Lyc7': { n: 1, motivo: 'Counter Thought: «per contrastare il lancio» traduce «to counter the … casting»' },
    'src/data/i18n/feats.it.json#descriptions/pCVegyXxNibF4ulp': { n: 1, motivo: 'Elaborate Flourish: «identificare o contrastare» traduce «identify or counter»' },
    'src/data/i18n/feats.it.json#descriptions/EDdJFwarNIJIkP2E': { n: 2, motivo: 'Master\'s Counterspell: «per contrastare il lancio» / «come contrastare con lo stesso incantesimo» traducono «to counter» / «countering»' },
    'src/data/i18n/feats.it.json#descriptions/7GGvKGwLiUGpAxxH': { n: 1, motivo: 'Mythic Counterspell: «Plachi e contrasti la magia» traduce «You quench and counter»' },
    'src/data/i18n/spells.it.json#descriptions/02J0rDTk37KN2sjt': { n: 1, motivo: 'Quench: «per contrastare qualsiasi incantesimo» (con Controincantesimo) traduce «to counter»' },
    'src/data/i18n/spells.it.json#descriptions/6P2fzrYkaiiptxlY': { n: 1, motivo: 'Awaken Curse: «gli effetti che la contrastano» traduce «disrupting effects»' },
};

const JSON_NON_CREATURE = () => listItalianJsonFiles().filter((f) => !/\/creatures-/.test(f));

/** `_id` Foundry -> descrizione inglese, per le categorie che hanno una traduzione per `_id`. */
const inglesePerId = (): Map<string, string> => {
    const dati = getGameData('glossarioControbilanciare.test');
    const out = new Map<string, string>();
    for (const cat of ['equipment', 'actions', 'spells', 'feats', 'backgrounds'] as const) {
        for (const voce of Object.values(dati[cat] ?? {})) {
            const raw = voce.default as { _id?: string; system?: { description?: { value?: string } } };
            if (raw?._id) out.set(raw._id, raw.system?.description?.value ?? '');
        }
    }
    return out;
};

interface Coppia { file: string; key: string; it: string; en: string }

const coppieJson = (): Coppia[] => {
    const en = inglesePerId();
    const out: Coppia[] = [];
    for (const file of JSON_NON_CREATURE()) {
        for (const s of flattenStrings(readJsonFile(file), file)) {
            const id = s.key.split('/').find((p) => en.has(p));
            if (id) out.push({ file, key: s.key, it: s.text, en: en.get(id)! });
        }
    }
    return out;
};

const coppieDizionario = (): Coppia[] => Object.entries(itDict)
    .map(([key, text]) => ({ file: 'src/i18n/it.ts', key, it: text, en: (enDict as Record<string, string>)[key] ?? '' }));

/** Moduli `.ts` di src/data e src/utils (fuori test, dati Foundry, generati, codice legacy): ogni chiave `xxxIt` con il testo dei 700 caratteri prima. */
const SALTA = new Set(['pf2e', 'generated', 'module', 'scripts', 'util', 'node_modules', '__fixtures__', '__reference__', 'i18n']);
const moduli = (): string[] => {
    const radice = join(__dirname, '..');
    const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap((e) => {
        const p = join(cartella, e.name);
        if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
        return /\.ts$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [p] : [];
    });
    return ['data', 'utils'].flatMap((c) => cammina(join(radice, c)));
};
const coppieModuli = (): Coppia[] => {
    const radice = join(__dirname, '..');
    // chiavi anche tra virgolette («"descriptionIt": "…"» di armorRunes.ts)
    const valore = /\b([A-Za-z]*It)["']?\s*:\s*(?:\(\)\s*=>\s*)?(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g;
    const out: Coppia[] = [];
    for (const f of moduli()) {
        const sorgente = readFileSync(f, 'utf8');
        for (const m of sorgente.matchAll(valore)) {
            const file = `src/${f.slice(radice.length + 1).replace(/\\/g, '/')}`;
            out.push({ file, key: `${m[1]}@${sorgente.slice(0, m.index).split('\n').length}`, it: m[2] ?? m[3] ?? m[4] ?? '', en: sorgente.slice(Math.max(0, m.index! - 700), m.index) });
        }
    }
    return out;
};

/** Voci con «contrast…» oltre il numero ammesso, quando l'inglese dice «counteract». */
const residui = (coppie: Coppia[]): string[] => coppie
    .filter((c) => RE_COUNTERACT.test(c.en) && conta(c.it) > (ECCEZIONI[`${c.file}#${c.key}`]?.n ?? 0))
    .map((c) => `${c.file}#${c.key} (${conta(c.it)}): ${(visibile(c.it).match(RE_CONTRAST) ?? []).join(', ')}`);

describe('counteract = «controbilanciare» (funzione)', () => {
    it('un «contrastare» accanto a un «counteract» inglese è un residuo, il senso comune no', () => {
        const prova = (itText: string, en: string) => residui([{ file: 'prova.it.json', key: 'descriptions/PROVA', it: itText, en }]);
        expect(prova('Tenti di contrastare l\'incantesimo.', 'You attempt to counteract the spell.')).toHaveLength(1);
        expect(prova('con un modificatore di contrasto di [[/r 1d20+11 #Counteract]]{+11}', 'a counteract modifier of [[/r 1d20+11 #Counteract]]{+11}')).toHaveLength(1);
        expect(prova('Tenti di controbilanciare l\'incantesimo.', 'You attempt to counteract the spell.')).toEqual([]);
        expect(prova('disegni geometrici contrastanti', 'two contrasting geometric designs')).toEqual([]);
        expect(prova('i [[/r 1d20 #Counteract]] contro', 'nothing')).toEqual([]);
    });

    it('«prova di controbilanciare» e «modificatore di contrasto» sono vietati, «prova di controbilanciamento» no', () => {
        const trova = (t: string) => visibile(t).match(RE_NOME_PROVA) ?? [];
        expect(trova('la tua prova di controbilanciare')).toHaveLength(1);
        expect(trova('alle prove di controbilanciare')).toHaveLength(1);
        expect(trova('un modificatore di contrasto di +11')).toHaveLength(1);
        expect(trova('Rango di controbilanciare della runa')).toHaveLength(1);
        expect(trova('la prova di controbilanciamento, il rango di controbilanciamento; tenta di controbilanciare')).toEqual([]);
        expect(trova('sei in grado di controbilanciare la magia; il tentativo di controbilanciare l\'effetto')).toEqual([]);
        expect(trova('una prova di @UUID[Compendium.pf2e.actionspf2e.Item.Counteract]{contrasto}')).toHaveLength(1);
    });

    it('«modificatore per controbilanciare», «un controbilanciare», «tiro di controbilanciamento», «ai fini del controbilanciare» sono vietati', () => {
        const trova = (t: string) => visibile(t).match(RE_NOME_PROVA) ?? [];
        expect(trova('il modificatore per controbilanciare è +8')).toHaveLength(1);
        expect(trova('Il tuo rango per controbilanciare è pari a metà del tuo livello')).toHaveLength(1);
        expect(trova('usando un controbilanciare di 4° rango')).toHaveLength(1);
        expect(trova('al suo tiro di controbilanciamento')).toHaveLength(1);
        expect(trova('Ai fini del controbilanciare questo effetto')).toHaveLength(1);
        expect(trova('la CD per controbilanciare questi effetti è 18; ai fini del controbilanciamento; usando un rango di controbilanciamento di 4°')).toEqual([]);
    });

    it('l\'etichetta di un collegamento conta come testo: «{contrastare}» accanto a «counteract» è un residuo', () => {
        expect(conta('puoi @UUID[Compendium.pf2e.actionspf2e.Item.Counteract]{contrastare} l\'effetto')).toBe(1);
        expect(conta('@UUID[Compendium.pf2e.equipment-srd.Item.High-contrast Goggles]{Occhiali}')).toBe(0);
    });
});

describe('counteract = «controbilanciare» nei testi attuali', () => {
    const coppie = [...coppieJson(), ...coppieDizionario(), ...coppieModuli()];

    it('la scansione legge davvero i dati (abbinamenti per _id, dizionario e moduli)', () => {
        expect(coppieJson().length).toBeGreaterThan(15000);
        expect(coppieJson().some((c) => c.file.endsWith('equipment.it.json'))).toBe(true);
        expect(coppieDizionario().filter((c) => c.en).length).toBeGreaterThan(3000);
        expect(coppieModuli().some((c) => c.file === 'src/utils/clericReminders.ts')).toBe(true);
    });

    it('nessun «contrast…» dove l\'inglese dice «counteract» (fuori dalle eccezioni)', () => {
        expect(residui(coppie)).toEqual([]);
    });

    it('le eccezioni sono ancora esatte (numero di «contrast…» e «counteract» inglese presenti)', () => {
        const perChiave = new Map(coppie.map((c) => [`${c.file}#${c.key}`, c]));
        const obsolete = Object.entries(ECCEZIONI)
            .filter(([k, e]) => { const c = perChiave.get(k); return !c || !RE_COUNTERACT.test(c.en) || conta(c.it) !== e.n; })
            .map(([k]) => k);
        expect(obsolete).toEqual([]);
    });

    it('nessun «prova / modificatore / rango / livello di controbilanciare» o «… di contrasto»', () => {
        const testi: ItalianString[] = [
            // anche le creature (decisione del coordinatore 2026-12-04: «prova di controbilanciamento» anche lì)
            ...listItalianJsonFiles().flatMap((file) => flattenStrings(readJsonFile(file), file)),
            ...Object.entries(itDict).map(([key, text]) => ({ file: 'src/i18n/it.ts', key, text })),
            ...coppieModuli().map((c) => ({ file: c.file, key: c.key, text: c.it })),
        ];
        const trovati = testi.flatMap((s) => (visibile(s.text).match(RE_NOME_PROVA) ?? []).map((m) => `${s.file}#${s.key}: ${m}`));
        expect(trovati).toEqual([]);
    });

    // le mappe con chiave inglese (classFeatureDescriptionsIt, heritageDescriptionsIt, ritualTextsIt…) non hanno chiavi `*It`: testo grezzo dei moduli
    it('nessun «prova / modificatore / rango di controbilanciare» nel testo grezzo dei moduli di src/data, src/utils e src/components', () => {
        const radice = join(__dirname, '..');
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap((e) => {
            const p = join(cartella, e.name);
            if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
            return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
        });
        const file = ['data', 'utils', 'components', 'pages'].flatMap((c) => cammina(join(radice, c)));
        expect(file.some((f) => /classFeatureDescriptionsIt[\\/]/.test(f))).toBe(true);
        const trovati = file.flatMap((f) => (readFileSync(f, 'utf8').match(RE_NOME_PROVA) ?? []).map((m) => `${f.slice(radice.length + 1)}: ${m}`));
        expect(trovati).toEqual([]);
    });
});
