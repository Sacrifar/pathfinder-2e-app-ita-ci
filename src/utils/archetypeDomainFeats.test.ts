import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { DOMAINS } from './clericDomainSystem';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { recalculateCharacter } from './characterRecalculator';
import { getArchetypeFeatFocusSpellIds } from './archetypeSpellFeats';
import { ARCHETYPE_DOMAIN_FEATS, getArchetypeDomainOptions, getClaimedDomains, getActiveGodlingDomain, isGodlingOvercharged, resetGodlingOverchargeOnRest } from './archetypeDomainFeats';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string | undefined) => getSpells().find(s => s.id === id)?.name;
const cf = (name: string, level: number, choiceMap?: Record<string, string>) => ({
    featId: feat(name).id, level, source: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const mk = (level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
}) as unknown as Character;
const SUN = ['ambition', 'cities', 'darkness', 'dreams', 'family', 'fire', 'freedom', 'healing', 'moon', 'passion', 'sun'];

describe('archetype feats with a domain picked on the feat', () => {
    it('every feat exists, declares its domain choice and offers the domains of the text', () => {
        for (const d of ARCHETYPE_DOMAIN_FEATS) {
            const choice = parseFeatChoices(feat(d.feat)).find(c => c.flag === d.flag);
            expect(choice?.optionsSource, d.feat).toBe('archetypeDomains');
        }
        // Blessing of the Sun Gods: "ambition, cities, darkness, dreams, family, fire, freedom, healing, moon, passion, or sun"
        const blessing = parseFeatChoices(feat('Blessing of the Sun Gods')).find(c => c.flag === 'sunGodsDomain')!;
        expect(getChoiceOptions(blessing, mk(4, []))).toEqual(SUN);
        for (const d of SUN) expect(DOMAINS[d]).toBeTruthy();
    });

    it('Blessing of the Sun Gods: the chosen domain gives its initial spell and a focus point after recalculation', () => {
        const ch = recalculateCharacter(mk(4, [cf('Bright Lion Dedication', 2), cf('Blessing of the Sun Gods', 4, { sunGodsDomain: 'moon' })]));
        expect(ch.spellcasting?.focusSpells).toContain(DOMAINS.moon.initialSpellId);
        expect(ch.spellcasting?.focusPool?.max).toBe(1);
        // A pool that has just come into being starts full (qa-desktop P4); a point already spent stays spent
        expect(ch.spellcasting?.focusPool?.current).toBe(1);
        const spent = recalculateCharacter({ ...ch, spellcasting: { ...ch.spellcasting!, focusPool: { current: 0, max: 1 } } });
        expect(spent.spellcasting?.focusPool?.current).toBe(0);
        const none = recalculateCharacter(mk(4, [cf('Bright Lion Dedication', 2), cf('Blessing of the Sun Gods', 4)]));
        expect(none.spellcasting?.focusSpells ?? []).toEqual([]);
    });

    it("Listener's Boon: fire / knowledge / protection / travel; a second copy does not offer the first domain", () => {
        expect(getArchetypeDomainOptions(undefined, 'listenersBoonDomain')).toEqual(['fire', 'knowledge', 'protection', 'travel']);
        const one = mk(8, [cf('Campfire Chronicler Dedication', 2), cf("Listener's Boon", 4, { listenersBoonDomain: 'travel' })]);
        expect(getArchetypeDomainOptions(one, 'listenersBoonDomain')).toEqual(['fire', 'knowledge', 'protection']);
        const two = recalculateCharacter(mk(8, [
            cf('Campfire Chronicler Dedication', 2),
            cf("Listener's Boon", 4, { listenersBoonDomain: 'travel' }),
            cf("Listener's Boon", 6, { listenersBoonDomain: 'fire' }),
        ]));
        expect(two.spellcasting?.focusSpells).toEqual(expect.arrayContaining([DOMAINS.travel.initialSpellId, DOMAINS.fire.initialSpellId]));
        expect(two.spellcasting?.focusPool?.max).toBe(2);
    });

    it('Archdiabolic Usurpation: only the domains picked with Diabolic Usurpation, advanced spell granted', () => {
        const base = mk(12, [cf('Infernal Pactbreaker Dedication', 2), cf('Diabolic Usurpation', 4, { diabolicDomain: 'tyranny' })]);
        expect(getArchetypeDomainOptions(base, 'archdiabolicDomain')).toEqual(['tyranny']);
        expect(getArchetypeDomainOptions(undefined, 'diabolicDomain')).toEqual(['fire', 'trickery', 'tyranny']);
        const ch = mk(12, [cf('Infernal Pactbreaker Dedication', 2), cf('Diabolic Usurpation', 4, { diabolicDomain: 'tyranny' }), cf('Archdiabolic Usurpation', 12, { archdiabolicDomain: 'tyranny' })]);
        const ids = getArchetypeFeatFocusSpellIds(ch);
        expect(ids).toEqual([DOMAINS.tyranny.initialSpellId, DOMAINS.tyranny.advancedSpellId]);
        // a domain not picked with the base feat grants nothing extra beyond its own initial spell
        expect(getArchetypeDomainOptions(mk(12, [cf('Archdiabolic Usurpation', 12)]), 'archdiabolicDomain')).toEqual([]);
    });

    it("Liberty's Devotion: freedom / truth / zeal from Liberty's Promise, advanced spell", () => {
        expect(getArchetypeDomainOptions(undefined, 'libertyDomain')).toEqual(['freedom', 'truth', 'zeal']);
        const ch = mk(12, [cf('Steel Falcon Dedication', 2), cf("Liberty's Promise", 6, { libertyDomain: 'zeal' }), cf("Liberty's Devotion", 12, { libertyAdvancedDomain: 'zeal' })]);
        expect(getArchetypeFeatFocusSpellIds(ch)).toContain(DOMAINS.zeal.advancedSpellId);
    });

    it('Advanced Seeker of Truths: the domain of the spell picked with Seeker of Truths', () => {
        const base = mk(12, [cf('Eldritch Researcher Dedication', 2), cf('Seeker of Truths', 4, { archetypeSpell: 'Word of Truth' })]);
        expect(getArchetypeDomainOptions(base, 'advancedSeekerDomain')).toEqual(['truth'].filter(d => DOMAINS[d].advancedSpellId));
        const ch = mk(12, [cf('Eldritch Researcher Dedication', 2), cf('Seeker of Truths', 4, { archetypeSpell: 'Word of Truth' }), cf('Advanced Seeker of Truths', 12, { advancedSeekerDomain: 'truth' })]);
        expect(getArchetypeFeatFocusSpellIds(ch)).toContain(DOMAINS.truth.advancedSpellId);
        expect(spellName(DOMAINS.truth.initialSpellId)).toBe('Word of Truth');
    });

    it("Devout Magic: Shields of the Spirit or the deity's font spell, and the picked spell is granted", () => {
        const deities = getDeities();
        const heal = deities.find(d => d.font === 'heal')!;
        const harm = deities.find(d => d.font === 'harm')!;
        const both = deities.find(d => d.font === 'both')!;
        const choice = parseFeatChoices(feat('Devout Magic')).find(c => c.flag === 'devoutMagicSpell')!;
        const opts = (deityId?: string) => getChoiceOptions(choice, { ...mk(4, []), deityId } as Character);
        expect(opts(heal.id)).toEqual(['Shields of the Spirit', 'Lay on Hands']);
        expect(opts(harm.id)).toEqual(['Shields of the Spirit', 'Touch of the Void']);
        expect(opts(both.id)).toEqual(['Shields of the Spirit', 'Lay on Hands', 'Touch of the Void']);
        const ch = recalculateCharacter({ ...mk(4, [cf('Champion Dedication', 2), cf('Devout Magic', 4, { devoutMagicSpell: 'Lay on Hands' })]), deityId: heal.id } as Character);
        expect(ch.spellcasting?.focusSpells?.map(spellName)).toContain('Lay on Hands');
        expect(ch.spellcasting?.focusPool?.max).toBe(1);
        const bad = mk(4, [cf('Devout Magic', 4, { devoutMagicSpell: 'Fireball' })]);
        expect(getArchetypeFeatFocusSpellIds(bad)).toEqual([]);
    });

    it('Devout Magic: a deity change keeps the choice but stops granting a spell the new font forbids', () => {
        const deities = getDeities();
        const heal = deities.find(d => d.font === 'heal')!;
        const harm = deities.find(d => d.font === 'harm')!;
        const base = mk(4, [cf('Champion Dedication', 2), cf('Devout Magic', 4, { devoutMagicSpell: 'Lay on Hands' })]);
        const withHeal = recalculateCharacter({ ...base, deityId: heal.id } as Character);
        expect(withHeal.spellcasting?.focusSpells?.map(spellName)).toContain('Lay on Hands');
        const withHarm = recalculateCharacter({ ...withHeal, deityId: harm.id } as Character);
        expect(withHarm.spellcasting?.focusSpells?.map(spellName) ?? []).not.toContain('Lay on Hands');
        expect(withHarm.feats.find(f => f.featId === feat('Devout Magic').id)?.choiceMap?.devoutMagicSpell).toBe('Lay on Hands');
        const back = recalculateCharacter({ ...withHarm, deityId: heal.id } as Character);
        expect(back.spellcasting?.focusSpells?.map(spellName)).toContain('Lay on Hands');
    });

    // Claim Cardinal Domains: "each day ... decide which of your domains you are currently drawing power from; you gain access
    // to this domain for the day and can cast its domain spells ... your other domains lie dormant. You learn the advanced
    // domain spell for any domain that you have claimed" + "up to three additional domains, to a total maximum of four".
    const godling = (claims: Record<string, string>, own: string, active?: string) => mk(14, [
        cf('Godling Dedication', 12, { godlingDomain: own }),
        cf('Claim Cardinal Domains', 14, { ...claims, ...(active ? { activeGodlingDomain: active } : {}) }),
    ]);
    const withAdv = Object.keys(DOMAINS).filter(d => DOMAINS[d].advancedSpellId);
    const [D0, D1, D2, D3] = withAdv;
    const claims = { claimedDomain1: D1, claimedDomain2: D2, claimedDomain3: D3 };

    it('Claim Cardinal Domains: declares three domain choices and the Godling Dedication its own', () => {
        const choices = parseFeatChoices(feat('Claim Cardinal Domains'));
        for (const f of ['claimedDomain1', 'claimedDomain2', 'claimedDomain3']) {
            expect(choices.some(c => c.flag === f && c.optionsSource === 'archetypeDomains')).toBe(true);
        }
        expect(parseFeatChoices(feat('Godling Dedication')).some(c => c.flag === 'godlingDomain')).toBe(true);
    });

    it('Claim Cardinal Domains: only the active domain gives its initial spell, every claimed domain its advanced spell', () => {
        const ch = godling(claims, D0, D2);
        expect(getActiveGodlingDomain(ch)).toBe(D2);
        const ids = getArchetypeFeatFocusSpellIds(ch);
        expect(ids).toContain(DOMAINS[D2].initialSpellId);
        for (const d of [D0, D1, D2, D3]) expect(ids).toContain(DOMAINS[d].advancedSpellId);
        for (const d of [D0, D1, D3]) expect(ids).not.toContain(DOMAINS[d].initialSpellId);
        // changing the active domain changes the initial spell
        const other = getArchetypeFeatFocusSpellIds(godling(claims, D0, D3));
        expect(other).toContain(DOMAINS[D3].initialSpellId);
        expect(other).not.toContain(DOMAINS[D2].initialSpellId);
        // no daily pick yet: the Dedication's own domain is the active one
        expect(getArchetypeFeatFocusSpellIds(godling(claims, D0))).toContain(DOMAINS[D0].initialSpellId);
    });

    it('Claim Cardinal Domains: the daily pick is offered in the situational panel and can be changed', () => {
        const ch = godling(claims, D0);
        const pick = listFeatDailyPicks(ch).find(p => p.flag === 'activeGodlingDomain')!;
        expect(pick.options).toEqual([D0, D1, D2, D3]);
        expect(pick.value).toBe(D0);
        const changed = setFeatDailyPick(ch, pick.featId, pick.flag, D1);
        expect(getActiveGodlingDomain(changed)).toBe(D1);
        expect(getArchetypeFeatFocusSpellIds(changed)).toContain(DOMAINS[D1].initialSpellId);
    });

    it("Claim Cardinal Domains: the Dedication's domain is not offered and never counts twice; total of four", () => {
        const ch = godling({ claimedDomain1: D0, claimedDomain2: D1 }, D0);
        expect(getClaimedDomains(ch)).toEqual([D1]);
        expect(getArchetypeDomainOptions(ch, 'claimedDomain3')).not.toContain(D0);
        expect(getArchetypeDomainOptions(ch, 'claimedDomain3')).not.toContain(D1);
        expect(getClaimedDomains(godling({ ...claims, claimedDomain3: D3 }, D0))).toHaveLength(3);
        // the claimed domains are not offered again for the Dedication's own pick
        expect(getArchetypeDomainOptions(godling(claims, D0), 'godlingDomain')).not.toContain(D1);
    });

    // "You can also spend a Mythic Point to overcharge your divine power, gaining access to all the domains you have claimed for
    // the next minute ... After the minute ends, you can choose which of the four domains you retain access to".
    it('Claim Cardinal Domains: the overcharge opens the initial spell of every claimed domain until it is cleared', () => {
        const ch = godling(claims, D0, D2);
        const pick = listFeatDailyPicks(ch).find(p => p.flag === 'godlingOvercharge')!;
        expect(pick.options).toEqual(['yes']);
        expect(pick.value).toBeUndefined();
        const before = getArchetypeFeatFocusSpellIds(ch);
        for (const d of [D0, D1, D3]) expect(before).not.toContain(DOMAINS[d].initialSpellId);

        const on = recalculateCharacter(setFeatDailyPick(ch, pick.featId, pick.flag, 'yes'));
        expect(listFeatDailyPicks(on).find(p => p.flag === 'godlingOvercharge')!.value).toBe('yes');
        const ids = getArchetypeFeatFocusSpellIds(on);
        for (const d of [D0, D1, D2, D3]) {
            expect(ids).toContain(DOMAINS[d].initialSpellId);
            expect(ids).toContain(DOMAINS[d].advancedSpellId);
        }

        // the minute ends: back to the day's active domain, which the daily pick kept
        const off = recalculateCharacter(setFeatDailyPick(on, pick.featId, pick.flag, ''));
        const idsOff = getArchetypeFeatFocusSpellIds(off);
        expect(idsOff).toContain(DOMAINS[D2].initialSpellId);
        for (const d of [D0, D1, D3]) expect(idsOff).not.toContain(DOMAINS[d].initialSpellId);
    });

    // "...access to only one domain until your next daily preparations": the long rest ends a stored overcharge
    it('Claim Cardinal Domains: the long rest clears the overcharge and the active domains go back to one', () => {
        const ch = godling(claims, D0, D2);
        const pick = listFeatDailyPicks(ch).find(p => p.flag === 'godlingOvercharge')!;
        const on = recalculateCharacter(setFeatDailyPick(ch, pick.featId, pick.flag, 'yes'));
        expect(isGodlingOvercharged(on)).toBe(true);
        expect(getArchetypeFeatFocusSpellIds(on)).toContain(DOMAINS[D1].initialSpellId);

        const rested = recalculateCharacter(resetGodlingOverchargeOnRest(on));
        const claim = rested.feats.find(f => f.featId === feat('Claim Cardinal Domains').id)!;
        expect(claim.choiceMap && 'godlingOvercharge' in claim.choiceMap).toBe(false);
        expect(claim.choiceMap?.activeGodlingDomain).toBe(D2); // the day's domain pick is kept
        expect(isGodlingOvercharged(rested)).toBe(false);
        const ids = getArchetypeFeatFocusSpellIds(rested);
        expect(ids).toContain(DOMAINS[D2].initialSpellId);
        for (const d of [D0, D1, D3]) expect(ids).not.toContain(DOMAINS[d].initialSpellId);
        // the original is not mutated; with nothing stored the same object comes back
        expect(isGodlingOvercharged(on)).toBe(true);
        expect(resetGodlingOverchargeOnRest(rested)).toBe(rested);
    });

    it('Claim Cardinal Domains: with no domain claimed the overcharge is not offered and does nothing', () => {
        const ch = godling({}, D0);
        expect(listFeatDailyPicks(ch).some(p => p.flag === 'godlingOvercharge')).toBe(false);
        const forced = { ...ch, feats: ch.feats.map(f => (f.featId === feat('Claim Cardinal Domains').id ? { ...f, choiceMap: { godlingOvercharge: 'yes' } } : f)) } as Character;
        expect(isGodlingOvercharged(forced)).toBe(false);
    });
});
