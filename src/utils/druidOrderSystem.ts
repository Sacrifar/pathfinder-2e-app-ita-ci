/**
 * Druid Order System
 *
 * Druids select one order at level 1, which determines their focus and grants
 * them an order spell (focus spell). Each order has unique abilities and spells.
 *
 * Key Features:
 * - Order selection (Animal, Leaf, Storm, Untamed, Cultivation, Flame, Spore, Stone, Wave)
 * - Order spells as focus spells
 * - Order-specific abilities and bonuses
 * - Anathema text per order (from the Foundry class features; Remaster has no metal-armor anathema)
 */

import type { Character } from '../types/character';
import { getDruidOrderFeatures } from './archetypeChoiceOptions';
import { getEffectiveFeats } from './featSlotUsage';
// Con effetto: la forma si apre solo dal livello del talento (invariante del builder: la voce sopra il livello resta ma non dà nulla)
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getAbilityModifier } from './abilityModifier';

const ORDER_MAGIC_RAW_ID = 'oHdUwzUUblg3neCT'; // Foundry _id of the Order Magic feat
const DRUID_DEDICATION_RAW_ID = 'vhw3n86TEs6laopA'; // Foundry _id of the Druid Dedication

// ============================================
// DRUID ORDER DATA TYPES
// ============================================

export interface DruidOrderSpell {
    spellId: string;
    spellName: string;
    spellNameIt: string;
    level: number;
    tradition: 'primal';
}

export interface DruidOrderData {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    orderSpell: DruidOrderSpell;
    orderSkill: string;
    /** Slug of the druid feat the order grants at level 1 */
    orderFeat: string;
    anathema: string[];
    anathemaIt: string[];
    benefits: string[];
    benefitsIt: string[];
}

// ============================================
// DRUID ORDER DEFINITIONS
// ============================================

