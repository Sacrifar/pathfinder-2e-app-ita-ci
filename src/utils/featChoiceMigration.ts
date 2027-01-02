import { migrateKineticistPlanChoices } from './kineticistPlanMigration';
import { migrateDesignatedWeaponPicks } from './designatedItems';
import { rememberAristocraticArmsWeapons } from './aristocraticArmsPicks';
import type { Character, CharacterFeat } from '../types';
import { withDefaultFeatSlot } from '../types/character';
import { getAncestryById, getFeatById, getSpellById, getSpells, type LoadedFeat } from '../data/pf2e-loader';
import { getFeatChoiceValue, isAnswerKey, parseFeatChoices, parseGrantedItems, weightOfExperienceLore } from './featChoiceParsing';
import { skills } from '../data/skills';
import { featIdMatches } from './featIdMatch';
import { sameSpellChoice } from './featSpellChoices';
import { getOwnedFeatEntries, isSuspendedFeatGrant } from './featSlotUsage';
import { automaticSourceOf, grantParents, hasChoices } from './redundantFeatCopies';
import { normalizeLoreName } from './loreNames';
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

/** Whether a saved row answers the box in any form. A position holding a value mapped to another box is a compact array, not an answer.
 * Under a key of no box it still is one: a ChoiceSet without a flag (Werecreature) used to be saved as «choice».
 * `modalFlags`: the boxes of the old modal, some of which are not ChoiceSets (the psi cantrip). */
function answersBox(entry: CharacterFeat, feat: LoadedFeat, flag: string, modalFlags: string[]): boolean {
    const mapped = Object.entries(entry.choiceMap ?? {}).filter(([, value]) => value);
    if (mapped.some(([key]) => isAnswerKey(key, flag))) return true;
    const boxes = parseFeatChoices(feat).map(c => c.flag);
    const positional = entry.choices?.[boxes.indexOf(flag)];
    const others = [...boxes, ...modalFlags].filter(other => other !== flag);
    return !!positional && !mapped.some(([key, value]) => value === positional && others.some(other => isAnswerKey(key, other)));
}

/** Pin just the choices tied to inventory copies, also on the full snapshot of a sheet missing definitions. */
export function migrateInventoryChoices(character: Character): Character {
    // Signature Weapon: the pick was the slug of the weapon's name, now the instanceId of one inventory object (designatedItems.ts)
    character = migrateDesignatedWeaponPicks(character, 'signature-weapon');
    // Aristocratic Arms: next to each pick, the weapon of its copy, so the selected type stays when the copy leaves the inventory (aristocraticArmsPicks.ts)
    character = rememberAristocraticArmsWeapons(character);
    // Armor innovation, Offensive Boost: the chosen weapon was saved by name, now by the instanceId of its entry (inventorWeapon.ts)
    return migrateArmorBoostWeaponChoice(character);
}

const itemPlaceholder = (value: string) => typeof value === 'string' && /^\{item\|[^{}]+\}$/.test(value.trim());

/** Generic Lore may have been picked by the player. Keep it saved, but don't present it as a specific skill. */
export function isAssurancePreset(entry: CharacterFeat, value: string): boolean {
    if (itemPlaceholder(value)) return true;
    if (typeof value !== 'string' || value.trim().toLowerCase() !== 'lore') return false;
    const parent = getFeatById(entry.grantedBy)?.id;
    return parent === 'weight-of-experience' || parent === 'gnome-obsession';
}

/** Drop only the template, before a mapped choice can overwrite a real positional answer (or vice versa). */
function withoutAssuranceTemplate(entry: CharacterFeat): CharacterFeat {
    const id = getFeatById(entry.featId)?.id;
    if (id !== 'assurance' && id !== 'weight-of-experience'
        && !(id === 'additional-lore' && getFeatById(entry.grantedBy)?.id === 'gnome-obsession')) return entry;
    const templates = Object.entries(entry.choiceMap ?? {}).filter(([key, value]) => itemPlaceholder(value)
        && (id === 'assurance' ? isAnswerKey(key, 'assurance') : isAnswerKey(key, 'lore') || isAnswerKey(key, 'skill')));
    if (!templates.length && !entry.choices?.some(itemPlaceholder)) return entry;
    const map = { ...entry.choiceMap };
    for (const [key] of templates) delete map[key];
    return { ...entry, choiceMap: map, choices: entry.choices?.map(v => itemPlaceholder(v) ? '' : v) };
}

