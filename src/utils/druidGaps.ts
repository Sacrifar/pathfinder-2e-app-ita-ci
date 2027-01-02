/**
 * Druido: lacune dell'audit (docs/audit/druid.md).
 * - Shield Block (privilegio di classe) e Voice of Nature (Animal/Plant Empathy a scelta) concessi automaticamente.
 * - Order Explorer: talento di 1° livello dell'ordine scelto, concesso (l'appartenenza all'ordine per i prerequisiti no).
 * - Primal Focus (Refocus riempie la riserva), Hierophant's Power (secondo slot di 10° rango).
 * - Primal Aegis: resistenze pari al mod. Saggezza, attivabili con un toggle (alleati entro 9 m: promemoria).
 * - Leshy Familiar / Leshy Familiar Secrets: abilita' extra del famiglio.
 * - Plasmaggi (spellshape) del Druido: "armati" per il prossimo incantesimo; promemoria dell'effetto, Current Spell con
 *   bonus CA/TS opzionali (mai sempre attivi).
 */

import type { Buff, Character, Resistance } from '../types/character';
import { addBuffToCharacter } from './customBuff';
import { getClassIdByName } from '../data/classMetadata';
import { getAbilityModifier } from './pf2e-math';
import { getDruidOrderByRef, getOwnDruidOrder } from './druidOrderSystem';
import { hasHierophantsPower } from './druidSimpleFeats';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getEffectiveFeats, isInactiveArchetypeFeat } from './featSlotUsage';
import { hasFeatAtGrantLevel } from './featIdMatch';
import { hasClassFeatureOf } from './classFeatureOf';
import { choiceSlug } from './featChoiceParsing';
import { SHELVED_SEED_INSTANCE, isShelvedSeed } from './grantedItemsActive';
import { getHandsFree } from './handsFree';
import { HELD_OBJECT_TOGGLE } from './situationalToggles';
import { getEffectiveWieldedHands } from './weaponGrip';

export const DRUID_SHIELD_BLOCK_GRANT = 'class:druid:shield-block';
export const DRUID_VOICE_GRANT = 'class:druid:voice-of-nature';
export const DRUID_ORDER_EXPLORER_GRANT = 'feat:order-explorer:';
const ORDER_EXPLORER_IDS = ['order-explorer', '9onf3uGvZRnNLPR6'];
const PRIMAL_FOCUS_IDS = ['primal-focus', 'RSUmrIiFBEchdM8B'];
const AEGIS_IDS = ['primal-aegis', 'AbjVJIBdNjbQbVnV'];
const LESHY_FAMILIAR_IDS = ['leshy-familiar', '7y1BCJLrdk9mKXlc'];
const LESHY_SECRETS_IDS = ['leshy-familiar-secrets', 'baz18CdB13DVMHV9'];

export function isDruid(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Druid');
}

/** Il talento conta solo se scelto a un livello <= al livello attuale (invariante builder-mode). */
function hasActive(character: Character, ids: string[]): boolean {
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level || 1));
}

/** Refocus: the Druid may be the first or (Dual Class) the second class. */
export const hasDruidPrimalFocus = (c: Character) => hasClassFeatureOf(c, 'Druid') && hasActive(c, PRIMAL_FOCUS_IDS);
export const hasDruidHierophantsPower = (c: Character) => isDruid(c) && (c.level || 1) >= 20 && hasHierophantsPower(c);
export const hasDruidPrimalAegis = (c: Character) => isDruid(c) && hasActive(c, AEGIS_IDS);

/** Abilita' extra del famiglio dal Druido: Leshy Familiar (plant/fungus, fuori dal limite) e Leshy Familiar Secrets (+1 al giorno). */
export function getDruidFamiliarAbilityBonus(character: Character): number {
    if (!isDruid(character)) return 0;
    return (hasActive(character, LESHY_FAMILIAR_IDS) ? 1 : 0) + (hasActive(character, LESHY_SECRETS_IDS) ? 1 : 0);
}

// ---------------------------------------------------------------------------------------------
// Concessioni automatiche
// ---------------------------------------------------------------------------------------------