// All Druid orders with their complete data
export const DRUID_ORDERS: Record<string, DruidOrderData> = {
    "order_animal": {
        id: "order_animal",
        name: "Animal Order",
        nameIt: "Ordine Animale",
        description: "You have a strong connection to beasts, with a powerful animal companion at your side.",
        descriptionIt: "Hai un forte legame con le bestie, con un potente compagno animale al tuo fianco.",
        orderSpell: { spellId: "Zmh4ynfnCtwKeAYl", spellName: "Heal Animal", spellNameIt: "Guarire Animale", level: 1, tradition: 'primal' },
        orderSkill: "athletics",
        orderFeat: "animal-companion",
        anathema: ["Commit wanton cruelty to animals or kill animals unnecessarily (this doesn't prevent you from defending yourself against animals or killing them cleanly for food)."],
        anathemaIt: ["Commettere crudeltà gratuita verso gli animali o ucciderli senza necessità (non ti impedisce di difenderti dagli animali o di ucciderli in modo pulito per cibo)."],
        benefits: ["Trained in Athletics", "Animal Companion druid feat", "Order spell: Heal Animal (focus spell)"],
        benefitsIt: ["Addestrato in Atletica", "Talento da druido Compagno Animale", "Incantesimo d'ordine: Guarire Animale (incantesimo focale)"],
    },
    "order_leaf": {
        id: "order_leaf",
        name: "Leaf Order",
        nameIt: "Ordine della Foglia",
        description: "You revere the bounty of nature, acting as both a gardener and warden for the wilderness, with a leshy familiar at your side.",
        descriptionIt: "Veneri l'abbondanza della natura, agendo da giardiniere e custode della natura selvaggia, con un famiglio leshy al tuo fianco.",
        orderSpell: { spellId: "vQuwLqtFFYt0K15N", spellName: "Cornucopia", spellNameIt: "Cornucopia", level: 1, tradition: 'primal' },
        orderSkill: "diplomacy",
        orderFeat: "leshy-familiar",
        anathema: ["Commit wanton cruelty to plants or fungi or kill them unnecessarily (this doesn't prevent you from defending yourself or harvesting them for survival)."],
        anathemaIt: ["Commettere crudeltà gratuita verso piante o funghi o ucciderli senza necessità (non ti impedisce di difenderti o di raccoglierli per sopravvivere)."],
        benefits: ["Trained in Diplomacy", "Leshy Familiar druid feat", "Order spell: Cornucopia (focus spell)"],
        benefitsIt: ["Addestrato in Diplomazia", "Talento da druido Famiglio Leshy", "Incantesimo d'ordine: Cornucopia (incantesimo focale)"],
    },
    "order_storm": {
        id: "order_storm",
        name: "Storm Order",
        nameIt: "Ordine della Tempesta",
        description: "You carry the fury of the storm in your heart, channeling thunder to terrifying destructive effect and riding the winds through the air.",
        descriptionIt: "Porti nel cuore la furia della tempesta, incanalando il tuono con terribili effetti distruttivi e cavalcando i venti nell'aria.",
        orderSpell: { spellId: "ho1jSoYKrHUNnM90", spellName: "Tempest Surge", spellNameIt: "Ondata di Tempesta", level: 1, tradition: 'primal' },
        orderSkill: "acrobatics",
        orderFeat: "storm-born",
        anathema: ["Pollute the air or allow those who cause major air pollution or climate shifts to go unpunished (this doesn't force you to take action against merely potential environmental harm or to sacrifice yourself against an obviously superior foe)."],
        anathemaIt: ["Inquinare l'aria o lasciare impuniti coloro che causano grave inquinamento atmosferico o cambiamenti climatici (non ti obbliga ad agire contro un mero danno ambientale potenziale né a sacrificarti contro un nemico evidentemente superiore)."],
        benefits: ["Trained in Acrobatics", "Storm Born druid feat", "Order spell: Tempest Surge (focus spell)"],
        benefitsIt: ["Addestrato in Acrobazia", "Talento da druido Nato nella Tempesta", "Incantesimo d'ordine: Ondata di Tempesta (incantesimo focale)"],
    },
    "order_wild": {
        id: "order_wild",
        name: "Untamed Order",
        nameIt: "Ordine Selvaggio",
        description: "The uncontrollable call of the natural world courses through your body; primal magic lets you wear the form of an untamed creature.",
        descriptionIt: "L'irrefrenabile richiamo del mondo naturale scorre nel tuo corpo; la magia primeva ti permette di assumere la forma di una creatura selvaggia.",
        orderSpell: { spellId: "0xR9vrt6uDFl0Umo", spellName: "Untamed Shift", spellNameIt: "Morfosi Selvaggia", level: 1, tradition: 'primal' },
        orderSkill: "intimidation",
        orderFeat: "untamed-form",
        anathema: ["Become fully domesticated by the temptations of civilization (this doesn't prevent you from buying and using processed goods or staying in a city for an adventure, but you can never come to rely on these conveniences or truly call such a place your permanent home)."],
        anathemaIt: ["Diventare completamente addomesticato dalle tentazioni della civiltà (non ti impedisce di acquistare e usare beni lavorati o di restare in città per un'avventura, ma non puoi mai dipenderne né considerarla la tua casa permanente)."],
        benefits: ["Trained in Intimidation", "Untamed Form druid feat", "Order spell: Untamed Shift (focus spell)"],
        benefitsIt: ["Addestrato in Intimidazione", "Talento da druido Forma Selvaggia", "Incantesimo d'ordine: Morfosi Selvaggia (incantesimo focale)"],
    },
    "order_cultivation": {
        id: "order_cultivation",
        name: "Cultivation Order",
        nameIt: "Ordine della Coltivazione",
        description: "You believe nature is best tended, pruned and maintained. Variant of the leaf order: you count as a member of the leaf order and qualify for leaf order feats.",
        descriptionIt: "Credi che la natura vada curata, potata e mantenuta. Variante dell'ordine della foglia: conti come membro dell'ordine della foglia e ti qualifichi per i suoi talenti.",
        orderSpell: { spellId: "vQuwLqtFFYt0K15N", spellName: "Cornucopia", spellNameIt: "Cornucopia", level: 1, tradition: 'primal' },
        orderSkill: "crafting",
        orderFeat: "leshy-familiar",
        anathema: ["Commit wanton cruelty to plants or fungi or kill them unnecessarily (this doesn't prevent you from defending yourself or harvesting them for survival)."],
        anathemaIt: ["Commettere crudeltà gratuita verso piante o funghi o ucciderli senza necessità (non ti impedisce di difenderti o di raccoglierli per sopravvivere)."],
        benefits: ["Trained in Crafting", "Leshy Familiar druid feat", "Order spell: Cornucopia (focus spell)"],
        benefitsIt: ["Addestrato in Artigianato", "Talento da druido Famiglio Leshy", "Incantesimo d'ordine: Cornucopia (incantesimo focale)"],
    },
    "order_flame": {
        id: "order_flame",
        name: "Flame Order",
        nameIt: "Ordine della Fiamma",
        description: "You feel a kinship with flames and can use them for succor and destruction.",
        descriptionIt: "Senti un'affinità con le fiamme e puoi usarle per il sollievo e per la distruzione.",
        orderSpell: { spellId: "jks2h5pMsm8pCi8e", spellName: "Wildfire", spellNameIt: "Incendio Selvaggio", level: 1, tradition: 'primal' },
        orderSkill: "acrobatics",
        orderFeat: "fire-lung",
        anathema: ["Allow unnatural fires to spread or prevent natural fires from occurring in a way that harms the environment (this doesn't prevent you from using fire destructively or force you to combat a controlled or natural fire)."],
        anathemaIt: ["Lasciare che si diffondano incendi innaturali o impedire che avvengano incendi naturali in modo dannoso per l'ambiente (non ti impedisce di usare il fuoco in modo distruttivo né ti obbliga a combattere un fuoco controllato o naturale)."],
        benefits: ["Trained in Acrobatics", "Fire Lung druid feat", "Order spell: Wildfire (focus spell)"],
        benefitsIt: ["Addestrato in Acrobazia", "Talento da druido Polmoni di Fuoco", "Incantesimo d'ordine: Incendio Selvaggio (incantesimo focale)"],
    },
    "order_spore": {
        id: "order_spore",
        name: "Spore Order",
        nameIt: "Ordine delle Spore",
        description: "You are fascinated by molds and fungi and the role they play in the health of ecosystems. Variant of the leaf order: you qualify for leaf order feats. Your Leshy Familiar must be a fungus leshy.",
        descriptionIt: "Sei affascinato da muffe e funghi e dal ruolo che hanno nella salute degli ecosistemi. Variante dell'ordine della foglia: ti qualifichi per i suoi talenti. Il tuo Famiglio Leshy deve essere un leshy fungo.",
        orderSpell: { spellId: "xCfOskoogDf9LBlD", spellName: "Mushroom Patch", spellNameIt: "Chiazza di Funghi", level: 1, tradition: 'primal' },
        orderSkill: "intimidation",
        orderFeat: "leshy-familiar",
        anathema: ["Commit wanton cruelty to molds or fungi, kill them unnecessarily, or interfere with the natural processes of decay (this doesn't prevent you from defending yourself against fungi or molds or from harvesting them for sustenance)."],
        anathemaIt: ["Commettere crudeltà gratuita verso muffe o funghi, ucciderli senza necessità o interferire con i processi naturali di decomposizione (non ti impedisce di difenderti da funghi o muffe né di raccoglierli per nutrimento)."],
        benefits: ["Trained in Intimidation", "Leshy Familiar (fungus leshy) druid feat", "Order spell: Mushroom Patch (focus spell)"],
        benefitsIt: ["Addestrato in Intimidazione", "Talento da druido Famiglio Leshy (leshy fungo)", "Incantesimo d'ordine: Chiazza di Funghi (incantesimo focale)"],
    },
    "order_stone": {
        id: "order_stone",
        name: "Stone Order",
        nameIt: "Ordine della Pietra",
        description: "You are as enduring as stone, and you take comfort in its steadfast presence, both natural and worked.",
        descriptionIt: "Sei tenace come la pietra e trovi conforto nella sua presenza salda, naturale e lavorata.",
        orderSpell: { spellId: "AiWtiVmyasyL42J8", spellName: "Crushing Ground", spellNameIt: "Terreno Schiacciante", level: 1, tradition: 'primal' },
        orderSkill: "crafting",
        orderFeat: "steadying-stone",
        anathema: ["Poison or pollute the land, or heedlessly carve the earth to plunder its natural resources (this doesn't prevent you from responsibly digging or mining)."],
        anathemaIt: ["Avvelenare o inquinare la terra, o scavarla senza cura per saccheggiarne le risorse naturali (non ti impedisce di scavare o estrarre in modo responsabile)."],
        benefits: ["Trained in Crafting", "Steadying Stone druid feat", "Order spell: Crushing Ground (focus spell)"],
        benefitsIt: ["Addestrato in Artigianato", "Talento da druido Pietra Stabilizzatrice", "Incantesimo d'ordine: Terreno Schiacciante (incantesimo focale)"],
    },
    "order_wave": {
        id: "order_wave",
        name: "Wave Order",
        nameIt: "Ordine dell'Onda",
        description: "Water is the source of life, and you have learned to shape how it flows.",
        descriptionIt: "L'acqua è la fonte della vita e hai imparato a plasmarne il flusso.",
        orderSpell: { spellId: "zTN6zuruDUKOea6h", spellName: "Rising Surf", spellNameIt: "Risacca Crescente", level: 1, tradition: 'primal' },
        orderSkill: "medicine",
        orderFeat: "shore-step",
        anathema: ["Pollute water or allow those who pollute water sources to go unpunished (this doesn't force you to take action against potential water pollution or to sacrifice yourself against an obviously superior foe)."],
        anathemaIt: ["Inquinare l'acqua o lasciare impuniti coloro che inquinano le fonti d'acqua (non ti obbliga ad agire contro un potenziale inquinamento né a sacrificarti contro un nemico evidentemente superiore)."],
        benefits: ["Trained in Medicine", "Shore Step druid feat", "Order spell: Rising Surf (focus spell)"],
        benefitsIt: ["Addestrato in Medicina", "Talento da druido Passo del Lido", "Incantesimo d'ordine: Risacca Crescente (incantesimo focale)"],
    },
};