/** Only a concrete answer overrides a saved Assurance. Quah Bond uses the baseline in recalculateSkills. */
function assuranceLink(entry: CharacterFeat, rows: CharacterFeat[]) {
    if (!entry.grantedBy) return;
    const feat = getFeatById(entry.featId);
    if (feat?.id !== 'assurance') return;
    const parent = getFeatById(entry.grantedBy);
    if (parent?.id === 'quah-bond') return { locked: true };
    if (parent?.id !== 'weight-of-experience' && parent?.id !== 'gnome-obsession') return;
    const owner = grantParents(rows.filter(f => getFeatById(f.featId) === parent), entry)[0];
    if (!owner) return;
    const saved = getFeatChoiceValue(entry, feat, 'assurance');
    const unanswered = !saved || isAssurancePreset(entry, saved);
    if (parent.id === 'weight-of-experience') {
        const skill = getFeatChoiceValue(owner, parent, 'skill')?.trim();
        if (skill?.toLowerCase() === 'lore') {
            const value = weightOfExperienceLore(owner, parent);
            return { locked: !!value, value };
        }
        const value = skills.some(s => s.id === skill?.toLowerCase()) ? skill : undefined;
        return { locked: !!value || unanswered, value };
    }
    const lore = rows.find(f => getFeatById(f.featId)?.id === 'additional-lore'
        && getFeatById(f.grantedBy) === parent && f.choiceParentId === entry.choiceParentId && f.level === entry.level);
    const name = lore && normalizeLoreName(getFeatChoiceValue(lore, getFeatById(lore.featId)!, 'lore') ?? '');
    const value = name && name !== 'Lore' ? name : undefined;
    return { locked: !!value || unanswered, value };
}

export function linkedAssurance(entry: CharacterFeat, rows: CharacterFeat[]) {
    return assuranceLink(entry, rows)?.locked;
}

function withAssurance(entry: CharacterFeat, value: string): CharacterFeat {
    const map = { ...entry.choiceMap };
    for (const key of Object.keys(map)) if (isAnswerKey(key, 'assurance')) delete map[key];
    return { ...entry, choices: [value], choiceMap: { ...map, assurance_assurance_0: value } };
}

/** Only an explicit edit can clear a derived answer. Opening an incomplete sheet must keep legacy picks. */
export function clearDerivedAssurance(before: CharacterFeat[], after: CharacterFeat[]): CharacterFeat[] {
    return after.map(entry => {
        const old = assuranceLink(entry, before)?.value;
        if (!old || entry.choices?.[0] !== old || assuranceLink(entry, after)?.value) return entry;
        return withAssurance(entry, '');
    });
}

function grantAnswer(entry: CharacterFeat, feat: LoadedFeat, rows: CharacterFeat[]): CharacterFeat {
    if (!entry.grantedBy || entry.source !== 'bonus') return entry;
    const parent = getFeatById(entry.grantedBy);
    if (!parent) return entry;
    const value = assuranceLink(entry, rows)?.value;
    if (value) {
        if (entry.choices?.[0] === value && getFeatChoiceValue(entry, feat, 'assurance') === value) return entry;
        return withAssurance(entry, value);
    }
    if (hasChoices(entry) || !((parent.id === 'seasong' && feat.id === 'virtuosic-performer')
        || (parent.id === 'web-weaver' && feat.id === 'specialty-crafting'))) return entry;
    const preset = parseGrantedItems(parent).find(g => g.uuid.endsWith('.' + feat.name))?.preselectChoices;
    if (!preset) return entry;
    const map = { ...entry.choiceMap };
    for (const key of Object.keys(map)) if (Object.keys(preset).some(flag => isAnswerKey(key, flag))) delete map[key];
    return { ...entry, choiceMap: { ...map, ...preset } };
}

