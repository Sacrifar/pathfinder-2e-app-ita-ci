/**
 * Effetti di Blood Magic che lo Stregone conosce e scelta di quello da usare (Player Core 2: "scegli UN effetto di Blood Magic che conosci",
 * di norma uno solo alla volta). Gli effetti sono quello del lignaggio (piu' quello del lignaggio secondario con Crossblooded Evolution) e quelli
 * dei talenti "You know the following blood magic effect": Propelling Sorcery, Explosion of Power, Terraforming Trickery, Reflect Harm.
 *
 * Modulo foglia (niente import da sorcererBloodMagic / sorcererPotency, che lo leggono: nessun ciclo).
 * Stato di scheda: `blood-magic:<chiave>` in `activeToggles` (la chiave e' il lignaggio `bloodline_<nome>` o lo slug del talento; lo stesso
 * formato dell'opzione Foundry `blood-magic:<slug>`). Nessuna scelta valida = l'effetto della stirpe primaria (anche con Mesosangue: il secondario si offre solo se scelto). Una scelta che non vale piu'
 * (talento tolto, sopra il livello, archetipo spento) si ignora in lettura e NON si cancella: torna valida quando la condizione torna.
 * Gli effetti dei talenti dipendono dal bersaglio o dal terreno: restano promemoria nel SorcererModal, mai modificatori sempre attivi.
 */
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { normalizeBloodlineId } from '../data/spellSlotProgression';
import { getEffectiveFeats } from './featSlotUsage';
import { getSecondaryBloodline } from './sorcererCrossblood';

export const BLOOD_MAGIC_TOGGLE_PREFIX = 'blood-magic:';

/** Talenti che danno un effetto di Blood Magic in piu' (slug), nell'ordine dei livelli */
export const BLOOD_MAGIC_FEAT_SLUGS = ['propelling-sorcery', 'explosion-of-power', 'terraforming-trickery', 'reflect-harm'] as const;

export interface BloodMagicEffectRef {
    /** `bloodline_<nome>` (lignaggio) oppure lo slug del talento: e' anche il suffisso del toggle */
    key: string;
    kind: 'lineage' | 'feat';
}

/** Lignaggio primario dello Stregone (`bloodline_<nome>`), o undefined se la classe non e' lo Stregone */
export function sorcererBloodline(character: Character): string | undefined {
    const sorcererId = getClassIdByName('Sorcerer');
    if (!sorcererId || character.classId !== sorcererId) return undefined;
    return normalizeBloodlineId(character.classSpecializationId);
}

/** Lignaggi di cui lo Stregone conosce il Blood Magic: il primario e, con Crossblooded Evolution, il secondario. */
export function knownBloodlines(character: Character): string[] {
    const primary = sorcererBloodline(character);
    const secondary = getSecondaryBloodline(character);
    // Stregone d'archetipo: il lignaggio della Dedizione non da' Blood Magic, solo quello scelto con Crossblooded Evolution ("You know the blood magic effect of that bloodline")
    if (!primary) return secondary && hasSorcererArchetypeBloodMagic(character) ? [`bloodline_${secondary}`] : [];
    return secondary && `bloodline_${secondary}` !== primary ? [primary, `bloodline_${secondary}`] : [primary];
}

/** Slug (tra quelli dati) dei talenti in effetto: attivi (archetipo acceso) e presi a un livello fino a quello del personaggio; slug e _id Foundry */
function ownedSlugsAmong(character: Character, slugs: readonly string[]): string[] {
    const out: string[] = [];
    for (const owned of getEffectiveFeats(character)) {
        if (owned.level > character.level) continue;
        const slug = getFeatById(owned.featId)?.id;
        if (slug && slugs.includes(slug) && !out.includes(slug)) out.push(slug);
    }
    return slugs.filter(s => out.includes(s));
}

/** Slug dei talenti di Blood Magic in effetto (nell'ordine dei livelli) */
function ownedFeatEffectSlugs(character: Character): string[] {
    return ownedSlugsAmong(character, BLOOD_MAGIC_FEAT_SLUGS);
}

/**
 * Stregone d'archetipo senza la classe (Sorcerer Dedication in effetto). Player Core 2: la Dedizione "non da' altre capacita' della stirpe", quindi
 * niente Blood Magic del lignaggio; i talenti "You know the following blood magic effect" restano effetti conosciuti (e Blood Rising li genera).
 */
export function hasSorcererArchetypeBloodMagic(character: Character): boolean {
    const sorcererId = getClassIdByName('Sorcerer');
    if (sorcererId && character.classId === sorcererId) return false;
    return ownedSlugsAmong(character, ['sorcerer-dedication']).length > 0;
}

/**
 * Gli effetti di Blood Magic conosciuti: prima i lignaggi, poi i talenti (nell'ordine dei livelli).
 * Stregone di classe: lignaggi + talenti. Archetipo Stregone (Dedizione): solo i talenti. Chiunque altro: vuoto.
 */
export function getKnownBloodMagicEffects(character: Character): BloodMagicEffectRef[] {
    const lineages = knownBloodlines(character);
    if (lineages.length === 0 && !hasSorcererArchetypeBloodMagic(character)) return [];
    return [
        ...lineages.map((key): BloodMagicEffectRef => ({ key, kind: 'lineage' })),
        ...ownedFeatEffectSlugs(character).map((key): BloodMagicEffectRef => ({ key, kind: 'feat' })),
    ];
}

