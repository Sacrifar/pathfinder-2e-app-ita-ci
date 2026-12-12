/**
 * Talenti e privilegi che cambiano cosa succede quando si beve un mutageno: Mutageno Perfetto (nessuno svantaggio), Scoperta di Campo
 * Superiore del mutagenista (due mutageni insieme) e Mutageno Persistente (dura fino alle preparazioni, una volta al giorno).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { ActiveEffect, Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices, effectRulesOf, instantiateEffect, type EffectInstance } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { listOptionalRollModifiers } from './situationalEffects';
import { setPhysicalMutagen, setMutagenTier } from './alchemistPhysicalMutagens';
import { applyTurnStartEffects } from './turnEffects';
import { isMutagenEffect, mutagenDuration } from './mutagenRules';
import { endMutagensOnRest, eternalElixirState, persistentMutagenState, setEternalElixir, setPersistentMutagen } from './mutagenDuration';
import { activateDrunkEffect } from './mutagenDrink';
import { maxActiveEffectRounds, endTimedEffectsOnRest } from './compositionDuration';
import { calculateSavingThrow } from './pf2e-math';
import { getPerceptionMod } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getInitiativeCheck } from './initiativeSkill';

const MUTAGENIST = 'tvdb1jkjl2bRZjSp';
const BOMBER = '7JbiaZ8bxODM5mzS';

const feat = (slug: string, level: number, byId = false): CharacterFeat => {
    const found = getFeats().find(f => f.id === slug)!;
    expect(found, slug).toBeDefined();
    return { featId: byId ? found.rawId! : found.id, level, source: 'class', slotType: 'class' };
};

const build = (level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c,
        classId: classes.find(x => x.name === 'Alchemist')!.id,
        classSpecializationId: MUTAGENIST,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        level,
        feats,
        hitPoints: { current: 200, max: 200, temporary: 0 },
        ...extra,
    } as Character);
};

const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};

const card = (c: Character, id: string) => c.activeEffects?.find(e => e.id === id);

/** As the sheet does: the picker's effect through the drink entry point */
const gulp = (c: Character, name: string, id: string): Character => {
    const def = effect(name);
    return recalculateCharacter(activateDrunkEffect(c, createActiveEffect(def, id, { choices: defaultEffectChoices(def) })));
};

/** As the picker does: the effect with its default picks, switched on by hand */
const drink = (c: Character, name: string, id = `m-${name}`): Character => {
    const def = effect(name);
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, id, { choices: defaultEffectChoices(def) })));
};

const effectBuffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('effect:')).map(b => `${b.selector}:${b.bonus}`).sort();
const t = (key: string): string => (en as Record<string, string>)[key] ?? key;
const lines = (c: Character, id: string) => describeActiveEffect(c, c.activeEffects!.find(e => e.id === id)!, t, 'en');

beforeAll(async () => {
    await loadContentTranslations();
});

