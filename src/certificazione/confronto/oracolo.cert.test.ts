// @vitest-environment node
/**
 * Confronto fra l'oracolo (atteso calcolato dalle regole, src/certificazione/oracolo) e i numeri dell'app
 * (docs/certificazione/oracolo.md §6). Spento di default: si accende con CERT_ORACOLO=1. Non è nel giro del banco.
 *   CERT_ORACOLO_PG=rogue-02,bard-01  solo questi PG (altrimenti la parte CERT_PARTE/CERT_PARTI)
 *   CERT_ORACOLO_USCITA=<file.json>   scrive l'elenco delle differenze per causa
 *   CERT_ORACOLO_SEVERO=1             fallisce se resta una differenza, un'assenza o una discordanza copione/PG
 * Senza severo fallisce solo se non giudica nulla o se la controprova sul PG vero non scatta.
 * La controprova sintetica sta in confronto.test.ts (suite ordinaria).
 */
import { writeFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import type { Character } from '../../types';
import { getConditions } from '../../data';
import { getConditionSlug, getEffectiveConditions } from '../../utils/conditionModifiers';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { copione } from '../banco/azioni';
import { NonOfferta, Sessione } from '../banco/sessione';
import { pianoIntero } from '../strati/scheda';
import { misura, parte } from '../strati/numeri';
import { calcola, type Calcolo } from '../oracolo/calcola';
import { conOracolo } from '../oracolo/classi';
import { condizioniGrezze } from '../oracolo/datiGrezzi';
import { valoriFissi, variazioni } from '../oracolo/situazioni';
import { scelteDa } from './adattatore';
import { readSheet } from '../../utils/__reference__/readSheet';
import { attesiCondizione, condizioneAccesa, confrontaBase, confrontaModificatori, confrontaVariazioni, Conteggio, corrispondenzaCondizioni,
    livelliMancanti, perCausa, pgMancanti } from './confronto';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(() => pulisci());
afterAll(async () => {
    pulisci();
    await dom.teardown(globalThis);
    vi.resetModules();
});

function scelti() {
    const tutti = pianoIntero().flatMap(({ classe, ...x }) => (conOracolo(classe) ? [{ classe, ...x }] : []));
    const filtro = process.env.CERT_ORACOLO_PG?.split(',').map(x => x.trim()).filter(Boolean);
    const mancanti = pgMancanti(filtro, tutti.map(x => x.p.id));
    if (mancanti.length) throw new Error(`CERT_ORACOLO_PG nomina PG che il piano non ha: ${mancanti.join(', ')}`);
    return filtro?.length ? tutti.filter(x => filtro.includes(x.p.id)) : parte(tutti);
}

/** Le 43 condizioni sul PG al 20°: valore 2 dove ne hanno uno, come il banco (strati/situazioni.ts) */
function condizioni(pg: string, c: Character, calc: Calcolo, n: Conteggio) {
    const json = condizioniGrezze();
    const grezze = new Map(json.map(x => [x.slug, x]));
    const app = getConditions().map(cond => ({ cond, slug: getConditionSlug(cond.id), isValued: !!cond.isValued }));
    n.discordanze.push(...corrispondenzaCondizioni(app, json));
    const base = misura(c);
    for (const { cond, slug } of app) {
        const g = grezze.get(slug);
        if (!g) continue;
        const preparato = prepareCharacterUpdate({ ...c, conditions: [{ id: cond.id, ...(cond.isValued ? { value: 2 } : {}) }] });
        // La condizione deve essere davvero accesa sul PG che si misura, fra le condizioni effettive e col valore chiesto
        // (Codex R2, verifica 1).
        const effettive = getEffectiveConditions(preparato).map(x => ({ slug: getConditionSlug(x.id), value: x.value }));
        if (!condizioneAccesa(effettive, slug, cond.isValued ? 2 : undefined)) {
            n.discordanze.push(`${slug}: non accesa (o con un altro valore) fra le condizioni effettive`);
            continue;
        }
        const dopo = misura(preparato);
        const attesi = attesiCondizione(slug,
            variazioni(slug, g.conValore ? 2 : 1, new Set([...Object.keys(base), ...Object.keys(dopo)]), calc.contesto), calc);
        confrontaVariazioni(pg, 'condizione/' + slug, base, dopo, attesi, n, valoriFissi(slug, g.conValore ? 2 : 1));
    }
}

it.skipIf(!process.env.CERT_ORACOLO)('oracolo contro app sui PG scelti', () => {
    const n = new Conteggio();
    const pg = scelti();
    let controprova = false;
    const profili: Array<{ pg: string; sottoclasse: string; livello: number; mod: Calcolo['mod'] }> = [];
    /** talento che maschera tutto → perché (JSON assente, regola sconosciuta, testo) */
    const tuttoMascherato = new Map<string, string[]>();
    for (const { classe, piano, p } of pg) {
        pulisci();
        const sessione = new Sessione();
        const azioni = copione(piano.classe, p);
        let ultimo: { c: Character; calc: Calcolo } | undefined;
        const salvati: number[] = [];
        try {
            for (const a of azioni) {
                const c = sessione.esegui(a);
                if (a.a !== 'salva') continue;
                salvati.push(c.level);
                const { scelte, avvisi, discordanze } = scelteDa(classe, azioni, c);
                n.avvisi.push(...avvisi.map(x => `${p.id}: ${x}`));
                n.discordanze.push(...discordanze.map(x => `${p.id}: ${x}`));
                const calc = calcola(scelte, c.level);
                const app = misura(c);
                confrontaBase(p.id, 'L' + c.level, app, calc, n);
                confrontaModificatori(p.id, 'L' + c.level, readSheet(c).mods, calc.mod, n);
                if (!controprova) {
                    // Sul PG vero: la chiave giudicata messa al valore dell'oracolo tace, alterata di 1 risulta.
                    const k = Object.keys(calc.esiti).find(x => calc.esiti[x].tipo === 'giudicata')!;
                    const atteso = (calc.esiti[k] as { valore: number }).valore;
                    for (const [scarto, attese] of [[0, 0], [1, 1]] as const) {
                        const prova = new Conteggio();
                        confrontaBase(p.id, 'controprova', { ...app, [k]: atteso + scarto }, calc, prova);
                        expect(prova.differenze.filter(x => x.chiave === k), 'controprova su ' + k).toHaveLength(attese);
                    }
                    controprova = true;
                }
                ultimo = { c, calc };
            }
        } catch (e) {
            if (!(e instanceof NonOfferta)) throw e;
            n.discordanze.push(`${p.id}: copione interrotto: ${e.message}`);
        }
        // Ogni livello da 1 a 20 salvato una volta (Codex R1): un copione corto non giudica i livelli che mancano.
        const mancano = livelliMancanti(salvati);
        if (mancano.length || salvati.length !== 20) n.discordanze.push(`${p.id}: salvati ${salvati.length} livelli, mancano ${mancano.join(', ') || 'nessuno'}`);
        if (ultimo && ultimo.c.level === 20) condizioni(p.id, ultimo.c, ultimo.calc, n);
        for (const [t, sc] of Object.entries(ultimo?.calc.maschere ?? {})) {
            if (sc.includes('*')) tuttoMascherato.set(t, ultimo?.calc.perche[t] ?? ['testo o selettore che nomina tutto']);
        }
        const fine = ultimo && { sottoclasse: ultimo.calc.contesto.sottoclasse, livello: ultimo.c.level, mod: ultimo.calc.mod };
        if (fine) profili.push({ pg: p.id, ...fine });
        process.stdout.write(`${p.id} ${JSON.stringify(fine)} G=${n.giudicate} U=${n.uguali} D=${n.differenze.length} M=${n.mascherate} F=${n.fuori} A=${n.assenti.length}\n`);
    }
    const cause = perCausa(n.differenze);
    // Assenze per chiave e luogo (base o condizione), senza il livello
    const assenti: Record<string, { volte: number; pg: string[]; oracolo: number[] }> = {};
    for (const a of n.assenti) {
        const v = assenti[`${a.dove.replace(/^L\d+$/, 'livello')} ${a.chiave}`] ??= { volte: 0, pg: [], oracolo: [] };
        v.volte++;
        if (!v.pg.includes(a.pg)) v.pg.push(a.pg);
        if (!v.oracolo.includes(a.oracolo)) v.oracolo.push(a.oracolo);
    }
    const riepilogo = {
        pg: pg.map(x => x.p.id), giudicate: n.giudicate, uguali: n.uguali, mascherate: n.mascherate, fuoriDominio: n.fuori,
        differenze: n.differenze.length, cause, assenze: n.assenti.length, assenti,
        discordanze: [...new Set(n.discordanze)], avvisi: [...new Set(n.avvisi)], profili,
        // Copertura per misura: dice se le misure di testa (PF, CA, TS…) sono davvero giudicate.
        famiglie: Object.fromEntries(Object.entries(n.famiglie).sort(([a], [b]) => a.localeCompare(b))),
        mascheranti: Object.entries(n.mascheranti).sort((a, b) => b[1] - a[1]).slice(0, 40),
        tuttoMascherato: Object.fromEntries([...tuttoMascherato].sort(([a], [b]) => a.localeCompare(b))),
    };
    process.stdout.write(JSON.stringify({ ...riepilogo, cause: cause.slice(0, 80), avvisi: riepilogo.avvisi.slice(0, 80),
        discordanze: riepilogo.discordanze.slice(0, 80) }, null, 1) + '\n');
    if (process.env.CERT_ORACOLO_USCITA) writeFileSync(process.env.CERT_ORACOLO_USCITA, JSON.stringify(riepilogo, null, 1));
    expect(n.giudicate).toBeGreaterThan(0);
    expect(controprova).toBe(true);
    // Severo: nessuna differenza, nessuna assenza, nessuna discordanza fra copione e PG. Gli avvisi (limiti dichiarati) no.
    if (process.env.CERT_ORACOLO_SEVERO) {
        expect(cause.map(x => x.causa)).toEqual([]);
        expect(Object.keys(assenti)).toEqual([]);
        expect(riepilogo.discordanze).toEqual([]);
    }
});
