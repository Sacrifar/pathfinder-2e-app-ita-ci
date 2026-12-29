import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { umtFeatKey } from './wizardUnifiedTheory';

const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const wizard = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Wizard')!.id, ...patch,
});
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)+$/;

describe('piano livelli: i talenti scelti mostrano il nome, mai lo slug', () => {
    it('Plasmaggio Sperimentale con il talento salvato come slug (dopo migrateFeatIds)', () => {
        const feat = getFeatById('reach-spell')!;
        expect(feat).toBeTruthy();
        const ch = wizard({
            wizardArcaneThesis: 'experimental-spellshaping',
            feats: [{ featId: 'reach-spell', level: 1, source: 'bonus', slotType: 'class', grantedBy: 'experimental-spellshaping', planChoiceId: 'wizard-exp-feat' }],
        });
        const slot = getFeaturePlanChoices(ch, labels).find(s => s.id === 'wizard-exp-feat')!;
        const selected = slot.options.find(o => o.value === slot.value)!;
        expect(selected, 'il valore salvato corrisponde a una opzione').toBeTruthy();
        expect(selected.label).toBe(feat.nameIt || feat.name);
        expect(slot.options.filter(o => o.value === feat.rawId || o.value === feat.id)).toHaveLength(1);
        expect(slot.options.some(o => KEBAB.test(o.label))).toBe(false);
    });

    it('il valore salvato come _id Foundry resta selezionato', () => {
        const feat = getFeatById('reach-spell')!;
        const ch = wizard({
            wizardArcaneThesis: 'experimental-spellshaping',
            feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'bonus', slotType: 'class', grantedBy: 'experimental-spellshaping', planChoiceId: 'wizard-exp-feat' }],
        });
        const slot = getFeaturePlanChoices(ch, labels).find(s => s.id === 'wizard-exp-feat')!;
        expect(slot.options.find(o => o.value === slot.value)?.label).toBe(feat.nameIt || feat.name);
    });

    it('Teoria Magica Unificata con talento salvato come slug', () => {
        const school = getAllArcaneSchools().find(s => /unified/i.test(s.name))!;
        const base = wizard();
        const withUmt = getFeaturePlanChoices(base, labels).find(s => s.id === 'wizard-school')!.select(base, school.id);
        const feat = getFeatById('reach-spell')!;
        const slotWith = (value: string) => getFeaturePlanChoices({ ...withUmt, feats: [...withUmt.feats.filter(f => !f.grantedBy), { featId: value, level: 1, source: 'bonus', slotType: 'class', grantedBy: withUmt.feats.find(f => f.grantedBy)?.grantedBy ?? school.id }] }, labels).find(s => s.id === 'wizard-umt-feat')!;
        for (const value of [feat.id, umtFeatKey(feat)]) {
            const slot = slotWith(value);
            expect(slot.options.some(o => KEBAB.test(o.label)), value).toBe(false);
        }
    });
});

describe('scansione: nessuna etichetta IT uguale a uno slug kebab-case nei talenti con ChoiceSet', () => {
    it('tutte le opzioni dei talenti con scelte mostrano un nome', async () => {
        const { getFeats } = await import('../data/pf2e-loader');
        const { getFeatPlanChoices } = await import('./featPlanChoices');
        const { getClassIdByName } = await import('../data/classMetadata');
        const offenders: string[] = [];
        let scanned = 0;
        for (const feat of getFeats()) {
            if (!feat.rules?.some((r: { key?: string }) => r.key === 'ChoiceSet')) continue;
            const character: Character = {
                ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
                feats: [{ featId: feat.rawId || feat.id, level: Math.max(1, feat.level), source: 'class' as const }],
            };
            let slots: ReturnType<typeof getFeatPlanChoices> = [];
            try { slots = getFeatPlanChoices(character, labels); } catch { continue; }
            for (const slot of slots) for (const o of slot.options) {
                scanned++;
                if (KEBAB.test(o.label)) offenders.push(`${feat.id}:${slot.id}:${o.value}=${o.label}`);
            }
        }
        expect(scanned).toBeGreaterThan(500);
        expect(offenders).toEqual([]);
    }, 240000);
});
