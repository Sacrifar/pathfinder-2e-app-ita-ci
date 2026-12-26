import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear, getFeatById, getWeapons } from '../data/pf2e-loader';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getActiveRules } from './activeRules';
import { recalculateCharacter } from './characterRecalculator';
import { adjustTargetIds, collectSituationalEffects, getAppliedDamageDice, listOptionalRollModifiers,type OptionalRollModifier } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { listFeatDailyPicks, rollOptionPickValues, setFeatDailyPick, suboptionAllowedAtLevel } from './featDailyPicks';

const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 12, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra } as Character);

/** Character with one feat and its option pick set (no pick when value is undefined). */
const withPick = (name: string, value?: string): Character => {
    const dedication: Record<string, string> = {
        'Do You Know Who I Am?': 'Dandy', 'Rearing Display': 'Cavalier',
        'Discerning Strike': 'Pathfinder Agent', 'Death from Above': 'Verduran Shadow',
    };
    const base = build({ feats: [feat(name), ...(dedication[name] ? [feat(dedication[name] + ' Dedication', 2)] : [])] });
    if (value === undefined) return base;
    const [p] = listFeatDailyPicks(base);
    return recalculateCharacter(setFeatDailyPick(base, p.featId, p.flag, value));
};
const featTicks = (ch: Character): OptionalRollModifier[] => listOptionalRollModifiers(ch).filter(m => m.id.startsWith(`feat:${ch.feats[0].featId}:`));
/** Bonus/dice ticks of the feat: the degree-of-success ticks of a saving throw (L-K16-3a, bonus 0) are listed apart by `featDegreeTicks`. */
const featMods = (ch: Character): OptionalRollModifier[] => featTicks(ch).filter(m => !m.degreeRule);
const featDegreeTicks = (ch: Character): OptionalRollModifier[] => featTicks(ch).filter(m => !!m.degreeRule);

