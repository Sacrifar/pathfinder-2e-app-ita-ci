import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureByName } from '../data/classFeatures';
import { getAncestries, getFeatById, getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { applyClassSpecializationSelection } from './characterSelections';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { featHasPlanChildren } from './featPlanChoicePreview';
import { getSlotFeats } from './featOffers';
import { getOwnedFeatIds } from './heritageFeatChoices';
import { getFeatSlotRows } from './featSlotRows';
import { getEffectiveFeats } from './featSlotUsage';
import { applyFeatSelection } from './featSelection';
import { planGrantedFeatRemoval } from './grantOwnership';
import { migrateFeatIds, removeDedicationAndArchetypeFeats, removeSingleDedicationEntry } from './archetypeDedication';
import { isGrantedFeatEntry, hasOnlyGrantedCopies } from './backgroundItemFeats';
import { summarizeClearSlot } from './clearFeatSlotConfirm';
import { getDomainInitiateSlots, setDomainInitiateChoice } from './clericDomainSystem';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { makePrintTranslator } from './printSheet';
import { getChoiceOptions } from './featChoiceOptions';
import { isFeatAvailableForCharacter } from './featAvailability';
import { getWidespreadFeatSlots, setWidespreadFascination } from './necromancerThralls';
import { spellsPickedByOtherCopies } from './repeatableChoiceCopies';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { applyKineticistJunctionSelection } from './kineticistJunctionSelection';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { setFeatSkillChoice } from './mobileSheetUpdates';
import { getHellknightOrder, needsHellknightOrder } from './hellknightOrderBenefits';
import { extractAllGrantedSkills } from './dedicationAnalyzer';
import { getSpellMasteryChoices } from './wizardSpellbook';
import { ensureClassArchetypeDedication } from './classArchetypeDedication';

const labels = { language: 'en' as const, t: makePrintTranslator('en'), getName: (e: { name: string }) => e.name };
const plan = (c: Character) => getFeatPlanChoices(c, labels);
const ids = (slug: string) => [slug, getFeatById(slug)!.rawId!];
const druid = 'druid-dedication';
const tag = 'second-class:eldritch-trickster';
const toggle = (c: Character, dualClass: boolean) => recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass } });
const fighter = (): Character => ({ ...createEmptyCharacter(), level: 10, classId: getClassIdByName('Fighter')!,
    ancestryId: getAncestries().find(a => a.name === 'Human')!.id, abilityBaseScores: { wis: 14 } });

function suspended(featId: string) {
    const on = toggle({ ...fighter(), secondaryClassId: getClassIdByName('Rogue')!,
        secondaryClassSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'druid' }, true);
    const picked = plan(on).find(b => b.id.endsWith('-druidicOrder'))!.select(on, 'leaf-order');
    return toggle({ ...picked, feats: picked.feats.map(f => f.featId === druid ? { ...f, featId } : f) }, false);
}

const manual = (featId: string, level = 4): CharacterFeat => ({ featId, level, slotType: 'class', source: 'class' });
const multi = (): CharacterFeat => ({ featId: 'multitalented', level: 9, source: 'ancestry', slotType: 'ancestry' });
const copies = (c: Character) => getEffectiveFeats(c).filter(f => getFeatById(f.featId)?.id === druid);

function visible(c: Character) {
    return {
        owned: getOwnedFeatIds(c),
        offer: getSlotFeats(getFeats(), { character: c, category: 'class', slotCategory: 'class', classId: c.classId, level: 10 }).map(f => f.id),
        grants: getEffectiveFeats(c).map(f => [f.featId, f.level, f.grantedBy, f.choices]),
        boxes: [...plan(c), ...getFeaturePlanChoices(c, labels)].map(b => [b.prompt, b.value, b.options.map(o => o.value)]),
        slots: Array.from({ length: 10 }, (_, i) => getFeatSlotRows(c, i + 1).map(r => [r.slot.type, r.feat?.featId])),
        skills: c.skills, hp: c.hitPoints, spells: c.spellcasting, tracking: c.archetypeDedications,
    };
}

