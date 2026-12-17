/**
 * Lotto H4 · L16: quattro regole piccole, provate sul risultato che vede il giocatore.
 *  - Firework Technician Dedication: «These vials have the fire trait and deal fire damage instead of acid» (la fiala versatile: tipo fuoco, tratto fuoco al posto di acido).
 *  - Bestial Manifestation: con Bestial Brutality l'attacco scelto (artigli, zoccoli, fauci, coda) ha il tratto deadly d6.
 *  - Disarming Flair: «When you Disarm, the action gains the bravado trait» (tratto dell'azione Disarm).
 *  - Pummeling Whirlpool: «At 17th level, the damage increases to 11d6» (8d6 sotto il 17°).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getActions, getFeats, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { RULE_DETECTORS } from '../audit/ruleCoverage';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getActionTraits } from './actionAlterations';
import { featDamageNotes } from './featInlineDamage';
import { featFrequencyNote } from './featFrequency';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

const feat = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    expect(f, name).toBeDefined();
    return { featId: f!.rawId || f!.id, level, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat;
};
const build = (level: number, feats: CharacterFeat[], equipment: EquippedItem[] = [], classId = 'Fighter'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(classId)!, level, feats, equipment } as unknown as Character);

describe('Firework Technician Dedication: le fiale versatili sono di fuoco', () => {
    const vial = (): EquippedItem => { const w = getWeapons().find(x => x.name === 'Versatile Vial')!; expect(w).toBeDefined(); return { id: w.id, instanceId: 'v1', name: 'Versatile Vial', bulk: 0.1, quantity: 1, wielded: { hands: 1 as const } } as EquippedItem; };
    const line = (c: Character) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'v1')!;
        return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
    };
    it('senza il talento la fiala fa danno da acido e ha il tratto acido', () => {
        const l = line(build(4, [], [vial()]));
        expect(l.strikeTraits.map(t => String(t).toLowerCase())).toContain('acid');
        expect(l.damageText.toLowerCase()).toContain('acid');
    });
    it('con la Dedizione: tipo fuoco, tratto fuoco e non acido', () => {
        const l = line(build(4, [feat('Firework Technician Dedication', 2)], [vial()]));
        expect(l.strikeTraits.map(t => String(t).toLowerCase())).toContain('fire');
        expect(l.strikeTraits.map(t => String(t).toLowerCase())).not.toContain('acid');
        expect(l.damageText.toLowerCase()).toContain('fire');
        expect(l.damageText.toLowerCase()).not.toContain('acid');
    });
});

describe('Firework Technician con Quick Alchemy da un\'altra fonte', () => {
    it('un Alchimista con la Dedizione sceglie il tipo di ogni fiala: il fuoco non viene imposto', () => {
        const w = getWeapons().find(x => x.name === 'Versatile Vial')!;
        const vial = { id: w.id, instanceId: 'v1', name: 'Versatile Vial', bulk: 0.1, quantity: 1, wielded: { hands: 1 as const } } as EquippedItem;
        const alchemist = build(4, [feat('Firework Technician Dedication', 2)], [vial], 'Alchemist');
        const item = getEquippedStrikeItems(alchemist, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'v1')!;
        const line = getStrikeLine(alchemist, item, { language: 'en', t: (k: string) => k });
        expect(line.damageText.toLowerCase()).toContain('acid');
        expect(line.strikeTraits.map(t => String(t).toLowerCase())).not.toContain('fire');
    });
});

describe('righe tolte dall\'audit: i tratti delle azioni di base si vedono davvero', () => {
    it('Kitsune: Change Shape ha il tratto divine; Empiricist\'s Eye: Point Out senza il tratto uditivo', () => {
        const changeShape = getActions().find(a => a.name === 'Change Shape' && /\/actions\/ancestry\//.test(a.filePath))!;
        expect(changeShape, 'Change Shape').toBeDefined();
        const kitsune = ancestries.find(a => a.name === 'Kitsune')!;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, ancestryId: kitsune.id } as unknown as Character);
        expect(getActionTraits(c, changeShape).map(t => t.toLowerCase())).toContain('divine');
        expect(getActionTraits(build(1, []), changeShape).map(t => t.toLowerCase())).not.toContain('divine');
        const pointOut = getActions().find(a => a.name === 'Point Out')!;
        expect(pointOut.traits.map(t => t.toLowerCase())).toContain('auditory');
        const eye = build(2, [{ ...feat("Empiricist's Eye", 2), source: 'class', slotType: 'class' } as CharacterFeat], [], 'Investigator');
        expect(getActionTraits(eye, pointOut).map(t => t.toLowerCase())).not.toContain('auditory');
    });
});

describe('Bestial Manifestation + Bestial Brutality: deadly d6 sull\'attacco scelto', () => {
    const claw = (): CharacterFeat => feat('Bestial Manifestation', 1, { choices: ['claw'] });
    it('con Bestial Brutality l\'artiglio ha deadly-d6; senza, no', () => {
        const withBrutality = getRuleGrantedStrikes(build(5, [claw(), feat('Bestial Brutality', 5)])).find(s => /claw/i.test(s.name));
        const without = getRuleGrantedStrikes(build(5, [claw()])).find(s => /claw/i.test(s.name));
        expect(without, 'artiglio senza Brutality').toBeDefined();
        expect(without!.traits.map(t => t.toLowerCase())).not.toContain('deadly-d6');
        expect(withBrutality!.traits.map(t => t.toLowerCase())).toContain('deadly-d6');
    });
});

describe('rilevatore e lettore dei tratti del proprio Colpo: stessa condizione', () => {
    const feature = { category: 'feats', name: 'Bestial Manifestation', id: 'x' } as never;
    it('con `itemId` proprio il rilevatore la conta, con solo il predicato `item:id:{item|id}` no (alterStrike non la applica)', () => {
        const withId = { key: 'ItemAlteration', property: 'traits', mode: 'add', value: 'deadly-d6', itemId: '{item|id}', predicate: ['feat:bestial-brutality'] };
        const onlyPredicate = { key: 'ItemAlteration', property: 'traits', mode: 'add', value: 'deadly-d6', predicate: ['item:id:{item|id}'] };
        expect(RULE_DETECTORS.ItemAlteration({ ...(feature as object), item: 'Bestial Manifestation', rule: withId } as never)).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration({ ...(feature as object), item: 'Bestial Manifestation', rule: onlyPredicate } as never)).not.toBeNull();
    });
});

describe('Disarming Flair: Disarm ha il tratto bravado', () => {
    it('con il talento l\'azione Disarm ha il tratto bravado nel dettaglio; senza, no', () => {
        const disarm = getActions().find(a => a.name === 'Disarm')!;
        expect(disarm).toBeDefined();
        const withFlair = getActionTraits(build(1, [{ ...feat('Disarming Flair', 1), source: 'class', slotType: 'class' } as CharacterFeat], [], 'Swashbuckler'), disarm);
        const without = getActionTraits(build(1, [], [], 'Swashbuckler'), disarm);
        expect(withFlair.map(t => t.toLowerCase())).toContain('bravado');
        expect(without.map(t => t.toLowerCase())).not.toContain('bravado');
        // le azioni senza regola non cambiano
        const stride = getActions().find(a => a.name === 'Stride')!;
        expect(getActionTraits(build(1, [], []), stride)).toEqual(stride.traits);
    });
});

describe('Pummeling Whirlpool: 11d6 dal 17° livello', () => {
    it('sotto il 17° nessuna nota (il testo dice 8d6); dal 17° la nota dice 11d6 contundente', () => {
        const owned = feat('Pummeling Whirlpool', 13);
        const t = (k: string) => (en as Record<string, string>)[k] ?? k;
        expect(featDamageNotes(build(16, [owned]), owned, t, 'en')).toEqual([]);
        const notes = featDamageNotes(build(17, [owned]), owned, t, 'en');
        expect(notes).toEqual(['Damage at your level: 11d6 bludgeoning']);
        // lo stesso testo nel dettaglio del selettore dei talenti (featFrequencyNote)
        expect(featFrequencyNote(build(17, [owned]), getFeats().find(f => f.name === 'Pummeling Whirlpool')!, t, 'en')).toContain('Damage at your level: 11d6 bludgeoning');
        // in italiano il tipo è «contundente»
        const tIt = (k: string) => (italian as Record<string, string>)[k] ?? k;
        expect(featDamageNotes(build(17, [owned]), owned, tIt, 'it')).toEqual(['Danno al tuo livello: 11d6 contundente']);
    });
});
