/**
 * Scansione di tutto il catalogo: ogni bastone (arma con il tratto `staff`) produce i suoi incantesimi, ogni incantesimo elencato si risolve su un incantesimo
 * caricato, ogni nota ha la sua forma italiana e ogni bastone ha il nome italiano. Le eccezioni sono liste chiuse con il motivo: una voce nuova che non
 * si legge fa fallire il test invece di sparire in silenzio.
 */
import { describe, expect, it } from 'vitest';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { fixKnownStaffList } from '../data/errataSystem';
import { getCatalogStaves, getStaffDefinition, parseStaffList, STAFF_LIST_EXCEPTIONS, STAFF_QUALIFIERS_IT_KEYS } from './staves';

const staves = getCatalogStaves();

/** Bastoni del catalogo con il tratto `staff` che NON hanno un elenco di incantesimi proprio, con il motivo (lista chiusa) */
const NO_OWN_LIST: Record<string, string> = {
    "Bounty's Light": 'funziona come una Staff of Fire (Greater): la lista è quella di quel bastone (rimando «functions as», risolto da staves.ts)',
};

/** Attivazioni e regole speciali di un bastone NON modellate (solo il lancio da elenco lo è): elencate qui per nome, mai ignorate in silenzio */
const SPECIAL_TEXT_NOT_MODELLED = 'Activate diversi da «Cast a Spell» (azioni proprie del bastone), regole dei dati (bonus a prove e tiri salvezza) e note dell\'incantesimo: leggile nella descrizione dell\'oggetto';

describe('Catalogo dei bastoni', () => {
    it('ci sono bastoni nel catalogo e il parser li legge', () => {
        // 175 armi con il tratto `staff` (153 della cartella equipment + 22 di altri pacchetti), 23 oggetti (i bastoni-strumento)
        // e il Corno della Ruggine, che conta come un bastone senza averne il tratto
        expect(staves.length).toBe(199);
    });

    it('ogni bastone ha un elenco di incantesimi (o è nella lista chiusa) e ogni incantesimo elencato si risolve', () => {
        const noList: string[] = [];
        const unresolved: string[] = [];
        for (const w of staves) {
            // lo stesso testo che legge staves.ts: l'errata rimette Plant Form (6°) nel Fluid Form Staff (Major), che nei dati punta alle abilità del famiglio
            const groups = parseStaffList(fixKnownStaffList(w.name, w.rawDescription || w.description || ''));
            const def = getStaffDefinition(w.id);
            if (!def) { noList.push(w.name); continue; }
            if (groups.length === 0) continue; // «functions as»: la lista è quella del bastone indicato
            const listed = groups.flatMap(g => g.spells.map(s => `${g.rank}:${s.label ?? s.name}`));
            const got = new Set(def.spells.map(s => s.rank));
            for (const g of groups) if (!got.has(g.rank)) unresolved.push(`${w.name} (rango ${g.rank})`);
            if (def.spells.length !== listed.length) {
                const have = def.spells.map(s => s.rank);
                unresolved.push(`${w.name}: ${listed.length} elencati, ${def.spells.length} risolti (${listed.filter((_, i) => have[i] === undefined).join(', ')})`);
            }
        }
        expect(noList.filter(n => !(n in NO_OWN_LIST) && !STAFF_LIST_EXCEPTIONS.includes(n))).toEqual([]);
        expect(unresolved).toEqual([]);
        // non vuoto: 174 bastoni con elenco, oltre 1.800 incantesimi elencati nei dati, tutti risolti (tranne le abilità del famiglio, che non sono incantesimi)
        const total = staves.reduce((n, w) => n + (getStaffDefinition(w.id)?.spells.length ?? 0), 0);
        expect(total).toBeGreaterThan(1790);
        expect(staves.filter(w => getStaffDefinition(w.id)).length).toBe(staves.length);
        // un bastone a molti ranghi: Staff of Sieges ha incantesimi dal trucchetto al 9°; Confusing Colors{Scintillating Pattern} e Floating Disk (etichetta remaster) si risolvono
        const sieges = getStaffDefinition(staves.find(w => w.name === 'Staff of Sieges')!.id)!;
        expect(Math.max(...sieges.spells.map(s => s.rank))).toBe(9);
        expect(sieges.spells.filter(s => s.rank === 8).map(s => s.spell.name).some(n => /Scintillating Pattern|Confusing Colors/.test(n))).toBe(true);
        expect(getStaffDefinition(staves.find(w => w.name === 'Staff of the Magi')!.id)!.spells.filter(s => s.rank === 0)).toHaveLength(4);
    });

    it('la lista chiusa dei senza-lista si riduce a una voce che ha davvero un rimando funzionante', () => {
        for (const name of Object.keys(NO_OWN_LIST)) {
            const w = staves.find(s => s.name === name)!;
            expect(w, name).toBeDefined();
            expect(parseStaffList(w.rawDescription || '').length, name).toBe(0);
            expect(getStaffDefinition(w.id)?.spells.length, name).toBeGreaterThan(0);
        }
    });

    it('ogni incantesimo elencato cade in un rango tra 0 e 10 e ogni gruppo ha almeno un incantesimo', () => {
        for (const w of staves) {
            for (const g of parseStaffList(w.rawDescription || '')) {
                expect(g.rank, w.name).toBeGreaterThanOrEqual(0);
                expect(g.rank, w.name).toBeLessThanOrEqual(10);
                expect(g.spells.length, `${w.name} ${g.rank}`).toBeGreaterThan(0);
            }
        }
    });

    it('ogni nota («snakes only»…) ha la sua forma italiana', () => {
        const all = new Set<string>();
        for (const w of staves) for (const g of parseStaffList(w.rawDescription || '')) for (const s of g.spells) if (s.qualifier) all.add(s.qualifier);
        expect([...all].filter(q => !STAFF_QUALIFIERS_IT_KEYS.includes(q))).toEqual([]);
    });

    it('ogni bastone ha il nome italiano nel catalogo', () => {
        const missing = staves.map(w => w.name).filter(name => !getContentNameIt('equipment', name));
        expect(missing).toEqual([]);
    });

    it('i bastoni con attivazioni o regole proprie sono noti e dichiarati (elenco in lettura, non modellato)', () => {
        const special = staves.filter(w => (w.rawDescription?.match(/<strong>Activate/g) ?? []).length > 1);
        expect(special.length).toBeGreaterThan(0);
        expect(SPECIAL_TEXT_NOT_MODELLED.length).toBeGreaterThan(0);
        // ogni bastone speciale ha comunque l'elenco: il lancio da elenco funziona anche per loro
        for (const w of special) expect(getStaffDefinition(w.id), w.name).toBeDefined();
    });

    it('il catalogo caricato contiene i bastoni di esempio del brief', () => {
        const names = new Set([...getWeapons(), ...getGear()].map(w => w.name));
        for (const n of ['Staff of Fire', 'Staff of Healing', 'Staff of Sieges', 'Animal Staff', 'Drums of War', "Entertainer's Lute"]) expect(names.has(n), n).toBe(true);
        // i bastoni-strumento sono oggetti, non armi: il lancio vale per tutti e due i tipi
        expect(getStaffDefinition(getGear().find(g => g.name === 'Drums of War')!.id)?.spells.length).toBeGreaterThan(0);
    });
});
