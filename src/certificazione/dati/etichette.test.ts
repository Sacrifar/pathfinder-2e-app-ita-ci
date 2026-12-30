/**
 * Banco, controlli su tutti i dati, punto 2: etichette. Ogni testo d'interfaccia che in inglese nomina un termine di regola usa in italiano la
 * parola del glossario (`docs/GLOSSARIO-IT.md`). Gli scarti noti stanno uno per uno in `eccezioniEtichette.ts`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fuoriRegistro } from './eccezioni';
import { ACCENTI_ROVINATI, SCARTI_ETICHETTE, SCARTI_TERMINI_TESTI } from './eccezioniEtichette';
import { TERMINI, TERMINI_NEI_TESTI, accentoRovinato, confrontabile, coppieDi, terminiDi, tutteLeCoppie, type Coppia } from './etichette';
import { descrizione, grezzi, tabellaIt } from './grezzi';

/** Condizioni che il glossario non elenca: la parola italiana sta solo in `etichette.ts`, finché il glossario non le aggiunge */
const FUORI_GLOSSARIO = ['Controlled', 'Deafened', 'Fleeing', 'Invisible', 'Paralyzed', 'Petrified'];

const TABELLE = { feats: ['feats'], spells: ['spells'], equipment: ['equipment-combat', 'equipment'], actions: ['actions'], conditions: ['conditions'], backgrounds: ['backgrounds'] };

/** Le descrizioni del catalogo, inglese grezzo e italiano */
const descrizioni = (): Coppia[] => Object.entries(TABELLE).flatMap(([cartella, tabelle]) => {
    const testi: Record<string, string> = Object.assign({}, ...tabelle.map(t => tabellaIt(t).descriptions));
    return grezzi(cartella).flatMap(v => testi[v._id] ? [{ dove: `${cartella}/${v._id} ${v.name}`, en: descrizione(v), it: testi[v._id] }] : []);
});

describe('banco dati: etichette col termine del glossario', () => {
    it('ogni termine cercato è una riga del glossario', () => {
        const righe = readFileSync(join(process.cwd(), 'docs', 'GLOSSARIO-IT.md'), 'utf8').split('\n');
        const libero = (t: (typeof TERMINI)[number]): RegExp => new RegExp(t.nome.replace(/^danno /, ''), 'i');
        const senza = TERMINI.filter(t => !righe.some((r, i) => { const due = `${r} ${righe[i + 1] ?? ''}`; return libero(t).test(due) && t.it.test(due); })).map(t => t.nome);
        expect(senza).toEqual(FUORI_GLOSSARIO);
    });

    it('l\'italiano di ogni coppia nomina gli stessi termini dell\'inglese', () => {
        const coppie = tutteLeCoppie();
        expect(coppie.length).toBeGreaterThan(12000);
        let confronti = 0;
        const trovati: Record<string, string[]> = {};
        for (const c of coppie.filter(confrontabile)) {
            const { nominati, mancanti } = terminiDi(c);
            confronti += nominati.length;
            if (mancanti.length) trovati[c.dove] = [...new Set([...(trovati[c.dove] ?? []), ...mancanti])];
        }
        expect(confronti).toBeGreaterThan(4000);
        expect(fuoriRegistro(trovati, SCARTI_ETICHETTE, /./)).toEqual([]);
    });

    it('le descrizioni del catalogo nominano gli stessi termini dell\'inglese', () => {
        const testi = descrizioni();
        expect(testi.length).toBeGreaterThan(15000);
        let confronti = 0;
        const trovati: Record<string, string[]> = {};
        for (const c of testi) {
            const { nominati, mancanti } = terminiDi(c, TERMINI_NEI_TESTI);
            confronti += nominati.length;
            if (mancanti.length) trovati[c.dove] = mancanti;
        }
        expect(confronti).toBeGreaterThan(10000);
        expect(fuoriRegistro(trovati, SCARTI_TERMINI_TESTI, /./)).toEqual([]);
    });

    it('nessuna lettera accentata rovinata, nelle etichette e nelle descrizioni del catalogo', () => {
        const trovati: Record<string, string[]> = {};
        for (const c of [...tutteLeCoppie(), ...descrizioni()]) { const pezzo = accentoRovinato(c); if (pezzo) trovati[c.dove] = [pezzo]; }
        expect(fuoriRegistro(trovati, ACCENTI_ROVINATI, /./)).toEqual([]);
    });
});

describe('banco dati: il controllo delle etichette diventa rosso', () => {
    const mancanti = (en: string, it: string): string[] => terminiDi({ en, it }).mancanti;

    it('un termine reso con un\'altra parola', () => {
        expect(mancanti('The target is off-guard', 'Il bersaglio è colto di sorpresa')).toEqual(['Off-Guard']);
        expect(mancanti('+1 circumstance bonus to AC', '+1 bonus circostanziale alla CA')).toEqual(['circumstance']);
        expect(mancanti('2d6 slashing damage', '2d6 danni da taglio')).toEqual(['danno slashing']);
        expect(mancanti('Expert in Stealth', 'Maestro in Furtività')).toEqual(['expert']);
        expect(terminiDi({ en: 'If you\'re a master in Stealth, attempt a Thievery check', it: 'Se sei esperto in Furtività, tenta una prova di Furtività' }, TERMINI_NEI_TESTI).mancanti).toEqual(['Thievery', 'master']);
        expect(mancanti('Your fly Speed', 'La tua rapidità di volo')).toEqual(['Speed']);
        expect(mancanti('Fire', 'Freddo')).toEqual(['danno fire']);
    });

    it('il termine giusto, coniugato o al plurale, e le parole comuni non contano', () => {
        expect(mancanti('Creatures are off-guard', 'Le creature sono impreparate')).toEqual([]);
        expect(mancanti('The nature of the curse', 'L\'indole della maledizione')).toEqual([]);
        expect(mancanti('{archetype} needs 2 feats', '{archetype} richiede 2 talenti')).toEqual([]);
        expect(confrontabile({ en: 'Rage', it: '<p>Entri in uno stato di frenesia.</p>' })).toBe(false);
    });

    it('una lettera accentata rovinata, non una domanda vera', () => {
        expect(accentoRovinato({ en: 'at its usual speed.', it: 'alla velocit? normale.' })).toBe('velocit? normale.');
        expect(accentoRovinato({ en: 'It is.', it: 'Ã¨ così' })).toBeDefined();
        expect(accentoRovinato({ en: 'Use Whodunnit? more than once', it: 'Usa Chi l\'ha Fatto? più di una volta' })).toBeUndefined();
        expect(accentoRovinato({ en: 'Delete it.', it: 'Lo elimini? Sicuro' })).toBeUndefined();
    });

    it('le coppie si leggono da campi, scelte di lingua e tabelle', () => {
        const sorgente = `const a = { name: 'Fire', nameIt: 'Fuoco' }; const b = { en: 'Cold', it: 'Freddo' };
            const c = language === 'it' ? \`Danno \${n}\` : \`Damage \${n}\`; const TIPI_IT = { Acid: 'Acido' }; const altro = { Void: 'Vuoto' };`;
        expect(coppieDi('x.ts', sorgente).map(c => [c.en, c.it])).toEqual([['Fire', 'Fuoco'], ['Cold', 'Freddo'], ['Damage {}', 'Danno {}'], ['Acid', 'Acido']]);
    });
});