it('Multitalented concede la Dedizione al 9° e la scheda equivale a quella senza voce sospesa', () => {
    for (const id of ids(druid)) {
        const c = suspended(id);
        const take = (feats: CharacterFeat[]) => recalculateCharacter({ ...c, feats: [...feats, multi()] });
        const before = take(c.feats);
        const control = take(c.feats.filter(f => f.grantedBy !== tag));
        const select = (pg: Character) => {
            const box = plan(pg).find(b => b.id.endsWith('-multitalented'))!;
            expect(box.options.map(o => o.value)).toContain(druid);
            return box.select(pg, druid);
        };
        expect.soft(visible(before), id).toEqual(visible(control));
        const after = select(before);
        expect.soft(copies(after), id).toMatchObject([{ level: 9, grantedBy: 'multitalented' }]);
        expect.soft(visible(after), id).toEqual(visible(select(control)));
        expect.soft(after.skills.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
        const reopened = prepareStoredCharacter(after);
        expect(copies({ ...reopened, level: 8 })).toEqual([]);
        expect.soft(copies({ ...reopened, level: 9 })).toHaveLength(1);
        const back = toggle(reopened, true);
        expect.soft(back.feats.filter(f => f.featId === druid)).toHaveLength(2);
        expect(back.feats.find(f => f.grantedBy === 'eldritch-trickster')?.choices).toContain('leaf-order');
    }
});

it('la scelta con risposte e la modifica della copia attiva lasciano intatta la concessione del racket', () => {
    for (const id of ids(druid)) {
        const c = suspended(id);
        const frozen = c.feats.find(f => f.grantedBy === tag)!;
        const picked = applyFeatSelection(c, { source: 'class', slotType: 'class', level: 4, feat: getFeatById(id)!, choices: { druidicOrder: 'animal-order' } }, 0)!;
        expect.soft(copies(picked), id).toMatchObject([{ level: 4, choices: ['animal-order'] }]);
        expect.soft(picked.feats.find(f => f.grantedBy === tag)).toEqual(frozen);
        const sameLevel = recalculateCharacter({ ...c, feats: [...c.feats, manual(id, 1)] });
        expect.soft(sameLevel.feats.find(f => f.grantedBy === tag), id).toEqual(frozen);
        const index = c.feats.indexOf(frozen);
        expect.soft(setFeatPlanChoice(c, index, 'druidicOrder', 'animal-order').feats[index]).toEqual(frozen);
    }
});

it('Svuota e rimozione non considerano trattenuta la Dedizione e conservano la risposta sospesa', () => {
    for (const id of ids(druid)) {
        const off = suspended(id);
        const c = recalculateCharacter({ ...off, feats: [...off.feats, manual(id), manual('basic-druid-spellcasting', 6)] });
        const summary = summarizeClearSlot(c, 'class');
        expect.soft(summary.hasDedication).toBe(true);
        expect.soft(summary.feats.some(f => f.retained)).toBe(false);
        expect.soft(removeSingleDedicationEntry(c, id) === null).toBe(true);
        const removed = removeDedicationAndArchetypeFeats(c, id);
        expect.soft(removed.character.feats).toEqual(off.feats);
        expect.soft(removed.removedFeatIds).toContain(id);
    }
});

it('il ripristino di una concessione coperta torna a Multitalented dopo la rimozione manuale', () => {
    for (const id of ids(druid)) {
        const c = suspended(id);
        const pick = manual(id);
        const parent = { ...multi(), choiceMap: { multitalented: druid } };
        const removal = planGrantedFeatRemoval({ ...c, feats: [...c.feats, parent, pick] }, [pick]);
        expect.soft(removal.restored.get(pick), id).toMatchObject({ level: 9, grantedBy: 'multitalented' });
    }
});

it('la specializzazione di prima classe concede sia alla scelta sia al ricalcolo', () => {
    const spec = getClassFeatureByName('Weapon Innovation')!.id;
    for (const slug of ['shield-block', 'inventor']) for (const featId of ids(slug)) {
        const c = { ...fighter(), classId: getClassIdByName('Inventor')!, feats: [
            { ...manual(featId, 1), grantedBy: 'second-class:specialization:old' }] };
        const selected = applyClassSpecializationSelection(c, spec);
        const has = (pg: Character) => pg.feats.some(f => f.grantedBy === 'specialization:' + spec && f.featId === slug);
        expect.soft(has(selected), featId).toBe(true);
        if (slug === 'shield-block') expect.soft(has(recalculateCharacter({ ...c, classSpecializationId: spec })), featId).toBe(true);
    }
});

it('il dominio sospeso non occupa la casella, non riserva la risposta e il selettore anticipa la nuova casella', () => {
    for (const featId of ids('domain-initiate')) {
        const frozen: CharacterFeat = { featId, level: 1, source: 'bonus', grantedBy: 'second-class:doctrine:cloistered', choices: ['healing'] };
        const off = { ...fighter(), feats: [frozen] };
        expect.soft(featHasPlanChildren(featId, off, labels)).toBe(true);
        const c = { ...off, feats: [frozen, manual(featId)] };
        expect.soft(getDomainInitiateSlots(c).map(s => s.index)).toEqual([1]);
        expect.soft(setDomainInitiateChoice(c, 1, 'healing').feats[1].choices).toEqual(['healing']);
        expect.soft(setDomainInitiateChoice(c, 0, 'death').feats[0]).toEqual(frozen);
        expect.soft(plan(c).filter(b => b.parentId === 'feat-1').flatMap(b => b.options.map(o => o.value))).toContain('healing');
    }
});

it('il compagno del Druido viene chiesto sulla copia attiva, mai su quella sospesa', () => {
    for (const featId of ids('animal-companion')) {
        const frozen = { ...manual(featId, 1), grantedBy: 'second-class:specialization:order_animal' };
        const c = { ...fighter(), feats: [frozen, manual(featId)] };
        expect.soft(getFeaturePlanChoices(c, labels).find(b => b.id === 'companion-druid-type')?.parentId, featId).toBe('feat-1');
    }
});

// Exercise the shared readers with tagged entries independently of today's specialization table.
function withSuspendedCopy(featId: string, picks: Partial<CharacterFeat> = {}): Character {
    return { ...fighter(), feats: [{ ...manual(featId, 1), grantedBy: 'second-class:specialization:test', ...picks }, manual(featId, 1)] };
}

it('tetto Custom e vincoli di scelta distinti ignorano la copia sospesa', () => {
    const custom = { ...getFeatById('additional-lore')!, id: 'custom:twice', rawId: undefined, maxTakable: 2 };
    expect.soft(isFeatAvailableForCharacter(withSuspendedCopy(custom.id), custom, 1).available).toBe(true);
    for (const id of ids('multitalented')) {
        const c = withSuspendedCopy(id, { choiceMap: { multitalented: druid } });
        const choice = { flag: 'multitalented', prompt: '', distinctOwnerFeatId: 'multitalented' };
        expect.soft(getChoiceOptions({ ...choice, type: 'string', options: [{ value: druid, label: druid }] }, c)).toContain(druid);
        expect.soft(getChoiceOptions({ ...choice, type: 'feat', filter: { level: 2 } }, c)).toContain(druid);
    }
});

it('le copie ripetibili non prenotano incantesimo, società o posizione di acquisizione', () => {
    for (const id of ids('reclaimant-plea')) {
        const c = withSuspendedCopy(id, { choiceMap: { spell1: 'light' } });
        expect.soft(spellsPickedByOtherCopies(c, 1, getFeatById(id)!, ['spell1'])).toEqual([]);
    }
    for (const id of ids('secret-speech')) {
        const c = withSuspendedCopy(id, { choiceMap: { secretSociety: 'lacunafex' } });
        expect.soft(plan(c)[0].options.map(o => o.value)).toContain('lacunafex');
    }
    for (const id of ids('versatile-mutation')) {
        const c = withSuspendedCopy(id);
        expect.soft(plan(c).map(b => b.choiceIndex)).toEqual([0]);
    }
});

it('i lettori per indice modificano il talento attivo e lasciano le altre risposte al loro posto', () => {
    for (const id of ids('widespread-fascination')) {
        const c = withSuspendedCopy(id, { choices: ['blood'] });
        expect.soft(getWidespreadFeatSlots(c).map(s => s.index)).toEqual([1]);
        expect.soft(setWidespreadFascination(c, 1, 'blood').feats[1].choices).toEqual(['blood']);
    }
    for (const id of ids('assurance')) {
        const c = withSuspendedCopy(id);
        const result = setFeatSkillChoice(c, id, 1, 'assurance', 'Athletics');
        expect.soft(result.feats[1].choices).toEqual(['Athletics']);
        expect.soft(result.feats[0]).toEqual(c.feats[0]);
    }
});

it('il Cineta offre l’impulso sia al cancello sia alla soglia e riceve il talento di giunzione', () => {
    const classId = getClassIdByName('Kineticist')!;
    const gate = getSpecializationsForClass(classId)[0].options.find(g => getKineticistElementFromGateId(g.id) === 'air')!;
    const make = (id: string): Character => ({ ...fighter(), classId, classSpecializationId: gate.id, kineticistGateMode: 'single',
        kineticistJunctions: { 5: { choice: 'expand_the_portal' } }, feats: [withSuspendedCopy(id).feats[0]] });
    for (const id of ids('aerial-boomerang')) {
        const slots = getKineticistPlanChoices(make(id), labels);
        for (const slot of ['kinetic-gate-impulse-0', 'kinetic-threshold-5-impulse']) {
            expect.soft(slots.find(b => b.id === slot)?.options.map(o => o.value)).toContain('aerial-boomerang');
        }
    }
    for (const id of ids('experienced-smuggler')) {
        const c = applyKineticistJunctionSelection(make(id), 5, { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] });
        expect.soft(getEffectiveFeats(c).some(f => f.featId === 'experienced-smuggler')).toBe(true);
        const other = applyKineticistJunctionSelection({ ...make(id), classId: fighter().classId }, 5,
            { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] });
        expect.soft(getEffectiveFeats(other).some(f => f.featId === 'experienced-smuggler')).toBe(true);
    }
});

