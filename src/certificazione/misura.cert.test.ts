/**
 * Lotto L0: tempi di costruzione, proprietà, situazioni, stampa e piano su un Ladro e un Bardo al 20°.
 * Lancio: `npm run test:cert -- misura.cert` (opzionale CERT_OUT=cartella per il JSON, predefinita audit-out/).
 * Le proprietà che non tornano NON fanno fallire: si elencano nel JSON e a console.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import { getConditions } from '../data/pf2e-loader';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { migrateCharacter } from '../types/character';
import { collectSituationalEffects, listOptionalRollModifiers } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { buildPrintPage1 } from '../utils/printSheet';
import { buildPrintPage2, buildPrintPage3 } from '../utils/printPages';
import { buildPrintPage4 } from '../utils/printSpellPage';
import { buildPrintPage5 } from '../utils/printCompanions';
import { calculateSkills, getPerceptionMod } from '../utils/sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';
import { getEffectiveArmorPenalties } from '../utils/inventorArmor';
import { getInitiativeCheck } from '../utils/initiativeSkill';
import { readSheet } from '../utils/__reference__/readSheet';
import {
    Cronometro, applica, base, costruisci, differenze, impronta, piano, salva, type Azione, type Costruito, type NomeClasse,
} from './misura/costruzione';

const USCITA = process.env.CERT_OUT ?? 'audit-out';
const esito: Record<string, unknown> = {};

afterAll(() => {
    mkdirSync(USCITA, { recursive: true });
    writeFileSync(path.join(USCITA, 'cert-misura.json'), JSON.stringify(esito, null, 1));
});

/** Che cosa differisce fra due valori: per le liste lunghezze e voci di una sola parte, per gli oggetti le chiavi diverse */
function scarto(a: unknown, b: unknown): unknown {
    const taglia = (v: unknown) => JSON.stringify(v)?.slice(0, 200);
    if (Array.isArray(a) && Array.isArray(b)) {
        const [ta, tb] = [a, b].map(lista => lista.map(x => JSON.stringify(x)));
        return {
            lunghezze: [ta.length, tb.length],
            soloPrima: ta.filter(x => !tb.includes(x)).slice(0, 2).map(x => x.slice(0, 200)),
            soloDopo: tb.filter(x => !ta.includes(x)).slice(0, 2).map(x => x.slice(0, 200)),
        };
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
        const [x, y] = [a, b] as Record<string, unknown>[];
        return Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])]
            .filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k]))
            .map(k => [k, scarto(x[k], y[k])]));
    }
    return [taglia(a), taglia(b)];
}

/** Per ogni campo che non torna, il primo pezzo diverso dalle due parti (per capire di che si tratta senza rifare il giro) */
function esempio(atteso: Character, ottenuto: Character, campi: string[]): Record<string, unknown> {
    const [x, y] = [atteso, ottenuto] as unknown as Record<string, unknown>[];
    return Object.fromEntries(campi.map(campo => [campo, scarto(x[campo], y[campo])]));
}

