/**
 * L5-8c: numeri propri dell'Esemplare che non stanno nei 16 campi base della spec di riferimento.
 * Valori scritti a mano da War of Immortals (cap. "Exemplar", righe ~1377-1500 e ikon ~1955-2170), non dalle funzioni del motore:
 * - Humble Strikes (1°): con un'arma semplice il dado di danno sale di un passo (Staff d4 → d6); Spirit Striking e Greater Spirit Striking
 *   (7°/15°) si sommano come per l'arma marziale della spec;
 * - Immanence (scintilla divina nell'ikon): bonus di STATO, valgono solo mentre la scintilla è nell'ikon (non quando è stata espulsa
 *   dalla Trascendenza né quando non c'è un ikon attivo) e solo per l'ikon che la ospita: Scar of the Survivor +1 Tempra, Bands of Imprisonment
 *   +1 Volontà e resistenza mentale pari a metà livello, Gaze Sharp as Steel +1 Percezione, Victor's Wreath +1 ai tiri per colpire,
 *   Thousand-League Sandals +10 piedi alla Velocità; l'immanenza non sposta nessun altro numero.
 * Tutto parte dai valori già fissati a mano nelle àncore della spec `exemplar` (nessun numero qui viene dall'output del motore).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { buildReference, findWeaponData } from './buildReference';
import { gearAt } from './oracle';
import { readSheet } from './readSheet';
import type { SheetReading } from './readSheet';
import type { ReferenceSpec, WeaponGear } from './referenceSpec';
import { IKON } from '../exemplarImmanence';
import spec from './specs/exemplar';

const LEVELS = [1, 5, 10, 20] as const;

// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 C)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

/** Runa colpitrice e di potenza per livello (stesso schema della spec) */
const RUNES: Record<number, { potency: 0 | 1 | 2 | 3; striking: 0 | 1 | 2 | 3 }> = {
    1: { potency: 0, striking: 0 }, 5: { potency: 1, striking: 1 }, 10: { potency: 2, striking: 1 }, 20: { potency: 3, striking: 3 },
};

// Humble Strikes: Staff d4 → d6. Danno scritto a mano: dadi della runa colpitrice + For + Spirit Striking
const STAFF_DAMAGE: Record<number, string> = {
    1: '1d6+3', // For +3
    5: '2d6+4', // striking, For +4, Spirit Striking dal 7
    // Lotto H1 (old values '2d6+6' and '4d6+11', Spirit Striking summed into the total): the spirit damage is a value of its own, not part of the bludgeoning formula (Player Core, «Damage Rolls»)
    10: '2d6+4', // striking, For +4 (Spirit Striking esperto: +2 spirituale a parte)
    20: '4d6+5', // major striking, For +5 (Greater Spirit Striking maestro: +6 spirituale a parte)
};

function build(overrides: Partial<ReferenceSpec>, level: number, weapon?: WeaponGear): { character: Character; sheet: SheetReading } {
    return quietly(() => {
        const variant: ReferenceSpec = { ...spec, ...overrides };
        const character = buildReference(variant, level);
        const gear = weapon ?? gearAt(variant, level).weapon;
        const entry = gear ? character.equipment.find(e => e.id === findWeaponData(gear).id) : undefined;
        return { character, sheet: readSheet(character, gear && entry ? { gear, entry } : undefined) };
    });
}

describe.each(LEVELS)('Esemplare di riferimento, livello %i: Humble Strikes con un\'arma semplice', level => {
    it('Staff: dado d6 (un passo sopra d4), Spirit Striking nel danno, stesso attacco della spada lunga', () => {
        const weapon: WeaponGear = { ...staff, ...RUNES[level] };
        const { sheet } = build({ gear: { 1: { armor: gearAt(spec, level).armor, weapon } } }, level);
        // Armi semplici e marziali hanno gli stessi passi di rango: l'attacco coincide con quello della spada lunga della spec
        expect(sheet.attack).toBe(spec.anchors[level].attack);
        expect(sheet.damage).toBe(STAFF_DAMAGE[level]);
    });
});

