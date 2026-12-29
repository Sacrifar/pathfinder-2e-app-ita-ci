import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { applyFeatSelection, clearFeatSlotType } from './featSelection';
import { setFeatPlanChoice } from './featPlanChoices';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { parseGrantedItems } from './featChoiceParsing';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (name: string) => getFeatById(name.toLowerCase().replace(/\s+/g, '-'))!;
const fighter = () => ({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 2 }) as Character;

describe('D2: riapertura completa delle concessioni senza etichetta', () => {
    const scion = 'chelaxian-scion-dedication';
    const rogue = 'rogue-dedication';
    const open = (sheet: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(sheet)));
    const copies = (sheet: Character) => sheet.feats.filter(f => f.featId === 'additional-lore');
    const orders = (['class', 'archetype'] as const).flatMap(slot => [false, true].map(reverse => ({ slot, reverse })));
    const eagle = 'eagle-knight-dedication';
    const legacy = (giver: string, slot: 'class' | 'archetype', reverse: boolean, level: number,
        lore?: string, saved?: CharacterFeat['slotType'], other = rogue) => {
        const base = fighter();
        const parents: CharacterFeat[] = [
            { featId: giver, level: 2, source: 'class', slotType: slot },
            { featId: feat(other).rawId!, level: 2, source: 'class', slotType: slot === 'class' ? 'archetype' : 'class',
                choiceMap: other === rogue ? { skillFeat: 'additional-lore' } : undefined },
        ];
        return open({ ...base, level,
            variantRules: { ...base.variantRules, freeArchetype: true, freeArchetypeIgnoreDedicationRestriction: true },
            feats: [...(reverse ? parents.reverse() : parents), {
                featId: feat('additional-lore').rawId!, level: 2, source: 'bonus', choices: lore ? [lore] : undefined, slotType: saved,
            }],
        });
    };

    it.each(orders)('N1: Aquila in $slot, ordine inverso $reverse, vecchia copia vuota', ({ slot, reverse }) => {
        const first = legacy(eagle, slot, reverse, 7);
        expect(first.skills.find(s => s.name === 'Politics Lore')?.proficiency).toBe('master');
        expect(copies(first)).toHaveLength(2);
        expect(copies(first)).toContainEqual(expect.objectContaining({ grantedBy: eagle, choices: ['Politics'] }));
        expect(copies(open(first))).toEqual(copies(first));
    });

    it.each(orders)('N1: due scelte fisse, Aquila in $slot, ordine inverso $reverse', ({ slot, reverse }) => {
        const aldori = 'aldori-duelist-dedication';
        const first = legacy(eagle, slot, reverse, 7, undefined, undefined, aldori);
        expect(copies(first)).toHaveLength(2);
        for (const [grantedBy, lore] of [[aldori, 'Dueling'], [eagle, 'Politics']]) {
            expect(first.skills.find(s => s.name === lore + ' Lore')?.proficiency).toBe('master');
            expect(copies(first)).toContainEqual(expect.objectContaining({ grantedBy, choices: [lore] }));
        }
        expect(copies(open(first))).toEqual(copies(first));
    });

    it.each(orders.flatMap(o => (['class', 'archetype'] as const).map(clear => ({ ...o, clear }))))(
        'N2: Rampollo in $slot, ordine inverso $reverse, Svuota prima $clear', ({ slot, reverse, clear }) => {
            const first = legacy(scion, slot, reverse, 2, 'Devil');
            const [old, extra] = copies(first);
            expect(old.choices).toEqual(['Devil']);
            expect(extra.choices).toBeUndefined();
            const filled = setFeatPlanChoice(first, first.feats.indexOf(extra), 'lore', 'Hell');
            expect(copies(filled).map(f => f.choices?.[0])).toEqual(['Devil', 'Hell']);
            const one = clearFeatSlotType(filled, clear)!;
            const none = clearFeatSlotType(one, clear === 'class' ? 'archetype' : 'class')!;
            expect.soft(copies(none)).toEqual([]);
            expect.soft(none.skills.filter(s => ['Devil Lore', 'Hell Lore'].includes(s.name) && s.proficiency !== 'untrained')).toEqual([]);
            expect.soft(copies(one)).toHaveLength(1);
            expect.soft(extra).toMatchObject({ grantedBy: rogue, slotType: slot === 'class' ? 'archetype' : 'class', level: 2 });
            expect.soft(copies(one)[0].choices?.[0]).toBe(extra.slotType === clear ? 'Devil' : 'Hell');
            expect(copies(open(filled))).toEqual(copies(filled));
        });

    const cases = orders.flatMap(o => ([undefined, 'class', 'archetype'] as const).map(saved => ({ ...o, saved })));

    it.each(cases)('R7e: Rampollo in $slot, ordine inverso $reverse, posto salvato $saved', ({ slot, reverse, saved }) => {
        const first = legacy(scion, slot, reverse, 2, 'Devil', saved);
        const lore = copies(first);
        expect(lore).toHaveLength(2);
        expect(lore.map(f => f.choices?.[0])).toEqual(['Devil', undefined]);
        expect(lore[0].grantedBy).toBe(saved ? (saved === slot ? scion : rogue) : undefined);
        if (saved) expect(lore[1].grantedBy).toBe(saved === slot ? rogue : scion);
        expect(copies(open(first))).toEqual(lore);
    });
});

