/**
 * Audit «slug di talento ignoto»: scansiona src/utils e src/data (.ts, test esclusi) alla ricerca di letterali usati come id di
 * talento (confronti con featId, argomenti di hasFeat/characterHasFeatId/featIdMatches/getFeatById…, liste di id, proprieta'
 * `featId:` dei registri) che NON esistono nel loader (ne' come slug ne' come Foundry `_id`). Motivo: un rilevatore scritto con lo
 * slug sbagliato non scatta mai, e nessun altro test se ne accorge (caso reale: 'hierophants-power' invece di «hierophant's-power»).
 *
 * Regole: un caso non in KNOWN fa fallire il test; una riga KNOWN che non serve piu' (corretto o sparito) fa fallire il test.
 * KNOWN = elenco dei casi voluti (privilegi di classe che non sono talenti, id di prova…) o ancora da correggere, con il motivo.
 * Chiave: `file::ambito::letterale` (file relativo a src, es. `utils/druidSimpleFeats.ts`).
 * Dettagli del riconoscimento e limiti: featSlugUnknownLib.ts. Grezzo in audit-out/featSlugUnknown.json. Complementare a featSlugOnly.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { buildSuggester, scanUnknownFeatSlugs, type UnknownSlugFinding } from './featSlugUnknownLib';
import { KNOWN_UNKNOWN_SLUG_GAPS, KNOWN_UNKNOWN_SLUG_FILE_DEBT } from './featSlugUnknown.known';
import { readSources } from './featSlugSources';

describe('audit slug di talento ignoti (src/utils, src/data, src/components, src/pages, src/hooks, src/services)', () => {
    const suggest = buildSuggester(getFeats().map(f => f.id));
    const isKnown = (literal: string) => !!getFeatById(literal);
    const findings: UnknownSlugFinding[] = [];
    const slugOf = (literal: string) => getFeatById(literal)?.id;
    for (const { rel, source } of readSources()) findings.push(...scanUnknownFeatSlugs(rel, source, isKnown, suggest, slugOf));
    findings.sort((a, b) => a.key.localeCompare(b.key));

    it('scrive il grezzo in audit-out/featSlugUnknown.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        const byKind = { apostrophe: 0, normalized: 0, none: 0, 'raw-id': 0 };
        for (const f of findings) byKind[f.kind]++;
        fs.writeFileSync(path.join(dir, 'featSlugUnknown.json'), JSON.stringify({ total: findings.length, byKind, findings }, null, 2));
        expect(Array.isArray(findings)).toBe(true);
    });

    // Un caso e' «noto» per chiave (KNOWN_UNKNOWN_SLUG_GAPS, motivo per caso) oppure perche' il suo file ha un debito dichiarato
    // (KNOWN_UNKNOWN_SLUG_FILE_DEBT: numero di casi del file + motivo). Un file con debito non puo' averne di piu' ne' di meno.
    const byFileUnkeyed = new Map<string, UnknownSlugFinding[]>();
    for (const f of findings) {
        if (f.key in KNOWN_UNKNOWN_SLUG_GAPS) continue;
        byFileUnkeyed.set(f.file, [...(byFileUnkeyed.get(f.file) ?? []), f]);
    }

    it('nessun caso nuovo fuori da KNOWN', () => {
        const fresh: UnknownSlugFinding[] = [];
        for (const [file, list] of byFileUnkeyed) {
            const debt = KNOWN_UNKNOWN_SLUG_FILE_DEBT[file];
            if (!debt) fresh.push(...list);
            else if (list.length > debt.count) fresh.push(...list.slice(debt.count));
        }
        expect(
            fresh.map(f => `${f.key} (${f.kind}${f.suggestion ? `, slug vero ${f.suggestion}` : ''}, ${f.via.join('+')}, righe ${f.lines.join(',')})`),
            'Il letterale non e\' lo slug ne\' il _id di un talento del loader: correggilo (lo slug del loader tiene gli apostrofi: «hierophant\'s-power»), oppure aggiungi il caso a KNOWN con il motivo',
        ).toEqual([]);
    });

    it('nessuna riga KNOWN superata', () => {
        const live = new Set(findings.map(f => f.key));
        expect(Object.keys(KNOWN_UNKNOWN_SLUG_GAPS).filter(k => !live.has(k)), 'Righe KNOWN per chiave senza piu\' un caso: toglile').toEqual([]);
        const stale = Object.entries(KNOWN_UNKNOWN_SLUG_FILE_DEBT)
            .filter(([file, d]) => (byFileUnkeyed.get(file)?.length ?? 0) !== d.count)
            .map(([file, d]) => `${file}: debito dichiarato ${d.count}, casi ora ${byFileUnkeyed.get(file)?.length ?? 0}`);
        expect(stale, 'Debiti per file non piu\' esatti (corretti o aumentati): aggiorna o togli la riga').toEqual([]);
    });

    it('ogni riga KNOWN ha un motivo', () => {
        expect(Object.entries(KNOWN_UNKNOWN_SLUG_GAPS).filter(([, why]) => !why.trim()).map(([k]) => k)).toEqual([]);
        expect(Object.entries(KNOWN_UNKNOWN_SLUG_FILE_DEBT).filter(([, d]) => !d.reason.trim()).map(([k]) => k)).toEqual([]);
    });
});
