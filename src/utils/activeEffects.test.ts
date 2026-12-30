import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName, getEffectLibrary, getReceivedEffects, effectNameIt, type EffectDef } from '../data/effectLibrary';
import { getFeats, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { setSituationToggle, getEffectiveToggles } from './situationalToggles';
import { rollOptionToggleName } from './rollOptionToggleName';
import { loadContentTranslations } from '../data/i18n';
import { en as en_ } from '../i18n/en';
import { it as it_ } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { getBuffBonus, calculateConditionPenalties } from './conditionModifiers';
import { calculateSavingThrow } from './pf2e-math';
import { calculateSkills, getAC, getInitiativeMod } from './sheetStats';
import { getArmorPenalties } from './armorPenalties';
import { activateEffect, deactivateEffect, effectTempHp } from './effectActivation';
import { describeActiveEffect } from './effectDescribe';
import { stackOptionalBonus } from './optionalRollStore';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank, effectChoicesComplete, normalizeEffectChoices, visibleEffectChoices } from './effectInstances';
import { hasWeaponChoice } from './weaponChoiceEffects';
import { isLastingConditionGrant } from './reminderConditions';
import { getSpiritRows } from './spiritEffects';

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (level: number, effects: ActiveEffect[] = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        activeEffects: effects, ...extra,
    } as Character);

function activate(def: EffectDef, level: number, opts: { rank?: number; choices?: Record<string, string> } = {}): ActiveEffect {
    return createActiveEffect(def, `inst-${def.id}`, { rank: opts.rank ?? defaultEffectRank(def), choices: opts.choices ?? defaultEffectChoices(def) });
}
const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};

describe('effect library', () => {
    it('has 60 to 500 entries, each with a unique id', () => {
        const lib = getEffectLibrary();
        expect(lib.length).toBeGreaterThanOrEqual(60);
        // 500: la libreria è cresciuta di 24 voci con gli effetti di fortuna e sfortuna (379 -> 403) e di 47 con gli effetti sull'arma scelta
        // 600: i 16 gradi di Cognitivo, Argento Vivo, Bestiale e Cuore di Drake hanno portato la libreria a 504 voci
        expect(lib.length).toBeLessThanOrEqual(600);
        expect(new Set(lib.map(e => e.id)).size).toBe(lib.length);
    });

    it('every entry changes the sheet or offers a situational choice when switched on (no inert entries)', () => {
        const inert: string[] = [];
        // Not the effects on a picked weapon: they change the Strike of that weapon, proved one by one in weaponChoiceEffects.test.ts
        for (const def of getEffectLibrary().filter(d => !hasWeaponChoice(d))) {
            // Compare with and without the stance while meeting its equipment requirements.
            const gear: Partial<Character> = {};
            if (def.stanceSlug === 'whirlwind-stance') {
                const staff = getWeapons().find(w => w.name === 'Bo Staff')!;
                gear.equipment = [{ id: staff.id, name: staff.name, quantity: 1, bulk: 2, wielded: { hands: 2 } }];
            }
            if (def.stanceSlug === 'cenotaph-stance' || def.stanceSlug === 'paragons-guard') gear.equippedShield = getShields().find(s => s.name === 'Steel Shield')!.id;
            if (def.stanceSlug === 'buckler-dance') gear.equippedShield = getShields().find(s => s.name === 'Buckler')!.id;
            if (def.name === 'Reflexive Shield') {
                const buckler = getShields().find(s => s.name === 'Buckler')!;
                gear.equippedShield = buckler.id;
                gear.shieldState = { raised: true, currentHp: buckler.maxHp };
            }
            const base = build(10, [], gear);
            const on = build(10, [activate(def, 10)], gear);
            if (def.name === 'Reflexive Shield') expect(calculateSavingThrow(on, 'reflex') - calculateSavingThrow(base, 'reflex')).toBe(1);
            const defense = [...(on.resistances ?? []), ...(on.weaknesses ?? []), ...(on.immunities ?? []), ...(on.fastHealing ?? []), ...(on.regeneration ?? [])].some(e => e.source?.kind === 'effect');
            const buffs = (on.buffs ?? []).some(b => b.source?.startsWith('effect:'));
            const speed = JSON.stringify(on.speed) !== JSON.stringify(base.speed) || JSON.stringify(on.senses) !== JSON.stringify(base.senses) || JSON.stringify(on.senseDetails) !== JSON.stringify(base.senseDetails);
            const optional = listOptionalRollModifiers(on).some(m => m.source === def.name);
            const sit = collectSituationalEffects(on);
            // (a degree rule with no condition is applied by the roll itself: L-K16-3b-2)
            const situational = [...sit.groups.flatMap(g => g.effects), ...sit.rollModifiers, ...sit.unresolved, ...sit.staticDegree, ...sit.staticRollTwice].some(e => e.source.kind === 'effect' && e.source.name === def.name);
            // Victorious Vigor / Vivacious Bravado read ability modifiers: check them on a sheet with 14s
            const strong = { ...on, abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 } };
            const tempHp = effectTempHp(strong, activate(def, 10)) > 0;
            // An effect that only sets a roll option a feat's Strike waits for (Core Cannon: `core-cannon`) changes the sheet on a character who owns that feat:
            // it gives the Strike (sf2-colpi-lacune)
            const gives = def.sources.filter(s => s.kind === 'feat').some(s => {
                const feat = getFeats().find(f => f.name === s.name);
                if (!feat) return false;
                const owner = { feats: [{ featId: feat.rawId || feat.id, level: Number(feat.level) || 1, source: 'ancestry', slotType: 'ancestry' }] } as unknown as Partial<Character>;
                return getRuleGrantedStrikes(build(20, [activate(def, 20)], owner)).length > getRuleGrantedStrikes(build(20, [], owner)).length;
            });
            // A stage that only leaves a condition on the sheet when it is switched on (Zerk, stage 2: Drained): proved in zerkEffects.test.ts
            const lasting = def.rules.some(isLastingConditionGrant);
            // Spiritual spells (`def.spirit`: Armament, Guardian, Weapon) are not creatures: no number on the sheet changes (no buffs
            // by rule). Switching the card on adds the reminder row under the PC in the initiative, with Hit Points for the Guardian:
            // that row is checked here, so an entry that stops producing it is inert again
            const reminder = def.spirit !== undefined && getSpiritRows(on).some(row =>
                row.id === `inst-${def.id}` && (def.spirit?.hitPoints === undefined || (row.maxHp ?? 0) > 0));
            const raised = gear.equippedShield && getAC(on, calculateConditionPenalties([])) > getAC(base, calculateConditionPenalties([]));
            if (!defense && !buffs && !speed && !optional && !situational && !tempHp && !gives && !lasting && !reminder && !raised) inert.push(def.name);
        }
        expect(inert).toEqual([]);
    });

    it('L-E5 review: effects on other creatures, item-toggle duplicates and inert entries are not in the library', () => {
        const names = new Set(getEffectLibrary().map(e => e.name));
        const gone = [
            // (Effects whose source text gives them to the target are back as `received` entries since L-E5b-1: see the test below)
            // Clandestine Cloak: the item already has its own toggle in the situational panel
            'Clandestine Cloak', 'Clandestine Cloak (Greater)',
            // Allies, not the user
            'Bolstering Croak', 'Glaive of the Artist', 'Font of Serenity',
            // Inert for a living character
            'Hallowed Ground',
        ];
        expect(gone.filter(n => names.has(n))).toEqual([]);
    });

    it('L-E5b-1: effects a character suffers from others are flagged `received` (a flag, not a category), found by search, applicable like any other', () => {
        const received = getReceivedEffects();
        // 34 + 8 sfortune subite (Ill Omen, Albatross Curse x2, Discomfiting Whispers, Outcast's Curse x2, Sage's Curse x2) + 5 fortune che l'autore sceglie
        // per un altro (Bless Ally, Fortunate Blow, Guide the Timeline, Guiding Words, Inspired Stratagem): effetti di fortuna e sfortuna
        // 53 = 48 + le 5 penalità subite da un'arma (Weapon Tampered With x2, Disarm (Success), due carte del Mazzo dei Fallimenti Critici): effetti sull'arma scelta
        // + Curse Maelstrom State (il -1 che prende chi sta vicino a un altro) + i tre esiti di Expel Maelstrom che subisce il bersaglio
        expect(received.length).toBe(59); // + Helpful Tinkering e Temper Armament (effetti dati da un altro, sull'arma scelta); 53 = 47 + Leaden Steps (lotto F3: Encumbered come condizione derivata dall'effetto) + 5
        // ('other': Disarm e le carte del fallimento critico non vengono da un incantesimo, un oggetto o un talento)
        expect(received.every(d => d.received === true && ['spell', 'item', 'feat', 'other'].includes(d.category))).toBe(true);
        expect(getEffectLibrary().filter(d => d.received).map(d => d.id).sort()).toEqual(received.map(d => d.id).sort());
        const names = new Set(received.map(d => d.name));
        for (const n of ['Stumbling Curse', 'Staggering Fire', 'Chaotic Spell', 'Silk Bracelet', 'Forge (Critical Failure)', 'Wish-Twisted Form (Failure)', 'Wish-Twisted Form (Success)', 'Threefold Limb (Ice)',
            'Clinging Ice', 'Elemental Betrayal', 'Static Snare', 'Hobbling Snare', 'Grasping Snare', 'Aura of Despair', 'Sulfur Bomb']) expect(names.has(n), n).toBe(true);
        // Stonethroat Ammunition (Success): the `fangs-attack`/`jaws-attack` selectors are not supported by the loader (ratchet of loader.fidelity), so it stays out
        expect(getEffectLibrary().some(d => d.name.startsWith('Stonethroat Ammunition'))).toBe(false);
        // Not effects a PC suffers: the caster's own damage, a familiar, the caster's mark; allies' buffs and the others of the review stay out
        for (const n of ['Entropic Wheel', 'Phase Familiar', "Vindicator's Mark", 'Font of Serenity', 'Bolstering Croak', 'Glaive of the Artist']) expect(getEffectLibrary().some(d => d.name === n), n).toBe(false);
        // Ordinary entries are not flagged
        expect(getEffectByName('Bless')?.received).toBeUndefined();
        // Switched on by hand, a received effect really changes the sheet: Stumbling Curse (-2 Acrobatics/Athletics checks), Clinging Ice (Speed penalty)
        const stumbling = build(10, [activate(effect('Stumbling Curse'), 10)]);
        const plain = build(10);
        const athletics = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === 'athletics')!.modifier;
        expect(athletics(stumbling)).toBe(athletics(plain) - 2);
        expect(JSON.stringify(build(10, [activate(effect('Clinging Ice'), 10)]).speed)).not.toBe(JSON.stringify(plain.speed));
    });

    it('Pact Broker: the penalty to attack and damage is an optional modifier against the hex\'s origin, not a fixed penalty on every roll', () => {
        const on = build(10, [activate(effect('Pact Broker'), 10, { choices: { pactBroker: '-2' } })]);
        const mods = listOptionalRollModifiers(on).filter(m => m.source === 'Pact Broker');
        expect(mods.length).toBeGreaterThan(0);
        expect(mods.every(m => m.bonus === -2 && m.conditions.includes('target:pact-broker-side'))).toBe(true);
        expect(mods.flatMap(m => m.selectors).some(s => /attack/.test(s))).toBe(true);
        expect(mods.flatMap(m => m.selectors).some(s => /damage/.test(s))).toBe(true);
        // Nothing is applied by itself: the fixed attack bonuses of the sheet are those of a plain character
        const plain = build(10);
        expect(JSON.stringify(on.buffs?.filter(b => b.source?.startsWith('effect:')))).toBe(JSON.stringify(plain.buffs?.filter(b => b.source?.startsWith('effect:'))));
        expect(it_['situational.situation.target:pact-broker-side']).toBeTruthy();
        expect(en_['situational.situation.target:pact-broker-side']).toBeTruthy();
    });

    it('Chatterer of Follies: the Will penalty is offered against illusion and mental spells, as the item says (not "enchantment")', () => {
        const mods = listOptionalRollModifiers(build(10, [activate(effect('Chatterer of Follies'), 10)])).filter(m => m.source === 'Chatterer of Follies');
        expect(mods.length).toBeGreaterThan(0);
        const atoms = mods.flatMap(m => m.conditions);
        expect(atoms).toEqual(expect.arrayContaining(['mental', 'illusion']));
        expect(atoms).not.toContain('enchantment');
    });

    it('Ongoing Selfishness carries a note: the resistance covers only the enemy that triggered the reaction', () => {
        const def = effect('Ongoing Selfishness');
        expect(def.noteKeys).toEqual(['effects.note.ongoingSelfishness']);
        expect(def.description).toContain('Only against damage from the enemy that triggered the reaction');
    });

    it('every library entry has an Italian name', async () => {
        await loadContentTranslations();
        expect(getEffectLibrary().filter(d => !effectNameIt(d)).map(d => d.name)).toEqual([]);
    });

    it('i qualificatori tra parentesi dei nomi italiani sono tradotti (gradi di successo, tipi, stadi), non lasciati in inglese', async () => {
        await loadContentTranslations();
        const it = (name: string) => effectNameIt(effect(name));
        expect(it('Incendiary Ashes (Failure)')).toBe('Ceneri Incendiarie (Fallimento)');
        expect(it('Faerie Dust (Critical Failure)')).toBe('Polvere di Fata (Fallimento critico)');
        expect(it('Deadweight Snare (Success)')).toBe('Trappola del Peso Morto (Successo)');
        expect(it('Deadweight Snare (Failure/Critical Failure)')).toBe('Trappola del Peso Morto (Fallimento/Fallimento critico)');
        expect(it('Garden of Death (Critical Success)')).toBe('Giardino della Morte (Successo critico)');
        expect(it('Threefold Limb (Ice)')).toBe('Arto Triplice (Ghiaccio)');
        expect(it("Arboreal's Revenge (Speed Penalty)")).toBe("Vendetta dell'Arboreo (Penalità alla Velocità)");
        expect(it('Take its Course (Affliction, Hinder)')).toBe('Fare il Proprio Corso (Afflizione, Ostacolo)');
        expect(it("Silkspinner's Shield (Animated Strike)")).toBe('Scudo del Filatore di Seta (Colpo Animato)');
        expect(it('Demon Dust (Stage 2)')).toBe('Polvere Demoniaca (Stadio 2)');
        // The whole library: no Italian name keeps one of the English qualifiers
        const English = /\((?:[^)]*\b)?(?:Success|Failure|Critical|Affliction|Hinder|Speed Penalty|Animated Strike|Ice|Stage \d|Climb|Resistance|Circumstance)\b[^)]*\)\s*$/;
        const leftover = getEffectLibrary().map(d => effectNameIt(d) ?? '').filter(name => English.test(name));
        expect(leftover).toEqual([]);
    });
});

