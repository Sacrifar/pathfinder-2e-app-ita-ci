/**
 * Rilevatori di talento che danno un EFFETTO: sotto il livello del talento (voce in uno slot più alto del livello della scheda)
 * non devono dare nulla (invariante del builder, AGENTS.md). Passata sui `getActiveFeats` / `characterHasFeatId` senza filtro di
 * livello (docs/report/rilevatori-livello.md): ognuno dei rilevatori corretti ha qui una riga.
 *
 * Come funziona la riga: la stessa scheda al livello `featLevel`, con la voce nello slot `featLevel + 1` (sopra il livello: «fuori») e
 * nello slot `featLevel` («dentro»). Fuori deve dare lo stesso risultato della scheda SENZA il talento; dentro deve cambiarlo.
 * Il livello della scheda risale e il talento torna a valere (builder: nulla viene cancellato).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getFeatModifiers } from './activeFeatBonuses';
import { getDedicationInstinct, getRageStrikeDamage } from './barbarianRage';
import { hasChampionFeatSlug } from './championFeatEffects';
import { getBlessingSlots, hasShieldOfGrace } from './championBlessingSystem';
import { getDomainInitiateCount, hasAdvancedDomain, hasDomainFocus, hasExpandedDomainInitiate } from './clericDomainSystem';
import { hasDeepLore } from './deepLore';
import { hasFocusAbilities } from './focusCalculator';
import { getExtraSignatureSpells } from './spellHeightening';
import { hasCompanionSource } from './sheetTabs';
import { hasCompanionFeat } from './animalCompanion';
import { getPreparedSnareEntries } from './craftingSlots';
import { getWildShapeForms } from './druidOrderSystem';
import { hasInsectShape } from './druidWildShape';
import { hasExpandAura as hasExpandAuraFromAuras } from './championAuraSystem';
import { hasExpandAura as hasExpandAuraFromReactions } from './championReactionSystem';
import { spellPredicateAllows } from './spellFlatDamage';
import { hasVersatilePerformance } from './prereqValidator';
import { getStrikeSanctificationTrait } from './sanctificationTrait';
import { hasBattleFormSource } from './inventorArmor';

interface Row {
    name: string;
    cls: string;
    featId: string;
    featLevel: number;
    entry?: Partial<CharacterFeat>;
    patch?: Partial<Character>;
    read: (c: Character) => unknown;
}

/** Un talento che apre una forma da battaglia (tratto polymorph e testo «battle form»): preso dai dati, non scritto a mano */
const battleFormFeat = (): string | undefined => getFeats().find(f =>
    hasBattleFormSource({ ...createEmptyCharacter(), level: 20, feats: [{ featId: f.id, level: 1, source: 'class', slotType: 'class' }] } as Character))?.id;

