import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { ancestries, getFeatById, getFeats, getWeapons } from '../data';
import { parseFeatChoices } from './featChoiceParsing';
import { getSlotFeats, checkSlotFeatPrerequisites, getPrerequisiteCharacter, selectableFeatSkills } from './featOffers';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { pickFeat, removeFeat } from './featActions';
import { removeExtraFeatSlot } from './customSlotRemoval';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatSlotRows } from './featSlotRows';
import { setSituationToggle } from './situationalToggles';
import { getArchetypeSummary } from './swashbucklerArchetype';
import { getClassFeatureRules } from './activeRules';
import { getSwashbucklerStrikeModifiers } from './swashbucklerStrike';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { applyArmedModifiers, armedStrikeDamage, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const def = (id: string) => getFeatById(id)!;
const base = (classSpecializationId: string, level: number) => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Swashbuckler')!, classSpecializationId,
    abilityScores: { ...createEmptyCharacter().abilityScores, int: 16 },
} as Character);
const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const options = (c: Character, index = 0) => {
    const row = getFeatPlanChoices(c, labels, index)[0];
    expect(row, JSON.stringify(c.feats[index])).toBeDefined();
    return row.options.map(x => x.value);
};
const query = (character: Character, openSlotFeatIndex?: number) => ({
    character, level: character.level, category: 'skill' as const, slotCategory: 'skill' as const, openSlotFeatIndex,
});
const take = (c: Character, id: string, index = 0) => pickFeat(c, {
    selectionType: 'skillFeat', selectionLevel: c.level, selectionSlotIndex: index, entryIndex: null,
}, { feat: def(id), source: 'skill' })!;

