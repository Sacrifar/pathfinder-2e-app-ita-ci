import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getInnateSpellList } from './spellListData';
import { getHeightenedSpellData } from './spellHeightening';
import { retypeInnateSpell, withDokkaebiFire } from './elementalWrath';
import { mergeSplashRolls } from './weaponOptionalModifiers';
import type { OptionalRollModifier } from './situationalEffects';

/**
 * Lotto R4b (K16): Dokkaebi Fire (Goblin 1) cambia tipo e tratti di Ignition innato; il testo dello schizzo dice a chi va con ogni grado di successo.
 */
const feat = (name: string, level: number, source = 'ancestry'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source, slotType: source } as CharacterFeat;
};
const ignitionOriginal = () => getSpells().find(s => s.name === 'Ignition')!;

describe('Dokkaebi Fire (Goblin 1): Ignition innato di danno mentale, tratti illusione e mentale', () => {
    const goblin = (level = 1): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: ancestries.find(a => a.name === 'Goblin')!.id,
        feats: [feat('Dokkaebi Fire', 1)],
    } as unknown as Character);
    const row = (c: Character) => getInnateSpellList(c, id => getSpells().find(s => s.id === id)).find(r => r.spell.name === 'Ignition');

    it('la riga innata del talento: danno mentale, tratti illusione e mentale al posto di fuoco', () => {
        const r = row(goblin())!;
        expect(r).toBeDefined();
        expect(r.spell.damage).toBe('2d4 mental');
        expect(r.spell.traits).toEqual(expect.arrayContaining(['illusion', 'mental']));
        expect(r.spell.traits).not.toContain('fire');
        // gli altri tratti restano (attacco, trucchetto, concentrazione, manipolazione)
        expect(r.spell.traits).toEqual(expect.arrayContaining(['attack', 'cantrip', 'concentrate', 'manipulate']));
    });
    it('anche il danno persistente del colpo critico è mentale', () => {
        const r = row(goblin())!;
        expect(r.spell.conditionalPersistent?.map(p => p.type)).toEqual(['mental']);
        expect(r.spell.conditionalPersistent?.[0]).toMatchObject({ on: 'criticalHit', formula: '1d4' });
    });
    it('il potenziamento (+1d4 per rango) resta e l\'incantesimo originale non è toccato', () => {
        const r = row(goblin(5))!;
        expect(getHeightenedSpellData(r.spell, 3).damage).toContain('mental');
        expect(getHeightenedSpellData(r.spell, 3).damage).not.toMatch(/fire/i);
        const original = ignitionOriginal();
        expect(original.damage).toBe('2d4 fire');
        expect(original.traits).toContain('fire');
        expect(original.conditionalPersistent?.[0].type).toBe('fire');
    });
    it('con Mariner\'s Fire (che concede Ignition di fuoco) restano due righe distinte: mentale e di fuoco, in qualunque ordine', () => {
        const base = goblin();
        const fire = base.spellcasting!.innateSpells!.find(s => s.source === 'Dokkaebi Fire')!;
        const other = { ...fire, source: "Mariner's Fire" };
        for (const innateSpells of [[fire, other], [other, fire]]) {
            const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells } } as Character;
            const rows = getInnateSpellList(c, id => getSpells().find(s => s.id === id)).filter(r => r.spell.name === 'Ignition');
            expect(rows).toHaveLength(2);
            expect(rows.map(r => r.spell.damage).sort()).toEqual(['2d4 fire', '2d4 mental']);
            expect(rows.find(r => r.source === "Mariner's Fire")!.spell.traits).toContain('fire');
        }
    });
    it('Ignition da un\'altra fonte (classe, altro talento) resta di fuoco; un altro incantesimo della riga non cambia', () => {
        const original = ignitionOriginal();
        expect(withDokkaebiFire(original, 'Wizard')).toBe(original);
        expect(withDokkaebiFire(original, 'Elemental Wrath')).toBe(original);
        const other = getSpells().find(s => s.name === 'Acid Splash')!;
        expect(withDokkaebiFire(other, 'Dokkaebi Fire')).toBe(other);
    });
    it('retypeInnateSpell: senza il tipo di partenza non cambia nulla e non duplica i tratti', () => {
        const s = ignitionOriginal();
        const same = retypeInnateSpell(s, 'cold', 'mental');
        expect(same.damage).toBe(s.damage);
        expect(same.traits).toEqual(s.traits);
        const twice = retypeInnateSpell({ ...s, traits: ['fire', 'mental'] }, 'fire', 'mental', ['illusion', 'mental']);
        expect(twice.traits).toEqual(['illusion', 'mental']);
    });
});

describe('Testo dello schizzo: a chi va con ogni grado di successo (Player Core 2, «Splash Trait»)', () => {
    const splash = (critical?: boolean): OptionalRollModifier => ({
        id: 'x', name: 'Splash', source: 'Acid Flask', splash: true, bonus: 1, damageType: 'acid', ...(critical ? { critical: true } : {}),
    } as unknown as OptionalRollModifier);
    it('schizzo normale: il bersaglio con un colpo o un mancato (non con un fallimento critico), le altre creature solo con un colpo', () => {
        const [m] = mergeSplashRolls([splash()], 'piercing');
        expect(m.degreeNote).toContain('to the target on a hit or a miss (not on a critical miss)');
        expect(m.degreeNote).toContain('other creatures within 5 feet only on a hit');
        expect(m.degreeNoteIt).toContain('al bersaglio con un colpo o con un fallimento (non con un fallimento critico)');
        expect(m.degreeNoteIt).toContain('altre creature entro 1,5 m solo con un colpo');
        // la vecchia frase, che dava lo schizzo a tutti anche in caso di fallimento, non c'è più
        expect(m.degreeNote).not.toContain('to the target and the creatures within 5 feet:');
        expect(m.degreeNoteIt).not.toContain('al bersaglio e alle creature entro 1,5 m:');
    });
    it('schizzo «solo con un colpo critico» (Tidal Crossbow): bersaglio e creature intorno, perché il critico è un colpo', () => {
        const [m] = mergeSplashRolls([splash(true)], 'piercing');
        expect(m.degreeNote).toContain('on a critical hit, to the target and the creatures within 5 feet');
        expect(m.degreeNoteIt).toContain('con un colpo critico, al bersaglio e alle creature entro 1,5 m');
    });
});