/** Le proprietà del §2.5 che questa misura esegue; ognuna dice quali campi non tornano */
function proprieta(c: Costruito, nomeClasse: NomeClasse, crono: Cronometro): Record<string, unknown> {
    const difetti: Record<string, unknown> = {};
    const nota = (voce: string, atteso: Character, ottenuto: Character) => {
        const diff = differenze(atteso, ottenuto);
        if (!diff.length) return;
        difetti[voce] = diff;
        difetti[`${voce}: esempio`] = esempio(atteso, ottenuto, diff);
    };
    const finito = c.personaggio;
    const aLivello = (p: Character, livello: number) => salva({ ...p, level: livello }, crono);

    crono.misura('proprietà: su e giù 20→1→20', () => {
        let p = finito;
        for (let l = 19; l >= 1; l--) {
            p = aLivello(p, l);
            const costruitoFino = c.perLivello.get(l)!;
            const diversi = [buildPrintPage1(p, 'en'), buildPrintPage1(costruitoFino, 'en')].map(x => JSON.stringify(x));
            if (diversi[0] !== diversi[1]) difetti['sceso = costruito (pagina 1)'] = [...(difetti['sceso = costruito (pagina 1)'] as number[] | undefined ?? []), l];
        }
        for (let l = 2; l <= 20; l++) p = aLivello(p, l);
        nota('su e giù', finito, p);
    });
    crono.misura('proprietà: salti 20→7→14→20', () => {
        nota('salti', finito, aLivello(aLivello(aLivello(finito, 7), 14), 20));
    });
    crono.misura('proprietà: salva e ricarica', () => {
        const riaperto = prepareStoredCharacter(JSON.parse(JSON.stringify(finito)));
        nota('riapertura', finito, riaperto);
        if (impronta(prepareStoredCharacter(riaperto)) !== impronta(riaperto)) difetti['riapertura doppia'] = true;
        const migrato = migrateCharacter(JSON.parse(JSON.stringify(finito)));
        if (impronta(migrateCharacter(migrato)) !== impronta(migrato)) difetti['migrazione doppia'] = true;
    });

    const rigioca = (azioni: Azione[], voce: string) => crono.misura(voce, () => {
        const interno = new Cronometro();
        let p = base(nomeClasse, interno);
        let inAttesa = azioni;
        let livello = 1;
        for (;;) {
            const rimaste: Azione[] = [];
            let fatte = 0;
            for (const azione of inAttesa) {
                if (azione.livello > livello) { rimaste.push(azione); continue; }
                const dopo = applica(p, azione, interno);
                if (!dopo) { rimaste.push(azione); continue; }
                const perse = (p.manualSkillTraining ?? []).filter(s => !dopo.manualSkillTraining?.includes(s));
                if (perse.length) difetti[`${voce}: abilità manuali perse`] = [...(difetti[`${voce}: abilità manuali perse`] as object[] | undefined ?? []), { perse, azione }];
                p = dopo;
                fatte++;
            }
            inAttesa = rimaste;
            if (fatte) continue;
            if (livello === 20) break;
            livello++;
            p = salva({ ...p, level: livello }, interno);
        }
        if (inAttesa.length) difetti[`${voce}: azioni non applicabili`] = inAttesa.map(a => JSON.stringify(a).slice(0, 120));
        nota(voce, finito, p);
    });
    // ordine permutato dentro il livello (seme fisso)
    let seme = 7;
    const casuale = () => (seme = (seme * 48271) % 2147483647) / 2147483647;
    const permutate = [...c.azioni].map(a => ({ a, k: casuale() })).sort((x, y) => x.a.livello - y.a.livello || x.k - y.k).map(x => x.a);
    rigioca(permutate, 'proprietà: ordine permutato');
    crono.misura('proprietà: prima il 20, poi le scelte', () => {
        const interno = new Cronometro();
        let p = salva({ ...base(nomeClasse, interno), level: 20 }, interno);
        let inAttesa = c.azioni;
        for (;;) {
            const rimaste: Azione[] = [];
            let fatte = 0;
            for (const azione of inAttesa) {
                const dopo = applica(p, azione, interno);
                if (dopo) { p = dopo; fatte++; } else rimaste.push(azione);
            }
            inAttesa = rimaste;
            if (!fatte) break;
        }
        if (inAttesa.length) difetti['prima il 20: azioni non applicabili'] = inAttesa.map(a => JSON.stringify(a).slice(0, 120));
        nota('prima il 20', finito, p);
    });

    crono.misura('proprietà: togli e rimetti ogni talento', () => {
        for (const azione of c.azioni) {
            if (azione.a !== 'talento') continue;
            const voce = finito.feats.find(f => f.level === azione.posto.livello && f.slotType === azione.posto.tipo && !f.grantedBy);
            if (!voce) continue;
            const senza = salva({ ...finito, feats: finito.feats.filter(f => f !== voce) }, crono);
            const con = salva({ ...senza, feats: [...senza.feats, voce] }, crono);
            const diff = differenze(finito, con);
            if (diff.length) difetti['togli e rimetti'] = { ...(difetti['togli e rimetti'] as object | undefined), [azione.featId]: esempio(finito, con, diff) };
        }
    });
    return difetti;
}

