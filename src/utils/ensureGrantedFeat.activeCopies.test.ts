/**
 * ensureGrantedFeats e copie proprie INATTIVE (SF2 talenti attivi): con Archetipo Gratuito spento una copia a mano in slot
 * 'archetype' non e' attiva, quindi non rende ridondante la concessione (altrimenti il PG resta senza talento).
 * Con la variante accesa, o fuori dallo slot archetipo, la copia propria resta valida e la concessione e' ridondante.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { loadContentTranslations } from '../data/i18n';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { ensureCommanderShieldBlock } from './commanderSimpleFeats';

beforeAll(async () => { await loadContentTranslations(); });

const GRANT = 'test:source';
const off = { ...createEmptyCharacter().variantRules, freeArchetype: false };
const spec = { slug: 'lengthy-diversion', rawIds: ['HEBXaS656MZTiWFu'], level: 4, slotType: 'skill' as const };
const copy = (slotType: CharacterFeat['slotType'], level = 2, featId = 'lengthy-diversion'): CharacterFeat =>
    ({ featId, level, source: slotType === 'archetype' ? 'archetype' : 'skill', slotType }) as CharacterFeat;
const hasGrant = (feats: CharacterFeat[]) => feats.some(f => f.grantedBy === GRANT);

describe('ensureGrantedFeats: copia propria inattiva non blocca la concessione', () => {
    it('FA spento + copia in slot archetype: la concessione avviene; la copia resta', () => {
        const feats = [copy('archetype')];
        const out = ensureGrantedFeats(feats, GRANT, [spec], { variantRules: off, feats });
        expect(hasGrant(out)).toBe(true);
        expect(out.filter(f => !f.grantedBy)).toEqual(feats);
    });

    it('FA acceso + copia in slot archetype (livello <= concessione): concessione ridondante, nessuna voce nuova', () => {
        const feats = [copy('archetype')];
        const out = ensureGrantedFeats(feats, GRANT, [spec], { variantRules: { freeArchetype: true } as Character['variantRules'], feats });
        expect(hasGrant(out)).toBe(false);
    });

    it('FA spento + copia in slot skill (attiva): concessione ridondante', () => {
        const feats = [copy('skill')];
        const out = ensureGrantedFeats(feats, GRANT, [spec], { variantRules: off, feats });
        expect(hasGrant(out)).toBe(false);
    });

    it('senza il quarto argomento nessun filtro (compatibilita\' dei chiamanti esistenti)', () => {
        const feats = [copy('archetype')];
        expect(hasGrant(ensureGrantedFeats(feats, GRANT, [spec]))).toBe(false);
    });
});

function commander(feats: CharacterFeat[], freeArchetype: boolean): Character {
    return {
        ...createEmptyCharacter(),
        level: 10,
        classId: getClassIdByName('Commander')!,
        feats,
        variantRules: freeArchetype ? { freeArchetype: true } : undefined,
    } as Character;
}

describe('Comandante: Lengthy Diversion / Battle Medicine con copia inattiva in slot archetype', () => {
    const parent = (slug: string): CharacterFeat => ({ featId: slug, level: 2, source: 'class', slotType: 'class' } as CharacterFeat);

    it('FA spento: la copia di Lengthy Diversion in slot archetype non impedisce la concessione di Deceptive Tactics', () => {
        const c = ensureCommanderShieldBlock(commander([parent('deceptive-tactics'), copy('archetype')], false));
        expect(c.feats?.some(f => f.grantedBy === 'feat:deceptive-tactics:lengthy-diversion')).toBe(true);
        expect(c.feats?.filter(f => f.featId === 'lengthy-diversion' && f.slotType === 'archetype')).toHaveLength(1);
    });

    it('FA acceso: la copia in slot archetype copre la concessione (nessun doppione)', () => {
        const c = ensureCommanderShieldBlock(commander([parent('deceptive-tactics'), copy('archetype')], true));
        expect(c.feats?.some(f => f.grantedBy === 'feat:deceptive-tactics:lengthy-diversion')).toBe(false);
    });

    it('FA spento: la copia di Battle Medicine in slot archetype non impedisce la concessione di Officer\'s Medical Training', () => {
        const c = ensureCommanderShieldBlock(commander([parent('officer\'s-medical-training'), copy('archetype', 2, 'battle-medicine')], false));
        expect(c.feats?.some(f => f.grantedBy === 'feat:officers-medical-training:battle-medicine')).toBe(true);
    });
});