describe('Mutageno Perfetto (20°): niente svantaggio', () => {
    const perfect = () => [feat('perfect-mutagen', 20)];

    it('il Colosso bevuto tiene il bonus a Tempra e perde il -2 a Volontà, Percezione e iniziativa (slug e _id)', () => {
        const without = drink(build(20), 'Juggernaut Mutagen (Lesser)');
        expect(effectBuffs(without)).toContain('will:-2');
        for (const byId of [false, true]) {
            const on = drink(build(20, [feat('perfect-mutagen', 20, byId)]), 'Juggernaut Mutagen (Lesser)');
            expect(effectBuffs(on)).toEqual(['fortitude:1']);
        }
    });

    it('sotto il 20° lo svantaggio resta, e torna a sparire se il livello risale', () => {
        const at19 = drink(build(19, perfect()), 'Juggernaut Mutagen (Lesser)');
        expect(effectBuffs(at19)).toContain('will:-2');
        const back = recalculateCharacter({ ...at19, level: 20 });
        expect(effectBuffs(back)).not.toContain('will:-2');
    });

    it('Corpo di Pietra: né il -2 ai Riflessi né la Velocità ridotta; la resistenza resta', () => {
        const base = build(20, perfect());
        const on = drink(base, 'Stone Body Mutagen (Lesser)');
        expect(on.speed.land).toBe(base.speed.land);
        expect(effectBuffs(on)).toEqual([]);
        expect((on.resistances ?? []).some(r => r.type === 'physical')).toBe(true);
    });

    it('Mutageno Energetico: nessuna debolezza, resta la resistenza', () => {
        const on = drink(build(20, perfect()), 'Energy Mutagen (Lesser)');
        expect(on.weaknesses ?? []).toEqual([]);
        expect((on.resistances ?? []).length).toBeGreaterThan(0);
        expect((drink(build(20), 'Energy Mutagen (Lesser)').weaknesses ?? []).length).toBe(3);
    });

    it('Mutageno Sereno: nessuna penalità ad attacchi, danni e CD degli incantesimi (nemmeno come spunta)', () => {
        const penalties = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Serene Mutagen (Lesser)' && m.bonus < 0);
        const without = drink(build(20), 'Serene Mutagen (Lesser)');
        const on = drink(build(20, perfect()), 'Serene Mutagen (Lesser)');
        expect(effectBuffs(without).some(b => b.endsWith(':-1'))).toBe(true);
        expect(effectBuffs(on).some(b => b.endsWith(':-1'))).toBe(false);
        expect(effectBuffs(on)).toContain('will:1');
        expect(penalties(without).length).toBeGreaterThan(0);
        expect(penalties(on)).toEqual([]);
    });

    it('la carta non elenca più lo svantaggio e dice perché', () => {
        const on = drink(build(20, perfect()), 'Juggernaut Mutagen (Lesser)', 'jug');
        const out = lines(on, 'jug');
        expect(out.some(l => l.startsWith('-2'))).toBe(false);
        expect(out).toContain(t('effects.mutagenPerfect'));
        expect((itDict as Record<string, string>)['effects.mutagenPerfect']).toBeTruthy();
    });

    it('un mutageno ricevuto da un alleato tiene lo svantaggio: non è di tua creazione', () => {
        const def = effect('Juggernaut Mutagen (Lesser)');
        const c = build(20, perfect(), { activeEffects: [{ ...createActiveEffect(def, 'ally'), fromAlly: { uid: 'u', name: 'M', key: 'k' } }] });
        expect(effectBuffs(c)).toContain('will:-2');
    });

    it('mutageni fisici del modale: niente malus né PF persi con l\'Argentovivo', () => {
        for (const m of ['bestial', 'juggernaut', 'quicksilver'] as const) {
            const base = build(20, perfect());
            const on = recalculateCharacter(setPhysicalMutagen(base, m, true));
            const own = (on.buffs ?? []).filter(b => b.source === 'alchemist:physical-mutagen');
            expect(own.length, m).toBeGreaterThan(0);
            expect(own.filter(b => b.bonus < 0), m).toEqual([]);
            expect(on.hitPoints.current, m).toBe(base.hitPoints.current);
        }
        const below = setMutagenTier(build(19, perfect()), 'major');
        const normal = setPhysicalMutagen(below, 'quicksilver', true);
        expect(normal.hitPoints.current).toBe(below.hitPoints.current - 38);
    });

    /**
     * Frase «Drawback» di ogni mutageno della libreria: le regole che il talento toglie. Una famiglia nuova deve entrare qui.
     * Il sanguinamento del Sanguigno e la prova piatta del Sangue di Guerra sono solo testo (nessuna regola letta).
     */
    const DRAWBACK: Record<string, string[]> = {
        'Juggernaut Mutagen': ['FlatModifier:initiative,perception,will'],
        'Stone Body Mutagen': ['FlatModifier:land-speed', 'FlatModifier:reflex'],
        'Silvertongue Mutagen': ['AdjustDegreeOfSuccess:skill-check', 'FlatModifier:arcana,crafting,lore-skill-check,occultism,society'],
        'Serene Mutagen': ['FlatModifier:attack-roll', 'FlatModifier:spell-dc', 'FlatModifier:strike-damage'],
        'Theatrical Mutagen': ['FlatModifier:perception,will'],
        'Energy Mutagen': ['Weakness:acid', 'Weakness:cold', 'Weakness:electricity', 'Weakness:fire'],
        'Sanguine Mutagen': [],
        'War Blood Mutagen': [],
    };

    it('ogni mutageno della libreria perde esattamente le regole del suo svantaggio', () => {
        const mutagens = getEffectLibrary().filter(isMutagenEffect);
        expect(mutagens.length).toBeGreaterThanOrEqual(20);
        const sheet = build(20, perfect());
        const sig = (r: EffectInstance['rules'][number]) => `${r.key}:${r.key === 'Weakness' ? String(r.type) : [r.selector].flat().join(',')}`;
        for (const def of mutagens) {
            const family = def.name.replace(/\s*\([^()]*\)$/, '');
            expect(DRAWBACK[family], `famiglia non censita: ${def.name}`).toBeDefined();
            const choices = defaultEffectChoices(def);
            const active: ActiveEffect = createActiveEffect(def, 'x', { choices });
            const kept = instantiateEffect(active, sheet)!.rules.map(sig);
            const all = effectRulesOf(def, def.level, choices).map(sig);
            const removed = all.filter(s => !kept.includes(s)).sort();
            expect(removed, def.name).toEqual([...DRAWBACK[family]].sort());
        }
    });
});

