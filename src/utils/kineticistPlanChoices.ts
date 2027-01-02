import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getFeatById, skills } from '../data';
import { getSpecializationsForClass, getKineticistElementFromGateId, getKineticistJunctionsForElement } from '../data/classSpecializations';
import { getClassFeatureByName, getKineticistJunctionGrantedFeats } from '../data/classFeatures';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';
import { KINETICIST_GATE_MODE_DESCRIPTIONS_IT, getKineticistGateElementDescriptionIt, getKineticistJunctionDescriptionIt, getKineticistGateJunctionDescriptionIt, type KineticistJunctionType } from '../data/classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from './formatDistance';
import { applyClassSpecializationSelection } from './characterSelections';
import type { KineticistJunctionSelection } from './kineticistJunctionSelection';
import { migrateKineticistPlanChoices } from './kineticistPlanMigration';
import { getKineticistElements, hasImpulseElements } from './kineticistElements';
import { getEffectiveFeats, getOwnedFeatEntries } from './featSlotUsage';
import { savedLorePick } from './loreSuggestions';
import { classFeatSlotOf } from './classFeatureOf';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from './secondaryClassView';
import { checkPrerequisites } from './prereqValidator';
import { recalculateCharacter } from './characterRecalculator';
import { getKineticistJunctionSkillTraining } from './recalcAbilitiesSkills';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';
import { recordEnglishNames } from './planOptionOrder';

/** Keep the complete rules text for each preview, rather than the registry's short summaries. */
function gateModeDescription(mode: string, language: 'en' | 'it' = 'en'): string {
    if (language === 'it' && (mode === 'single' || mode === 'dual')) {
        return convertFeetInItalianText(`${KINETICIST_GATE_MODE_DESCRIPTIONS_IT.common}\n\n${KINETICIST_GATE_MODE_DESCRIPTIONS_IT[mode]}`);
    }
    const description = getClassFeatureByName('Kinetic Gate')?.description || '';
    const [common, ...sections] = description.split(/<h3[^>]*>/i);
    const selected = sections.find(section => section.startsWith(`<strong>${mode === 'single' ? 'Single' : 'Dual'} Gate`))
        ?.replace(/^[\s\S]*?<\/h3>/i, '');
    return selected ? `${common}\n\n${selected}` : description;
}

function thresholdDescription(value: string, language: 'en' | 'it' = 'en'): string {
    const description = (language === 'it' ? getClassFeatureDescriptionIt("Gate's Threshold") : undefined)
        || getClassFeatureByName("Gate's Threshold")?.description || '';
    const names = value === 'expand_the_portal' ? ['Expand the Portal', 'Espandi il Portale'] : ['Fork the Path', 'Dirama il Percorso'];
    const selected = description.match(/<li>[\s\S]*?<\/li>/gi)?.find(item => names.some(name => item.includes(`<strong>${name}</strong>`)));
    return selected ? `${description.split(/<ul[^>]*>/i)[0]}

${selected}` : description;
}

function gateElementDescription(element: string, language: 'en' | 'it' = 'en'): string | undefined {
    if (language === 'it') return convertFeetInItalianText(getKineticistGateElementDescriptionIt(element)) || getClassFeatureByName(`${element[0].toUpperCase()}${element.slice(1)} Gate`)?.description;
    return getClassFeatureByName(`${element[0].toUpperCase()}${element.slice(1)} Gate`)?.description;
}

