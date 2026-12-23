/**
 * PF temporanei del Mutagenista (Player Core 2): «Intelligence modifier (minimum 0) plus half your level», e niente di nuovo da un
 * mutageno per 1 minuto.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getWeapons } from '../data/pf2e-loader';
import { calculateClassDCWithConditions } from './classProficiency';
import { getBlazingMutagenModifiers } from './mutagenRules';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEffectByName } from '../data/effectLibrary';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { activateDrunkEffect, drinkMutagen } from './mutagenDrink';
import { physicalMutagenKey } from './mutagenRules';
import { applyMutagenAction, mutagenControls } from './mutagenActions';
import { setPhysicalMutagen } from './alchemistPhysicalMutagens';
import { applyCombatResetEffects, applyTurnStartEffects } from './turnEffects';
import { endMutagensOnRest } from './mutagenDuration';

const MUTAGENIST = 'tvdb1jkjl2bRZjSp';
const BOMBER = '7JbiaZ8bxODM5mzS';

/** The recalculation rebuilds the scores from the boosts: the Intelligence under test is put on the finished sheet */
const build = (level: number, int = 18, extra: Partial<Character> = {}): Character => {
    const c = recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(x => x.name === 'Alchemist')!.id,
        classSpecializationId: MUTAGENIST,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        level,
        hitPoints: { current: 100, max: 100, temporary: 0 },
        ...extra,
    } as Character);
    return { ...c, abilityScores: { ...c.abilityScores, int } };
};

const drink = (c: Character, name: string, id: string): Character => {
    const def = getEffectByName(name)!;
    return recalculateCharacter(activateDrunkEffect(c, createActiveEffect(def, id, { choices: defaultEffectChoices(def) })));
};
/** Half the level plus the Intelligence modifier (minimum 0) */
const benefit = (c: Character) => Math.max(0, Math.floor((c.abilityScores.int - 10) / 2)) + Math.floor(c.level / 2);
const spent = (c: Character): Character => ({ ...c, hitPoints: { ...c.hitPoints, temporary: 0 } });

beforeAll(async () => {
    await loadContentTranslations();
});