// Immanenza: (ikon con la scintilla) → numeri che cambiano rispetto alle àncore. Tutto il resto resta uguale.
interface Case { name: string; ikon: string; delta: Partial<Record<'fortitude' | 'will' | 'perception' | 'attack', number>> }
const CASES: Case[] = [
    { name: 'Scar of the Survivor', ikon: IKON.scar, delta: { fortitude: 1 } },
    { name: 'Bands of Imprisonment', ikon: IKON.bands, delta: { will: 1 } },
    { name: 'Gaze Sharp as Steel', ikon: IKON.gaze, delta: { perception: 1 } },
    { name: "Victor's Wreath", ikon: IKON.wreath, delta: { attack: 1 } },
];
const SELECTED = [IKON.scar, IKON.bands, IKON.gaze, IKON.wreath];
// Aspettativa aggiornata (SF2, correttivo victor): senza il talento Additional Ikon (4° ikon, livello 8) contano solo i primi 3 ikon scelti
// (getUsableIkonIds / getMaxIkons: War of Immortals, Additional Ikon «You gain a fourth ikon»). Prima questo test metteva Victor's Wreath come
// 4° ikon senza il talento e si aspettava il +1 all'attacco: la scintilla non può stare in un 4° ikon non utilizzabile. Ogni caso sceglie quindi
// 3 ikon, con quello del caso per primo.
const threeWith = (ikon: string) => [ikon, ...SELECTED.filter(id => id !== ikon)].slice(0, 3);

describe.each(LEVELS)('Esemplare di riferimento, livello %i: immanenza degli ikon (bonus di stato)', level => {
    const anchors = spec.anchors[level];
    const base = { fortitude: anchors.fortitude!, will: anchors.will!, perception: anchors.perception!, attack: anchors.attack!, ac: anchors.ac!, reflex: anchors.reflex!, classDC: anchors.classDC! };
    let none: SheetReading;
    beforeAll(() => { none = build({}, level).sheet; });

    it('senza ikon scelti le àncore non cambiano', () => {
        expect({ fortitude: none.fortitude, will: none.will, perception: none.perception, attack: none.attack, ac: none.ac }).toEqual({ fortitude: base.fortitude, will: base.will, perception: base.perception, attack: base.attack, ac: base.ac });
    });

    it.each(CASES)('$name: solo mentre la scintilla è nell\'ikon, e solo il numero dell\'ikon cambia', ({ ikon, delta }) => {
        const inIkon = build({ classChoices: { exemplarIkons: { selectedIkons: threeWith(ikon), activeIkon: ikon } } }, level).sheet;
        const expected = { ...base, ...Object.fromEntries(Object.entries(delta).map(([k, v]) => [k, base[k as keyof typeof base] + v])) };
        expect({ fortitude: inIkon.fortitude, will: inIkon.will, perception: inIkon.perception, attack: inIkon.attack, ac: inIkon.ac, reflex: inIkon.reflex, classDC: inIkon.classDC }).toEqual(expected);
        // Scintilla espulsa dalla Trascendenza: nessun bonus
        const castOut = build({ classChoices: { exemplarIkons: { selectedIkons: threeWith(ikon), activeIkon: ikon, sparkCastOut: true } } }, level).sheet;
        expect({ fortitude: castOut.fortitude, will: castOut.will, perception: castOut.perception, attack: castOut.attack, ac: castOut.ac }).toEqual({ fortitude: base.fortitude, will: base.will, perception: base.perception, attack: base.attack, ac: base.ac });
    });

    it('4° ikon (Victor\'s Wreath) senza il talento Additional Ikon: la scintilla non vi dà il bonus, le àncore non cambiano', () => {
        const sheet = build({ classChoices: { exemplarIkons: { selectedIkons: SELECTED, activeIkon: IKON.wreath } } }, level).sheet;
        expect({ fortitude: sheet.fortitude, will: sheet.will, perception: sheet.perception, attack: sheet.attack }).toEqual({ fortitude: base.fortitude, will: base.will, perception: base.perception, attack: base.attack });
    });

    it('un ikon scelto ma senza la scintilla non dà bonus (la scintilla sta in un altro ikon)', () => {
        // Scar ha la scintilla: Volontà, Percezione e attacco restano alle àncore
        const sheet = build({ classChoices: { exemplarIkons: { selectedIkons: SELECTED, activeIkon: IKON.scar } } }, level).sheet;
        expect({ will: sheet.will, perception: sheet.perception, attack: sheet.attack }).toEqual({ will: base.will, perception: base.perception, attack: base.attack });
    });

    it('Thousand-League Sandals: +10 piedi di stato alla Velocità solo con la scintilla nell\'ikon', () => {
        const choices = (extra: object) => ({ exemplarIkons: { selectedIkons: [IKON.sandals, IKON.scar, IKON.bands], activeIkon: IKON.sandals, ...extra } });
        const on = build({ classChoices: choices({}) }, level).character;
        const off = build({ classChoices: choices({ sparkCastOut: true }) }, level).character;
        // Umano: Velocità 25 piedi (Player Core); Leather Armor non riduce la Velocità
        expect(off.speed.land).toBe(25);
        expect(on.speed.land).toBe(35);
    });

    it('Bands of Imprisonment: resistenza mentale pari a metà livello (senza minimo), solo con la scintilla nell\'ikon', () => {
        // Metà livello arrotondata per difetto, senza minimo (War of Immortals r. 1958): 0 al 1° (nessuna voce), 1 al 2°, 10 al 20°
        const on = build({ classChoices: { exemplarIkons: { selectedIkons: SELECTED, activeIkon: IKON.bands } } }, level).character;
        const off = build({ classChoices: { exemplarIkons: { selectedIkons: SELECTED, activeIkon: IKON.bands, sparkCastOut: true } } }, level).character;
        const expected = Math.floor(level / 2);
        expect(on.resistances?.find(r => r.type === 'mental')?.value).toBe(expected > 0 ? expected : undefined);
        expect(off.resistances?.find(r => r.type === 'mental')).toBeUndefined();
    });
});

