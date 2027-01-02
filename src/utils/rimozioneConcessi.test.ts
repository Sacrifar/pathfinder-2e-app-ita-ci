import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getClassIdByName } from '../data/classMetadata';
import { getBackgrounds, getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { getAlchemicalCraftingFormulaChoices, confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions } from './alchemicalCraftingFormulas';
import { applyFeatSelection, clearFeatSlotType, openedFeatTarget } from './featSelection';
import { removeFeat as removeFromPicker } from './featActions';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { ensureBackgroundItemFeats } from './backgroundItemFeats';
import { isArchetypeDedication, migrateFeatIds, removeDedicationAndArchetypeFeats } from './archetypeDedication';
import { removeExtraFeatSlot } from './customSlotRemoval';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatSlotRows } from './featSlotRows';
import { getCharacterActions, isOwnedClassFeatAction } from './characterActions';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getRequiredDedications } from './dedicationRequirements';
import { summarizeClearSlot } from './clearFeatSlotConfirm';
import { applyBackgroundSelection, applyClassSelection } from './characterSelections';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';

/* Banco di certificazione, difetto 1: togliere un talento porta via SOLO ciò che concedeva quella copia. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

type Slot = 'ancestry' | 'class' | 'skill' | 'general' | 'archetype';
const def = (slug: string) => getFeatById(slug)!;
const slugOf = (f: CharacterFeat) => def(f.featId)?.id ?? f.featId;

const rogue = (): Character => {
    const empty = createEmptyCharacter();
    return recalculateCharacter({
        ...empty, classId: getClassIdByName('Rogue'), ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 20,
        variantRules: { ...empty.variantRules, freeArchetype: true },
    } as Character);
};

// Un posto Custom resta dopo i posti ordinari anche se questi sono vuoti.
const extraIndex = (c: Character, type: Slot, level: number) =>
    getFeatSlotRows(c, level).find(r => r.slot.type === type && r.slot.custom)?.slotIndex ?? 0;

/** Come il selettore dei talenti della scheda */
const take = (c: Character, slug: string, slotType: Slot, level: number, choices?: Record<string, string>,
    more: { slotIndex?: number; customSlot?: boolean } = {}): Character => {
    const feat = def(slug);
    const source = slotType === 'archetype' ? 'class' : slotType;
    const slotIndex = more.slotIndex ?? (more.customSlot ? extraIndex(c, slotType, level) : 0);
    return applyFeatSelection(c, { feat, source, slotType, level, choices, grantedItems: parseGrantedItems(feat), customSlot: more.customSlot }, slotIndex)!;
};

/** Sceglie la Sapienza della copia di Additional Lore concessa da `granter` (casella del piano) */
const lore = (c: Character, granter: string, value: string): Character => setFeatPlanChoice(c,
    c.feats.findIndex(f => slugOf(f) === 'additional-lore' && f.grantedBy === granter && !f.choices?.[0]), 'lore', value);

/** Come «Rimuovi» sulla riga `index` della scheda (CharacterSheetPage.handleRemoveFeat) */
const remove = (c: Character, index: number): Character => {
    const target = openedFeatTarget(c, index)!;
    return removeFromPicker(c, {
        entryIndex: index, selectionType: target.pickerType ?? null, selectionLevel: target.level, selectionSlotIndex: target.slotIndex,
    }, slugOf(c.feats[index])) ?? c;
};
const removeFeat = (c: Character, slug: string, level?: number): Character =>
    remove(c, c.feats.findIndex(f => slugOf(f) === slug && f.source !== 'bonus' && (level === undefined || f.level === level)));

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
const lowerAndRaise = (c: Character, op: (low: Character) => Character) =>
    recalculateCharacter({ ...op(recalculateCharacter({ ...c, level: 5 })), level: 20 });

/** Copie di un talento concesso: «scelta@concedente», in ordine alfabetico */
const given = (c: Character, slug: string) => c.feats.filter(f => slugOf(f) === slug)
    .map(f => `${f.choices?.[0] ?? '-'}@${f.grantedBy ?? f.source}`).sort();
const lores = (c: Character) => given(c, 'additional-lore');
const ranks = (c: Character) => Object.fromEntries(c.skills.filter(s => s.proficiency !== 'untrained' && /lore/i.test(s.name)).map(s => [s.name, s.proficiency]));

const ALDORI = 'aldori-duelist-dedication';
const SCION = 'chelaxian-scion-dedication';
const AGT = 'advanced-general-training';

