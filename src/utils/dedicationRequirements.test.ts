import { describe, expect, it } from 'vitest';
import { getFeatById, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { ARCHETYPE_ADDITIONAL_FEATS } from '../data/archetypeAdditionalFeats';
import { createEmptyCharacter, type CharacterFeat } from '../types/character';
import { isArchetypeDedication, isItemArchetype } from './archetypeDedication';
import { getRequiredDedications, indexDedications } from './dedicationRequirements';
import { getEffectiveFeats } from './featSlotUsage';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const picked = (featId: string, level = 2): CharacterFeat => ({ featId, level, slotType: 'class', source: 'class' });
const grant = (featId: string, grantedBy: string): CharacterFeat => ({ ...picked(featId), source: 'bonus', grantedBy });

describe('Dedizioni nel catalogo', () => {
    it('reindicizza anche una definizione riusata con una nuova Dedizione di cartella', () => {
        const feat = { name: 'Training', traits: ['archetype'], prerequisites: [], archetypeFolder: 'test' };
        for (const name of ['First Dedication', 'Second Dedication']) {
            indexDedications([feat, { ...feat, name }]);
            expect(getRequiredDedications(feat)).toEqual([name]);
        }
    });

    it('tutti i talenti con la loro Dedizione restano efficaci anche alla riapertura', () => {
        const catalog = getFeats();
        const dedications = new Map(catalog.filter(isArchetypeDedication).map(f => [f.name, f]));
        const groups = new Map<string, LoadedFeat[]>();
        const unknown: string[] = [];
        const base = { ...createEmptyCharacter(), level: 20 };
        for (const f of catalog) {
            const item = isItemArchetype(f.archetypeFolder?.replace(/-/g, ' ') ?? '');
            const independent = !f.traits.includes('archetype') || item || isArchetypeDedication(f);
            const required = independent ? [] : getRequiredDedications(f);
            if (!independent && !required.length) unknown.push(f.name);
            const row = picked(f.rawId!, f.level);
            expect(getEffectiveFeats({ ...base, feats: [row] }), f.name).toHaveLength(independent ? 1 : 0);
            for (const name of required.length ? required : ['']) {
                if (name) expect(dedications.has(name), name).toBe(true);
                const group = groups.get(name) ?? [];
                group.push(f);
                groups.set(name, group);
            }
        }
        expect(unknown).toEqual([]);
        // Keep a single enabling Dedication on each sheet. Do not mask an incorrect requirement
        // by providing the entire catalog of Dedications together.
        for (const [name, group] of groups) {
            for (let i = 0; i < group.length; i += 16) {
                const batch = group.slice(i, i + 16);
                const feats = batch.map(f => picked(f.rawId!, f.level));
                if (name) feats.push(picked(dedications.get(name)!.rawId!));
                const c = { ...base, feats };
                for (const sheet of [c, prepareStoredCharacter(structuredClone(c))]) {
                    const active = new Set(getEffectiveFeats(sheet).map(f => getFeatById(f.featId)?.rawId));
                    expect(batch.filter(f => !active.has(f.rawId)).map(f => f.name), name).toEqual([]);
                }
            }
        }
    }, 120_000);

    it('le offerte esplicite valgono anche per le catene, somiglianze di nome e tratti no', () => {
        const catalog = getFeats();
        const byName = new Map(catalog.map(f => [f.name.toLowerCase(), f]));
        for (const [archetype, offers] of Object.entries(ARCHETYPE_ADDITIONAL_FEATS)) {
            const ded = byName.get(archetype + ' dedication');
            if (!ded) continue;
            for (const { featName } of offers) {
                const feat = byName.get(featName.toLowerCase());
                if (!feat?.traits.includes('archetype')) continue;
                const feats = [picked(feat.id), picked(ded.rawId!)];
                expect(getEffectiveFeats({ feats, level: 20 }), archetype + ' / ' + featName).toContain(feats[0]);
            }
        }
        for (const [id, other] of [['ghost-blade', 'ghost'], ['form-lock', 'monk'],
            ['master-wizard-spellcasting', 'spellshot'], ['pack-takedown', 'undead-master']]) {
            const feats = [picked(id), picked(other + '-dedication')];
            expect(getEffectiveFeats({ feats, level: 20 }), id).toEqual([feats[1]]);
        }
    });

    it('Social Purview non può sostenere la propria Dedizione, neanche con figli prima dei genitori', () => {
        const child = picked('aldori-parry', 8);
        const source = { ...picked('social-purview', 6), choiceMap: { dedication: 'aldori-duelist-dedication' } };
        const feats = [child, grant('aldori-duelist-dedication', 'social-purview'), source,
            grant('vigilante-dedication', 'social-purview')];
        const c = { ...createEmptyCharacter(), level: 20, feats };
        expect(getEffectiveFeats(c)).toEqual([]);
        expect(getUnmetDedicationFeats(c)).toHaveLength(4);
        const restored = { ...c, feats: [...feats, picked(getFeatById('vigilante-dedication')!.rawId!, 12)] };
        for (const level of [20, 11, 12]) {
            expect(getEffectiveFeats({ ...restored, level }).includes(child)).toBe(level >= 12);
            expect(source.choiceMap.dedication).toBe('aldori-duelist-dedication');
        }
    });

    it('le copie della vista si possono ordinare e cambiano con livello e varianti', () => {
        const feats = [picked('advanced-maneuver', 8), { ...picked('fighter-dedication', 12), slotType: 'archetype' as const }];
        const c = { ...createEmptyCharacter(), level: 20, feats };
        const on = { ...c, variantRules: { ...c.variantRules, freeArchetype: true } };
        getEffectiveFeats(on).reverse();
        expect(getEffectiveFeats(on)).toEqual(feats);
        expect(getEffectiveFeats({ ...on, level: 11 })).toEqual([]);
        expect(getEffectiveFeats({ ...c, variantRules: { ...c.variantRules, freeArchetype: false } })).toEqual([]);
        expect(getEffectiveFeats(on)).toEqual(feats);
    });
});