// The ancestry feature, not the Azarketi feat with the same name. Keep the player's own copies on ancestry changes.
function syncAquaticAdaptation(character: Character): Character {
    const tag = 'ancestry-feature:aquatic-adaptation';
    const active = character.ancestryId && getAncestryById(character.ancestryId)?.featureNames?.includes('Aquatic Adaptation');
    // feats-grezzo: aggiorna la sola concessione della stirpe sul piano completo.
    const rows = character.feats;
    const grant = rows.find(f => f.grantedBy === tag);
    if (active && !grant) return { ...character, feats: [...rows, withDefaultFeatSlot({
        featId: 'breath-control', source: 'bonus', level: 1, grantedBy: tag,
    })] };
    if (!active && grant) return { ...character, feats: rows.filter(f => f.grantedBy !== tag) };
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
    character = migrateInventoryChoices(character);
    character = syncAquaticAdaptation(character);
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
    // Both sides must be clean before deriving the grant, regardless of their order in older saves.
    const rows = character.feats.map(withoutAssuranceTemplate);
    const feats = rows.map((saved, index): CharacterFeat => {
        const feat = getFeatById(saved.featId);
        if (!feat) return saved;
        const entry = grantAnswer(saved, feat, rows);
        if (entry !== character.feats[index]) changed = true;
        const parsed = feat.id === 'dragon-disciple-dedication' && entry.choices?.some(v => v.startsWith('dragonType:')) ? [] : parseFeatChoices(feat);
        const map = { ...entry.choiceMap };
        const values = [...(entry.choices || [])];
        let updated = false;
        // Battle Harbinger used to store its free skill immediately after the skill ChoiceSet.
        // Leave the new general feat empty. Never interpret a feat id as a skill name.
        if (feat.id === 'battle-harbinger-dedication' && !values[2]) {
            const key = Object.keys(map).find(k => isAnswerKey(k, 'grantPick_0'));
            const pick = key ? map[key] : values[1];
            if (pick && (key || skills.some(s => s.name === pick) || / Lore$/.test(pick))) {
                if (values[1] === pick) values[1] = '';
                if (key) delete map[key];
                values[2] = map[`${feat.id}_grantPick_0_2`] = pick;
                updated = true;
            }
        }
        // Ghost Hunter used to have just the Lore grant, now after the two cantrips.
        // Keep both positional saves and compact maps (including a free Lore).
        if (feat.id === 'ghost-hunter-dedication' && !values[parsed.length]) {
            const key = Object.keys(map).find(k => isAnswerKey(k, 'grantPick_0'));
            const lore = key ? map[key] : / Lore$/i.test(values[0] ?? '') ? values[0] : undefined;
            if (lore) {
                if (values[0] === lore) values[0] = '';
                values[parsed.length] = lore;
                updated = true;
            }
        }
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
        // Copies share the modal box by box: one answer keeps the modal out of that box on
        // every copy, otherwise all of them get the same value and can still complete each other.
        const modal = Object.entries(legacy).filter(([, value]) => value);
        const copies = modal.length && !isSuspendedFeatGrant(character, entry)
            ? getOwnedFeatEntries(character).filter(f => getFeatById(f.featId) === feat) : [];
        const shared = copies.length > 1 && !copies.some(automaticSourceOf);
        for (const [flag, value] of modal) {
            // A lone copy is asked like the shared ones: only its own rows count
            const answered = (shared ? copies : [entry]).some(f => answersBox(f, feat, flag, Object.keys(legacy)));
            if (answered && shared) continue;
            // A blank key would hide the value imported below, or the answer this copy has under another key.
            for (const key of Object.keys(map)) if (!map[key] && isAnswerKey(key, flag)) { delete map[key]; updated = true; }
            if (answered) continue;
            map[flag] = value!;
            updated = true;
        }
        const mappedValues = parsed.map((choice, index) => getFeatChoiceValue({ choiceMap: map }, feat, choice.flag, index));
        parsed.forEach((choice, index) => {
            const positionalValue = values[index];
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
            // Captivator used to allow identical cantrips. Keep the saved pair for the plan's warning.
            if (feat.id === 'captivator-dedication' && choice.type === 'spell') return;
            if ((choice.type !== 'feat' && choice.type !== 'spell') || !values[i] || !choice.distinctFromFlags?.some(flag => {
                const j = parsed.findIndex(c => c.flag === flag);
                return j >= 0 && j < i && values[j] && (choice.type === 'spell'
                    ? sameSpellChoice(values[j], values[i]) : featIdMatches(values[j], values[i]));
            })) return;
            values[i] = '';
            for (const key of Object.keys(map)) {
                if (isAnswerKey(key, choice.flag)) map[key] = '';
            }
            if (choice.type === 'spell') updated = true;
            else duplicate = true;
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
    return isSuspendedFeatGrant(character, entry)
        && !character.feats.some(f => !isSuspendedFeatGrant(character, f) && featIdMatches(f.featId, slug));
}