it('una Dedizione sospesa non rivendica un vecchio bonus né impedisce di rimuovere un orfano', () => {
    for (const id of ids('wrestler-dedication')) {
        const parent = withSuspendedCopy(id).feats[0];
        const bonus: CharacterFeat = { featId: 'titan-wrestler', source: 'bonus', level: 1 };
        const c = { ...fighter(), feats: [parent, bonus] };
        expect.soft(migrateFeatIds(c).feats[1].grantedBy).toBeUndefined();
        expect.soft(isGrantedFeatEntry(c, { ...bonus, grantedBy: 'wrestler-dedication' })).toBe(false);
        expect.soft(hasOnlyGrantedCopies(c, getFeatById(id)!)).toBe(false);
    }
});

it('la Dedizione di archetipo di classe e il suo talento fisso non vengono coperti', () => {
    for (const slug of ['seneschal-witch-dedication', "witch's-charge"]) for (const id of ids(slug)) {
        const c = recalculateCharacter({ ...fighter(), classId: getClassIdByName('Witch')!, classSpecializationId: 'seneschal',
            feats: [withSuspendedCopy(id).feats[0]] });
        expect.soft(getEffectiveFeats(c).some(f => f.featId === slug), id).toBe(true);
    }
});

it('una fonte sospesa non tiene in gioco un bonus orfano di archetipo di classe', () => {
    for (const id of ids('seneschal-witch-dedication')) {
        const frozen = withSuspendedCopy(id).feats[0];
        const orphan: CharacterFeat = { featId: "witch's-charge", level: 2, source: 'bonus', grantedBy: 'seneschal-witch-dedication' };
        expect.soft(ensureClassArchetypeDedication({ ...fighter(), feats: [frozen, orphan] }).feats).toEqual([frozen]);
    }
});