describe('applyFeatSelection', () => {
    it('adds a feat to an empty slot and replaces it on a new pick for the same slot', () => {
        const first = applyFeatSelection(fighter(), { feat: feat('Double Slice'), source: 'class', slotType: 'class', level: 1 }, 0)!;
        const ds = feat('Double Slice');
        expect(first.feats.filter(f => f.slotType === 'class' && f.level === 1).map(f => f.featId)).toEqual([ds.rawId || ds.id]);

        const second = applyFeatSelection(first, { feat: feat('Sudden Charge'), source: 'class', slotType: 'class', level: 1 }, 0)!;
        const sc = feat('Sudden Charge');
        expect(second.feats.filter(f => f.slotType === 'class' && f.level === 1).map(f => f.featId)).toEqual([sc.rawId || sc.id]);
    });

    // E9 / QA v4 V3: used to return null ("refuses to replace"), which left the Empiricism Investigator without any usable
    // 1st-level class feat slot. The protection is kept (the granted feat is never replaced or removed) but a granted feat
    // does not occupy the slot, so the picked feat is added next to it.
    it('never replaces a feat granted by a class specialization: it does not use the slot, the pick is added next to it', () => {
        const ch = fighter();
        ch.feats = [{ featId: 'sudden-charge', level: 1, source: 'class', slotType: 'class', grantedBy: 'specialization:x' }];
        const next = applyFeatSelection(ch, { feat: feat('Double Slice'), source: 'class', slotType: 'class', level: 1 }, 0)!;
        expect(next.feats.find(f => f.featId === 'sudden-charge')?.grantedBy).toBe('specialization:x');
        expect(next.feats.filter(f => f.slotType === 'class' && f.level === 1)).toHaveLength(2);
        expect(next.feats.some(f => f.featId === (feat('Double Slice').rawId || feat('Double Slice').id))).toBe(true);
    });
});

describe('applyFeatSelection: granted feats (GrantItem)', () => {
    const byName = (name: string) => getFeats().find(f => f.name === name)!;
    const select = (ch: Character, name: string, source: CharacterFeat['source'], level: number, choices?: Record<string, string>) => {
        const f = byName(name);
        return applyFeatSelection(ch, { feat: f, source, slotType: source as CharacterFeat['slotType'], level, choices, grantedItems: parseGrantedItems(f) }, 0)!;
    };
    const jotunborn = (heritageName: string) => ({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1,
        ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id,
        heritageId: getHeritages().find(h => h.name === heritageName)!.id,
    }) as Character;

    it('Weapon Supremacy: the quickened condition is not stored as a bonus feat', () => {
        const ch = select({ ...fighter(), level: 20 }, 'Weapon Supremacy', 'class', 20);
        expect(ch.feats.map(f => f.featId)).not.toContain('quickened');
        expect(chosenFeats(ch.feats).filter(f => f.source === 'bonus')).toEqual([]);
    });

    it('Undead Creator: the granted ritual is not stored as a feat', () => {
        const ch = select({ ...fighter(), level: 2 }, 'Undead Creator', 'class', 2);
        expect(chosenFeats(ch.feats).filter(f => f.source === 'bonus')).toEqual([]);
    });

    it('Jotunborn Lore: Sage Jotunborn gets two Additional Lore, other heritages one', () => {
        const sage = select(jotunborn('Sage Jotunborn'), 'Jotunborn Lore', 'ancestry', 1);
        expect(sage.feats.filter(f => f.featId === 'additional-lore' && f.source === 'bonus')).toHaveLength(2);
        const other = getHeritages().find(h => h.ancestrySlug === 'jotunborn' && h.name !== 'Sage Jotunborn')!;
        const plain = select(jotunborn(other.name), 'Jotunborn Lore', 'ancestry', 1);
        expect(plain.feats.filter(f => f.featId === 'additional-lore' && f.source === 'bonus')).toHaveLength(1);
    });

    it('Elemental Trade: two Specialty Crafting with their preselected specialties', () => {
        const ch = select({ ...fighter(), level: 1 }, 'Elemental Trade', 'ancestry', 1);
        const granted = ch.feats.filter(f => f.featId === 'specialty-crafting');
        expect(granted.map(f => f.choiceMap)).toEqual([{ specialtyCrafting: 'stonemasonry' }, { specialtyCrafting: 'blacksmithing' }]);
    });

    it('Ancestral Paragon: the chosen level-1 ancestry feat is added and removed with the source feat', () => {
        const paragon = byName('Ancestral Paragon');
        const pick = byName('Natural Ambition');
        const ch = select({ ...fighter(), level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id }, 'Ancestral Paragon', 'general', 3,
            { [`${paragon.id}_ancestralParagon_0`]: pick.id });
        expect(ch.feats).toContainEqual(expect.objectContaining({ featId: pick.id, source: 'bonus', grantedBy: paragon.id }));
        // Replacing Ancestral Paragon in its slot drops the granted feat
        const replaced = select(ch, 'Fleet', 'general', 3);
        expect(replaced.feats.some(f => f.featId === pick.id)).toBe(false);
    });

    // Duelist Dedication: "You gain the Quick Draw feat" (GrantItem nel JSON): la concessione è corretta, e il talento
    // concesso è un 'bonus' legato alla dedizione, non occupa uno slot a scelta e sparisce con la dedizione.
    it('Duelist Dedication: grants Quick Draw as a bonus feat (no slot) removed with the dedication', () => {
        const ded = byName('Duelist Dedication');
        const quickDraw = byName('Quick Draw');
        const pick = (c: Character, f: typeof ded) => applyFeatSelection(c, { feat: f, source: 'general', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(f) }, 0)!;
        const ch = pick({ ...fighter(), level: 2 }, ded);
        const granted = ch.feats.filter(f => f.featId === (quickDraw.rawId || quickDraw.id) || f.featId === quickDraw.id);
        expect(granted).toHaveLength(1);
        expect(granted[0]).toMatchObject({ source: 'bonus', grantedBy: ded.id });
        expect(ch.feats.filter(f => f.source === 'general')).toHaveLength(1);
        const replaced = pick(ch, byName('Fleet'));
        expect(replaced.feats.some(f => f.featId === (quickDraw.rawId || quickDraw.id) || f.featId === quickDraw.id)).toBe(false);
    });

    it('an unanswered dynamic grant stores nothing', () => {
        const ch = select({ ...fighter(), level: 3 }, 'Ancestral Paragon', 'general', 3);
        expect(chosenFeats(ch.feats).some(f => /[{}]/.test(f.featId) || f.source === 'bonus')).toBe(false);
    });
});

