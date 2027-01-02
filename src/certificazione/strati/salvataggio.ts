import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import ts from 'typescript';
import type { Character } from '../../types';
import { getFeatById } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { migrateCharacter } from '../../types/character';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { copione } from '../banco/azioni';
import type { Personaggio } from '../banco/piano';
import { Sessione, type RispostaPiano } from '../banco/sessione';
import { differenze, leggiArchivio, verificaRiapertura } from './proprieta';
import { senzaVolatili } from './volatili';
import { perApertura } from './volatiliJson';
import { comandiBrowser, type ComandoBrowser } from '../banco/copioneBrowser';

// Il checker risolve anche Partial, Record, Extract e gli accessi indicizzati.
// Limitiamo il programma ai modelli dell'archivio e alle utility di lib.es5.
// Un import non risolto diventa any e fallisce come unknown, anche nelle union.
const file = 'src/types/character.ts';
const modello = ts.createProgram([
    file, 'src/types/customPack.ts', 'src/data/gmMonsters.ts', 'src/data/innateSpellSources.ts',
    'src/data/spellGrantingItems.ts', 'src/utils/inventorWeapon.ts', 'src/utils/inventorConstruct.ts',
], {
    noResolve: true, types: [], lib: ['lib.es5.d.ts'], strict: true, target: ts.ScriptTarget.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext,
});
const checker = modello.getTypeChecker();
const dichiarazione = modello.getSourceFile(file)!.statements.find(
    (s): s is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(s) && s.name.text === 'Character',
)!;
const character = checker.getTypeAtLocation(dichiarazione);
const riservati = new Set(['ruleExtraDamage', 'classSource', 'virtualRunes', 'sheetStats', 'activeRules', 'effectiveConditions']);

export function schemaSalvataggio(dato: unknown): string[] {
    const errori: string[] = [];
    function controlla(x: unknown, tipo: ts.Type, via: string) {
        if (tipo.isUnion()) {
            // Le proprietà opzionali possono mancare, ma undefined non è un valore JSON.
            const inizio = errori.length;
            let migliore: string[] | undefined;
            for (const opzione of tipo.types) {
                if (opzione.flags & ts.TypeFlags.Undefined) continue;
                controlla(x, opzione, via);
                if (errori.length === inizio) return;
                const esito = errori.splice(inizio);
                if (!migliore || esito.length < migliore.length) migliore = esito;
            }
            errori.push(...(migliore ?? [via]));
        } else if (checker.isArrayType(tipo)) {
            const elemento = tipo.getNumberIndexType();
            if (!elemento || !Array.isArray(x)) errori.push(via);
            else x.forEach((v, i) => controlla(v, elemento, via + '.' + i));
        } else if (tipo.flags & ts.TypeFlags.Object || tipo.isIntersection()) {
            if (!x || Array.isArray(x) || typeof x !== 'object') { errori.push(via || 'Character'); return; }
            const campi = new Map(tipo.getProperties().map(p => [p.name, p]));
            const percorso = (k: string) => via ? via + '.' + k : k;
            for (const [k,p] of campi) {
                if (!(p.flags & ts.SymbolFlags.Optional) && !Object.hasOwn(x, k)) errori.push(percorso(k));
            }
            for (const [k,v] of Object.entries(x)) {
                // B723: la voce data dal background ha slotType uguale a source, «bonus», che il tipo dell'app non elenca
                if (k === 'slotType' && v === 'bonus' && (x as { source?: unknown }).source === 'bonus') continue;
                const campo = campi.get(k);
                const numerica = Number.isFinite(Number(k)) && String(Number(k)) === k;
                const valore = campo ? checker.getTypeOfSymbolAtLocation(campo, dichiarazione)
                    : (numerica ? tipo.getNumberIndexType() : undefined) ?? tipo.getStringIndexType();
                if (valore) controlla(v, valore, percorso(k));
                else errori.push(percorso(k));
            }
        } else {
            const valido = typeof x === 'string' && (tipo.flags & ts.TypeFlags.StringLike)
                ? checker.isTypeAssignableTo(checker.getStringLiteralType(x), tipo)
                : typeof x === 'number' && Number.isFinite(x) && (tipo.flags & ts.TypeFlags.NumberLike)
                    ? checker.isTypeAssignableTo(checker.getNumberLiteralType(x), tipo)
                    : typeof x === 'boolean' && (tipo.flags & ts.TypeFlags.BooleanLike)
                        ? checker.isTypeAssignableTo(x ? checker.getTrueType() : checker.getFalseType(), tipo)
                        : x === null && tipo.flags === ts.TypeFlags.Null;
            if (!valido) errori.push(via);
        }
    }
    // Anche dentro union e dizionari, per esempio equipment[].customization e pets[].data.
    function cercaViste(x: unknown, via: string) {
        if (!x || typeof x !== 'object') return;
        for (const [k,v] of Object.entries(x)) {
            const percorso = via ? via + '.' + k : k;
            if (riservati.has(k)) errori.push(percorso);
            cercaViste(v, percorso);
        }
    }
    controlla(dato, character, '');
    cercaViste(dato, '');
    return [...new Set(errori)];
}

