import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Controllo automatico (candidato strumento di sf2-attivi-dedizioni, sf2-fixture-archetipo, sf2-feats-archetipo-2): un file di test che costruisce
 * voci con `slotType: 'archetype'` e poi chiama `recalculateCharacter` deve nominare `freeArchetype` (acceso nel personaggio o spento di proposito).
 * Senza, la voce di archetipo e' trattata come inattiva quando il lettore passa da `getActiveFeats`, e il test rosso non dice perche'.
 *
 * Come si corregge un file dell'elenco: imposta `variantRules.freeArchetype` nel personaggio di prova (o scrivi l'asserzione sul caso a FA spento),
 * poi TOGLI la riga da KNOWN_FILES: il test sotto fallisce se lasci una voce che non serve piu', quindi l'elenco puo' solo restringersi.
 * Un file NUOVO non si aggiunge all'elenco.
 */
const KNOWN_FILES: Array<{ file: string; reason: string }> = [
    { file: 'utils/advancedMulticlassFeats.test.ts', reason: 'voci archetype per i talenti avanzati multiclasse, nessun test che dipenda dal FA acceso' },
    { file: 'utils/damageDiceOverrides.test.ts', reason: 'ricalcola una scheda con voci archetype; il FA non entra nei dadi di danno provati' },
    { file: 'utils/mindSmithWeapon.test.ts', reason: 'ricalcola una scheda con voci archetype; il FA non entra nel test' },
    { file: 'audit/sweep.audit.test.ts', reason: 'sweep dei talenti: slotType archetype per i talenti di categoria archetipo (variabile), solo JSON; verificato a mano, vero positivo' },
    { file: 'utils/innateSpellStats.test.ts', reason: 'SR21: Dedizioni con source archetype passato a una funzione (`slotType: source`); verificato a mano, vero positivo, il test non dipende dal FA' },
    { file: 'utils/grantedUnarmedStrikes.test.ts', reason: 'ricalcola una scheda con voci archetype; il FA non entra nel test' },
];

const SRC = path.resolve(__dirname, '..');

function testFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === 'generated' || entry.name === 'pf2e') continue;
            out.push(...testFiles(full));
        } else if (/\.test\.tsx?$/.test(entry.name)) {
            out.push(full);
        }
    }
    return out;
}

function offenders(): string[] {
    const found: string[] = [];
    for (const full of testFiles(SRC)) {
        if (full === __filename) continue;
        const source = readFileSync(full, 'utf8');
        // Criterio: 'archetype' sulla stessa riga di `slotType` (letterale o `slotType = … ? 'archetype' : …`), oppure `slotType: <variabile>` nel file e
        // 'archetype' passato come ultimo argomento di una chiamata (`cf('X', 2, undefined, 'archetype')`, caso di innateSpellStats.test.ts).
        // Un criterio piu' largo (qualunque 'archetype' vicino a slotType) dava falsi positivi: `kind: 'archetype'` di una fonte di incantesimi, commenti.
        // Limite: non vede un valore costruito in un altro file (helper importato) ne' concatenazioni.
        const sameLine = /\bslotType\b[^\n]*'archetype'/.test(source);
        const viaVariable = /\bslotType:\s*[A-Za-z_]\w*\s*[,}]/.test(source) && /,\s*'archetype'\s*\)/.test(source);
        if (!sameLine && !viaVariable) continue;
        if (/freeArchetype/.test(source)) continue;
        if (!/\brecalculateCharacter\b/.test(source)) continue;
        found.push(path.relative(SRC, full).split(path.sep).join('/'));
    }
    return found.sort();
}

describe('fixture di test con slotType archetype', () => {
    it('quelle che ricalcolano nominano freeArchetype, tranne l\'elenco chiuso', () => {
        const known = new Set(KNOWN_FILES.map((k) => k.file));
        expect(offenders().filter((f) => !known.has(f))).toEqual([]);
    });
    it('l\'elenco chiuso non contiene voci che non servono piu\'', () => {
        const now = new Set(offenders());
        expect(KNOWN_FILES.map((k) => k.file).filter((f) => !now.has(f))).toEqual([]);
    });
});
