import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { hasSpiritFamiliar } from './animistSimpleFeats';
import { hasCombatReading, hasEternalComposition, hasZoophonicComposition } from './bardSimpleFeats';
import { getSelectedBlessings } from './championBlessingSystem';
import { getSacrificeArmorInfo } from './championFeatEffects';
import { getParallelBreakthroughCantrip, getParallelBreakthroughOptions } from './psychicConsciousMind';
import { getThirdAdeptImplement } from './thaumaturgeImplement';
import { getArmor } from '../data/pf2e-loader';
import { hasDomainFocus } from './clericDomainSystem';
import { hasAdvancedWeaponTraining, getAdvancedWeaponTrainingGroup, getAdvancedWeaponGroups } from './fighterWeaponSpecialization';
import { getActiveWeaponModifications, getSelectableBoostTypes, getPersistentBoost, getMegatonStrikeDice } from './inventorWeapon';
import { hasMinorMagic } from './rogueSimpleFeats';
import {
    hasBasicPsychicSpellcasting, hasExpertPsychicSpellcasting, hasMasterPsychicSpellcasting, hasBasicThoughtform, hasAdvancedThoughtform, hasPsiDevelopment,
} from './psychicArchetype';
import {
    hasBasicShooting, hasAdvancedShooting, hasSlingersReadiness, hasPracticedReloads, hasAdvancedFirearmFamiliarity, hasEagleEye,
} from './gunslingerArchetype';
import { hasSwashbucklersRiposte, hasSwashbucklersSpeed } from './swashbucklerArchetype';
import { hasBasicThaumaturgy, hasImplementInitiate, hasResolute, getAdvancedThaumaturgyCount } from './thaumaturgeArchetype';

/**
 * Lotto «file piccoli» di featSlugOnly: ogni rilevatore (o calcolo che legge un talento) riconosce il talento salvato sia per slug sia per _id Foundry
 * (AGENTS.md «Feat / item identifiers»). Una tabella sola, con UNA forma di asserzione per riga: la sonda (`probe`) restituisce quello che si osserva
 * (booleano, conteggio, elenco, dadi), e si controlla che
 *   1. con l'_id Foundry (preso dai dati, mai a mano) la sonda dia lo STESSO risultato che con lo slug;
 *   2. con lo slug il risultato sia DIVERSO da quello senza il talento (la fixture conta davvero: senza questo il punto 1 passerebbe a vuoto).
 * Un rilevatore solo-slug fallisce il punto 1 (con l'_id il risultato resta quello «senza talento»). `over` / `featOver` preparano la scheda (classe, livello,
 * scelte del talento); la classe si prende sempre con getClassIdByName.
 */
type Probe = (c: Character) => unknown;
/** `over`: i campi della scheda, oppure una funzione che li calcola quando serve (dati di gioco: armature, opzioni del Psichico). */
type Over = Partial<Character> | (() => Partial<Character>);
interface Row { label: string; probe: Probe; slug: string; over?: Over; featOver?: Record<string, unknown> }

const classId = (name: string) => getClassIdByName(name)!;
const row = (label: string, probe: Probe, slug: string, over?: Over, featOver?: Record<string, unknown>): Row => ({ label, probe, slug, over, featOver });

