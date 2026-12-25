/**
 * Fix QA R1 (qa-lotti-r1-r2.md, 4 anomalie fuori lista): riga con segnaposto grezzo di Armatura Cromatica, pulsanti di Immagini Frantumate / Effluvio Caustico, «solo se: Sonno, Paralisi».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { wandOwnRolls } from './namedWands';
import { formatRollAtoms } from './rollAtomLabel';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const item = (name: string): EquippedItem => ({ id: gear(name).id, instanceId: 'i-1', name, bulk: 0, quantity: 1, equipped: true, invested: true } as unknown as EquippedItem);

describe('Anomalia 1: nessun segnaposto grezzo nel pannello situazionale con la Bacchetta della Raffica Cromatica', () => {
    it('nessun effetto del pannello ha un tipo con graffe, per ogni rango della bacchetta', () => {
        for (const name of ['Wand of Chromatic Burst (4th-rank)', 'Wand of Chromatic Burst (7th-rank)']) {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 10, equipment: [item(name)] } as Character);
            const eff = collectSituationalEffects(c);
            const all = [...eff.groups.flatMap(g => g.effects), ...eff.unresolved, ...eff.rollModifiers];
            for (const e of all) expect(String(e.type ?? ''), `${name}: ${e.source.name}`).not.toContain('{');
            expect(all.some(e => e.kind === 'damage-alteration' && /Chromatic/i.test(e.source.name))).toBe(false);
        }
    });
});

describe('Anomalia 2 e 3: i danni propri della bacchetta', () => {
    it('Immagini Frantumate: l\'unico danno è il «5 tagliente» di quando un\'immagine è distrutta (testo del Treasure Vault), con tiro fisso', () => {
        expect(wandOwnRolls(gear('Wand of Shattering Images').id)).toEqual([{ formula: '5', type: 'slashing', persistent: false }]);
    });
    it('Effluvio Caustico: quattro danni nel testo (area, oggetto non tenuto, oggetto tenuto, oggetto indossato), due pulsanti distinti: 1d6 acido e 1d6 acido persistente', () => {
        expect(wandOwnRolls(gear('Wand of Caustic Effluence').id)).toEqual([
            { formula: '1d6', type: 'acid', persistent: false },
            { formula: '1d6', type: 'acid', persistent: true },
        ]);
    });
    it('le altre bacchette con più tiri diversi restano come prima (nessuna fusione di tiri diversi)', () => {
        expect(wandOwnRolls(gear('Wand of Smoldering Fireballs (3rd-Rank Spell)').id)).toEqual([{ formula: '1d6', type: 'fire', persistent: true }]);
    });
});

describe('Anomalia 4: «solo se» dei tiri salvezza contro sonno e paralisi', () => {
    const ctx = (lang: 'it' | 'en') => ({ t: (k: string) => ((lang === 'it' ? italian : english) as Record<string, string>)[k] ?? k, language: lang });
    it('italiano: «contro il sonno, contro la paralisi» (minuscolo, con «contro»)', () => {
        expect(formatRollAtoms(['sleep', 'paralysis'], ctx('it'))).toBe('contro il sonno, contro la paralisi');
    });
    it('inglese: «against sleep, against paralysis»', () => {
        expect(formatRollAtoms(['sleep', 'paralysis'], ctx('en'))).toBe('against sleep, against paralysis');
    });
});