/** Orders (excluding own) whose level-1 feat Order Explorer can grant: slug of the order feat by order reference. */
function explorerGrantFeatId(ref: string | undefined, character: Character): string | undefined {
    const order = getDruidOrderByRef(ref);
    if (!order) return undefined;
    if (getOwnDruidOrder(character)?.id === order.id) return undefined; // "Choose an order other than your own"
    return order.orderFeat;
}

/**
 * Shield Block (privilegio di classe), Animal/Plant Empathy (Voice of Nature) e il talento di 1° livello di ogni
 * Order Explorer. Idempotente: stesso oggetto se nulla cambia; le voci concesse spariscono con la loro fonte.
 */
export function ensureDruidGrants(character: Character): Character {
    const druid = isDruid(character);
    // `level` is the level of whatever grants the feat (class feature: 1; Order Explorer: the level it was taken at), so the granted
    // feat's own sub-choices are bounded by it (B599)
    const wanted: Array<{ grant: string; featId: string; slotType: 'general' | 'class'; level: number }> = [];
    if (druid) {
        wanted.push({ grant: DRUID_SHIELD_BLOCK_GRANT, featId: 'shield-block', slotType: 'general', level: 1 });
        if (character.druidVoiceOfNature) wanted.push({ grant: DRUID_VOICE_GRANT, featId: character.druidVoiceOfNature, slotType: 'class', level: 1 });
    }
    // Order Explorer is a druid feat: the class, or the Druid Dedication (Basic Wilding), which gets the order's feat too
    const level = character.level || 1;
    // The grant key is the index in the COMPLETE list; an inactive Order Explorer (archetype slot, Free Archetype off) grants nothing
    (character.feats || []).forEach((f, i) => {
        if (!ORDER_EXPLORER_IDS.includes(f.featId) || (f.level ?? 0) > level || isInactiveArchetypeFeat(character, f)) return;
        const featId = explorerGrantFeatId(f.choiceMap?.order || f.choices?.[0], character);
        if (featId) wanted.push({ grant: `${DRUID_ORDER_EXPLORER_GRANT}${i}`, featId, slotType: 'class', level: Math.max(1, f.level ?? 1) });
    });
    const isManaged = (g?: string) => !!g && (g === DRUID_SHIELD_BLOCK_GRANT || g === DRUID_VOICE_GRANT || g.startsWith(DRUID_ORDER_EXPLORER_GRANT));
    const original = character.feats || [];
    let feats = original.filter(f => !isManaged(f.grantedBy) || wanted.some(w => w.grant === f.grantedBy && w.featId === f.featId));
    // A kept grant saved with an older level (always 1 before B599) is realigned to its source's level
    feats = feats.map(f => {
        const w = isManaged(f.grantedBy) ? wanted.find(x => x.grant === f.grantedBy) : undefined;
        return w && f.level !== w.level ? { ...f, level: w.level } : f;
    });
    for (const w of wanted) {
        if (feats.some(f => f.grantedBy === w.grant)) continue;
        if (hasFeatAtGrantLevel({ ...character, feats }, w.featId, w.level, f => f.grantedBy === w.grant)) continue;
        feats = [...feats, { featId: w.featId, level: w.level, source: 'bonus', slotType: w.slotType, grantedBy: w.grant }];
    }
    const same = feats.length === original.length && feats.every((f, i) => f === original[i]);
    return same ? character : { ...character, feats };
}

// ---------------------------------------------------------------------------------------------
// Primal Aegis
// ---------------------------------------------------------------------------------------------

export const AEGIS_PREFIX = 'druid:primal-aegis:';
export const AEGIS_TYPES = ['acid', 'cold', 'electricity', 'fire', 'vitality', 'void'];

export function isPrimalAegisActive(character: Character): boolean {
    return (character.resistances || []).some(r => r.id.startsWith(AEGIS_PREFIX));
}

/** Aegis resistance value = Wisdom modifier (the aura also covers allies within 30 ft: not tracked, shown as a reminder). */
export function getPrimalAegisValue(character: Character): number {
    return Math.max(0, getAbilityModifier(character.abilityScores?.wis ?? 10));
}

