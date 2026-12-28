import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { getGameData } from '../data/gameDataStore';
import { flattenStrings, listItalianJsonFiles, readJsonFile, stripMarkup, type ItalianString } from './glossarioLib';
import { it as itDict } from './it';
import { en as enDict } from './en';

/**
 * Counteract = «contrastare» (docs/GLOSSARIO-IT.md, lotto 3b, decisione dell'utente 2026-12-22: nomi dei manuali italiani).
 * Fino al lotto 3b era «controbilanciare»: il file tiene il nome di allora, le regole sono rovesciate.
 * 1. Un testo italiano con «controbilanci…» il cui inglese contiene «counteract» è un residuo della vecchia resa. L'inglese si abbina
 *    per `_id` Foundry (chiavi `descriptions/<_id>` dei `*.it.json`), per chiave (it.ts ↔ en.ts) e, nei moduli di codice, per vicinanza
 *    (la stringa inglese subito prima della chiave `*It`). Le voci miste stanno nella lista chiusa ECCEZIONI con il numero esatto.
 * 2. Dove la descrizione inglese dice «counteract» quella italiana deve dire «contrast…»: altrimenti la regola è resa con un'altra parola
 *    («annullare», «neutralizzare») o manca. Le voci da sistemare in un altro lotto stanno in SENZA_CONTRASTO.
 * 3. Il nome della prova e dei suoi numeri è «prova / modificatore / grado / livello di contrasto», mai «… di contrastare» né «rango di …».
 *    La regola 3 legge anche i testi delle creature (`creatures-*`); le regole 1 e 2 no.
 */

const RE_VECCHIA = /\bcontrobilanc[a-zàèéìòù]*/gi;
const RE_CONTRAST = /\bcontrast[a-zàèéìòù]*/i;
const RE_COUNTERACT = /counteract/i;
// «tentativo di contrastare <oggetto>» e «la CD per contrastare questi effetti» restano verbi: solo i nomi dei numeri della prova («in grado di» non è un nome).
// «tiro di contrasto» è sbagliato perché è una prova.
const RE_NOME_PROVA = new RegExp([
    String.raw`\b(?:prov[ae]|modificator[ei]|gradi|livell[oi]|(?<!\bin\s)grado)\s+di\s+(?:contrastare|controbilanc[a-zàèéìòù]*)`,
    String.raw`\brang(?:o|hi)\s+(?:di|per)\s+(?:contrast|controbilanc)[a-zàèéìòù]*`,
    String.raw`\b(?:modificator[ei]|grad[oi])\s+per\s+contrastare`,
    String.raw`\bun\s+contrastare`,
    String.raw`\btir[oi]\s+di\s+contrasto`,
    String.raw`\bai\s+fini\s+del\s+contrastare`,
].join('|'), 'gi');

/** Testo visibile: senza tag e tiri inline (`[[/r 1d20+11 #Counteract]]`); l'etichetta dei collegamenti (`@UUID[…]{testo}`) resta, si legge a schermo. */
const visibile = (t: string) => stripMarkup(t.replace(/\[\[[^\]]*\]\]/g, ' ').replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, ' $1 '));
const conta = (t: string) => (visibile(t).match(RE_VECCHIA) ?? []).length;

/** «controbilanci…» che non traduce «counteract», accanto a un «counteract» già reso. Lista CHIUSA, numero esatto. */
const ECCEZIONI: Record<string, { n: number; motivo: string }> = {
};

