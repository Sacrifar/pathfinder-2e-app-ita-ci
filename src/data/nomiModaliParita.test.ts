/**
 * Guardia (lotto N2): i nameIt scritti a mano nei moduli dei modali (Lezioni della Strega, ikon e epiteti dell'Esemplare, apparizioni
 * dell'Animista, tesi arcane del Mago) coincidono con il nome del privilegio in classFeatureNamesIt (un solo nome per la stessa cosa).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getBackgrounds } from './backgrounds';
import { getClassFeatureNameIt } from './classFeatureNamesIt';
import { getContentNameIt, heritageTranslations } from './translations';
import { loadContentTranslations } from './i18n';
import { INNATE_SPELL_SOURCES } from './innateSpellSources';
import { WITCH_LESSONS } from '../utils/witchLessons';
import { EXEMPLAR_IKONS } from '../utils/exemplarIkons';
import { EXEMPLAR_EPITHETS } from '../utils/exemplarEpithets';
import { ANIMIST_APPARITIONS } from '../utils/animistApparitions';
import { ORACLE_MYSTERIES } from '../utils/oracleMystery';
import { WITCH_PATRONS } from '../utils/witchPatron';
import { EIDOLON_TYPES } from '../utils/summonerEidolon';
import { CLASS_SPECIALIZATIONS_BY_NAME } from './classSpecializations';
import { WIZARD_ARCANE_THESES } from '../utils/wizardArcaneThesis';

type Voce = { name: string; nameIt?: string };
/** Nomi dei moduli scritti diversamente dal nome del privilegio (stessa cosa, chiave EN del privilegio a destra). */
const ALIAS_EN: Record<string, string> = { 'Lesson of the Elements': 'Lesson of Elements' };

function disallineati(voci: Voce[]): string[] {
    const out: string[] = [];
    for (const v of voci) {
        const nome = ALIAS_EN[v.name] ?? v.name;
        const atteso = getClassFeatureNameIt(nome);
        // un nameIt assente non è un disallineamento: la voce ricade sul nome del privilegio
        if (atteso !== undefined && v.nameIt && atteso !== v.nameIt) out.push(`${v.name}: modulo «${v.nameIt}» ≠ privilegio «${atteso}»`);
    }
    return out;
}