describe('feat option picks (RollOption with suboptions read as <option>:<value>)', () => {
    it('are offered in the panel list as picks of the moment', () => {
        expect(listFeatDailyPicks(withPick('Web Walker'))[0]).toMatchObject({ kind: 'option', options: ['other-snaring', 'webbing'] });
        expect(listFeatDailyPicks(withPick('Do You Know Who I Am?'))[0]).toMatchObject({ kind: 'option', options: ['city', 'metropolis'] });
        expect(listFeatDailyPicks(withPick('Chronoskimmer Dedication'))[0]).toMatchObject({ kind: 'option' });
    });

    it('modifier: Do You Know Who I Am? is +1 in a city and +2 in a metropolis', () => {
        expect(featMods(withPick('Do You Know Who I Am?', 'city')).map(m => m.bonus)).toEqual([1]);
        expect(featMods(withPick('Do You Know Who I Am?', 'metropolis')).map(m => m.bonus)).toEqual([2]);
        // The text gives a bonus only in a city or a metropolis: with no pick nothing is offered (qa-desktop P7)
        expect(featMods(withPick('Do You Know Who I Am?'))).toEqual([]);
    });

    it('modifier: Rearing Display is +1 on a hit and +2 on a critical hit', () => {
        expect(featMods(withPick('Rearing Display', 'critical-success')).map(m => m.bonus)).toEqual([2]);
        expect(featMods(withPick('Rearing Display', 'sucess')).map(m => m.bonus)).toEqual([1]);
    });

    it('modifier: Web Walker is +2 against webbing and +1 against other snares', () => {
        expect(featMods(withPick('Web Walker', 'webbing')).map(m => m.bonus)).toEqual([2]);
        expect(featMods(withPick('Web Walker', 'other-snaring')).map(m => m.bonus)).toEqual([1]);
    });

    it('no pick, no modifier: Web Walker offers nothing until webbing or other snares is chosen (bare `web-walker` option)', () => {
        expect(featMods(withPick('Web Walker'))).toEqual([]);
    });

    it('Web Walker offers the degree-of-success adjustment only with "webbing", as a tick on the save roll (L-K16-3a), not as an unresolved row', () => {
        // Since L-K16-3a a saving-throw AdjustDegreeOfSuccess is a tick of the save roll (degreeRule) and no longer an "unresolved" reminder row
        const rows = (ch: Character) => collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Web Walker');
        for (const ch of [withPick('Web Walker'), withPick('Web Walker', 'other-snaring'), withPick('Web Walker', 'webbing')]) expect(rows(ch)).toEqual([]);
        expect(featDegreeTicks(withPick('Web Walker'))).toEqual([]);
        expect(featDegreeTicks(withPick('Web Walker', 'other-snaring'))).toEqual([]);
        const [tick, ...rest] = featDegreeTicks(withPick('Web Walker', 'webbing'));
        expect(rest).toEqual([]);
        expect(tick).toMatchObject({ bonus: 0, degreeRule: { success: 'to-critical-success' }, conditions: [] });
        expect(tick.selectors).toEqual(['all-saves']);
    });

    it('damage: Discerning Strike adds 1 persistent bleed only with Thorough Reports', () => {
        // The 1d6 precision dice are an optional damage tick either way; the bleed is a confirmable effect only with the pick
        const bleed = (ch: Character) => collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Discerning Strike' && e.kind === 'modifier');
        expect(featMods(withPick('Discerning Strike', 'recall-knowledge')).map(m => m.dice)).toEqual(['1d6']);
        expect(featMods(withPick('Discerning Strike', 'thorough-reports')).map(m => m.dice)).toEqual(['1d6']);
        expect(bleed(withPick('Discerning Strike', 'thorough-reports')).map(e => [e.value, e.type])).toEqual([[1, 'bleed']]);
        expect(bleed(withPick('Discerning Strike', 'recall-knowledge'))).toEqual([]);
    });

    it('default pick: Discerning Strike offers the 1d6 with no pick, no bleed; with Thorough Reports both', () => {
        const rows = (ch: Character) => collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Discerning Strike');
        expect(featMods(withPick('Discerning Strike')).map(m => m.dice)).toEqual(['1d6']);
        expect(rows(withPick('Discerning Strike')).filter(e => e.type === 'bleed')).toEqual([]);
        expect(featMods(withPick('Discerning Strike', 'thorough-reports')).map(m => m.dice)).toEqual(['1d6']);
        expect(rows(withPick('Discerning Strike', 'thorough-reports')).filter(e => e.type === 'bleed')).toHaveLength(1);
        expect(listFeatDailyPicks(withPick('Discerning Strike'))[0]).toMatchObject({ value: 'recall-knowledge', noPickIsDefault: true });
    });

    it('default pick: Counterclockwork Focus offers 2d6 against constructs as "none" without a pick, and no material', () => {
        const base = (value?: string) => {
            const ch = recalculateCharacter({ ...build({ level: 8 }), feats: [feat('Counterclockwork Focus', 8), feat('Shieldmarshal Dedication', 2)] } as Character);
            if (value === undefined) return ch;
            const [p] = listFeatDailyPicks(ch);
            return recalculateCharacter(setFeatDailyPick(ch, p.featId, p.flag, value));
        };
        // the dice are ticked per weapon of the firearm group, with only "construct" left to confirm; never on a sword
        const weapon = (n: string) => getWeapons().find(w => w.name === n)!;
        const dice = (ch: Character, w: string) => getWeaponOptionalModifiers(ch, weapon(w), undefined, undefined, 'k')
            .filter(m => m.source === 'Counterclockwork Focus').map(m => [m.dice, m.conditions]);
        for (const v of [undefined, 'none', 'cold-iron'] as const) {
            expect(dice(base(v), 'Flintlock Pistol'), String(v)).toEqual([['2d6', ['target:trait:construct']]]);
            expect(dice(base(v), 'Longsword'), String(v)).toEqual([]);
        }
        expect(weapon('Flintlock Pistol').group).toBe('firearm');
        // 3d6 from level 18
        const l18 = recalculateCharacter({ ...base(), level: 18 } as Character);
        expect(dice(l18, 'Flintlock Pistol').map(d => d[0])).toEqual(['3d6']);
        // not added to a plain damage roll: the tick is the only path (off = no dice)
        expect(getAppliedDamageDice(base(), { weaponDie: 'd6' })).toEqual([]);
        // no new rows without dice for the other feats that name a weapon group (Loose Cannon, Warrior of Legend Dedication, Titan Slinger, Crossbow Crack Shot)
        for (const n of ['Loose Cannon', 'Warrior of Legend Dedication', 'Titan Slinger', 'Crossbow Crack Shot']) {
            const f = getFeats().find(x => x.name === n);
            if (!f) continue;
            const ch = recalculateCharacter({ ...build(), feats: [{ featId: f.rawId || f.id, level: 1, source: 'class' }] } as Character);
            expect(collectSituationalEffects(ch).unresolved.filter(e => e.source.name === n && e.kind === 'damage-dice' && !e.dice), n).toEqual([]);
        }
        expect(listFeatDailyPicks(base())[0]).toMatchObject({ value: 'none' });
        // the material rule only exists with a real material: no pick = "none" = no AdjustStrike effect
        const adjust = (ch: Character) => getActiveRules(ch).filter(a => a.rule.key === 'AdjustStrike' && a.source.name === 'Counterclockwork Focus');
        expect(adjust(base()).length).toBe(adjust(base('none')).length);
    });

    it('suboptions with a level predicate: Counterclockwork Focus offers orichalcum only from level 18', () => {
        const at = (level: number, stored?: string) => {
            const ch = build({ level, feats: [{ ...feat('Counterclockwork Focus', 4), choiceMap: stored ? { counterclockworkFocus: stored } : undefined }, feat('Shieldmarshal Dedication', 2)] });
            return listFeatDailyPicks(ch)[0];
        };
        expect(at(16).options).toEqual(['none', 'adamantine', 'cold-iron']);
        expect(at(17).options).toEqual(['none', 'adamantine', 'cold-iron']);
        expect(at(18).options).toEqual(['none', 'adamantine', 'cold-iron', 'orichalcum']);
        // a pick stored at 18 is not shown as selected after going back to 16 (back to the default)
        expect(at(18, 'orichalcum').value).toBe('orichalcum');
        expect(at(16, 'orichalcum').value).toBe('none');
    });

    it('a stored pick the level excludes is kept but not read by the rules; back at level 18 it applies again', () => {
        const stored = { counterclockworkFocus: 'orichalcum' };
        const ch = (level: number) => build({ level, feats: [{ ...feat('Counterclockwork Focus', 4), choiceMap: stored }, feat('Shieldmarshal Dedication', 2)] });
        const picked = (c: Character) => getActiveRules(c).filter(a => a.source.name === 'Counterclockwork Focus').map(a => a.selections.counterclockworkFocus);
        const rolled = (c: Character) => rollOptionPickValues(getFeatById(c.feats[0].featId)!.rules, c.feats[0].choiceMap, c.level)['counterclockwork-focus'];
        expect(new Set(picked(ch(18)))).toEqual(new Set(['orichalcum']));
        expect(rolled(ch(18))).toBe('orichalcum');
        // level 16: default ("none"), the orichalcum option is not set
        expect(new Set(picked(ch(16)))).toEqual(new Set(['none']));
        expect(rolled(ch(16))).toBe('none');
        // the stored choice is untouched, so level 18 again gives orichalcum
        expect(ch(16).feats[0].choiceMap).toEqual(stored);
        expect(new Set(picked(ch(18)))).toEqual(new Set(['orichalcum']));
    });

    it('level predicate is three-valued: unknown atoms never hide a suboption', () => {
        const gte18 = { gte: ['self:level', 18] };
        expect(suboptionAllowedAtLevel([gte18], 16)).toBe(false);
        expect(suboptionAllowedAtLevel([gte18], 18)).toBe(true);
        // not: gte 18 (object and array forms): visible at 16, hidden at 18
        expect(suboptionAllowedAtLevel([{ not: gte18 }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel([{ not: gte18 }], 18)).toBe(false);
        expect(suboptionAllowedAtLevel([{ not: [gte18] }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel([{ not: [gte18] }], 18)).toBe(false);
        // nor / not on a trait or any other atom: unknown, visible
        expect(suboptionAllowedAtLevel([{ nor: ['item:trait:agile'] }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel([{ not: 'item:trait:agile' }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel(['self:trait:elf'], 3)).toBe(true);
        // a known false level comparison still hides it next to unknown atoms; or with one known true shows it
        expect(suboptionAllowedAtLevel([gte18, 'item:trait:agile'], 16)).toBe(false);
        expect(suboptionAllowedAtLevel([{ or: [gte18, 'item:trait:agile'] }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel([{ nor: [gte18] }], 16)).toBe(true);
        expect(suboptionAllowedAtLevel([{ nor: [gte18] }], 18)).toBe(false);
    });

    it("no double counting: Slinger's Precision (always applied by getSlingerPrecision) is never a group tick or a toggle", () => {
        const gunslinger = recalculateCharacter({ ...build({ level: 1 }), classId: classes.find(c => c.name === 'Gunslinger')!.id } as Character);
        const fromSlinger = (e: { source: { name: string; slug?: string } }) => /slinger'?s[ -]precision/i.test(`${e.source.name} ${e.source.slug ?? ''}`);
        expect(listOptionalRollModifiers(gunslinger).filter(m => /slinger/i.test(m.source))).toEqual([]);
        const all = collectSituationalEffects(gunslinger);
        expect([...all.unresolved, ...all.rollModifiers, ...all.groups.flatMap(g => g.effects)].filter(fromSlinger)).toEqual([]);
        // the always-on 1d4 is still applied once, by the class-feature Strike code
        const pistol = getWeapons().find(w => w.name === 'Flintlock Pistol')!;
        expect(getWeaponOptionalModifiers(gunslinger, pistol, undefined, undefined, 'k').filter(m => /slinger/i.test(m.source))).toEqual([]);
    });

    // Changed in lotto H5 (errata `death-from-above` in errataSystem.ts, description of Pathfinder #201): the Foundry data gave a d8 always on once «critical-success» was picked, while the description
    // says the Strike after the leap deals extra bludgeoning dice of a d6 only on a critical success of the Athletics check, and only when the player turns the action on (the toggle).
    // So with the pick alone nothing is added; with the toggle on and «critical-success» the die is a d6 (h5SpunteColpo.test.ts checks the line of the Strike and the higher ranks).
    it('damage dice: Death from Above adds its 1d6 bludgeoning dice only with the toggle on AND the critical success picked (never from the pick alone)', () => {
        expect(featMods(withPick('Death from Above', 'critical-success'))).toEqual([]);
        expect(featMods(withPick('Death from Above', 'success'))).toEqual([]);
        const dice = (value: string, toggled: boolean) => {
            const c = withPick('Death from Above', value);
            return getAppliedDamageDice(toggled ? recalculateCharacter(setSituationToggle(c, 'death-from-above', true)) : c, { weaponDie: 'd8' }).map(d => [d.dice, d.damageType]);
        };
        expect(dice('critical-success', false)).toEqual([]);
        expect(dice('success', true)).toEqual([]);
        expect(dice('critical-success', true)).toEqual([['1d6', 'bludgeoning']]);
    });

    it('Lethal Finisher: the four grades are all selectable and change the damage (description: critical success 6, success 6d6, failure 12d6, critical failure 18d6)', () => {
        const lethal = (value: string) => {
            const base = recalculateCharacter({ ...build({ level: 18 }), classId: classes.find(c => c.name === 'Swashbuckler')!.id, feats: [feat('Lethal Finisher')] } as Character);
            const [p] = listFeatDailyPicks(base);
            expect(p.options).toEqual(['critical-success', 'success', 'failure', 'critical-failure']);
            return featMods(recalculateCharacter(setFeatDailyPick(base, p.featId, p.flag, value)));
        };
        expect(lethal('critical-success').map(m => [m.dice, m.bonus])).toEqual([[undefined, 6]]);
        expect(lethal('success').map(m => m.dice)).toEqual(['6d6']);
        // The data adds 6 (failure) / 12 (critical failure) dice to the base 6d6: 12d6 and 18d6 as the description says (RK-46: it gave 6d6 more than expected)
        expect(lethal('failure').map(m => m.dice)).toEqual(['12d6']);
        expect(lethal('critical-failure').map(m => m.dice)).toEqual(['18d6']);
    });

    it('Lethal Finisher: il pannello situazionale non mostra una riga «il numero di dadi diventa 6» che contraddice i 12d6 (i dadi sono già nella spunta)', () => {
        const picked = (value: string) => {
            const base = recalculateCharacter({ ...build({ level: 18 }), classId: classes.find(c => c.name === 'Swashbuckler')!.id, feats: [feat('Lethal Finisher')] } as Character);
            const [p] = listFeatDailyPicks(base);
            return recalculateCharacter(setFeatDailyPick(base, p.featId, p.flag, value));
        };
        for (const value of ['failure', 'critical-failure']) {
            expect(JSON.stringify(collectSituationalEffects(picked(value))), value).not.toMatch(/"alterationProperty":"dice-number/);
        }
    });

    it('no double counting: a rule that reads the option pick is never a permanent buff, only one optional roll modifier', () => {
        const cases: Array<[string, string]> = [
            ['Do You Know Who I Am?', 'metropolis'], ['Do You Know Who I Am?', 'city'], ['Rearing Display', 'critical-success'],
            ['Web Walker', 'webbing'], ['Discerning Strike', 'thorough-reports'], ['Death from Above', 'critical-success'],
        ];
        for (const [name, value] of cases) {
            const ch = withPick(name, value);
            const f = getFeats().find(x => x.name === name)!;
            const permanent = (ch.buffs || []).filter(b => b.name === name || b.source === `feat:${name}` || b.id.startsWith(`feat:${f.id}:`));
            expect(permanent, `${name} ${value}`).toEqual([]);
        }
        expect(featMods(withPick('Do You Know Who I Am?', 'metropolis'))).toHaveLength(1);
        expect(featMods(withPick('Web Walker', 'webbing'))).toHaveLength(1);
    });

    it('AdjustModifier upgrades only the FlatModifier it refers to (slug, else selector), not every modifier of the feat', () => {
        const ch = withPick('Do You Know Who I Am?', 'metropolis');
        const f = getFeatById(ch.feats[0].featId)!;
        const rules = f.rules as Array<Record<string, unknown>>;
        const original = [...rules];
        try {
            const adjust = rules.find(r => r.key === 'AdjustModifier')!;
            const flat = rules.find(r => r.key === 'FlatModifier' && r.slug === adjust.slug)!;
            rules.push({ key: 'FlatModifier', selector: 'deception', slug: 'unrelated', value: 1, type: 'circumstance' });
            const target = adjustTargetIds(ch, ch.feats[0].featId, adjust);
            expect([...target]).toHaveLength(1);
            const idx = (target.values().next().value as string).split(':').pop();
            expect(getActiveRules(ch)[Number(idx)].rule).toBe(flat);
            // no slug on the adjustment: matched by selector instead
            const bySelector = adjustTargetIds(ch, ch.feats[0].featId, { key: 'AdjustModifier', selector: 'deception', value: 2 });
            expect(bySelector.size).toBe(1);
            expect([...bySelector]).not.toEqual([...target]);
        } finally { rules.length = 0; rules.push(...original); }
    });

    it('no regression: always-active rules stay out of the panel and existing optional modifiers keep their value', () => {
        const toughness = build({ feats: [{ ...feat('Toughness', 3), source: 'general' }] });
        const fx = collectSituationalEffects(toughness);
        expect(fx.groups).toEqual([]);
        expect(fx.unresolved.filter(e => e.source.name === 'Toughness')).toEqual([]);
        const g = getGear().find(x => x.name === 'Eyes of the Cat')!;
        const worn = build({ equipment: [{ id: g.id, name: g.name, bulk: 0, worn: true, invested: true }] });
        expect(listOptionalRollModifiers(worn).filter(m => m.selectors.includes('perception')).map(m => m.bonus)).toEqual([2]);
    });

    it('a feat with rulesSelections keeps working as a daily pick', () => {
        const base = build({ level: 6, feats: [feat('Planar Resilience', 5)] });
        expect(listFeatDailyPicks(base)[0]).toMatchObject({ flag: 'resistance', options: ['cold', 'fire'], kind: 'daily' });
    });
});
