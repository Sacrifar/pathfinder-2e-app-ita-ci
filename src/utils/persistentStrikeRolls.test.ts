/**
 * Lotto F1: il danno persistente dei Colpi e' un tiro a parte («Danno persistente»), non un promemoria e non nel totale del danno.
 * Regola (Player Core, Danno persistente; GM Core, Acid Flask: «On a critical hit, the target takes 2 acid damage and 2d6 persistent acid damage»): i dadi persistenti di un danno
 * che si applica a ogni colpo raddoppiano sul critico come il danno normale (×3 con il Triplo); quello «solo su colpo critico» e' gia' l'effetto critico (Accursed Claws:
 * «deal an additional 1d4 persistent poison damage on a critical hit»): non si raddoppia ancora.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { generalPanelModifiers, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects, getAppliedDamageDice, groupsForPanel, listOptionalRollModifiers } from './situationalEffects';
import { startRaging } from './barbarianRage';
import { persistentStrikeButtons, withoutPersistentRolls } from './persistentStrikeRolls';
import { getFistWeapon } from './fistStrike';

const weapon = (name: string) => { const w = getWeapons().find(x => x.name === name); if (!w) throw new Error(name); return w; };
const gear = (name: string) => { const g = getGear().find(x => x.name === name); if (!g) throw new Error(name); return g; };
const feat = (name: string, useSlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name}`);
    return { featId: useSlug ? f.id : f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' } as CharacterFeat;
};
const wield = (name: string, instanceId: string): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const build = (over: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 13, ...over } as unknown as Character);
const mods = (c: Character, name: string, key: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, key);

describe('Danno persistente dei Colpi: tiro a parte', () => {
    it('munizione elementale caricata: 2d4 fuoco persistente; sul critico si tira 2d4 UNA volta e il totale si moltiplica ×2 (×3 con il Triplo), non nel totale del danno', () => {
        const equipment = [wield('Longbow', 'w-bow'), { id: gear('Elemental Ammunition (Moderate, Fire)').id, instanceId: 'a-fire', name: 'Elemental Ammunition (Moderate, Fire)', bulk: 0, quantity: 5 } as EquippedItem];
        const c = build({ equipment, loadedAmmo: { 'w-bow': 'a-fire' } });
        const m = mods(c, 'Longbow', 'w-bow');
        // Lotto H7: the ammunition's «2 splash fire» is now its own «Splash damage» roll (never multiplied on a critical hit), apart from the persistent one
        const splash = persistentStrikeButtons(m).filter(b => b.splash);
        expect(splash.map(b => [b.kind, b.formula, b.damageType, b.multiply])).toEqual([['base', '2', 'fire', undefined]]);
        const persistent = m.filter(x => x.persistentRoll && !x.persistentRoll.splash);
        expect(persistent).toHaveLength(1);
        expect(persistent[0].persistentRoll).toMatchObject({ base: '2d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false });
        // non e' un tick e non porta dadi ne' bonus al tiro del danno
        expect(persistent[0].bonus).toBe(0);
        expect(persistent[0].dice).toBeUndefined();
        expect(withoutPersistentRolls(m).some(x => x.persistentRoll)).toBe(false);
        // the same dice on every button: the critical one multiplies the total (planMultipliedRoll), it never doubles the number of dice (4d4)
        expect(persistentStrikeButtons(m).filter(b => !b.splash).map(b => [b.kind, b.formula, b.multiply?.factor])).toEqual([['base', '2d4', undefined], ['critical', '2d4', 2], ['triple', '2d4', 3]]);
    });

    it('«solo su colpo critico» (Hyldarf\'s Fang, 3d10 fuoco): un solo pulsante, il valore scritto, mai raddoppiato', () => {
        const c = build({ equipment: [wield("Hyldarf's Fang", 'w1')] });
        const buttons = persistentStrikeButtons(mods(c, "Hyldarf's Fang", 'w1'));
        expect(buttons.map(b => [b.kind, b.formula, b.damageType])).toEqual([['criticalOnly', '3d10', 'fire']]);
    });

    it('un persistente di ogni colpo dietro l\'interruttore dell\'arma (Iris of the Sky, solar-flame): spento nessun pulsante; acceso tre pulsanti 1d6 / ×2 / ×3 senza condizione da confermare (fix QA giro I, riga 4)', () => {
        const c = build({ equipment: [wield('Iris of the Sky', 'w1')] });
        expect(persistentStrikeButtons(mods(c, 'Iris of the Sky', 'w1'))).toEqual([]);
        const on = build({ equipment: [wield('Iris of the Sky', 'w1')], activeToggles: ['solar-flame'] });
        const buttons = persistentStrikeButtons(mods(on, 'Iris of the Sky', 'w1'));
        expect(buttons.map(b => [b.kind, b.formula, b.multiply?.factor])).toEqual([['base', '1d6', undefined], ['critical', '1d6', 2], ['triple', '1d6', 3]]);
        expect(buttons[0].conditions).toEqual([]);
    });

    it.each([false, true])('talento Envenomed Edge (featId %s come slug): 1d4 veleno persistente solo sul critico sul Colpo con la spada', (useSlug) => {
        const c = build({ equipment: [wield('Longsword', 'w1')], feats: [feat('Envenomed Edge', useSlug)] });
        expect(persistentStrikeButtons(mods(c, 'Longsword', 'w1')).map(b => [b.kind, b.formula, b.damageType])).toEqual([['criticalOnly', '1d4', 'poison']]);
    });

    // QA giro F, riga 8: i predicati dei talenti (Envenomed Edge: «slashing or piercing»; Coating of Slime: «unarmed») valgono per carta
    it('Envenomed Edge: niente pulsante su un\'arma contundente (Mace), si sull\'arma versatile che puo\' tagliare o perforare (Club non lo e\')', () => {
        const c = build({ equipment: [wield('Mace', 'w2')], feats: [feat('Envenomed Edge')] });
        expect(persistentStrikeButtons(mods(c, 'Mace', 'w2'))).toEqual([]);
        const p = build({ equipment: [wield('Dagger', 'w3')], feats: [feat('Envenomed Edge')] });
        expect(persistentStrikeButtons(mods(p, 'Dagger', 'w3')).map(b => b.damageType)).toEqual(['poison']);
        // Morningstar: contundente di base ma versatile P
        const m = build({ equipment: [wield('Morningstar', 'w4')], feats: [feat('Envenomed Edge')] });
        expect(persistentStrikeButtons(mods(m, 'Morningstar', 'w4')).map(b => b.damageType)).toEqual(['poison']);
    });

    it('Coating of Slime: solo senz\'armi; con la spada in mano non c\'e\' il pulsante, con il pugno si', () => {
        const c = build({ equipment: [wield('Longsword', 'w1')], feats: [feat('Coating of Slime')] });
        expect(persistentStrikeButtons(mods(c, 'Longsword', 'w1'))).toEqual([]);
        const fist = getFistWeapon(c);
        const withFist = getWeaponOptionalModifiers(c, fist as never, undefined, undefined, 'fist');
        expect(persistentStrikeButtons(withFist).map(b => [b.kind, b.damageType])).toEqual([['criticalOnly', 'acid']]);
    });

    it('il persistente dei talenti non entra mai nei dadi extra del danno (getAppliedDamageDice)', () => {
        const c = build({ feats: [feat('Envenomed Edge')] });
        expect(getAppliedDamageDice(c, {})).toEqual([]);
    });

    it('livello: un talento sopra il livello della scheda non da nulla (invariante del builder: resta nella scheda, l\'effetto no)', () => {
        const c = build({ level: 5, equipment: [wield('Longsword', 'w1')], feats: [{ ...feat('Envenomed Edge'), level: 13 }] });
        expect(persistentStrikeButtons(mods(c, 'Longsword', 'w1'))).toEqual([]);
    });

    it.each(['Envenomed Edge', 'Coating of Slime'])('%s: nessuna riga inerte nel pannello situazionale generale (il persistente e\' un pulsante del Colpo)', (name) => {
        const c = build({ feats: [feat(name)] });
        const panel = generalPanelModifiers(listOptionalRollModifiers(c));
        expect(panel.filter(m => m.persistent || m.persistentDice || m.persistentRoll)).toEqual([]);
        // the Strike still gets it
        expect(listOptionalRollModifiers(c, { forStrike: true }).some(m => m.persistent && m.persistentDice)).toBe(true);
    });

    it('Titan Swing: nel pannello resta la spunta e i dadi dell\'arma, non la riga del persistente', () => {
        const c = build({ feats: [feat('Titan Swing')] });
        const effects = groupsForPanel(collectSituationalEffects(c).groups).flatMap(g => g.effects);
        expect(effects.some(e => e.kind === 'damage-dice' && e.persistent)).toBe(false);
        expect(effects.some(e => e.kind === 'damage-dice' && !e.persistent)).toBe(true);
    });

    it('Blood Rage (Furia di Sangue, 7° livello): 2 sanguinamento persistente e\' un pulsante a parte, ×2 sul critico, mai +2 nel totale del danno', () => {
        const c = startRaging(build({ classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_bloodrager', level: 7 } as unknown as Partial<Character>));
        const m = mods(c, 'Longsword', 'w1');
        const bleed = m.find(x => x.id.endsWith('barbarian:blood-rage-bleed'))!;
        expect(bleed.bonus).toBe(0);
        expect(bleed.dice).toBeUndefined();
        expect(persistentStrikeButtons(m).map(b => [b.kind, b.formula, b.damageType, b.multiply?.factor])).toEqual([['base', '2', 'bleed', undefined], ['critical', '2', 'bleed', 2], ['triple', '2', 'bleed', 3]]);
    });

    it('un Colpo senza persistente non ha pulsanti', () => {
        const c = build({ equipment: [wield('Longsword', 'w1')] });
        expect(persistentStrikeButtons(mods(c, 'Longsword', 'w1'))).toEqual([]);
    });
});