const ROWS: Row[] = [
    { name: 'Well-Versed (bonus ai TS)', cls: 'Fighter', featId: 'well-versed', featLevel: 5, read: c => getFeatModifiers(c, 'will').length },
    { name: 'Dedizione del Barbaro (istinto)', cls: 'Fighter', featId: 'barbarian-dedication', featLevel: 4, entry: { choices: ['animal'] }, read: c => getDedicationInstinct(c) },
    { name: 'Campione: Divine Health (hasChampionFeatSlug)', cls: 'Champion', featId: 'divine-health', featLevel: 6, read: c => hasChampionFeatSlug(c, 'divine-health') },
    { name: 'Campione: Second Blessing (slot di benedizione, oltre il «level >= 8»)', cls: 'Champion', featId: 'second-blessing', featLevel: 10, read: c => getBlessingSlots(c) },
    { name: 'Campione: Shield of Grace (aliasato da characterHasFeatId)', cls: 'Champion', featId: 'shield-of-grace', featLevel: 8, read: c => hasShieldOfGrace(c) },
    { name: 'Chierico: Domain Initiate (conteggio scelte di dominio)', cls: 'Cleric', featId: 'domain-initiate', featLevel: 4, read: c => getDomainInitiateCount(c) },
    { name: 'Chierico: Expanded Domain Initiate', cls: 'Cleric', featId: 'expanded-domain-initiate', featLevel: 8, read: c => hasExpandedDomainInitiate(c) },
    { name: 'Chierico: Advanced Domain', cls: 'Cleric', featId: 'advanced-domain', featLevel: 8, read: c => hasAdvancedDomain(c) },
    { name: 'Chierico: Domain Focus', cls: 'Cleric', featId: 'domain-focus', featLevel: 8, read: c => hasDomainFocus(c) },
    { name: 'Deep Lore (rilevatore)', cls: 'Wizard', featId: 'deep-lore', featLevel: 4, read: c => hasDeepLore(c) },
    { name: 'Versatile Performance', cls: 'Bard', featId: 'versatile-performance', featLevel: 2, read: c => hasVersatilePerformance(c) },
    { name: 'Signature Spell Expansion (oltre il «level >= 10»)', cls: 'Sorcerer', featId: 'signature-spell-expansion', featLevel: 12, read: c => getExtraSignatureSpells(c) },
    { name: 'Linguetta Compagno (nome del talento Familiar)', cls: 'Fighter', featId: 'familiar', featLevel: 4, read: c => hasCompanionSource(c) },
    { name: 'Compagno animale (characterHasFeatId → effettivo)', cls: 'Ranger', featId: '1JnERVwnPtX620f2', featLevel: 2, read: c => hasCompanionFeat(c, 'ranger') },
    { name: 'Trappole preparate: Snare Specialist', cls: 'Ranger', featId: 'snare-specialist', featLevel: 4, read: c => getPreparedSnareEntries(c).length },
    { name: 'Druido: forme di Wild Shape (Insect Shape)', cls: 'Druid', featId: 'insect-shape', featLevel: 6, patch: { classSpecializationId: 'order_wild' }, read: c => getWildShapeForms(c).length },
    { name: 'Dedizione del Campione (tratto santificato ai Colpi)', cls: 'Fighter', featId: 'champion-dedication', featLevel: 2, patch: { deityId: 'deity-abraxas' }, read: c => getStrikeSanctificationTrait(c) },
    { name: 'Forma da battaglia da talento (riga del pannello situazionale)', cls: 'Fighter', featId: battleFormFeat() ?? 'nessun-talento-con-forma-da-battaglia', featLevel: 6, read: c => hasBattleFormSource(c) },
    { name: 'Rage: Raging Thrower (tiro con arma a distanza)', cls: 'Barbarian', featId: 'raging-thrower', featLevel: 4, patch: { activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } }, read: c => getRageStrikeDamage(c, { isRanged: true, isThrown: true, isAgile: false }) },
    { name: 'Campione: Expand Aura (championAuraSystem)', cls: 'Champion', featId: 'expand-aura', featLevel: 6, read: c => hasExpandAuraFromAuras(c) },
    { name: 'Campione: Expand Aura (championReactionSystem)', cls: 'Champion', featId: 'expand-aura', featLevel: 6, read: c => hasExpandAuraFromReactions(c) },
    { name: 'Druido: Insect Shape di Forma Selvatica (druidWildShape)', cls: 'Druid', featId: 'insect-shape', featLevel: 6, read: c => hasInsectShape(c) },
    { name: 'Predicato `feat:` del danno degli incantesimi (spellFlatDamage)', cls: 'Wizard', featId: 'well-versed', featLevel: 4, read: c => spellPredicateAllows(['feat:well-versed'], { name: 'Fireball', traits: [] } as never, c) },
    { name: 'Punti Focalizzazione (hasFocusAbilities)', cls: 'Fighter', featId: 'blessed-one-dedication', featLevel: 4, read: c => hasFocusAbilities(c) },
];

const mk = (row: Row, slot: number | undefined): Character => {
    const base = createEmptyCharacter();
    return {
        ...base,
        ...row.patch,
        classId: getClassIdByName(row.cls)!,
        level: row.featLevel,
        feats: slot === undefined ? [] : [{ featId: row.featId, level: slot, source: 'class', slotType: 'class', ...row.entry }],
    } as Character;
};

describe('rilevatori con effetto: sotto il livello del talento nessun effetto, dal suo livello sì', () => {
    for (const row of ROWS) {
        it(row.name, () => {
            const without = row.read(mk(row, undefined));
            const above = row.read(mk(row, row.featLevel + 1));
            const at = row.read(mk(row, row.featLevel));
            // il talento sopra il livello della scheda non cambia nulla…
            expect(above).toEqual(without);
            // …e al suo livello sì (altrimenti la riga non prova niente: dato o preset della riga sbagliato)
            expect(at).not.toEqual(without);
        });
    }

    it('il livello che risale ripristina l\'effetto (la voce non viene mai cancellata)', () => {
        const row = ROWS.find(r => r.featId === 'well-versed')!;
        const c = mk(row, row.featLevel + 2);
        expect(getFeatModifiers(c, 'will').length).toBe(0);
        expect(getFeatModifiers({ ...c, level: row.featLevel + 2 }, 'will').length).toBeGreaterThan(0);
        expect(c.feats).toHaveLength(1);
    });

    it('i dati hanno almeno un talento con forma da battaglia (il preset della riga relativa non è vuoto)', () => {
        expect(battleFormFeat()).toBeDefined();
    });
});
