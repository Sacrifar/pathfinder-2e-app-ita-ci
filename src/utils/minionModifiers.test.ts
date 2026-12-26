import { describe, it, expect } from 'vitest';
import { activateMinionEffect, getConstructNature, getMinionCards, getMinionNumbers, getPetNature, type MinionNature } from './minionModifiers';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { libraryEffectCounter } from './compositionDuration';
import { createActiveEffect } from './effectInstances';
import { toggleMinionTick } from './minionStates';
import { setSituationToggle } from './situationalToggles';
import { getEffectLibrary } from '../data/effectLibrary';
import { getAllyBuffEntry, ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { getConditions, getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getConditionSlug } from './conditionModifiers';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character, MinionState, Pet } from '../types/character';

const ANTHEM = 'beReeFroAx24hj83';
const BLESS = 'Gqy7K6FnbLtwGpud';
const effectId = (name: string) => getEffectLibrary().find(d => d.name === name)!.id;
const condition = (slug: string, value?: number) => ({ id: getConditions().find(c => getConditionSlug(c.id) === slug)!.id, ...(value ? { value } : {}) });
const card = (id: string, extra: Partial<ActiveEffect> = {}): ActiveEffect => ({ id: `i-${id}`, effectId: id, ...extra });

const master = (extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 5, ...extra });
const withWolf = (state: MinionState, extra: Partial<Character> = {}): Character => master({ ...extra, minionStates: { wolf: state } });
const animal: MinionNature = { level: 5, mindless: false, speaks: false, immunities: [] };
const numbers = (c: Character, nature = animal) => getMinionNumbers(c, 'wolf', nature);

describe('cards on a minion', () => {
    it('applies a status bonus to the Strikes and the damage, not to the AC', () => {
        const n = numbers(withWolf({ effects: [card(ANTHEM)] }));
        expect(n.attack('str', false)).toBe(1);
        expect(n.damage(false)).toBe(1);
        expect(n.check('ac')).toBe(0);
        expect(n.none).toBe(false);
    });

    it('counts a bonus with a situation only when its box is ticked', () => {
        const c = withWolf({ effects: [card(ANTHEM)] });
        const [anthem] = numbers(c).cards;
        const conditional = anthem.modifiers.find(m => m.tickKey)!;
        expect(conditional.atoms?.join(' ')).toContain('fear');
        expect(numbers(c).check('will')).toBe(0);
        expect(numbers(toggleMinionTick(c, 'wolf', conditional.tickKey!)).check('will')).toBe(1);
    });

    it('stacks by type and joins the condition penalties', () => {
        const c = withWolf({ effects: [card(ANTHEM), card(effectId('Heroism'), { rank: 3 })], conditions: [condition('frightened', 2)] });
        const n = numbers(c);
        expect(n.attack('str', false)).toBe(-1);
        expect(n.check('fortitude')).toBe(-1);
        expect(n.check('ac')).toBe(-2);
        expect(n.skill('Athletics', 'str')).toBe(-1);
    });

    it('off-guard lowers the AC by 2 and the construct is immune to sickened', () => {
        expect(numbers(withWolf({ conditions: [condition('off-guard')] })).check('ac')).toBe(-2);
        const construct = getConstructNature(master(), { immunities: ['sickened', 'fatigued'] });
        const n = numbers(withWolf({ conditions: [condition('sickened', 1)] }), construct);
        expect(n.conditions[0].immune).toBe(true);
        expect(n.check('ac')).toBe(0);
        expect(n.none).toBe(true);
    });

    it('a bonus already written in a statblock does not add up with the same type', () => {
        const n = numbers(withWolf({ effects: [card(effectId('Heroism'), { rank: 3 })] }));
        expect(n.attack('str', false, [{ type: 'status', bonus: 1 }])).toBe(0);
        const frightened = numbers(withWolf({ conditions: [condition('frightened', 1)] }));
        expect(frightened.attack('str', false, [{ type: 'status', bonus: 1 }])).toBe(-1);
    });
});

