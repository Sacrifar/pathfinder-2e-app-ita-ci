import { describe, it, expect } from 'vitest';
import {
    getBlastDiceCount,
    getElementColor,
    getElementIcon,
    formatModifier,
    getImpulseProficiencyRankForLevel,
    groupImpulsesByElement,
    collectImpulseFeats,
    getConsumePowerBonus,
    secondaryLabelKey,
    type ImpulseFeatEntry,
} from './impulsePanelState';
import { ProficiencyRank } from './pf2e-math';
import type { Character } from '../types';
import type { LoadedAction, LoadedFeat } from '../data/pf2e-loader';

describe('impulsePanelState', () => {
    it('dadi dell\'Esplosione: 1, 2, 3, 5 ai livelli 1, 5, 9, 17', () => {
        expect(getBlastDiceCount(1)).toBe(1);
        expect(getBlastDiceCount(4)).toBe(1);
        expect(getBlastDiceCount(5)).toBe(2);
        expect(getBlastDiceCount(9)).toBe(3);
        expect(getBlastDiceCount(17)).toBe(5);
        expect(getBlastDiceCount(0)).toBe(1);
    });

    it('grado di competenza d\'attacco: cambia a 7, 15 e 19', () => {
        expect(getImpulseProficiencyRankForLevel(1)).toBe(ProficiencyRank.Trained);
        expect(getImpulseProficiencyRankForLevel(6)).toBe(ProficiencyRank.Trained);
        expect(getImpulseProficiencyRankForLevel(7)).toBe(ProficiencyRank.Expert);
        expect(getImpulseProficiencyRankForLevel(14)).toBe(ProficiencyRank.Expert);
        expect(getImpulseProficiencyRankForLevel(15)).toBe(ProficiencyRank.Master);
        expect(getImpulseProficiencyRankForLevel(18)).toBe(ProficiencyRank.Master);
        expect(getImpulseProficiencyRankForLevel(19)).toBe(ProficiencyRank.Legendary);
    });

    it('grado di competenza d\'attacco: stesso risultato della vecchia soglia if (level >= N) per ogni livello da 0 a 25', () => {
        const legacy = (level: number): ProficiencyRank => {
            let rank = ProficiencyRank.Trained;
            if (level >= 19) rank = ProficiencyRank.Legendary;
            else if (level >= 15) rank = ProficiencyRank.Master;
            else if (level >= 7) rank = ProficiencyRank.Expert;
            return rank;
        };
        for (let level = 0; level <= 25; level++) expect(getImpulseProficiencyRankForLevel(level), `livello ${level}`).toBe(legacy(level));
    });

    it('modificatore con segno e colori/icone con valore di riserva', () => {
        expect(formatModifier(5)).toBe('+5');
        expect(formatModifier(0)).toBe('+0');
        expect(formatModifier(-2)).toBe('-2');
        expect(getElementColor('fire')).toBe('#FF4500');
        expect(getElementColor('boh')).toBe('#666');
        expect(getElementIcon('aether')).toBe('sparkles');
        expect(getElementIcon('general')).toBe('lightning');
        expect(getElementIcon('boh')).toBe('star');
    });

    it('Consume Power: mezzo livello solo per il metallo con spunta e talento', () => {
        const c = { level: 9 } as unknown as Character;
        expect(getConsumePowerBonus(c, 'metal', true, true)).toBe(4);
        expect(getConsumePowerBonus(c, 'metal', false, true)).toBe(0);
        expect(getConsumePowerBonus(c, 'metal', true, false)).toBe(0);
        expect(getConsumePowerBonus(c, 'fire', true, true)).toBe(0);
    });

    it('chiave di traduzione del tiro a parte per genere (cura, terreno, mantenimento, alternative)', () => {
        const mk = (kind: string, healing: boolean) => ({ kind, healing } as unknown as Parameters<typeof secondaryLabelKey>[0]);
        expect(secondaryLabelKey(mk('healing', true))).toBe('impulse.healing');
        expect(secondaryLabelKey(mk('terrain', false))).toBe('impulse.damageTerrain');
        expect(secondaryLabelKey(mk('sustain', false))).toBe('impulse.damageSustain');
        expect(secondaryLabelKey(mk('alternative', true))).toBe('impulse.healingAlternative');
        expect(secondaryLabelKey(mk('alternative', false))).toBe('impulse.damageAlternative');
    });

    it('raggruppa per elemento: un impulso a due elementi compare in entrambi i gruppi', () => {
        const mk = (id: string, elements: string[]): ImpulseFeatEntry => ({
            feat: { featId: id, level: 1, source: 'class', slotType: 'impulse' } as ImpulseFeatEntry['feat'],
            data: { id, name: id, traits: ['impulse'] } as unknown as LoadedFeat,
            elements,
        });
        const a = mk('a', ['fire']);
        const b = mk('b', ['fire', 'air']);
        const groups = groupImpulsesByElement([a, b]);
        expect(groups.fire).toEqual([a, b]);
        expect(groups.air).toEqual([b]);
        expect(Object.keys(groups)).toEqual(['fire', 'air']);
    });

    it('raccolta: filtra per livello e usa l\'elemento del personaggio se il talento non ne ha', () => {
        const feats = [
            { id: 'flame-impulse', rawId: 'raw1', name: 'Flame Impulse', traits: ['impulse', 'fire'], level: 1 },
            { id: 'plain-impulse', rawId: 'raw2', name: 'Plain Impulse', traits: ['impulse'], level: 1 },
            { id: 'high-impulse', rawId: 'raw3', name: 'High Impulse', traits: ['impulse', 'air'], level: 9 },
        ] as unknown as LoadedFeat[];
        const character = {
            level: 3,
            classId: 'nessuna',
            feats: [
                { featId: 'flame-impulse', level: 1, source: 'class' },
                { featId: 'raw2', level: 1, source: 'class' },
                { featId: 'high-impulse', level: 9, source: 'class' },
            ],
        } as unknown as Character;
        const res = collectImpulseFeats(character, feats, [] as LoadedAction[], ['water']);
        expect(res.map(r => r.data.id)).toEqual(['flame-impulse', 'plain-impulse']);
        expect(res[0].elements).toEqual(['fire']);
        expect(res[1].elements).toEqual(['water']);
    });
});
