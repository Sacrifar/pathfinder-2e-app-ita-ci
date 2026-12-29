/**
 * Guardia dei lotti D1/D2: una voce che ha già il NOME italiano non può mostrare la description ancora in inglese.
 * Scansioni di sola lettura (stesse regole del censimento docs/report/censimento-nomi-en.md); i retaggi sono in un caso a parte:
 * - privilegi di classe (file grezzi di class-features) con nome IT e senza voce in CLASS_FEATURE_DESCRIPTIONS_IT;
 * - oggetti (equipaggiamento, armi, armature, scudi) con nome IT e senza description IT nei file bulk;
 * - azioni con nome IT e senza description IT nei file bulk.
 * Le liste `ANCORA_IN_INGLESE_*` sono CHIUSE e per regola possono solo ACCORCIARSI (una voce esce dalla lista quando
 * viene tradotta). Unica eccezione per allungarle: una voce che ha ricevuto il nome italiano nel lotto N2 e la cui description
 * resta da tradurre; va aggiunta con il commento «nome lotto N2, descrizione da tradurre» (mai per far tornare verde senza tradurre).
 * Qualunque altra voce nuova (per esempio dopo un aggiornamento dei dati) va tradotta subito, non aggiunta alla lista.
 * Storia: il lotto D1 ha tradotto 127 privilegi, 89 oggetti e 2 azioni; il lotto D2 i privilegi che il lotto N2 aveva messo in lista.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import featsIt from './feats.it.json';
import spellsIt from './spells.it.json';
import actionsIt from './actions.it.json';
import equipmentIt from './equipment.it.json';
import combatIt from './equipment-combat.it.json';
import { heritageDescriptionsIt } from '../heritageDescriptionsIt';
import { getClassFeatureByName, loadClassFeatures } from '../classFeatures';
import { resolveEmbeds } from '../../utils/embedResolver';
import { getIkonById } from '../../utils/exemplarIkons';
import { getAllWitchPatrons } from '../../utils/witchPatron';
import { getAllWitchLessons } from '../../utils/witchLessons';
import { getClassFeatureNameIt } from '../classFeatureNamesIt';
import { CLASS_FEATURE_DESCRIPTIONS_IT } from '../classFeatureDescriptionsIt';
import { getActions, getArmor, getGear, getShields, getWeapons } from '../pf2e-loader';
import { actionNameTranslations, classTranslations, getContentNameIt } from '../translations';

/** Nomi EN dei privilegi di classe con nome italiano la cui description resta in inglese. Solo accorciabile (eccezione: «nome lotto N2, descrizione da tradurre»). */
const ANCORA_IN_INGLESE_PRIVILEGI: readonly string[] = [];
/** Id Foundry (o slug) degli oggetti con nome italiano la cui description resta in inglese. Solo accorciabile (eccezione: «nome lotto N2, descrizione da tradurre»). */
const ANCORA_IN_INGLESE_OGGETTI: readonly string[] = [];
/** Id Foundry delle azioni con nome italiano la cui description resta in inglese. Solo accorciabile (eccezione: «nome lotto N2, descrizione da tradurre»). */
const ANCORA_IN_INGLESE_AZIONI: readonly string[] = [];

interface Voce { id: string; rawId?: string; name: string; nameIt?: string; rawDescriptionIt?: string; descriptionIt?: string; rawDescription?: string; description?: string }

const haNomeItDiverso = (name: string, nameIt: string | undefined): boolean => !!nameIt && nameIt.toLowerCase() !== name.toLowerCase();
const testoEn = (v: Voce): string => v.rawDescription ?? v.description ?? '';

function senzaDescrizioneIt(lista: Voce[]): string[] {
    return lista
        .filter(v => haNomeItDiverso(v.name, v.nameIt) && !v.rawDescriptionIt && !v.descriptionIt && testoEn(v).length > 0)
        .map(v => v.rawId ?? v.id)
        .sort();
}

