import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { applySubfeaturesProficiencies } from './featProficiencies';
import { getClassDC } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { classes } from '../data';

/**
 * Le chiavi di `subfeatures.proficiencies` che non sono armatura, arma, incantesimi o CD di classe (fortitude, reflex, will, perception)
 * NON creano una CD di classe: Evasiveness («Riflessi maestro») creava una CD «Reflex» (cha) visibile a schermo e in stampa.
 * Il grado dei tiri salvezza viene da recalculateSavesAndPerception (legge le stesse subfeatures: vedi subfeaturesGradi.test.ts), non da qui.
 */
const sheet = (className: string, level: number, feats: string[]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
        feats: feats.map(featId => ({ featId, level: Math.min(level, 12), source: 'archetype' as const })),
    } as unknown as Character);

const dcTypes = (c: Character): string[] => (c.classDCs ?? []).map(d => d.classType);

describe('subfeatures.proficiencies su tiri salvezza e Percezione: nessuna CD di classe', () => {
    it('Guerriero 12 con Evasiveness: nessuna CD di classe «reflex», e Riflessi maestro', () => {
        const c = sheet('Fighter', 12, ['evasiveness']);
        expect(dcTypes(c)).not.toContain('reflex');
        expect(c.saves.reflex).toBe('master');
        // la CD che si vede a schermo e in stampa (getClassDC): nessuna voce «Reflex»
        const shown = getClassDC(c, classes.find(k => k.id === c.classId), calculateConditionPenalties(getEffectiveConditions(c)));
        expect(shown.map(d => d.classType.toLowerCase())).not.toContain('reflex');
    });

    it('stesso risultato con l\'_id Foundry', () => {
        const c = sheet('Fighter', 12, [getFeatById('evasiveness')!.rawId!]);
        expect(dcTypes(c)).not.toContain('reflex');
        expect(c.saves.reflex).toBe('master');
    });

    it.each([
        ['juggernaut\'s-fortitude', 'fortitude'],
        ['ironclad-fortitude', 'fortitude'],
        ['resolute', 'will'],
        ['eagle-eye', 'perception'],
        ['master-spotter-investigator', 'perception'],
        ['master-spotter', 'perception'],
        ['master-spotter-ranger', 'perception'],
    ])('%s (chiave «%s» di subfeatures.proficiencies): nessuna CD di classe con quel nome', (slug, key) => {
        expect(getFeatById(slug), `${slug} non è nei dati`).toBeDefined();
        const c = applySubfeaturesProficiencies({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
            feats: [{ featId: slug, level: 12, source: 'archetype' as const }],
        } as unknown as Character);
        expect(dcTypes(c)).not.toContain(key);
    });

    it('le vere CD di classe delle Dedication restano (Ladro: «rogue», Destrezza)', () => {
        const c = applySubfeaturesProficiencies({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
            feats: [{ featId: 'rogue-dedication', level: 2, source: 'archetype' as const }],
        } as unknown as Character);
        expect(c.classDCs?.find(d => d.classType === 'rogue')).toMatchObject({ proficiency: 'trained', ability: 'dex' });
    });
});