// Epiteti (War of Immortals, righe ~1405-1500): root (3°) addestra un'abilità; dominion (7°) e sovereignty (15°) danno effetti dopo Spark Transcendence
// con numeri dalla CD di classe o dal livello. Valori scritti a mano; CD di classe dalle àncore della spec.
interface EpithetCase { level: 5 | 10 | 20; root: string; dominion?: string; sovereignty?: string }
describe.each([
    { level: 5, root: 'the-radiant' },
    { level: 10, root: 'the-radiant', dominion: 'dancer-in-the-seasons' },
    { level: 20, root: 'the-radiant', dominion: 'peerless-under-heaven', sovereignty: 'healer-of-the-world' },
] as EpithetCase[])('Esemplare di riferimento, livello $level: epiteti', ({ level, root, dominion, sovereignty }) => {
    // The Radiant: addestrato in Diplomazia (Car +0, la spec non l'ha addestrata): 0 + livello + 2
    const DIPLOMACY = level + 2;
    // The Radiant: "restoring Hit Points equal to 2 + double your level"
    const RADIANT_HEAL = 2 + 2 * level;

    it('l\'epiteto radice addestra l\'abilità (Diplomazia) dal 3°', () => {
        const { sheet } = build({ classChoices: { exemplarEpithets: { root } } }, level);
        expect(sheet.skills.diplomacy).toBe(DIPLOMACY);
        // Senza epiteto Diplomazia è non addestrata (Car +0)
        expect(build({}, level).sheet.skills.diplomacy).toBe(0);
    });

    it('numeri degli effetti dopo Spark Transcendence: cura di The Radiant, PF temporanei, CD di classe', async () => {
        const { getEpithetTranscendenceEffects } = await import('../exemplarEpithets');
        const { character } = build({ classChoices: { exemplarEpithets: { root, ...(dominion ? { dominion } : {}), ...(sovereignty ? { sovereignty } : {}) } } }, level);
        const effects = quietly(() => getEpithetTranscendenceEffects(character));
        const byId = (id: string) => effects.find(e => e.id === id);
        expect(byId(root)?.summary).toContain(`regains ${RADIANT_HEAL} HP`);
        if (dominion === 'dancer-in-the-seasons') expect(byId(dominion)?.selfTempHp).toBe(Math.floor(level / 2)); // "temporary Hit Points equal to half your level"
        if (dominion === 'peerless-under-heaven') expect(byId(dominion)?.summary).toContain(`DC ${spec.anchors[level].classDC}`); // "Will save against your class DC"
        if (sovereignty === 'healer-of-the-world') expect(byId(sovereignty)?.summary).toContain('10 temporary HP'); // "gains 10 temporary Hit Points"
    });
});