describe('applyFeatSelection: repeatable feat choices', () => {
    it('keeps each Skill Mastery pick and its granted feat when adding or changing a later pick', () => {
        const mastery = feat('Skill Mastery');
        const selectMastery = (ch: Character, level: number, child: string) => applyFeatSelection(ch, {
            feat: mastery, source: 'class', slotType: 'archetype', level,
            choices: { [`${mastery.id}_skillMastery_0`]: feat(child).id },
            grantedItems: parseGrantedItems(mastery),
        }, 0)!;
        const first = selectMastery({ ...fighter(), level: 20 }, 12, 'Unusual Treatment');
        const both = selectMastery(first, 20, 'Shameless Request');
        const picks = (ch: Character) => ch.feats.filter(f => f.featId === mastery.id || f.featId === mastery.rawId);
        const grants = (ch: Character) => ch.feats.filter(f => f.grantedBy === mastery.id).map(f => `${f.level}:${f.featId}`).sort();
        expect(picks(both).map(f => f.level)).toEqual([12, 20]);
        expect(grants(both)).toEqual(['12:unusual-treatment', '20:shameless-request']);
        expect(grants(first)).toEqual(['12:unusual-treatment']);

        const changed = selectMastery(both, 20, 'Bon Mot');
        expect(picks(changed)).toHaveLength(2);
        expect(grants(changed)).toEqual(['12:unusual-treatment', '20:bon-mot']);
        const replaced = applyFeatSelection(changed, { feat: feat('Fleet'), source: 'class', slotType: 'archetype', level: 12 }, 0)!;
        expect(grants(replaced)).toEqual(['20:bon-mot']);
        expect(grants(both)).toEqual(['12:unusual-treatment', '20:shameless-request']);
    });
});

describe('applyFeatSelection: spell choices in knownSpells', () => {
    it('does not mutate the input array and ignores non-spell choice values', () => {
        const ch = fighter();
        ch.spellcasting = { tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: ['shield'] } as Character['spellcasting'];
        const before = ch.spellcasting!.knownSpells;
        const out = applyFeatSelection(ch, {
            feat: feat('Double Slice'), source: 'class', slotType: 'class', level: 1,
            choices: { a: 'not-a-spell-value', b: 'athletics' },
        }, 0)!;
        expect(before).toEqual(['shield']);
        expect(ch.spellcasting!.knownSpells).toBe(before);
        expect(out.spellcasting!.knownSpells).toEqual(['shield']);
        expect(out.spellcasting!.knownSpells).not.toBe(before);
    });
});
