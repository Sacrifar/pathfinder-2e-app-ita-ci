/**
 * Fixture QA di Sacred Form e delle avvertenze delle forme (docs/report/fix-sacred-form-arma.md): Chierici di 15° livello che possono lanciare Sacred Form
 * al 6° e all'8° rango, e un Kitsune Druido con le forme preparate e Rampaging Form.
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { getBattleForms } from '../../data/battleForms';
import { getDeities } from '../../data/deities';
import { computeBattleFormView } from '../battleFormView';
import { getBattleFormFamilyOptions, hasBattleFormTab } from '../battleFormTab';
import { getSacredFormWeaponOptions } from '../battleFormSacredWeapon';

const deity = (name: string) => () => ({ deityId: getDeities().find(d => d.name === name)!.id });

/** I Colpi della linguetta con l'arma preferita scelta: [slug, attacco, formula totale, tratti di portata] */
const strikes = (c: Character, weapon: string, rank: number) => computeBattleFormView(
    { ...c, sacredFormWeapon: weapon }, { formId: getBattleForms().find(f => f.family === 'Sacred Form')!.id, rank, source: 'spell' },
)!.strikes.map(s => [s.slug, s.attack, s.damage.totalFormula, s.traits.filter(t => t.startsWith('reach'))]);

const flagsOf = (c: Character, name: string, rank: number, choices?: (flag: string) => Record<string, string>) => {
    const def = getBattleForms().find(f => f.name === name)!;
    return computeBattleFormView(c, { formId: def.id, rank, source: 'spell', ...(choices ? { choices: choices(def.choices[0].flag) } : {}) })!.flags;
};

const base = (no: number, file: string, name: string): Pick<QaSpec, 'file' | 'no' | 'name' | 'cls' | 'level' | 'classKey' | 'boosts' | 'specialization' | 'spells'> => ({
    file, no, name, cls: 'Cleric', level: 15, classKey: 'wis', boosts: ['str', 'dex', 'con', 'wis'], specialization: 'doctrine_cloistered',
    spells: { prepared: { 6: ['Sacred Form'], 8: ['Sacred Form'] } },
});

export const QA_SPECS_SACRED_FORM: QaSpec[] = [
    {
        ...base(861, 'SF1-chierico-iomedae-forma-sacra-L15', 'Chierico Forma Sacra Iomedae QA L15'),
        note: 'Sacred Form: Iomedae (spada lunga +2 impugnata). Arma preferita in mischia: 3d8, portata 3 m all\'8° grado, attacco proprio contro quello della forma',
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 2 } }],
        patch: deity('Iomedae'),
        check: c => {
            expect(hasBattleFormTab(c)).toBe(true);
            expect(getSacredFormWeaponOptions(c).map(o => o.id)).toEqual(['longsword']);
            // attacco proprio: 15 (livello) + 4 (esperto nell'arma preferita) + 5 (For) + 2 (runa) = 26, più alto di +21
            expect(strikes(c, 'longsword', 6)).toEqual([['sacred-armament', 26, '3d8+8+1d6', []]]);
            expect(strikes(c, 'longsword', 8)).toEqual([['sacred-armament', 28, '3d8+15+1d6', ['reach-10']]]);
            // armamento generico: solo il +21 della forma, anche se il Pugno del PG è più alto
            expect(strikes(c, '', 6)).toEqual([['sacred-armament', 21, '3d6+8+1d6', []]]);
        },
    },
    {
        ...base(862, 'SF2-chierico-erastil-forma-sacra-L15', 'Chierico Forma Sacra Erastil QA L15'),
        note: 'Sacred Form: Erastil (arco lungo). Arma preferita a distanza: 3d8+6 (+12 all\'8° grado), incremento di gittata 30 m',
        patch: deity('Erastil'),
        check: c => {
            expect(getSacredFormWeaponOptions(c).map(o => o.id)).toEqual(['longbow']);
            // attacco proprio: 15 + 4 + 4 (Des) = 23, più alto di +21
            expect(strikes(c, 'longbow', 6)).toEqual([['sacred-armament', 23, '3d8+6+1d6', []]]);
        },
    },
    {
        ...base(863, 'SF3-chierico-pharasma-forma-sacra-L15', 'Chierico Forma Sacra Pharasma QA L15'),
        note: 'Sacred Form: Pharasma (pugnale, semplice d4). Dado d6, Colpo in mischia +8 e Colpo da lancio +6 con incremento 3 m',
        patch: deity('Pharasma'),
        check: c => {
            expect(getSacredFormWeaponOptions(c).map(o => o.id)).toEqual(['dagger']);
            expect(strikes(c, 'dagger', 6)).toEqual([['sacred-armament', 24, '3d6+8+1d6', []], ['sacred-armament-thrown', 23, '3d6+6+1d6', []]]);
        },
    },
    {
        // Anche un incantesimo di forma: il solo talento Rampaging Form (senza tratto metamorfosi) non apre la linguetta «Forma»
        file: 'SF4-kitsune-druido-forme-L17', no: 864, name: 'Kitsune Avvertenze Forme QA L17', cls: 'Druid', level: 17, ancestry: 'Kitsune', classKey: 'wis',
        specialization: 'Untamed Order', spells: { prepared: { 5: ['Elemental Form', 'Plant Form'] } },
        feats: [{ feat: 'Rampaging Form', slot: 'ancestry', level: 17 }],
        note: 'Avvertenze delle forme: Forma Elementale (fuoco) ha le mani; Forma Vegetale arborea può parlare; Rampaging Form lascia il trucchetto della forma',
        check: c => {
            expect(hasBattleFormTab(c)).toBe(true);
            expect(getBattleFormFamilyOptions(c).families.map(f => f.family)).toEqual(expect.arrayContaining(['Elemental Form', 'Plant Form', 'Rampaging Form']));
            expect(flagsOf(c, 'Elemental Form', 5, flag => ({ [flag]: 'fire' }))).toMatchObject({ hasHands: true, canCast: false });
            expect(flagsOf(c, 'Plant Form (Arboreal)', 5)).toMatchObject({ canSpeak: true, canCast: false });
            expect(flagsOf(c, 'Rampaging Form', 5)).toMatchObject({ castsFormCantrip: true, canCast: false });
        },
    },
];