describe('an effect picked from the library', () => {
    it('counts its written duration, so that the master\'s turns close it', () => {
        const heroism = getEffectLibrary().find(d => d.name === 'Heroism')!;
        const picked = createActiveEffect(heroism, 'picked', { rank: 3 });
        const c = activateMinionEffect(master(), 'wolf', picked);
        const stored = c.minionStates!.wolf.effects![0];
        expect(stored.roundsRemaining).toBe(100);
        let turn = c;
        for (let i = 0; i < 101; i++) turn = tickTurnEffects(applyTurnStartEffects(turn));
        expect(turn.minionStates).toBeUndefined();
    });

    it('«until the end of your next turn» keeps its expiry', () => {
        const def = getEffectLibrary().find(d => libraryEffectCounter(d)?.expiry === 'turn-end')!;
        const c = activateMinionEffect(master(), 'wolf', createActiveEffect(def, 'picked', {}));
        expect(c.minionStates!.wolf.effects![0].expiry).toBe('turn-end');
    });
});

describe('what the character gives to the minions', () => {
    const singing = () => master({ activeEffects: [card(ANTHEM)] });

    it('gives its own composition and Bless without anyone adding them to the minion', () => {
        expect(numbers(singing()).attack('str', false)).toBe(1);
        expect(numbers(master({ activeEffects: [card(BLESS, { rank: 1 })] })).attack('str', false)).toBe(1);
    });

    it('does not double a card already put on the minion', () => {
        const c = { ...singing(), minionStates: { wolf: { effects: [card(ANTHEM, { id: 'mine' })] } } };
        expect(getMinionCards(c, 'wolf', animal)).toHaveLength(1);
    });

    it('a received effect of an ally on the character does not reach the minion by itself', () => {
        const c = master({ activeEffects: [card(ANTHEM, { fromAlly: { uid: 'u', name: 'Ann', key: 'composition:courageous-anthem' } })] });
        expect(getMinionCards(c, 'wolf', animal)).toEqual([]);
    });

    it('the switch of the champion aura on the sheet holds for the minion too', () => {
        const champion = master({
            classId: getClassIdByName('Champion'),
            feats: [{ featId: 'divine-health', level: 2, source: 'class' }] as unknown as Character['feats'],
        });
        const auraKeys = (c: Character) => getMinionCards(c, 'wolf', animal).filter(x => x.kind === 'aura').map(x => x.key);
        expect(auraKeys(champion)).toContain('aura:champion:divine-health');
        expect(auraKeys(setSituationToggle(champion, 'self:effect:champions-aura', false))).toEqual([]);
    });

    it('keeps a mental effect off a mindless creature', () => {
        const mindless: MinionNature = { ...animal, mindless: true };
        const n = numbers(singing(), mindless);
        expect(n.cards[0].blocked).toBe('mindless');
        expect(n.attack('str', false)).toBe(0);
        const own = numbers(withWolf({ effects: [card(ANTHEM)] }), mindless);
        expect(own.cards[0].blocked).toBe('mindless');
    });

    it('keeps a linguistic effect off a creature that understands no language', () => {
        const c = withWolf({ effects: [card(effectId('Pact Broker'), { rank: 5 })] });
        expect(numbers(c).cards[0].blocked).toBe('language');
        expect(numbers(c, { ...animal, speaks: true }).cards[0].blocked).toBeUndefined();
    });
});

describe('what a minion is', () => {
    const familiar = (selectedAbilities: string[]) => ({ id: 'f', name: 'Cat', type: 'familiar', data: { selectedAbilities } }) as unknown as Pet;
    const summon = (statblock: Record<string, unknown>) => ({ id: 's', name: 'X', type: 'summon', data: { statblock: { level: 2, traits: '', immunities: '', languages: '', ...statblock } } }) as unknown as Pet;

    it('an animal and a familiar without speech understand no language', () => {
        expect(getPetNature(master(), familiar([])).speaks).toBe(false);
        expect(getPetNature(master(), familiar(['fam_speech'])).speaks).toBe(true);
        expect(getPetNature(master(), { id: 'a', name: 'Wolf', type: 'animal-companion', data: {} } as unknown as Pet)).toMatchObject({ speaks: false, mindless: false });
    });

    it('reads mindless, immunities and languages of a summoned creature', () => {
        expect(getPetNature(master(), summon({ traits: 'Mindless, Undead', immunities: 'death effects, disease' }))).toMatchObject({ mindless: true, immunities: ['death effects', 'disease'] });
        expect(getPetNature(master(), summon({ immunities: 'mental, poison' })).mindless).toBe(true);
        expect(getPetNature(master(), summon({ languages: 'Common' }))).toMatchObject({ speaks: true, mindless: false, level: 2 });
    });
});