/** Descrizioni in cui l'inglese dice «counteract» e l'italiano non dice «contrast…». Lista CHIUSA. */
const SENZA_CONTRASTO: Record<string, string> = {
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

/** Voci con «controbilanci…» oltre il numero ammesso, quando l'inglese dice «counteract». */
const residui = (coppie: Coppia[]): string[] => coppie
    .filter((c) => RE_COUNTERACT.test(c.en) && conta(c.it) > (ECCEZIONI[`${c.file}#${c.key}`]?.n ?? 0))
    .map((c) => `${c.file}#${c.key} (${conta(c.it)}): ${(visibile(c.it).match(RE_VECCHIA) ?? []).join(', ')}`);

/** Descrizioni con «counteract» nella frase inglese (non solo in un collegamento o in un tiro) e nessun «contrast…» in italiano. */
const senzaContrasto = (coppie: Coppia[]): string[] => coppie
    .filter((c) => /^descriptions\//.test(c.key) && RE_COUNTERACT.test(visibile(c.en)) && !RE_CONTRAST.test(visibile(c.it)))
    .map((c) => `${c.file}#${c.key}`);

describe('counteract = «contrastare» (funzioni)', () => {
    const prova = (itText: string, en: string): Coppia[] => [{ file: 'prova.it.json', key: 'descriptions/PROVA', it: itText, en }];

    it('un «controbilanciare» accanto a un «counteract» inglese è un residuo, il senso comune no', () => {
        expect(residui(prova('Tenti di controbilanciare l\'incantesimo.', 'You attempt to counteract the spell.'))).toHaveLength(1);
        expect(residui(prova('con un modificatore di controbilanciamento di [[/r 1d20+11 #Counteract]]{+11}', 'a counteract modifier of [[/r 1d20+11 #Counteract]]{+11}'))).toHaveLength(1);
        expect(residui(prova('Tenti di contrastare l\'incantesimo.', 'You attempt to counteract the spell.'))).toEqual([]);
        expect(residui(prova('controbilanciando il peso', 'counterbalancing the weight'))).toEqual([]);
        expect(residui(prova('i [[/r 1d20 #Counteract]] contro', 'nothing'))).toEqual([]);
    });

    it('un «counteract» reso con un\'altra parola si vede, un tiro inline inglese no', () => {
        expect(senzaContrasto(prova('Tenti di annullare l\'incantesimo.', 'You attempt to counteract the spell.'))).toHaveLength(1);
        expect(senzaContrasto(prova('Fai una prova di contrasto.', 'Attempt a counteract check.'))).toEqual([]);
        expect(senzaContrasto(prova('Tira [[/r 1d20+11 #Counteract]]{+11}.', 'Roll [[/r 1d20+11 #Counteract]]{+11}.'))).toEqual([]);
    });

    it('«prova di contrastare», «rango di contrasto» e le forme con «controbilanci…» sono vietati, «prova di contrasto» no', () => {
        const trova = (t: string) => visibile(t).match(RE_NOME_PROVA) ?? [];
        for (const sbagliato of [
            'la tua prova di contrastare', 'alle prove di contrastare', 'un modificatore di controbilanciamento di +11', 'Grado di contrastare della runa',
            'il rango di contrasto è 4', 'una prova di @UUID[Compendium.pf2e.actionspf2e.Item.Counteract]{controbilanciamento}',
            'il modificatore per contrastare è +8', 'Il tuo grado per contrastare è pari a metà del tuo livello', 'usando un contrastare di 4° grado',
            'al suo tiro di contrasto', 'Ai fini del contrastare questo effetto',
        ]) expect(trova(sbagliato), sbagliato).toHaveLength(1);
        for (const giusto of [
            'la prova di contrasto, il grado di contrasto; tenta di contrastare', 'sei in grado di contrastare la magia; il tentativo di contrastare l\'effetto',
            'la CD per contrastare questi effetti è 18; ai fini del contrasto; usando un grado di contrasto di 4°',
        ]) expect(trova(giusto), giusto).toEqual([]);
    });

    it('l\'etichetta di un collegamento conta come testo, il bersaglio no', () => {
        expect(conta('puoi @UUID[Compendium.pf2e.actionspf2e.Item.Counteract]{controbilanciare} l\'effetto')).toBe(1);
        expect(conta('@UUID[Compendium.pf2e.equipment-srd.Item.Controbilanciare]{Occhiali}')).toBe(0);
    });
});

describe('counteract = «contrastare» nei testi attuali', () => {
    const coppie = [...coppieJson(), ...coppieDizionario(), ...coppieModuli()];

    it('la scansione legge davvero i dati (abbinamenti per _id, dizionario e moduli)', () => {
        expect(coppieJson().length).toBeGreaterThan(15000);
        expect(coppieJson().some((c) => c.file.endsWith('equipment.it.json'))).toBe(true);
        expect(coppieDizionario().filter((c) => c.en).length).toBeGreaterThan(3000);
        expect(coppieModuli().some((c) => c.file === 'src/utils/clericReminders.ts')).toBe(true);
        expect(coppieJson().filter((c) => RE_COUNTERACT.test(c.en) && RE_CONTRAST.test(c.it)).length).toBeGreaterThan(400);
    });

    it('nessun «controbilanci…» dove l\'inglese dice «counteract» (fuori dalle eccezioni, che sono ancora esatte)', () => {
        expect(residui(coppie)).toEqual([]);
        const perChiave = new Map(coppie.map((c) => [`${c.file}#${c.key}`, c]));
        const obsolete = Object.entries(ECCEZIONI)
            .filter(([k, e]) => { const c = perChiave.get(k); return !c || !RE_COUNTERACT.test(c.en) || conta(c.it) !== e.n; })
            .map(([k]) => k);
        expect(obsolete).toEqual([]);
    });

    it('dove la descrizione inglese dice «counteract» quella italiana dice «contrast…» (lista chiusa)', () => {
        expect(senzaContrasto(coppie).sort()).toEqual(Object.keys(SENZA_CONTRASTO).sort());
    });

    it('nessun «prova / modificatore / grado / livello di contrastare», «rango di contrasto» o «… di controbilanciamento»', () => {
        const testi: ItalianString[] = [
            // anche le creature (decisione del coordinatore 2026-12-04: il nome della prova vale anche lì)
            ...listItalianJsonFiles().flatMap((file) => flattenStrings(readJsonFile(file), file)),
            ...Object.entries(itDict).map(([key, text]) => ({ file: 'src/i18n/it.ts', key, text })),
            ...coppieModuli().map((c) => ({ file: c.file, key: c.key, text: c.it })),
        ];
        const trovati = testi.flatMap((s) => (visibile(s.text).match(RE_NOME_PROVA) ?? []).map((m) => `${s.file}#${s.key}: ${m}`));
        expect(trovati).toEqual([]);
    });

    // le mappe con chiave inglese (classFeatureDescriptionsIt, heritageDescriptionsIt, ritualTextsIt…) non hanno chiavi `*It`: testo grezzo dei moduli
    it('le stesse forme non stanno nel testo grezzo dei moduli di src/data, src/utils e src/components', () => {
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

/**
 * archfiend = «arcinefando», archdevil = «arcidiavolo» (docs/GLOSSARIO-IT.md). «Arcidiavolo» da solo è giusto in molti testi, quindi non può stare in
 * glossario-vietati.json: si guarda qui, dove l'italiano è già abbinato all'inglese. Le voci che dicono anche archdevil non si controllano.
 */
describe('archfiend = «arcinefando»', () => {
    const sbagliate = (coppie: Coppia[]): string[] => coppie
        .filter((c) => /archfiend/i.test(visibile(c.en)) && !/archdevil/i.test(visibile(c.en)) && /arcidiavol/i.test(visibile(c.it)))
        .map((c) => `${c.file}#${c.key}`);
    const prova = (itText: string, en: string): Coppia[] => [{ file: 'prova.it.json', key: 'descriptions/PROVA', it: itText, en }];

    it('«arcidiavolo» è un errore solo dove l\'inglese dice archfiend', () => {
        expect(sbagliate(prova('sei diventato un vero arcidiavolo', 'become a true archfiend'))).toHaveLength(1);
        expect(sbagliate(prova('sei diventato un vero arcinefando', 'become a true archfiend'))).toEqual([]);
        expect(sbagliate(prova('adoravi un potente arcidiavolo', 'worshipped a powerful archdevil'))).toEqual([]);
        expect(sbagliate(prova('un arcidiavolo che diventa arcinefando', 'an archdevil who becomes an archfiend'))).toEqual([]);
    });

    it('nessun testo attuale dice «arcidiavolo» per archfiend', () => {
        const coppie = [...coppieJson(), ...coppieDizionario()];
        expect(coppie.filter((c) => /archfiend/i.test(visibile(c.en))).length).toBeGreaterThanOrEqual(2);
        expect(sbagliate(coppie)).toEqual([]);
    });
});