const ROWS: Row[] = [
    // Animist, Bard, Cleric, Rogue
    row('hasSpiritFamiliar', hasSpiritFamiliar, 'spirit-familiar-animist'),
    row('hasCombatReading', hasCombatReading, 'combat-reading'),
    row('hasZoophonicComposition', hasZoophonicComposition, 'zoophonic-composition'),
    row('hasEternalComposition', hasEternalComposition, 'eternal-composition'),
    row('hasDomainFocus', hasDomainFocus, 'domain-focus'),
    row('hasMinorMagic', hasMinorMagic, 'minor-magic'),
    // Campione: la seconda benedizione letta dalle scelte del talento (talenti attivi, non «effettivi»)
    row('getSelectedBlessings', getSelectedBlessings, 'second-blessing', { classId: classId('Champion'), level: 10 }, { choices: ['blessed-shield'] }),
    // Campione con Full Plate indossata: Sacrifice Armor (riduzione del danno fisico) — setup come in championBlessings.test.ts
    row('getSacrificeArmorInfo', getSacrificeArmorInfo, 'sacrifice-armor', () => {
        const armor = getArmor().find(a => a.name === 'Full Plate')!;
        return { classId: classId('Champion'), level: 10, equipment: [{ id: armor.id, name: armor.name, quantity: 1 }], equippedArmor: armor.id } as unknown as Partial<Character>;
    }),
    // Psichico: Parallel Breakthrough (cantrip extra scelto) — setup come in evocatori.activeFeats.test.ts
    row('getParallelBreakthroughCantrip', getParallelBreakthroughCantrip, 'parallel-breakthrough', () => {
        const base = { ...createEmptyCharacter(), level: 20, psychicConsciousMind: 'the-distant-grasp' } as unknown as Character;
        return { psychicConsciousMind: 'the-distant-grasp', psychicParallelBreakthrough: getParallelBreakthroughOptions(base)[0] } as unknown as Partial<Character>;
    }),
    // Taumaturgo: Intense Implement (terzo implemento adepto) — setup come in archetypeDetectors.activeFeats.test.ts
    row('getThirdAdeptImplement', getThirdAdeptImplement, 'intense-implement',
        { classId: classId('Thaumaturge'), level: 18, thaumaturgeImplements: { implements: ['tome', 'mirror', 'bell'], adeptImplements: ['tome', 'mirror'] } } as unknown as Partial<Character>),
    // Guerriero: Advanced Weapon Training (booleano, gruppo scelto, elenco dei gruppi)
    row('hasAdvancedWeaponTraining', hasAdvancedWeaponTraining, 'advanced-weapon-training', { classId: classId('Fighter') }, { choices: ['sword'] }),
    row('getAdvancedWeaponTrainingGroup', getAdvancedWeaponTrainingGroup, 'advanced-weapon-training', { classId: classId('Fighter') }, { choices: ['sword'] }),
    row('getAdvancedWeaponGroups', getAdvancedWeaponGroups, 'advanced-weapon-training', { classId: classId('Fighter') }, { choices: ['sword'] }),
    // Inventore
    row('getActiveWeaponModifications (Manifold Modifications)', getActiveWeaponModifications, 'manifold-modifications',
        { classId: classId('Inventor'), level: 10, inventorModifications: [{ name: 'Mod8', level: 8 }] } as unknown as Partial<Character>),
    row('getSelectableBoostTypes (Boost Modulation)', getSelectableBoostTypes, 'boost-modulation',
        { classId: classId('Inventor'), level: 12, inventorWeaponChoices: { offensiveBoost: 'fire', boostModulation: ['cold', 'acid'] } } as unknown as Partial<Character>),
    row('getPersistentBoost', getPersistentBoost, 'persistent-boost',
        { classId: classId('Inventor'), level: 16, inventorWeaponChoices: { offensiveBoost: 'fire' } } as unknown as Partial<Character>),
    row('getMegatonStrikeDice', c => getMegatonStrikeDice(c, '1d8', false), 'megaton-strike', { classId: classId('Inventor'), level: 10 }),
    // Archetipi: Psichico, Pistolero, Spadaccino, Taumaturgo
    row('hasBasicPsychicSpellcasting', hasBasicPsychicSpellcasting, 'basic-psychic-spellcasting'),
    row('hasExpertPsychicSpellcasting', hasExpertPsychicSpellcasting, 'expert-psychic-spellcasting'),
    row('hasMasterPsychicSpellcasting', hasMasterPsychicSpellcasting, 'master-psychic-spellcasting'),
    row('hasBasicThoughtform', hasBasicThoughtform, 'basic-thoughtform'),
    row('hasAdvancedThoughtform', hasAdvancedThoughtform, 'advanced-thoughtform'),
    row('hasPsiDevelopment', hasPsiDevelopment, 'psi-development'),
    row('hasBasicShooting', hasBasicShooting, 'basic-shooting'),
    row('hasAdvancedShooting', hasAdvancedShooting, 'advanced-shooting'),
    row('hasSlingersReadiness', hasSlingersReadiness, 'slinger\'s-readiness'),
    row('hasPracticedReloads', hasPracticedReloads, 'practiced-reloads'),
    row('hasAdvancedFirearmFamiliarity', hasAdvancedFirearmFamiliarity, 'advanced-firearm-familiarity'),
    row('hasEagleEye', hasEagleEye, 'eagle-eye'),
    row('hasSwashbucklersRiposte', hasSwashbucklersRiposte, 'swashbuckler\'s-riposte'),
    row('hasSwashbucklersSpeed', hasSwashbucklersSpeed, 'swashbuckler\'s-speed'),
    row('hasBasicThaumaturgy', hasBasicThaumaturgy, 'basic-thaumaturgy'),
    row('hasImplementInitiate', hasImplementInitiate, 'implement-initiate'),
    row('hasResolute', hasResolute, 'resolute'),
    row('getAdvancedThaumaturgyCount', getAdvancedThaumaturgyCount, 'advanced-thaumaturgy'),
];