describe('descrizioni inglesi con nome già tradotto (lotti D1/D2)', () => {
    it('privilegi di classe: ogni nome tradotto ha la descrizione italiana', () => {
        const visti = new Set<string>();
        const senza: string[] = [];
        for (const f of loadClassFeatures().values()) {
            if (visti.has(f.name)) continue;
            visti.add(f.name);
            const nameIt = getClassFeatureNameIt(f.name) ?? getContentNameIt('feat', f.name);
            if (haNomeItDiverso(f.name, nameIt) && f.description.length > 0 && !CLASS_FEATURE_DESCRIPTIONS_IT[f.name]) senza.push(f.name);
        }
        expect(senza.sort()).toEqual([...ANCORA_IN_INGLESE_PRIVILEGI].sort());
    });

    it('oggetti: ogni nome tradotto ha la description italiana', () => {
        const tutti = [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()] as Voce[];
        expect(senzaDescrizioneIt(tutti)).toEqual([...ANCORA_IN_INGLESE_OGGETTI].sort());
    });

    it('risultato finale: un privilegio incorporato (@Embed) in italiano mostra il testo tradotto, in inglese quello Foundry', () => {
        for (const name of ['Tangle Line', 'Dense Plating', 'Mastermind', 'Bloodline: Aberrant', 'Druid Weapon Expertise']) {
            const feature = getClassFeatureByName(name)!;
            const marker = `@Embed[Compendium.pf2e.classfeatures.Item.${feature.id} inline]`;
            const frase = /<p>([^<@]{25,}?)[.,;:]/.exec(CLASS_FEATURE_DESCRIPTIONS_IT[name])?.[1];
            expect(frase, name).toBeTruthy();
            expect(resolveEmbeds(marker, 'it'), name).toContain(frase!);
            expect(resolveEmbeds(marker, 'en'), name).not.toContain(frase!);
        }
    });

    const visibile = (html: string) => html
        .replace(/@Embed\[[^\]]*\](?:\{[^}]*\})?/g, ' ')
        .replace(/@(?:UUID|Template|Localize|Damage|Check)\[(?:[^[\]]|\[[^\]]*\])*\](?:\{([^}]*)\})?/g, (_m, label?: string) => (label ? ` ${label} ` : ' '))
        .replace(/\[\[\/\w+ [^\]]*?(?:\[[^\]]*\][^\]]*?)*\]\](?:\{([^}]*)\})?/g, ' ')
        .replace(/<[^>]+>/g, ' ');

    it('B1762: nomi di classe tradotti nelle descrizioni italiane, anche dopo un apostrofo', () => {
        const nomi = Object.entries(classTranslations)
            .filter(([en, { nameIt }]) => en.toLowerCase() !== nameIt.toLowerCase())
            .map(([en]) => en);
        const classe = new RegExp('(?<![\\p{L}\\p{N}_])(?:' + nomi.join('|') + ')(?![\\p{L}\\p{N}_])', 'iu');
        expect(visibile("CD di classe dell'@UUID[Item.Exemplar]{exemplar}")).toMatch(classe);
        expect(visibile('@UUID[Item.Exemplar]{Esemplare}, magus, ranger e ikon')).not.toMatch(classe);
        const raccolte: Record<string, Record<string, string>> = {
            talenti: featsIt.descriptions, azioni: actionsIt.descriptions, privilegi: CLASS_FEATURE_DESCRIPTIONS_IT,
            incantesimi: spellsIt.descriptions, oggetti: equipmentIt.descriptions, combattimento: combatIt.descriptions,
        };
        const trovati = Object.entries(raccolte).flatMap(([tipo, testi]) => Object.entries(testi).flatMap(([id, html]) => {
            const nome = visibile(html).match(classe)?.[0];
            return nome ? [`${tipo} ${id}: ${nome}`] : [];
        }));
        expect(trovati).toEqual([]);
    });

    it('nessun nome inglese di talento con resa italiana compare nel testo visibile delle descrizioni dei privilegi (QA: «il talento Diehard»)', () => {
        const nomi = Object.entries((featsIt as { names: Record<string, string> }).names)
            .filter(([en, it]) => en.length >= 6 && en.toLowerCase() !== it.toLowerCase())
            .map(([en]) => en);
        const inglesi = (html: string): string[] => {
            const testo = visibile(html);
            return nomi.filter(en => testo.includes(en)
                && new RegExp(`(?<![\\p{L}'’-])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'’-])`, 'u').test(testo));
        };
        // la scansione vede davvero il nome inglese e non il bersaglio di un rimando senza etichetta
        expect(inglesi('<p>Ottieni i benefici del talento Diehard.</p>')).toEqual(['Diehard']);
        expect(inglesi('<p>Ottieni @UUID[Compendium.pf2e.feats-srd.Item.Diehard] come talento bonus.</p>')).toEqual([]);
        const trovati = Object.entries(CLASS_FEATURE_DESCRIPTIONS_IT).flatMap(([privilegio, html]) => inglesi(html).map(en => `${privilegio}: ${en}`));
        expect(trovati).toEqual([]);
    });

    it('nessun nome inglese di talento con resa italiana nelle stringhe italiane (chiavi *It) dei moduli di src/utils e src/data', () => {
        const nomi = Object.entries((featsIt as { names: Record<string, string> }).names)
            .filter(([en, it]) => en.length >= 6 && en.toLowerCase() !== it.toLowerCase())
            .map(([en]) => en);
        const radice = join(__dirname, '..', '..');
        // ricorsivo su src/utils, src/data, src/components; fuori i dati grezzi, il codice Foundry legacy e i test.
        // LIMITE: legge solo i valori delle chiavi `xxxIt` (stringa o array di stringhe); NON vede i ternari `it ? '…' : '…'`,
        // i `t('chiave')` né le stringhe italiane senza una chiave `*It` (per esempio quelle dei componenti).
        const SALTA = new Set(['pf2e', 'generated', 'module', 'scripts', 'util', 'node_modules', '__fixtures__', '__reference__']);
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = join(cartella, e.name);
            if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
            return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
        });
        const file = ['utils', 'data', 'components'].flatMap(cartella => cammina(join(radice, cartella)));
        expect(file.length).toBeGreaterThan(400);
        const stringa = `(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)"|\`((?:[^\`\\\\]|\\\\.)*)\`)`;
        const valore = new RegExp(`\\b[A-Za-z]*It\\s*:\\s*(?:${stringa}|\\[([^\\]]*)\\])`, 'g');
        const trovati: string[] = [];
        for (const f of file) {
            const sorgente = readFileSync(f, 'utf8');
            for (const m of sorgente.matchAll(valore)) {
                // un array di stringhe (benefitsIt: [...]) si legge elemento per elemento, senza le virgolette che chiudono la parola
                const grezzo = m[4] !== undefined
                    ? [...m[4].matchAll(new RegExp(stringa, 'g'))].map(s => s[1] ?? s[2] ?? s[3] ?? '').join(' | ')
                    : (m[1] ?? m[2] ?? m[3] ?? '');
                const testo = grezzo.replace(/@(?:UUID|Template|Localize|Damage|Check)\[(?:[^[\]]|\[[^\]]*\])*\](?:\{([^}]*)\})?/g, (_x, l?: string) => (l ? ` ${l} ` : ' '));
                for (const en of nomi) {
                    if (testo.includes(en) && new RegExp(`(?<![\\p{L}'’-])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'’-])`, 'u').test(testo)) trovati.push(`${f.slice(radice.length + 1)}: ${en}`);
                }
            }
        }
        expect([...new Set(trovati)].sort()).toEqual([]);
    });

    // I retaggi hanno per chiave il nome inglese, non `*It`: le due scansioni sopra non li leggono
    it('nessun nome inglese con resa italiana nelle descrizioni dei retaggi, nemmeno tra parentesi («Duro a Morire (Diehard)»)', () => {
        const tabelle = [featsIt, spellsIt, actionsIt].map(f => (f as { names: Record<string, string> }).names);
        const privilegi = [...loadClassFeatures().values()].map(f => [f.name, getClassFeatureNameIt(f.name) ?? ''] as const);
        const rese = [...tabelle.flatMap(t => Object.entries(t)), ...Object.entries(actionNameTranslations), ...privilegi];
        const nomi = new Set(rese.filter(([en, it]) => haNomeItDiverso(en, it)).map(([en]) => en));
        const intera = (testo: string, en: string) => testo.includes(en)
            && new RegExp(`(?<![\\p{L}'’-])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'’-])`, 'u').test(testo);
        // ovunque nel testo i nomi lunghi; tra parentesi qualunque nome («(Fly)», «(Ride)»), che altrove si confonderebbe con una parola
        const inglesi = (testo: string): string[] => [...new Set([
            ...[...nomi].filter(en => en.length >= 6 && intera(testo, en)),
            ...[...testo.matchAll(/\(([^()]+)\)/g)].map(m => m[1]).filter(dentro => nomi.has(dentro)),
        ])];
        expect(nomi.size).toBeGreaterThan(5000);
        expect(inglesi('Ottieni il talento Duro a Morire (Diehard) e il trucchetto Volo (Fly).')).toEqual(['Diehard', 'Fly']);
        expect(inglesi('Ottieni il talento Duro a Morire e puoi usare il Volo (una volta al giorno).')).toEqual([]);
        const trovati = Object.entries(heritageDescriptionsIt).flatMap(([retaggio, testo]) => inglesi(testo).map(en => `${retaggio}: ${en}`));
        // unita in una stringa: il rosso le stampa tutte
        expect(trovati.join('\n')).toBe('');
    });

    it('QA: nei moduli le descrizioni dei famigli dei patroni dicono «fattura» (mai «hex») e la Cicatrice del Sopravvissuto «Duro a Morire» (mai «Diehard»)', () => {
        const abilita = getAllWitchPatrons().map(p => p.familiarAbility);
        const famigli = abilita.map(a => a.descriptionIt ?? '');
        expect(famigli.length).toBeGreaterThan(10);
        expect(famigli.filter(d => /\bhex\b/i.test(d))).toEqual([]);
        // termini vietati nei testi del WitchModal: «familiare» (famiglio), «burst» (esplosione), «scoperto» (impreparato), «distracenti», «stordit*» per stupefied
        expect(abilita.filter(a => /\bfamiliar[ei]\b|\bburst\b|\bscopert[oiae]\b|distracent/i.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(abilita.filter(a => /stupefied/i.test(a.description ?? '') && /stordit/i.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(abilita.filter(a => /stupefied/i.test(a.description ?? '') && !/sbigottit/i.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(abilita.filter(a => /off-guard/i.test(a.description ?? '') && !/impreparat/i.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(abilita.filter(a => /tremorsense|wavesense/i.test(a.description ?? '') && !/percezione tellurica/i.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(abilita.filter(a => /\bAC\b/.test(a.description ?? '') && /\bal suo CA\b|\bil suo CA\b/.test(a.descriptionIt ?? '')).map(a => a.name)).toEqual([]);
        expect(famigli.filter(d => d.includes('Lanci o Mantieni una fattura')).length).toBeGreaterThan(10);
        // stessi termini vietati nelle Lezioni della Strega (modale e piano): «famiglio», mai «familiare»; mai «hex»
        const lezioni = getAllWitchLessons();
        expect(lezioni.length).toBeGreaterThan(15);
        expect(lezioni.filter(l => /\bfamiliar[ei]\b|\bhex\b/i.test(l.descriptionIt ?? '')).map(l => l.name)).toEqual([]);
        const cicatrice = getIkonById('9mYcuun58wYNL1Ci');
        expect(cicatrice?.immanenceIt).toContain('talento Duro a Morire');
        expect(cicatrice?.immanenceIt).not.toContain('Diehard');
    });

    it('azioni: ogni nome tradotto ha la description italiana', () => {
        expect(senzaDescrizioneIt(getActions() as Voce[])).toEqual([...ANCORA_IN_INGLESE_AZIONI].sort());
    });
});