const copia = (pg: Character): Character => JSON.parse(JSON.stringify(pg));
function identici(a: Character, b: Character, fase: string, proietta = senzaVolatili) {
    const diff = differenze(proietta(a), proietta(b));
    if (diff.length) throw new Error(fase + ' L' + a.level + ' ' + diff.join(', '));
}

export function verificaApertura(pg: Character, salvato: Character) {
    const migrato = migrateCharacter(copia(salvato));
    identici(migrato, migrateCharacter(copia(migrato)), 'Migrazione');
    const riaperto = prepareStoredCharacter(copia(salvato));
    const proietta = (c: Character) => perApertura(c, id => getFeatById(id)?.id ?? id);
    identici(pg, riaperto, 'Prima apertura', proietta);
    identici(salvato, recalculateCharacter(copia(riaperto)), 'Ricalcolo', proietta);
    identici(riaperto, prepareStoredCharacter(copia(riaperto)), 'Seconda apertura');
    return riaperto;
}

export async function certifica(classe: string, p: Personaggio) {
    const sessione = new Sessione();
    const comandi: ComandoBrowser[] = [];
    const slugTalenti: Record<string, string> = {};
    let riaperto: Character | undefined;
    let livello = 0;
    for (const azione of copione(classe, p)) {
        const prima = azione.a === 'nuovo' ? undefined : sessione.personaggio;
        const caselle: RispostaPiano[] = [];
        const pg = sessione.esegui(azione, caselle);
        comandi.push(...comandiBrowser(azione, prima, pg, caselle));
        if (azione.a !== 'salva') continue;
        const salvato = leggiArchivio(pg.id);
        if (!salvato || salvato.level !== ++livello) throw new Error('Salvataggio assente o fuori sequenza L' + pg.level);
        const errori = schemaSalvataggio(salvato);
        if (errori.length) throw new Error('Schema L' + livello + ' ' + errori.join(', '));
        identici(pg, salvato, 'JSON');
        for (const { featId } of salvato.feats) slugTalenti[featId] = getFeatById(featId)?.id ?? featId;
        riaperto = verificaApertura(pg, salvato);
    }
    if (!riaperto || livello !== 20) throw new Error('Copione incompleto');
    const errori = await verificaRiapertura(riaperto);
    if (errori.length) throw new Error(errori.join('; '));
    return { id: p.id, comandi, slugTalenti, atteso: senzaVolatili(riaperto) };
}

// Invalida subito la parte precedente. Pubblica i dati solo alla chiusura del file verde.
export function preparaParte() {
    const dir = process.env.CERT_BROWSER;
    if (!dir) return;
    const parte = Number(process.env.CERT_PARTE ?? 0);
    const parti = Number(process.env.CERT_PARTI ?? 1);
    mkdirSync(dir, { recursive: true });
    const percorso = join(dir, 'browser-' + parte + '-di-' + parti + '.json');
    writeFileSync(percorso, JSON.stringify({ parte, parti, esito: 'rosso' }));
    const punta = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    return (piano: string[], risultati: Awaited<ReturnType<typeof certifica>>[]) => {
        writeFileSync(percorso, JSON.stringify({ punta, esito: 'verde', piano, parte, parti, risultati }) + '\n');
    };
}