it('le Sapienze della copia sospesa restano tra i suggerimenti per la nuova copia', () => {
    const feat = 'additional-lore';
    const options = (c: Character) => plan(c).find(b => b.id.endsWith('-lore'))!.options.map(o => o.value);
    const expected = options({ ...fighter(), feats: [manual(feat, 1)] });
    expect(expected.length).toBeGreaterThan(0);
    for (const id of ids(feat)) {
        expect.soft(options(withSuspendedCopy(id, { choices: [expected[0]] }))).toEqual(expected);
    }
});

it('una nuova Dedizione dello Psichico parte senza risposte importate dalla concessione sospesa', () => {
    for (const featId of ids('psychic-dedication')) {
        const c = toggle({ ...fighter(), secondaryClassId: getClassIdByName('Rogue')!,
            secondaryClassSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'psychic' }, true);
        const mind = plan(c).find(b => b.id.endsWith('-consciousMind'))!.select(c, 'the-distant-grasp');
        const psi = plan(mind).find(b => b.id.endsWith('-psiCantrip'))!;
        const off = toggle(psi.select(mind, psi.options[0].value), false);
        const next = recalculateCharacter({ ...off, feats: [...off.feats, manual(featId)] });
        expect.soft(plan(next).filter(b => /-(consciousMind|psiCantrip)$/.test(b.id)).map(b => b.value)).toEqual(['', '']);
        expect.soft(next.feats.find(f => f.grantedBy === tag)).toEqual(off.feats.find(f => f.grantedBy === tag));
    }
});

