/**
 * sf2 toggle alte, lotto B: Agile Shield Grip (spunta del pannello che riscrive il Colpo di umbone/punte), Tiger Slash e Dragon Roar
 * (spunte sul tiro dell'arma, gia' presenti in monkStrikeAlterations.ts: qui provati sul valore).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { calculateWeaponDamage } from './pf2e-math';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { applyAgileShieldGrip, AGILE_SHIELD_GRIP_TOGGLE } from './agileShieldGrip';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { getFistWeapon } from './fistStrike';

const featEntry = (name: string, level = 1, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra };
};
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

describe('Agile Shield Grip: umbone e punte dello scudo', () => {
    const build = (feats: CharacterFeat[], over: Partial<Character> = {}): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 3, feats, ...over,
    });
    const grip = (c: Character, on: boolean) => setSituationToggle(c, AGILE_SHIELD_GRIP_TOGGLE, on);
    const withGrip = () => build([featEntry('Agile Shield Grip')]);

    /** Il Colpo come lo mostra la scheda: l'arma impugnata passa da getEquippedStrikeItems e getStrikeLine */
    const strikeLine = (c: Character, name: string, customization?: EquippedItem['customization']) => {
        const w = weapon(name);
        const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, ...(customization ? { customization } : {}) };
        const withItem = { ...c, equipment: [...c.equipment, entry] };
        const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
        expect(item).toBeDefined();
        const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
        return { line, item, character: withItem };
    };

    it('spunta spenta: umbone e punte restano come sono (d6, niente agile, MAP -5/-10)', () => {
        for (const name of ['Shield Boss', 'Shield Spikes']) {
            const { line, item } = strikeLine(withGrip(), name);
            expect(item.weaponData.damage).toBe('1d6');
            expect(line.isAgile).toBe(false);
            expect(line.mapValues).toEqual({ first: 0, second: -5, third: -10 });
        }
    });

    it('spunta accesa: dado d4 e tratto agile; il Colpo dell\'umbone ha MAP -4/-8 e danno d4', () => {
        for (const name of ['Shield Boss', 'Shield Spikes']) {
            const { line, item, character } = strikeLine(grip(withGrip(), true), name);
            expect(item.weaponData.damage).toBe('1d4');
            expect(item.weaponData.traits).toContain('agile');
            expect(line.isAgile).toBe(true);
            expect(line.mapValues).toEqual({ first: 0, second: -4, third: -8 });
            expect(calculateWeaponDamage(character, item.weaponData)).toMatch(/^1d4/);
        }
    });

    it('rovescio: Shield Bash e Dagger non cambiano; senza il talento la spunta non fa nulla', () => {
        const c = grip(withGrip(), true);
        for (const name of ['Shield Bash', 'Dagger']) {
            const w = weapon(name);
            expect(applyAgileShieldGrip(w, c)).toBe(w);
        }
        const { line, item } = strikeLine(grip(build([]), true), 'Shield Boss');
        expect(item.weaponData.damage).toBe('1d6');
        expect(line.isAgile).toBe(false);
    });

    it('dado FINALE: con Shield Warfare il dado e\' d6 e il tratto agile NON c\'e\' (MAP -5/-10)', () => {
        const c = grip(build([featEntry('Agile Shield Grip'), featEntry('Shield Warfare')]), true);
        const { line, item, character } = strikeLine(c, 'Shield Boss');
        expect(item.weaponData.damage).toBe('1d4'); // il d4 e' la base: il passo di Shield Warfare lo applica calculateWeaponDamage
        expect(calculateWeaponDamage(character, item.weaponData)).toMatch(/^1d6/);
        expect(line.isAgile).toBe(false);
        expect(line.mapValues).toEqual({ first: 0, second: -5, third: -10 });
    });

    it('dado FINALE: un passo di dado personalizzato dell\'arma (+1) porta il d4 a d6 e toglie l\'agile', () => {
        const base = grip(withGrip(), true);
        const { line, item } = strikeLine(base, 'Shield Boss', { increaseDiceSteps: 1 });
        expect(item.weaponData.damage).toBe('1d6');
        expect(item.weaponData.traits).not.toContain('agile');
        expect(line.isAgile).toBe(false);
        expect(line.mapValues).toEqual({ first: 0, second: -5, third: -10 });
        // senza il passo l'agile c'e' (stesso personaggio): il passo e' la sola differenza
        expect(strikeLine(base, 'Shield Boss').line.isAgile).toBe(true);
    });

    it('talento in slot archetipo con Archetipo Gratuito spento: inattivo, accenderlo non cambia l\'arma; acceso (FA) vale', () => {
        const entry = { ...featEntry('Agile Shield Grip'), slotType: 'archetype' as const };
        const off = grip(build([entry], { variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: false } }), true);
        const on = grip(build([entry], { variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } }), true);
        expect(strikeLine(off, 'Shield Boss').item.weaponData.damage).toBe('1d6');
        expect(strikeLine(on, 'Shield Boss').item.weaponData.damage).toBe('1d4');
        expect(strikeLine(on, 'Shield Boss').line.isAgile).toBe(true);
    });

    it('talento sopra il livello attuale: nessun effetto', () => {
        const c = grip(build([featEntry('Agile Shield Grip', 5)], { level: 3 }), true);
        const { line, item } = strikeLine(c, 'Shield Boss');
        expect(item.weaponData.damage).toBe('1d6');
        expect(line.isAgile).toBe(false);
    });

    it('pannello situazionale: la spunta c\'e\' col talento, e\' accesa/spenta come lo stato, e non c\'e\' senza il talento', () => {
        const find = (c: Character) => collectSituationalEffects(recalculateCharacter(c)).groups.find(g => g.toggle === AGILE_SHIELD_GRIP_TOGGLE);
        expect(find(withGrip())?.on).toBe(false);
        expect(find(grip(withGrip(), true))?.on).toBe(true);
        expect(find(withGrip())?.effects[0]).toMatchObject({ kind: 'damage-alteration', alterationProperty: 'shield-grip' });
        expect(find(build([]))).toBeUndefined();
    });
});