export function togglePrimalAegis(character: Character): Character {
    const others = (character.resistances || []).filter(r => !r.id.startsWith(AEGIS_PREFIX));
    if (isPrimalAegisActive(character)) return { ...character, resistances: others };
    const value = getPrimalAegisValue(character);
    if (!hasDruidPrimalAegis(character) || value <= 0) return character;
    const added: Resistance[] = AEGIS_TYPES.map(type => ({
        id: `${AEGIS_PREFIX}${type}`, type, value, origin: 'manual' as const,
        source: { kind: 'feat' as const, name: 'Primal Aegis', nameIt: 'Egida Primeva' },
    }));
    return { ...character, resistances: [...others, ...added] };
}

// ---------------------------------------------------------------------------------------------
// Plasmaggi del Druido (spellshape): armati per il prossimo incantesimo, promemoria dell'effetto
// ---------------------------------------------------------------------------------------------

export interface DruidSpellshape {
    id: string;
    featIds: string[];
    name: string;
    nameIt: string;
    reminder: string;
    reminderIt: string;
}

export const DRUID_SPELLSHAPES: DruidSpellshape[] = [
    { id: 'cryptic-spell', featIds: ['cryptic-spell', '6oObLoUn3MjmwbaW'], name: 'Cryptic Spell', nameIt: 'Incantesimo Criptico',
        reminder: 'In natural terrain: the next spell gains the subtle trait (hides casting and manifestations, not effects).',
        reminderIt: 'In terreno naturale: il prossimo incantesimo ottiene il tratto inavvertibile (nasconde il lancio e le manifestazioni, non gli effetti).' },
    { id: 'snowdrift-spell', featIds: ['snowdrift-spell', 'ds9dNclMMiDBKRtm'], name: 'Snowdrift Spell', nameIt: 'Incantesimo Nevoso',
        reminder: 'Air, water or cold spell without fire: choose one affected creature on the ground; squares under/adjacent become snowy difficult terrain until your next turn.',
        reminderIt: 'Incantesimo aria, acqua o freddo senza fuoco: scegli una creatura colpita a terra; le caselle sotto/adiacenti diventano terreno difficile innevato fino al tuo prossimo turno.' },
    { id: 'current-spell', featIds: ['current-spell', 'ajesR7y0jWzqjAgc'], name: 'Current Spell', nameIt: 'Incantesimi Fluenti',
        reminder: 'Air/water spell: +1 circumstance to AC (+2 vs ranged) and +1 to saves against air/water effects until the start of your next turn (optional modifiers added).',
        reminderIt: 'Incantesimo aria/acqua: +1 di circostanza alla CA (+2 contro attacchi a distanza) e +1 ai TS contro effetti aria/acqua fino all\'inizio del tuo prossimo turno (modificatori opzionali aggiunti).' },
    { id: 'thunderclap-spell', featIds: ['thunderclap-spell', 'vYfRgneZnHYBzUy5'], name: 'Thunderclap Spell', nameIt: 'Incantesimo Tonante',
        reminder: 'Electricity spell with no duration and a save: whoever fails Reflex is deafened 1 round, critical failure also prone.',
        reminderIt: 'Incantesimo elettricità senza durata e con tiro salvezza: chi fallisce Riflessi è Assordato 1 round, con fallimento critico anche Prono.' },
    { id: 'healing-transformation', featIds: ['healing-transformation', '85V3vdew0gykEtmu'], name: 'Healing Transformation', nameIt: 'Trasformazione Curativa',
        reminder: 'Non-cantrip polymorph spell on a single creature: it also restores 1d6 HP per spell rank (healing effect).',
        reminderIt: 'Incantesimo di metamorfosi non trucchetto su una sola creatura: ripristina anche 1d6 PF per grado (effetto di guarigione).' },
    { id: 'garland-spell', featIds: ['garland-spell', 'qUoAthRX9cNVHT9s'], name: 'Garland Spell', nameIt: 'Incantesimo Vegetale',
        reminder: 'Fungus/plant spell: 10-ft burst of difficult and hazardous terrain; 2d6 piercing or poison (3d6 at 16, 4d6 at 20), once per creature per turn.',
        reminderIt: 'Incantesimo fungo/pianta: esplosione di 3 m di terreno difficile e pericoloso; 2d6 perforante o veleno (3d6 al 16, 4d6 al 20), una volta per creatura per turno.' },
    { id: 'purifying-spell', featIds: ['purifying-spell', 'VzQtyHSjq12E4Dzh'], name: 'Purifying Spell', nameIt: 'Incantesimo Purificante',
        reminder: 'Heal on a single living creature: you may also attempt to counteract a disease or poison; heal gains the water trait.',
        reminderIt: 'Guarire su una sola creatura vivente: puoi anche tentare di contrastare una malattia o un veleno; Guarire ottiene il tratto acqua.' },
    { id: 'bizarre-transformation', featIds: ['bizarre-transformation', 'AV6KZvUed7GdhHzc'], name: 'Bizarre Transformation', nameIt: 'Trasformazione Bizzarra',
        reminder: 'Untamed Form: change the damage type of one granted unarmed attack (acid, bludgeoning, cold, electricity, fire, poison, piercing, slashing); it gains the matching trait.',
        reminderIt: 'Forma Selvaggia: cambia il tipo di danno di un attacco senz\'armi concesso (acido, contundente, freddo, elettricità, fuoco, veleno, perforante, tagliente); ottiene il tratto corrispondente.' },
    { id: 'sow-spell', featIds: ['sow-spell', 'TyWFsX9DliAdAVs8'], name: 'Sow Spell', nameIt: 'Seminare Incantesimo',
        reminder: 'Spell of 1 or 2 actions: planted in an adjacent square (all decisions now); within 10 minutes trigger it as a reaction when a creature enters or is adjacent. One sown spell at a time.',
        reminderIt: 'Incantesimo da 1 o 2 azioni: piantato in una casella adiacente (decisioni ora); entro 10 minuti lo attivi come reazione quando una creatura entra o è adiacente. Un solo incantesimo seminato alla volta.' },
    { id: 'ley-line-conduit', featIds: ['ley-line-conduit', 'BQkk7qSSRTFc5jNG'], name: 'Ley Line Conduit', nameIt: 'Attingere alle Linee Ley',
        reminder: 'Once per minute: a spell of rank 5 or lower with no duration is not expended when cast (do not use the slot / prepared spell).',
        reminderIt: 'Una volta al minuto: un incantesimo di grado 5 o inferiore senza durata non viene consumato (non usare lo slot / incantesimo preparato).' },
];

