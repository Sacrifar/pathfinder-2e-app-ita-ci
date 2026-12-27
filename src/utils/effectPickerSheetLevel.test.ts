import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { activateEffect } from './effectActivation';
import { createActiveEffect, effectPickerSheetLevel, instantiateEffect } from './effectInstances';

// Il livello che il picker mostra per un effetto che segue la scheda è quello che usa il ricalcolo (effectLevelOnSheet).

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]> = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)),
    } as Character);
const spike = () => getEffectByName('Spike Skin')!;

describe('livello mostrato dal picker per gli effetti che seguono la scheda', () => {
    it('talento a L8, scheda L10: stesso livello che usa il ricalcolo', () => {
        const c = build(10, [['Spike Skin', 8]]);
        const shown = effectPickerSheetLevel(spike(), c);
        expect(shown).toMatchObject({ level: 10, active: true, minLevel: 8 });
        const effect = createActiveEffect(spike(), 'x', { rank: 4 });
        expect(instantiateEffect(effect, activateEffect(c, effect))!.itemLevel).toBe(shown.level);
    });

    it('talento a L8, scheda riportata a L6: inattivo (il picker avvisa invece di mostrare il livello)', () => {
        const c = build(6, [['Spike Skin', 8]]);
        expect(effectPickerSheetLevel(spike(), c)).toMatchObject({ active: false, minLevel: 8 });
    });

    // Spike Skin è di livello 8 (non funziona a L3): per il caso «Cinetista L3 → 3» serve un effetto a livello 1, come Fresh Produce.
    it('Fresh Produce (livello 1) con Cinetista L3: livello 3', () => {
        const fresh = getEffectByName('Fresh Produce')!;
        const c = build(3, [['Fresh Produce', 1]]);
        expect(effectPickerSheetLevel(fresh, c)).toMatchObject({ level: 3, active: true });
    });

    it('Spike Skin con Cinetista L3: inattivo, serve il livello 8', () => {
        expect(effectPickerSheetLevel(spike(), build(3, [['Spike Skin', 8]]))).toMatchObject({ active: false, minLevel: 8 });
    });
});