describe('Tiger Slash: spunta sul Colpo di artiglio di tigre', () => {
    const monk = (level: number, str: number, over: Partial<Character> = {}): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level, abilityScores: { ...createEmptyCharacter().abilityScores, str },
        feats: [featEntry('Tiger Stance', 4), featEntry('Tiger Slash', 6)], ...over,
    });
    const claw = (c: Character) => ({ ...getFistWeapon(c), id: 'stance-tiger-claw', damage: '1d8' });
    const inStance = (c: Character) => setStrikeStance(c, 'stance:tiger-stance', true);
    const mods = (c: Character, w: ReturnType<typeof claw>) => getMonkActionStrikeModifiers(c, w);
    const slash = (c: Character) => mods(c, claw(c)).find(m => m.id === 'monk-tiger-slash');

    it('livello 6-13: 2 dadi d\'arma extra; livello 14+: 3; solo in Posizione della Tigre', () => {
        const c = monk(13, 14);
        expect(mods(c, claw(c))).toEqual([]);
        expect(slash(inStance(c))?.dice).toBe('2d8');
        expect(slash(inStance(monk(14, 14)))?.dice).toBe('3d8');
    });

    it('critico: il +For al sanguinamento e\' un promemoria sotto la spunta Tiger Slash e un tiro persistente a parte (1d4+For), NON un componente del tiro', () => {
        const s = slash(inStance(monk(8, 18)))!;
        expect(s.reminderText).toContain('persistent bleed 1d4+4');
        expect(s.reminderTextIt).toContain('sanguinamento persistente 1d4+4');
        // niente componente fisso: nessun bonus, nessun tipo di danno, nessun «solo critico» che entri nel totale
        expect(s).toMatchObject({ bonus: 0, dice: '2d8' });
        expect(s.damageType).toBeUndefined();
        expect(s.critical).toBeUndefined();
        // una sola spunta Tiger Slash (dadi + promemoria) e il tiro persistente del critico, che non e' una spunta
        const c = inStance(monk(8, 18));
        const entries = mods(c, claw(c)).filter(m => m.id.startsWith('monk-tiger-slash'));
        expect(entries.map(m => m.id)).toEqual(['monk-tiger-slash', 'monk-tiger-slash-bleed']);
        expect(entries[1].persistentRoll).toMatchObject({ base: '1d4+4', damageType: 'bleed', criticalOnly: true });
    });

    it('Forza 0: nessun promemoria; Forza negativa: 1d4-1', () => {
        expect(slash(inStance(monk(8, 10)))?.reminderText).toBeUndefined();
        expect(slash(inStance(monk(8, 8)))?.reminderText).toContain('persistent bleed 1d4-1');
    });

    it('solo sul Colpo di artiglio di tigre: il pugno e altre armi non hanno la spunta; senza il talento nemmeno l\'artiglio', () => {
        const c = inStance(monk(8, 18));
        expect(mods(c, getFistWeapon(c) as never).some(m => m.id.startsWith('monk-tiger-slash'))).toBe(false);
        const noFeat = inStance(monk(8, 18, { feats: [featEntry('Tiger Stance', 4)] }));
        expect(mods(noFeat, claw(noFeat)).some(m => m.id.startsWith('monk-tiger-slash'))).toBe(false);
    });
});

describe('Dragon Roar: +4 circostanza al danno, spunta sul tiro', () => {
    const monk = (level: number, feats: CharacterFeat[]): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level, feats,
    });
    const both = [featEntry('Dragon Stance', 4), featEntry('Dragon Roar', 6)];

    it('in Posizione del Drago: +4 circostanza al danno; fuori dalla posizione o senza il talento: niente', () => {
        const c = monk(8, both);
        const fist = getFistWeapon(c);
        expect(getMonkActionStrikeModifiers(c, fist)).toEqual([]);
        const on = setStrikeStance(c, 'stance:dragon-stance', true);
        const roar = getMonkActionStrikeModifiers(on, fist).find(m => m.id === 'monk-dragon-roar');
        expect(roar).toMatchObject({ bonus: 4, bonusType: 'circumstance', selectors: ['damage'] });
        const noFeat = setStrikeStance(monk(8, [featEntry('Dragon Stance', 4)]), 'stance:dragon-stance', true);
        expect(getMonkActionStrikeModifiers(noFeat, fist).some(m => m.id === 'monk-dragon-roar')).toBe(false);
    });
});