const SPELLSHAPE_SOURCE = 'druid:spellshape';

export function getAvailableDruidSpellshapes(character: Character): DruidSpellshape[] {
    if (!isDruid(character)) return [];
    return DRUID_SPELLSHAPES.filter(s => hasActive(character, s.featIds));
}

export function getArmedDruidSpellshape(character: Character): DruidSpellshape | undefined {
    const id = character.druidArmedSpellshape;
    return id ? getAvailableDruidSpellshapes(character).find(s => s.id === id) : undefined;
}

function currentSpellBuffs(): Buff[] {
    return [
        { id: `${SPELLSHAPE_SOURCE}:ac`, name: 'Current Spell', bonus: 1, type: 'circumstance', selector: 'ac', duration: 1, source: SPELLSHAPE_SOURCE,
            condition: 'cast air/water spell (+2 vs ranged attacks)' },
        { id: `${SPELLSHAPE_SOURCE}:saves`, name: 'Current Spell', bonus: 1, type: 'circumstance', selector: 'all-saves', duration: 1, source: SPELLSHAPE_SOURCE,
            condition: 'vs air/water effects' },
    ];
}

/** Arma (o, con undefined / lo stesso id, disarma) il plasmaggio del prossimo incantesimo; Current Spell aggiunge i bonus opzionali. */
export function armDruidSpellshape(character: Character, id: string | undefined): Character {
    const kept = (character.buffs || []).filter(b => b.source !== SPELLSHAPE_SOURCE);
    const clear = (): Character => {
        const { druidArmedSpellshape: _a, ...rest } = character;
        return { ...(rest as Character), buffs: kept };
    };
    if (!id || id === character.druidArmedSpellshape) return clear();
    if (!getAvailableDruidSpellshapes(character).some(s => s.id === id)) return character;
    // One spellshape at a time per character across the bars: arming this one disarms the generic bar's (`armedSpellshape`, spellshapeBar.ts)
    const { armedSpellshape: _generic, armedSpellshapeDamage: _damage, ...rest } = character;
    const armed: Character = { ...rest, druidArmedSpellshape: id, buffs: kept };
    return id === 'current-spell' ? currentSpellBuffs().reduce(addBuffToCharacter, armed) : armed;
}

