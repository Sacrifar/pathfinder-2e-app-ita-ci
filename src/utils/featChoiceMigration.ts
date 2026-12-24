import { migrateKineticistPlanChoices } from './kineticistPlanMigration';
import { migrateDesignatedWeaponPicks } from './designatedItems';
import { rememberAristocraticArmsWeapons } from './aristocraticArmsPicks';
import type { Character, CharacterFeat } from '../types';
import { getFeatById, getSpellById, getSpells } from '../data/pf2e-loader';
import { getFeatChoiceValue, parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { featIdMatches } from './featIdMatch';
import { getOwnedFeatEntries, isInactiveSecondClassGrant } from './featSlotUsage';
import { automaticSourceOf, hasChoices } from './redundantFeatCopies';
import { applyGrantedFeats } from './grantOwnership';
import { getClassNameById } from '../data/classMetadata';
import { getSpecializationById } from '../data/classSpecializations';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getAllArcaneTheses } from './wizardArcaneThesis';
import { ANIMISTIC_PRACTICES } from './animistApparitions';
import { dropRemovedWerecreatureChoices, migrateWerecreatureShape } from './werecreatureArchetype';
import { removeGunslingerArchetype } from './gunslingerArchetype';
import { removePsychicArchetype } from './psychicArchetype';
import { plannedEldritchDedication } from './rogueEldritchTrickster';
import { removeSwashbucklerArchetype } from './swashbucklerArchetype';
import { removeThaumaturgeArchetype } from './thaumaturgeArchetype';
import { migrateArmorBoostWeaponChoice } from './inventorWeapon';

/** These old modal fields belong to the Dedication alone. Class choices have their own fields. */
export function dropRemovedDedicationChoices(character: Character): Character {
    // feats-grezzo: anche una copia inattiva o futura conserva la risposta del piano.
    const owns = (slug: string) => character.feats.some(f => featIdMatches(f.featId, slug));
    if (character.psychicArchetype && !owns('psychic-dedication')) {
        // Older saves dropped the racket's entry when Dual Class was turned off.
        const { suspended, slug } = plannedEldritchDedication(character);
        if (!suspended || slug !== 'psychic-dedication') character = removePsychicArchetype(character);
    }
    if (character.gunslingerArchetype && !owns('gunslinger-dedication')) character = removeGunslingerArchetype(character);
    if (character.swashbucklerArchetype && !owns('swashbuckler-dedication')) character = removeSwashbucklerArchetype(character);
    if (character.thaumaturgeArchetype && !owns('thaumaturge-dedication')) character = removeThaumaturgeArchetype(character);
    return character;
}

/** Normalize the dialog's old positional/raw-id/bare-flag choices without discarding unknown data.
 * Runs on recalculation, including imported characters and choices above the current level.
 */
