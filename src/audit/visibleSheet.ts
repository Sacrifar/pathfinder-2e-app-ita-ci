/**
 * Che cosa della scheda ricalcolata il giocatore LEGGE. VISIBLE_FIELDS e le proiezioni dei sottocampi (SHOWN_OF) stanno SOLO qui: li usano l'audit
 * K16 per occorrenza e l'audit di background ed eredita' (backgroundHeritageLib.ts). Equipaggiamento e incantesimi proiettati sono oggetti con i nomi,
 * cosi' i percorsi dei campi cambiati si leggono (`fields.equipment[].worn`).
 * Resta doppio in backgroundHeritageLib.ts, con differenze volute o di forma: la normalizzazione (stableJson, che li' toglie anche i campi che ripetono
 * le scelte), la sua `visibleSheet` a stringa (stessi tre blocchi: campi, righe dei talenti, gradi nelle armi), `diffPaths` (li' sulla scheda intera e a
 * tre livelli) e languageSlots.
 */
import type { Character, EquippedItem } from '../types/character';
import { isGrantedInventoryItem, isInactiveGrantedItem } from '../utils/grantedItems';
import { shownEquipment } from '../utils/grantedItemsActive';
import { grantedSourceName } from '../utils/grantedItemsLabels';
import { getWeaponProficiencyRank } from '../utils/pf2e-math';
import { getLanguageChoices } from '../utils/recalcMovementSenses';

/**
 * Id delle righe del pannello e delle spunte: finiscono con la posizione della regola tra tutte le regole attive («classFeature:X:FlatModifier:3»).
 * Spegnere UNA QUALSIASI regola rinumera quelle dopo, e sembrerebbe un effetto: la posizione si toglie dal confronto
 */
const RULE_POSITION = /(:[A-Z][A-Za-z]+(?::[a-z][a-z0-9-]*)?):\d+/g;
/** Momenti e id fatti con l'ora: cambiano a ogni giro */
const MOMENT = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g;
const TIMED_ID = /\binst-[0-9a-z]+-[0-9a-z]+-[0-9a-z]+/g;
export const normalize = (json: string) => json.replace(RULE_POSITION, '$1').replace(MOMENT, 'momento').replace(TIMED_ID, 'inst');

/**
 * Campi del personaggio salvato che un giocatore legge sulla scheda o in stampa (decisi uno per uno da chi li legge in componenti e pagine, anche
 * attraverso una funzione). Il resto e' contabilita': una regola che scrive solo li' non ha un effetto visibile. Fuori apposta:
 * `unassignedLanguageSlots` (nessuna schermata lo legge), `grantedItemLedger`, `encumberedByBulk`, `weaponProficiencies` intero (i quattro gradi
 * dell'intestazione sono sotto, il resto si vede nei Colpi), `buffs` (si misurano dove arrivano: numeri e Colpi), `manualSkillTraining` (il grado sta
 * in `skills`), gli id delle scelte. Nel dubbio un campo sta fuori: quell'errore da' una riga da leggere, l'altro tace
 */
export const VISIBLE_FIELDS = [
    'abilityScores', 'abilityBoosts', 'hitPoints', 'heroPoints', 'skills', 'saves', 'perception', 'armorClass', 'armorProficiencies',
    'classDCs', 'speed', 'conditionalSpeeds', 'senses', 'senseDetails', 'languages', 'resistances', 'weaknesses', 'immunities',
    'fastHealing', 'regeneration', 'generalStats', 'spellcasting', 'equipment', 'shieldState', 'currency', 'conditions', 'pets',
    'customResources',
] as const;

/** Una voce d'inventario come la mostrano i pannelli Equipaggiamento e Colpi (di `grantedBy` si vede l'etichetta, non la chiave) */
const shownItem = (item: EquippedItem) => ({
    id: item.id, name: item.name, quantity: item.quantity, worn: item.worn, wielded: item.wielded, invested: item.invested, runes: item.runes,
    containerId: item.containerId,
    grantedLabel: isGrantedInventoryItem(item) ? grantedSourceName(item, 'en') ?? 'fonte ignota' : null,
    inactiveGrant: isInactiveGrantedItem(item),
});