// ---------------------------------------------------------------------------------------------
// Verdant Weapon: l'arma-seme
// ---------------------------------------------------------------------------------------------

export const VERDANT_WEAPON_INSTANCE = 'druid:verdant-weapon';
const VERDANT_WEAPON_IDS = ['verdant-weapon', 'qPFWEyihvbWsCcUv'];
export const isVerdantWeaponFeatId = (featId: string) => VERDANT_WEAPON_IDS.includes(featId);
/** A Druid feat: whoever has it has the seed, whether the Druid is the class, the second class (Dual Class) or an archetype */
const hasVerdantWeaponFeat = (c: Character) => hasActive(c, VERDANT_WEAPON_IDS);

/**
 * A sheet saved while the feat asked Foundry's own questions keeps the answer in the entry («granted»/«existing» in the first
 * choice, then the weapon's slug). Gives the weapon id that answer means for the seed, when the character is trained with it.
 * '' = «existing» with the weapon already in the inventory: the seed stays empty, a second copy would leave the runes on the
 * first. undefined = no answer the rules allow.
 */
export function legacyVerdantPick(character: Character): string | undefined {
    // feats-grezzo: la risposta vale anche su una voce inattiva (il nome resta accanto al talento); il seme lo concede solo quella attiva
    const entry = (character.feats || []).find(f => isVerdantWeaponFeatId(f.featId));
    if (!entry) return undefined;
    const saved = (flag: string, index: number) =>
        Object.entries(entry.choiceMap ?? {}).find(([key]) => key === flag || key.endsWith(`_${flag}`) || key.endsWith(`_${flag}_${index}`))?.[1]
        || entry.choices?.[index];
    const origin = saved('verdantWeapon', 0);
    const granted = saved('grantedVerdantWeapon', 1);
    const existing = saved('existingVerdantWeapon', 2);
    const slug = origin === 'existing' ? existing : origin === 'granted' ? granted : existing || granted;
    const weapon = slug ? getVerdantWeaponOptions(character).find(w => choiceSlug(w.name) === slug) : undefined;
    if (!weapon) return undefined;
    const owned = origin !== 'granted' && slug === existing
        && (character.equipment || []).some(e => e.id === weapon.id && e.instanceId !== VERDANT_WEAPON_INSTANCE);
    return owned ? '' : weapon.id;
}

/** La risposta vecchia si prende una volta, in `druidVerdantWeapon`: poi vale come una scelta della casella. */
function adoptLegacyVerdantPick(character: Character): Character {
    if (character.druidVerdantWeapon !== undefined) return character;
    const pick = legacyVerdantPick(character);
    return pick === undefined ? character : { ...character, druidVerdantWeapon: pick };
}

/** Il seme nell'inventario. Va chiamata DOPO il ricalcolo delle competenze: una risposta vecchia vale solo se ci si e' addestrati. */
export function ensureVerdantSeed(character: Character, fullPlan: Character = character): Character {
    // feats-grezzo: anche le copie inattive o future conservano la risposta, ma non creano l'arma.
    if (character.druidVerdantWeapon !== undefined && !fullPlan.feats.some(f => isVerdantWeaponFeatId(f.featId))) {
        character = { ...character, druidVerdantWeapon: undefined };
    }
    return ensureVerdantWeapon(adoptLegacyVerdantPick(character));
}

/** Armi di livello 0, non magiche, non consumabili, non da fuoco, in cui sei addestrato (il materiale senza parti meccaniche/metalliche lo giudica il giocatore). */
export function getVerdantWeaponOptions(character: Character): LoadedWeapon[] {
    return getWeapons().filter(w => w.level === 0 && w.category !== 'advanced' && !w.traits.includes('consumable')
        && w.group !== 'firearm' && getWeaponProficiencyRankForWeapon(character, w) >= 2);
}