function junctionDescription(id: string, language: 'en' | 'it' = 'en'): string {
    const [element] = id.split('_');
    if (language === 'it') {
        const typeIt: KineticistJunctionType = id.includes('_impulse_') ? 'impulse' : id.includes('_critical_') ? 'critical'
            : id.includes('_resistance') ? 'resistance' : id.includes('_aura_') ? 'aura' : 'skill';
        const italian = convertFeetInItalianText(getKineticistJunctionDescriptionIt(element, typeIt));
        if (italian) return italian;
    }
    const type = id.includes('_impulse_') ? 'Impulse Junction' : id.includes('_critical_') ? 'Critical Blast'
        : id.includes('_resistance') ? 'Elemental Resistance' : id.includes('_aura_') ? 'Aura Junction' : 'Skill Junction';
    const gate = getClassFeatureByName(`${element[0].toUpperCase()}${element.slice(1)} Gate`)?.description || '';
    const specific = gate.match(/<tr>[\s\S]*?<\/tr>/gi)?.find(row => row.includes(`<strong>${type}</strong>`)) || gate;
    const common = getClassFeatureByName('Gate Junction')?.description || '';
    const rule = common.match(/<li>[\s\S]*?<\/li>/gi)?.find(item => item.toLowerCase().includes(`<strong>${type.toLowerCase()}</strong>`)) || '';
    const restrictions = common.match(/<p>[\s\S]*?<\/p>/gi)?.slice(-1)[0] || '';
    const impulseRule = type === 'Impulse Junction'
        ? gateModeDescription('single').match(/<p>In addition,[\s\S]*?<\/p>/i)?.[0] || '' : '';
    const introduction = common.match(/<p>[\s\S]*?<\/p>/i)?.[0] || '';
    return [introduction, rule, impulseRule, specific, restrictions].filter(Boolean).join('\n\n');
}

/** Explicit gate edits replace incompatible starting impulses, never future-level choices. */
function setGate(character: Character, mode: 'single' | 'dual', selected: string[]): Character {
    character = migrateKineticistPlanChoices(character);
    const feats = character.feats.filter(entry => {
        if (!entry.planChoiceId?.startsWith('kinetic-gate-impulse-')) return true;
        const index = Number(entry.planChoiceId.slice('kinetic-gate-impulse-'.length));
        const element = getKineticistElementFromGateId(selected[mode === 'single' ? 0 : index] || '');
        const feat = getFeatById(entry.featId);
        return !!element && !!feat?.traits.includes(element) && !feat.traits.includes('composite');
    });
    return applyClassSpecializationSelection({ ...character, kineticistGateMode: mode, feats }, mode === 'single' ? selected[0] || '' : selected);
}

/** Replaces just the threshold's impulse, preserving ordinary class feats at the same level. */
function setThreshold(character: Character, level: number, data: KineticistJunctionSelection): Character {
    character = migrateKineticistPlanChoices(character);
    const owner = `kinetic-threshold-${level}-impulse`;
    const feats = character.feats.filter(f => f.planChoiceId !== owner
        && !(f.source === 'bonus' && f.grantedBy === `kineticist-junction-${level}`));
    const junctionElement = data.junctionIds?.[0]?.split('_')[0];
    const gateId = getSpecializationsForClass(character.classId).flatMap(t => t.options)
        .find(g => getKineticistElementFromGateId(g.id) === junctionElement)?.id;
    const existing = character.feats.find(f => f.planChoiceId === owner);
    const sameFeat = existing && (getFeatById(existing.featId)?.id || existing.featId) === (getFeatById(data.newElementImpulseId || '')?.id || data.newElementImpulseId);
    if (data.newElementImpulseId) feats.push({ ...(sameFeat ? existing : {}), featId: data.newElementImpulseId, level, source: 'class', slotType: 'impulse', planChoiceId: owner });
    for (const id of data.junctionIds || []) {
        const [element, , type] = id.split('_');
        for (const name of gateId ? getKineticistJunctionGrantedFeats(gateId, element, type) : []) {
            const feat = getFeats().find(f => f.name === name);
            if (feat) feats.push({ featId: feat.id, level, source: 'bonus', slotType: 'skill', grantedBy: `kineticist-junction-${level}` });
        }
    }
    return recalculateCharacter({ ...character, feats,
        kineticistJunctions: { ...character.kineticistJunctions, [level]: { ...data, ...(gateId ? { gateId } : {}) } },
    });
}

export function getKineticistPlanChoices(character: Character, labels: PlanChoiceLabels): PlanChoice[] {
    if (character.classId === getClassIdByName('Kineticist')) return kineticistSlots(character, labels);
    if (classFeatSlotOf(character, 'Kineticist') !== 'secondClass') return [];
    // Dual Class, Kineticist as second class: the rows of the Kineticist view, under the second class's row; each pick is made on the
    // view and written back to the character, the gates in the second class's own specialization field (the write-back keeps both ids)
    return kineticistSlots(secondaryClassModalView(character)!, labels, character).map((row): PlanChoice => ({
        ...row,
        parentId: row.parentId === 'class' ? 'secondaryClass' : row.parentId,
        select: (current, value) => {
            const view = secondaryClassModalView(current)!;
            const picked = row.select(view, value);
            if (picked === view) return current;
            return recalculateCharacter({ ...applySecondaryClassModalUpdate(current, picked), secondaryClassSpecializationId: picked.classSpecializationId });
        },
    }));
}

