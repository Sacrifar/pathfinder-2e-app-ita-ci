/**
 * Effetti di libreria del Vortice, del Rivethun Invoker e dell'Oracolo.
 * Expel Maelstrom: «Success […] a -1 status penalty to all saving throws and skill checks for 1 minute. Failure […] -2 […] for 10 minutes.
 * Critical Failure […] As failure, but the creature also must roll twice and take the lower result on its next saving throw or skill check».
 * Invoke Defense / Movement / Offense: «for the duration of your spirit trance». One with the Spirits: «For 1 minute, you gain fast healing 5
 * and you become concealed […] Your Strikes gain the benefits of a ghost touch property rune». Trance of Celerity: «+5-foot status bonus to your
 * Speeds for 1 minute», +10 / +15 / +20 con Cursebound 2 / 3 / 4.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { effectNameIt, getEffectByName, getEffectLibrary, getReceivedEffects } from '../data/effectLibrary';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { activateLibraryEffect, libraryEffectCounter } from './compositionDuration';
import { deactivateEffect } from './effectActivation';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { previewEffect } from './effectDescribe';
import { getSuggestedEffects } from './effectSuggestions';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getBuffBonus, getEffectiveConditions } from './conditionModifiers';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { rollOptionToggleName } from './rollOptionToggleName';
import { calculateDamageBreakdown } from './damageBreakdown';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const entry = (name: string, instanceId: string): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    abilityScores: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, equipment: [entry('Dagger', 'i-dag')], ...extra,
} as unknown as Character);
const instance = (name: string, choices?: Record<string, string>): ActiveEffect => {
    const def = getEffectByName(name)!;
    return createActiveEffect(def, `inst-${def.id}`, { choices: choices ?? defaultEffectChoices(def) });
};
const switchOn = (c: Character, name: string, choices?: Record<string, string>) => activateLibraryEffect(c, instance(name, choices));
const withEffect = (name: string, extra: Partial<Character> = {}, choices?: Record<string, string>) => build({ ...extra, activeEffects: [instance(name, choices)] });
const rounds = (c: Character, name: string) => c.activeEffects?.find(e => e.effectId === getEffectByName(name)!.id)?.roundsRemaining;
const names = (c: Character) => (c.activeEffects ?? []).map(e => getEffectLibrary().find(d => d.id === e.effectId)!.name);
const t = (dict: object) => (key: string) => (dict as Record<string, string>)[key] ?? key;
const save = (c: Character, selector: 'will' | 'fortitude' | 'reflex') => getBuffBonus(c.buffs, selector);
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons());
const line = (c: Character, match: (name: string) => boolean) => {
    const item = strikes(c).find(i => match((i as { weaponData: { name: string } }).weaponData.name))!;
    return item ? getStrikeLine(c, item, { language: 'en', t: (k: string) => k }) : undefined;
};
const feat = (name: string, level: number) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const };
};

const INVOKES = ['Invoke Defense', 'Invoke Movement', 'Invoke Offense'] as const;

beforeAll(async () => { await loadContentTranslations(); });

describe('le voci nuove della libreria', () => {
    it.each([
        ['Expel Maelstrom (Success)', 'Espellere il Vortice (Successo)'],
        ['Expel Maelstrom (Failure or Critical Failure)', 'Espellere il Vortice (Fallimento o Fallimento critico)'],
        ['Expel Maelstrom (Misfortune)', 'Espellere il Vortice (Sfortuna)'],
        ['Invoke Defense', 'Invocare la Difesa'],
        ['Invoke Movement', 'Invocare il Movimento'],
        ['Invoke Offense', "Invocare l'Offesa"],
        ['One with the Spirits', 'Uno con gli Spiriti'],
        ['Trance of Celerity', 'Trance di Celerità'],
    ])('%s c\'è, col nome italiano; le note hanno EN e IT', (name, nameIt) => {
        const def = getEffectByName(name)!;
        expect(effectNameIt(def)).toBe(nameIt);
        for (const key of def.noteKeys ?? []) {
            expect(key in en, key).toBe(true);
            expect(key in itDict, key).toBe(true);
        }
    });

    it('gli esiti di Espellere il Vortice sono ricevuti e non si suggeriscono a chi ha il Vortice', () => {
        const owner = build({ feats: [feat('Curse Maelstrom Dedication', 2)] });
        for (const name of ['Expel Maelstrom (Success)', 'Expel Maelstrom (Failure or Critical Failure)', 'Expel Maelstrom (Misfortune)']) {
            expect(getReceivedEffects().map(e => e.name)).toContain(name);
            expect(getSuggestedEffects(owner).map(s => s.def.name)).not.toContain(name);
        }
    });

    it.each([...INVOKES, 'One with the Spirits', 'Trance of Celerity'])('%s è suggerita a chi ha il talento', name => {
        // Trance of Celerity è dell'Oracolo; gli altri sono talenti d'archetipo e valgono solo con la Dedizione, che da sola non li suggerisce
        const dedication = name === 'Trance of Celerity' ? [] : [feat('Rivethun Invoker Dedication', 2)];
        const owner = build({ level: 16, feats: [...dedication, feat(name, 16)] });
        expect(getSuggestedEffects(owner).map(s => s.def.name)).toContain(name);
        expect(getSuggestedEffects(build({ feats: dedication })).map(s => s.def.name)).not.toContain(name);
    });

    it('l\'anteprima in italiano non mostra chiavi né testo inglese', () => {
        const sheet = build({ level: 16 });
        for (const name of ['Expel Maelstrom (Success)', 'Expel Maelstrom (Failure or Critical Failure)', 'Expel Maelstrom (Misfortune)', ...INVOKES, 'One with the Spirits', 'Trance of Celerity']) {
            const lines = previewEffect(sheet, instance(name), t(itDict), 'it').join(' | ');
            expect(lines, name).not.toBe('');
            expect(lines, name).not.toMatch(/effects\.|saving-throw|skill-check|all-speeds|PF2E\.|\{item|bludgeoning|burrow|climb\b|spirit\b|Cursebound\b|Speed/);
        }
    });
});

describe('contatori di durata', () => {
    it.each([
        ['Expel Maelstrom (Success)', 10], ['Expel Maelstrom (Failure or Critical Failure)', 100], ['One with the Spirits', 10],
        ['Trance of Celerity', 10], ['Enter Spirit Trance', 10],
    ])('%s parte con %i round, e riaccenderla rinnova la carta invece di aggiungerne una', (name, total) => {
        const once = switchOn(build(), name);
        expect(rounds(once, name)).toBe(total);
        const again = switchOn({ ...once, activeEffects: once.activeEffects!.map(e => ({ ...e, roundsRemaining: 3 })) }, name);
        expect(names(again)).toEqual([name]);
        expect(rounds(again, name)).toBe(total);
    });

    it('la sfortuna non ha un contatore: si spegne con il tiro', () => {
        expect(rounds(switchOn(build(), 'Expel Maelstrom (Misfortune)'), 'Expel Maelstrom (Misfortune)')).toBeUndefined();
    });

    it('ogni voce con `countdown` parte davvero col contatore (non oltre 10 minuti, non mantenuta)', () => {
        const wrong = getEffectLibrary().filter(d => d.countdown && !libraryEffectCounter(d)).map(d => `${d.name}: ${d.duration}`);
        expect(wrong).toEqual([]);
    });

    it.each(INVOKES)('%s segue la trance: prende i round che le restano', name => {
        const trance = switchOn(build({ level: 12 }), 'Enter Spirit Trance');
        const late = { ...trance, activeEffects: trance.activeEffects!.map(e => ({ ...e, roundsRemaining: 4 })) };
        expect(rounds(switchOn(late, name), name)).toBe(4);
    });

    it('un\'Invocazione senza trance accesa non ha contatore, e riusarla cambia la scelta', () => {
        const one = switchOn(build(), 'Invoke Defense', { resistance: 'piercing' });
        expect(rounds(one, 'Invoke Defense')).toBeUndefined();
        const two = switchOn(one, 'Invoke Defense', { resistance: 'slashing' });
        expect(two.activeEffects!.map(e => e.choices?.resistance)).toEqual(['slashing']);
    });

    it('spegnere, rinnovare o far scadere la trance toglie le Invocazioni, non gli altri effetti', () => {
        const on = ['Enter Spirit Trance', 'Invoke Defense', 'Invoke Offense', 'One with the Spirits'].reduce((c, name) => switchOn(c, name), build({ level: 16 }));
        const tranceId = `inst-${getEffectByName('Enter Spirit Trance')!.id}`;
        expect(names(deactivateEffect(on, tranceId))).toEqual(['One with the Spirits']);
        expect(names(deactivateEffect(on, `inst-${getEffectByName('Invoke Defense')!.id}`))).toEqual(['Enter Spirit Trance', 'Invoke Offense', 'One with the Spirits']);
        expect(names(switchOn(on, 'Enter Spirit Trance'))).toEqual(['One with the Spirits', 'Enter Spirit Trance']);
        // dieci turni: la trance e quello che ne dipende finiscono insieme
        let c = on;
        for (let turn = 0; turn < 10; turn++) c = applyTurnStartEffects(tickTurnEffects(c));
        expect(names(c)).toEqual([]);
    });

    it('un\'Invocazione accesa prima della trance (senza contatore) finisce con lei', () => {
        const on = switchOn(switchOn(build(), 'Invoke Defense'), 'Enter Spirit Trance');
        const last = { ...on, activeEffects: on.activeEffects!.map(e => e.roundsRemaining === undefined ? e : { ...e, roundsRemaining: 1 }) };
        expect(names(applyCombatResetEffects(last))).toEqual([]);
    });
});

describe('Espellere il Vortice', () => {
    it.each([['Expel Maelstrom (Success)', -1], ['Expel Maelstrom (Failure or Critical Failure)', -2]])('%s: %i di stato ai tiri salvezza', (name, value) => {
        const c = withEffect(name);
        expect([save(c, 'fortitude'), save(c, 'will'), save(c, 'reflex')]).toEqual([value, value, value]);
    });

    it('il fallimento non chiede il grado di successo: la sfortuna del fallimento critico è la sua voce a parte', () => {
        const def = getEffectByName('Expel Maelstrom (Failure or Critical Failure)')!;
        expect(def.choices).toEqual([]);
        expect(def.noteKeys).toHaveLength(1);
    });
});

describe('Invocazioni', () => {
    it.each(['bludgeoning', 'piercing', 'slashing'])('Difesa (%s): resistenza pari a metà livello', type => {
        const c = withEffect('Invoke Defense', { level: 9 }, { resistance: type });
        expect(c.resistances).toEqual([expect.objectContaining({ type, value: 4 })]);
    });

    it.each([['climb', 25], ['fly', 25], ['swim', 25], ['burrow', 12]])('Movimento (%s): %i piedi', (type, value) => {
        const c = withEffect('Invoke Movement', { level: 12 }, { speed: type });
        expect((c.speed as unknown as Record<string, number>)[type]).toBe(value);
    });

    it.each([[4, '1d8'], [5, '2d8'], [12, '3d8'], [20, '4d8']])('Offesa al livello %i: Colpo senz\'armi %s spirituale', (level, dice) => {
        const c = withEffect('Invoke Offense', { level });
        const strike = line(c, name => name === 'Invoke Offense')!;
        expect(strike.damageText).toMatch(new RegExp(`^${dice}(\\+\\d+)? spirit`));
        const item = strikes(c).find(i => (i as { weaponData: { name: string } }).weaponData.name === 'Invoke Offense') as unknown as { weaponData: { nameIt: string; traits: string[]; group: string; category: string } };
        expect(item.weaponData).toMatchObject({ nameIt: "Invocare l'Offesa", group: 'brawling', category: 'unarmed' });
        expect(item.weaponData.traits).toEqual(['agile', 'finesse', 'magical']);
    });

    it('senza l\'effetto il Colpo non c\'è', () => {
        expect(line(build(), name => name === 'Invoke Offense')).toBeUndefined();
    });
});

describe('Uno con gli Spiriti', () => {
    it('guarigione rapida 5, occultato, runa Tocco Fantasma sui Colpi', () => {
        const c = withEffect('One with the Spirits', { level: 16 });
        expect(c.fastHealing).toEqual(expect.arrayContaining([expect.objectContaining({ value: 5 })]));
        expect(getEffectiveConditions(c).map(x => x.id)).toContain('concealed');
        const dagger = line(c, name => name === 'Dagger')!;
        expect(JSON.stringify(dagger)).toContain('ghostTouch');
        expect(JSON.stringify(line(build({ level: 16 }), name => name === 'Dagger'))).not.toContain('ghostTouch');
    });

    it('riaccesa dopo averla spenta, l\'interruttore riparte spento', () => {
        const on = setSituationToggle(switchOn(build({ level: 16 }), 'One with the Spirits'), 'one-with-the-spirits-damage', true);
        const gone = recalculateCharacter(deactivateEffect(on, `inst-${getEffectByName('One with the Spirits')!.id}`));
        const again = recalculateCharacter(switchOn(gone, 'One with the Spirits'));
        expect(line(again, name => name === 'Dagger')!.damageText).toMatch(/piercing/);
        // scaduta con i turni, uguale
        let expired = recalculateCharacter(on);
        for (let turn = 0; turn < 10; turn++) expired = applyTurnStartEffects(tickTurnEffects(expired));
        expect(line(recalculateCharacter(switchOn(expired, 'One with the Spirits')), name => name === 'Dagger')!.damageText).toMatch(/piercing/);
    });

    it('«i Colpi infliggono danno spirituale» è un interruttore del pannello, spento di partenza', () => {
        const c = withEffect('One with the Spirits', { level: 16 });
        const toggles = (sheet: Character) => groupsForPanel(collectSituationalEffects(sheet).groups).map(g => g.toggle);
        expect(toggles(c)).toContain('one-with-the-spirits-damage');
        expect(toggles(build({ level: 16 }))).not.toContain('one-with-the-spirits-damage');
        expect(line(c, name => name === 'Dagger')!.damageText).toMatch(/piercing/);
        const on = recalculateCharacter(setSituationToggle(c, 'one-with-the-spirits-damage', true));
        expect(line(on, name => name === 'Dagger')!.damageText).toMatch(/spirit/);
        expect(line(on, name => name === 'Dagger')!.damageText).not.toMatch(/piercing/);
        // la finestra dei dadi legge la scomposizione del danno: anche lì il dado base cambia tipo
        const rolled = strikes(on).find(i => (i as { weaponData: { name: string } }).weaponData.name === 'Dagger')!;
        const { weaponData, isTwoHanded } = rolled as unknown as { weaponData: Parameters<typeof calculateDamageBreakdown>[1]; isTwoHanded: boolean };
        expect(calculateDamageBreakdown(on, weaponData, isTwoHanded, rolled as unknown as EquippedItem).base[0].damageType).toBe('spirit');
        // ogni Colpo, anche senz'armi
        const all = strikes(on).map(item => getStrikeLine(on, item, { language: 'en', t: (k: string) => k }).damageText);
        expect(all.length).toBeGreaterThan(1);
        for (const text of all) expect(text).toMatch(/spirit/);
        const off = recalculateCharacter({ ...on, activeEffects: [] });
        expect(line(off, name => name === 'Dagger')!.damageText).toMatch(/piercing/);
        expect(rollOptionToggleName('one-with-the-spirits-damage', 'it')).toBe('Danno spirituale (Uno con gli Spiriti)');
    });
});

describe('Trance di Celerità', () => {
    const oracle = (curseboundValue: number) => ({ oracleCurse: { curseboundValue, maxCurseboundValue: 4 } }) as unknown as Partial<Character>;

    it.each([[0, 30], [1, 30], [2, 35], [3, 40], [4, 45]])('Cursebound %i: Velocità %i piedi', (value, speed) => {
        expect(withEffect('Trance of Celerity', oracle(value)).speed.land).toBe(speed);
    });

    it('chi non è un oracolo prende +5', () => {
        expect(withEffect('Trance of Celerity').speed.land).toBe(30);
    });
});