describe('effects for the allies in an area', () => {
    const offered = (key: string, extra: Partial<Character> = {}) => master({ ...extra, manualAllyOffers: [{ key }] });

    it('Valiant Anthem («your allies in the area») reaches the Strikes of the minion', () => {
        const n = numbers(offered('spell:valiant-anthem'));
        expect(n.cards.map(c => c.key)).toEqual(['spell:valiant-anthem']);
        expect(n.attack('str', false)).toBe(1);
    });

    it('a stance of the kinetic aura reaches the minion, offered or lit on the own bar', () => {
        expect(numbers(offered('ability:kineticist:shattershields')).check('ac')).toBe(1);
        expect(numbers(master({ activeEffects: [card('6hh788S8hznyD66m')] })).check('ac')).toBe(1);
    });

    it('an own stance scaled by the level of the maker follows the master', () => {
        const stance = master({ level: 12, activeEffects: [card('bWvOkRT3alzllsiG')] });
        expect(numbers(stance).check('reflex')).toBe(2);
    });

    it('a spell whose targets are chosen stays with them', () => {
        expect(numbers(offered('spell:protection')).cards).toEqual([]);
        expect(numbers(offered('spell:resist-energy')).cards).toEqual([]);
    });

    it('every emanation or kinetic aura of the catalog says whether it covers the allies', () => {
        const unmarked = ALLY_BUFF_CATALOG.filter(e => e.category !== 'aura' && e.category !== 'composition'
            && /emanation|^kinetic aura$/.test(e.range) && !e.includesSelf && !e.areaAllies);
        expect(unmarked.map(e => e.key)).toEqual(['spell:protection']);
    });
});

describe('mental traits of the catalog', () => {
    it('tags every entry whose source spell or feat has the mental trait', () => {
        const mentalAtSource = ALLY_BUFF_CATALOG.filter(entry => {
            const def = entry.source.type === 'library' ? getEffectLibrary().find(d => d.id === (entry.source as { effectId: string }).effectId) : undefined;
            const sources = def?.sources ?? [{ kind: 'spell' as const, name: entry.name }, { kind: 'feat' as const, name: entry.name }];
            return sources.some(source => (source.kind === 'spell' ? getSpells() : source.kind === 'feat' ? getFeats() : [])
                .find(o => o.name === source.name)?.traits.includes('mental'));
        });
        expect(mentalAtSource.length).toBeGreaterThanOrEqual(10);
        expect(mentalAtSource.filter(entry => !entry.traits?.includes('mental')).map(entry => entry.key)).toEqual([]);
    });

    it('tags every entry whose source spell or feat has the linguistic trait', () => {
        const linguistic = ALLY_BUFF_CATALOG.filter(entry => {
            const def = entry.source.type === 'library' ? getEffectLibrary().find(d => d.id === (entry.source as { effectId: string }).effectId) : undefined;
            const sources = def?.sources ?? [{ kind: 'spell' as const, name: entry.name }, { kind: 'feat' as const, name: entry.name }];
            return sources.some(source => (source.kind === 'spell' ? getSpells() : source.kind === 'feat' ? getFeats() : [])
                .find(o => o.name === source.name)?.traits.includes('linguistic'));
        });
        expect(linguistic.filter(entry => !entry.traits?.includes('linguistic')).map(entry => entry.key)).toEqual([]);
    });

    it('lists the entries whose source has the mental trait', () => {
        expect(ALLY_BUFF_CATALOG.filter(e => e.traits?.includes('mental')).map(e => e.key).sort()).toEqual([
            'ability:cavalier:cavaliers-banner', 'aura:commander:commanders-banner', 'aura:commander:glorious-banner',
            'aura:eagle-knight:aura-of-confidence', 'aura:heritage:hopeful-athamaru', 'aura:item:standard-of-the-primeval-howl', 'aura:marshal:marshals-aura',
            'aura:monk:enlightened-presence', 'composition:courageous-anthem', 'composition:rallying-anthem',
            'composition:song-of-strength', 'composition:triple-time', 'spell:benediction', 'spell:bless',
            'spell:call-to-arms', 'spell:valiant-anthem', 'spell:zealous-conviction',
        ]);
        expect(getAllyBuffEntry('composition:courageous-anthem')?.traits).toEqual(['mental']);
    });
});