// ============================================
// ORDER SELECTION FUNCTIONS
// ============================================

/**
 * Get the selected Druid order for a character
 */
export function getDruidOrder(character: Character): DruidOrderData | null {
    const orderId = character.classSpecializationId;
    if (typeof orderId !== 'string') return null;
    if (!orderId.startsWith('order_')) return null;
    return DRUID_ORDERS[orderId] || null;
}

/**
 * Get the order name for display
 */
export function getDruidOrderName(character: Character): string {
    const order = getDruidOrder(character);
    if (!order) return '';
    return order.name;
}

/**
 * Get the localized order name
 */
export function getDruidOrderNameIt(character: Character): string {
    const order = getDruidOrder(character);
    if (!order) return '';
    return order.nameIt;
}

/**
 * Get the order skill for a Druid
 */
export function getDruidOrderSkill(character: Character): string {
    const order = getDruidOrder(character);
    if (!order) return 'nature';
    return order.orderSkill;
}

/**
 * Get the order spell for a Druid
 */
export function getDruidOrderSpell(character: Character): DruidOrderSpell | null {
    const order = getDruidOrder(character);
    if (!order) return null;
    return order.orderSpell;
}

/**
 * Check if a character belongs to a specific Druid order
 */
export function hasDruidOrder(character: Character, orderId: string): boolean {
    return character.classSpecializationId === orderId;
}

