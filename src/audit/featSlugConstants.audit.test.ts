/**
 * Audit «costanti di talenti»: scansiona src/utils, src/data, src/components, src/pages, src/hooks e src/services (.ts e .tsx, test esclusi) alla ricerca di VALORI letterali, nelle costanti che contengono id
 * di talento (`GHOST_FEAT_IDS = { … }`, `*_FEATS`, tabelle `{ slug, rawId }`, elenchi usati con `featId`), che NON esistono nel loader (ne' come slug
 * ne' come Foundry `_id`). Motivo: un valore sbagliato in una costante non scatta mai e nessun confronto lo cita per nome (casi reali: «patrons-breadth»
 * invece di «patron's-breadth», un `_id` di Shore Step inventato, 29 segnaposto «unknown» dell'Animista). Complementare a featSlugUnknown, che
 * guarda i confronti e gli argomenti degli helper: i casi che quello vede gia' (stesso file e stesso letterale) qui non si contano due volte.
 *
 * Regole: un caso non in KNOWN fa fallire il test; una riga KNOWN che non serve piu' (corretta) o con un conteggio diverso fa fallire il test.
 * Dettagli del riconoscimento e limiti: featSlugConstantsLib.ts. Grezzo in audit-out/featSlugConstants.json.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { buildSuggester, scanUnknownFeatSlugs } from './featSlugUnknownLib';
import { scanConstantFeatValues, type ConstantSlugFinding } from './featSlugConstantsLib';
import { KNOWN_CONSTANT_SLUG_GAPS } from './featSlugConstants.known';
import { readSources } from './featSlugSources';

describe('audit costanti di talenti (src/utils, src/data, src/components, src/pages, src/hooks, src/services)', () => {
    const suggest = buildSuggester(getFeats().map(f => f.id));
    const isKnown = (literal: string) => !!getFeatById(literal);
    const all: ConstantSlugFinding[] = [];
    const seenByUnknown = new Set<string>(); // file::letterale gia' visti da featSlugUnknown
    for (const { rel, source } of readSources()) {
        for (const f of scanUnknownFeatSlugs(rel, source, isKnown, suggest)) seenByUnknown.add(`${f.file}::${f.literal}`);
        all.push(...scanConstantFeatValues(rel, source, isKnown, suggest));
    }
    const findings = all.filter(f => !seenByUnknown.has(`${f.file}::${f.literal}`)).sort((a, b) => a.key.localeCompare(b.key));

    it('scrive il grezzo in audit-out/featSlugConstants.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'featSlugConstants.json'), JSON.stringify({ total: all.length, alreadySeenByUnknown: all.length - findings.length, findings }, null, 2));
        expect(Array.isArray(findings)).toBe(true);
    });

    it('nessun caso nuovo fuori da KNOWN (o con un conteggio maggiore)', () => {
        const fresh = findings.filter(f => !(f.key in KNOWN_CONSTANT_SLUG_GAPS) || f.count > KNOWN_CONSTANT_SLUG_GAPS[f.key].count);
        expect(
            fresh.map(f => `${f.key} (${f.kind}${f.suggestion ? `, slug vero ${f.suggestion}` : ''}, ${f.via.join('+')}, ${f.reason.join('+')}, riga ${f.line}, ${f.count}x)`),
            'Il valore letterale di una costante di talenti non e\' lo slug ne\' il _id di un talento del loader: correggilo (lo slug tiene gli apostrofi: «patron\'s-breadth»), oppure aggiungi il caso a KNOWN con il motivo.',
        ).toEqual([]);
    });

    it('nessuna riga KNOWN superata e conteggi esatti', () => {
        const byKey = new Map(findings.map(f => [f.key, f]));
        const stale = Object.entries(KNOWN_CONSTANT_SLUG_GAPS)
            .filter(([key, k]) => byKey.get(key)?.count !== k.count)
            .map(([key, k]) => `${key}: dichiarato ${k.count}, ora ${byKey.get(key)?.count ?? 0}`);
        expect(stale, 'Righe KNOWN non piu\' esatte (corrette o aumentate): aggiorna o togli la riga').toEqual([]);
    });

    it('ogni riga KNOWN ha un motivo e un conteggio positivo', () => {
        expect(Object.entries(KNOWN_CONSTANT_SLUG_GAPS).filter(([, k]) => !k.reason.trim() || !(k.count > 0)).map(([key]) => key)).toEqual([]);
    });
});