describe('effects with numbers from the spell rank and a pick', () => {
    const resist = effect('Resist Energy');

    it('Resist Energy gives resistance by rank to the chosen energy', () => {
        const rank1 = build(10, [activate(resist, 10, { rank: 1, choices: { resistEnergyType: 'fire' } })]);
        expect(rank1.resistances.find(r => r.type === 'fire' && r.source?.kind === 'effect')?.value).toBe(5);
        const rank4 = build(10, [activate(resist, 10, { rank: 4, choices: { resistEnergyType: 'cold' } })]);
        expect(rank4.resistances.find(r => r.type === 'cold')?.value).toBe(10);
        expect(rank4.resistances.some(r => r.type === 'fire')).toBe(false);
        expect(build(10, [activate(resist, 10, { rank: 7, choices: { resistEnergyType: 'acid' } })]).resistances.find(r => r.type === 'acid')?.value).toBe(15);
    });

    it('is removed with the effect and leaves manual resistances alone', () => {
        const manual = { id: 'm1', type: 'poison', value: 3, origin: 'manual' as const };
        const on = build(10, [activate(resist, 10, { rank: 1, choices: { resistEnergyType: 'fire' } })], { resistances: [manual] });
        expect(on.resistances.map(r => r.type).sort()).toEqual(['fire', 'poison']);
        const off = recalculateCharacter({ ...on, activeEffects: [] });
        expect(off.resistances.map(r => r.type)).toEqual(['poison']);
    });

    it('two copies for different energies are both applied', () => {
        const a = { ...activate(resist, 10, { rank: 1, choices: { resistEnergyType: 'fire' } }), id: 'a' };
        const b = { ...activate(resist, 10, { rank: 1, choices: { resistEnergyType: 'cold' } }), id: 'b' };
        const c = build(10, [a, b]);
        expect(c.resistances.filter(r => r.source?.kind === 'effect').map(r => r.type).sort()).toEqual(['cold', 'fire']);
    });

    it('is builder-mode safe: lowering the level keeps the effect and its picks', () => {
        const on = build(10, [activate(resist, 10, { rank: 4, choices: { resistEnergyType: 'fire' } })]);
        const low = recalculateCharacter({ ...on, level: 2 });
        expect(low.activeEffects).toHaveLength(1);
        expect(low.activeEffects![0].choices).toEqual({ resistEnergyType: 'fire' });
        expect(low.resistances.find(r => r.type === 'fire')?.value).toBe(10);
    });

    it('survives migrateCharacter and drops malformed stored entries', () => {
        const stored = { ...build(5), activeEffects: [{ id: 'x', effectId: resist.id, rank: 2, choices: { resistEnergyType: 'fire' } }, { nope: true }] } as unknown as Character;
        expect(migrateCharacter(stored).activeEffects).toEqual([{ id: 'x', effectId: resist.id, rank: 2, choices: { resistEnergyType: 'fire' } }]);
    });
});

describe('FlatModifier effects', () => {
    it('Protection: +1 status to AC and saves, switched off with the effect', () => {
        const on = build(5, [activate(effect('Protection'), 5)]);
        expect(getBuffBonus(on.buffs, 'ac')).toBe(1);
        expect(getBuffBonus(on.buffs, 'will')).toBe(1);
        expect(calculateSavingThrow(on, 'will')).toBe(calculateSavingThrow(build(5), 'will') + 1);
        expect(on.buffs.some(b => b.selector === 'ac' && b.source === 'effect:Protection')).toBe(true);
        const off = recalculateCharacter({ ...on, activeEffects: [] });
        expect(getBuffBonus(off.buffs, 'ac')).toBe(0);
        expect(off.buffs.some(b => b.source?.startsWith('effect:'))).toBe(false);
    });

    it('Heroism scales with the rank (+1 / +2 / +3)', () => {
        const heroism = effect('Heroism');
        const bonus = (rank: number) => build(10, [activate(heroism, 10, { rank })]).buffs.find(b => b.selector === 'perception' && b.source === 'effect:Heroism')?.bonus;
        expect([bonus(3), bonus(6), bonus(9)]).toEqual([1, 2, 3]);
    });

    it('the same bonus type from two effects does not stack on AC', () => {
        const protection = { ...activate(effect('Protection'), 5), id: 'p' };
        const magicHide = { ...activate(effect('Magic Hide'), 5), id: 'm' };
        expect(getBuffBonus(build(5, [protection, magicHide]).buffs, 'ac')).toBe(1);
    });
});

describe('speed and senses', () => {
    it("Cheetah's Elixir (Lesser) adds +5 to the land Speed, once", () => {
        const base = build(5);
        expect(build(5, [activate(effect("Cheetah's Elixir (Lesser)"), 5)]).speed.land).toBe(base.speed.land + 5);
    });
    it('Potion of Flying gives a fly Speed', () => {
        expect(build(10, [activate(effect('Potion of Flying (Standard)'), 10)]).speed.fly).toBe(40);
    });
});