/**
 * Check if character is an Animal Order druid
 */
export function isAnimalOrder(character: Character): boolean {
    return hasDruidOrder(character, 'order_animal');
}

/**
 * Check if character is a Leaf Order druid
 */
export function isLeafOrder(character: Character): boolean {
    // Cultivation and Spore are variants of the leaf order (they count as members and qualify for leaf feats)
    return hasDruidOrder(character, 'order_leaf') || hasDruidOrder(character, 'order_cultivation') || hasDruidOrder(character, 'order_spore');
}

/**
 * Check if character is a Storm Order druid
 */
export function isStormOrder(character: Character): boolean {
    return hasDruidOrder(character, 'order_storm');
}

/**
 * Check if character is an Untamed Order druid
 */
export function isUntamedOrder(character: Character): boolean {
    return hasDruidOrder(character, 'order_wild');
}

/**
 * Check if character has any Druid order
 */
export function hasDruidOrderAny(character: Character): boolean {
    return getDruidOrder(character) !== null;
}

// ============================================
// ORDER MEMBERSHIP (feat prerequisites)
// ============================================

const ORDER_EXPLORER_RAW_ID = '9onf3uGvZRnNLPR6'; // Foundry _id of the Order Explorer feat

function orderKeyFromName(name: string): string | null {
    const key = name.trim().replace(/\s+order$/, '');
    if (!key) return null;
    const id = `order_${key === 'untamed' ? 'wild' : key}`;
    return DRUID_ORDERS[id] ? id : null;
}