describe('PF temporanei del Mutagenista', () => {
    it('bevendo dalla libreria: modificatore di Intelligenza più metà livello', () => {
        const c = build(10);
        expect(benefit(c)).toBeGreaterThan(5);
        expect(drink(c, 'Juggernaut Mutagen (Lesser)', 'jug').hitPoints.temporary).toBe(benefit(c));
    });

    it('il minimo 0 è del modificatore, non della somma', () => {
        const c = build(10, 8);
        expect(c.abilityScores.int).toBeLessThan(10);
        expect(drink(c, 'Stone Body Mutagen (Lesser)', 'stone').hitPoints.temporary).toBe(5);
    });

    it('un altro campo di ricerca o un effetto che non è un mutageno: niente', () => {
        expect(drink(build(10, 18, { classSpecializationId: BOMBER }), 'Stone Body Mutagen (Lesser)', 'stone').hitPoints.temporary).toBe(0);
        expect(drink(build(10), 'Bless', 'bless').hitPoints.temporary).toBe(0);
        expect(drink(build(10), 'Bless', 'bless').mutagenTempHpLock).toBeUndefined();
    });

    it('per 1 minuto un altro mutageno non li ridà; passati 10 turni sì', () => {
        const hurt = spent(drink(build(10), 'Stone Body Mutagen (Lesser)', 'stone'));
        expect(drink(hurt, 'Stone Body Mutagen (Moderate)', 'two').hitPoints.temporary).toBe(0);
        let later = hurt;
        for (let i = 0; i < 9; i++) later = applyTurnStartEffects(later);
        expect(later.mutagenTempHpLock).toEqual({ roundsRemaining: 1 });
        later = applyTurnStartEffects(later);
        expect(later.mutagenTempHpLock).toBeUndefined();
        expect(drink(later, 'Energy Mutagen (Lesser)', 'energy').hitPoints.temporary).toBe(benefit(later));
    });

    it('l\'attesa finisce col pulsante sulla carta, col riposo e a fine combattimento', () => {
        const c = drink(build(10), 'Stone Body Mutagen (Lesser)', 'stone');
        const control = mutagenControls(c, 'stone').find(x => x.action === 'temphp-unlock');
        expect(control).toMatchObject({ kind: 'button', params: { n: 10 } });
        expect(applyMutagenAction(c, 'stone', 'temphp-unlock').mutagenTempHpLock).toBeUndefined();
        expect(endMutagensOnRest(c).mutagenTempHpLock).toBeUndefined();
        expect(applyCombatResetEffects(c).mutagenTempHpLock).toBeUndefined();
    });

    it('anche dall\'interruttore del modale (solo se è acceso davvero)', () => {
        const c = build(10);
        const toggled = drinkMutagen(setPhysicalMutagen(c, 'bestial', true), physicalMutagenKey('bestial'));
        expect(toggled.hitPoints.temporary).toBe(benefit(c));
        expect(drinkMutagen(c, physicalMutagenKey('bestial')).hitPoints.temporary).toBe(0);
    });

    it('l\'interruttore dello stesso mutageno già acceso come carta non è una seconda bevuta', () => {
        // Il Colosso dà PF temporanei suoi: la bevuta non ne aggiunge né riapre l'attesa
        const later = applyCombatResetEffects(spent(drink(build(10), 'Juggernaut Mutagen (Lesser)', 'jug')));
        const on = setPhysicalMutagen(later, 'juggernaut', true);
        expect(drinkMutagen(on, physicalMutagenKey('juggernaut'))).toBe(on);
    });

    it('l\'attesa resta dopo salvataggio e ricarica', () => {
        const c = drink(build(10), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(migrateCharacter(JSON.parse(JSON.stringify(c))).mutagenTempHpLock).toEqual({ roundsRemaining: 10 });
    });
});

const withVials = (c: Character, current: number): Character => ({
    ...c, customResources: [{ id: 'v', name: 'Versatile Vials', current, max: 6 }] as Character['customResources'],
});
const penalties = (c: Character) => (c.buffs ?? []).filter(b => (b.source?.startsWith('effect:') || b.source === 'alchemist:physical-mutagen') && b.bonus < 0).length;
const act = (c: Character, key: string, action: Parameters<typeof applyMutagenAction>[2]) => recalculateCharacter(applyMutagenAction(c, key, action));
const controlsOf = (c: Character, key: string) => mutagenControls(c, key).map(x => x.action);
const physicalResistance = (c: Character) => (c.resistances ?? []).filter(r => r.type === 'physical').map(r => r.value);

describe('Fiala di campo del mutagenista', () => {
    const jug = (level: number, vials = 3) => drink(withVials(build(level), vials), 'Juggernaut Mutagen (Lesser)', 'jug');

    it('spende una Fiala Versatile e toglie lo svantaggio per 1 minuto, non il beneficio', () => {
        const before = jug(4);
        const bonuses = (before.buffs ?? []).filter(b => b.bonus > 0).length;
        expect(penalties(before)).toBeGreaterThan(0);
        const after = act(before, 'jug', 'vial');
        expect(penalties(after)).toBe(0);
        expect((after.buffs ?? []).filter(b => b.bonus > 0).length).toBe(bonuses);
        expect(after.customResources![0].current).toBe(2);
        expect(after.mutagenVials).toEqual({ jug: 10 });
        let later = after;
        for (let i = 0; i < 10; i++) later = recalculateCharacter(applyTurnStartEffects(later));
        expect(later.mutagenVials).toBeUndefined();
        expect(penalties(later)).toBe(penalties(before));
    });

    it('anche sull\'interruttore del modale; una dose nuova toglie la fiala di prima', () => {
        const on = recalculateCharacter(setPhysicalMutagen(withVials(build(4), 3), 'bestial', true));
        const key = physicalMutagenKey('bestial');
        const after = act(on, key, 'vial');
        expect(penalties(on)).toBeGreaterThan(0);
        expect(penalties(after)).toBe(0);
        expect(drinkMutagen(after, key).mutagenVials).toBeUndefined();
    });

    it('senza fiale il pulsante è spento e non cambia nulla; un altro campo non ha il pulsante', () => {
        const empty = jug(4, 0);
        expect(mutagenControls(empty, 'jug').find(x => x.action === 'vial')).toMatchObject({ disabled: true });
        expect(applyMutagenAction(empty, 'jug', 'vial')).toBe(empty);
        const bomber = drink(withVials(build(4, 18, { classSpecializationId: BOMBER }), 3), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(controlsOf(bomber, 'jug')).not.toContain('vial');
    });

    it('il riposo la toglie; resta dopo salvataggio e ricarica', () => {
        const after = act(jug(4), 'jug', 'vial');
        expect(endMutagensOnRest(after).mutagenVials).toBeUndefined();
        expect(migrateCharacter(JSON.parse(JSON.stringify(after))).mutagenVials).toEqual({ jug: 10 });
    });

    it('Fiale Avanzate (11°): resistenza fisica pari a metà livello finché dura', () => {
        expect(physicalResistance(act(jug(10), 'jug', 'vial'))).toEqual([]);
        const after = act(jug(12), 'jug', 'vial');
        expect(physicalResistance(after)).toEqual([6]);
        expect(physicalResistance(act(after, 'jug', 'vial-end'))).toEqual([]);
    });
});

const withFeat = (level: number, slug: string, at: number): Character => {
    const found = getFeats().find(f => f.id === slug)!;
    return build(level, 18, { classSpecializationId: BOMBER, feats: [{ featId: found.id, level: at, source: 'class', slotType: 'class' }] });
};

describe('Mutageno Rivitalizzante (2°) e Rigurgita Mutageno (4°)', () => {
    it('1d6 ogni 2 livelli, per ogni campo di ricerca; il mutageno finisce', () => {
        for (const [slug, action, at] of [['revivifying-mutagen', 'revivify', 2], ['regurgitate-mutagen', 'regurgitate', 4]] as const) {
            const c = drink(withFeat(9, slug, at), 'Juggernaut Mutagen (Lesser)', 'jug');
            expect(mutagenControls(c, 'jug').find(x => x.action === action), slug).toMatchObject({ kind: 'button', params: { n: 4 } });
            expect(act(c, 'jug', action).activeEffects?.some(e => e.id === 'jug')).toBeFalsy();
        }
    });

    it('la CD di Rigurgita è la CD di classe; senza talento o sotto il livello niente pulsante', () => {
        const c = drink(withFeat(9, 'regurgitate-mutagen', 4), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(mutagenControls(c, 'jug').find(x => x.action === 'regurgitate')!.params!.dc).toBe(calculateClassDCWithConditions(c, ['int'])!.value);
        expect(controlsOf(drink(withFeat(3, 'regurgitate-mutagen', 4), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).not.toContain('regurgitate');
        expect(controlsOf(drink(build(9), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).not.toContain('revivify');
    });
});

describe('Mutageno Ardente (8°)', () => {
    const blazing = () => drink(withFeat(9, 'blazing-mutagen', 8), 'Juggernaut Mutagen (Lesser)', 'jug');
    const riders = (c: Character, ranged = false) => getBlazingMutagenModifiers(c, ranged).map(m => m.persistentRoll);

    it('spuntato: 1d4 da fuoco persistenti sui Colpi in mischia, non a distanza; tolta la spunta, niente', () => {
        expect(riders(blazing())).toEqual([]);
        const on = applyMutagenAction(blazing(), 'jug', 'blazing', true);
        expect(riders(on)).toMatchObject([{ base: '1d4', damageType: 'fire' }]);
        expect(riders(on, true)).toEqual([]);
        expect(riders(applyMutagenAction(on, 'jug', 'blazing', false))).toEqual([]);
    });

    it('arriva al Colpo della scheda e finisce col mutageno e col riposo; resta dopo la ricarica', () => {
        const on = applyMutagenAction(blazing(), 'jug', 'blazing', true);
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(getWeaponOptionalModifiers(on, sword, undefined, undefined, 'x', {}).some(m => m.source === 'Blazing Mutagen')).toBe(true);
        expect(endMutagensOnRest(on).mutagenBlazing).toBeUndefined();
        expect(applyMutagenAction(drink(on, 'Stone Body Mutagen (Lesser)', 'stone'), 'jug', 'blazing', false).mutagenBlazing).toBeUndefined();
        expect(migrateCharacter(JSON.parse(JSON.stringify(on))).mutagenBlazing).toEqual(['jug']);
    });

    it('senza il talento niente spunta', () => {
        expect(controlsOf(drink(build(9), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).not.toContain('blazing');
    });
});

describe('Scoperta di Campo (5°): il mutageno finisce', () => {
    it('dal 5°, sulla carta e sull\'interruttore', () => {
        const low = drink(build(4), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(controlsOf(low, 'jug')).not.toContain('discovery');
        const card = drink(build(5), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(act(card, 'jug', 'discovery').activeEffects?.some(e => e.id === 'jug')).toBeFalsy();
        const toggled = setPhysicalMutagen(build(5), 'quicksilver', true);
        expect(act(toggled, physicalMutagenKey('quicksilver'), 'discovery').activeToggles ?? []).not.toContain('alchemist:quicksilver-physique');
    });
});