/** La matrice delle situazioni (§2.6, controllo S): condizioni, interruttori di stato e composizioni, modificatori dei tiri */
function situazioni(p: Character, crono: Cronometro): Record<string, number> {
    const leggi = (x: Character) => {
        readSheet(x);
        buildPrintPage1(x, 'en');
        listOptionalRollModifiers(x, { forStrike: true });
        collectSituationalEffects(x);
    };
    const conta = { condizioni: 0, interruttori: 0 };
    for (const condizione of getConditions()) {
        const id = condizione.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        crono.misura('situazione: condizione', () => leggi(salva({ ...p, conditions: [{ id, value: 2 }] }, crono)));
        conta.condizioni++;
    }
    for (const gruppo of collectSituationalEffects(p).groups) {
        if (gruppo.on) continue;
        crono.misura('situazione: interruttore', () => leggi(salva(setSituationToggle(p, gruppo.toggle, true), crono)));
        conta.interruttori++;
    }
    crono.misura('situazione: iniziativa con ogni abilità', () => {
        const penalita = calculateConditionPenalties(getEffectiveConditions(p));
        const abilita = calculateSkills(p, penalita, getEffectiveArmorPenalties(p, undefined, undefined));
        for (const s of abilita) getInitiativeCheck(p, getPerceptionMod(p, penalita), abilita, s.id);
    });
    return conta;
}

/** Strato 3 senza DOM: stampa e piano nelle due lingue a ogni livello */
function schede(c: Costruito, crono: Cronometro): void {
    for (const [livello, p] of c.perLivello) {
        for (const lingua of ['en', 'it'] as const) {
            crono.misura('stampa (5 pagine, una lingua)', () => {
                buildPrintPage1(p, lingua);
                buildPrintPage2(p, lingua);
                buildPrintPage3(p, lingua);
                buildPrintPage4(p, lingua);
                buildPrintPage5(p, lingua);
            });
            crono.misura('piano (una lingua)', () => piano(p, lingua));
        }
        crono.misura('numeri (readSheet)', () => readSheet(p));
        expect(p.level).toBe(livello);
    }
}

describe.each(['Rogue', 'Bard'] as const)('misura L0: %s al 20°', nomeClasse => {
    const crono = new Cronometro();
    const fasi: Record<string, number> = {};
    let costruito: Costruito;
    const fase = <T,>(voce: string, fn: () => T): T => {
        const inizio = performance.now();
        const r = fn();
        fasi[voce] = Math.round(performance.now() - inizio);
        return r;
    };

    afterAll(() => {
        const riepilogo = crono.riepilogo();
        Object.assign((esito[nomeClasse] ??= {}) as object, { fasiMs: fasi, voci: riepilogo });
        process.stdout.write(`\n${nomeClasse} — fasi (ms): ${JSON.stringify(fasi)}\n`);
        for (const r of riepilogo) process.stdout.write(`  ${r.voce.padEnd(48)} n=${r.n} tot=${r.totaleMs} med=${r.medianaMs} max=${r.massimoMs}\n`);
    });

    it('costruzione', () => {
        costruito = fase('costruzione', () => costruisci(nomeClasse, crono));
        const p = costruito.personaggio;
        const dati = {
            talenti: p.feats.length, azioni: costruito.azioni.length, irrisolte: costruito.irrisolte,
            elenco: p.feats.map(f => `${f.level} ${f.slotType ?? f.source} ${f.featId}`), byteSalvataggio: JSON.stringify(p).length,
        };
        esito[nomeClasse] = { personaggio: dati };
        process.stdout.write(`\n${nomeClasse}: ${p.feats.length} talenti, ${costruito.azioni.length} azioni, irrisolte: ${costruito.irrisolte.join(' | ') || 'nessuna'}\n`);
        expect(p.level).toBe(20);
        expect(p.feats.length).toBeGreaterThan(20);
    });

    it('proprietà', () => {
        const difetti = fase('proprietà', () => proprieta(costruito, nomeClasse, crono));
        Object.assign(esito[nomeClasse] as object, { proprietaNonTornate: difetti });
        process.stdout.write(`\n${nomeClasse} — proprietà che non tornano: ${JSON.stringify(difetti).slice(0, 2000)}\n`);
    });

    it('situazioni', () => {
        const conta = fase('situazioni', () => situazioni(costruito.personaggio, crono));
        Object.assign(esito[nomeClasse] as object, { situazioni: conta });
    });

    it('stampa e piano IT/EN a ogni livello', () => {
        fase('stampa, piano e numeri', () => schede(costruito, crono));
    });
});