/** The order picked with the Druid Dedication ("You become a member of that order"), at or below the level. */
export function getDedicationDruidOrder(character: Character): DruidOrderData | null {
    const level = character.level || 1;
    const entry = getEffectiveFeats(character).find(f => (f.level ?? 1) <= level && (f.featId === 'druid-dedication' || f.featId === DRUID_DEDICATION_RAW_ID));
    return entry ? getDruidOrderByRef(entry.choiceMap?.druidicOrder || entry.choices?.[0]) : null;
}

/** The character's own order: the Druid class's, otherwise the Dedication's. */
export function getOwnDruidOrder(character: Character): DruidOrderData | null {
    return getDruidOrder(character) ?? getDedicationDruidOrder(character);
}

/** Orders chosen with Order Explorer (active feats only, never the character's own order). */
export function getOrderExplorerOrders(character: Character): DruidOrderData[] {
    const level = character.level || 1;
    const own = getOwnDruidOrder(character)?.id;
    const result: DruidOrderData[] = [];
    for (const f of getEffectiveFeats(character)) {
        if (f.level > level || (f.featId !== 'order-explorer' && f.featId !== ORDER_EXPLORER_RAW_ID)) continue;
        const order = getDruidOrderByRef(f.choiceMap?.order || f.choices?.[0]);
        if (order && order.id !== own && !result.some(o => o.id === order.id)) result.push(order);
    }
    return result;
}

/** Orders the character belongs to: own + Order Explorer picks. Cultivation and Spore also count as Leaf. */
export function getDruidOrderMemberships(character: Character): string[] {
    const own = getOwnDruidOrder(character);
    const ids = new Set<string>();
    for (const o of [own, ...getOrderExplorerOrders(character)]) {
        if (!o) continue;
        ids.add(o.id);
        if (o.id === 'order_cultivation' || o.id === 'order_spore') ids.add('order_leaf');
    }
    return Array.from(ids);
}

/** Initial order spells known: from every membership order's own spell (Order Magic included). */
function hasOrderSpellNamed(character: Character, spellName: string): boolean {
    const wanted = spellName.trim().toLowerCase();
    const orders = [getDruidOrder(character), ...getOrderExplorerOrders(character)].filter((o): o is DruidOrderData => !!o);
    if (orders.some(o => o.orderSpell.spellName.toLowerCase() === wanted)) return true;
    const ids = getOrderMagicSpellIds(character);
    return Object.values(DRUID_ORDERS).some(o => o.orderSpell.spellName.toLowerCase() === wanted && ids.includes(o.orderSpell.spellId));
}

/**
 * Evaluates druid order prerequisites ("leaf order", "flame stone storm or wave order", "tempest surge order spell",
 * "leaf order or Untamed Form"). Returns null if the text is not an order prerequisite.
 */