describe('choices', () => {
    it('Chromatic Armor asks for a third damage type only with three actions', () => {
        const def = effect('Chromatic Armor');
        expect(visibleEffectChoices(def, { chromaticArmorFirst: 'fire', 'actions-used': 'two' }).map(c => c.flag)).not.toContain('chromaticArmorThird');
        expect(visibleEffectChoices(def, { 'actions-used': 'three' }).map(c => c.flag)).toContain('chromaticArmorThird');
        expect(effectChoicesComplete(def, {})).toBe(false);
        expect(effectChoicesComplete(def, defaultEffectChoices(def))).toBe(true);
    });

    it('Chromatic Armor with two actions resists two types, with three actions three', () => {
        const def = effect('Chromatic Armor');
        const choices = (actions: string) => ({ 'actions-used': actions, chromaticArmorFirst: 'fire', chromaticArmorSecond: 'acid', chromaticArmorThird: 'sonic' });
        const types = (actions: string) => build(10, [activate(def, 10, { rank: 4, choices: choices(actions) })]).resistances.filter(r => r.source?.kind === 'effect').map(r => r.type).sort();
        expect(types('two')).toEqual(['acid', 'fire']);
        expect(types('three')).toEqual(['acid', 'fire', 'sonic']);
    });

    it('the default spell rank is the base rank of the effect, whatever the character level', () => {
        const def = effect('Chromatic Armor');
        expect(defaultEffectRank(def)).toBe(def.level);
        expect(def.level).toBe(4);
    });

    it('Chromatic Armor never offers a colour twice: defaults are distinct, later choices exclude the earlier picks', () => {
        const def = effect('Chromatic Armor');
        const two = defaultEffectChoices(def);
        expect(two.chromaticArmorFirst).not.toBe(two.chromaticArmorSecond);
        expect(two.chromaticArmorThird).toBeUndefined();
        const three = normalizeEffectChoices(def, { ...two, 'actions-used': 'three' });
        expect(new Set([three.chromaticArmorFirst, three.chromaticArmorSecond, three.chromaticArmorThird]).size).toBe(3);

        const shown = (choices: Record<string, string>, flag: string) => visibleEffectChoices(def, choices).find(c => c.flag === flag)!.options.map(o => o.value);
        const picks = { 'actions-used': 'three', chromaticArmorFirst: 'fire', chromaticArmorSecond: 'acid', chromaticArmorThird: 'sonic' };
        expect(shown(picks, 'chromaticArmorFirst')).toHaveLength(7);
        expect(shown(picks, 'chromaticArmorSecond')).not.toContain('fire');
        expect(shown(picks, 'chromaticArmorSecond')).toHaveLength(6);
        expect(shown(picks, 'chromaticArmorThird')).not.toContain('fire');
        expect(shown(picks, 'chromaticArmorThird')).not.toContain('acid');
        expect(shown(picks, 'chromaticArmorThird')).toHaveLength(5);
    });

    it('Chromatic Armor: changing the first colour to one already used moves the later picks to the first free colour', () => {
        const def = effect('Chromatic Armor');
        const before = { 'actions-used': 'three', chromaticArmorFirst: 'fire', chromaticArmorSecond: 'acid', chromaticArmorThird: 'electricity' };
        const after = normalizeEffectChoices(def, { ...before, chromaticArmorFirst: 'acid' });
        expect(after.chromaticArmorFirst).toBe('acid');
        expect(after.chromaticArmorSecond).toBe('fire');
        expect(after.chromaticArmorThird).toBe('electricity');
        const clash = normalizeEffectChoices(def, { ...before, chromaticArmorFirst: 'electricity' });
        expect(new Set([clash.chromaticArmorFirst, clash.chromaticArmorSecond, clash.chromaticArmorThird]).size).toBe(3);
        expect(clash.chromaticArmorSecond).toBe('acid');
        expect(effectChoicesComplete(def, after)).toBe(true);
        // Picks without a per-option predicate are left alone
        expect(normalizeEffectChoices(def, { 'actions-used': 'two', chromaticArmorFirst: 'sonic' })['actions-used']).toBe('two');
    });

    it('Chromatic Armor saved with the same colour twice still loads and applies (no destructive migration)', () => {
        const def = effect('Chromatic Armor');
        const saved = { 'actions-used': 'two', chromaticArmorFirst: 'fire', chromaticArmorSecond: 'fire' };
        const types = build(10, [activate(def, 10, { rank: 4, choices: saved })]).resistances.filter(r => r.source?.kind === 'effect').map(r => r.type);
        expect(types).toContain('fire');
    });
});

describe('temporary Hit Points of an effect (set once, on activation)', () => {
    const tempOf = (c: Character) => c.hitPoints.temporary ?? 0;

    it('activating sets the sheet temporary HP from the effect formula', () => {
        const base = build(10);
        const hero = activateEffect(base, activate(effect("Heroes' Call"), 10));
        expect(tempOf(hero)).toBe(20); // twice the level
        const bastion = activateEffect(base, activate(effect('Immortal Bastion'), 10));
        expect(tempOf(bastion)).toBe(100);
        expect(hero.activeEffects).toHaveLength(1);
    });

    it('the spell rank scales the amount (Return the Favor: 4 x rank)', () => {
        const def = effect('Return the Favor');
        expect(tempOf(activateEffect(build(10), activate(def, 10, { rank: 3 })))).toBe(12);
        expect(tempOf(activateEffect(build(10), activate(def, 10, { rank: 5 })))).toBe(20);
    });

    it('temporary HP do not stack: the higher value wins, and activating never lowers them', () => {
        const base = { ...build(10), hitPoints: { ...build(10).hitPoints, temporary: 30 } };
        expect(tempOf(activateEffect(base, activate(effect("Heroes' Call"), 10)))).toBe(30);
        const low = { ...build(10), hitPoints: { ...build(10).hitPoints, temporary: 5 } };
        expect(tempOf(activateEffect(low, activate(effect("Heroes' Call"), 10)))).toBe(20);
    });

    it('recalculation does not regenerate spent temporary HP, and removing the effect takes away what is left of them', () => {
        const on = recalculateCharacter(activateEffect(build(10), activate(effect("Heroes' Call"), 10)));
        const damaged = recalculateCharacter({ ...on, hitPoints: { ...on.hitPoints, temporary: 4 } });
        expect(tempOf(damaged)).toBe(4);
        const removed = recalculateCharacter(deactivateEffect(damaged, damaged.activeEffects![0].id));
        expect(removed.activeEffects).toHaveLength(0);
        expect(tempOf(removed)).toBe(0);
    });

    it('an effect with temporary HP and a modifier applies both (Juggernaut Mutagen: +1 Fortitude, 5 temp HP, -2 Will)', () => {
        const mutagen = effect('Juggernaut Mutagen (Lesser)');
        const base = build(10);
        const on = recalculateCharacter(activateEffect(base, activate(mutagen, 10)));
        expect(tempOf(on)).toBe(5);
        expect(calculateSavingThrow(on, 'fortitude')).toBe(calculateSavingThrow(base, 'fortitude') + 1);
        expect(calculateSavingThrow(on, 'will')).toBe(calculateSavingThrow(base, 'will') - 2);
    });

    it('the formula can read an ability modifier (Vivacious Bravado: level + Charisma modifier)', () => {
        const base = build(10);
        const cha = Math.floor(((base.abilityScores?.cha ?? 10) - 10) / 2);
        expect(tempOf(activateEffect(base, activate(effect('Vivacious Bravado'), 10)))).toBe(10 + cha);
    });

    it('the preview lists the temporary HP', () => {
        const eff = activate(effect('Cat Nap'), 10);
        const lines = describeActiveEffect({ ...build(10), activeEffects: [eff] }, eff, k => k, 'en');
        expect(lines).toContain('hp.tempHP 10');
    });
});

describe('L-E1: effetti di incantesimi (prima parte)', () => {
    const tempOfSpell = (c: Character) => c.hitPoints?.temporary ?? 0;

    it.each(['Darkvision', 'Darkvision (24 hours)', 'Adapt Self (Darkvision)'])('%s: dà scurovisione (senso)', name => {
        const base = build(5);
        expect(base.senses).not.toContain('darkvision');
        const on = build(5, [activate(effect(name), 5)]);
        expect(on.senses).toContain('darkvision');
        expect(on.senseDetails?.some(s => s.type === 'darkvision')).toBe(true);
        expect(recalculateCharacter({ ...on, activeEffects: [] }).senses).not.toContain('darkvision');
    });

    it('Adapt Self (Swim): velocità di nuoto = metà della velocità di terra', () => {
        const base = build(5);
        const on = build(5, [activate(effect('Adapt Self (Swim)'), 5)]);
        expect(base.speed.swim ?? 0).toBe(0);
        // Metà della Velocità arrotondata per difetto ai 5 piedi (le prove 25 → 10, 30 → 15 sono in fixKnownTypos.test.ts)
        expect(on.speed.swim).toBe(Math.floor(base.speed.land / 10) * 5);
    });

    it('Benediction: +1 di stato alla CA per il lanciatore', () => {
        const on = build(5, [activate(effect('Benediction'), 5)]);
        expect(getBuffBonus(on.buffs, 'ac')).toBe(1);
        expect(on.buffs.some(b => b.selector === 'ac' && b.source === 'effect:Benediction')).toBe(true);
        expect(getBuffBonus(recalculateCharacter({ ...on, activeEffects: [] }).buffs, 'ac')).toBe(0);
    });

    it('Endure: PF temporanei = 5 × rango, una volta sola', () => {
        const eff = activate(effect('Endure'), 5, { rank: 3 });
        expect(tempOfSpell(recalculateCharacter(activateEffect(build(5), eff)))).toBe(15);
    });

    it('Hidebound: resistenza fisica 2 + 3 × floor(rango/2) (tranne adamantio)', () => {
        const res = (rank: number) => build(5, [activate(effect('Hidebound'), 5, { rank })]).resistances.find(r => r.type === 'physical' && r.source?.kind === 'effect');
        expect(res(2)?.value).toBe(5);
        expect(res(4)?.value).toBe(8);
        expect(res(2)?.exceptions).toEqual(['adamantine']);
    });

    it('Phoenix Ward: resistenza 10 al fuoco', () => {
        const on = build(8, [activate(effect('Phoenix Ward'), 8)]);
        expect(on.resistances.find(r => r.type === 'fire' && r.source?.kind === 'effect')?.value).toBe(10);
        expect(recalculateCharacter({ ...on, activeEffects: [] }).resistances.some(r => r.type === 'fire')).toBe(false);
    });
});

