/**
 * Audit «compagni»: compagni animali, famigli e abilita' del famiglio, eidolon, cavalcature, forme di battaglia ed evocazioni.
 * Costruisce la scheda in memoria ai livelli chiave del PG (1, 4, 7, 10, 14, 20) e confronta cio' che l'app calcola e mostra con oracoli
 * INDIPENDENTI dal codice: numeri della scheda del padrone e regole del Player Core (famiglio), descrizioni dei privilegi Foundry (eidolon, abilita'
 * del famiglio), tabella trascritta dal manuale (compagni animali), testo degli incantesimi (forme di battaglia, evocazioni).
 * I difetti noti stanno in compagni.known.ts (KNOWN_BUGS, cricchetto). Grezzo in audit-out/compagni.json.
 * Lancio: `npx vitest --run --config vitest.audit.config.ts src/audit/compagni.audit.test.ts`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { loadSummonTexts } from '../utils/summonTexts';
import { KNOWN_BUGS, KNOWN_CASES } from './compagni.known';
import { setActiveLanguage } from '../utils/defaultLanguage';
import { Findings } from './compagniLib';
import { auditEvocazioni } from './compagniEvocazioniLib';
import { auditAnimali, oracleIsIndependent, unverifiedTypes } from './compagniAnimaliLib';
import { auditEidolon } from './compagniEidolonLib';
import { auditFamiglio, otherShapeRules } from './compagniFamiglioLib';
import { auditForme } from './compagniFormeLib';
import { auditPg } from './compagniPgLib';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const report: Record<string, unknown> = {};
const textFindings: Findings[] = [];

/** I difetti dello strato coincidono con le righe di KNOWN_BUGS dello stesso prefisso: nessuno di nuovo, nessuna riga superata, stessi casi */
function ratchet(layer: string, findings: Findings): void {
    const found = findings.list();
    report[`${layer}:difetti`] = found;
    const fresh = found.filter(f => !KNOWN_BUGS[f.key]).map(f => `${f.key} => ${f.detail}`);
    expect(fresh, `difetti nuovi (${layer}): correggili o aggiungi una riga in compagni.known.ts`).toEqual([]);
    const keys = new Set(found.map(f => f.key));
    const stale = Object.keys(KNOWN_BUGS).filter(k => k.startsWith(`${layer}:`) && !keys.has(k));
    expect(stale, `righe di compagni.known.ts che non si verificano piu' (${layer}): toglile`).toEqual([]);
    // Un caso nuovo sotto una chiave gia' nota (piu' casi) e' rosso; meno casi chiede di aggiornare il numero in KNOWN_CASES
    const changed = found.filter(f => f.count !== KNOWN_CASES[f.key])
        .map(f => `${f.key}: ${f.count} casi, in KNOWN_CASES ${KNOWN_CASES[f.key] ?? 'nessun numero'} => ${f.detail}`);
    expect(changed, `casi cambiati (${layer}): di piu' = difetto nuovo sotto una chiave nota; di meno = corretto in parte, aggiorna KNOWN_CASES`).toEqual([]);
}