export function checkDruidOrderPrereq(prereq: string, character: Character): boolean | null {
    const p = prereq.trim().toLowerCase();
    const spell = p.match(/^(.+?)\s+order spell$/);
    if (spell) return hasOrderSpellNamed(character, spell[1]);
    if (!/\border$/.test(p) && !/\buntamed form$/.test(p)) return null;
    const tokens = p.replace('untamed form', 'untamed_form').split(/[\s,]+/)
        .map(t => (t === 'untamed_form' ? 'untamed form' : t)).filter(t => t && t !== 'or' && t !== 'order');
    const memberships = getDruidOrderMemberships(character);
    let recognized = false;
    for (const token of tokens) {
        if (token === 'untamed form') {
            recognized = true;
            if (hasOrderSpellNamed(character, 'Untamed Shift') || hasOrderSpellNamed(character, 'Untamed Form')) return true;
            continue;
        }
        const id = orderKeyFromName(token);
        if (!id) continue;
        recognized = true;
        if (memberships.includes(id)) return true;
    }
    return recognized ? false : null;
}

// ============================================
// ORDER ABILITY FUNCTIONS
// ============================================

/**
 * Get Storm Born benefits (no weather penalties)
 */
export function getStormBornBonuses(character: Character): { description: string; descriptionIt: string }[] {
    if (!isStormOrder(character)) return [];
    return [{
        description: 'You do not take circumstance penalties to ranged spell attacks or Perception checks caused by weather, and your targeted spells don\'t require a flat check to succeed against a target concealed by weather.',
        descriptionIt: 'Non subisci penalità di circostanza ai tiri per colpire a distanza con incantesimi o ai tiri di Percezione causati dal meteo, e i tuoi incantesimi mirati non richiedono una prova semplice per riuscire contro un bersaglio Occultato dalle condizioni atmosferiche.',
    }];
}

/**
 * Get Leaf Order Verdant Weapon description
 */
export function getVerdantWeaponInfo(): { description: string; descriptionIt: string } {
    return {
        description: 'You cultivate a seed that can sprout into a wooden staff, vine whip, or another weapon. You spend 10 minutes focusing primal energy into a seed, imprinting it with the potential of a single level 0 weapon you are trained with and that has no mechanical parts or metal components. When holding the imprinted seed, you can use an Interact action to cause it to immediately grow into that weapon; a second Interact action returns it to seed form.',
        descriptionIt: 'Coltivi un seme che può germogliare in un bastone di legno, una frusta di liana o un\'altra arma. Trascorri 10 minuti concentrandoti sull\'energia primeva in un seme, imprimendogli il potenziale di un\'arma di livello 0 con cui sei addestrato e che non ha parti meccaniche o componenti metalliche. Quando tieni il seme impresso, puoi usare un\'azione Interagire per farlo germogliare immediatamente in quell\'arma; una seconda azione Interagire lo riporta alla forma di seme.',
    };
}

/**
 * Get Untamed Order form count based on level
 */
export function getUntamedFormCount(character: Character): number {
    if (!isUntamedOrder(character)) return 0;
    // Level 1: 1 form (Pest Form)
    // Level 3+: 14 forms (Pest Form + 13 Animal Forms)
    if (character.level >= 3) return 14;
    return 1;
}

/**
 * Get Wild Shape forms available based on feats
 */
