/**
 * Lotto 4a «talenti attivi»: i sistemi per classe di campione, chierico e druido non applicano i talenti in slot 'archetype'
 * (Dedizione multiclasse) con Archetipo Gratuito spento; con la variante accesa gli effetti ci sono. Le voci restano in `feats`.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { hasAuraOfCourage, hasExpandAura } from './championReactionSystem';
import { getActiveAuras, hasAura } from './championAuraSystem';
import { hasRadiantArmament, getBlessingSlots } from './championBlessingSystem';
import { hasChampionFeatSlug, getSacrificeArmorInfo } from './championFeatEffects';
import { hasHealingHands, getHealDiceSize } from './clericDivineFont';
import { hasDomainFocus, getDomainInitiateCount, getSelectedDomains, setDomainInitiateChoice, CLOISTERED_DOMAIN_GRANT } from './clericDomainSystem';
import { getArmor } from '../data/pf2e-loader';
import { getOrderExplorerOrders, getWildShapeForms } from './druidOrderSystem';
import { ensureDruidGrants, hasDruidPrimalFocus } from './druidGaps';

const hero = (className: string, feats: CharacterFeat[], freeArchetype: boolean, level = 14): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
const arch = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level: 2, source: 'class', slotType: 'archetype', ...extra });
const cls = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level: 2, source: 'class', slotType: 'class', ...extra });

describe('campione: talenti in slot archetype (Champion Dedication multiclasse)', () => {
    const feats = (slot: (f: string) => CharacterFeat) => [
        arch('champion-dedication'), slot('aura-of-courage'), slot('expand-aura'), slot('radiant-armament'), slot('second-blessing'),
    ];

    it('Archetipo Gratuito spento: auree, potenziamenti e benedizioni assenti', () => {
        const c = hero('Champion', feats(f => arch(f)), false);
        expect(hasAuraOfCourage(c)).toBe(false);
        expect(hasExpandAura(c)).toBe(false);
        expect(hasAura(c, 'aura-of-courage')).toBe(false);
        expect(getActiveAuras(c)).toEqual([]);
        expect(hasRadiantArmament(c)).toBe(false);
        expect(getBlessingSlots(c)).toBe(1); // solo Blessing of the Devoted (3°): Second Blessing inattivo
        expect(c.feats).toHaveLength(5); // niente viene cancellato
    });

    it('Archetipo Gratuito acceso: gli effetti ci sono', () => {
        const c = hero('Champion', feats(f => arch(f)), true);
        expect(hasAuraOfCourage(c)).toBe(true);
        expect(hasExpandAura(c)).toBe(true);
        expect(hasAura(c, 'aura-of-courage')).toBe(true);
        expect(getActiveAuras(c).map(a => a.featId)).toEqual(['aura-of-courage']);
        expect(hasRadiantArmament(c)).toBe(true);
        expect(getBlessingSlots(c)).toBe(2);
    });

    it('lo stesso talento in slot di classe resta attivo anche con la variante spenta', () => {
        const c = hero('Champion', feats(f => cls(f)), false);
        expect(hasAuraOfCourage(c)).toBe(true);
        expect(hasRadiantArmament(c)).toBe(true);
        expect(getBlessingSlots(c)).toBe(2);
    });

    it('championFeatEffects: hasChampionFeatSlug e Sacrifice Armor seguono lo stato attivo', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor');
        expect(armor).toBeDefined();
        const mk = (fa: boolean): Character => ({
            ...hero('Champion', [arch('champion-dedication'), arch('sacrifice-armor', { level: 8 }), arch('divine-health')], fa),
            equippedArmor: armor!.id,
        });
        expect(hasChampionFeatSlug(mk(false), 'divine-health')).toBe(false);
        expect(hasChampionFeatSlug(mk(true), 'divine-health')).toBe(true);
        // con l'armatura equipaggiata la differenza dipende SOLO dal talento attivo
        expect(getSacrificeArmorInfo(mk(false))).toBeUndefined();
        expect(getSacrificeArmorInfo(mk(true))).toMatchObject({ armorLevel: armor!.level ?? 0, reduction: expect.any(Number), broken: false });
        expect(getSacrificeArmorInfo({ ...mk(false), feats: mk(false).feats.map(f => ({ ...f, slotType: 'class' as const })) })).toBeDefined();
        // un oggetto senza variantRules (chiamanti parziali) si legge come con l'Archetipo Gratuito spento: decide il lettore unico
        // (getEffectiveFeats), quindi lo slot 'archetype' non dà l'effetto. Prima valeva tutte le voci; le schede vere hanno sempre variantRules
        // (il livello serve: la voce sopra il livello del PG non dà l'effetto; il `level` è nel tipo, così `tsc` trova i chiamanti parziali)
        const partial = { feats: [arch('champion-dedication'), arch('divine-health')], level: 20 };
        expect(hasChampionFeatSlug(partial, 'divine-health')).toBe(false);
        // lo stesso oggetto con la variante accesa: l'effetto c'è
        expect(hasChampionFeatSlug({ ...partial, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } }, 'divine-health')).toBe(true);
    });
});

describe('chierico: talenti in slot archetype (Cleric Dedication multiclasse)', () => {
    const feats = () => [
        arch('cleric-dedication'), arch('healing-hands'), arch('domain-focus'), arch('domain-initiate', { choices: ['healing'] }),
    ];

    it('Archetipo Gratuito spento: Healing Hands, Domain Focus e Domain Initiate non contano', () => {
        const c = hero('Fighter', feats(), false);
        expect(hasHealingHands(c)).toBe(false);
        expect(getHealDiceSize(c)).toBe('d8');
        expect(hasDomainFocus(c)).toBe(false);
        expect(getDomainInitiateCount(c)).toBe(0);
        expect(getSelectedDomains(c)).toEqual([]);
        expect(c.feats).toHaveLength(4);
    });

    it('Archetipo Gratuito acceso: effetti presenti', () => {
        const c = hero('Fighter', feats(), true);
        expect(hasHealingHands(c)).toBe(true);
        expect(getHealDiceSize(c)).toBe('d10');
        expect(hasDomainFocus(c)).toBe(true);
        expect(getDomainInitiateCount(c)).toBe(1);
        expect(getSelectedDomains(c)).toEqual(['healing']);
    });
});

describe('chierico: unicita\' del dominio sulle copie salvate (anche inattive)', () => {
    // Cloistered: copia concessa senza dominio (indice 2) + copia presa in slot archetipo su 'healing' (indice 1)
    const feats = (): CharacterFeat[] => [
        arch('cleric-dedication'), arch('domain-initiate', { choices: ['healing'] }),
        { featId: 'domain-initiate', level: 1, source: 'bonus', slotType: 'class', grantedBy: CLOISTERED_DOMAIN_GRANT },
    ];

    it('FA spento: scegliere sulla copia concessa il dominio della copia inattiva e\' rifiutato', () => {
        const c = hero('Cleric', feats(), false);
        expect(getSelectedDomains(c)).toEqual([]); // la copia in archetipo e' inattiva
        expect(setDomainInitiateChoice(c, 2, 'healing')).toBe(c);
        const other = setDomainInitiateChoice(c, 2, 'death');
        expect(other.feats[2].choices).toEqual(['death']);
    });

    it('FA acceso: stesso rifiuto, e riaccendendo la variante non restano due copie sullo stesso dominio', () => {
        const c = hero('Cleric', feats(), true);
        expect(setDomainInitiateChoice(c, 2, 'healing')).toBe(c);
    });
});

describe('druido: talenti in slot archetype (Druid Dedication multiclasse)', () => {
    const feats = () => [
        arch('druid-dedication'), arch('order-explorer', { level: 4, choices: ['leaf'] }), arch('primal-focus', { level: 4 }),
        arch('insect-shape', { level: 6 }),
    ];

    it('Archetipo Gratuito spento: Order Explorer, Primal Focus e le forme non contano; il talento concesso sparisce', () => {
        const c = hero('Druid', feats(), false);
        expect(getOrderExplorerOrders(c)).toEqual([]);
        expect(hasDruidPrimalFocus(c)).toBe(false);
        const granted = ensureDruidGrants(c).feats.filter(f => f.grantedBy?.startsWith('feat:order-explorer:'));
        expect(granted).toEqual([]);
        expect(c.feats).toHaveLength(4);
    });

    it('Archetipo Gratuito acceso: Order Explorer, Primal Focus e talento di 1° livello concesso presenti', () => {
        const c = hero('Druid', feats(), true);
        expect(getOrderExplorerOrders(c).map(o => o.id)).toContain('order_leaf');
        expect(hasDruidPrimalFocus(c)).toBe(true);
        const granted = ensureDruidGrants(c).feats.filter(f => f.grantedBy?.startsWith('feat:order-explorer:'));
        expect(granted.map(f => f.featId)).toEqual(['leshy-familiar']);
    });

    it('forme di Forma Selvatica: Insect Shape in slot archetype conta solo con la variante accesa', () => {
        const wild = (fa: boolean): Character => ({
            ...hero('Druid', [arch('druid-dedication'), arch('insect-shape', { level: 6 })], fa), classSpecializationId: 'order_wild',
        });
        expect(getWildShapeForms(wild(false))).not.toContain('Ant');
        expect(getWildShapeForms(wild(true))).toContain('Ant');
        expect(getWildShapeForms(wild(false))).toContain('Pest Form'); // la base resta
    });
});