describe('L-E1: effetti di incantesimi (seconda parte)', () => {
    const tempOfSpell = (c: Character) => c.hitPoints?.temporary ?? 0;
    const effBuffs = (c: Character) => c.buffs.filter(b => b.source?.startsWith('effect:'));
    const sitFor = (c: Character, name: string) => {
        const sit = collectSituationalEffects(c);
        return [...sit.groups.flatMap(g => g.effects), ...sit.rollModifiers, ...sit.unresolved].filter(e => e.source.kind === 'effect' && e.source.name === name);
    };
    const optFor = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.source === name);

    it('Anointed Ground: il tipo scelto compare nei predicati, +1 di stato (opzionale/situazionale, non sempre attivo)', () => {
        const def = effect('Anointed Ground');
        const on = build(5, [activate(def, 5, { choices: { creatureType: 'undead' } })]);
        expect(effBuffs(on)).toEqual([]);
        const atoms = sitFor(on, 'Anointed Ground').flatMap(e => (e as { rollAtoms?: string[] }).rollAtoms ?? []);
        expect(atoms).toContain('target:trait:undead');
        expect(atoms).toContain('origin:trait:undead');
        expect(optFor(on, 'Anointed Ground').map(m => m.bonus)).toEqual([1, 1]);
    });

    it('Forbidding Ward: +1 (rango <6) o +2 (rango 6+) a CA e TS contro il nemico marcato, come modificatore opzionale', () => {
        const def = effect('Forbidding Ward');
        const val = (rank: number) => optFor(build(10, [activate(def, 10, { rank })]), 'Forbidding Ward').map(m => m.bonus);
        expect(val(2)).toEqual([1]);
        expect(val(6)).toEqual([2]);
        expect(effBuffs(build(10, [activate(def, 10)]))).toEqual([]);
    });

    it('Infectious Enthusiasm: +1 di stato alla scelta (attacchi / Volontà)', () => {
        const def = effect('Infectious Enthusiasm');
        const attack = build(5, [activate(def, 5, { choices: { infectiousEnthusiasm: 'attack' } })]);
        expect(attack.buffs.find(b => b.selector === 'attack' && b.source === 'effect:Infectious Enthusiasm')?.bonus).toBe(1);
        const will = build(5, [activate(def, 5, { choices: { infectiousEnthusiasm: 'will' } })]);
        expect(getBuffBonus(will.buffs, 'will')).toBe(1);
        expect(getBuffBonus(will.buffs, 'attack')).toBe(0);
    });

    it('Musical Accompaniment: +1 di stato a Esibirsi e −4 a Furtività', () => {
        const on = build(5, [activate(effect('Musical Accompaniment'), 5)]);
        expect(on.buffs.find(b => b.selector === 'skill-performance' && b.source === 'effect:Musical Accompaniment')?.bonus).toBe(1);
        expect(on.buffs.find(b => b.selector === 'skill-stealth' && b.source === 'effect:Musical Accompaniment')?.bonus).toBe(-4);
    });

    it('Illusory Disguise: +4 di stato a Raggirare solo per Impersonare (modificatore opzionale)', () => {
        const on = build(5, [activate(effect('Illusory Disguise'), 5)]);
        expect(optFor(on, 'Illusory Disguise').map(m => m.bonus)).toContain(4);
        expect(sitFor(on, 'Illusory Disguise').flatMap(e => (e as { rollAtoms?: string[] }).rollAtoms ?? [])).toContain('action:impersonate');
        expect(effBuffs(on)).toEqual([]);
    });

    it('Gecko Grip: velocità di scalata = velocità di terra', () => {
        const base = build(5);
        const on = build(5, [activate(effect('Gecko Grip'), 5)]);
        expect(base.speed.climb ?? 0).toBe(0);
        expect(on.speed.climb).toBe(base.speed.land);
    });

    it('Death Knell (legacy, non Remaster) non è nella libreria', () => {
        expect(getEffectByName('Death Knell')).toBeUndefined();
    });

    it('Infectious Enthusiasm "cha-based": +1 di stato alle abilità basate su Carisma, non alle altre', () => {
        const on = build(5, [activate(effect('Infectious Enthusiasm'), 5, { choices: { infectiousEnthusiasm: 'cha-based' } })]);
        for (const skill of ['deception', 'diplomacy', 'intimidation', 'performance']) expect(getBuffBonus(on.buffs, `skill-${skill}` as never), skill).toBe(1);
        for (const skill of ['athletics', 'acrobatics', 'arcana', 'medicine']) expect(getBuffBonus(on.buffs, `skill-${skill}` as never), skill).toBe(0);
        expect(getBuffBonus(on.buffs, 'attack')).toBe(0);
        expect(getBuffBonus(on.buffs, 'will')).toBe(0);
    });

    it('Illusory Disguise: la regola di competenza (livello se non addestrato) non diventa un modificatore opzionale: solo +4 di stato', () => {
        const on = build(5, [activate(effect('Illusory Disguise'), 5)]);
        const mods = optFor(on, 'Illusory Disguise');
        expect(mods.map(m => m.bonus)).toEqual([4]);
        expect(mods.map(m => m.bonusType)).toEqual(['status']);
    });

    it('Musical Accompaniment: −4 a Furtività è di circostanza e si somma alla penalità di stato di Spaventato 2 (−6)', () => {
        const on = build(5, [activate(effect('Musical Accompaniment'), 5)]);
        const stealth = on.buffs.find(b => b.selector === 'skill-stealth' && b.source === 'effect:Musical Accompaniment');
        expect(stealth).toMatchObject({ bonus: -4, type: 'circumstance' });
        expect(getBuffBonus(on.buffs, 'skill-stealth', undefined, { status: -2, other: 0 })).toBe(-6);
    });

    it('False Vitality: 10 + 3 × (rango − 2) PF temporanei', () => {
        const temp = (rank: number) => tempOfSpell(recalculateCharacter(activateEffect(build(9), activate(effect('False Vitality'), 9, { rank }))));
        expect([temp(2), temp(3), temp(5)]).toEqual([10, 13, 19]);
    });

    it('Sand Form: resistenza a perforanti e taglienti per rango (5/10/15) e immunità al sanguinamento', () => {
        const def = effect('Sand Form');
        const res = (rank: number) => build(9, [activate(def, 9, { rank })]).resistances.filter(r => r.source?.kind === 'effect').map(r => `${r.type}:${r.value}`).sort();
        expect(res(3)).toEqual(['piercing:5', 'slashing:5']);
        expect(res(5)).toEqual(['piercing:10', 'slashing:10']);
        expect(res(7)).toEqual(['piercing:15', 'slashing:15']);
        expect(build(9, [activate(def, 9, { rank: 3 })]).immunities.some(i => i.type === 'bleed' && i.source?.kind === 'effect')).toBe(true);
    });

    it('Mountain Resilience: resistenza fisica 5/10/15/20 per rango (tranne adamantio)', () => {
        const def = effect('Mountain Resilience');
        const value = (rank: number) => build(10, [activate(def, 10, { rank })]).resistances.find(r => r.type === 'physical' && r.source?.kind === 'effect')?.value;
        expect([value(4), value(6), value(8), value(10)]).toEqual([5, 10, 15, 20]);
    });
});

describe('L-E1: nomi italiani delle voci di incantesimo', () => {
    it('ogni voce ha il nome italiano, uguale al nome dell\'incantesimo (varianti tradotte a mano)', async () => {
        await loadContentTranslations();
        const expected: Record<string, string> = {
            'Darkvision': 'Scurovisione', 'Darkvision (24 hours)': 'Scurovisione (24 ore)',
            'Adapt Self (Darkvision)': 'Adattare Sé Stessi (Scurovisione)', 'Adapt Self (Swim)': 'Adattare Sé Stessi (Nuotare)',
            'Anointed Ground': 'Suolo Consacrato', 'Benediction': 'Benedizione Protettiva', 'Endure': 'Resistere', 'Forbidding Ward': 'Interdizione alla Minaccia',
            'Infectious Enthusiasm': 'Entusiasmo Contagioso', 'Musical Accompaniment': 'Accompagnamento Musicale', 'Illusory Disguise': 'Camuffamento Illusorio',
            'Gecko Grip': 'Presa del Geco', 'Hidebound': 'Pelle Dura', 'False Vitality': 'Vitalità Falsa',
            'Sand Form': 'Forma di Sabbia', 'Mountain Resilience': 'Resilienza della Montagna', 'Phoenix Ward': 'Protezione della Fenice',
        };
        for (const [name, it] of Object.entries(expected)) expect(effectNameIt(effect(name)), name).toBe(it);
    });
});