it('riaprire la risposta di Multitalented salvata senza concessione ripara la copia mancante', () => {
    for (const id of ids(druid)) {
        const c = suspended(id);
        const saved = prepareStoredCharacter({ ...c, feats: [...c.feats, { ...multi(), choiceMap: { multitalented: druid } }] });
        expect.soft(copies(saved)).toMatchObject([{ level: 9, grantedBy: 'multitalented' }]);
    }
});

it('la fonte sospesa non alimenta l’anteprima delle abilità, i benefici dell’ordine o il dominio', () => {
    for (const id of ids(druid)) {
        const c = withSuspendedCopy(id, { choices: [getClassFeatureByName('Leaf Order')!.id] });
        expect.soft(extractAllGrantedSkills(getFeatById(id)!, c)).not.toContain('Diplomacy');
    }
    for (const id of ids('hellknight-dedication')) {
        const c = withSuspendedCopy(id, { choiceMap: { hellknightOrder: 'nail' } });
        expect.soft(getHellknightOrder(c)).toBeUndefined();
    }
    for (const id of ids('order-training')) {
        const c = { ...fighter(), feats: [withSuspendedCopy(id).feats[0], { ...manual('hellknight-dedication'), choiceMap: { hellknightOrder: 'nail' } }] };
        expect.soft(needsHellknightOrder(c)).toBe(false);
        expect.soft(recalculateCharacter(c).feats.some(f => f.grantedBy === 'order-training')).toBe(false);
    }
    for (const id of ids('dedication-to-the-five')) {
        const c = recalculateCharacter({ ...fighter(), feats: [withSuspendedCopy(id).feats[0]] });
        expect.soft(c.feats.some(f => f.grantedBy === 'dedication-to-the-five')).toBe(false);
    }
});

it('il piano non conta un quarto ikon o caselle dedicate sospese e il libro legge la copia attiva', () => {
    for (const id of ids('additional-ikon')) {
        const c = { ...fighter(), classId: getClassIdByName('Exemplar')!, feats: [withSuspendedCopy(id).feats[0]] };
        expect.soft(getFeaturePlanChoices(c, labels).some(s => s.id === 'exemplar-ikon-3')).toBe(false);
    }
    for (const id of ids('runic-tattoo')) {
        const c = withSuspendedCopy(id);
        expect.soft(getFeaturePlanChoices(c, labels).some(s => s.parentId === 'feat-0')).toBe(false);
    }
    for (const id of ids('spell-mastery')) {
        expect.soft(getSpellMasteryChoices(withSuspendedCopy(id, { choices: ['light'] }))).toEqual([]);
    }
});
