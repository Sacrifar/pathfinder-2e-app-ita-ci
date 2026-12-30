import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getKineticistElementFromGateId, getSpecializationsForClass, getBaseJunctionForElement } from '../data/classSpecializations';
import { getFeatById, getFeats } from '../data';
import { getClassFeatureById } from '../data/classFeatures';

/** Preserve legacy gate/impulse data while assigning stable ownership to individual plan slots. */
export function migrateKineticistPlanChoices(character: Character): Character {
    if (character.classId !== getClassIdByName('Kineticist')) return character;
    const gates = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId];
    const hasGate = gates.some(id => id && getKineticistElementFromGateId(id));
    const mode = character.kineticistGateMode || (hasGate ? Array.isArray(character.classSpecializationId) ? 'dual' : 'single' : undefined);
    let changed = mode !== character.kineticistGateMode;
    const occupied = new Set(character.feats.map(f => f.planChoiceId).filter(Boolean));
    const feats = character.feats.map(entry => {
        if (entry.source !== 'class' || entry.slotType !== 'impulse' || entry.planChoiceId) return entry;
        let id: string;
        if (entry.level === 1) {
            // Older dual-gate dialogs could save the second element's impulse first.
            const traits = getFeatById(entry.featId)?.traits || [];
            const matching = mode === 'dual' ? [0, 1].filter(i => traits.includes(getKineticistElementFromGateId(gates[i] || '') || '')) : [0, 1];
            const index = [...matching, 0, 1].find(i => !occupied.has(`kinetic-gate-impulse-${i}`));
            if (index === undefined) return entry; // Preserve extra legacy entries as well.
            id = `kinetic-gate-impulse-${index}`;
        } else {
            if (!character.kineticistJunctions?.[entry.level]) return entry;
            id = `kinetic-threshold-${entry.level}-impulse`;
            if (occupied.has(id)) return entry;
        }
        occupied.add(id);
        changed = true;
        return { ...entry, planChoiceId: id };
    });
    let junctions = character.kineticistJunctions;
    const base = mode === 'single' ? getBaseJunctionForElement(getKineticistElementFromGateId(gates[0] || '') || '') : null;
    const baseJunctions = base ? [base] : [];
    if ((junctions?.baseJunctions || []).join() !== baseJunctions.join()) {
        junctions = { ...junctions, baseJunctions };
        changed = true;
    }
    const gateOptions = getSpecializationsForClass(character.classId)[0]?.options || [];
    for (const [key, stored] of Object.entries(junctions || {})) {
        if (key === 'baseJunctions' || Array.isArray(stored)) continue;
        const level = Number(key);
        const owner = `kinetic-threshold-${level}-impulse`;
        let entry = feats.find(f => f.planChoiceId === owner);
        // Some saves kept the Fork impulse only in the threshold field.
        if (!entry && stored.newElementImpulseId) {
            entry = { featId: stored.newElementImpulseId, level, source: 'class', slotType: 'impulse', planChoiceId: owner };
            feats.push(entry);
            changed = true;
        }
        let updated = stored;
        if (entry && !stored.newElementImpulseId) {
            updated = { ...updated, newElementImpulseId: getFeatById(entry.featId)?.id || entry.featId };
        }
        const element = stored.junctionIds?.[0]?.split('_')[0];
        const gateId = gateOptions.find(g => getKineticistElementFromGateId(g.id) === element)?.id;
        if (stored.choice === 'expand_the_portal' && gateId && stored.gateId !== gateId) {
            updated = { ...updated, gateId };
        }
        if (updated !== stored) {
            junctions = { ...junctions, [level]: updated };
            changed = true;
        }
        // Rebuild missing skill-junction grants, including the Wood gate's fixed forest choice.
        if (gateId && updated.choice === 'expand_the_portal' && updated.junctionIds?.includes(`${element}_gate_skill_junction`)) {
            const rules = getClassFeatureById(gateId)?.rules || [];
            for (const rule of rules.filter(r => r.key === 'GrantItem' && r.predicate?.includes(`junction:${element}:skill`))) {
                const name = rule.uuid?.split('.Item.')[1];
                const feat = getFeats().find(f => f.name === name || f.rawId === name || f.id === name);
                if (!feat) continue;
                const grantedBy = `kineticist-junction-${level}`;
                const index = feats.findIndex(f => f.grantedBy === grantedBy && getFeatById(f.featId)?.id === feat.id);
                const existing = feats[index];
                const choiceMap = { ...existing?.choiceMap, ...rule.preselectChoices };
                for (const [flag, value] of Object.entries(rule.preselectChoices || {})) {
                    for (const key of Object.keys(choiceMap)) {
                        if (key.startsWith(`${feat.id}_${flag}_`) || key === `${feat.id}_${flag}`) choiceMap[key] = value;
                    }
                }
                if (existing && Object.entries(choiceMap).every(([key, value]) => existing.choiceMap?.[key] === value)) continue;
                const entry = { ...existing, featId: existing?.featId || feat.id, level, source: 'bonus' as const, slotType: 'skill' as const, grantedBy,
                    ...(rule.preselectChoices ? { choiceMap, choices: [...new Set(Object.values(choiceMap))] } : {}) };
                if (index < 0) feats.push(entry);
                else feats[index] = entry;
                changed = true;
            }
        }
    }
    return changed ? { ...character, kineticistGateMode: mode, feats, kineticistJunctions: junctions } : character;
}
