/**
 * QA giro E (KO 4), controllo della causa e non del singolo caso: le spunte nate da una RollOption che una `ItemAlteration` legge (lotto E1) devono avere un
 * nome italiano. Ogni atomo passa da: frase propria (`situational.situation.<atomo>`), talento omonimo, entità col nome tradotto, e ora dall'etichetta Foundry
 * della regola o dal nome dell'oggetto che la possiede. Gli atomi che restano senza traduzione sono elencati qui (ratchet: un atomo nuovo o uno risolto
 * rende il test rosso, così l'elenco non si dimentica). Le etichette inglesi sono in attesa di una traduzione approvata (termini nuovi).
 */
import { describe, expect, it } from 'vitest';
import { getArmor, getFeats, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { hasFixedRollOptionName, rollOptionToggleName, ROLL_OPTION_LABEL_IT } from './rollOptionToggleName';

const t = (k: string) => (italian as Record<string, string>)[k] ?? k;

// Eccezioni: nessuna. Ogni spunta ha un nome italiano (tabella per atomo, etichetta Foundry tradotta, nome dell'oggetto con o senza il grado).
// Un atomo nuovo senza nome rende rosso il test: aggiungerlo a ROLL_OPTION_NAME / ROLL_OPTION_LABEL_IT di rollOptionToggleName.ts.
const ENGLISH_LABEL_ONLY: string[] = [];
const NO_UNIQUE_NAME: string[] = [];
// Nome uguale in italiano e in inglese per scelta: «Amp» è il nome italiano del privilegio (it.ts, psychic.amp.tab)
const SAME_NAME_LEGIT: string[] = ['amp-spell'];
// Nomi ancora in inglese in attesa di una resa (elenco vuoto: `bolt-of-war` è uscito con la resa «Balestra da Guerra Jistkan – Dardo di Guerra», decisa dal coordinatore)
const SAME_NAME_TO_TRANSLATE: string[] = [];

function itemAlterationToggles(): Map<string, string> {
    const atoms = new Map<string, string>();
    const sources = [...getGear(), ...getFeats(), ...getWeapons(), ...getArmor(), ...getShields()] as Array<{ name: string; rules?: Array<Record<string, unknown>> }>;
    for (const src of sources) {
        const rules = src.rules ?? [];
        for (const r of rules) {
            if (r.key !== 'RollOption' || r.toggleable !== true || typeof r.option !== 'string') continue;
            const option = r.option;
            if (rules.some(x => x.key === 'ItemAlteration' && JSON.stringify(x.predicate ?? []).includes(option))) atoms.set(option, typeof r.label === 'string' ? r.label : '');
        }
    }
    return atoms;
}

describe('spunte delle ItemAlteration: nome italiano', () => {
    it('Fighter\'s Fork e Grasping Reach hanno il nome italiano; gli altri atomi senza nome sono quelli elencati', () => {
        const featSlugs = new Set(getFeats().map(f => f.id));
        const toggles = itemAlterationToggles();
        expect(toggles.size).toBeGreaterThan(40);
        const noName: string[] = []; const englishOnly: string[] = []; const sameInBoth: string[] = [];
        for (const [atom, label] of toggles) {
            const last = atom.split(':').pop()!;
            const known = t(`situational.situation.${atom}`) !== `situational.situation.${atom}`;
            if (known || featSlugs.has(last) || resolveAtomEntityName('named', last, 'it', t)) continue;
            const name = rollOptionToggleName(atom, 'it');
            // Nome italiano uguale a quello inglese tra gli atomi che il pannello risolve con rollOptionToggleName: un nome inglese dimenticato, salvo le eccezioni legittime
            if (name && name === rollOptionToggleName(atom, 'en')) sameInBoth.push(atom);
            if (!name) noName.push(atom);
            else if (label.startsWith('PF2E.') && !hasFixedRollOptionName(atom) && !ROLL_OPTION_LABEL_IT[label] && !/^PF2E\.Trait/.test(label)) englishOnly.push(atom);
        }
        expect(noName.sort()).toEqual(NO_UNIQUE_NAME);
        expect(sameInBoth.sort()).toEqual([...SAME_NAME_LEGIT, ...SAME_NAME_TO_TRANSLATE].sort());
        expect(englishOnly.sort()).toEqual(ENGLISH_LABEL_ONLY);
        expect(toggles.has('fighters-fork:fluid-length')).toBe(true);
        expect(toggles.has('grasping-reach')).toBe(true);
        expect(rollOptionToggleName('fighters-fork:fluid-length', 'it')).toBe('Lunghezza Fluida');
        expect(rollOptionToggleName('bolt-of-war', 'it')).toBe('Balestra da Guerra Jistkan – Dardo di Guerra');
        expect(featSlugs.has('grasping-reach')).toBe(true);
    });
});