/** The rows of a character whose class is the Kineticist. `whole`: the character the trained skills are read from (both classes). */
function kineticistSlots(character: Character, shown: PlanChoiceLabels, whole?: Character): PlanChoice[] {
    character = migrateKineticistPlanChoices(character);
    const names = recordEnglishNames(shown);
    const labels = names.labels;
    const { t, getName } = labels;
    const slots: PlanChoice[] = [];
    const mode = character.kineticistGateMode;
    const picked = typeof character.classSpecializationId === 'string' ? [character.classSpecializationId] : Array.from(character.classSpecializationId || [], id => id || '');
    const gates = getSpecializationsForClass(character.classId).find(s => s.id === 'kineticist_single_gate')?.options || [];
    const common = convertFeetInItalianText(KINETICIST_GATE_MODE_DESCRIPTIONS_IT.common);
    const single = convertFeetInItalianText(KINETICIST_GATE_MODE_DESCRIPTIONS_IT.single);
    const dual = convertFeetInItalianText(KINETICIST_GATE_MODE_DESCRIPTIONS_IT.dual);
    const gateDescription = labels.language === 'it'
        ? `${common}

<h3><strong>${t('builder.singleGate')}</strong></h3>
${single}

<h3><strong>${t('builder.dualGate')}</strong></h3>
${dual}`
        : getClassFeatureByName('Kinetic Gate')?.description;
    slots.push({ id: 'kinetic-gate-mode', parentId: 'class', level: 1, label: t('kineticist.kineticGate'), prompt: t('builder.choice'), value: mode || '',
        preserveOptionOrder: true,
        options: ['single', 'dual'].map(value => ({ value, label: t(`builder.${value}Gate`), description: gateModeDescription(value, labels.language) })),
        select: (c, value) => {
            const selected = typeof c.classSpecializationId === 'string' ? [c.classSpecializationId] : [...(c.classSpecializationId || [])];
            if (value === c.kineticistGateMode) return c;
            return setGate(c, value as 'single' | 'dual', value === 'single' ? selected.slice(0, 1) : selected);
        },
    });
    for (let index = 0; index < (mode === 'dual' ? 2 : mode === 'single' ? 1 : 0); index++) {
        const otherElements = picked.filter((_, i) => i !== index).map(getKineticistElementFromGateId);
        slots.push({ id: `kinetic-gate-element-${index}`, parentId: 'kinetic-gate-mode', level: 1, label: t('kineticist.kineticGate'),
            prompt: `${t('builder.element')} ${index + 1}`, value: picked[index] || '', description: gateDescription,
            options: gates.filter(g => !otherElements.includes(getKineticistElementFromGateId(g.id))).map(g => ({ value: g.id, label: t(`traits.${getKineticistElementFromGateId(g.id)}`), description: gateElementDescription(getKineticistElementFromGateId(g.id)!, labels.language) || g.description })),
            select: (c, value) => {
                const selected = Array.from({ length: mode === 'dual' ? 2 : 1 }, (_, i) => (Array.isArray(c.classSpecializationId) ? c.classSpecializationId[i] : i === 0 ? c.classSpecializationId : '') || '');
                selected[index] = value;
                return setGate(c, mode!, selected);
            },
        });
    }
    const impulseOptions = (level: number, elements: string[], composite: boolean) => getFeats().filter(f => elements.length > 0 && f.level <= level && f.category === 'class' && f.traits.includes('kineticist') && f.traits.includes('impulse')
        && f.traits.some(trait => elements.includes(trait))
        && (composite || !f.traits.includes('composite')) && hasImpulseElements(f.traits, elements))
        .map(f => ({ value: f.id, label: getName(f), description: labels.language === 'it' ? f.rawDescriptionIt || f.descriptionIt || f.rawDescription || f.description : f.rawDescription || f.description }));
    const owned = getOwnedFeatEntries(character);
    const gateImpulses = owned.filter(f => f.level === 1 && f.source === 'class' && f.slotType === 'impulse');
    for (let index = 0; mode && index < 2; index++) {
        const element = getKineticistElementFromGateId(picked[mode === 'dual' ? index : 0] || '');
        // Each element unlocks its own impulse slots; an unanswered element has none yet.
        if (!element) continue;
        const owner = `kinetic-gate-impulse-${index}`;
        const entry = gateImpulses.find(f => f.planChoiceId === owner);
        const value = entry ? getFeatById(entry.featId)?.id || entry.featId : '';
        const occupied = owned.filter(f => f !== entry && f.level === 1).map(f => getFeatById(f.featId)?.id || f.featId);
        slots.push({ id: `kinetic-gate-impulse-${index}`, parentId: 'kinetic-gate-mode', level: 1, label: t('kineticist.kineticGate'), prompt: `${t('kineticist.impulse')} ${index + 1}${element ? ` (${t(`traits.${element}`)})` : ''}`,
            description: gateDescription, value, options: impulseOptions(1, element ? [element] : [], false).filter(o => !occupied.includes(o.value)),
            select: (c, value) => {
                const current = migrateKineticistPlanChoices(c);
                const existing = current.feats.find(f => f.planChoiceId === owner);
                const sameFeat = existing && (getFeatById(existing.featId)?.id || existing.featId) === value;
                const replacement = { ...(sameFeat ? existing : {}), featId: value, source: 'class' as const, slotType: 'impulse' as const, level: 1, planChoiceId: owner };
                return recalculateCharacter({ ...current, feats: existing ? current.feats.map(f => f === existing ? replacement : f) : [...current.feats, replacement] });
            },
        });
    }
    for (const level of KINETICIST_GATES_THRESHOLD_LEVELS) {
        const stored = character.kineticistJunctions?.[level];
        const elements = getKineticistElements(character, level - 1);
        const parentId = `kinetic-threshold-${level}`;
        const common = { parentId, level, label: t('kineticist.gatesThreshold'), description: (labels.language === 'it' ? getClassFeatureDescriptionIt("Gate's Threshold") : undefined) ?? getClassFeatureByName("Gate's Threshold")?.description };
        slots.push({ ...common, id: parentId, parentId: 'class', prompt: t('builder.choice'), value: stored?.choice || '',
            preserveOptionOrder: true,
            options: ['expand_the_portal', 'fork_the_path'].map(value => ({ value, label: t(value === 'expand_the_portal' ? 'kineticist.expandThePortal' : 'kineticist.forkThePath'), description: thresholdDescription(value, labels.language) })),
            select: (c, value) => value === c.kineticistJunctions?.[level]?.choice ? c : setThreshold(c, level, { choice: value as KineticistJunctionSelection['choice'] }),
        });
        if (!stored) continue;
        if (stored.choice === 'fork_the_path') {
            slots.push({ ...common, id: `${parentId}-element`, prompt: t('kineticist.newElement'), value: stored.newElementGateId || '',
                options: gates.filter(g => !elements.includes(getKineticistElementFromGateId(g.id) || '')).map(g => ({ value: g.id, label: t(`traits.${getKineticistElementFromGateId(g.id)}`), description: gateElementDescription(getKineticistElementFromGateId(g.id)!, labels.language) || g.description })),
                select: (c, value) => value === c.kineticistJunctions?.[level]?.newElementGateId ? c : setThreshold(c, level, { choice: 'fork_the_path', newElementGateId: value }),
            });
        } else {
            const previous = KINETICIST_GATES_THRESHOLD_LEVELS.filter(l => l < level).flatMap(l => character.kineticistJunctions?.[l]?.junctionIds || []);
            const options = elements.flatMap(element => getKineticistJunctionsForElement(element))
                .filter(j => !previous.includes(j.id) && !character.kineticistJunctions?.baseJunctions?.includes(j.id));
            // «Aria: Giunzione aura»; also names a saved junction that is not offered any more (gate changed), never its raw id
            const junctionLabel = (id: string) => `${t(`traits.${id.split('_')[0]}`)}: ${t(`kineticist.junction.${id.includes('_impulse_') ? 'impulse' : id.split('_')[2]}`)}`;
            slots.push({ ...common, id: `${parentId}-junction`, prompt: t('builder.junction'), value: stored.junctionIds?.[0] || '',
                valueLabel: stored.junctionIds?.[0] ? junctionLabel(stored.junctionIds[0]) : undefined,
                description: (labels.language === 'it' && stored.junctionIds?.[0] ? gateElementDescription(stored.junctionIds[0].split('_')[0], 'it') : undefined)
                    || gates.find(g => getKineticistElementFromGateId(g.id) === stored.junctionIds?.[0]?.split('_')[0])?.description || common.description,
                options: options.map(j => ({ value: j.id, label: junctionLabel(j.id), description: junctionDescription(j.id, labels.language) })),
                select: (c, value) => value === c.kineticistJunctions?.[level]?.junctionIds?.[0] ? c
                    : setThreshold(c, level, { ...migrateKineticistPlanChoices(c).kineticistJunctions![level], junctionIds: [value], skillChoice: undefined }),
            });
            const training = getKineticistJunctionSkillTraining(whole ?? character, level);
            if (training?.overlap) {
                const selectSkill = (c: Character, value: string) => recalculateCharacter({ ...c,
                    kineticistJunctions: { ...c.kineticistJunctions, [level]: { ...c.kineticistJunctions![level], skillChoice: value } },
                });
                slots.push({ ...common, id: `${parentId}-skill`, parentId: `${parentId}-junction`,
                    prompt: t('kineticist.junctionReplacementSkill'), value: stored.skillChoice?.startsWith('Lore: ') ? 'Lore' : stored.skillChoice || '',
                    description: labels.language === 'it' ? convertFeetInItalianText(getKineticistGateJunctionDescriptionIt()) : getClassFeatureByName('Gate Junction')?.description,
                    options: [...training.options.map(s => ({ value: s.name, label: getName(skills.find(data => data.name === s.name) || s) })),
                        { value: 'Lore', label: getName(skills.find(s => s.id === 'lore')!) }],
                    select: (c, value) => value === 'Lore' && c.kineticistJunctions?.[level]?.skillChoice?.startsWith('Lore: ') ? c : selectSkill(c, value),
                });
                if (stored.skillChoice === 'Lore' || stored.skillChoice?.startsWith('Lore: ')) {
                    slots.push({ ...common, id: `${parentId}-lore`, parentId: `${parentId}-skill`, prompt: t('kineticist.junctionLore'),
                        ...savedLorePick(whole ?? character, stored.skillChoice.slice(6), labels.language, Math.max(character.level, level)), text: true, options: [],
                        select: (c, value) => selectSkill(c, `Lore: ${value.trim()}`),
                    });
                }
            }
        }
        const legacy = character.feats.find(f => f.planChoiceId === `${parentId}-impulse`);
        const value = getFeatById(stored.newElementImpulseId || legacy?.featId || '')?.id || '';
        const impulseElements = stored.choice === 'fork_the_path' ? [getKineticistElementFromGateId(stored.newElementGateId || '')].filter((s): s is string => !!s) : elements;
        if (stored.choice === 'fork_the_path' && !impulseElements.length) continue;
        const occupied = owned.filter(f => f !== legacy && f.level <= level).map(f => getFeatById(f.featId)?.id || f.featId);
        let options = impulseOptions(level, impulseElements, stored.choice === 'expand_the_portal' && elements.length > 1).filter(o => !occupied.includes(o.value));
        if (stored.choice === 'expand_the_portal' && impulseElements.length > 0 && !options.length) {
            const atSlot = { ...character, level };
            const base = { ...atSlot, feats: getEffectiveFeats(atSlot).filter(f => f !== legacy) };
            options = getFeats().filter(f => f.traits.includes('kineticist') && f.category === 'class' && !occupied.includes(f.id)
                && checkPrerequisites(f, base).met).map(f => ({ value: f.id, label: getName(f), description: labels.language === 'it' ? f.rawDescriptionIt || f.descriptionIt || f.rawDescription || f.description : f.rawDescription || f.description }));
        }
        const stale = value && !options.some(o => o.value === value) && getFeatById(value);
        slots.push({ ...common, id: `${parentId}-impulse`, prompt: t('kineticist.impulse'), value: stale ? '' : value,
            ...(stale ? { stalePick: { label: getName(stale), reason: 'unavailable' as const } } : {}),
            options,
            select: (c, value) => setThreshold(c, level, { ...migrateKineticistPlanChoices(c).kineticistJunctions![level], newElementImpulseId: value }),
        });
    }
    return names.order(slots);
}