describe('Scoperta di Campo Superiore del mutagenista (13°): due mutageni insieme', () => {
    it('i benefici e gli svantaggi di entrambi contano', () => {
        const on = drink(drink(build(13), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(on.activeEffects).toHaveLength(2);
        expect(effectBuffs(on)).toEqual(expect.arrayContaining(['fortitude:1', 'will:-2', 'reflex:-2']));
        expect((on.resistances ?? []).some(r => r.type === 'physical')).toBe(true);
    });

    const two = t('effects.mutagenTwoNoDiscovery');
    const third = t('effects.mutagenThird');

    it('con la scoperta due mutageni non danno avvisi; il terzo ricorda che se ne perde il beneficio di uno', () => {
        let c = drink(drink(build(13), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(c, 'stone')).not.toContain(two);
        expect(lines(c, 'stone')).not.toContain(third);
        c = drink(c, 'Sanguine Mutagen (Lesser)', 'blood');
        expect(lines(c, 'blood')).toContain(third);
    });

    it('senza la scoperta (12°, o un altro campo di ricerca) due mutageni ricordano che si controbilanciano', () => {
        const low = drink(drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(low, 'stone')).toContain(two);
        const bomber = drink(drink(build(13, [], { classSpecializationId: BOMBER }), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(bomber, 'stone')).toContain(two);
        const one = drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(lines(one, 'jug')).not.toContain(two);
    });

    it('contano anche i mutageni accesi dal modale dell\'Alchimista', () => {
        const c = drink(recalculateCharacter(setPhysicalMutagen(build(12), 'bestial', true)), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(c, 'stone')).toContain(two);
        for (const key of ['effects.mutagenTwoNoDiscovery', 'effects.mutagenThird']) {
            expect((en as Record<string, string>)[key]).toBeTruthy();
            expect((itDict as Record<string, string>)[key]).toBeTruthy();
        }
    });
});

describe('Fisico Mutante (8°) col mutageno bevuto dalla libreria', () => {
    const physique = () => build(8, [feat('mutant-physique', 8)]);

    it('Colosso: resistenza ai danni fisici pari a metà livello', () => {
        const on = drink(physique(), 'Juggernaut Mutagen (Lesser)');
        expect((on.resistances ?? []).filter(r => r.type === 'physical').map(r => r.value)).toEqual([4]);
        expect(drink(build(8), 'Juggernaut Mutagen (Lesser)').resistances ?? []).toEqual([]);
    });
});

/** Will, Perception and initiative as the sheet shows them */
const mentalTotals = (c: Character) => {
    const perception = getPerceptionMod(c, calculateConditionPenalties([]));
    return [calculateSavingThrow(c, 'will'), perception, getInitiativeCheck(c, perception, [], 'perception').modifier];
};
const toggle = (c: Character, mutagen: 'bestial' | 'juggernaut' | 'quicksilver') => recalculateCharacter(setPhysicalMutagen(c, mutagen, true));

describe('Colosso acceso insieme dal modale e dalla libreria: è lo stesso mutageno', () => {
    it('il -2 a Volontà, Percezione e iniziativa conta una volta sola, in qualunque ordine', () => {
        const base = mentalTotals(build(12));
        const minusTwo = base.map(v => v - 2);
        const card = drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(mentalTotals(card)).toEqual(minusTwo);
        expect(mentalTotals(toggle(build(12), 'juggernaut'))).toEqual(minusTwo);
        expect(mentalTotals(toggle(card, 'juggernaut'))).toEqual(minusTwo);
        expect(mentalTotals(drink(toggle(build(12), 'juggernaut'), 'Juggernaut Mutagen (Lesser)', 'jug'))).toEqual(minusTwo);
        // La carta spenta: resta il modale
        const both = toggle(card, 'juggernaut');
        expect(mentalTotals(recalculateCharacter({ ...both, activeEffects: [] }))).toEqual(minusTwo);
    });

    it('il modale non si conta come secondo mutageno: nessun avviso; un altro mutageno sì', () => {
        const both = toggle(drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'juggernaut');
        expect(lines(both, 'jug')).not.toContain(t('effects.mutagenTwoNoDiscovery'));
        expect(lines(toggle(both, 'bestial'), 'jug')).toContain(t('effects.mutagenTwoNoDiscovery'));
    });
});

describe('Mutageno Persistente (16°): fino alle preparazioni, una volta al giorno', () => {
    const persistent = (level = 16, byId = false) => build(level, [feat('persistent-mutagen', 16, byId)]);
    const state = (c: Character, id: string) => persistentMutagenState(c, card(c, id)!);

    it('il contatore sparisce e il mutageno non cala più con i turni (slug e _id)', () => {
        for (const byId of [false, true]) {
            const drunk = drink(persistent(16, byId), 'Juggernaut Mutagen (Lesser)', 'jug');
            expect(card(drunk, 'jug')?.roundsRemaining).toBe(10);
            const on = setPersistentMutagen(drunk, 'jug', true);
            expect(card(on, 'jug')).toMatchObject({ persistent: true });
            expect(card(on, 'jug')?.roundsRemaining).toBeUndefined();
            let turns = on;
            for (let i = 0; i < 20; i++) turns = applyTurnStartEffects(turns);
            expect(card(turns, 'jug')).toBeDefined();
        }
    });

    it('una volta al giorno: il secondo mutageno non può; togliere la spunta libera l\'uso e ridà il contatore', () => {
        let c = drink(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(state(c, 'jug')).toBe('available');
        c = setPersistentMutagen(c, 'jug', true);
        expect(state(c, 'jug')).toBe('on');
        expect(state(c, 'stone')).toBe('used');
        expect(card(setPersistentMutagen(c, 'stone', true), 'stone')).not.toMatchObject({ persistent: true });
        c = setPersistentMutagen(c, 'jug', false);
        expect(state(c, 'stone')).toBe('available');
        expect(card(c, 'jug')?.roundsRemaining).toBe(10);
        expect(card(c, 'jug')).not.toMatchObject({ persistent: true });
    });

    it('anche spegnendo la carta l\'uso di oggi resta speso', () => {
        const c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        const off = drink({ ...c, activeEffects: [] }, 'Stone Body Mutagen (Lesser)', 'stone');
        expect(state(off, 'stone')).toBe('used');
    });

    it('senza il talento, sotto il 16°, su un effetto che non è un mutageno o ricevuto: nessuna spunta', () => {
        expect(state(drink(build(16), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).toBeUndefined();
        expect(state(drink(persistent(15), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).toBeUndefined();
        const bless = drink(persistent(), 'Bless', 'bless');
        expect(state(bless, 'bless')).toBeUndefined();
        const ally = build(16, [feat('persistent-mutagen', 16)], { activeEffects: [{ ...createActiveEffect(effect('Juggernaut Mutagen (Lesser)'), 'ally'), fromAlly: { uid: 'u', name: 'M', key: 'k' } }] });
        expect(state(ally, 'ally')).toBeUndefined();
    });

    it('le preparazioni giornaliere lo chiudono e ridanno l\'uso; spengono anche i mutageni del modale', () => {
        let c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        c = drink(c, 'Bless', 'bless');
        c = setPhysicalMutagen(c, 'bestial', true);
        const rested = endMutagensOnRest(c);
        expect(rested.activeEffects?.map(e => e.id)).toEqual(['bless']);
        expect(rested.persistentMutagenUsed).toBeFalsy();
        expect(rested.activeToggles ?? []).not.toContain('alchemist:bestial-physique');
    });

    it('con Elisir Eterno il riposo tiene acceso solo il mutageno spuntato', () => {
        const c = build(16, [feat('persistent-mutagen', 16), feat('eternal-elixir', 16)]);
        let on = setPersistentMutagen(drink(c, 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        on = drink(drink(on, 'Stone Body Mutagen (Lesser)', 'stone'), 'Energy Mutagen (Lesser)', 'energy');
        on = setPhysicalMutagen(setEternalElixir(on, 'stone', true), 'bestial', true);
        const rested = endMutagensOnRest(on);
        expect(rested.activeEffects?.map(e => e.id)).toEqual(['stone']);
        expect(rested.activeToggles ?? []).not.toContain('alchemist:bestial-physique');
    });

    it('la scheda salvata e ricaricata conserva mutageno persistente e uso speso', () => {
        const c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        const loaded = migrateCharacter(JSON.parse(JSON.stringify(c)));
        expect(card(loaded, 'jug')).toMatchObject({ persistent: true });
        expect(loaded.persistentMutagenUsed).toBe(true);
    });
});

describe('Estendere Elisir (12°): la durata di un mutageno raddoppia', () => {
    const extend = () => [feat('extend-elixir', 12)];

    it('contatore, massimo e durata scritta sulla carta raddoppiano', () => {
        const plain = card(gulp(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')!;
        const doubled = gulp(build(12, extend()), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(plain.roundsRemaining).toBe(10);
        expect(card(doubled, 'jug')!.roundsRemaining).toBe(20);
        expect(maxActiveEffectRounds(doubled, card(doubled, 'jug')!)).toBe(20);
        const moderate = gulp(build(12, extend()), 'Juggernaut Mutagen (Moderate)', 'mod');
        expect(mutagenDuration(moderate, card(moderate, 'mod')!, effect('Juggernaut Mutagen (Moderate)').duration)).toBe('20 minutes');
        expect(lines(moderate, 'mod')).toContain(en['effects.mutagenExtended']);
    });

    it('non per gli effetti che non sono mutageni né sotto il livello del talento', () => {
        expect(card(gulp(build(12, extend()), 'Bless', 'bless'), 'bless')!.roundsRemaining)
            .toBe(card(gulp(build(12), 'Bless', 'bless'), 'bless')!.roundsRemaining);
        expect(card(gulp(build(11, extend()), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')!.roundsRemaining).toBe(10);
    });

    it('togliere la spunta di Persistente rimette il contatore raddoppiato', () => {
        const c = build(16, [...extend(), feat('persistent-mutagen', 16)]);
        const on = setPersistentMutagen(gulp(c, 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(setPersistentMutagen(on, 'jug', false), 'jug')!.roundsRemaining).toBe(20);
    });
});

describe('Elisir Eterno (16°): un solo mutageno di durata indefinita', () => {
    const eternal = (level = 16) => build(level, [feat('eternal-elixir', 16)]);

    it('la spunta c\'è solo per un elisir di livello al massimo metà del tuo', () => {
        for (const [name, state] of [['Juggernaut Mutagen (Lesser)', 'available'], ['Juggernaut Mutagen (Moderate)', 'available'], ['Stone Body Mutagen (Greater)', undefined]] as const) {
            const c = gulp(eternal(), name, 'jug');
            expect(eternalElixirState(c, card(c, 'jug')!), name).toBe(state);
        }
        const low = gulp(eternal(15), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(eternalElixirState(low, card(low, 'jug')!)).toBeUndefined();
    });

    it('spuntata: niente contatore, resta col riposo; spuntarne un altro chiude il primo', () => {
        const first = setEternalElixir(gulp(eternal(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(first, 'jug')).toMatchObject({ eternal: true });
        expect(card(first, 'jug')!.roundsRemaining).toBeUndefined();
        expect(endTimedEffectsOnRest(endMutagensOnRest(first)).activeEffects?.map(e => e.id)).toEqual(['jug']);
        const second = setEternalElixir(gulp(first, 'Stone Body Mutagen (Lesser)', 'stone'), 'stone', true);
        expect(second.activeEffects?.map(e => e.id)).toEqual(['stone']);
    });

    it('togliere la spunta rimette il contatore; la spunta resta dopo salvataggio e ricarica', () => {
        const on = setEternalElixir(gulp(eternal(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(setEternalElixir(on, 'jug', false), 'jug')!.roundsRemaining).toBe(10);
        expect(card(migrateCharacter(JSON.parse(JSON.stringify(on))), 'jug')).toMatchObject({ eternal: true });
    });
});
