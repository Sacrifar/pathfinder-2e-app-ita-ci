/**
 * Lotto H3 · L13: Consecrate Spell (Chierico, Oracolo, Stregone, 10°). Si arma sulla barra dei plasmaggi, al Lancia costa 1 Punto Focalizzazione e dà all'incantesimo un danno
 * extra spirituale o vitale pari al rango degli incantesimi di focalizzazione (metà del livello, arrotondato per eccesso: la FlatModifier `ceil(@actor.level / 2)` dei dati), come spunta
 * sul tiro del danno. Il bersaglio non morto (il testo) è la conferma del giocatore: la spunta stessa. Prima il talento non aveva nessun posto sulla barra e la spunta
 * dipendeva da un interruttore del pannello situazionale.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { recalculateCharacter } from './characterRecalculator';
import { applySpellshapesOnCast, armBarSpellshape, getAvailableBarSpellshapes } from './spellshapeBar';
import { setFeatDailyPick } from './featDailyPicks';
import { collectSituationalEffects } from './situationalEffects';
import { it as itDict } from '../i18n/it';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const cleric = (level = 10, withFeat = true): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, feats: withFeat ? [feat('Consecrate Spell', 10)] : [],
} as Character);
const withFocus = (c: Character, current: number): Character => ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current, max: Math.max(1, current) } } });

const spell = (name: string) => getSpells().find(s => s.name === name)!;
const ticks = (character: Character, name: string, rank = 5) => buildSpellRollData({
    character, spell: spell(name), heightenedLevel: rank, castSource: 'slot', variantActions: { [spell(name).id]: 1 }, focusSpellIdSet: new Set(), language: 'en',
    mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 9, spellDC: 19 }, t: k => (itDict as Record<string, string>)[k] ?? k, getName: sp => sp.name,
    spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
}).spellData.optionalModifiers?.filter(m => m.source === 'Consecrate Spell') ?? [];

describe('lotto H3 · L13: Consecrate Spell sulla barra dei plasmaggi', () => {
    it('è nella barra del Chierico con il talento e non senza', () => {
        expect(getAvailableBarSpellshapes(cleric()).map(s => s.id)).toContain('consecrate-spell');
        expect(getAvailableBarSpellshapes(cleric(10, false)).map(s => s.id)).not.toContain('consecrate-spell');
    });
    const picked = (c: Character, type: string): Character => {
        const f = getFeats().find(x => x.name === 'Consecrate Spell')!;
        return recalculateCharacter(setFeatDailyPick(c, f.rawId || f.id, 'consecrateSpellDamage', type));
    };
    it('armato: la spunta del danno extra vale metà del livello (10° → +5), senza tipo finché non scegli nel pannello', () => {
        const t = ticks(armBarSpellshape(cleric(), 'consecrate-spell'), 'Harm');
        expect(t).toHaveLength(1);
        expect(t[0]).toMatchObject({ bonus: 5, selectors: ['spell-damage'] });
        expect(t[0].damageType).toBeUndefined();
    });
    it('la scelta del pannello (spirituale o vitale) è il tipo della spunta', () => {
        const armed = armBarSpellshape(cleric(), 'consecrate-spell');
        expect(ticks(picked(armed, 'spirit'), 'Harm')[0]).toMatchObject({ bonus: 5, damageType: 'spirit' });
        expect(ticks(picked(armed, 'vitality'), 'Harm')[0]).toMatchObject({ bonus: 5, damageType: 'vitality' });
    });
    it('il bonus segue il livello: 12° → +6', () => {
        expect(ticks(armBarSpellshape(cleric(12), 'consecrate-spell'), 'Harm')[0].bonus).toBe(6);
    });
    it('non armato: nessuna spunta, nemmeno con l\'interruttore vecchio acceso nel pannello', () => {
        expect(ticks(cleric(), 'Harm')).toHaveLength(0);
        const old = recalculateCharacter({ ...cleric(), activeToggles: ['spellshape:consecrate-spell'] });
        expect(ticks(old, 'Harm')).toHaveLength(0);
    });
    it('il pannello situazionale non ha più la riga del plasmaggio (sta sulla barra)', () => {
        expect(collectSituationalEffects(cleric()).groups.map(g => g.toggle)).not.toContain('spellshape:consecrate-spell');
    });
    it('al Lancia costa 1 Punto Focalizzazione (mai sotto zero) e resta il chip', () => {
        const armed = armBarSpellshape(withFocus(cleric(), 2), 'consecrate-spell');
        const after = applySpellshapesOnCast(armed, { name: 'Harm' } as never, 5);
        expect(after.spellcasting!.focusPool!.current).toBe(1);
        expect(after.castSpellshape).toBe('consecrate-spell');
        const empty = applySpellshapesOnCast(armBarSpellshape(withFocus(cleric(), 0), 'consecrate-spell'), { name: 'Harm' } as never, 5);
        expect(empty.spellcasting!.focusPool!.current).toBe(0);
    });
    it('un altro plasmaggio non costa Focalizzazione', () => {
        const c = withFocus(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 8, feats: [feat('Melodious Spell', 4)] } as Character), 1);
        const after = applySpellshapesOnCast(armBarSpellshape(c, 'melodious-spell'), { name: 'Fireball' } as never, 3);
        expect(after.spellcasting?.focusPool?.current ?? 1).toBe(1);
    });
});