describe('audit compagni', () => {
    // i testi delle creature (capacità, descrizioni) si caricano a richiesta, non nel gate: l'audit delle evocazioni li legge in italiano
    beforeAll(async () => { await loadContentTranslations(); await loadSummonTexts(); }, 120_000);
    afterAll(() => {
        setActiveLanguage(null);
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, 'compagni.json'), JSON.stringify(report, null, 2));
    });

    it('niente cambia le statistiche del PG (compagni, evocazioni, forme di battaglia)', () => {
        const { findings, counts } = auditPg();
        report['pg:conteggi'] = counts;
        expect(counts.schedeConCompagni).toBeGreaterThan(200);
        expect(counts.attivazioniForma).toBeGreaterThan(500);
        ratchet('pg', findings);
    }, 600_000);

    it('famigli: numeri, carta, abilita\' e limite giornaliero', () => {
        const { findings, italian, catalogue, counts } = auditFamiglio();
        report['famiglio:conteggi'] = counts;
        report['famiglio:catalogo'] = catalogue;
        expect(counts.abilitaFoundry).toBeGreaterThan(90);
        // Le righe `testo:` si controllano tutte insieme nell'ultimo strato (si raccolgono prima del cricchetto: un rosso qui non ne produce un secondo)
        textFindings.push(italian);
        ratchet('famiglio', findings);
        expect(catalogue.missing, 'abilita\' Foundry non offerte dal catalogo del famiglio').toEqual([]);
    }, 600_000);

    it('famigli: una regola di una forma che nessuno applica e che non resta testo si segnala', () => {
        const rules = [
            { key: 'FlatModifier', selector: 'hp' }, { key: 'ActorTraits' }, { key: 'ActiveEffectLike', path: 'flags.pf2e.resistance.resistanceOne' },
            { key: 'DamageDice' }, { key: 'ActiveEffectLike', path: 'system.attributes.ac' },
        ];
        expect(otherShapeRules([{ slug: 'finta', name: 'Finta', rules }])).toEqual(['finta: DamageDice', 'finta: ActiveEffectLike system.attributes.ac']);
    });

    it('eidolon: statistiche di ogni tipo, evoluzioni e carta', () => {
        const { findings, italian, counts } = auditEidolon();
        report['eidolon:conteggi'] = counts;
        expect(counts.schede).toBe(15 * 2 * 6);
        expect(counts.talentiEvoluzione).toBeGreaterThan(35);
        textFindings.push(italian);
        ratchet('eidolon', findings);
    }, 600_000);

    it('compagni animali e cavalcature: blocchi, avanzamento, talenti, due strade', () => {
        const { findings, italian, counts } = auditAnimali();
        report['compagno:conteggi'] = counts;
        report['compagno:tipi-non-verificati'] = unverifiedTypes();
        expect(oracleIsIndependent()).toBe(true);
        expect(counts.blocchi).toBeGreaterThan(1000);
        textFindings.push(italian);
        ratchet('compagno', findings);
    }, 600_000);

    it('forme di battaglia: testo degli incantesimi, «il piu\' alto», scheda Forma', () => {
        const { findings, italian, counts } = auditForme();
        report['forma:conteggi'] = counts;
        expect(counts.confrontiColTesto).toBeGreaterThan(200);
        expect(counts.campiConfrontati.ca).toBeGreaterThan(200);
        expect(counts.campiConfrontati['dadi-dei-colpi']).toBeGreaterThan(100);
        expect(counts.ilPiuAlto.proprioPiuAlto).toBeGreaterThan(50);
        expect(counts.ilPiuAlto.formaPiuAlta).toBeGreaterThan(50);
        textFindings.push(italian);
        ratchet('forma', findings);
    }, 600_000);

    it('evocazioni: livelli per rango, incantesimi, scheda della creatura evocata', async () => {
        const { findings, italian, counts } = await auditEvocazioni();
        report['evocazione:conteggi'] = counts;
        expect(counts.incantesimi).toBeGreaterThan(10);
        expect(counts.creatureCampione).toBeGreaterThan(20);
        textFindings.push(italian);
        ratchet('evocazione', findings);
    }, 600_000);

    // Ultimo: raccoglie i rilievi di testo italiano degli strati sopra (con `-t` su un solo strato questo non va eseguito)
    it('testo italiano di nomi e azioni di compagni, eidolon, forme ed evocazioni', () => {
        expect(textFindings.length, 'questo strato usa i rilievi degli altri: lancia il file intero').toBe(5);
        ratchet('testo', textFindings.reduce((all, group) => all.merge(group), new Findings()));
    });

    it('ogni riga di KNOWN_BUGS ha uno strato noto e una nota', () => {
        expect(Object.keys(KNOWN_CASES).sort(), 'ogni riga di KNOWN_BUGS ha il suo numero di casi, e viceversa').toEqual(Object.keys(KNOWN_BUGS).sort());
        for (const [key, bug] of Object.entries(KNOWN_BUGS)) {
            expect(key, key).toMatch(/^(pg|famiglio|eidolon|compagno|forma|evocazione|testo):/);
            expect(bug.note.length, key).toBeGreaterThan(10);
        }
    });
});