describe('nomi dei moduli dei modali = nomi dei privilegi (classFeatureNamesIt)', () => {
    it('Lezioni della Strega', () => { expect(disallineati(Object.values(WITCH_LESSONS))).toEqual([]); });
    it('Ikon dell\'Esemplare', () => { expect(disallineati(EXEMPLAR_IKONS)).toEqual([]); });
    it('Epiteti dell\'Esemplare', () => { expect(disallineati(EXEMPLAR_EPITHETS)).toEqual([]); });
    it('Apparizioni dell\'Animista', () => { expect(disallineati(ANIMIST_APPARITIONS)).toEqual([]); });
    it('Misteri dell\'Oracolo', () => { expect(disallineati(Object.values(ORACLE_MYSTERIES))).toEqual([]); });
    it('Misteri dell\'Oracolo: la descrizione italiana nomina la maledizione con il nome del privilegio, senza l\'inglese tra parentesi', () => {
        let trovati = 0;
        for (const m of Object.values(ORACLE_MYSTERIES)) {
            const spec = Object.values(CLASS_SPECIALIZATIONS_BY_NAME).flat().flatMap(s => s.options).find(o => o.name === m.name && (o as { className?: string }).className === 'Oracle') as { descriptionIt?: string } | undefined;
            const curseIt = getClassFeatureNameIt(m.curse);
            expect(curseIt, m.curse).toBeTruthy();
            if (spec?.descriptionIt) {
                trovati++;
                expect(spec.descriptionIt, m.name).toContain(curseIt!);
                expect(spec.descriptionIt, m.name).not.toMatch(/\([A-Z][A-Za-z' -]+\)\./);
            }
        }
        expect(trovati).toBe(11);
    });
    it('i componenti non hanno «familiare» (compagno) nelle stringhe italiane: «famiglio» (il caso dei ternari, che la scansione del glossario non vede)', () => {
        const radice = join(__dirname, '..', 'components');
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = join(cartella, e.name);
            return e.isDirectory() ? cammina(p) : /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
        });
        const files = cammina(radice);
        expect(files.length).toBeGreaterThan(100);
        const trovati = files.filter(f => /\bfamiliar[ei]\b/i.test(readFileSync(f, 'utf8'))).map(f => f.slice(radice.length + 1));
        expect(trovati).toEqual([]);
    });
    it('Patroni della Strega (e le loro lezioni)', () => {
        expect(disallineati([...Object.values(WITCH_PATRONS), ...Object.values(WITCH_PATRONS).map(p => p.lesson as Voce)])).toEqual([]);
    });
    it('Eidolon dell\'Evocatore', () => { expect(disallineati(Object.values(EIDOLON_TYPES))).toEqual([]); });
    it('Opzioni delle specializzazioni di classe', () => {
        const opzioni = Object.values(CLASS_SPECIALIZATIONS_BY_NAME).flat().flatMap(s => [s, ...(s.options as Voce[])]) as Voce[];
        expect(disallineati(opzioni)).toEqual([]);
    });
    it('Tesi arcane del Mago', () => { expect(disallineati(Object.values(WIZARD_ARCANE_THESES))).toEqual([]); });
});

// QA n270: il registro scrive il nome della fonte («Misteri delle Spell Kitsune») che la scheda mostra accanto all'incantesimo innato
describe('nomi del registro degli incantesimi innati = nomi di talenti ed eredità', () => {
    it('un nome che esiste già altrove si scrive uguale', async () => {
        await loadContentTranslations();
        let confrontati = 0;
        const diversi: string[] = [];
        for (const s of Object.values(INNATE_SPELL_SOURCES)) {
            const atteso = getContentNameIt('feat', s.name) ?? heritageTranslations[s.name]?.nameIt;
            if (!atteso || !s.nameIt) continue;
            confrontati++;
            if (atteso !== s.nameIt) diversi.push(`${s.name}: registro «${s.nameIt}» ≠ «${atteso}»`);
        }
        expect(confrontati).toBeGreaterThan(25);
        expect(diversi).toEqual([]);
    });
});

/**
 * Correttivo del lotto 3a dei nomi: le tabelle interne (`name: '…', nameIt: '…'` in src/utils e src/data) ripetono nomi di talenti, incantesimi e
 * azioni e a schermo vincono sul catalogo. Un nome inglese che il catalogo conosce va scritto con lo stesso nome italiano.
 */
describe('nomi delle tabelle interne = nomi del catalogo', () => {
    /** Stesso nome inglese, cosa diversa: file → nomi inglesi. */
    const OMONIMI: Record<string, string[]> = {
        'armorRunes.ts': ['Ready'], // runa, non l'azione
        'classSpecializations.ts': ['Blight'], // mistero dell'Oracolo, non l'incantesimo
        'oracleMystery.ts': ['Blight'],
        'pets.ts': ['Wrecker'], // specializzazione del compagno animale
        'pf2e-loader.ts': ['Forager'], // capacità del famiglio, non il talento
        'shieldRunes.ts': ['Energy Absorption'], // runa, non l'incantesimo
        'clericDomainSystem.ts': ['Travel'], // dominio, non l'azione
        'monkStances.ts': ['Wolf Fang', 'Dragon Breath'], // Colpi delle posizioni
        'grantedUnarmedStrikes.ts': ['Claw Stance', 'Talon Stance'], // «Posizione» come vuole il glossario: è il catalogo delle azioni a dire «Postura»
    };
    const STRINGA = `(?:'((?:[^'\\\\\\n]|\\\\.)*)'|"((?:[^"\\\\\\n]|\\\\.)*)")`;
    const COPPIA = new RegExp(`\\bname(?:En)?:\\s*${STRINGA},\\s*nameIt:\\s*${STRINGA}`, 'g');
    const pulita = (s: string) => s.replace(/\\(.)/g, '$1');

    it('i background: la tabella di backgrounds.ts vince sul catalogo e deve dire lo stesso nome', async () => {
        await loadContentTranslations();
        const conNome = getBackgrounds().filter(b => b.nameIt && getContentNameIt('background', b.name));
        expect(conNome.length).toBeGreaterThan(300);
        expect(conNome.filter(b => b.nameIt !== getContentNameIt('background', b.name)).map(b => `${b.name}: «${b.nameIt}»`)).toEqual([]);
    });

    it('nessuna tabella chiama la stessa cosa con un altro nome', async () => {
        await loadContentTranslations();
        let confrontati = 0;
        const diversi: string[] = [];
        for (const cartella of [__dirname, join(__dirname, '..', 'utils')]) {
            for (const file of readdirSync(cartella).filter(f => /\.ts$/.test(f) && !/\.test\.ts$/.test(f))) {
                for (const m of readFileSync(join(cartella, file), 'utf8').matchAll(COPPIA)) {
                    const en = pulita(m[1] ?? m[2]);
                    const it = pulita(m[3] ?? m[4]);
                    const catalogo = (['feat', 'spell', 'action'] as const).map(c => getContentNameIt(c, en)).filter(Boolean);
                    if (!catalogo.length || OMONIMI[file]?.includes(en)) continue;
                    confrontati++;
                    if (!catalogo.includes(it)) diversi.push(`${file}: ${en} «${it}» ≠ «${catalogo.join('» / «')}»`);
                }
            }
        }
        expect(confrontati).toBeGreaterThan(300);
        expect(diversi).toEqual([]);
    });
});