describe('Posto di Stylish Tricks', () => {
    it('catalogo dei talenti di abilità con scelta successiva di abilità', () => {
        const picks = getFeats().filter(f => f.category === 'skill' && parseFeatChoices(f).some(c => c.type === 'skill'));
        expect(picks.map(f => f.id).sort()).toEqual(['assurance', 'skill-training']);
    });

    it('B1982 Garanzia nella lista, nella preselezione e nel piano, senza perdere la risposta', () => {
        for (const [style, level, skill] of [['B7RMnrHwQHlezlJT', 3, 'Athletics'], ['4lGhbEjlEoGP4scl', 7, 'Diplomacy'], ['XKhg55V7WmpLrvqL', 15, 'Thievery']] as const) {
            const c = base(style, level);
            const assurance = def('W6Gl9ePmItfDHji0');
            expect.soft(getSlotFeats([assurance], query(c))).toContain(assurance);
            expect.soft(checkSlotFeatPrerequisites(assurance, c, c, query(c)).met).toBe(true);
            const picked = take(c, 'assurance');
            const chosen = { ...picked, feats: picked.feats.filter(f => f.source === 'skill') };
            const other = { ...chosen, skills: chosen.skills.map(s => s.name === 'Medicine' ? { ...s, proficiency: 'trained' as const } : s) };
            expect.soft(options(other).sort()).toEqual(['Acrobatics', skill]);
            expect.soft(setFeatPlanChoice(other, 0, 'assurance', 'Medicine')).toBe(other);
            const answer = setFeatPlanChoice(chosen, 0, 'assurance', skill);
            expect(answer.feats[0].choices).toContain(skill);
            const lower = recalculateCharacter({ ...answer, level: 1 });
            expect(recalculateCharacter({ ...lower, level }).feats[0].choices).toContain(skill);
            const old = { ...other, feats: [{ ...other.feats[0], featId: 'assurance', choices: ['Medicine'] }] };
            expect(recalculateCharacter(old).feats[0].choices).toEqual(['Medicine']);
            expect(options({ ...old, feats: [{ ...old.feats[0], slotType: 'general' }] })).toContain('Medicine');
        }
    });

    it('B1982 Skill Training incrocia le abilità ammesse con quelle ancora non addestrate', () => {
        const c = base('wit', 3);
        const untrained = { ...c, skills: c.skills.map(s => s.name === 'Diplomacy' ? { ...s, proficiency: 'untrained' as const } : s) };
        expect.soft(getSlotFeats([def('skill-training')], query(untrained))).toHaveLength(1);
        const saved = take(c, 'skill-training');
        const picked = { ...saved, feats: saved.feats.filter(f => f.source === 'skill') };
        expect.soft(options(picked).every(name => ['Diplomacy', 'Acrobatics'].includes(name))).toBe(true);
        expect.soft(checkSlotFeatPrerequisites(def('skill-training'), { ...c, abilityScores: { ...c.abilityScores, int: 16 } },
            { ...c, abilityScores: { ...c.abilityScores, int: 16 } }, query(c)).met).toBe(false);
        expect.soft(setFeatPlanChoice(picked, 0, 'skill', 'Medicine')).toBe(picked);
    });

    it('B1983/B1989 anche un extra vuoto libera entrambi i posti di quel livello', () => {
        for (const [style, level] of [['wit', 3], ['rascal', 7], ['fencer', 15]] as const) {
            const first = take({ ...base(style, level), extraFeatSlots: [{ level, type: 'skill' }] }, 'cat-fall');
            const c = { ...first, skills: first.skills.map(s => s.name === 'Athletics' ? { ...s, proficiency: 'trained' as const } : s) };
            const titan = def('titan-wrestler');
            expect.soft(getSlotFeats([titan], query(c))).toContain(titan);
            expect.soft(checkSlotFeatPrerequisites(titan, c, c, query(c)).met).toBe(true);
            const saved = take(c, titan.id, 1);
            const row = getFeatSlotRows(saved, level).find(r => r.slot.type === 'skill' && r.slotIndex === 1)!;
            expect(row.feat?.customSlot).toBe(true);
            expect.soft(getSlotFeats([titan], query(saved, saved.feats.indexOf(row.feat!)))).toContain(titan);
            const extra = take(c, 'assurance', 1);
            expect(options({ ...extra, skills: c.skills }, extra.feats.findIndex(f => f.customSlot))).toContain('Athletics');
        }
    });
});

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const wit = (level: number): Character => recalculateCharacter({
    ...base('4lGhbEjlEoGP4scl', level), manualSkillTraining: ['Athletics', 'Medicine'],
    extraFeatSlots: [{ type: 'skill', level }],
});
const skillRows = (c: Character) => getFeatSlotRows(c, c.level).filter(r => r.slot.type === 'skill');
function expectTitan(c: Character, allowed: boolean) {
    const titan = def('titan-wrestler');
    for (const { feat } of skillRows(c)) {
        const index = feat ? c.feats.indexOf(feat) : undefined;
        const place = query(c, index);
        const before = getPrerequisiteCharacter(c, c.level, undefined, index)!;
        expect.soft(getSlotFeats([titan], place).length).toBe(Number(allowed));
        expect.soft(checkSlotFeatPrerequisites(titan, c, before, place).met).toBe(allowed);
    }
}