/** Le mani che l'arma-seme vuole sono ancora libere? Contano armi, scudo e l'oggetto in mano dichiarato nel pannello (handsFree.ts); la voce da parte no. */
function seedFitsHands(character: Character, seed: Character['equipment'][number]): boolean {
    const wanted = getEffectiveWieldedHands(character, seed, getWeapons().find(w => w.id === seed.id)) ?? 0;
    const object = character.activeToggles?.includes(HELD_OBJECT_TOGGLE) ? 1 : 0;
    return wanted <= getHandsFree(character) - object;
}

/**
 * L'arma-seme segue il talento come gli altri oggetti concessi (grantedItems.ts): finche' il talento c'e' ma non vale (sopra il livello, o
 * nella casella di una variante spenta) la voce resta da parte con rune, personalizzazioni e posto nello zaino, e torna com'era; senza piu'
 * il talento se ne va. Se intanto le mani si sono riempite torna non impugnata: mai una terza mano. Va chiamata sul piano intero, prima di
 * togliere le voci spente dal ricalcolo. `invalidFeats`: i talenti messi da parte.
 */
export function shelveVerdantSeed(character: Character, invalidFeats: Character['feats'] = []): Character {
    const equipment = character.equipment || [];
    const live = equipment.find(e => e.instanceId === VERDANT_WEAPON_INSTANCE);
    const shelved = equipment.find(isShelvedSeed);
    if (!live && !shelved) return character;
    // feats-grezzo: `invalidFeats` e' gia' il filtro; la voce resta da parte finche' una copia qualsiasi del talento e' sulla scheda
    if (hasVerdantWeaponFeat({ ...character, feats: character.feats.filter(f => !invalidFeats.includes(f)) })) {
        if (!shelved) return character;
        if (live) return { ...character, equipment: equipment.filter(e => e !== shelved) };
        const { grantedInactive: _off, wielded, ...entry } = shelved;
        void _off;
        const back = { ...entry, instanceId: VERDANT_WEAPON_INSTANCE, ...(wielded && seedFitsHands(character, shelved) ? { wielded } : {}) };
        return { ...character, equipment: equipment.map(e => (e === shelved ? back : e)) };
    }
    if (!character.feats.some(f => isVerdantWeaponFeatId(f.featId))) return { ...character, equipment: equipment.filter(e => e !== live && e !== shelved) };
    if (!live) return character;
    return {
        ...character,
        equipment: equipment.filter(e => e !== shelved).map(e => (e === live ? { ...live, instanceId: SHELVED_SEED_INSTANCE, grantedInactive: true } : e)),
    };
}

/**
 * L'arma scelta compare nell'equipaggiamento (voce con instanceId stabile). Cambiare scelta sposta sul nuovo seme le rune, come da regola, e
 * tutto cio' che il giocatore ha messo sulla voce; la nuova arma non e' gia' in mano (puo' volere altre mani). Senza il talento la voce sparisce.
 */
export function ensureVerdantWeapon(character: Character): Character {
    const equipment = character.equipment || [];
    const current = equipment.find(e => e.instanceId === VERDANT_WEAPON_INSTANCE);
    const seed = hasVerdantWeaponFeat(character) ? character.druidVerdantWeapon : undefined;
    const wanted = seed ? getWeapons().find(w => w.id === seed) : undefined;
    if (!wanted) return current ? { ...character, equipment: equipment.filter(e => e !== current) } : character;
    if (current?.id === wanted.id) return character;
    const { wielded: _hands, ...kept } = current ?? {};
    void _hands;
    const item = { ...kept, id: wanted.id, instanceId: VERDANT_WEAPON_INSTANCE, name: `${wanted.name} (verdant)`, bulk: wanted.bulk, quantity: 1 };
    return { ...character, equipment: current ? equipment.map(e => (e === current ? item : e)) : [...equipment, item] };
}

// ---------------------------------------------------------------------------------------------
// Promemoria dei talenti che dipendono da terreno, bersagli o liste incantesimi (nessuna mappa al tavolo)
// ---------------------------------------------------------------------------------------------

export interface DruidFeatReminder { featIds: string[]; name: string; nameIt: string; text: string; textIt: string }