describe('concessioni concorrenti e Dedizioni attive', () => {
    const active = (c: Character, id: string, level = c.level) => getEffectiveFeats({ ...c, level }).filter(f => slugOf(f) === id);
    const entry = (featId: string, level = 8): CharacterFeat => ({ featId, level, slotType: 'class', source: 'class' });

    it('Pirate Dedication usa una sola risposta anche cambiando fonte e riaprendo', () => {
        const pirate = 'pirate-dedication', corsair = 'gray-corsair-training';
        const fighter = applyClassSelection(rogue(), getClassIdByName('Fighter')!);
        const manual = (c: Character) => take(c, pirate, 'class', 8);
        const grant = (c: Character) => take(c, corsair, 'archetype', 6);
        const base = take(fighter, 'steel-falcon-dedication', 'archetype', 2);
        const check = (c: Character, level: number, answers = ['Abyssal', 'Abyssal']) => {
            expect(active(c, pirate)).toHaveLength(1);
            expect(active(c, 'additional-lore').filter(f => f.grantedBy === pirate))
                .toMatchObject([{ level, choices: ['Abyssal'] }]);
            expect(ranks(c)['Abyssal Lore']).toBe('legendary');
            const questions = c.feats.flatMap((f, index) => f.grantedBy === pirate
                ? getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }, index) : []);
            expect(questions.map(q => q.value).sort()).toEqual(answers);
        };
        const laterFirst = grant(lore(manual(base), pirate, 'Abyssal'));
        for (const c of [laterFirst, manual(lore(grant(base), pirate, 'Abyssal'))]) {
            check(c, 6);
            expect(ranks(recalculateCharacter({ ...c, level: 6 }))['Abyssal Lore']).toBe('expert');
            const low = recalculateCharacter({ ...reopen(c), level: 5 });
            expect(active(low, pirate)).toHaveLength(0);
            const back = recalculateCharacter({ ...reopen(low), level: 20 });
            check(back, 6);
            const disabled = recalculateCharacter({ ...back, variantRules: { ...back.variantRules, freeArchetype: false } });
            check(disabled, 8);
            check(recalculateCharacter({ ...reopen(disabled), variantRules: back.variantRules }), 6);
            const without = reopen(removeFeat(back, corsair));
            check(without, 8, ['Abyssal']);
            check(reopen(grant(without)), 6);
        }
        const both = manual(lore(grant(base), pirate, 'Abyssal'));
        const saved = reopen({ ...both, feats: [...both.feats.filter(f => f.grantedBy !== pirate || f.level !== 8), { featId: def('additional-lore').rawId!, level: 8,
            slotType: 'class', source: 'bonus', grantedBy: pirate, choices: ['Mining'] }] });
        check(saved, 6, ['Abyssal', 'Mining']);
        expect(ranks(saved)['Mining Lore']).toBeUndefined();
        const parked = reopen({ ...saved, variantRules: { ...saved.variantRules, freeArchetype: false } });
        expect(active(parked, 'additional-lore')).toMatchObject([{ level: 8, choices: ['Mining'] }]);
        expect(ranks(parked)['Abyssal Lore']).toBeUndefined();
        check(recalculateCharacter({ ...parked, variantRules: saved.variantRules }), 6, ['Abyssal', 'Mining']);
        expect(ranks(removeFeat(saved, corsair))['Mining Lore']).toBe('legendary');
    });

    it('Multitalented eredita la risposta della Dedizione successiva e quella della nipote', () => {
        const fighter = applyClassSelection(rogue(), getClassIdByName('Fighter')!);
        const ded = 'rogue-dedication';
        const chosen = lore(take(fighter, ded, 'class', 12, { skillFeat: 'additional-lore' }), ded, 'Mining');
        const both = take(chosen, 'multitalented', 'ancestry', 9, { multitalented: def(ded).rawId! });
        for (const c of [both, reopen(both)]) {
            expect(active(c, ded)).toMatchObject([{ level: 9 }]);
            expect(active(c, ded)[0].choiceMap?.skillFeat).toBe('additional-lore');
            expect(active(c, 'additional-lore')).toMatchObject([{ level: 9, choices: ['Mining'] }]);
            expect(ranks(c)['Mining Lore']).toBe('legendary');
            expect(c.feats.filter(f => f.grantedBy === ded).sort((a, b) => a.level - b.level))
                .toMatchObject([{ level: 9, choices: ['Mining'] }, { level: 12, choices: ['Mining'] }]);
            const back = reopen(removeFeat(c, 'multitalented'));
            expect(active(back, 'additional-lore')).toMatchObject([{ level: 12, choices: ['Mining'] }]);
            expect(ranks(back)['Mining Lore']).toBe('legendary');
        }
    });

    it('Keep up the Good Fight di Knight Vigilant appare una volta fra reazioni e azioni di classe', () => {
        const id = 'xdv75qkv5TOFlHmM', slug = 'keep-up-the-good-fight';
        const knight = (c: Character) => take(c, 'knight-vigilant-dedication', 'class', 2);
        const actions = (c: Character) => getCharacterActions(c, 'en').filter(a => a.id === 'feat-' + slug);
        const check = (c: Character) => {
            expect(actions(c)).toMatchObject([{ cost: 'reaction', name: def(id).name, description: expect.stringContaining('once per hour') }]);
            expect(isOwnedClassFeatAction(c, def(id).name)).toBe(true);
            expect(def(id).frequency).toEqual({ max: 1, per: 'PT1H' });
        };
        for (const c of [take(knight(rogue()), id, 'class', 14), reopen(knight({ ...rogue(), feats: [entry(slug, 14)] }))]) {
            check(c);
            const low = recalculateCharacter({ ...c, level: 13 });
            expect(actions(low)).toEqual([]);
            check(reopen(recalculateCharacter({ ...low, level: 14 })));
            const off = take(c, 'wizard-dedication', 'class', 2);
            expect(actions(off)).toEqual([]);
            check(knight(reopen(off)));
        }
        const guardian = reopen({ ...rogue(), classId: getClassIdByName('Guardian')!, feats: [entry(slug, 14)] });
        expect(actions(guardian)).toMatchObject([{ cost: 'reaction', name: def('DYayudEG8sZRB3Ot').name, traits: ['guardian'] }]);
        expect(isOwnedClassFeatAction(guardian, def('DYayudEG8sZRB3Ot').name)).toBe(true);
    });

    it('Battle Creed ritira le figlie della Dedizione sostituita al 2°', () => {
        const base = recalculateCharacter({ ...rogue(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest' });
        const change = (c: Character, classSpecializationId: string) => recalculateCharacter({ ...c, classSpecializationId });
        for (const name of ['viking-dedication', 'ulfen-guard-dedication', 'mummy-dedication']) {
            const taken = take(base, name, 'class', 2);
            for (const c of [taken, reopen(taken)]) {
                expect(c.feats.some(f => f.grantedBy === name)).toBe(true);
                const next = change(c, 'doctrine_battle_creed');
                const back = change(reopen(next), 'doctrine_warpriest');
                const raised = recalculateCharacter({ ...reopen(recalculateCharacter({ ...next, level: 1 })), level: 20 });
                const legacy = reopen({ ...next, feats: [...next.feats, ...c.feats.filter(f => f.grantedBy === name)] });
                for (const sheet of [next, back, raised, legacy]) {
                    expect(sheet.feats.filter(f => f.grantedBy === name)).toEqual([]);
                    expect(active(sheet, 'additional-lore')).toHaveLength(0);
                }
                expect(active(next, 'toughness')).toMatchObject([{ grantedBy: 'battle-harbinger-dedication' }]);
                expect(active(back, 'toughness')).toEqual([]);
                expect(take(back, name, 'class', 2).feats.some(f => f.grantedBy === name)).toBe(true);
            }
        }
    });

    it('Battle Creed mantiene Warfare di un’altra fonte e una Sapienza manuale', () => {
        const base = recalculateCharacter({ ...rogue(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest' });
        const viking = (c: Character) => take(c, 'viking-dedication', 'class', 2);
        const other = (c: Character) => take(take(c, 'ulfen-guard-dedication', 'archetype', 4), 'additional-lore', 'skill', 6, { lore: 'Mining' });
        for (const c of [other(viking(base)), viking(other(base))]) {
            const next = reopen(recalculateCharacter({ ...c, classSpecializationId: 'doctrine_battle_creed' }));
            expect(lores(next)).toEqual(['Mining@skill', 'Warfare@ulfen-guard-dedication']);
            expect(ranks(next)).toMatchObject({ 'Mining Lore': 'legendary', 'Warfare Lore': 'legendary' });
        }
    });

    it('1 Slither copre Contortionist anche se la Dedizione torna più tardi', () => {
        const base = take(take(rogue(), 'acrobat-dedication', 'archetype', 2), 'contortionist', 'archetype', 4);
        const slither = (c: Character) => take(c, 'slither', 'ancestry', 5);
        const swap = (c: Character) => take(c, 'wizard-dedication', 'archetype', 2);
        for (const c of [swap(slither(base)), slither(swap(base)), recalculateCharacter({ ...slither(base),
            variantRules: { ...base.variantRules, freeArchetype: false } })]) {
            expect(active(c, 'quick-squeeze', 4)).toHaveLength(0);
            expect(active(c, 'quick-squeeze', 5)).toHaveLength(1);
            const back = reopen(take(c, 'acrobat-dedication', 'class', 12));
            for (const level of [20, 11, 5, 12]) expect(active(back, 'quick-squeeze', level)).toHaveLength(1);
        }
        // A saved ChoiceSet can give the same feat as a fixed GrantItem.
        const fighter = applyClassSelection(rogue(), getClassIdByName('Fighter')!);
        const first = take(take(fighter, 'acrobat-dedication', 'archetype', 2), 'contortionist', 'archetype', 4);
        const chosen = take(first, 'rogue-dedication', 'class', 6, { skillFeat: def('quick-squeeze').rawId! });
        const without = swap(chosen);
        expect(active(without, 'quick-squeeze', 6)).toMatchObject([{ grantedBy: 'rogue-dedication', level: 6 }]);
        expect(active(reopen(without), 'quick-squeeze', 5)).toHaveLength(0);
    });

    it('2 Sapienza fissa dal primo livello anche con una copia manuale successiva', () => {
        const dragon = (c: Character) => take(c, 'dragon-lore', 'ancestry', 5);
        const acolyte = (c: Character) => take(c, 'draconic-acolyte-dedication', 'class', 2);
        for (const c of [acolyte(dragon(rogue())), dragon(acolyte(rogue()))]) {
            for (const sheet of [c, reopen(c)]) {
                expect(active(sheet, 'additional-lore', 3)).toMatchObject([{ level: 2, choices: ['Dragon'] }]);
                expect(active(sheet, 'additional-lore', 20)).toMatchObject([{ level: 2, choices: ['Dragon'] }]);
                expect(active(removeFeat(sheet, 'draconic-acolyte-dedication'), 'additional-lore')).toMatchObject([{ level: 5, choices: ['Dragon'] }]);
                expect(recalculateCharacter({ ...sheet, level: 3 }).skills.some(s => /dragon/i.test(s.name) && s.proficiency === 'expert')).toBe(true);
            }
        }
        const manual = take(rogue(), 'additional-lore', 'skill', 12, { lore: 'Hobgoblin' });
        const c = reopen(take(manual, 'hobgoblin-lore', 'ancestry', 1));
        expect(active(c, 'additional-lore', 3)).toHaveLength(1);
        expect(c.feats).toContainEqual(expect.objectContaining({ source: 'skill', level: 12, choices: ['Hobgoblin'] }));
        const viking = (x: Character) => take(x, 'viking-dedication', 'class', 2);
        for (const id of ['ulfen-guard-dedication', 'war-mage-dedication', 'golden-legionnaire-dedication']) {
            const high = (x: Character) => take(x, id, 'class', 14);
            for (const sheet of [viking(high(rogue())), high(viking(rogue()))]) {
                const back = reopen(sheet);
                for (const level of [20, 3, 14]) {
                    expect(active(back, 'additional-lore', level).map(f => f.choices?.[0]).sort(), id).toEqual(['Sailing', 'Warfare']);
                }
                expect(active(removeFeat(back, 'viking-dedication'), 'additional-lore'), id)
                    .toMatchObject([{ level: 14, choices: ['Warfare'] }]);
            }
        }
    });

    it('3 togliere Elven Lore non duplica la Sapienza di Paragon', () => {
        const base = take(rogue(), 'ancestral-paragon', 'general', 3, { ancestralParagon: 'dwarven-lore' });
        const c = take(take(base, 'dwarven-lore', 'ancestry', 5), 'elven-lore', 'ancestry', 9);
        const next = removeFeat(c, 'elven-lore');
        expect(lores(next)).toEqual(['Dwarf@dwarven-lore', 'Dwarf@dwarven-lore']);
        expect(active(reopen(next), 'additional-lore')).toMatchObject([{ level: 3 }]);
    });

    it('4 la dottrina cede lo scudo al Vichingo nello stesso ricalcolo', () => {
        const cleric = recalculateCharacter({ ...rogue(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest' });
        const c = take(take(cleric, 'viking-dedication', 'archetype', 2), 'viking-weapon-familiarity', 'class', 4);
        for (const classSpecializationId of ['doctrine_cloistered', 'doctrine_battle_creed']) {
            const next = recalculateCharacter({ ...c, classSpecializationId });
            expect(active(next, 'shield-block')).toMatchObject([{ level: 4, grantedBy: 'viking-weapon-familiarity' }]);
            expect(active(reopen(next), 'shield-block', 3)).toHaveLength(0);
        }
    });

    it('5 Divine Healing lascia il Monaco con un punto anche al riposo', () => {
        const monk = { ...rogue(), classId: getClassIdByName('Monk')!, feats: [entry('qi-spells', 1)] };
        const c = take(take(monk, 'knight-vigilant-dedication', 'class', 2), 'divine-healing', 'class', 8);
        expect(calculateMaxFocusPoints(c)).toBe(2);
        const next = take(c, 'wizard-dedication', 'class', 2);
        expect(calculateMaxFocusPoints(next)).toBe(1);
        expect(c.spellcasting?.focusSpells).toContain('zNN9212H2FGfM7VS');
        expect(next.spellcasting?.focusSpells).not.toContain('zNN9212H2FGfM7VS');
        expect(calculateMaxFocusPoints(take(reopen(next), 'knight-vigilant-dedication', 'class', 2))).toBe(2);
    });

    it('il cambio di dottrina conserva la risposta di Captivator e applica Robustezza una sola volta', () => {
        const base = { ...rogue(), level: 8, classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest' };
        const doctrine = (c: Character, classSpecializationId: string) => reopen(recalculateCharacter({ ...c, classSpecializationId }));
        const manual = { ...entry('battle-harbinger-dedication', 4), slotType: 'archetype' as const };
        const fear = { ...entry('basic-captivator-spellcasting', 2), choices: ['fear'] };
        const alone = recalculateCharacter({ ...base, feats: [fear, manual] });
        expect(alone.spellcasting?.innateSpells ?? []).toHaveLength(0);
        const enabled = recalculateCharacter({ ...alone, feats: [...alone.feats, entry('captivator-dedication', 6)] });
        expect(enabled.spellcasting?.innateSpells).toMatchObject([{ uses: 1, maxUses: 1 }]);
        const off = doctrine(enabled, 'doctrine_battle_creed');
        expect(off.spellcasting?.innateSpells).toHaveLength(0);
        const back = doctrine(off, 'doctrine_warpriest');
        expect(active(back, 'basic-captivator-spellcasting')).toMatchObject([{ choices: ['fear'] }]);
        expect(back.spellcasting?.innateSpells).toMatchObject([{ uses: 1, maxUses: 1 }]);

        const both = recalculateCharacter({ ...base, feats: [entry('toughness', 2), manual] });
        const changed = doctrine(both, 'doctrine_battle_creed');
        expect(active(changed, 'toughness')).toMatchObject([{ grantedBy: 'battle-harbinger-dedication' }]);
        expect(changed.hitPoints.max).toBe(both.hitPoints.max);
        expect(doctrine(changed, 'doctrine_warpriest').hitPoints.max).toBe(both.hitPoints.max);
    });

    it('6 ogni Dedizione richiesta esiste, Signifer richiede Preferment', () => {
        const names = new Set(getFeats().map(f => f.name.toLowerCase()));
        expect(getFeats().filter(f => f.traits.includes('archetype')).flatMap(f => getRequiredDedications(f)).filter(n => !names.has(n.toLowerCase()))).toEqual([]);
        expect(def('signifer-armor-expertise').prerequisites).toEqual(['Hellknight Signifer Preferment']);
        const c = { ...rogue(), feats: [entry('signifer-armor-expertise')] };
        expect(getUnmetDedicationFeats(c)[0].missing).toEqual(['Hellknight Dedication']);
    });

    it('7 una Dedizione concessa non si regge su una fonte spenta', () => {
        const base = take(take(rogue(), 'steel-falcon-dedication', 'class', 2), 'gray-corsair-training', 'class', 6);
        const c = take(base, 'walk-the-plank', 'class', 8);
        expect(active(c, 'walk-the-plank')).toHaveLength(1);
        const next = take(c, 'wizard-dedication', 'class', 2);
        expect(active(next, 'walk-the-plank')).toHaveLength(0);
        expect(active(take(reopen(next), 'steel-falcon-dedication', 'class', 2), 'walk-the-plank')).toHaveLength(1);
    });

    it('8 nove requisiti in minuscolo mostrano il nome del catalogo', () => {
        const feats = getFeats().filter(f => f.prerequisites.includes('stalwart defender dedication')).map(f => entry(f.rawId!));
        expect(feats).toHaveLength(9);
        const c = { ...rogue(), feats };
        expect(getEffectiveFeats(c)).toEqual([]);
        expect(getUnmetDedicationFeats(c).map(u => u.missing)).toEqual(feats.map(() => ['Stalwart Defender Dedication']));
    });

    it('9 cartella, catena, alternativa abbreviata e offerte aggiuntive', () => {
        for (const [id, dedication] of [['advanced-maneuver', 'fighter'], ['expert-wizard-spellcasting', 'wizard'],
            ['expert-wizard-spellcasting', 'spellshot'], ['tragic-lament', 'celebrity'], ['tragic-lament', 'dandy'],
            ['shadow-illusion', 'shadowcaster'], ['lead-the-pack', 'undead-master']]) {
            const c = { ...rogue(), feats: [entry(id)] };
            expect(active(c, id), id).toHaveLength(0);
            expect(getUnmetDedicationFeats(c), id).toHaveLength(1);
            const valid = take(c, dedication + '-dedication', 'class', 2);
            expect(active(reopen(valid), id), id).toHaveLength(1);
        }
    });

    it('10 il posto generale non aggira la Dedizione', () => {
        const c = take(rogue(), 'dueling-acumen', 'general', 7);
        expect(active(c, 'dueling-acumen')).toHaveLength(0);
        expect(getUnmetDedicationFeats(reopen(c))[0].missing).toEqual(['Aldori Duelist Dedication']);
    });

    it('11 il Guardiano conserva la propria versione e segnala nuovi slug doppi', () => {
        const seen = new Set<string>();
        const duplicates = getFeats().filter(f => {
            if (seen.has(f.id)) return true;
            seen.add(f.id);
            return false;
        });
        expect(duplicates.map(f => f.id)).toEqual(['keep-up-the-good-fight']);
        const guardian = { ...rogue(), classId: getClassIdByName('Guardian')! };
        for (const id of ['DYayudEG8sZRB3Ot', 'keep-up-the-good-fight']) {
            const c = reopen({ ...guardian, feats: [entry(id, 20)] });
            expect(active(c, 'keep-up-the-good-fight')).toMatchObject([{ featId: 'DYayudEG8sZRB3Ot' }]);
        }
        for (const id of ['xdv75qkv5TOFlHmM', 'keep-up-the-good-fight']) {
            const c = reopen({ ...guardian, feats: [{ ...entry(id), slotType: 'archetype' }] });
            expect(getUnmetDedicationFeats(c)[0].feat.featId).toBe('xdv75qkv5TOFlHmM');
        }
    });
});

describe('concessioni del piano completo', () => {
    const active = (c: Character, id: string, level: number) => getEffectiveFeats({ ...c, level }).filter(f => slugOf(f) === id);
    const wizard = () => applyClassSelection(rogue(), getClassIdByName('Wizard')!);
    it('Paragon concede anche la figlia, ripara i salvataggi e cambia tutta la catena', () => {
        const c = take(rogue(), 'ancestral-paragon', 'general', 3, { ancestralParagon: def('dwarven-lore').rawId! });
        const old = { ...c, feats: c.feats.filter(f => slugOf(f) !== 'additional-lore') };
        for (const start of [c, reopen(old), reopen(reopen(c))]) {
            expect(lores(start)).toEqual(['Dwarf@dwarven-lore']);
            expect(active(start, 'additional-lore', 2)).toHaveLength(0);
            expect(active(start, 'additional-lore', 3)).toHaveLength(1);
            const changed = setFeatPlanChoice(start, start.feats.findIndex(f => slugOf(f) === 'ancestral-paragon'), 'ancestralParagon', 'water-nagaji');
            expect(lores(changed)).toEqual([]);
            expect(given(changed, 'breath-control')).toEqual(['-@water-nagaji']);
            expect(given(clearFeatSlotType(changed, 'general')!, 'breath-control')).toEqual([]);
        }
    });
    it('cambio di classe e seconda classe restituiscono Parare con lo Scudo al Vichingo', () => {
        const fighter = getClassIdByName('Fighter')!;
        const base = rogue();
        for (const start of [applyClassSelection(base, fighter), recalculateCharacter({ ...base, secondaryClassId: fighter,
            variantRules: { ...base.variantRules, dualClass: true } })]) {
            const c = take(take(start, 'viking-dedication', 'class', 2), 'viking-weapon-familiarity', 'class', 4);
            expect(active(c, 'shield-block', 1)).toHaveLength(1);
            const next = c.classId === fighter ? applyClassSelection(c, base.classId!)
                : recalculateCharacter({ ...c, secondaryClassId: getClassIdByName('Wizard')! });
            expect(active(next, 'shield-block', 3)).toHaveLength(0);
            expect(active(next, 'shield-block', 4)).toMatchObject([{ grantedBy: 'viking-weapon-familiarity' }]);
        }
    });
    it('spegnere la seconda classe lascia attiva la concessione del Vichingo', () => {
        const base = rogue();
        const dual = recalculateCharacter({ ...base, secondaryClassId: getClassIdByName('Fighter'),
            variantRules: { ...base.variantRules, dualClass: true } });
        const c = take(take(dual, 'viking-dedication', 'class', 2), 'viking-weapon-familiarity', 'class', 4);
        const off = recalculateCharacter({ ...c, variantRules: base.variantRules });
        expect(active(off, 'shield-block', 4)).toMatchObject([{ grantedBy: 'viking-weapon-familiarity' }]);
        const back = recalculateCharacter({ ...off, variantRules: dual.variantRules });
        expect(active(back, 'shield-block', 1)).toHaveLength(1);
        expect(active(back, 'shield-block', 4)).toHaveLength(1);
    });
    it('la stessa materia segue la prima fonte anche se Paragon arriva per ultimo', () => {
        const later = take(rogue(), 'dwarven-lore', 'ancestry', 5);
        const c = take(later, 'ancestral-paragon', 'general', 3, { ancestralParagon: 'dwarven-lore' });
        expect(active(c, 'additional-lore', 3)).toHaveLength(1);
        expect(lores(reopen(c))).toEqual(['Dwarf@dwarven-lore', 'Dwarf@dwarven-lore']);
        expect(active(reopen(c), 'additional-lore', 20)).toMatchObject([{ level: 3 }]);
        expect(active(removeFeat(c, 'ancestral-paragon'), 'additional-lore', 5)).toHaveLength(1);
    });
    it('il background lascia Alchemical Crafting alla Dedizione in entrambi gli ordini', () => {
        const bg = (c: Character, name: string) => applyBackgroundSelection(c, getBackgrounds().find(b => b.name === name)!.id, undefined, undefined)!;
        const tinker = (c: Character) => bg(c, 'Alkenstar Tinker');
        const herbs = (c: Character) => take(c, 'herbalist-dedication', 'class', 4);
        for (const start of [herbs(tinker(rogue())), tinker(herbs(rogue()))]) {
            const next = bg(reopen(start), 'Acrobat');
            expect(active(next, 'alchemical-crafting', 3)).toHaveLength(0);
            expect(active(next, 'alchemical-crafting', 4)).toMatchObject([{ grantedBy: 'herbalist-dedication' }]);
            expect(given(removeFeat(next, 'herbalist-dedication'), 'alchemical-crafting')).toEqual([]);
        }
    });
    it('Multitalented tolto o Dedizione sostituita sospende Diverse Weapon Expert fino alla nuova Dedizione', () => {
        const prof = (c: Character) => c.weaponProficiencies.find(p => p.category === 'martial')?.proficiency;
        const base = wizard();
        for (const manual of [true, false]) {
            const first = manual ? take(base, 'fighter-dedication', 'class', 2)
                : take(base, 'multitalented', 'ancestry', 9, { multitalented: 'fighter-dedication' });
            const c = take(first, 'diverse-weapon-expert', 'class', 12);
            expect(prof(c)).toBe('expert');
            const after = reopen(manual ? take(c, 'fleet', 'class', 2) : removeFeat(c, 'multitalented'));
            expect(getUnmetDedicationFeats(after).map(u => slugOf(u.feat))).toContain('diverse-weapon-expert');
            expect(prof(after)).toBe(prof(base));
            const later = take(after, 'fighter-dedication', 'class', 16);
            expect(active(later, 'diverse-weapon-expert', 15)).toHaveLength(0);
            expect(getUnmetDedicationFeats({ ...later, level: 15 }).map(u => slugOf(u.feat))).toContain('diverse-weapon-expert');
            expect(getUnmetDedicationFeats(later)).toEqual([]);
            expect(prof(recalculateCharacter({ ...later, level: 15 }))).not.toBe('expert');
            expect(prof(later)).toBe('expert');
        }
    });
    it('Skill Mastery sospende anche il talento scelto e conserva le risposte', () => {
        const initial = take(wizard(), 'multitalented', 'ancestry', 9, { multitalented: 'rogue-dedication' });
        const c = take(initial, 'skill-mastery', 'class', 10, { skillMaster: 'Arcana', skillExpert: 'Nature', skillMastery: 'battle-medicine' });
        const changed = setFeatPlanChoice(c, c.feats.findIndex(f => slugOf(f) === 'multitalented'), 'multitalented', 'fighter-dedication');
        expect(active(changed, 'battle-medicine', 20)).toHaveLength(0);
        expect(active(changed, 'skill-mastery', 20)).toHaveLength(0);
        const restored = take(reopen(changed), 'investigator-dedication', 'class', 2);
        expect(given(restored, 'skill-mastery')).toEqual(given(c, 'skill-mastery'));
        expect(active(restored, 'battle-medicine', 20)).toHaveLength(1);
    });
    it.each([
        ['gildedsoul', 'society', 'courtly-graces'],
        ["stonemason's-eye", 'crafting', 'specialty-crafting'],
        ['raging-intimidation', 'intimidation', 'intimidating-glare'],
        ['student-of-water', 'athletics', 'underwater-marauder'],
    ])('%s segue un aumento aggiunto e tolto dopo la presa', (parent, skill, child) => {
        const before = take(rogue(), parent, 'skill', 1);
        expect(given(before, child)).toEqual([]);
        const later = recalculateCharacter({ ...before, level: 2, skillIncreases: { 7: skill } });
        expect(active(later, child, 7)).toHaveLength(1);
        expect(active(later, child, 6)).toHaveLength(0);
        expect(given(recalculateCharacter({ ...reopen(later), skillIncreases: {} }), child)).toEqual([]);
    });
    it('Automatic Knowledge senza risposta segue Enigma’s Knowledge', () => {
        const bard = take(rogue(), 'bard-dedication', 'class', 2);
        const parent = "enigma's-knowledge";
        const c = take(take(bard, parent, 'class', 6), "advanced-muse's-whispers", 'class', 14, { advancedMusesWhispers: parent });
        const after = removeFeat(reopen(c), parent);
        expect(active(after, 'automatic-knowledge', 14)).toMatchObject([{ grantedBy: parent, level: 14 }]);
    });
    it('Woodworker fissa woodworking anche sostituendo una risposta diversa', () => {
        const c = take(rogue(), 'specialty-crafting', 'skill', 3, { specialtyCrafting: 'pottery' });
        const next = take(c, 'woodworker', 'skill', 3);
        expect(given(next, 'specialty-crafting')).toEqual(['woodworking@woodworker']);
        const index = next.feats.findIndex(f => slugOf(f) === 'specialty-crafting');
        expect(getFeatPlanChoices(next, { language: 'it', t: k => k, getName: e => e.nameIt || e.name }, index)).toEqual([]);
    });
    it('tutte le Additional Lore con materia indicata nella descrizione nascono complete', () => {
        const base = rogue();
        let count = 0;
        for (const f of getFeats()) {
            const name = f.description.match(/Additional Lore\]? (?:general |skill )?feat for ([A-Z][a-zA-Z ]+) Lore[.;]/)?.[1];
            const expected = f.id === 'heroic-scion-dedication' ? ['Incarnation']
                : f.id === 'viking-dedication' ? ['Sailing', 'Warfare']
                : f.id === 'hellbreaker-dedication' ? ['Devil', 'Hellknight'] : name ? [name] : [];
            if (!expected.length) continue;
            count++;
            const c = take(base, f.id, 'class', 1);
            expect.soft(lores(c), f.id).toEqual(expected.map(s => s + '@' + f.id));
            expect.soft(ranks(c), f.id).toEqual(Object.fromEntries(expected.map(s => [s + ' Lore', 'legendary'])));
            c.feats.forEach((entry, i) => {
                if (slugOf(entry) === 'additional-lore') {
                    expect.soft(getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.nameIt || e.name }, i), f.id).toEqual([]);
                }
            });
        }
        expect(count).toBe(56);
    }, 30000);
    // La risposta già data a una Sapienza concessa resta (docs/report/fix-abilita-divinita-dedizioni.md, «Schede salvate»): si compila solo la vuota.
    const changelingWith = (answer: string) => {
        const c = take(rogue(), 'changeling-lore', 'skill', 1);
        return reopen({ ...c, feats: c.feats.map(f => slugOf(f) === 'additional-lore'
            ? { ...f, choices: [answer], choiceMap: { lore: answer } } : f) });
    };
    const loreAt = (c: Character) => c.feats.findIndex(f => slugOf(f) === 'additional-lore');
    const loreBoxes = (c: Character) => getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.nameIt || e.name }, loreAt(c));
    const risesOncePerThreshold = (c: Character, name: string) => {
        for (const [level, rank] of [[15, 'legendary'], [14, 'master'], [7, 'master'], [6, 'expert'], [3, 'expert'], [2, 'trained'], [1, 'trained']] as const) {
            expect(ranks(recalculateCharacter({ ...c, level }))).toEqual({ [name]: rank });
        }
    };
    it('Hag Lore riempie una risposta vuota e sale una volta per soglia', () => {
        const old = changelingWith('');
        expect(lores(old)).toEqual(['Hag@changeling-lore']);
        expect(loreBoxes(old)).toEqual([]);
        risesOncePerThreshold(old, 'Hag Lore');
    });
    it('Changeling Lore conserva Mining già scritta finché dal piano non si sceglie Hag', () => {
        const old = changelingWith('Mining');
        for (const c of [old, reopen(old), reopen(recalculateCharacter({ ...old, level: 1 }))]) {
            expect(lores(c)).toEqual(['Mining@changeling-lore']);
            expect(loreBoxes(c)).toMatchObject([{ value: 'Mining' }]);
            // Qui conta solo Mining: la regola del dato («system.skills.changeling-lore») addestra comunque anche Hag.
            for (const [level, rank] of [[15, 'legendary'], [14, 'master'], [7, 'master'], [6, 'expert'], [3, 'expert'], [2, 'trained'], [1, 'trained']] as const) {
                expect(ranks(recalculateCharacter({ ...c, level }))['Mining Lore']).toBe(rank);
            }
        }
        const chosen = setFeatPlanChoice(old, loreAt(old), 'lore', 'Hag');
        for (const c of [chosen, reopen(chosen)]) {
            expect(lores(c)).toEqual(['Hag@changeling-lore']);
            expect(loreBoxes(c)).toEqual([]);
            risesOncePerThreshold(c, 'Hag Lore');
        }
    });
});

describe('concessioni con requisito di competenza', () => {
    const cases = [
        { conditional: 'gildedsoul', early: 1, fixed: 'shieldmarshal-dedication', late: 10,
            removed: 'beastbrood', level: 8, skill: 'society', child: 'courtly-graces' },
        { conditional: 'raging-intimidation', early: 1, fixed: 'battleblooded', late: 9,
            removed: 'sinister-appearance', level: 5, skill: 'intimidation', child: 'intimidating-glare' },
        { conditional: 'student-of-water', early: 2, fixed: 'undersea-privateer-dedication', late: 8,
            removed: 'marine-marauder-dedication', level: 4, skill: 'athletics', child: 'underwater-marauder' },
        { conditional: "stonemason's-eye", early: 9, fixed: 'web-weaver', late: 10,
            removed: 'elemental-trade', level: 5, skill: 'crafting', child: 'specialty-crafting' },
    ] as const;
    // L'ordine di inserimento cambia, ma devono coincidere anche fonte, livello, posto e risposte salvate.
    const sheet = (c: Character) => ({
        feats: [...c.feats].sort((a, b) => slugOf(a).localeCompare(slugOf(b))),
        skills: c.skills,
    });

    const orders = ['012', '021', '102', '120', '201', '210'];
    const copies = (c: Character, child: string) => c.feats.filter(f => slugOf(f) === child);
    const activeFrom = (c: Character, child: string) => {
        for (let level = 1; level <= 20; level++) {
            if (getEffectiveFeats({ ...c, level }).some(f => slugOf(f) === child)) return level;
        }
        return Infinity;
    };

    it.each(cases.slice(0, 3))('A: $conditional resta identico togliendo o sostituendo $removed al 12°',
        ({ conditional, early, fixed, late, removed, skill, child }) => {
            const start = recalculateCharacter({ ...rogue(), skillIncreases: { 7: skill } });
            const level = skill === 'society' ? 5 : early;
            const first = take(start, conditional, 'skill', level);
            const before = take(take(first, fixed, 'class', late), removed, 'ancestry', 12);
            expect(copies(first, child)).toMatchObject([{ grantedBy: conditional, level: 7 }]);
            for (const after of [removeFeat(before, removed), take(before, 'fleet', 'ancestry', 12)]) {
                expect.soft(copies(after, child)).toEqual(copies(first, child));
            }
        });

    it.each([['beastbrood', 8], ['shieldmarshal-dedication', 10]] as const)(
        'A: tolto Skill Training, prendere e togliere %s non lascia Courtly Graces', (other, level) => {
            const trained = take(rogue(), 'skill-training', 'skill', 2, { skill: 'society' });
            const first = take(trained, 'gildedsoul', 'ancestry', 5);
            const without = removeFeat(first, 'skill-training');
            const after = removeFeat(take(without, other, 'class', level), other);
            expect(copies(first, 'courtly-graces')).toHaveLength(1);
            expect(copies(after, 'courtly-graces')).toEqual([]);
        });

    it.each(cases.slice(0, 2))('B: $conditional preso dopo $fixed anticipa $child grazie all’aumento al 7°',
        ({ conditional, early, fixed, late, skill, child }) => {
            const start = recalculateCharacter({ ...rogue(), skillIncreases: { 7: skill } });
            const level = skill === 'society' ? 5 : early;
            const after = take(take(start, fixed, 'class', late), conditional, 'skill', level);
            expect(activeFrom(after, child)).toBe(7);
            expect(activeFrom(removeFeat(after, conditional), child)).toBe(late);
        });

    it('C: tolto Web Weaver restano Woodworker e la risposta salvata di Stonemason’s Eye', () => {
        const start = recalculateCharacter({ ...rogue(), skillIncreases: { 3: 'crafting' } });
        const first = take(start, "stonemason's-eye", 'skill', 8);
        const chosen = setFeatPlanChoice(first, first.feats.findIndex(f => slugOf(f) === 'specialty-crafting'), 'specialtyCrafting', 'pottery');
        const before = take(take(chosen, 'web-weaver', 'class', 10), 'woodworker', 'ancestry', 3);
        expect(given(before, 'specialty-crafting')).toEqual(["pottery@stonemason's-eye", 'woodworking@woodworker']);
        expect(copies(removeFeat(before, 'web-weaver'), 'specialty-crafting')).toEqual(copies(before, 'specialty-crafting'));
    });

    it('piano generato a seme fisso: tutte le permutazioni, quattro rimozioni e sostituzione', () => {
        let seed = 0x5eed;
        const draw = (min: number, width: number) => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return min + seed % width;
        };
        const base = rogue();
        let count = 0;
        for (const scenario of cases) {
            const { conditional, fixed, removed, skill, child } = scenario;
            for (const training of ['nessuno', 'aumento', 'talento']) for (const position of ['dopo', 'prima', 'in mezzo']) {
                // Senza altro addestramento la fonte condizionata pareggia con quella fissa
                // se quest'ultima addestra. Togliendo la fonte intermedia la copia fissa può mancare.
                const tie = position === 'in mezzo';
                if (tie && (training !== 'nessuno' || skill === 'crafting')) continue;
                const low = position === 'prima';
                const rank = training === 'nessuno' ? Infinity : draw(5, 3);
                const start = training === 'talento' ? take(base, 'skill-training', 'general', rank, { skill })
                    : training === 'aumento' ? recalculateCharacter({ ...base, skillIncreases: { [rank]: skill } }) : base;
                const { early, late, level } = tie ? scenario : {
                    early: low && rank === Infinity ? draw(13, 4) : draw(2, 3),
                    late: draw(8, 4),
                    level: low ? 1 : draw(12, 6),
                };
                const sources = [
                    { id: conditional, level: early, slot: 'skill', trains: false },
                    { id: fixed, level: late, slot: 'class', trains: skill !== 'crafting' },
                    { id: skill === 'crafting' ? 'woodworker' : removed, level, slot: 'ancestry', trains: skill !== 'athletics' },
                ] as const;
                const firstRank = (ids: number[]) => Math.min(rank, ...ids.filter(i => sources[i].trains).map(i => sources[i].level));
                const effective = (i: number, ids: number[]) => i === 0 ? Math.max(sources[i].level, firstRank(ids)) : sources[i].level;
                const from = (ids: number[], plan: number[]) => Math.min(...ids.map(i => effective(i, plan)));
                const beforeLevels = new Set<number>();
                const afterLevels = new Set<number>();
                for (const order of orders) {
                    let before: Character = { ...start, extraFeatSlots: [{ type: 'ancestry', level }] };
                    const picked: number[] = [];
                    const owners: number[] = [];
                    for (const i of [...order].map(Number)) {
                        const source = sources[i];
                        before = take(before, source.id, source.slot, source.level, undefined, { customSlot: i === 2 });
                        picked.push(i);
                        if (effective(i, picked) < from(owners, picked)) owners.push(i);
                        if (picked.includes(0) && !owners.includes(0) && effective(0, picked) < from(owners, picked)) owners.push(0);
                    }
                    const label = `${skill} ${training} ${sources.map(s => s.level)} ${order}`;
                    const saved = structuredClone(copies(before, child).filter(f => f.grantedBy !== sources[2].id));
                    const names = (c: Character) => copies(c, child).map(f => f.grantedBy).sort();
                    expect(names(before), label).toEqual(owners.map(i => sources[i].id).sort());
                    const initial = activeFrom(before, child);
                    expect(initial, label).toBe(from(owners, picked));
                    beforeLevels.add(initial);
                    const remaining = [0, 1];
                    const kept = owners.filter(i => i !== 2 && effective(i, remaining) !== Infinity);
                    const best = [...remaining].sort((a, b) => effective(a, remaining) - effective(b, remaining)
                        || sources[b].level - sources[a].level)[0];
                    if (!kept.some(i => effective(i, remaining) <= effective(best, remaining))) kept.push(best);
                    const results = {
                        riga: removeFeat(before, sources[2].id),
                        posto: removeFromPicker(before, { entryIndex: null, selectionType: 'ancestryFeat', selectionLevel: level, selectionSlotIndex: extraIndex(before, 'ancestry', level) }, sources[2].id)!,
                        svuota: clearFeatSlotType(before, 'ancestry')!,
                        custom: recalculateCharacter(removeExtraFeatSlot(before, 0)),
                        sostituzione: take(before, 'fleet', 'ancestry', level, undefined, { customSlot: true }),
                    };
                    for (const [command, after] of Object.entries(results)) {
                        const context = label + ' ' + command;
                        expect(names(after), context).toEqual(kept.map(i => sources[i].id).sort());
                        const retained = saved.flatMap(f => {
                            const i = sources.findIndex(s => s.id === f.grantedBy);
                            return kept.includes(i) ? [{ ...f, level: effective(i, remaining) }] : [];
                        });
                        expect(copies(after, child), context).toEqual(expect.arrayContaining(retained));
                        const active = activeFrom(after, child);
                        expect(active, context).toBe(from(remaining, remaining));
                        if (tie && skill === 'society') {
                            const below = recalculateCharacter({ ...after, level: late - 1 });
                            expect(below.skills.find(s => s.name === 'Society')?.proficiency, context).toBe('untrained');
                        }
                        afterLevels.add(active);
                        count++;
                    }
                }
                expect([beforeLevels.size, afterLevels.size]).toEqual([1, 1]);
            }
        }
        expect(count).toBe(810);
    }, 30000);

    it.each(cases)('$conditional e $fixed dopo aver tolto $removed in ogni ordine',
        ({ conditional, early, fixed, late, removed, level, skill, child }) => {
            const start = rogue();
            const picks = [
                (c: Character) => take(c, conditional, 'skill', early),
                (c: Character) => take(c, fixed, 'class', late),
                (c: Character) => take(c, removed, 'ancestry', level, undefined, { customSlot: true }),
            ];
            const expected = picks[1](picks[0](start));
            expect(expected.feats.filter(f => slugOf(f) === child)).toMatchObject([{ grantedBy: fixed, level: late }]);
            for (const order of orders) {
                const before = [...order].reduce<Character>((c, i) => picks[Number(i)](c),
                    { ...start, extraFeatSlots: [{ type: 'ancestry', level }] });
                const after = {
                    riga: removeFeat(before, removed),
                    posto: removeFromPicker(before, { entryIndex: null, selectionType: 'ancestryFeat', selectionLevel: level, selectionSlotIndex: extraIndex(before, 'ancestry', level) }, removed)!,
                    svuota: clearFeatSlotType(before, 'ancestry')!,
                    custom: recalculateCharacter(removeExtraFeatSlot(before, 0)),
                };
                for (const [command, result] of Object.entries(after)) {
                    expect.soft(sheet(result), `${skill} ${order} ${command}`).toEqual(sheet(expected));
                }
                // Web Weaver non addestra in Artigianato. Forziamo anche la verifica sul piano intero.
                if (skill === 'crafting') {
                    const trained = (c: Character) => recalculateCharacter({ ...c, skillIncreases: { 11: skill } });
                    expect.soft(sheet(removeFeat(trained(before), removed)), order).toEqual(sheet(trained(expected)));
                }
            }
        });

    it('sostituendo Beastbrood al 5° non anticipa un aumento al 7° ancora inattivo', () => {
        const start = recalculateCharacter({ ...rogue(), level: 5, skillIncreases: { 7: 'society' } });
        const before = take(start, 'beastbrood', 'ancestry', 5);
        const pick = (c: Character) => take(c, 'gildedsoul', 'ancestry', 5);
        expect(activeFrom(pick(start), 'courtly-graces')).toBe(7);
        expect(sheet(pick(before))).toEqual(sheet(pick(start)));
    });

    it('su una scheda salvata con tre copie, rimuovere Beastbrood conserva entrambe le altre', () => {
        const first = take(rogue(), 'gildedsoul', 'skill', 1);
        const both = take(first, 'shieldmarshal-dedication', 'class', 10);
        const before = take(both, 'beastbrood', 'ancestry', 8);
        const saved = reopen({ ...before, feats: [...before.feats, {
            featId: def('courtly-graces').rawId!, level: 1, source: 'bonus', slotType: 'skill', grantedBy: 'gildedsoul',
        }] });
        expect(given(saved, 'courtly-graces')).toHaveLength(3);
        const after = removeFeat(saved, 'beastbrood');
        expect(copies(after, 'courtly-graces')).toEqual(copies(saved, 'courtly-graces')
            .filter(f => f.grantedBy !== 'beastbrood').map(f => ({ ...f, level: 10 })));
        expect(activeFrom(after, 'courtly-graces')).toBe(10);
    });

    it.each(cases)('$conditional al posto di $removed lascia la concessione a $fixed come nel posto vuoto',
        ({ conditional, fixed, late, removed, child, skill }) => {
            const start = rogue();
            const other = (c: Character) => take(skill === 'crafting' ? { ...c, skillIncreases: { 11: skill } } : c, fixed, 'class', late);
            const pick = (c: Character) => take(c, conditional, 'ancestry', 5);
            const empty = pick(other(start));
            const expected = other(pick(start));
            expect(expected.feats.filter(f => slugOf(f) === child)).toMatchObject([{ grantedBy: fixed, level: late }]);
            expect.soft(sheet(empty)).toEqual(sheet(expected));
            const before = other(take(start, removed, 'ancestry', 5));
            expect.soft(sheet(pick(clearFeatSlotType(before, 'ancestry')!))).toEqual(sheet(expected));
            expect.soft(sheet(pick(before))).toEqual(sheet(expected));
        });

    it.each(cases)('$conditional nel posto vuoto, dopo Svuota e in sostituzione, anche Custom',
        ({ conditional, skill, child }) => {
            for (const customSlot of [false, true]) {
                const start: Character = customSlot ? { ...rogue(), extraFeatSlots: [{ type: 'ancestry', level: 5 }] } : rogue();
                const pick = (c: Character) => take(c, conditional, 'ancestry', 5, undefined, { customSlot });
                for (const trained of [recalculateCharacter({ ...start, skillIncreases: { 7: skill } }),
                    take(start, 'skill-training', 'skill', 8, { skill })]) {
                    const empty = pick(trained);
                    expect(empty.feats.filter(f => slugOf(f) === child)).toMatchObject([{ grantedBy: conditional, level: trained.skillIncreases?.[7] ? 7 : 8 }]);
                    const occupied = take(trained, 'toughness', 'ancestry', 5, undefined, { customSlot });
                    expect(sheet(pick(clearFeatSlotType(occupied, 'ancestry')!))).toEqual(sheet(empty));
                    expect.soft(sheet(pick(occupied)), `Custom=${customSlot}, ${trained.skillIncreases?.[7] ?? 'Skill Training'}`).toEqual(sheet(empty));
                }
            }
        });
});

describe('concessioni dopo la rimozione come sulla scheda delle sole fonti rimaste', () => {
    const copies = (c: Character, slug: string) => c.feats.filter(f => slugOf(f) === slug);
    const paragon = (c: Character, pick: string, level: number) => {
        const selected = take(c, 'ancestral-paragon', 'general', level);
        return setFeatPlanChoice(selected, selected.feats.findIndex(f => slugOf(f) === 'ancestral-paragon'), 'ancestralParagon', pick);
    };

    it.each([
        ['gildedsoul', 'beastbrood', 'Society', 'courtly-graces'],
        ['raging-intimidation', 'sinister-appearance', 'Intimidation', 'intimidating-glare'],
        ['raging-intimidation', 'battleblooded', 'Intimidation', 'intimidating-glare'],
        ['student-of-water', 'undersea-privateer-dedication', 'Athletics', 'underwater-marauder'],
    ])('%s perde il requisito togliendo %s', (conditional, source, skill, child) => {
        const only = take(rogue(), conditional, 'skill', 1);
        const slot = source.endsWith('-dedication') ? 'class' : 'ancestry';
        const both = take(only, source, slot, 8);
        expect(given(both, child)).toEqual([`-@${source}`]);
        for (const after of [removeFeat(both, source), clearFeatSlotType(both, slot)!, take(both, 'fleet', slot, 8)]) {
            expect(after.skills.find(s => s.name === skill)?.proficiency).toBe('untrained');
            expect.soft(copies(after, child)).toEqual(copies(only, child));
        }
    });

    it('Courtly Graces passa a Shieldmarshal, senza anticipare Società al livello di Gildedsoul', () => {
        const start = take(rogue(), 'gildedsoul', 'skill', 1);
        const shield = (c: Character) => take(c, 'shieldmarshal-dedication', 'class', 10);
        const after = removeFeat(shield(take(start, 'beastbrood', 'ancestry', 8)), 'beastbrood');
        expect(copies(after, 'courtly-graces')).toEqual(copies(shield(start), 'courtly-graces'));
    });

    describe('concessione con fonte rimasta', () => {
        const training = (c: Character, skill: string) => take(c, 'skill-training', 'skill', 2, { skill });
        const cases = [
            ['society', 'gildedsoul', 'courtly-graces'],
            ['crafting', "stonemason's-eye", 'specialty-crafting'],
        ] as const;
        const trained = (skill: string, parent: string, increases: Character['skillIncreases'] = {}) => {
            const ancestryId = ancestries.find(a => a.name === 'Dwarf')!.id;
            const start = recalculateCharacter({ ...rogue(), ancestryId, skillIncreases: increases });
            return take(training(start, skill), parent, 'ancestry', 5);
        };

        it.each(cases)('A: tolto e ripreso Skill Training in %s, resta la stessa concessione', (skill, parent, child) => {
            const before = trained(skill, parent);
            expect(copies(before, child)).toMatchObject([{ grantedBy: parent }]);
            const without = removeFeat(before, 'skill-training');
            expect(copies(without, 'skill-training')).toHaveLength(0);
            expect.soft(copies(without, child)).toEqual([]);
            expect(copies(training(without, skill), child)).toEqual(copies(before, child));
        });

        it.each(cases)('B: aumento in %s al 7°, tolgo solo Skill Training', (skill, parent, child) => {
            const before = trained(skill, parent, { 7: skill });
            expect(copies(before, child)).toMatchObject([{ grantedBy: parent }]);
            const after = removeFeat(before, 'skill-training');
            expect(copies(after, 'skill-training')).toHaveLength(0);
            expect(after.skills.find(s => s.name.toLowerCase() === skill)?.proficiency).toBe(skill === 'society' ? 'trained' : 'expert');
            expect(copies(after, child)).toEqual(copies(before, child).map(f => ({ ...f, level: 7 })));
        });

        it.each([2, 20])('C: rimozione al %i° con Intimidire al 3°, Intimidating Glare resta al 20°', level => {
            const start = recalculateCharacter({ ...rogue(), skillIncreases: { 3: 'intimidation' } });
            const before = training(take(start, 'raging-intimidation', 'class', 1), 'intimidation');
            expect(given(before, 'intimidating-glare')).toEqual(['-@raging-intimidation']);
            const after = removeFeat(recalculateCharacter({ ...before, level }), 'skill-training');
            const up = recalculateCharacter({ ...after, level: 20 });
            expect(copies(up, 'skill-training')).toHaveLength(0);
            expect(given(up, 'intimidating-glare')).toEqual(['-@raging-intimidation']);
        });

        it('D: «Svuota» rimuove Skill Training e cade il requisito di Courtly Graces', () => {
            const before = trained('society', 'gildedsoul');
            expect(given(before, 'courtly-graces')).toEqual(['-@gildedsoul']);
            expect(summarizeClearSlot(before, 'skill').feats).toEqual([{ featId: def('skill-training').rawId, level: 2 }]);
            const after = clearFeatSlotType(before, 'skill')!;
            expect(after.feats).toEqual(before.feats.filter(f => !['skill-training', 'courtly-graces'].includes(slugOf(f))));
        });
    });

    describe('trasferimento indipendente dal livello della scheda', () => {
        const removeAt = (c: Character, level: number, source = 'beastbrood') =>
            removeFeat(recalculateCharacter({ ...c, level }), source);
        const beast = (level: number) => take(take(rogue(), 'gildedsoul', 'ancestry', level), 'beastbrood', 'ancestry', 8);

        it.each([1, 6, 20])('al %i° prevale Shieldmarshal, che soddisfa il requisito al proprio livello', level => {
            const before = take(beast(1), 'shieldmarshal-dedication', 'class', 10);
            expect(given(before, 'courtly-graces')).toEqual(['-@beastbrood']);
            expect(copies(removeAt(before, level), 'courtly-graces')).toMatchObject([
                { grantedBy: 'shieldmarshal-dedication', level: 10, slotType: 'class' },
            ]);
        });

        it.each([1, 6, 20])('al %i° Gildedsoul recupera Courtly Graces grazie all’aumento al 7°', level => {
            const before = { ...beast(5), skillIncreases: { 7: 'society' } };
            expect(given(before, 'courtly-graces')).toEqual(['-@beastbrood']);
            const after = removeAt(before, level);
            expect(copies(after, 'courtly-graces')).toMatchObject([{ grantedBy: 'gildedsoul', level: 7, slotType: 'ancestry' }]);
            expect(getEffectiveFeats(after).map(slugOf).includes('courtly-graces')).toBe(level >= 7);
            const up = reopen({ ...after, level: 20 });
            expect(given(up, 'courtly-graces')).toEqual(['-@gildedsoul']);
            expect(given(removeFeat(up, 'gildedsoul'), 'courtly-graces')).toEqual([]);
        });

        it.each([1, 6, 20])('al %i° senza altre fonti di Società la concessione finisce', level => {
            const before = beast(5);
            expect(given(before, 'courtly-graces')).toEqual(['-@beastbrood']);
            expect(given(removeAt(before, level), 'courtly-graces')).toEqual([]);
        });

        it.each([1, 6, 20])('al %i° anche Raging Intimidation usa l’aumento futuro', level => {
            const first = take(rogue(), 'raging-intimidation', 'class', 1);
            const before = { ...take(first, 'battleblooded', 'ancestry', 8), skillIncreases: { 7: 'intimidation' } };
            expect(given(before, 'intimidating-glare')).toEqual(['-@battleblooded']);
            expect(given(removeAt(before, level, 'battleblooded'), 'intimidating-glare')).toEqual(['-@raging-intimidation']);
        });
    });

    it('il talento scelto al posto di Beastbrood non legge il suo addestramento', () => {
        const before = take(rogue(), 'beastbrood', 'ancestry', 1);
        const after = take(before, 'gildedsoul', 'ancestry', 1);
        expect(given(after, 'courtly-graces')).toEqual([]);
    });

    describe('Gildedsoul rilegge il requisito della propria concessione', () => {
        const choose = (c: Character, skill = 'diplomacy') => setFeatPlanChoice(c, c.feats.findIndex(f => slugOf(f) === 'gildedsoul'),
            'gildedsoul', `system.skills.${skill}.rank`);
        const pick = (c: Character) => take(c, 'gildedsoul', 'ancestry', 5);
        const child = (c: Character) => copies(c, 'courtly-graces');
        it('ripresa da scheda vecchia con chiave del piano solo sul padre', () => {
            const start = pick(take(rogue(), 'skill-training', 'skill', 3, { skill: 'society' }));
            const without = removeFeat(start, 'skill-training');
            const feats = without.feats.map(f => slugOf(f) === 'gildedsoul' ? { ...f, planChoiceId: 'old' } : f);
            expect(child(pick(reopen({ ...without, feats })))).toEqual([]);
        });
        for (const first of [false, true]) it(`senza Società, scelta già data = ${first}`, () => {
            const start = pick(take(rogue(), 'skill-training', 'skill', 3, { skill: 'society' }));
            const without = reopen(removeFeat(first ? choose(start) : start, 'skill-training'));
            expect(child(without)).toHaveLength(0);
            expect.soft(child(choose(without))).toEqual([]);
            expect(child(pick(without))).toEqual([]);
            expect(child(choose(without, 'society'))).toHaveLength(1);
        });
        for (const action of [choose, pick]) it(`al 5° con Società al 7° prepara anche la voce mancante (${action.name})`, () => {
            const trained = recalculateCharacter({ ...rogue(), skillIncreases: { 7: 'society' } });
            const fresh = pick({ ...trained, level: 5 });
            expect(child(fresh)).toMatchObject([{ level: 7 }]);
            expect(child(choose(fresh))).toEqual(child(fresh));
            const taken = pick(trained);
            const saved = taken.feats.map(f => slugOf(f) === 'courtly-graces'
                ? { ...f, featId: def('courtly-graces').rawId!, choices: ['saved'] } : f);
            const down = recalculateCharacter({ ...taken, level: 5, feats: saved });
            const up = reopen({ ...action(down), level: 20 });
            expect(child(up)).toMatchObject([{ grantedBy: 'gildedsoul', choices: ['saved'] }]);
            expect(child(choose({ ...up, skillIncreases: {} }))).toEqual([]);
        });
    });

    it('Gildedsoul mantiene Courtly Graces finché la sua scelta è Società, anche dopo la riapertura', () => {
        const choose = (c: Character, skill: string) => setFeatPlanChoice(c, c.feats.findIndex(f => slugOf(f) === 'gildedsoul'),
            'gildedsoul', `system.skills.${skill}.rank`);
        const first = take(rogue(), 'gildedsoul', 'skill', 1);
        const both = choose(take(first, 'beastbrood', 'ancestry', 8), 'society');
        const alone = reopen(removeFeat(both, 'beastbrood'));
        expect(given(alone, 'courtly-graces')).toEqual(['-@gildedsoul']);
        const changed = choose(alone, 'diplomacy');
        expect.soft(given(changed, 'courtly-graces')).toEqual([]);
        expect(given(choose(changed, 'society'), 'courtly-graces')).toEqual(['-@gildedsoul']);
    });

    it('Stonemason’s Eye non conta il proprio addestramento quando si toglie Elemental Trade', () => {
        const only = take(rogue(), "stonemason's-eye", 'skill', 1);
        const both = take(only, 'elemental-trade', 'ancestry', 5);
        expect(given(both, 'specialty-crafting')).toHaveLength(2);
        expect(given(removeFeat(both, 'elemental-trade'), 'specialty-crafting')).toEqual([]);
    });

    it.each([
        ['dwarven-lore', 'orc-lore', 'Orc'],
        ['elven-lore', 'orc-lore', 'Orc'],
        ['dwarven-lore', 'cultural-adaptability', 'Mining'],
        ['dwarven-lore', 'eagle-knight-dedication', 'Politics'],
    ])('%s non eredita la Sapienza di %s', (pick, source, name) => {
        const only = paragon(rogue(), pick, 3);
        const before = source === 'eagle-knight-dedication' ? take(only, source, 'class', 6)
            : lore(take(only, source, 'ancestry', 5, source === 'orc-lore' ? undefined : { feat: 'additional-lore' }), source, name);
        expect(lores(before)).toContain(`${name}@${source}`);
        const after = removeFeat(before, source);
        expect.soft(ranks(after)).toEqual(ranks(only));
        expect(lores(after)).toEqual(lores(only));
    });

    it.each([
        ['water-nagaji', 'three-clear-breaths', 'breath-control'],
        ['viking-shieldbearer', 'viking-weapon-familiarity', 'shield-block'],
        ['grimspawn', 'three-clear-breaths', 'diehard'],
    ])('%s passa all’11° ma il figlio resta con %s all’8°', (first, other, child) => {
        const dedication = other === 'three-clear-breaths' ? 'cultivator-dedication' : 'viking-dedication';
        const remaining = (c: Character) => paragon(take(take(c, dedication, 'class', 2), other, 'class', 8), first, 11);
        const both = remaining(take(rogue(), first, 'ancestry', 1));
        const after = removeFeat(both, first);
        expect(copies(after, first)[0]).toMatchObject({ grantedBy: 'ancestral-paragon', level: 11 });
        expect(copies(after, child)).toEqual(copies(remaining(rogue()), child));
        expect(getEffectiveFeats(recalculateCharacter({ ...after, level: 8 })).map(slugOf)).toContain(child);
        expect(copies(removeFeat(after, other), child)[0]).toMatchObject({ grantedBy: first, level: 11 });
    });

    it('Elemental Trade recupera entrambe le specializzazioni coperte da una sola copia manuale', () => {
        const trade = (c: Character) => take(c, 'elemental-trade', 'ancestry', 5);
        const manual = take(rogue(), 'specialty-crafting', 'general', 3, { specialtyCrafting: 'woodworking' });
        const both = trade(manual);
        expect(given(both, 'specialty-crafting')).toEqual(['woodworking@general']);
        const expected = copies(trade(rogue()), 'specialty-crafting');
        expect(expected.map(f => f.choices?.[0])).toEqual(['stonemasonry', 'blacksmithing']);
        for (const after of [removeFeat(both, 'specialty-crafting'), clearFeatSlotType(reopen(both), 'general')!, take(both, 'fleet', 'general', 3)]) {
            expect.soft(copies(after, 'specialty-crafting')).toEqual(expected);
        }
        expect(copies(removeFeat(both, 'elemental-trade'), 'specialty-crafting')).toEqual(copies(manual, 'specialty-crafting'));
    });

    it('Hellbreaker recupera Devil quando la copia rimasta copre già Hellknight', () => {
        const hellbreaker = (c: Character) => take(c, 'hellbreaker-dedication', 'class', 6);
        const both = hellbreaker(take(rogue(), 'additional-lore', 'general', 3, { lore: 'Devil' }));
        expect(lores(both)).toEqual(['Devil@general', 'Hellknight@hellbreaker-dedication']);
        expect(lores(removeFeat(both, 'additional-lore'))).toEqual(lores(hellbreaker(rogue())));
        expect(summarizeClearSlot(both, 'general').feats[0].retained).toBe(true);
    });
});

describe('concessioni condivise dopo una modifica del piano', () => {
    const shield = 'shield-block';
    const first = 'viking-shieldbearer';
    const second = 'viking-weapon-familiarity';
    const weapon = (c: Character) => take(take(c, 'viking-dedication', 'class', 2), second, 'class', 4);
    const shields = (c: Character) => c.feats.filter(f => slugOf(f) === shield);
    const expected = () => shields(weapon(rogue()));
    const general = (c: Character) => take(c, shield, 'general', 3);

    it.each(['riga', 'svuota', 'sostituzione', 'custom'])('copia a mano, riapertura e discesa prima di %s', command => {
        const c = command === 'custom'
            ? take({ ...rogue(), extraFeatSlots: [{ level: 3, type: 'general' }] }, shield, 'general', 3, undefined, { customSlot: true })
            : general(rogue());
        const low = recalculateCharacter({ ...reopen(weapon(c)), level: 3 });
        const after = command === 'custom' ? recalculateCharacter(removeExtraFeatSlot(low, 0))
            : command === 'svuota' ? clearFeatSlotType(low, 'general')!
            : command === 'sostituzione' ? take(low, 'fleet', 'general', 3) : removeFeat(low, shield);
        expect(shields(after)).toEqual(expected());
        expect(getEffectiveFeats(after).some(f => slugOf(f) === shield)).toBe(false);
        const up = reopen({ ...after, level: 4 });
        expect(getEffectiveFeats(up).filter(f => slugOf(f) === shield)).toEqual(expected());
        expect(shields(removeFeat(up, second))).toEqual([]);
        expect(shields(low)[0].source).toBe('general');
    });

    it('tolta la Dedizione del Vichingo rimane la copia manuale', () => {
        const c = take(general(rogue()), 'viking-dedication', 'class', 2);
        expect(shields(removeFeat(weapon(c), 'viking-dedication'))).toEqual(shields(c));
    });

    it('se resta la Dedizione concessa restano anche i talenti del suo archetipo', () => {
        const ded = 'wizard-dedication';
        const both = take(take(rogue(), ded, 'class', 2), 'multitalented', 'ancestry', 9, { multitalented: ded });
        const after = removeFeat(take(both, 'basic-wizard-spellcasting', 'class', 10), ded);
        expect(given(after, ded)).toEqual(['-@multitalented']);
        expect(given(after, 'basic-wizard-spellcasting')).toEqual(['-@class']);
    });

    it('sostituendo la fonte con un’altra dello stesso figlio restano la scelta e il nipote', () => {
        const ded = 'rogue-dedication';
        const first = take(rogue(), 'social-purview', 'class', 10, { feat: ded });
        const chosen = setFeatPlanChoice(first, first.feats.findIndex(f => slugOf(f) === ded), 'skillFeat', 'battle-medicine');
        const after = take(chosen, 'multitalented', 'class', 10, { multitalented: ded });
        expect(after.feats.find(f => slugOf(f) === ded)).toMatchObject({ grantedBy: 'multitalented', choices: expect.arrayContaining(['battle-medicine']) });
        expect(given(after, 'battle-medicine')).toEqual([`-@${ded}`]);
    });

    it('Custom toglie la prima fonte e passa la voce alla seconda', () => {
        const c = take({ ...rogue(), extraFeatSlots: [{ type: 'ancestry', level: 1 }] }, first, 'ancestry', 1, undefined, { customSlot: true });
        expect(shields(recalculateCharacter(removeExtraFeatSlot(weapon(c), 0)))).toEqual(expected());
    });

    it('la scelta superstite in formato posizionale concede ancora il talento', () => {
        const c = take(general(rogue()), AGT, 'ancestry', 13, { advancedGeneralTraining: def(shield).rawId! });
        const old = { ...c, feats: c.feats.map(f => slugOf(f) === AGT ? { ...f, choiceMap: undefined } : f) };
        const after = removeFeat(old, shield);
        expect(shields(after)).toEqual([{ featId: shield, source: 'bonus', grantedBy: AGT, level: 13, slotType: 'ancestry' }]);
        const changed = setFeatPlanChoice(after, after.feats.findIndex(f => slugOf(f) === AGT), 'advancedGeneralTraining', 'fleet');
        expect(shields(changed)).toEqual([]);
        expect(given(changed, 'fleet')).toEqual([`-@${AGT}`]);
    });

    it('catena con scelta sul figlio, il legame del nipote segue la copia giusta', () => {
        const ded = 'rogue-dedication';
        const parent = 'multitalented';
        const c = take(take(rogue(), ded, 'class', 2, { skillFeat: 'additional-lore' }), parent, 'ancestry', 9, { multitalented: ded });
        const selected = lore(c, ded, 'Mining');
        const result = removeDedicationAndArchetypeFeats(selected, ded);
        expect(result.removedFeatIds).not.toContain(ded);
        const after = reopen(result.character);
        expect(after.feats.find(f => slugOf(f) === ded)).toMatchObject({ source: 'bonus', grantedBy: parent, level: 9, slotType: 'ancestry', choiceMap: { skillFeat: 'additional-lore' } });
        expect(after.feats.find(f => slugOf(f) === 'additional-lore')).toMatchObject({ grantedBy: ded, level: 9, slotType: 'ancestry', choices: ['Mining'] });
        expect(ranks(after)['Mining Lore']).toBe('legendary');
        expect(lores(removeFeat(after, parent))).toEqual([]);
    });

    it('Svuota libera il posto senza annunciare la perdita della Dedizione ancora concessa', () => {
        const ded = 'wizard-dedication';
        const both = take(take(rogue(), ded, 'class', 2), 'multitalented', 'ancestry', 9, { multitalented: ded });
        expect(summarizeClearSlot(both, 'class')).toMatchObject({ count: 1, hasDedication: false });
        expect(given(clearFeatSlotType(both, 'class')!, ded)).toEqual(['-@multitalented']);
    });

    it('cambiata dottrina, Robustezza passa dalla Dedizione automatica alla casella', () => {
        const cleric = recalculateCharacter({ ...rogue(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed' });
        const chosen = setFeatPlanChoice(cleric, cleric.feats.findIndex(f => slugOf(f) === 'battle-harbinger-dedication'), 'skill', 'athletics');
        const both = take(chosen, AGT, 'ancestry', 13, { advancedGeneralTraining: 'toughness' });
        expect(given(both, 'toughness')).toEqual(['-@battle-harbinger-dedication']);
        const next = recalculateCharacter({ ...both, classSpecializationId: 'doctrine_cloistered_cleric' });
        expect(given(next, 'toughness')).toEqual([`-@${AGT}`]);
    });

    it('cambiata dottrina, la stessa Dedizione resta se la concede una casella', () => {
        const ded = 'battle-harbinger-dedication';
        const cleric = recalculateCharacter({ ...rogue(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed' });
        const chosen = setFeatPlanChoice(cleric, cleric.feats.findIndex(f => slugOf(f) === ded), 'skill', 'athletics');
        const both = take(chosen, 'social-purview', 'class', 10, { feat: ded });
        const next = recalculateCharacter({ ...both, classSpecializationId: 'doctrine_cloistered_cleric' });
        expect(given(next, ded)).toEqual(['athletics@social-purview']);
        expect(next.feats.find(f => slugOf(f) === 'toughness')).toMatchObject({ grantedBy: ded, level: 10 });
    });

    it('una concessione fissa in fondo alla catena segue la Dedizione anche senza risposte', () => {
        const ded = 'duelist-dedication';
        const c = take(take(rogue(), ded, 'class', 2), 'social-purview', 'class', 10, { feat: ded });
        const after = removeFeat(c, ded);
        expect(given(after, ded)).toEqual(['-@social-purview']);
        expect(after.feats.find(f => slugOf(f) === 'quick-draw')).toMatchObject({ grantedBy: ded, level: 10 });
        expect(given(removeFeat(after, 'social-purview'), 'quick-draw')).toEqual([]);
    });

    it('una scelta già fissata copre un ripetibile solo finché rimane la copia uguale', () => {
        const ded = 'eagle-knight-dedication';
        const manual = take(rogue(), 'additional-lore', 'skill', 2, { lore: 'Politics' });
        const c = take(manual, ded, 'class', 4);
        expect(lores(c)).toEqual(['Politics@skill']);
        expect(lores(removeFeat(c, 'additional-lore'))).toEqual([`Politics@${ded}`]);
    });
});

const untag = (c: Character, ...parents: string[]): Character => ({
    ...c, feats: c.feats.map(f => {
        if (!f.grantedBy || !parents.includes(f.grantedBy)) return f;
        const { grantedBy: _gone, ...legacy } = f;
        return legacy;
    }),
});

const three = (reverse = false): Character => {
    const steps: ((c: Character) => Character)[] = [
        c => take(c, ALDORI, 'archetype', 2),
        c => lore(take(c, SCION, 'archetype', 10), SCION, 'Devil'),
        c => lore(take(c, AGT, 'ancestry', 17, { advancedGeneralTraining: 'additional-lore' }), AGT, 'Sailing'),
    ];
    return (reverse ? [...steps].reverse() : steps).reduce((c, step) => step(c), rogue());
};
const dualClass = (c: Character): Character => recalculateCharacter({
    ...c, secondaryClassId: getClassIdByName('Fighter'), variantRules: { ...c.variantRules!, dualClass: true },
} as Character);
const rest = (c: Character) =>lores(c).filter(l => !l.endsWith(`@${ALDORI}`));

describe('difetto 1: una Dedizione porta via solo i talenti che concedeva', () => {
    it('premessa: tre copie di Additional Lore, una per concedente', () => {
        expect(lores(three())).toEqual([`Devil@${SCION}`, `Dueling@${ALDORI}`, `Sailing@${AGT}`]);
        expect(ranks(three())).toEqual({ 'Devil Lore': 'legendary', 'Dueling Lore': 'legendary', 'Sailing Lore': 'legendary' });
    });

    it.each([
        ['D1: nell\'ordine di presa', () => three(), (c: Character) => removeFeat(c, ALDORI)],
        ['D2: dopo una riapertura (slug)', () => reopen(three()), (c: Character) => removeFeat(c, ALDORI)],
        ['D3: presi in ordine inverso', () => three(true), (c: Character) => removeFeat(c, ALDORI)],
        ['D6: livello abbassato e rialzato', () => three(), (c: Character) => lowerAndRaise(c, low => removeFeat(low, ALDORI))],
        ['D9: Doppia Classe', () => dualClass(three()), (c: Character) => removeFeat(c, ALDORI)],
    ])('%s', (_name, build, op) => {
        const before = build();
        const after = op(before);
        expect(lores(after)).toEqual(rest(before));
        expect(after.feats.some(f => slugOf(f) === ALDORI)).toBe(false);
        expect(after.archetypeDedications?.['chelaxian scion']).toEqual(before.archetypeDedications?.['chelaxian scion']);
        expect(after.archetypeDedications?.['chelaxian scion']).toBeDefined();
        // Le Sapienze dei talenti rimasti tengono il loro grado; se ne va solo quella del Duello
        expect(ranks(after)).toEqual({ 'Devil Lore': 'legendary', 'Sailing Lore': 'legendary' });
    });

    it('D4: la Dedizione del Rampollo porta via solo la sua copia', () => {
        const before = three();
        expect(lores(removeFeat(before, SCION))).toEqual(lores(before).filter(l => !l.endsWith(`@${SCION}`)));
    });

    it.each([['come _id', false], ['come slug, dopo una riapertura', true]])('D5: una Additional Lore presa a mano resta (%s)', (_name, reopened) => {
        let c = take(take(rogue(), 'additional-lore', 'skill', 4, { lore: 'Mzali' }), ALDORI, 'archetype', 2);
        if (reopened) c = reopen(c);
        expect(lores(removeFeat(c, ALDORI))).toEqual(['Mzali@skill']);
    });

    it('D7: togliere lo slot in più della Dedizione porta via solo ciò che concedeva', () => {
        let c: Character = { ...rogue(), extraFeatSlots: [{ type: 'class', level: 2 }] };
        c = take(take(c, 'additional-lore', 'skill', 4, { lore: 'Mzali' }), ALDORI, 'class', 2, undefined, { customSlot: true });
        c = lore(take(c, SCION, 'archetype', 10), SCION, 'Devil');
        const after = recalculateCharacter(removeExtraFeatSlot(c, 0));
        expect(lores(after)).toEqual(['Devil@' + SCION, 'Mzali@skill']);
    });

    it.each([['aperta', false], ['dopo una riapertura', true]])('D8: un talento non ripetibile preso a mano resta (%s)', (_name, reopened) => {
        let c = take(take(rogue(), 'alchemical-crafting', 'skill', 2), 'alchemist-dedication', 'archetype', 2);
        if (reopened) c = reopen(c);
        const after = removeFeat(c, 'alchemist-dedication');
        expect(given(after, 'alchemical-crafting')).toEqual(['-@skill']);
    });
});

// Elenco indipendente dal parser. Contiamo anche concessioni uguali (Linguist, Hellbreaker).
function checkFixedGrants(legacy: boolean) {
    const base = rogue();
    const feats = getFeats();
    const tested = new Set<string>();
    for (const ded of feats.filter(isArchetypeDedication)) {
        const refs: string[] = (ded.rules ?? []).flatMap(rule =>
            rule.key === 'GrantItem' && /^Compendium\.pf2e\.feats-srd\./.test(rule.uuid) ? [rule.uuid] : []);
        if (!refs.length) continue;
        const expected = refs.map(ref => {
            const name = ref.split('.').pop();
            return feats.find(f => f.name === name || f.rawId === name)!.id;
        }).sort();
        const grants = parseGrantedItems(ded);
        expect(grants.filter(g => g.type === 'feat' && !g.uuid.includes('{')).map(g => g.uuid).sort(), ded.id).toEqual(refs.sort());
        // Hunt Prey è un privilegio del Ranger. La scheda non emette self:has-familiar:
        // simuliamo il requisito soddisfatto solo per la concessione del Familiar Master.
        const start = ded.id === 'bounty-hunter-dedication' ? recalculateCharacter({ ...base, classId: getClassIdByName('Ranger')! }) : base;
        const taken = applyFeatSelection(start, {
            feat: ded, source: 'class', slotType: 'archetype', level: 2,
            grantedItems: grants.map(g => ded.id === 'familiar-master-dedication' && g.type === 'feat' ? { ...g, predicate: undefined } : g),
        }, 0)!;
        expect(taken.feats.filter(f => f.source === 'bonus' && f.grantedBy === ded.id).map(slugOf).sort(), ded.id).toEqual(expected);
        const sheet = legacy ? untag(taken, ded.id) : taken;
        if (legacy) expect(sheet.feats.filter(f => f.source === 'bonus' && !f.grantedBy).map(slugOf).sort(), ded.id).toEqual(expected);
        const after = legacy ? removeDedicationAndArchetypeFeats(sheet, ded.id).character : removeFeat(sheet, ded.id);
        expect(after.feats, ded.id).toEqual(start.feats);
        tested.add(ded.id);
    }
    expect(tested.has(ALDORI)).toBe(true);
}

describe('difetto 1: le altre Dedizioni che concedono talenti', () => {
    const eagle = () => take(recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
        ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id, heritageId: getHeritages().find(h => h.name === 'Sage Jotunborn')!.id,
    } as Character), 'eagle-knight-dedication', 'archetype', 2);

    it('D10: Sage Jotunborn + Eagle Knight: la Sapienza del retaggio resta', () => {
        const before = eagle();
        const after = removeFeat(before, 'eagle-knight-dedication');
        expect(lores(after)).toEqual(lores(before).filter(l => !l.endsWith('@eagle-knight-dedication')));
        expect(lores(after)).toHaveLength(1);
    });

    // Il rovescio: chi toglie una Dedizione non deve lasciare indietro nulla di ciò che ha concesso
    it('D11: ogni Dedizione con concessioni fisse le porta via tutte', () => checkFixedGrants(false), 120000);
});

describe('correttivo B1: concessi di schede vecchie, senza grantedBy', () => {
    it.each([ALDORI, SCION])('R7: due Dedizioni senza etichette, tolgo %s', removed => {
        const c = untag(three(true), ALDORI, SCION);
        expect(lores(c)).toEqual(['Devil@bonus', 'Dueling@bonus', `Sailing@${AGT}`]);
        const after = lowerAndRaise(c, low => removeFeat(low, removed));
        const kept = removed === ALDORI ? 'Devil Lore' : 'Dueling Lore';
        expect(ranks(after)).toEqual({ [kept]: 'legendary', 'Sailing Lore': 'legendary' });
        expect(lores(after)).toHaveLength(2);
        expect(ranks(reopen(after))).toEqual(ranks(after));
        expect(ranks(removeFeat(after, removed === ALDORI ? SCION : ALDORI))).toEqual({ 'Sailing Lore': 'legendary' });
    });

    it('R7b: stesso livello, la scelta fissa del Duellante distingue i bonus in ordine inverso', () => {
        const c = untag(three(), ALDORI, SCION);
        const feats = c.feats.map(f => f.level === 10 ? { ...f, level: 2 } : f);
        const reversed = [...feats.filter(f => f.source !== 'bonus'), ...feats.filter(f => f.source === 'bonus').reverse()];
        const after = removeFeat({ ...c, feats: reversed }, ALDORI);
        expect(ranks(after)).toEqual({ 'Devil Lore': 'legendary', 'Sailing Lore': 'legendary' });
    });

    it('R7c: dopo la migrazione della scheda vecchia resta una sola copia con la scelta del Rampollo', () => {
        const c = reopen(untag(three(), ALDORI, SCION));
        const after = removeFeat(c, ALDORI);
        expect(lores(after)).toEqual([`Devil@${SCION}`, `Sailing@${AGT}`]);
    });

    it.each([
        ['class', 'archetype', false], ['class', 'archetype', true],
        ['archetype', 'class', false], ['archetype', 'class', true],
    ] as const)('R7d: manca Dueling, Duellante in %s, Rampollo in %s, ordine inverso %s', (duelist, scion, reverse) => {
        const parents: CharacterFeat[] = [
            { featId: def(ALDORI).rawId!, level: 2, source: 'class', slotType: duelist },
            { featId: SCION, level: 2, source: 'class', slotType: scion },
        ];
        const devil: CharacterFeat = { featId: 'additional-lore', level: 2, source: 'bonus', slotType: scion, choices: ['Devil'] };
        const old = { ...rogue(), feats: [...(reverse ? parents.reverse() : parents), devil] };
        const c = reopen(old);
        expect(lores(c)).toEqual([`Devil@${SCION}`, `Dueling@${ALDORI}`]);
        const index = c.feats.findIndex(f => f.choices?.[0] === 'Devil');
        expect(getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.nameIt || e.name }, index)).toHaveLength(1);
        expect(lores(reopen(c))).toEqual(lores(c));
        expect(ranks(removeFeat(c, ALDORI))).toEqual({ 'Devil Lore': 'legendary' });
        expect(lores(removeFeat(old, ALDORI))).toEqual([`Devil@${SCION}`]);
    });

    it.each([false, true])('R7e: due concessioni libere, il posto decide e la parità resta senza etichetta (inverso %s)', reverse => {
        const parents: CharacterFeat[] = [
            { featId: SCION, level: 2, source: 'class', slotType: 'archetype' },
            { featId: 'rogue-dedication', level: 2, source: 'class', slotType: 'class', choiceMap: { skillFeat: 'additional-lore' } },
        ];
        if (reverse) parents.reverse();
        const migrated = (slotType?: CharacterFeat['slotType']) => migrateFeatIds({ ...rogue(), feats: [
            ...parents, { featId: 'additional-lore', level: 2, source: 'bonus', choices: ['Devil'], slotType },
        ] });
        expect(lores(migrated('archetype'))).toEqual([`Devil@${SCION}`]);
        expect(lores(migrated('class'))).toEqual(['Devil@rogue-dedication']);
        expect(lores(migrated())).toEqual(['Devil@bonus']);
        const sameSlot = parents.map(f => ({ ...f, slotType: 'class' as const, level: f.featId === SCION ? 2 : 4 }));
        const devil: CharacterFeat = { featId: 'additional-lore', level: 2, source: 'bonus', choices: ['Devil'], slotType: 'class' };
        expect(lores(migrateFeatIds({ ...rogue(), feats: [...sameSlot, devil] }))).toEqual([`Devil@${SCION}`]);
    });

    it('R7f: una sola concessione e due scelte indistinguibili restano senza etichetta', () => {
        const sheet: Character = { ...rogue(), feats: [
            { featId: SCION, level: 2, source: 'class', slotType: 'class' },
            { featId: 'additional-lore', level: 2, source: 'bonus', slotType: 'class', choices: ['Devil'] },
            { featId: 'additional-lore', level: 2, source: 'bonus', slotType: 'class', choices: ['Hell'] },
        ] };
        expect(lores(migrateFeatIds(sheet))).toEqual(['Devil@bonus', 'Hell@bonus']);
        expect(lores(removeFeat(sheet, SCION))).toEqual(['Devil@bonus', 'Hell@bonus']);
    });

    it.each(['slug', '_id', 'uuid', 'posizione'])(
        'R8: la Dedizione del Ladro porta via il talento di abilità scelto (%s)', format => {
            const parent = 'rogue-dedication';
            const skillFeat = format === '_id' ? def('battle-medicine').rawId!
                : format === 'uuid' ? 'Compendium.pf2e.feats-srd.Item.Battle Medicine' : 'battle-medicine';
            const sheet = untag(take(rogue(), parent, 'archetype', 2, { skillFeat }), parent);
            const c = format !== 'posizione' ? sheet : { ...sheet, feats: sheet.feats.map(f => slugOf(f) === parent
                ? { ...f, choiceMap: undefined, choices: parseFeatChoices(def(parent)).map(choice => choice.flag === 'skillFeat' ? skillFeat : '') }
                : f) };
            expect(given(c, 'battle-medicine')).toEqual(['-@bonus']);
            expect(given(removeFeat(c, parent), 'battle-medicine')).toEqual([]);
        });

    it('R4: di ogni Dedizione con concessioni fisse, senza il segno di chi li ha dati, non resta nulla', () => checkFixedGrants(true), 120000);

    const CRAFTING = 'alchemical-crafting';
    const ALCHEMIST = 'alchemist-dedication';
    const alchemist = (c = rogue()) => take(c, ALCHEMIST, 'archetype', 2);
    it.each(['normale', 'senza etichetta', 'riaperta'])('R9: la copia condivisa passa all’Erborista con la formula (%s)', mode => {
        const herbalist = 'herbalist-dedication';
        const both = take(alchemist(), herbalist, 'class', 10);
        const id = getAlchemicalCraftingFormulaOptions(both)[0].id;
        const selected = confirmAlchemicalCraftingFormula(both, 0, id);
        expect(given(selected, CRAFTING)).toEqual([`-@${ALCHEMIST}`]);
        const sheet = mode === 'riaperta' ? reopen(selected) : mode === 'normale' ? selected : untag(selected, ALCHEMIST);
        const c = { ...sheet, feats: sheet.feats.map(f => slugOf(f) === herbalist ? { ...f, planChoiceId: 'herb-10' } : f) };
        expect(getAlchemicalCraftingFormulaChoices(c)[0]).toBe(id);
        const result = removeDedicationAndArchetypeFeats(c, def(ALCHEMIST).rawId!);
        expect(result.removedFeatIds).not.toContain(CRAFTING);
        expect(given(result.character, CRAFTING)).toEqual([`-@${herbalist}`]);
        const after = lowerAndRaise(c, low => removeFeat(low, ALCHEMIST));
        expect(given(after, CRAFTING)).toEqual([`-@${herbalist}`]);
        expect(after.feats.find(f => slugOf(f) === CRAFTING)).toMatchObject({ level: 10, slotType: 'class', choiceParentId: 'herb-10' });
        expect(getAlchemicalCraftingFormulaChoices(reopen(after))[0]).toBe(id);
        expect(given(removeFeat(after, herbalist), CRAFTING)).toEqual([]);
        expect(given(selected, CRAFTING)).toEqual([`-@${ALCHEMIST}`]);
    });
    /** La scheda vecchia: il concesso della Dedizione senza il segno di chi l'ha dato */
    const old = (c: Character, featId = CRAFTING, extra: CharacterFeat[] = []): Character => ({
        ...c, feats: [...c.feats.filter(f => f.grantedBy !== ALCHEMIST), { featId, level: 2, source: 'bonus', slotType: 'archetype' }, ...extra],
    });
    const crafting = (c: Character) => c.feats.filter(f => slugOf(f) === CRAFTING).map(f => `${f.source}@${f.level}`).sort();
    const tinker = () => ensureBackgroundItemFeats({ ...rogue(), backgroundId: getBackgrounds().find(b => b.name === 'Alkenstar Tinker')!.id });
    const byHand: CharacterFeat = { featId: CRAFTING, level: 4, source: 'skill', slotType: 'skill' };

    /** Additional Lore dal background (al 1°) e dalla Dedizione del Duellante, senza il segno di chi l'ha dato (al 2°) */
    const twoLores = () => {
        const background = getBackgrounds().find(b => b.name === 'Library Dweller')!;
        const sheet = ensureBackgroundItemFeats({ ...rogue(), backgroundId: background.id });
        const index = sheet.feats.findIndex(f => slugOf(f) === 'additional-lore');
        expect(sheet.feats[index].choices?.[0]).not.toBe('Mining');
        const chosen = setFeatPlanChoice(sheet, index, 'lore', 'Mining');
        return recalculateCharacter(untag(take(chosen, ALDORI, 'archetype', 2), ALDORI));
    };

    it.each([
        ['R5: Additional Lore di background e di Dedizione vecchia: resta solo quella del background', twoLores],
        ['R5b: la stessa dopo una riapertura', () => reopen(twoLores())],
    ])('%s', (_name, build) => {
        const c = build();
        expect(ranks(c)).toHaveProperty('Dueling Lore');
        expect(lores(c)).toContain('Mining@bonus');
        expect(ranks(c)['Mining Lore']).toBe('legendary');
        const after = removeFeat(c, ALDORI);
        expect(lores(after)).toEqual(['Mining@bonus']);
        expect(ranks(after)['Mining Lore']).toBe('legendary');
        expect(ranks(after)).not.toHaveProperty('Dueling Lore');
    });

    it('R2c: R2b dopo una riapertura', () => {
        const after = removeFeat(reopen(old(alchemist(tinker()))), ALCHEMIST);
        expect(crafting(after)).toEqual(['bonus@1']);
    });

    it('R6: la voce vecchia fa anche da copia del background: se ne va e il ricalcolo la rimette al 1°', () => {
        const sheet = old(alchemist(tinker()));
        const c = { ...sheet, feats: sheet.feats.filter(f => !(slugOf(f) === CRAFTING && f.level === 1)) };
        expect(crafting(c)).toEqual(['bonus@2']);
        expect(crafting(removeDedicationAndArchetypeFeats(c, ALCHEMIST).character)).toEqual([]);
        expect(crafting(removeFeat(c, ALCHEMIST))).toEqual(['bonus@1']);
    });

    it.each([
        ['R1: scheda riaperta (slug)', () => reopen(old(alchemist())), ['bonus@2'], []],
        ['R1b: scheda importata e non riaperta (_id)', () => old(alchemist(), def(CRAFTING).rawId!), ['bonus@2'], []],
        // La concessione salta (non si prende due volte): sulla scheda c'è solo la copia del background
        ['R2: la copia del background resta', () => alchemist(tinker()), ['bonus@1'], ['bonus@1']],
        ['R2b: la voce vecchia della Dedizione se ne va, quella del background resta', () => old(alchemist(tinker())), ['bonus@1', 'bonus@2'], ['bonus@1']],
        ['R3: la copia presa a mano resta', () => old(alchemist(), CRAFTING, [byHand]), ['bonus@2', 'skill@4'], ['skill@4']],
    ])('%s', (_name, build, before, after) => {
        const c = build();
        expect(crafting(c)).toEqual(before);
        // La funzione da sola (il ricalcolo rimetterebbe la copia del background) e poi il giro della scheda
        expect(crafting(removeDedicationAndArchetypeFeats(c, ALCHEMIST).character)).toEqual(after);
        expect(crafting(removeFeat(c, ALCHEMIST))).toEqual(after);
    });
});

describe('fixture delle ricette da browser (scripts/qa/fixtures/bb1)', () => {
    const load = () => {
        const parsed = JSON.parse(readFileSync('scripts/qa/fixtures/bb1/BB1-ladro-concessi-L20.json', 'utf8'));
        return prepareStoredCharacter((Array.isArray(parsed) ? parsed[0] : parsed) as Character);
    };
    it('contiene i tre concedenti e, tolto il Duellante, restano Devil e Sailing', () => {
        const c = load();
        expect(lores(c)).toEqual([`Devil@${SCION}`, `Dueling@${ALDORI}`, `Sailing@${AGT}`]);
        // Scribing Lore viene dal background della fixture di base
        expect(ranks(c)).toEqual({ 'Devil Lore': 'legendary', 'Dueling Lore': 'legendary', 'Sailing Lore': 'legendary', 'Scribing Lore': 'trained' });
        const after = removeFeat(c, ALDORI);
        expect(ranks(after)).toEqual({ 'Devil Lore': 'legendary', 'Sailing Lore': 'legendary', 'Scribing Lore': 'trained' });
        expect(given(after, 'toughness')).toEqual([`-@${AGT}`]);
    });
    it('tolto l\'Addestramento del 13°, se ne va solo Robustezza', () => {
        const after = removeFeat(load(), AGT, 13);
        expect([given(after, 'toughness'), lores(after)]).toEqual([[], [`Devil@${SCION}`, `Dueling@${ALDORI}`, `Sailing@${AGT}`]]);
    });
});

const twoCopies = (first: string, second: string, levels: [number, number] = [13, 17]): Character => {
    let c = take(rogue(), AGT, 'ancestry', levels[0], { advancedGeneralTraining: first });
    c = take(c, AGT, 'ancestry', levels[1], { advancedGeneralTraining: second });
    return c;
};
const granted = (c: Character) => c.feats.filter(f => f.source === 'bonus' && f.grantedBy === AGT)
    .map(f => `${slugOf(f)}:${f.choices?.[0] ?? '-'}@${f.level}`).sort();

describe('difetto 2: due copie dello stesso talento, ognuna porta via il suo', () => {
    const mixed = () => twoCopies('toughness', 'additional-lore');

    it('premessa: ogni copia ha il suo concesso', () => {
        expect(granted(mixed())).toEqual(['additional-lore:-@17', 'toughness:-@13']);
    });

    it.each([
        ['E1: tolgo la copia del 13°', mixed, 13, ['additional-lore:-@17']],
        ['E2: tolgo la copia del 17°', mixed, 17, ['toughness:-@13']],
        ['E4: dopo una riapertura', () => reopen(mixed()), 13, ['additional-lore:-@17']],
        ['E5: copie prese in ordine inverso', () => twoCopies('additional-lore', 'toughness', [17, 13]), 13, ['additional-lore:-@17']],
    ])('%s', (_name, build, level, expected) => {
        expect(granted(removeFeat(build(), AGT, level))).toEqual(expected);
    });

    it.each([[13, ['Sailing', '17']], [17, ['Mining', '13']]] as const)('E3: stessa concessione con scelte diverse, tolgo il %i°', (level, [kept, keptLevel]) => {
        let c = twoCopies('additional-lore', 'additional-lore');
        const at = (l: number) => c.feats.findIndex(f => slugOf(f) === 'additional-lore' && f.level === l);
        c = setFeatPlanChoice(c, at(13), 'lore', 'Mining');
        c = setFeatPlanChoice(c, at(17), 'lore', 'Sailing');
        expect(granted(removeFeat(c, AGT, level))).toEqual([`additional-lore:${kept}@${keptLevel}`]);
    });

    it.each([
        ['E10: scelte fatte dal piano al 13° e al 17°, tolgo il 13°', false, 13, ['additional-lore:Mining@17']],
        ['E10: scelte fatte dal piano al 13° e al 17°, tolgo il 17°', false, 17, ['toughness:-@13']],
        ['E11: Doppia Classe, tolgo il 13°', true, 13, ['additional-lore:Mining@17']],
    ] as const)('%s', (_name, dual, level, expected) => {
        let c = take(take(rogue(), AGT, 'ancestry', 13), AGT, 'ancestry', 17);
        c = setFeatPlanChoice(c, rows(c)[0], 'advancedGeneralTraining', 'toughness');
        c = setFeatPlanChoice(c, rows(c)[1], 'advancedGeneralTraining', 'additional-lore');
        c = setFeatPlanChoice(c, c.feats.findIndex(f => slugOf(f) === 'additional-lore'), 'lore', 'Mining');
        if (dual) c = dualClass(c);
        expect(granted(c)).toEqual(['additional-lore:Mining@17', 'toughness:-@13']);
        expect(granted(removeFeat(c, AGT, level))).toEqual(expected);
    });

    it('E9: «Svuota slot» porta via tutte e due le copie e i loro concessi', () => {
        const cleared = clearFeatSlotType(mixed(), 'ancestry')!;
        expect([rows(cleared), granted(cleared)]).toEqual([[], []]);
    });

    it('E6: livello abbassato sotto le due copie e poi rialzato', () => {
        const after = lowerAndRaise(mixed(), low => removeFeat(low, AGT, 13));
        expect(granted(after)).toEqual(['additional-lore:-@17']);
    });

    const rows = (c: Character) => c.feats.map((f, i) => (slugOf(f) === AGT ? i : -1)).filter(i => i >= 0);
    /** La seconda copia sta in uno slot in più (generale) allo stesso livello; le scelte si fanno dal piano, che lega ogni concesso alla sua copia */
    const sameLevel = (first: string, second: string): Character => {
        let c: Character = take({ ...rogue(), extraFeatSlots: [{ type: 'general', level: 13 }] }, AGT, 'ancestry', 13);
        c = take(c, AGT, 'general', 13, undefined, { customSlot: true });
        c = setFeatPlanChoice(c, rows(c)[0], 'advancedGeneralTraining', first);
        return setFeatPlanChoice(c, rows(c)[1], 'advancedGeneralTraining', second);
    };
    /** Come sopra, ma senza chiavi del piano né tipo di slot a distinguere le copie e i loro concessi */
    const blurred = (c: Character): Character => ({
        ...c,
        feats: c.feats.map(({ planChoiceId: _key, choiceParentId: _parent, ...f }) => (f.level === 13 && f.slotType === 'general' ? { ...f, slotType: 'ancestry' as const } : f)),
    });

    it('premessa E7', () => {
        expect([granted(sameLevel('toughness', 'additional-lore')), granted(sameLevel('additional-lore', 'additional-lore'))]).toEqual([['additional-lore:-@13', 'toughness:-@13'], ['additional-lore:-@13', 'additional-lore:-@13']]);
    });

    it.each([
        ['slot diversi', 0, ['additional-lore:-@13'], (c: Character) => c],
        ['slot diversi', 1, ['toughness:-@13'], (c: Character) => c],
        ['stesso tipo di slot', 0, ['additional-lore:-@13'], blurred],
        ['stesso tipo di slot', 1, ['toughness:-@13'], blurred],
    ] as const)('E7: due copie allo stesso livello, %s, tolgo la numero %i', (_name, index, expected, shape) => {
        const c = shape(sameLevel('toughness', 'additional-lore'));
        expect(rows(c)).toHaveLength(2);
        expect(granted(remove(c, rows(c)[index]))).toEqual(expected);
    });

    it('E7b: tolgo lo slot in più: se ne va solo il concesso della sua copia', () => {
        const after = recalculateCharacter(removeExtraFeatSlot(sameLevel('toughness', 'additional-lore'), 0));
        expect(granted(after)).toEqual(['toughness:-@13']);
    });

    const namedCopies = () => lore(lore(sameLevel('additional-lore', 'additional-lore'), AGT, 'Mining'), AGT, 'Sailing');

    it.each(['chiave', 'slot'])('E7: copie distinguibili solo per %s, con i concessi in ordine inverso', criterion => {
        const sheet = namedCopies();
        const parents = sheet.feats.filter(f => slugOf(f) === AGT);
        const children = sheet.feats.filter(f => f.grantedBy === AGT).reverse();
        const c = { ...sheet, feats: [...parents, ...children].map(f => criterion === 'chiave'
            ? { ...f, slotType: 'ancestry' as const }
            : { ...f, planChoiceId: undefined, choiceParentId: undefined }) };
        expect(granted(remove(c, 0))).toEqual(['additional-lore:Sailing@13']);
        expect(granted(remove(c, 1))).toEqual(['additional-lore:Mining@13']);
    });

    it.each([0, 1])('E8: copie indistinguibili, tolgo la numero %i e resta la scelta dell’altra', index => {
        const c = blurred(namedCopies());
        expect(granted(c)).toEqual(['additional-lore:Mining@13', 'additional-lore:Sailing@13']);
        const kept = index === 0 ? 'Sailing' : 'Mining';
        const after = remove(c, rows(c)[index]);
        expect(granted(after)).toEqual([`additional-lore:${kept}@13`]);
        expect(ranks(after)).toEqual({ [`${kept} Lore`]: 'legendary' });
    });
});