describe.each([3, 7, 15])('B1989 Arguzia al livello %i', level => {
    it.each([false, true])('extra per primo o dopo rimozione di Cat Fall (%s), poi rimosso e riaperto', removeFirst => {
        const c = wit(level);
        const both = take(removeFirst ? take(c, 'cat-fall') : c, 'titan-wrestler', 1);
        const first = removeFirst ? removeFeat(both, {
            selectionType: 'skillFeat', selectionLevel: level, selectionSlotIndex: 0, entryIndex: null,
        }, 'cat-fall')! : both;
        // B2012 keeps the ordinary slot empty when the custom one was filled first.
        const [ordinary, extra] = skillRows(first);
        expect(ordinary.feat).toBeUndefined();
        expect(extra.feat?.customSlot).toBe(true);
        expect(def(extra.feat!.featId).id).toBe('titan-wrestler');
        expectTitan(first, true);
        const filled = take(first, 'assurance', ordinary.slotIndex);
        const index = filled.feats.findIndex(f => def(f.featId)?.id === 'assurance');
        const chosen = getFeatPlanChoices(filled, labels, index)[0].select(filled, 'Athletics');
        expect(chosen.feats[index].choices).toContain('Athletics');
        const remaining = reopen(removeExtraFeatSlot(chosen, 0));
        const rows = skillRows(remaining);
        expect(rows).toHaveLength(1);
        expect(def(rows[0].feat!.featId).id).toBe('assurance');
        expect(remaining.feats.some(f => def(f.featId)?.id === 'titan-wrestler')).toBe(false);
        expect(rows[0].feat?.choices).toContain('Athletics');
        const at = remaining.feats.indexOf(rows[0].feat!);
        expectTitan(remaining, false);
        expect.soft(options(remaining, at)).not.toContain('Medicine');
        expect.soft(setFeatPlanChoice(remaining, at, 'assurance', 'Medicine') === remaining).toBe(true);
    });

    it.each([false, true])('scheda riaperta con o senza marcatore (%s), scelte modificabili', marked => {
        for (const [id, saved, next] of [['assurance', 'Medicine', 'Athletics'], ['skill-training', 'Arcana', 'Occultism']]) {
            const full = take(take(wit(level), 'cat-fall'), id, 1);
            const c = reopen({ ...full, feats: full.feats.map(f => f.customSlot
                ? { ...f, customSlot: marked || undefined, choices: [saved] } : f) });
            expectTitan(c, true);
            const at = c.feats.indexOf(skillRows(c)[1].feat!);
            const row = getFeatPlanChoices(c, labels, at)[0];
            expect(row.value).toBe(saved);
            expect.soft(row.options.map(o => o.value)).toContain(next);
            const changed = row.select(c, next);
            expect.soft(changed.feats[at].choices).toContain(next);
            expectTitan(reopen(removeExtraFeatSlot(changed, 0)), false);
        }
    });

    it('solo gli extra di abilità al livello del posto contano', () => {
        const c = wit(level);
        expectTitan({ ...c, extraFeatSlots: [{ type: 'general', level }, { type: 'skill', level: level + 1 }] }, false);
        const two = { ...c, extraFeatSlots: [...c.extraFeatSlots!, ...c.extraFeatSlots!] };
        expectTitan(reopen(removeExtraFeatSlot(two, 0)), true);
    });
});

it('B1989 Garanzia esaurita per Arguzia, modifica della propria copia ancora possibile', () => {
    const c = recalculateCharacter({ ...wit(7), extraFeatSlots: [], feats: [
        { featId: 'assurance', level: 2, source: 'skill', choices: ['Acrobatics'] },
        { featId: 'W6Gl9ePmItfDHji0', level: 4, source: 'skill', choices: ['Diplomacy'] },
    ] });
    const feat = def('assurance');
    expect.soft(getSlotFeats([feat], query(c))).toHaveLength(0);
    expect.soft(checkSlotFeatPrerequisites(feat, c, c, query(c)).met).toBe(false);
    expect.soft(selectableFeatSkills(feat, c, c, query(c))).toEqual([]);
    const editing = { ...c, feats: c.feats.map(f => f.level === 4 ? { ...f, level: 7 } : f) };
    const at = editing.feats.findIndex(f => f.level === 7);
    expect(selectableFeatSkills(feat, editing, editing, query(editing, at))).toEqual(['Diplomacy']);
});

const rapier = () => getWeapons().find(w => w.name === 'Rapier')!;
const strike = (c: Character, name = 'Rapier') => {
    const w = getWeapons().find(x => x.name === name)!;
    return buildWeaponStrikeView(c, w, { id: w.id, instanceId: 'w' } as EquippedItem, false, () => '').view;
};
const dedication = (cls: string, extra: string[] = [], raw = false, on = true) => recalculateCharacter(setSituationToggle({
    ...createEmptyCharacter(), level: 16, classId: getClassIdByName(cls)!,
    ancestryId: ancestries.find(a => a.name === 'Azarketi')!.id,
    feats: ['swashbuckler-dedication', ...extra].map(id => ({
        featId: raw ? def(id).rawId! : id, source: 'class' as const,
        level: id === 'dual-finisher' || id === 'advanced-flair' ? 16 : def(id).level,
        ...(id === 'dual-finisher' ? { grantedBy: 'advanced-flair' } : {}),
    })),
} as Character, 'self:effect:panache', on));
const precision = (c: Character, name?: string) => strike(c, name).optionalModifiers!.filter(m => m.id.includes('classFeature:precise-strike'));
afterEach(clearArmedModifiers);

