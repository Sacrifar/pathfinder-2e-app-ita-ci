import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import type { CustomEffect, CustomFeat } from '../../types/customPack';
import { classes } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetCustomPackCache, setCustomPack, emptyCustomPack } from '../../utils/customPack';
import { getCustomExtraDamageDice } from '../../utils/customEffects';
import { validateCustomEffects } from './CustomEffectEditor';

// SR23: con tradizione «Nessuna» (default) l'effetto spell-attack/spell-dc non ha `name` e Salva doveva restare abilitato.

const prof = (category: string, extra: Record<string, unknown> = {}): CustomEffect =>
    ({ kind: 'set-proficiency', category, rank: 'expert', ...extra } as unknown as CustomEffect);

describe('SR23: validate di set-proficiency', () => {
    it('spell-dc senza name né tradizione è valido', () => {
        expect(validateCustomEffects([prof('spell-dc')])).toBeNull();
    });
    it('spell-attack senza name è valido', () => {
        expect(validateCustomEffects([prof('spell-attack')])).toBeNull();
    });
    it('spell-attack con tradizione è valido', () => {
        expect(validateCustomEffects([prof('spell-attack', { name: 'occult' })])).toBeNull();
    });
    it('abilità, tiro salvezza, arma e armatura senza name restano non validi', () => {
        for (const c of ['skill', 'save', 'weapon', 'armor']) {
            expect(validateCustomEffects([prof(c)])).toBe('customPackUi.fieldRequired');
        }
    });
    it('percezione senza name è valida; abilità con name è valida', () => {
        expect(validateCustomEffects([prof('perception')])).toBeNull();
        expect(validateCustomEffects([prof('skill', { name: 'arcana' })])).toBeNull();
    });
});

describe('SR23: il ricalcolo accetta l\'effetto senza tradizione e lo applica al blocco di lancio', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
        resetCustomPackCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

    const feat: CustomFeat = {
        id: 'custom:sr23-feat', name: 'SR23 Feat', description: '', traits: ['general'],
        effects: [prof('spell-dc', { rank: 'master' })], actionType: 'passive', level: 1, timesTakable: 1, requirements: [],
    };

    it('N35: un danno extra salvato con un tipo che l\'editor non offre più passa la lettura del pacchetto e vale ancora', () => {
        const saved = ['all', 'physical'];
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...feat, effects: saved.map(damageType => ({ kind: 'extra-damage', diceNumber: 1, die: 6, damageType }) as CustomEffect) }] });
        const c = { ...createEmptyCharacter(), feats: [{ featId: 'custom:sr23-feat', level: 1, source: 'general' }] } as unknown as Character;
        expect(getCustomExtraDamageDice(c).map(d => `${d.dice} ${d.damageType}`)).toEqual(saved.map(type => `1d6 ${type}`));
    });

    it('Mago L1 con effetto spell-dc maestro senza name: nessun crash, il blocco di lancio è maestro', () => {
        setCustomPack({ ...emptyCustomPack(), feats: [feat] });
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Wizard')!.id, level: 1,
            feats: [{ featId: 'custom:sr23-feat', level: 1, source: 'general' }],
        } as unknown as Character);
        expect(c.spellcasting?.proficiency).toBe('master');
    });
});