/** I talenti d'archetipo della tabella con la Dedizione che richiedono (prerequisiti dei dati): senza, il talento non ha effetto. */
const DEDICATION_OF: Record<string, string> = {
    ...Object.fromEntries(['basic-psychic-spellcasting', 'expert-psychic-spellcasting', 'master-psychic-spellcasting', 'basic-thoughtform', 'advanced-thoughtform', 'psi-development']
        .map(slug => [slug, 'psychic-dedication'])),
    ...Object.fromEntries(['basic-shooting', 'advanced-shooting', 'slinger\'s-readiness', 'practiced-reloads', 'advanced-firearm-familiarity', 'eagle-eye']
        .map(slug => [slug, 'gunslinger-dedication'])),
    ...Object.fromEntries(['swashbuckler\'s-riposte', 'swashbuckler\'s-speed'].map(slug => [slug, 'swashbuckler-dedication'])),
    ...Object.fromEntries(['basic-thaumaturgy', 'implement-initiate', 'resolute', 'advanced-thaumaturgy'].map(slug => [slug, 'thaumaturge-dedication'])),
};

/**
 * La scheda di prova: livello 20 (nessun talento sopra il livello), con o senza il talento salvato come `featId`.
 * La Dedizione richiesta c'e' in entrambi i casi: la differenza misura il solo talento.
 */
const build = (row: Row, featId: string | undefined): Character => ({
    ...createEmptyCharacter(), level: 20,
    ...(typeof row.over === 'function' ? row.over() : row.over),
    feats: [
        ...(DEDICATION_OF[row.slug] ? [{ featId: DEDICATION_OF[row.slug], level: 2, source: 'class' as const }] : []),
        ...(featId ? [{ featId, level: 1, source: 'class' as const, ...row.featOver }] : []),
    ],
}) as unknown as Character;

describe('lotto «file piccoli»: talento riconosciuto per slug e per _id Foundry', () => {
    it('la tabella ha una riga per ognuno dei 35 punti dei 14 file (alcuni file hanno più punti sullo stesso slug)', () => {
        expect(ROWS).toHaveLength(35);
        for (const r of ROWS) expect(getFeatById(r.slug), `${r.label}: slug ${r.slug} non è nei dati`).toBeDefined();
    });

    it.each(ROWS.map(r => [r.label, r] as const))('%s', (_label, r) => {
        const rawId = getFeatById(r.slug)!.rawId!;
        expect(rawId, `${r.slug} senza _id Foundry`).toBeTruthy();
        const none = r.probe(build(r, undefined));
        const bySlug = r.probe(build(r, r.slug));
        const byId = r.probe(build(r, rawId));
        expect(bySlug, `${r.label}: la fixture non cambia nulla con il talento (sonda inutile)`).not.toEqual(none);
        expect(byId, `${r.label}: con l'_id il risultato deve essere quello dello slug`).toEqual(bySlug);
    });

    it('Advanced Thaumaturgy è ripetibile: due voci (una per _id, una per slug) valgono 2', () => {
        const rawId = getFeatById('advanced-thaumaturgy')!.rawId!;
        const c = { ...createEmptyCharacter(), level: 20, feats: [{ featId: 'thaumaturge-dedication', level: 2, source: 'class' }, { featId: rawId, level: 1, source: 'class' }, { featId: 'advanced-thaumaturgy', level: 2, source: 'class' }] } as unknown as Character;
        expect(getAdvancedThaumaturgyCount(c)).toBe(2);
    });

    it('le forme vecchie salvate nelle schede (camelCase) restano riconosciute: «domainFocus» e «advancedWeaponTraining»', () => {
        const mk = (featId: string): Character => ({ ...createEmptyCharacter(), level: 20, classId: classId('Fighter'), feats: [{ featId, level: 1, source: 'class' }] }) as unknown as Character;
        expect(hasDomainFocus(mk('domainFocus'))).toBe(true);
        expect(hasAdvancedWeaponTraining(mk('advancedWeaponTraining'))).toBe(true);
    });

    it('attivo/effettivo invariato: un talento sopra il livello del personaggio non conta (né _id né slug) nei rilevatori «effettivi»', () => {
        const rawId = getFeatById('minor-magic')!.rawId!;
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' }] }) as unknown as Character;
        expect(hasMinorMagic(high('minor-magic'))).toBe(false);
        expect(hasMinorMagic(high(rawId))).toBe(false);
    });
});
