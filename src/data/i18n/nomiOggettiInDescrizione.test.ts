/**
 * QA giro K: il nome INGLESE di un oggetto non deve restare dentro il testo italiano di una description
 * («Infondi al thundering fury dadao…»). Scansione permanente di equipment.it.json + equipment-combat.it.json:
 * - il nome inglese (senza qualificatore tra parentesi) dell'oggetto stesso;
 * - i nomi inglesi di altri oggetti (di almeno due parole) che hanno un nome italiano diverso.
 * Si ignorano rimandi @UUID/@Damage/@Check, tiri [[...]], tag HTML e le parentesi «(nome inglese)» messe apposta a fianco del nome italiano.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const I18N = __dirname;
const EQUIPMENT = join(__dirname, '..', 'pf2e', 'equipment');

type Dict = { names: Record<string, string>; descriptions: Record<string, string> };
const leggi = (f: string): Dict => JSON.parse(readFileSync(join(I18N, f), 'utf8')) as Dict;

const base = (n: string): string => n.replace(/\s*\(.*\)$/, '');
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Pezzi che non sono testo: rimandi @X[...]{...}, tiri [[...]]{...}, tag HTML (sostituiti da spazi: gli offset restano). */
const MASCHERA = /@[A-Za-z]+\[(?:[^[\]]|\[[^\]]*\])*\](\{[^}]*\})?|\[\[[^\]]*\]\](\{[^}]*\})?|<[^>]+>/g;

/** Forme brevi inglesi → nome italiano dell'oggetto a cui si riferiscono (decisione coordinatore: nessun termine nuovo). */
const FORME_BREVI: [string, string][] = [['flawed orb', "Sfera Difettosa della Stirpe dei Draghi d'Oro"]];

describe('nomi inglesi degli oggetti dentro le description italiane', () => {
    it('nessuna description italiana contiene il nome inglese di un oggetto con nome italiano diverso', () => {
        const a = leggi('equipment.it.json');
        const b = leggi('equipment-combat.it.json');
        const descrizioni: Record<string, string> = { ...a.descriptions, ...b.descriptions };
        const nomi: Record<string, string> = { ...a.names, ...b.names };

        const oggetti: { id: string; name: string }[] = [];
        for (const f of readdirSync(EQUIPMENT)) {
            if (!f.endsWith('.json') || f.startsWith('_')) continue;
            const j = JSON.parse(readFileSync(join(EQUIPMENT, f), 'utf8')) as { _id: string; name: string };
            oggetti.push({ id: j._id, name: j.name });
        }

        // nome inglese (base) -> nome italiano (base), solo dove sono diversi
        const candidati = new Map<string, string>();
        for (const o of oggetti) {
            const it = nomi[o.name] ?? nomi[base(o.name)];
            if (!it) continue;
            const ib = base(it);
            if (ib.toLowerCase() === base(o.name).toLowerCase()) continue;
            if (!candidati.has(base(o.name)) || o.name === base(o.name)) candidati.set(base(o.name), ib);
        }
        // forme brevi inglesi di nomi di oggetti (non sono un nome intero ma restano inglesi nel testo)
        for (const [breve, it] of FORME_BREVI) candidati.set(breve, it);
        const elenco = [...candidati.keys()].sort((x, y) => y.length - x.length);
        const re = new RegExp(`(?<![\\p{L}\\-])(${elenco.map(esc).join('|')})(?![\\p{L}\\-])`, 'giu');

        const rimasti: string[] = [];
        for (const o of oggetti) {
            const raw = descrizioni[o.id] ?? descrizioni[o.name];
            if (typeof raw !== 'string') continue;
            const mascherato = raw.replace(MASCHERA, m => ' '.repeat(m.length));
            const proprio = base(o.name).toLowerCase();
            re.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = re.exec(mascherato))) {
                const en = m[0];
                // le parole singole contano solo se sono il nome dell'oggetto stesso
                if (en.toLowerCase() !== proprio && en.split(/\s+/).length < 2) continue;
                // «uno yo-yo (bandalore)»: nome inglese messo apposta tra parentesi
                if (mascherato[m.index - 1] === '(' && mascherato[m.index + en.length] === ')') continue;
                rimasti.push(`${o.name} (${o.id}): «${en}» → ${candidati.get(elenco.find(x => x.toLowerCase() === en.toLowerCase())!)} | …${raw.slice(Math.max(0, m.index - 30), m.index + en.length + 20)}…`);
            }
        }
        expect(rimasti).toEqual([]);
    });

    it('nessuna virgola attaccata alla parola dopo («lo yo-yo,un utente»)', () => {
        const a = leggi('equipment.it.json');
        const b = leggi('equipment-combat.it.json');
        const guasti: string[] = [];
        for (const [id, raw] of Object.entries({ ...a.descriptions, ...b.descriptions })) {
            const testo = raw.replace(MASCHERA, m => ' '.repeat(m.length));
            for (const m of testo.matchAll(/[a-zà-ù],[A-Za-zÀ-ù]/g)) guasti.push(`${id}: …${raw.slice(Math.max(0, m.index! - 20), m.index! + 25)}…`);
        }
        expect(guasti).toEqual([]);
    });
});
