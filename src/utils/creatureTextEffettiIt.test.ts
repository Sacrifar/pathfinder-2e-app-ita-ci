/**
 * Lotto L1: i testi delle creature e dei mostri del GM che escono in italiano (traduzioni a mano in
 * `src/data/i18n/creatures-bestiary-texts` e `creatures-summon-texts`, dove le annotazioni Foundry sono già appiattite)
 * devono dire le stesse cose delle funzioni comuni del parser della scheda:
 * - «Effetto: <nome>» / «Posizione: <nome>» / «Aura: <nome>» con lo stesso nome italiano di `parseUUIDAnnotation` (mappa unica effectNamesIt.ts);
 * - danni persistenti nella forma «N danni persistenti da <tipo>» (`italianPersistentDamage`), mai «N persistente, <tipo>» né «N <tipo>, persistente»;
 * - nessun resto di annotazione Foundry (@Damage, @UUID, @Check, @Template, [[…]]) e nessun tag HTML.
 * Si guardano solo le voci con la traduzione italiana scritta: le voci non tradotte restano in inglese (nota della pagina).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { parseUUIDAnnotation } from './pf2eAnnotationParser';

const DIR = join(__dirname, '..', 'data', 'i18n');
interface Voce { name: string; en: string; it: string }

function leggiVoci(): Voce[] {
    const voci: Voce[] = [];
    // tutte le cartelle dei testi delle capacità (`creatures-*-texts`): una cartella nuova (mc, extra, …) entra da sola
    for (const cartella of readdirSync(DIR).filter(n => /^creatures-[a-z]+-texts$/.test(n))) {
        for (const f of readdirSync(join(DIR, cartella)).filter(n => n.endsWith('.it.json'))) {
            const j = JSON.parse(readFileSync(join(DIR, cartella, f), 'utf8')) as { entries: Voce[] };
            for (const e of j.entries) if (e.it?.trim()) voci.push(e);
        }
    }
    return voci;
}

const PREFISSI: [string, string][] = [['Spell Effect', "Effetto dell'incantesimo"], ['Effect', 'Effetto'], ['Stance', 'Posizione'], ['Aura', 'Aura']];

beforeAll(async () => { await loadContentTranslations(); });

describe('testi italiani di creature e mostri del GM', () => {
    it('danni persistenti nella forma italiana comune', () => {
        const residuo = /(?:\d|d\d)\s+persistente, \p{L}+|(?:\d|d\d)\s+\p{L}+, persistente|(?:\d|d\d)\s+(?:danno|danni) da [a-zà-ù]+ persistent[ie]|\bpersistent damage\b|(?<![\p{L}\d.,])1\s+danni\s+persistenti/gu;
        const guasti = leggiVoci().flatMap(v => v.it.match(residuo)?.map(m => `${v.name}: ${m}`) ?? []);
        expect(guasti).toEqual([]);
    });

    it('nessun resto di annotazioni Foundry né di tag HTML', () => {
        const guasti = leggiVoci().filter(v => /@(?:Damage|UUID|Check|Template|Localize)\[|\[\[|<\/?[a-z][^>]*>/i.test(v.it)).map(v => v.name);
        expect(guasti).toEqual([]);
    });

    it('«Effetto: <nome>» e simili hanno lo stesso nome italiano di parseUUIDAnnotation', () => {
        const diversi: string[] = [];
        for (const v of leggiVoci()) {
            for (const [en, itPrefisso] of PREFISSI) {
                for (const m of v.en.matchAll(new RegExp(`(?<![\\p{L}])${en}: `, 'gu'))) {
                    const parole = v.en.slice(m.index! + m[0].length).split(/\s+/).slice(0, 7);
                    // il nome inglese è la sequenza di parole che, passata al parser, dà un testo presente nella traduzione
                    const trovato = Array.from({ length: parole.length }, (_, k) => parole.slice(0, parole.length - k).join(' ').replace(/[.,;:]+$/, ''))
                        .filter(Boolean)
                        .some(nome => {
                            const atteso = parseUUIDAnnotation(`Compendium.pf2e.equipment-effects.Item.${en}: ${nome}`, 'it');
                            // the parser gives only the translated name (no «Effetto: » prefix since QA n254); an unknown name comes back as it is
                            return atteso !== nome && atteso !== `${itPrefisso}: ${nome}` && v.it.includes(atteso);
                        });
                    // nessun nome inglese ricostruibile ha una resa comune presente nel testo: se il testo dice comunque «<prefisso>: …» è una resa diversa
                    const conosciuti = Array.from({ length: parole.length }, (_, k) => parole.slice(0, parole.length - k).join(' ').replace(/[.,;:]+$/, '')).filter(Boolean)
                        .filter(nome => ![nome, `${itPrefisso}: ${nome}`].includes(parseUUIDAnnotation(`Compendium.pf2e.equipment-effects.Item.${en}: ${nome}`, 'it')));
                    if (!trovato && conosciuti.length && v.it.includes(`${itPrefisso}: `)) diversi.push(`${v.name}: «${en}: ${parole.slice(0, 3).join(' ')}…» (parser: ${conosciuti.map(nome => parseUUIDAnnotation(`Compendium.pf2e.equipment-effects.Item.${en}: ${nome}`, 'it')).join(' / ')}) →${v.it.slice(v.it.indexOf(`${itPrefisso}: `), v.it.indexOf(`${itPrefisso}: `) + 50)}`);
                }
            }
        }
        console.log(`[L1] effetti nei testi creature con resa diversa dal parser: ${diversi.length}\n${diversi.join('\n')}`);
        expect(diversi).toEqual([]);
    });
});