describe('L-E2a: mutageni, tonico, infuso ed elisir nella libreria', () => {
    const buff = (c: Character, selector: string, type?: string) => c.buffs.filter(b => b.source?.startsWith('effect:') && b.selector === selector && (!type || b.type === type)).reduce((s, b) => s + b.bonus, 0);
    const optFor = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.source === name);
    const off = (c: Character) => recalculateCharacter({ ...c, activeEffects: [] });
    const withTrained = (skill: string): Partial<Character> => ({ skillIncreases: { 3: skill.toLowerCase() } });

    it.each([['Lesser', 1, 2], ['Moderate', 2, 3]] as const)('Mutageno Sanguigno (%s): +%i oggetto a Tempra e Riflessi, %i contro malattia, veleno e Affaticato (opzionale)', (tier, bonus, special) => {
        const name = `Sanguine Mutagen (${tier})`;
        const on = build(10, [activate(effect(name), 10)]);
        expect(buff(on, 'fortitude', 'item')).toBe(bonus);
        expect(buff(on, 'reflex', 'item')).toBe(bonus);
        expect(buff(on, 'will')).toBe(0);
        const opt = optFor(on, name);
        expect(opt).toHaveLength(1);
        expect(opt[0]).toMatchObject({ bonus: special, bonusType: 'item', selectors: ['fortitude', 'reflex'] });
        expect(opt[0].conditions).toEqual(['disease', 'poison', 'inflicts:fatigued']);
        // spento: la scheda torna come prima
        expect(buff(off(on), 'fortitude')).toBe(0);
        expect(calculateSavingThrow(off(on), 'fortitude')).toBe(calculateSavingThrow(build(10), 'fortitude'));
        expect(calculateSavingThrow(on, 'fortitude')).toBe(calculateSavingThrow(build(10), 'fortitude') + bonus);
    });

    it('lo stesso mutageno attivato due volte vale una volta sola (bonus di oggetto: conta il più alto)', () => {
        const def = effect('Sanguine Mutagen (Lesser)');
        const twice = build(10, [{ ...activate(def, 10), id: 'a' }, { ...activate(def, 10), id: 'b' }]);
        expect(calculateSavingThrow(twice, 'reflex')).toBe(calculateSavingThrow(build(10), 'reflex') + 1);
    });

    it.each([['Lesser', 1, 2], ['Moderate', 2, 3]] as const)('Mutageno Sereno (%s): +%i a Volontà, Percezione, Medicina, Natura, Religione, Sopravvivenza, %i contro effetti mentali, −1 agli attacchi', (tier, bonus, mental) => {
        const name = `Serene Mutagen (${tier})`;
        const on = build(10, [activate(effect(name), 10)]);
        for (const sel of ['will', 'perception', 'skill-medicine', 'skill-nature', 'skill-religion', 'skill-survival']) expect(buff(on, sel, 'item'), sel).toBe(bonus);
        expect(buff(on, 'attack')).toBe(-1);
        const opts = optFor(on, name);
        expect(opts.find(o => o.selectors.includes('will'))).toMatchObject({ bonus: mental, bonusType: 'item', conditions: ['item:trait:mental'] });
        // la penalità alla CD degli incantesimi è un'opzione da accendere, non sempre attiva
        expect(opts.find(o => o.selectors.includes('spell-dc'))).toMatchObject({ bonus: -1 });
        expect(buff(on, 'spell-dc')).toBe(0);
        expect(buff(off(on), 'will')).toBe(0);
        expect(buff(off(on), 'attack')).toBe(0);
        expect(calculateSavingThrow(on, 'will')).toBe(calculateSavingThrow(build(10), 'will') + bonus);
    });

    it.each([['Lesser', 1], ['Moderate', 2]] as const)('Mutageno Teatrale (%s): +%i oggetto ad Acrobazia, Artigianato, Esibirsi, +5 Velocità, −1 a Percezione e Volontà', (tier, bonus) => {
        const base = build(10);
        const on = build(10, [activate(effect(`Theatrical Mutagen (${tier})`), 10)]);
        for (const sel of ['skill-acrobatics', 'skill-crafting', 'skill-performance']) expect(buff(on, sel, 'item'), sel).toBe(bonus);
        expect(on.speed.land).toBe(base.speed.land + 5);
        expect(buff(on, 'perception')).toBe(-1);
        expect(buff(on, 'will')).toBe(-1);
        expect(off(on).speed.land).toBe(base.speed.land);
        expect(buff(off(on), 'skill-acrobatics')).toBe(0);
    });

    it('Mutageno Teatrale: la competenza = livello vale solo per le abilità non addestrate', () => {
        const eff = activate(effect('Theatrical Mutagen (Lesser)'), 10);
        const untrained = build(10, [eff]);
        expect(untrained.skills.find(s => s.name === 'Acrobatics')?.proficiency ?? 'untrained').toBe('untrained');
        expect(buff(untrained, 'skill-acrobatics', 'penalty')).toBe(10);
        const trained = build(10, [eff], withTrained('Acrobatics'));
        expect(trained.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('trained');
        expect(buff(trained, 'skill-acrobatics', 'penalty')).toBe(0);
        expect(buff(trained, 'skill-acrobatics', 'item')).toBe(1);
        // le altre due restano non addestrate: prendono il livello
        expect(buff(trained, 'skill-crafting', 'penalty')).toBe(10);
        expect(buff(trained, 'skill-performance', 'penalty')).toBe(10);
    });

    // La competenza del Teatrale (livello) è un bonus di competenza, non un modificatore senza tipo: con Improvvisazione Senza
    // Addestramento ed Eclettismo vale il più alto, mai la somma
    it('Mutageno Teatrale + Improvvisare Senza Addestramento / Abilità Eclettica: sulle non addestrate vale il più alto, non la somma', () => {
        const craft = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === 'crafting')!.modifier;
        const improvisation = { featId: 'untrained-improvisation', level: 3, source: 'general', slotType: 'general' } as Character['feats'][number];
        const theatrical = activate(effect('Theatrical Mutagen (Lesser)'), 4);
        const plain = craft(build(4));
        // solo Improvvisazione (livello 4: livello − 2 = +2)
        const improvOnly = craft(build(4, [], { feats: [improvisation] }));
        expect(improvOnly).toBe(plain + 2);
        // solo Teatrale: livello (+4) + 1 oggetto
        expect(craft(build(4, [theatrical]))).toBe(plain + 4 + 1);
        // Teatrale + Improvvisazione: max(4, 2) = 4 (+1 oggetto), non 4 + 2
        expect(craft(build(4, [theatrical], { feats: [improvisation] }))).toBe(plain + 4 + 1);
        // Teatrale spento: Improvvisazione invariata
        expect(craft(off(build(4, [theatrical], { feats: [improvisation] })))).toBe(improvOnly);
        // Abilità Eclettica (livello) + Teatrale: ancora livello, non il doppio
        const eclectic = { featId: 'eclectic-skill', level: 4, source: 'class' } as Character['feats'][number];
        expect(craft(build(4, [theatrical], { feats: [improvisation, eclectic] }))).toBe(plain + 4 + 1);
    });

    it('Mutageno Energetico (Inferiore): resistenza 5 all\'energia scelta, debolezza 5 alle altre tre, +1 ai danni in mischia (opzionale)', () => {
        const name = 'Energy Mutagen (Lesser)';
        const def = effect(name);
        expect(def.choices[0].options.map(o => o.value)).toEqual(['acid', 'cold', 'electricity', 'fire']);
        const on = build(10, [activate(def, 10, { choices: { energy: 'fire' } })]);
        const res = (c: Character) => c.resistances.filter(r => r.source?.kind === 'effect').map(r => `${r.type}:${r.value}`);
        const weak = (c: Character) => (c.weaknesses ?? []).filter(w => w.source?.kind === 'effect').map(w => `${w.type}:${w.value}`);
        expect(res(on)).toEqual(['fire:5']);
        expect(weak(on).sort()).toEqual(['acid:5', 'cold:5', 'electricity:5']);
        expect(optFor(on, name)[0]).toMatchObject({ bonus: 1, selectors: ['melee-damage'] });
        const cold = build(10, [activate(def, 10, { choices: { energy: 'cold' } })]);
        expect(res(cold)).toEqual(['cold:5']);
        expect(weak(cold).sort()).toEqual(['acid:5', 'electricity:5', 'fire:5']);
        expect(res(off(on))).toEqual([]);
        expect(weak(off(on))).toEqual([]);
    });

    it('Soothing Tonic: guarigione rapida 1 / 3 / 5 / 10 secondo la qualità scelta', () => {
        const def = effect('Soothing Tonic');
        expect(def.choices[0].options.map(o => o.value)).toEqual(['soothing-tonic-lesser', 'soothing-tonic-moderate', 'soothing-tonic-greater', 'soothing-tonic-major']);
        const heal = (value: string) => build(10, [activate(def, 10, { choices: { 'soothing-tonic': value } })]).fastHealing?.filter(f => f.source?.kind === 'effect').map(f => f.value);
        expect(heal('soothing-tonic-lesser')).toEqual([1]);
        expect(heal('soothing-tonic-moderate')).toEqual([3]);
        expect(heal('soothing-tonic-greater')).toEqual([5]);
        expect(heal('soothing-tonic-major')).toEqual([10]);
        expect(off(build(10, [activate(def, 10)])).fastHealing?.some(f => f.source?.kind === 'effect') ?? false).toBe(false);
    });

    it.each([['Lesser', 15, 1], ['Moderate', 20, 2], ['Greater', 25, 3]] as const)('Infuso Zampa di Ragno (%s): Velocità di scalata %i, +%i oggetto ad Atletica solo per Scalare (opzionale)', (tier, climb, bonus) => {
        const name = `Spiderfoot Brew (${tier})`;
        const base = build(10);
        const on = build(10, [activate(effect(name), 10)]);
        expect(base.speed.climb ?? 0).toBe(0);
        expect(on.speed.climb).toBe(climb);
        expect(optFor(on, name)[0]).toMatchObject({ bonus, bonusType: 'item', selectors: ['skill-athletics'], conditions: ['action:climb'] });
        expect(buff(on, 'skill-athletics')).toBe(0);
        expect(off(on).speed.climb ?? 0).toBe(0);
    });

    it.each(['Lesser', 'Moderate', 'Greater'])('Elisir del Tocco del Mare (%s): Velocità di nuoto 20', tier => {
        const base = build(10);
        const on = build(10, [activate(effect(`Sea Touch Elixir (${tier})`), 10)]);
        expect(base.speed.swim ?? 0).toBe(0);
        expect(on.speed.swim).toBe(20);
        expect(off(on).speed.swim ?? 0).toBe(0);
    });

    // Moderato e Superiore: «you can breathe underwater» sta solo nell'elisir, non nell'effetto Foundry: la libreria lo riporta
    it.each(['Moderate', 'Greater'])('Elisir del Tocco del Mare (%s): riporta «puoi respirare sott\'acqua» (descrizione EN e riga dell\'effetto in IT/EN)', tier => {
        const def = effect(`Sea Touch Elixir (${tier})`);
        expect(def.description).toContain('You can breathe underwater');
        expect(def.noteKeys).toEqual(['effects.note.breatheUnderwater']);
        expect(it_['effects.note.breatheUnderwater']).toBe('Puoi respirare sott\'acqua');
        const eff = activate(def, 10);
        const lines = (lang: 'it' | 'en') => describeActiveEffect(build(10, [eff]), eff, k => (lang === 'it' ? it_ : en_)[k] ?? k, lang);
        expect(lines('it')).toContain('Puoi respirare sott\'acqua');
        expect(lines('en')).toContain('You can breathe underwater');
    });
    it('Elisir del Tocco del Mare (Lesser): nessuna nota (non fa respirare sott\'acqua)', () => {
        const def = effect('Sea Touch Elixir (Lesser)');
        expect(def.noteKeys).toBeUndefined();
        expect(def.description).not.toContain('breathe');
    });

    it('Tocco della Tempesta: la carta nomina «tutte le velocità» a parole, mai lo slug `all-speeds` (IT e EN)', () => {
        const def = effect('Tempest Touch');
        const eff = activate(def, 10, { choices: { speedPenalty: '-10' } });
        const lines = (lang: 'it' | 'en') => describeActiveEffect(build(10, [eff]), eff, k => (lang === 'it' ? it_ : en_)[k] ?? k, lang);
        const joined = (lang: 'it' | 'en') => lines(lang).join(' | ');
        expect(joined('it')).not.toContain('all-speeds');
        expect(joined('it')).toContain('tutte le Velocità');
        expect(joined('it')).toContain('-3 m');
        expect(joined('en')).not.toContain('all-speeds');
        expect(joined('en')).toContain('all speeds');
    });

    it('Tonico Lenitivo: ogni qualità ha l\'etichetta localizzata (EN e IT) che il selettore mostra', () => {
        for (const o of effect('Soothing Tonic').choices[0].options) {
            expect(it_[`effects.choiceValue.${o.value}`], o.value).toBeTruthy();
            expect(en_[`effects.choiceValue.${o.value}`], o.value).toBeTruthy();
        }
    });

    it('Energetico (Moderato) porta i suoi dadi; Lingua d\'Argento e gli altri effetti con regola di grado (L-K16-3b-2) ci sono', () => {
        expect(getEffectByName('Energy Mutagen (Moderate)')!.rules.some(r => r.key === 'DamageDice')).toBe(true);
        for (const name of ['Silvertongue Mutagen (Lesser)', 'Silvertongue Mutagen (Moderate)', 'Silvertongue Mutagen (Greater)', 'Silvertongue Mutagen (Major)', 'Orchestral Brooch', 'Discord Fulu', 'Reckless Abandon (Goblin)', 'Tempt Fate']) {
            const def = getEffectByName(name);
            expect(def, name).toBeDefined();
            expect(def!.rules.some(r => r.key === 'AdjustDegreeOfSuccess'), name).toBe(true);
        }
    });

    it('nomi italiani delle voci (traduzioni dell\'oggetto già presenti)', async () => {
        await loadContentTranslations();
        const expected: Record<string, string> = {
            'Sanguine Mutagen (Lesser)': 'Mutageno Sanguigno (Inferiore)', 'Sanguine Mutagen (Moderate)': 'Mutageno Sanguigno (Moderato)',
            'Serene Mutagen (Lesser)': 'Mutageno Sereno (Inferiore)', 'Serene Mutagen (Moderate)': 'Mutageno Sereno (Moderato)',
            'Theatrical Mutagen (Lesser)': 'Mutageno Teatrale (Inferiore)', 'Theatrical Mutagen (Moderate)': 'Mutageno Teatrale (Moderato)',
            'Energy Mutagen (Lesser)': 'Mutageno Energetico (Inferiore)',
            'Juggernaut Mutagen (Major)': 'Mutageno Juggernaut (Maggiore)','Sanguine Mutagen (Greater)': 'Mutageno Sanguigno (Superiore)',
            'Serene Mutagen (Major)': 'Mutageno Sereno (Maggiore)', 'Theatrical Mutagen (Greater)': 'Mutageno Teatrale (Superiore)',
            'Energy Mutagen (Moderate)': 'Mutageno Energetico (Moderato)', 'Energy Mutagen (Major)': 'Mutageno Energetico (Maggiore)',
            'Soothing Tonic': 'Tonico Lenitivo',
            'Silvertongue Mutagen (Lesser)': "Mutageno Lingua d'Argento (Inferiore)", 'Silvertongue Mutagen (Major)': "Mutageno Lingua d'Argento (Maggiore)",
            'Orchestral Brooch': 'Spilla Orchestrale', 'Discord Fulu': 'Fulu della Discordia',
            'Reckless Abandon (Goblin)': 'Sfrenato Abbandono (Goblin)', 'Tempt Fate': 'Tentare la Sorte',
            'Spiderfoot Brew (Lesser)': 'Infuso Zampa di Ragno (Inferiore)', 'Spiderfoot Brew (Moderate)': 'Infuso Zampa di Ragno (Moderato)', 'Spiderfoot Brew (Greater)': 'Infuso Zampa di Ragno (Superiore)',
            'Sea Touch Elixir (Lesser)': 'Elisir del Tocco del Mare (Inferiore)', 'Sea Touch Elixir (Moderate)': 'Elisir del Tocco del Mare (Moderato)', 'Sea Touch Elixir (Greater)': 'Elisir del Tocco del Mare (Superiore)',
        };
        for (const [name, it] of Object.entries(expected)) expect(effectNameIt(effect(name)), name).toBe(it);
    });
});