/** Toggle del secondo effetto (`second-blood-magic:<chiave>`: stesso nome dell'opzione Foundry dei talenti) */
export const SECOND_BLOOD_MAGIC_TOGGLE_PREFIX = 'second-blood-magic:';

/** Blood Sovereignty (liv 12): ogni volta che ottieni un effetto di Blood Magic puoi ottenerne due, perdendo PF pari a 2 x rango */
export const SECOND_BLOOD_MAGIC_FEAT_SLUGS = ['blood-sovereignty'] as const;
/**
 * Blood Ascendancy (liv 14): due effetti SOLO quando li ottieni tramite Blood Rising (la reazione). Il selettore del secondo effetto e' stato di scheda
 * senza contesto, quindi per Ascendancy non c'e' selettore: nel modale e' un promemoria (hasBloodAscendancy).
 */
export const BLOOD_ASCENDANCY_SLUG = 'blood-ascendancy';

/** Il personaggio ha un talento che gli fa beneficiare sempre di due effetti di Blood Magic insieme (Blood Sovereignty)? */
export function canUseSecondBloodMagic(character: Character): boolean {
    return getKnownBloodMagicEffects(character).length > 1 && ownedSlugsAmong(character, SECOND_BLOOD_MAGIC_FEAT_SLUGS).length > 0;
}

/** Ha Blood Ascendancy in effetto (due effetti tramite Blood Rising: promemoria, nessun selettore)? */
export function hasBloodAscendancy(character: Character): boolean {
    return getKnownBloodMagicEffects(character).length > 1 && ownedSlugsAmong(character, [BLOOD_ASCENDANCY_SLUG]).length > 0;
}

/** L'effetto scelto, se il toggle nomina un effetto che il personaggio conosce adesso; altrimenti undefined (= il lignaggio, nessun filtro) */
export function getChosenBloodMagicEffect(character: Character): BloodMagicEffectRef | undefined {
    const on = (character.activeToggles ?? []).filter(t => t.startsWith(BLOOD_MAGIC_TOGGLE_PREFIX)).map(t => t.slice(BLOOD_MAGIC_TOGGLE_PREFIX.length));
    if (on.length === 0) return undefined;
    return getKnownBloodMagicEffects(character).find(e => on.includes(e.key));
}

/** L'effetto in uso: quello scelto o, senza scelta valida, quello della stirpe primaria (anche con Mesosangue); undefined per chi non e' Stregone */
export function getEffectiveBloodMagicEffect(character: Character): BloodMagicEffectRef | undefined {
    return getChosenBloodMagicEffect(character) ?? getKnownBloodMagicEffects(character)[0];
}

/** Il secondo effetto scelto (Blood Sovereignty / Blood Ascendancy): solo se il talento c'e' adesso, l'effetto e' conosciuto e diverso dal primo; altrimenti undefined */
export function getSecondBloodMagicEffect(character: Character): BloodMagicEffectRef | undefined {
    if (!canUseSecondBloodMagic(character)) return undefined;
    const on = (character.activeToggles ?? []).filter(t => t.startsWith(SECOND_BLOOD_MAGIC_TOGGLE_PREFIX)).map(t => t.slice(SECOND_BLOOD_MAGIC_TOGGLE_PREFIX.length));
    if (on.length === 0) return undefined;
    const first = getEffectiveBloodMagicEffect(character);
    return getKnownBloodMagicEffects(character).find(e => on.includes(e.key) && e.key !== first?.key);
}

/** Gli effetti di Blood Magic in uso adesso: il primo e, se c'e' un talento che lo permette e il giocatore l'ha scelto, il secondo */
export function getActiveBloodMagicEffects(character: Character): BloodMagicEffectRef[] {
    const first = getEffectiveBloodMagicEffect(character);
    if (!first) return [];
    const second = getSecondBloodMagicEffect(character);
    return second ? [first, second] : [first];
}

/** Il Blood Magic di questo lignaggio e' tra quelli in uso? La stirpe primaria senza scelta, altrimenti quello scelto (o il secondo con Sovereignty / Ascendancy). */
export function isLineageBloodMagicChosen(character: Character, bloodline: string): boolean {
    return getActiveBloodMagicEffects(character).some(e => e.kind === 'lineage' && e.key === bloodline);
}

/** Sceglie il secondo effetto (`null` = nessuno). Non tocca la scelta del primo. */
export function setSecondBloodMagicChoice(character: Character, key: string | null): Character {
    const rest = (character.activeToggles ?? []).filter(t => !t.startsWith(SECOND_BLOOD_MAGIC_TOGGLE_PREFIX));
    return { ...character, activeToggles: key ? [...rest, `${SECOND_BLOOD_MAGIC_TOGGLE_PREFIX}${key}`] : rest };
}

/** Sceglie l'effetto da usare (gli altri si spengono: uno alla volta) o torna al lignaggio (`null`). Gli altri toggle restano. */
export function setBloodMagicChoice(character: Character, key: string | null): Character {
    const rest = (character.activeToggles ?? []).filter(t => !t.startsWith(BLOOD_MAGIC_TOGGLE_PREFIX));
    return { ...character, activeToggles: key ? [...rest, `${BLOOD_MAGIC_TOGGLE_PREFIX}${key}`] : rest };
}
