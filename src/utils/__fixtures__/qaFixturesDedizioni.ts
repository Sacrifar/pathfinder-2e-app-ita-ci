/**
 * Fixture QA delle abilità di Dedizione del Chierico e del Campione (docs/report/fix-abilita-divinita-dedizioni.md).
 * Background Bracciante (Farmhand): non addestra Religione, a differenza dell'Accolito di default.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import type { Character } from '../../types';
import { getFeatPlanChoices } from '../featPlanChoices';
import { getFeaturePlanChoices } from '../featurePlanChoices';

const trained = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name);
const LABELS = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
/** Caselle di abilità del piano sotto i talenti (le altre scelte non propongono Arcano né Esibizione) */
const skillBoxes = (c: Character) => getFeatPlanChoices(c, LABELS)
    .filter(r => r.options.some(o => ['arcana', 'performance'].includes(o.value.toLowerCase()))).length;

export const QA_SPECS_DEDIZIONI: QaSpec[] = [
    {
        file: 'DD1-guerriero-dedizione-chierico-L2', no: 970, name: 'Guerriero Dedizione Chierico QA L2', cls: 'Fighter', level: 2, background: 'Farmhand',
        boosts: ['str', 'wis', 'con', 'dex'], // Wisdom +2: the dedication's prerequisite
        note: 'Dedizione del Chierico con Iomedae: Religione e Intimidazione addestrate, nessuna abilità a scelta',
        patch: { deityId: 'deity-iomedae' },
        feats: [{ feat: 'Cleric Dedication' }],
        effective: ['Cleric Dedication'],
        check: c => {
            expect(trained(c)).toEqual(expect.arrayContaining(['Religion', 'Intimidation']));
            expect(skillBoxes(c)).toBe(0);
        },
    },
    {
        file: 'DD2-campione-dedizione-chierico-L2', no: 971, name: 'Campione Dedizione Chierico QA L2', cls: 'Champion', level: 2, background: 'Farmhand', classKey: 'str',
        boosts: ['str', 'wis', 'con', 'dex'],
        note: 'Campione (Religione e Intimidazione già della classe) con Dedizione del Chierico: due abilità a scelta nel piano',
        patch: { deityId: 'deity-iomedae' },
        feats: [{ feat: 'Cleric Dedication' }],
        effective: ['Cleric Dedication'],
        check: c => {
            expect(trained(c)).toEqual(expect.arrayContaining(['Religion', 'Intimidation']));
            expect(skillBoxes(c)).toBe(2);
        },
    },
    {
        file: 'DD3-guerriero-dedizione-campione-shelyn-L2', no: 972, name: 'Guerriero Dedizione Campione Shelyn QA L2', cls: 'Fighter', level: 2, background: 'Farmhand',
        boosts: ['str', 'cha', 'con', 'wis'],
        note: 'Dedizione del Campione con Shelyn: Religione addestrata, una scelta tra Artigianato ed Esibizione',
        patch: { deityId: 'deity-shelyn' },
        feats: [{ feat: 'Champion Dedication' }],
        effective: ['Champion Dedication'],
        check: c => {
            expect(trained(c)).toContain('Religion');
            expect(trained(c)).not.toContain('Crafting');
            expect(trained(c)).not.toContain('Performance');
            expect(skillBoxes(c)).toBe(1);
        },
    },
    {
        file: 'DD4-chierico-shelyn-L1', no: 973, name: 'Chierico Shelyn QA L1', cls: 'Cleric', level: 1, background: 'Farmhand',
        boosts: ['wis', 'cha', 'con', 'dex'],
        note: 'Chierico di classe con Shelyn: casella «Abilità divina (scegline una)» nel piano, nessuna delle due addestrata finché non si sceglie',
        patch: { deityId: 'deity-shelyn' },
        check: c => {
            expect(trained(c)).not.toContain('Crafting');
            expect(trained(c)).not.toContain('Performance');
            expect(getFeaturePlanChoices(c, LABELS).filter(r => r.prompt === 'builder.deitySkillChoice')).toHaveLength(1);
        },
    },
    {
        file: 'DD5-guerriero-dedizione-evocatore-L2', no: 974, name: 'Guerriero Dedizione Evocatore QA L2', cls: 'Fighter', level: 2, background: 'Farmhand',
        boosts: ['str', 'cha', 'con', 'wis'], // Charisma +2: the dedication's prerequisite
        note: 'Dedizione dell\'Evocatore (Bestia) con Intimidazione e Natura già addestrate: due abilità a scelta nel piano',
        patch: { manualSkillTraining: ['Intimidation', 'Nature'] },
        feats: [{ feat: 'Summoner Dedication', choiceMap: { eidolonType: 'beast' }, choices: ['beast'] }],
        effective: ['Summoner Dedication'],
        check: c => {
            expect(trained(c)).toEqual(expect.arrayContaining(['Intimidation', 'Nature']));
            expect(skillBoxes(c)).toBe(2);
        },
    },
    {
        file: 'DD6-guerriero-dedizione-druido-L2', no: 975, name: 'Guerriero Dedizione Druido QA L2', cls: 'Fighter', level: 2, background: 'Farmhand',
        boosts: ['str', 'wis', 'con', 'dex'], // Wisdom +2: the dedication's prerequisite
        note: 'Dedizione del Druido (Ordine Animale): addestra Natura; Atletica c\'è già dal background, quindi una casella a scelta',
        feats: [{ feat: 'Druid Dedication', choiceMap: { druidicOrder: 'POBvoXifa9HaejAg' }, choices: ['POBvoXifa9HaejAg'] }], // Animal Order, as the menu saves it
        effective: ['Druid Dedication'],
        check: c => {
            // The saved order is one of the menu's options, not a second «animal-order» added next to it
            const order = getFeatPlanChoices(c, LABELS).find(r => r.id.endsWith('druidicOrder'))!;
            expect(order.options.filter(o => /animal/i.test(o.label))).toHaveLength(1);
            expect(trained(c)).toEqual(expect.arrayContaining(['Nature', 'Athletics']));
            expect(skillBoxes(c)).toBe(1);
        },
    },
];
