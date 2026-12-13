import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as champion from './championSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti del Campione riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»: `featId` è l'uno o l'altro, `migrateFeatIds()` riscrive gli _id in slug all'apertura, i talenti concessi da altri talenti
 * sono salvati per slug). L'_id si prende dai dati (`getFeatById(slug).rawId`), mai scritto a mano.
 */
const DETECTORS: Array<[keyof typeof champion, string]> = [
    ['hasBrilliantFlash', 'brilliant-flash'], ['hasDesperatePrayer', 'desperate-prayer'], ['hasFaithfulSteed', 'faithful-steed'],
    ['hasIronRepercussions', 'iron-repercussions'], ['hasNimbleReprisal', 'nimble-reprisal'], ['hasOngoingSelfishness', 'ongoing-selfishness'],
    ['hasUnimpededStep', 'unimpeded-step'], ['hasWeightOfGuilt', 'weight-of-guilt'], ['hasDeitysDomain', 'deity\'s-domain'],
    ['hasDivineHealth', 'divine-health'], ['hasOathOfTheAvenger', 'oath-of-the-avenger'], ['hasOathOfTheDefender', 'oath-of-the-defender'],
    ['hasOathOfTheSlayer', 'oath-of-the-slayer'], ['hasVengefulOath', 'vengeful-oath'], ['hasAcceleratingTouch', 'accelerating-touch'],
    ['hasAcclimatedMount', 'acclimated-mount'], ['hasCruelty', 'cruelty'], ['hasLightOfRevelation', 'light-of-revelation'],
    ['hasSecurity', 'security'], ['hasSunBlade', 'sun-blade'], ['hasLoyalWarhorse', 'loyal-warhorse'], ['hasSmite', 'smite'],
    ['hasFaithfulStride', 'faithful-stride'], ['hasGreaterCruelty', 'greater-cruelty'], ['hasGreaterMercy', 'greater-mercy'],
    ['hasGreaterSecurity', 'greater-security'], ['hasHealMount', 'heal-mount'], ['hasSacrificeArmor', 'sacrifice-armor'],
    ['hasSenseHoliness', 'sense-holiness'], ['hasSenseUnholiness', 'sense-unholiness'], ['hasAdvancedDeitysDomain', 'advanced-deity\'s-domain'],
    ['hasDevotedFocus', 'devoted-focus'], ['hasImposingDestrier', 'imposing-destrier'], ['hasResilientTouch', 'resilient-touch'],
    ['hasSpectralAdvance', 'spectral-advance'], ['hasAfflictionMercy', 'affliction-mercy'], ['hasAmplifyingTouch', 'amplifying-touch'],
    ['hasBlessedCounterstrike', 'blessed-counterstrike'], ['hasChampionsSacrifice', 'champion\'s-sacrifice'], ['hasDivineWall', 'divine-wall'],
    ['hasEnforceOath', 'enforce-oath'], ['hasGruesomeStrike', 'gruesome-strike'], ['hasLastingDoubt', 'lasting-doubt'],
    ['hasLiberatingStride', 'liberating-stride'], ['hasPaleHorse', 'pale-horse'], ['hasSteedsTopplingStrike', 'steed\'s-toppling-strike'],
    ['hasGreaterInterpose', 'greater-interpose'], ['hasAuspiciousMount', 'auspicious-mount'], ['hasInstrumentOfSlaughter', 'instrument-of-slaughter'],
    ['hasInstrumentOfZeal', 'instrument-of-zeal'], ['hasCelestialForm', 'celestial-form'], ['hasFiendishForm', 'fiendish-form'],
    ['hasRejuvenatingTouch', 'rejuvenating-touch'], ['hasRetributiveFocus', 'retributive-focus'], ['hasSwiftRetribution', 'swift-retribution'],
    ['hasUltimateMercy', 'ultimate-mercy'], ['hasArmamentParagon', 'armament-paragon'], ['hasBanishingBlow', 'banishing-blow'],
    ['hasEverdistantDefense', 'everdistant-defense'], ['hasShieldParagon', 'shield-paragon'], ['hasDeityDomain', 'deity\'s-domain'],
    ['hasAdvancedDeityDomain', 'advanced-deity\'s-domain'], ['hasDivineGrace', 'divine-grace'], ['hasMercy', 'mercy'],
];

const withFeat = (featId: string): Character => ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level: 1, source: 'class' as const }] }) as Character;

describe('championSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella copre tutti i rilevatori has* di un singolo talento esportati dal file (64; esclusi i tre composti)', () => {
        const COMPOSITE = ['hasMountFeats', 'hasMercyFeats', 'hasCrueltyFeats'];
        const exported = Object.keys(champion).filter(name => name.startsWith('has') && !COMPOSITE.includes(name)).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS).toHaveLength(64);
    });

    it.each(DETECTORS)('%s: lo slug «%s» è un talento dei dati con un _id diverso', (_name, slug) => {
        const feat = getFeatById(slug);
        expect(feat, `slug ${slug} non è nei dati`).toBeDefined();
        expect(feat!.rawId, `${slug} senza _id Foundry`).toBeTruthy();
        expect(feat!.rawId).not.toBe(slug);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry → true; per slug → true; assente → false', (name, slug) => {
        const detect = champion[name] as (c: Character) => boolean;
        expect(detect(withFeat(getFeatById(slug)!.rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta (attivo/effettivo invariato), né con _id né con slug', () => {
        const slug = 'divine-grace';
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        expect(champion.hasDivineGrace(high(slug))).toBe(false);
        expect(champion.hasDivineGrace(high(getFeatById(slug)!.rawId!))).toBe(false);
    });
});