export function migrateFeatPlanChoices(character: Character): Character {
    // First: the type of a removed Werecreature Dedication must not be imported into a Dedication taken again (below); its shape goes too
    character = dropRemovedWerecreatureChoices(character);
    // then the shape older sheets saved in the window or in the old menu becomes the panel tick
    character = migrateWerecreatureShape(character);
    character = migrateKineticistPlanChoices(character);
    // Signature Weapon: the pick was the slug of the weapon's name, now the instanceId of one inventory object (designatedItems.ts)
    character = migrateDesignatedWeaponPicks(character, 'signature-weapon');
    // Aristocratic Arms: next to each pick, the weapon of its copy, so the selected type stays when the copy leaves the inventory (aristocraticArmsPicks.ts)
    character = rememberAristocraticArmsWeapons(character);
    // Armor innovation, Offensive Boost: the chosen weapon was saved by name, now by the instanceId of its entry (inventorWeapon.ts)
    character = migrateArmorBoostWeaponChoice(character);
    const specs = (Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId]).filter((id): id is string => !!id).map(getSpecializationById);
    const className = getClassNameById(character.classId);
    if (className === 'Wizard' && Array.isArray(character.classSpecializationId) && !character.wizardArcaneSchool) {
        const school = getAllArcaneSchools().find(o => specs.some(spec => o.name === spec?.name));
        if (school) character = { ...character, wizardArcaneSchool: school.id };
    }
    if (className === 'Wizard' && !character.wizardArcaneThesis) {
        const thesis = getAllArcaneTheses().find(o => specs.some(spec => o.name === spec?.name));
        if (thesis) character = { ...character, wizardArcaneThesis: thesis.id };
    }
    if (className === 'Animist' && !character.animistApparitions?.animisticPractice) {
        const practice = Object.values(ANIMISTIC_PRACTICES).find(o => specs.some(spec => o.name === spec?.name));
        if (practice) character = { ...character, animistApparitions: { boundApparitions: [], ...character.animistApparitions, animisticPractice: practice.id } };
    }
    let changed = false;
    const repaired: CharacterFeat[] = [];
    const feats = character.feats.map((entry): CharacterFeat => {
        const feat = getFeatById(entry.featId);
        if (!feat) return entry;
        const parsed = feat.id === 'dragon-disciple-dedication' && entry.choices?.some(v => v.startsWith('dragonType:')) ? [] : parseFeatChoices(feat);
        const map = { ...entry.choiceMap };
        const values = [...(entry.choices || [])];
        let updated = false;
        if (feat.id === 'methodical-magic' && !map.spell1) {
            const oldKey = Object.keys(map).find(k => k === 'spell' || /_spell_\d+$/.test(k));
            const old = oldKey ? map[oldKey] : values[0];
            const spell = getSpellById(old) || getSpells().find(s => s.name.toLowerCase().replace(/\s+/g, '-') === old);
            if (spell) { map.spell1 = spell.id; updated = true; }
        }
        // Older class modals stored these picks outside the feat. Import them once into its child slots.
        const legacy: Record<string, string | undefined> = feat.id === 'gunslinger-dedication' ? { way: character.gunslingerArchetype?.selectedWay }
            : feat.id === 'psychic-dedication' && canImportPsychicChoices(character, entry) ? { consciousMind: character.psychicArchetype?.selectedConsciousMind, psiCantrip: character.psychicArchetype?.selectedPsiCantrips?.[0] }
            : feat.id === 'swashbuckler-dedication' ? { swashbucklersStyle: character.swashbucklerArchetype?.selectedStyle }
            : feat.id === 'thaumaturge-dedication' ? { implement: character.thaumaturgeArchetype?.selectedImplement }
            : feat.id === 'werecreature-dedication' ? { werecreatureDedication: character.werecreatureArchetype?.selectedType } : {};
        // A shared modal must not turn a blank row into a partial one or
        // complete a player's partial answer. Import it only in the absence
        // of any row-specific answers.
        const modal = Object.entries(legacy);
        const copies = modal.some(([, v]) => v) && !isInactiveSecondClassGrant(character, entry)
            ? getOwnedFeatEntries(character).filter(f => getFeatById(f.featId) === feat) : [];
        if (copies.length > 1 && !copies.some(automaticSourceOf) && copies.some(hasChoices)) {
            // Old automatic imports saved only bare flags and their positional
            // mirror. An indexed key, even with the same value, is a plan edit.
            const keys = Object.keys(map);
            const mirror = keys.length > 0 && keys.every(k => map[k] && map[k] === legacy[k])
                && values.every((v, i) => !v || map[parsed[i]?.flag] === v);
            const otherAnswer = (value: string) => value && !keys.some(k => map[k] === value);
            if (mirror && copies.some(f => f !== entry && keys.every(k => getFeatChoiceValue(f, feat, k) === map[k])
                && (f.choices?.some(otherAnswer) || Object.values(f.choiceMap ?? {}).some(otherAnswer)))) {
                changed = true;
                return { ...entry, choices: [], choiceMap: {} };
            }
        } else {
            for (const [flag, value] of modal) {
                if (value && !getFeatChoiceValue(entry, feat, flag)) { map[flag] = value; updated = true; }
            }
        }
        const mappedValues = parsed.map((choice, index) => getFeatChoiceValue({ choiceMap: map }, feat, choice.flag, index));
        parsed.forEach((choice, index) => {
            const positionalValue = entry.choices?.[index];
            // Selection/import can store Object.values(choiceMap), a compact array. A value
            // explicitly mapped to another slot must not fill an unanswered positional slot.
            const mappedElsewhere = positionalValue !== undefined && mappedValues.some((value, other) => other !== index && value === positionalValue);
            const value = mappedValues[index] ?? (mappedElsewhere ? undefined : positionalValue);
            // Empty indexed picks disambiguate repeated flags; other blanks stay unanswered.
            const repeated = parsed.filter(c => c.flag === choice.flag).length > 1;
            if (value === undefined || (value === '' && !repeated)) {
                if (mappedElsewhere && values[index] !== '') { values[index] = ''; updated = true; }
                return;
            }
            const key = `${feat.id}_${choice.flag}_${index}`;
            if (getFeatChoiceValue({ choiceMap: map }, feat, choice.flag, index) === undefined) { map[key] = value; updated = true; }
            if (values[index] !== value) { values[index] = value; updated = true; }
        });
        // A picker or an old save can supply the same grant twice, by slug and ID.
        // Keep the first answer and clear all aliases of the repeated box.
        let duplicate = false;
        parsed.forEach((choice, i) => {
            if (choice.type !== 'feat' || !values[i] || !choice.distinctFromFlags?.some(flag => {
                const j = parsed.findIndex(c => c.flag === flag);
                return j >= 0 && j < i && values[j] && featIdMatches(values[j], values[i]);
            })) return;
            values[i] = '';
            for (const key of Object.keys(map)) {
                if (key === choice.flag || key.replace(/_\d+$/, '').endsWith(`_${choice.flag}`)) map[key] = '';
            }
            duplicate = true;
        });
        if (!updated && !duplicate) return entry;
        changed = true;
        const result = { ...entry, choices: Array.from(values, value => value ?? ''), choiceMap: map };
        if (duplicate) repaired.push(result);
        return result;
    });
    let result = changed ? { ...character, feats } : character;
    for (const parent of repaired) {
        const feat = getFeatById(parent.featId)!;
        result = { ...result, feats: applyGrantedFeats(result, result.feats, feat, parseGrantedItems(feat),
            parent.choiceMap, parent.level, parent.slotType, parent.featId, parent.planChoiceId) };
    }
    return result;
}

/** When the racket is suspended the legacy modal belongs to it, not to a newly picked copy. */
export function canImportPsychicChoices(character: Character, entry: CharacterFeat): boolean {
    const { suspended, slug } = plannedEldritchDedication(character);
    if (!suspended || slug !== 'psychic-dedication') return true;
    return isInactiveSecondClassGrant(character, entry)
        && !character.feats.some(f => !isInactiveSecondClassGrant(character, f) && featIdMatches(f.featId, slug));
}