describe('Spadaccino nella Dedizione', () => {
    it('B1984 Dual Finisher, una penalità effettiva con Panache sul secondo Colpo non agile', () => {
        for (const cls of ['Rogue', 'Fighter', 'Ranger']) for (const raw of [true, false]) {
            const c = dedication(cls, ['basic-flair', 'finishing-precision', 'advanced-flair', 'dual-finisher'], raw);
            const ticks = (pg: Character, name?: string) => strike(pg, name).optionalModifiers!.filter(m => m.source === 'Dual Finisher');
            expect.soft(ticks(c)).toHaveLength(1);
            for (const m of ticks(c)) setArmedModifier(m, true, 'w');
            expect.soft(applyArmedModifiers('attack', 0, [], 'w').modifier).toBe(-2);
            expect(ticks(c, 'Dagger')).toHaveLength(0);
            expect(ticks(c, 'Longsword')).toHaveLength(0);
            expect(ticks(setSituationToggle(c, 'self:effect:panache', false))).toHaveLength(0);
            expect(ticks({ ...c, level: 15 })).toHaveLength(0);
        }
    });
    it('B1985 Dedizione da sola, bonus base a tutte le Velocità ma niente Precise Strike né progressioni', () => {
        for (const cls of ['Rogue', 'Fighter', 'Ranger']) for (const raw of [true, false]) {
            const c = dedication(cls, [], raw);
            expect.soft(c.speed).toEqual({ land: 25, swim: 35 });
            expect.soft(getArchetypeSummary(c).bonuses.speedBonus).toBe(5);
            expect.soft(getClassFeatureRules(c).filter(r => r.rule.slug === 'stylish-combatant-skill').map(r => r.rule.value)).toEqual([1]);
            expect(precision(c)).toEqual([]);
            expect(dedication(cls, [], raw, false).speed).toEqual({ land: 20, swim: 30 });
            expect(dedication(cls, ["swashbuckler's-speed"], raw).speed).toEqual({ land: 30, swim: 40 });
        }
    });
    it('B1985 Finishing Precision, +1 sostituito da 1d6 con Panache anche al 16°', () => {
        for (const cls of ['Rogue', 'Fighter', 'Ranger']) for (const raw of [true, false]) {
            const c = dedication(cls, ['finishing-precision'], raw);
            const off = dedication(cls, ['finishing-precision'], raw, false);
            const base = strike(dedication(cls)).damage;
            expect.soft(strike(off).damage).toBe(base.replace(/\d+$/, n => String(Number(n) + 1)));
            expect(precision(off)).toEqual([]);
            expect(precision(c, 'Longsword')).toEqual([]);
            expect(precision({ ...c, level: 3 })).toEqual([]);
            const mods = precision(c);
            expect.soft(mods.map(m => [m.dice, m.bonus])).toEqual([['1d6', -1]]);
            expect(strike(c).optionalModifiers!.some(m => m.onFailureOnly)).toBe(false);
            setArmedModifier(mods[0], true, 'w');
            expect(armedStrikeDamage('damage', strike(c).damage, [], 'w', 1, () => true, true, 'piercing').formula).toContain('+1d6-1');
        }
    });
});

it('B1988 Crudeltà Sgargiante richiede un’arma da mischia', () => {
    const c = { ...base('gymnast', 10), feats: [{ featId: def('flamboyant-cruelty').rawId!, level: 8, source: 'class' as const }] };
    const fist = { ...rapier(), name: 'Fist', category: 'unarmed' as const, traits: ['agile', 'unarmed'] };
    expect(getSwashbucklerStrikeModifiers(c, rapier()).map(m => m.bonus)).toEqual([2, 3, 4, 5, 6]);
    expect(getSwashbucklerStrikeModifiers(c, fist)).toEqual([]);
});
