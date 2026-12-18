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

/** Come il selettore dei talenti della scheda */
const take = (c: Character, slug: string, slotType: Slot, level: number, choices?: Record<string, string>,
    more: { slotIndex?: number; customSlot?: boolean } = {}): Character => {
    const feat = def(slug);
    const source = slotType === 'archetype' ? 'class' : slotType;
    return applyFeatSelection(c, { feat, source, slotType, level, choices, grantedItems: parseGrantedItems(feat), customSlot: more.customSlot }, more.slotIndex ?? 0)!;
};

/** Sceglie la Conoscenza della copia di Additional Lore concessa da `granter` (casella del piano) */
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
        // Le Conoscenze dei talenti rimasti tengono il loro grado; se ne va solo quella del Duello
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

    it('D10: Sage Jotunborn + Eagle Knight: la Conoscenza del retaggio resta', () => {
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