describe('L-E2b: oggetti vari nella libreria (bracciale, occhiali, pantofole, unguento, collirio, nube)', () => {
    const buff = (c: Character, selector: string, type?: string) => c.buffs.filter(b => b.source?.startsWith('effect:') && b.selector === selector && (!type || b.type === type)).reduce((s, b) => s + b.bonus, 0);
    const off = (c: Character) => recalculateCharacter({ ...c, activeEffects: [] });
    const skill = (c: Character, name: string) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.name === name)!;

    it('Braccialetto dello Scatto: +10 di stato alla Velocità terrestre; Acrobazia invariata (il +1 è già nell\'oggetto)', () => {
        const base = build(10);
        const on = build(10, [activate(effect('Bracelet of Dashing'), 10)]);
        expect(on.speed.land).toBe(base.speed.land + 10);
        expect(off(on).speed.land).toBe(base.speed.land);
        // l'effetto non tocca Acrobazia: il +1 oggetto resta solo quello passivo dell'oggetto, niente doppio conteggio
        expect(buff(on, 'skill-acrobatics')).toBe(0);
        expect(skill(on, 'Acrobatics').modifier).toBe(skill(base, 'Acrobatics').modifier);
    });

    it('Braccialetto dello Scatto + Mutageno Teatrale (+5 di stato): i bonus di stato non si sommano, vale il più alto', () => {
        const base = build(10);
        const both = build(10, [{ ...activate(effect('Bracelet of Dashing'), 10), id: 'a' }, { ...activate(effect('Theatrical Mutagen (Lesser)'), 10), id: 'b' }]);
        expect(both.speed.land).toBe(base.speed.land + 10);
    });

    it('Occhiali d\'Ossidiana: scurovisione mentre l\'effetto è attivo; il +1 alla Percezione resta dell\'oggetto', () => {
        const base = build(10);
        expect(base.senses).not.toContain('darkvision');
        const on = build(10, [activate(effect('Obsidian Goggles'), 10)]);
        expect(on.senses).toContain('darkvision');
        expect(on.senseDetails?.some(s => s.type === 'darkvision')).toBe(true);
        expect(off(on).senses).not.toContain('darkvision');
        expect(buff(on, 'perception')).toBe(0);
        expect(effectNameIt(effect('Obsidian Goggles'))).toBe("Occhiali d'Ossidiana");
    });

    // Superiori e Maggiori hanno già l'interruttore nell'oggetto (RollOption toggleable + Sense): sta nel pannello situazionale e,
    // acceso, dà la scurovisione. Una voce di libreria sarebbe un secondo posto per la stessa cosa: non c'è.
    it.each([['Obsidian Goggles (Greater)', 'obsidian-goggles-greater'], ['Obsidian Goggles (Major)', 'obsidian-goggles-major']] as const)('%s: la scurovisione sta nel toggle dell\'oggetto (pannello situazionale), non nella libreria', (name, toggle) => {
        expect(getEffectByName(name)).toBeUndefined();
        const g = getGear().find(x => x.name === name)!;
        const worn = build(11, [], { equipment: [{ id: g.id, name: g.name, bulk: 0, worn: true, invested: true }] });
        const group = collectSituationalEffects(worn).groups.find(x => x.toggle === toggle);
        expect(group?.effects.map(e => e.source.name)).toEqual([name]);
        expect(worn.senses).not.toContain('darkvision');
        const on = recalculateCharacter(setSituationToggle(worn, toggle, true));
        expect(on.senseDetails?.some(s => s.type === (toggle.endsWith('major') ? 'greater-darkvision' : 'darkvision'))).toBe(true);
    });

    it('Pantofole dell\'Arrampicata del Ragno: Velocità di scalata 20', () => {
        const base = build(10);
        const on = build(10, [activate(effect('Slippers of Spider Climbing'), 10)]);
        expect(base.speed.climb ?? 0).toBe(0);
        expect(on.speed.climb).toBe(20);
        expect(on.speed.land).toBe(base.speed.land);
        expect(off(on).speed.climb ?? 0).toBe(0);
    });

    // Vale per UN tiro (il tiro che ha innescato l'unguento): spunta sul tiro di Medicina che spegne l'effetto, non più un bonus della scheda (V02-c)
    it('Unguento Suturante: +2 oggetto a Medicina come spunta sul tiro; spento non c\'è; il successo→critico resta in descrizione', () => {
        const base = build(10);
        const on = build(10, [activate(effect('Skinstitch Salve'), 10)]);
        expect(buff(on, 'skill-medicine', 'item')).toBe(0);
        expect(skill(on, 'Medicine').modifier).toBe(skill(base, 'Medicine').modifier);
        // l'altra spunta dello stesso effetto è la regola dei gradi (successo → critico), senza bonus
        const ticks = listOptionalRollModifiers(on).filter(m => m.source === 'Skinstitch Salve' && m.bonus !== 0);
        expect(ticks).toHaveLength(1);
        expect(ticks[0]).toMatchObject({ bonus: 2, bonusType: 'item', selectors: ['skill-medicine'], endsEffect: on.activeEffects![0].id });
        expect(listOptionalRollModifiers(off(on)).filter(m => m.source === 'Skinstitch Salve')).toHaveLength(0);
        expect(buff(on, 'skill-acrobatics')).toBe(0);
        expect(effect('Skinstitch Salve').description).toContain('critical success');
    });

    it('Unguento Suturante: la riga dell\'effetto dice che il +2 vale solo per il tiro che ha innescato l\'unguento (IT e EN)', () => {
        const def = effect('Skinstitch Salve');
        expect(def.noteKeys).toEqual(['effects.note.skinstitchTrigger']);
        expect(def.description).toContain('Only for the check that triggered the salve');
        const eff = activate(def, 10);
        const lines = (lang: 'it' | 'en') => describeActiveEffect(build(10, [eff]), eff, k => (lang === 'it' ? it_ : en_)[k] ?? k, lang);
        expect(lines('it')).toContain(it_['effects.note.skinstitchTrigger']);
        expect(it_['effects.note.skinstitchTrigger']).toMatch(/^Solo per il tiro che ha innescato l'unguento \(Curare Ferite, Medicina di Combattimento o Somministrare Primo Soccorso\)/);
        expect(lines('en').some(l => l.startsWith('Only for the check that triggered the salve'))).toBe(true);
    });

    it('Collirio del Sole Assonnato: scurovisione mentre l\'effetto è attivo; il limite di 9 m (30 ft) è dichiarato in una nota (la scheda non tiene il raggio della vista)', () => {
        const base = build(10);
        expect(base.senses).not.toContain('darkvision');
        const def = effect('Drowsy Sun Eye Drops');
        const on = build(10, [activate(def, 10)]);
        expect(on.senses).toContain('darkvision');
        expect(off(on).senses).not.toContain('darkvision');
        expect(def.description).toContain('30 feet');
        // la descrizione ha già i 30 ft: la nota è solo la riga localizzata, senza testo EN accodato (niente doppione)
        expect(def.description.match(/30 feet/g)).toHaveLength(1);
        expect(def.noteKeys).toEqual(['effects.note.darkvision30']);
        expect(it_['effects.note.darkvision30']).toContain('9 m');
        expect(en_['effects.note.darkvision30']).toContain('30 feet');
    });

    it('Nube Filata (Bianca): +10 di oggetto alla Velocità terrestre; senza Velocità di volo non ne dà', () => {
        const base = build(10);
        const on = build(10, [activate(effect('Spun Cloud (White)'), 10)]);
        expect(on.speed.land).toBe(base.speed.land + 10);
        expect(on.speed.fly ?? 0).toBe(0);
        expect(off(on).speed.land).toBe(base.speed.land);
    });

    it('Nube Filata (Bianca): con una Velocità di volo (Pozione del Volo) il volo sale di 10; spenta torna a 40', () => {
        const potion = { ...activate(effect('Potion of Flying (Standard)'), 10), id: 'p' };
        const flying = build(10, [potion]);
        expect(flying.speed.fly).toBe(40);
        const both = build(10, [potion, { ...activate(effect('Spun Cloud (White)'), 10), id: 'c' }]);
        expect(both.speed.fly).toBe(50);
        expect(both.speed.land).toBe(flying.speed.land + 10);
        expect(build(10, [potion]).speed.fly).toBe(40);
    });

    it('Nube Filata (Blu): resistenza 5 all\'elettricità', () => {
        const on = build(10, [activate(effect('Spun Cloud (Blue)'), 10)]);
        const res = (on.resistances ?? []).filter(r => r.source?.kind === 'effect' && r.type === 'electricity');
        expect(res.map(r => r.value)).toEqual([5]);
        expect((off(on).resistances ?? []).some(r => r.type === 'electricity' && r.source?.kind === 'effect')).toBe(false);
    });

    it('Nube Filata Nera/Verde/Rossa: nessun effetto Foundry, quindi non in libreria', () => {
        for (const c of ['Black', 'Green', 'Red']) expect(getEffectByName(`Spun Cloud (${c})`), c).toBeUndefined();
    });

    it('nomi italiani delle voci L-E2b', () => {
        const expected: Record<string, string> = {
            'Bracelet of Dashing': 'Braccialetto dello Scatto', 'Slippers of Spider Climbing': "Pantofole dell'Arrampicata del Ragno",
            'Skinstitch Salve': 'Unguento Suturante', 'Drowsy Sun Eye Drops': 'Collirio del Sole Assonnato',
            'Spun Cloud (White)': 'Nube Filata (Bianca)', 'Spun Cloud (Blue)': 'Nube Filata (Blu)',
        };
        for (const [name, it] of Object.entries(expected)) expect(effectNameIt(effect(name)), name).toBe(it);
    });
});