/** Cio' che mostra il pannello Incantesimi: restano fuori i registri di cio' che ogni passo ha aggiunto */
function shownSpellcasting(casting: Character['spellcasting']): unknown {
    if (!casting) return casting;
    const { focusPool, innateSpells } = casting;
    return {
        tradition: casting.tradition, spellcastingType: casting.spellcastingType, keyAbility: casting.keyAbility, proficiency: casting.proficiency,
        spellSlots: casting.spellSlots, restrictedSlots: casting.restrictedSlots, knownSpells: casting.knownSpells, preparedSpells: casting.preparedSpells,
        preparedSlots: casting.preparedSlots, heightenedSpells: casting.heightenedSpells, signatureSpells: casting.signatureSpells,
        focusSpells: casting.focusSpells, focusPool: focusPool && [focusPool.current, focusPool.max], rituals: casting.rituals,
        archetypeCasting: casting.archetypeCasting, archetypeEntry: casting.archetypeEntry, archetypeEntries: casting.archetypeEntries,
        apparitionEntry: casting.apparitionEntry,
        innateSpells: innateSpells?.map(s => [
            s.spellId, s.uses, s.maxUses, s.tradition, s.heightenedRank, s.keyAbility, s.itemGrantKey, s.itemFrequency, !!s.usesGroup, s.castRanks, s.castCost, s.conditionKey, s.mythicProficiency, s.period,
            // the source is also written when another row has the same spell, or the use is shared (needsInnateSourceName)
            s.itemGrantKey || s.usesGroup || (s.keyAbility && s.keyAbility !== 'cha') || innateSpells.some(o => o !== s && o.spellId === s.spellId) ? s.source : null,
            // the traits the source takes away show in the spell's details and in its roll (getInnateSpellList)
            s.removedTraits,
        ]),
    };
}

/**
 * I campi visibili che tengono anche contabilita': si confronta solo cio' che una schermata ne legge. `generalStats` resta intero: ognuno dei suoi sette
 * valori ha un lettore (dyingMax, recoveryDcModifier e recoveryIgnoresDying: ActiveConditions, gli ultimi due con getRecoveryCheckDC;
 * restHealingMultiplier e restHealingAddend: RestModal; investitureMax: GearPanel; negativeHealing: intestazione dei Punti Ferita). Della CA il pannello
 * Difese legge tre valori: gli altri fanno solo il numero, misurato in 'numeri'. Di un incantesimo innato la fonte si scrive solo sulle righe di un
 * oggetto, su quelle con l'uso condiviso o con un'altra riga dello stesso incantesimo, e nella riga delle statistiche di una caratteristica diversa dal Carisma (InnateSpellsTab). Degli oggetti: di `grantedBy` si vede l'etichetta
 * «Concesso da …» (GrantedItemBadge), non la chiave
 */
export const SHOWN_OF: Partial<Record<(typeof VISIBLE_FIELDS)[number], (character: Character) => unknown>> = {
    equipment: c => c.equipment && shownEquipment(c.equipment).map(shownItem),
    spellcasting: c => shownSpellcasting(c.spellcasting),
    armorClass: c => [c.armorClass?.proficiency, c.armorClass?.itemBonus, c.armorClass?.dexCap],
    pets: c => c.pets?.map(p => [p.id, p.name, p.type, p.data, p.notes]),
};

/** La parte della scheda che si legge; di ogni talento la riga mostra talento, livello, slot e scelte */
export function visibleSheet(character: Character): Record<string, unknown> {
    const stored = character as unknown as Record<string, unknown>;
    return {
        fields: Object.fromEntries(VISIBLE_FIELDS.map(field => [field, SHOWN_OF[field] ? SHOWN_OF[field]!(character) : stored[field]])),
        feats: (character.feats ?? []).map(f => [f.featId, f.level, f.slotType, f.choices]),
        // l'intestazione delle competenze nelle armi del pannello dei Colpi
        weaponRanks: ['simple', 'martial', 'advanced', 'unarmed'].map(category => getWeaponProficiencyRank(character, category)),
    };
}

/** Cio' che mostrano il piano e la scelta delle lingue: le lingue automatiche e quante restano da scegliere */
export function languageSlots(character: Character): unknown {
    const { fixedLanguages, totalSlots } = getLanguageChoices(character);
    return [fixedLanguages, totalSlots];
}

/** Dove due oggetti differiscono: `campo.sotto[]`, fino a quattro livelli */
export function diffPaths(before: unknown, after: unknown): string[] {
    const out = new Set<string>();
    const walk = (a: unknown, b: unknown, path: string, depth: number) => {
        if (JSON.stringify(a) === JSON.stringify(b)) return;
        const objects = !!a && !!b && typeof a === 'object' && typeof b === 'object';
        if (depth >= 4 || !objects || Array.isArray(a) !== Array.isArray(b)) { out.add(path); return; }
        if (Array.isArray(a) && Array.isArray(b)) {
            if (a.length !== b.length) out.add(`${path}[]`);
            else a.forEach((item, i) => walk(item, b[i], `${path}[]`, depth + 1));
            return;
        }
        const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
        for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) walk(left[key], right[key], path ? `${path}.${key}` : key, depth + 1);
    };
    walk(before, after, '', 0);
    return [...out].sort();
}