export const DRUID_FEAT_REMINDERS: DruidFeatReminder[] = [
    { featIds: ['shore-step', 'kS4wxSKrZxcOvSNK'], name: 'Shore Step', nameIt: 'Passo del Lido',
        text: 'You ignore difficult terrain from shallow water; a success on Balance (slippery/wet surface) or Swim becomes a critical success.',
        textIt: 'Ignori il terreno difficile dovuto ad acque basse; un successo per Bilanciarsi (superficie bagnata/scivolosa) o Nuotare diventa critico.' },
    { featIds: ['steadying-stone'], name: 'Steadying Stone', nameIt: 'Pietra Stabilizzatrice',
        text: 'Balance success on earth/rock ground becomes critical; on the ground you get +2 circumstance to Fortitude/Reflex DC against Shove/Trip and saves against effects that knock you prone.',
        textIt: 'Un successo per Bilanciarsi su terra/roccia diventa critico; a terra hai +2 di circostanza alla CD su Tempra/Riflessi contro Spingere/Sbilanciare e ai TS contro effetti che ti atterrano.' },
    { featIds: ['forgotten-presence'], name: 'Forgotten Presence', nameIt: 'Presenza Dimenticata',
        text: 'Whoever Recalls Knowledge about you takes a −2 circumstance penalty. Add Rewrite Memory to your primal spell list.',
        textIt: 'Chi usa Ricordare Conoscenze su di te subisce una penalità di circostanza di −2. Aggiungi Riscrivere Ricordo alla tua lista di incantesimi primevi.' },
    { featIds: ['fey-caller'], name: 'Fey Caller', nameIt: 'Emulo dei Fatati',
        text: 'Add Illusory Disguise, Illusory Object and Illusory Scene to your primal spell list (add them to your repertoire by hand).',
        textIt: 'Aggiungi Camuffamento Illusorio, Oggetto Illusorio e Scena Illusoria alla tua lista primeva (aggiungili a mano al tuo repertorio).' },
    { featIds: ['uplifting-winds'], name: 'Uplifting Winds', nameIt: 'Venti Ascensionali',
        text: 'While flying, when you Cast a Spell with the air or electricity trait: +10 status bonus to your fly Speed and you may Fly up to half your Speed.',
        textIt: 'Mentre voli, quando lanci un incantesimo con tratto aria o elettricità: +10 di status alla Velocità di volo e puoi Volare fino a metà Velocità.' },
    { featIds: ['pristine-weapon'], name: 'Pristine Weapon', nameIt: 'Arma Incontaminata',
        text: 'Your verdant weapon counts as cold iron and silver; a critical hit on a creature weak to cold iron or silver adds 1d6 persistent bleed damage.',
        textIt: 'La tua Arma Verdeggiante conta come ferro freddo e argento; un colpo critico contro una creatura con debolezza a ferro freddo o argento aggiunge 1d6 danni persistenti da sanguinamento.' },
    { featIds: ['verdant-metamorphosis'], name: 'Verdant Metamorphosis', nameIt: 'Metamorfosi Verdeggiante',
        text: 'You gain the plant trait and lose traits unfit for a plant (typically humanoid); you gain the Verdant Rest action.',
        textIt: 'Ottieni il tratto vegetale e perdi i tratti non adatti (di norma umanoide); ottieni l\'azione Riposo Verdeggiante.' },
];

/** Promemoria dei talenti posseduti (livello <= attuale) + Wildsong, sempre presente nel Druido. */
export function getDruidFeatReminders(character: Character): DruidFeatReminder[] {
    if (!isDruid(character)) return [];
    const wildsong: DruidFeatReminder = { featIds: [], name: 'Wildsong', nameIt: 'Selvocanto',
        text: 'You know the secret druid language Wildsong (add it to your languages if you want it on the sheet). Teaching it to non-druids is anathema.',
        textIt: 'Conosci il Selvocanto, la lingua segreta dei druidi (aggiungilo alle lingue se vuoi vederlo in scheda). Insegnarlo a chi non è druido è anatema.' };
    const owned = new Set(getEffectiveFeats(character).filter(f => f.level <= character.level)
        .map(f => getFeatById(f.featId)?.id ?? f.featId));
    return [wildsong, ...DRUID_FEAT_REMINDERS.filter(r => r.featIds.some(id => owned.has(id)))];
}