describe('L-E3: effetti generici delle azioni (Copertura, Evitare lo Sguardo, Esplorare, Seguire l\'Esperto, Curare Malattia)', () => {
    const none = calculateConditionPenalties([]);
    const buff = (c: Character, selector: string, type?: string) => c.buffs.filter(b => b.source?.startsWith('effect:') && b.selector === selector && (!type || b.type === type)).reduce((s, b) => s + b.bonus, 0);
    const optFor = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.source === name);
    const off = (c: Character) => recalculateCharacter({ ...c, activeEffects: [] });
    const ac = (c: Character) => getAC(c, none);
    const skill = (c: Character, name: string) => calculateSkills(c, none, getArmorPenalties(0, null)).find(s => s.name === name)!;
    const cover = (level: string, extra: ActiveEffect[] = []) => build(10, [activate(effect('Cover'), 10, { choices: { cover: `cover-${level}` } }), ...extra]);

    it('Copertura: tre gradi (minore +1, standard +2, maggiore +4) di circostanza alla CA, il resto solo da standard in su', () => {
        const def = effect('Cover');
        expect(def.choices).toHaveLength(1);
        // la quarta voce è la variante da prono (Take Cover: «greater cover against ranged attacks»), provata qui sotto
        expect(def.choices[0].options.map(o => o.value)).toEqual(['cover-lesser', 'cover-standard', 'cover-greater', 'cover-greater-prone']);
        const base = build(10);
        for (const [level, bonus] of [['lesser', 1], ['standard', 2], ['greater', 4]] as const) {
            const on = cover(level);
            expect(buff(on, 'ac', 'circumstance'), level).toBe(bonus);
            expect(ac(on), level).toBe(ac(base) + bonus);
            // spenta: la CA torna com'era
            expect(ac(off(on)), level).toBe(ac(base));
        }
        // Riflessi contro effetti ad area, Furtività (Nascondersi / Muoversi di Soppiatto / evitare di essere individuati), iniziativa con Evitare l'Individuazione:
        // modificatori opzionali sul tiro, mai sempre attivi; la copertura minore non li dà (solo +1 alla CA, non permette di Nascondersi)
        expect(optFor(cover('lesser'), 'Cover')).toHaveLength(0);
        for (const [level, bonus] of [['standard', 2], ['greater', 4]] as const) {
            const opts = optFor(cover(level), 'Cover');
            expect(opts.map(o => o.selectors[0]).sort(), level).toEqual(['initiative', 'reflex', 'skill-stealth']);
            for (const o of opts) expect(o, level).toMatchObject({ bonus, bonusType: 'circumstance' });
            expect(opts.find(o => o.selectors[0] === 'reflex')!.conditions).toContain('area-effect');
            // il grado di copertura è già scelto: non compare tra le condizioni da confermare sul tiro
            for (const o of opts) expect(o.conditions.some(a => a.startsWith('cover-level:')), `${level} ${o.selectors[0]}`).toBe(false);
            expect(opts.find(o => o.selectors[0] === 'skill-stealth')!.conditions).toEqual(expect.arrayContaining(['action:hide', 'action:sneak', 'avoid-detection']));
            // nessun bonus fisso a Riflessi o Furtività: senza il contesto del tiro non si applicano
            expect(buff(cover(level), 'reflex')).toBe(0);
            expect(buff(cover(level), 'skill-stealth')).toBe(0);
        }
    });

    // Take Cover (AoN, Actions 2307): «If you're prone, you gain greater cover against ranged attacks»
    it('Copertura maggiore da prono: +4 alla CA solo contro attacchi a distanza, con la sua spunta nel pannello', () => {
        const toggle = 'self:effect:cover-vs-ranged';
        const base = build(10);
        const prone = cover('greater-prone');
        expect(ac(prone)).toBe(ac(base));
        expect(collectSituationalEffects(prone).groups.some(g => g.toggle === toggle)).toBe(true);
        expect(ac(recalculateCharacter(setSituationToggle(prone, toggle, true)))).toBe(ac(base) + 4);
        // né Riflessi né Furtività, e gli altri gradi non chiedono la spunta
        expect(optFor(prone, 'Cover')).toHaveLength(0);
        expect(collectSituationalEffects(cover('greater')).groups.some(g => g.toggle === toggle)).toBe(false);
        expect(rollOptionToggleName(toggle, 'it')).toBe('Contro attacchi a distanza');
    });

    it('Copertura + altro bonus di circostanza alla CA: vale il più alto, non la somma', () => {
        const two = effect('+2 circumstance bonus to AC');
        const base = ac(build(10));
        // standard (+2) + (+2): resta +2
        expect(ac(cover('standard', [{ ...activate(two, 10), id: 'two' }]))).toBe(base + 2);
        // maggiore (+4) + (+2): resta +4
        expect(ac(cover('greater', [{ ...activate(two, 10), id: 'two' }]))).toBe(base + 4);
        // minore (+1) + (+2): resta +2
        expect(ac(cover('lesser', [{ ...activate(two, 10), id: 'two' }]))).toBe(base + 2);
    });

    it('Evitare lo Sguardo: +2 di circostanza ai tiri salvezza contro abilità visive, solo come opzione sul tiro', () => {
        const name = 'Avert Gaze';
        const base = build(10);
        const on = build(10, [activate(effect(name), 10)]);
        const opts = optFor(on, name);
        expect(opts).toHaveLength(1);
        expect(opts[0]).toMatchObject({ bonus: 2, bonusType: 'circumstance', selectors: ['all-saves'], conditions: ['item:trait:visual'] });
        // non è un bonus fisso: le salvezze senza il tratto visivo restano come prima
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(calculateSavingThrow(on, save)).toBe(calculateSavingThrow(base, save));
        expect(optFor(off(on), name)).toHaveLength(0);
        // il pannello situazionale lo elenca come modificatore del tiro
        expect(collectSituationalEffects(on).rollModifiers.some(e => e.source.name === name && e.value === 2 && e.bonusType === 'circumstance')).toBe(true);
    });

    // Un tiro solo (`removeAfterRoll`): spunta sul tiro di iniziativa, che spegne l'effetto; il numero dell'iniziativa sulla scheda non lo somma più
    it('Esplorare (Scout): +1 di circostanza all\'iniziativa come spunta sul tiro; con altro bonus di circostanza vale il più alto', () => {
        const base = build(10);
        const on = build(10, [activate(effect('Scout'), 10)]);
        expect(buff(on, 'initiative', 'circumstance')).toBe(0);
        expect(getInitiativeMod(on, none)).toBe(getInitiativeMod(base, none));
        const opts = optFor(on, 'Scout');
        expect(opts).toHaveLength(1);
        expect(opts[0]).toMatchObject({ bonus: 1, bonusType: 'circumstance', selectors: ['initiative'], endsEffect: on.activeEffects![0].id });
        expect(optFor(off(on), 'Scout')).toHaveLength(0);
        // Scout (+1) e un altro bonus di circostanza all'iniziativa (+2) già nel numero: la spunta non aggiunge niente
        expect(stackOptionalBonus(opts, ['initiative'], [{ type: 'circumstance', bonus: 2, selector: 'initiative' }])).toBe(0);
        expect(stackOptionalBonus(opts, ['initiative'], [])).toBe(1);
    });

    describe('Seguire l\'Esperto', () => {
        const fte = (level: number, skillName: string, rank: string, extra: Partial<Character> = {}) =>
            build(level, [activate(effect('Follow The Expert'), level, { choices: { followTheExpertSkill: skillName, followTheExpertProficiency: `fte-${rank}` } })], extra);

        it('scelte: abilità (senza Sapienza) e competenza dell\'alleato (esperto / maestro / leggendario)', () => {
            const def = effect('Follow The Expert');
            expect(def.choices.map(c => c.flag)).toEqual(['followTheExpertSkill', 'followTheExpertProficiency']);
            expect(def.choices[0].options).toHaveLength(16);
            expect(def.choices[0].options.map(o => o.value)).not.toContain('lore');
            expect(def.choices[1].options.map(o => o.value)).toEqual(['fte-expert', 'fte-master', 'fte-legendary']);
        });

        // abilità non addestrata: livello come competenza + bonus di circostanza per il grado dell'alleato
        it.each([[3, 'expert', 2], [10, 'master', 3], [15, 'legendary', 4]] as const)('livello %i, alleato %s: abilità non addestrata = livello + %i di circostanza', (level, rank, bonus) => {
            const base = build(level);
            expect(skill(base, 'Thievery').proficiency).toBe('untrained');
            const on = fte(level, 'thievery', rank);
            expect(buff(on, 'skill-thievery', 'circumstance')).toBe(bonus);
            expect(skill(on, 'Thievery').modifier).toBe(skill(base, 'Thievery').modifier + level + bonus);
            // le altre abilità non cambiano
            expect(skill(on, 'Society').modifier).toBe(skill(base, 'Society').modifier);
            // spento: torna com'era
            expect(skill(off(on), 'Thievery').modifier).toBe(skill(base, 'Thievery').modifier);
        });

        it('abilità addestrata: il livello come competenza non si somma a quella che ha già (solo il bonus di circostanza)', () => {
            const trained: Partial<Character> = { skillIncreases: { 3: 'thievery' } };
            const base = build(10, [], trained);
            expect(skill(base, 'Thievery').proficiency).toBe('trained');
            const on = fte(10, 'thievery', 'expert', trained);
            expect(skill(on, 'Thievery').modifier).toBe(skill(base, 'Thievery').modifier + 2);
        });

        // La competenza del livello è un bonus di competenza: con Improvvisare Senza Addestramento (livello − 2 fino al 4, livello − 1 al 5-6,
        // livello dal 7) vale il più alto, mai la somma; il bonus di circostanza dell'alleato si aggiunge sempre
        it.each([[5, 4], [7, 7], [9, 9]] as const)('con Improvvisare Senza Addestramento al livello %i: competenza %i (non la somma col livello), più la circostanza', (level, improvisation) => {
            const feat = { featId: 'untrained-improvisation', level: 3, source: 'general', slotType: 'general' } as Character['feats'][number];
            const withFeat: Partial<Character> = { feats: [feat] };
            const plain = skill(build(level), 'Crafting').modifier;
            expect(skill(build(level, [], withFeat), 'Crafting').modifier).toBe(plain + improvisation);
            const on = fte(level, 'crafting', 'expert', withFeat);
            expect(skill(on, 'Crafting').modifier).toBe(plain + level + 2);
            // spento: resta solo l'Improvvisazione
            expect(skill(off(on), 'Crafting').modifier).toBe(plain + improvisation);
        });

        it('il livello usato è quello del personaggio (nessun @item.origin.level nel dato Foundry): due livelli, due bonus', () => {
            const at = (level: number) => skill(fte(level, 'thievery', 'master'), 'Thievery').modifier - skill(build(level), 'Thievery').modifier;
            expect(at(4)).toBe(4 + 3);
            expect(at(12)).toBe(12 + 3);
        });
    });

    it('Curare Malattia: bonus (+4 / +2) o penalità (−2) di circostanza alla prossima salvezza contro la malattia, opzionale sul tiro', () => {
        const name = 'Treat Disease';
        const def = effect(name);
        expect(def.choices[0].options.map(o => o.value)).toEqual(['4', '2', '-2']);
        const base = build(10);
        for (const value of ['4', '2', '-2']) {
            const on = build(10, [activate(def, 10, { choices: { bonus: value } })]);
            const opts = optFor(on, name);
            expect(opts, value).toHaveLength(1);
            expect(opts[0], value).toMatchObject({ bonus: Number(value), bonusType: 'circumstance', selectors: ['all-saves'], conditions: ['item:trait:disease'] });
            // non si applica sempre: le salvezze «normali» restano come prima
            for (const save of ['fortitude', 'reflex', 'will'] as const) expect(calculateSavingThrow(on, save), value).toBe(calculateSavingThrow(base, save));
            expect(optFor(off(on), name)).toHaveLength(0);
        }
    });

    // Masked Casting (Hellknight) legge `self:effect:avert-gaze`: l'effetto di libreria acceso è quella situazione, il pannello non la chiede due volte
    describe('Masked Casting + Evitare lo Sguardo', () => {
        const masked = { featId: 'masked-casting', level: 8, source: 'class' } as Character['feats'][number];
        const hellknight = { featId: 'hellknight-dedication', level: 2, source: 'class' } as Character['feats'][number]; // senza la Dedizione il talento non ha effetto
        const maskedBase: Partial<Character> = { feats: [hellknight, masked] };
        const maskedMods = (c: Character) => collectSituationalEffects(c).rollModifiers.filter(e => e.source.name === 'Masked Casting');
        const togglesFor = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === 'self:effect:avert-gaze');

        it('senza l\'effetto il toggle «sguardo distolto» resta nel pannello e il +2 non è ancora applicabile', () => {
            const c = build(10, [], maskedBase);
            expect(togglesFor(c)).toHaveLength(1);
            expect(togglesFor(c)[0].on).toBe(false);
            expect(maskedMods(c)).toHaveLength(0);
        });

        it('con l\'effetto attivo: atomo presente, +2 di circostanza contro le illusioni applicabile, nessun toggle doppio', () => {
            const c = build(10, [activate(effect('Avert Gaze'), 10)], maskedBase);
            expect(getEffectiveToggles(c).has('self:effect:avert-gaze')).toBe(true);
            expect(togglesFor(c)).toHaveLength(0);
            const mods = maskedMods(c);
            expect(mods.length).toBeGreaterThan(0);
            for (const m of mods) expect(m).toMatchObject({ value: 2, bonusType: 'circumstance' });
            expect(mods.flatMap(m => m.selectors ?? []).sort()).toEqual(expect.arrayContaining(['saving-throw', 'skill-check']));
            // spento: torna il toggle, sparisce il +2
            const back = off(c);
            expect(getEffectiveToggles(back).has('self:effect:avert-gaze')).toBe(false);
            expect(togglesFor(back)).toHaveLength(1);
            expect(maskedMods(back)).toHaveLength(0);
        });

        it('ogni effetto di libreria attivo produce il proprio self:effect:<slug>', () => {
            const c = build(10, [activate(effect('Scout'), 10)]);
            expect(getEffectiveToggles(c).has('self:effect:scout')).toBe(true);
            expect(getEffectiveToggles(off(c)).has('self:effect:scout')).toBe(false);
        });
    });

    it('nomi italiani e testi delle scelte', () => {
        const expected: Record<string, string> = {
            'Cover': 'Copertura', 'Avert Gaze': 'Evitare lo Sguardo', 'Scout': 'Esplorare',
            'Follow The Expert': "Seguire l'Esperto", 'Treat Disease': 'Curare Malattia',
        };
        for (const [name, nameIt] of Object.entries(expected)) expect(effectNameIt(effect(name)), name).toBe(nameIt);
        const values = ['cover-lesser', 'cover-standard', 'cover-greater', 'fte-expert', 'fte-master', 'fte-legendary', ...effect('Follow The Expert').choices[0].options.map(o => o.value)];
        for (const v of values) {
            expect(it_[`effects.choiceValue.${v}`], v).toBeTruthy();
            expect(en_[`effects.choiceValue.${v}`], v).toBeTruthy();
        }
        for (const flag of ['cover', 'followTheExpertSkill', 'followTheExpertProficiency']) {
            expect(it_[`effects.choiceLabel.${flag}`], flag).toBeTruthy();
            expect(en_[`effects.choiceLabel.${flag}`], flag).toBeTruthy();
        }
    });
});