export function getWildShapeForms(character: Character): string[] {
    if (!isUntamedOrder(character)) return [];

    const forms: string[] = ['Pest Form'];

    if (character.level >= 3) {
        forms.push(
            'Ape', 'Bear', 'Bull', 'Canine', 'Cat', 'Crab',
            'Crocodile', 'Deer', 'Frog', 'Orca', 'Seal', 'Shark', 'Snake'
        );
    }

    // Check for Insect Shape feat (Level 6)
    const hasInsectShape = characterHasEffectiveFeatId(character, 'insect-shape');
    if (hasInsectShape) {
        forms.push('Ant', 'Beetle', 'Centipede', 'Mantis', 'Scorpion', 'Spider');
    }

    // Check for Elemental Shape feat (Level 10)
    const hasElementalShape = characterHasEffectiveFeatId(character, 'elemental-shape');
    if (hasElementalShape) {
        forms.push('Air Elemental', 'Earth Elemental', 'Fire Elemental', 'Water Elemental');
    }

    // Check for Dragon Shape feat (Level 12)
    const hasDragonShape = characterHasEffectiveFeatId(character, 'dragon-shape');
    if (hasDragonShape) {
        forms.push('Dragon');
    }

    // Check for Plant Shape feat (Level 10)
    const hasPlantShape = characterHasEffectiveFeatId(character, 'plant-shape');
    if (hasPlantShape) {
        forms.push('Vine', 'Fungus');
    }

    // Check for Monstrosity Shape feat (Level 16)
    const hasMonstrosityShape = characterHasEffectiveFeatId(character, 'monstrosity-shape');
    if (hasMonstrosityShape) {
        forms.push('Behemoth', 'Gargantuan');
    }

    return forms;
}

// ============================================
// FOCUS POOL MANAGEMENT
// ============================================

/**
 * Calculate max focus points for Druid (based on order spells)
 */
export function getDruidMaxFocusPoints(character: Character): number {
    // Druids get focus points from Charisma modifier (min 1)
    // Order spells are focus spells, so need to track focus pool
    const chaMod = getAbilityModifier(character.abilityScores.cha);
    return Math.max(1, chaMod);
}

/**
 * Initialize Druid focus pool
 */
export function initializeDruidFocusPool(character: Character): Partial<Character> {
    const maxPoints = getDruidMaxFocusPoints(character);
    // Return partial character with focus pool initialized
    // Note: This assumes spellcasting is already initialized elsewhere
    return {
        spellcasting: {
            ...(character.spellcasting || {}),
            tradition: 'primal',
            focusPool: {
                current: maxPoints,
                max: maxPoints,
            },
            focusSpells: [],
        } as Character['spellcasting'], // cast: partial spellcasting merged over the existing one
    };
}

/** Foundry ids of every order spell (used to rebuild the managed focus spells from scratch). */
export function getAllDruidOrderSpellIds(): string[] {
    return Array.from(new Set(Object.values(DRUID_ORDERS).map(o => o.orderSpell.spellId)));
}

/** Resolves an order reference stored by a feat choice (Foundry _id, slug 'storm' / 'storm-order', or our 'order_storm' id). */
export function getDruidOrderByRef(ref: string | undefined): DruidOrderData | null {
    if (!ref) return null;
    if (DRUID_ORDERS[ref]) return DRUID_ORDERS[ref];
    const feature = getDruidOrderFeatures().find(o => o.id === ref || o.slug === ref || o.slug === `${ref}-order`);
    if (!feature) return null;
    const key = feature.slug.replace(/-order$/, '');
    return DRUID_ORDERS[`order_${key === 'untamed' ? 'wild' : key}`] ?? null;
}

/** Initial order spells gained with Order Magic (level 4, repeatable): one per copy, from the order picked on the feat. */
export function getOrderMagicSpellIds(character: Character): string[] {
    const level = character.level || 1;
    const ids: string[] = [];
    for (const f of getEffectiveFeats(character)) {
        if (f.level > level || (f.featId !== 'order-magic' && f.featId !== ORDER_MAGIC_RAW_ID)) continue;
        const order = getDruidOrderByRef(f.choiceMap?.orderMagic || f.choices?.[0]);
        if (order) ids.push(order.orderSpell.spellId);
    }
    return ids;
}

/** Advanced order spell gained with Advanced Elemental Spell, by order (Rage of Elements). */
export const ADVANCED_ORDER_SPELLS: Record<string, string> = {
    order_flame: 'Combustion',
    order_stone: 'Stone Lance',
    order_storm: 'Powerful Inhalation',
    order_wave: 'Pulverizing Cascade',
};
