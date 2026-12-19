/**
 * Cuori incantati (tratto `spellheart`): le attivazioni «Cast a Spell» lette dalla description Foundry, come l'elenco dei bastoni (utils/staves.ts).
 * Ogni attivazione è `Activate Cast a Spell`, `Frequency once per day` (se c'è, altrimenti a volontà) ed `Effect You cast [Nth-rank] X [or Y]`.
 * Valgono solo applicati a un'armatura o a un'arma (utils/spellheartAffix.ts); i benefici sempre attivi di armatura e arma sono in spellheartBenefits.ts.
 */
import { getGear, type LoadedGear } from './pf2e-loader';
import { getSpellBySlug } from '../utils/spellSlug';
import type { AffixHostKind, AffixRule, ItemSpellUse, SpellGrantingItem } from './spellGrantingItems';

export interface SpellheartCast {
    /** Nome dell'incantesimo come scritto (nel `@UUID` o in chiaro) */
    name: string;
    rank?: number;
    daily: boolean;
    /** L'attivazione a cui appartiene: due nomi con lo stesso numero ne condividono l'uso («X or Y») */
    activation: number;
}

const SPELL_REF = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\](?:\{[^}]*\})?/g;

/** Gli incantesimi di ogni attivazione «Activate Cast a Spell», nell'ordine del testo */
export function parseSpellheartCasts(raw: string): SpellheartCast[] {
    const out: SpellheartCast[] = [];
    raw.split(/<strong>\s*Activate\s*<\/strong>/i).slice(1).forEach((block, activation) => {
        const effect = /<strong>\s*Effect\s*<\/strong>\s*you cast\s+([\s\S]*?)(?:<\/p>|$)/i.exec(block)?.[1];
        if (!effect) return;
        const daily = /<strong>\s*Frequency\s*<\/strong>\s*once per day/i.test(block);
        const ranked = /^(?:an?\s+)?(\d{1,2})(?:st|nd|rd|th)[- ](?:rank|level)\s+/i.exec(effect);
        // «… to summon a X (armor), Y (melee), or Z (ranged)»: the creatures are not spells
        const rest = effect.slice(ranked?.[0].length ?? 0).split(/\s+to summon\s+/i)[0];
        const linked = [...rest.matchAll(SPELL_REF)].map(m => m[1]);
        // Two entries write the name in plain text (Energizing Vial, Jester's Bell)
        const names = linked.length ? linked : [rest.replace(/<[^>]+>/g, '').split(/[.(]/)[0].trim()];
        for (const name of names) out.push({ name, ...(ranked ? { rank: Number(ranked[1]) } : {}), daily, activation });
    });
    return out;
}

/** L'attacco e la CD che l'oggetto stampa per i propri lanci (assenti: valgono quelli di chi lo usa) */
export function parseSpellheartNumbers(raw: string): { attack?: number; dc?: number } {
    // `[[/r 1d20+19 #spell attack roll]]{+19}` → `+19`
    const text = raw.replace(/\[\[[^\]]*\]\]\{([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' ');
    const attack = /spell attack (?:modifier|roll) of any spell cast by activating (?:this|the) item is \+(\d+)/i.exec(text)?.[1];
    const dc = /(?:spell DC|the DC)(?: of any spell cast by activating (?:this|the) item)?(?: is)? (\d+)/i.exec(text)?.[1];
    return { ...(attack ? { attack: Number(attack) } : {}), ...(dc ? { dc: Number(dc) } : {}) };
}

/** Beastmaster's Sigil: la creatura evocata secondo dove è applicato */
export function parseSigilCreatures(raw: string): Partial<Record<AffixHostKind, string>> {
    const out: Partial<Record<AffixHostKind, string>> = {};
    for (const m of raw.matchAll(/@UUID\[[^\]]*\.Actor\.([^\]]+)\]\s*\((armor|melee|ranged)(?: weapon)?\)/g)) out[m[2] as AffixHostKind] = m[1];
    return out;
}

const AFFIX_BY_USAGE: Record<string, AffixRule> = {
    'affixed-to-armor-or-a-weapon': 'armorOrWeapon',
    'affixed-to-metal-armor-or-a-weapon': 'metalArmorOrWeapon',
    'affixed-to-non-metal-armor-or-a-weapon': 'nonMetalArmorOrWeapon',
};

function definitionOf(item: LoadedGear): SpellGrantingItem | undefined {
    const raw = item.rawDescription ?? '';
    const spellIds: string[] = [];
    const spellRanks: Record<string, number> = {};
    const spellUses: Record<string, ItemSpellUse> = {};
    const shared = new Map<number, string>();
    for (const cast of parseSpellheartCasts(raw)) {
        const spell = getSpellBySlug(cast.name);
        if (!spell) continue;
        // Jester's Bell (Major) lists the greater's spell again at a higher rank: as in the other major spellhearts, that rank replaces it
        if (spellIds.includes(spell.id)) {
            spellRanks[spell.id] = Math.max(spellRanks[spell.id], cast.rank ?? spell.rank);
            continue;
        }
        spellIds.push(spell.id);
        spellRanks[spell.id] = cast.rank ?? spell.rank;
        const first = shared.get(cast.activation);
        if (!first) shared.set(cast.activation, spell.id);
        spellUses[spell.id] = { frequency: cast.daily ? 'daily' : 'unlimited', ...(first ? { useKey: first } : {}) };
    }
    if (!spellIds.length) return undefined;
    const numbers = parseSpellheartNumbers(raw);
    const creatures = parseSigilCreatures(raw);
    // The summon that names the creatures is the once-a-day one
    const summon = Object.keys(creatures).length ? spellIds.find(id => spellUses[id].frequency === 'daily') : undefined;
    return {
        id: item.id,
        name: item.name,
        choiceLabel: 'Spells',
        choiceLabelIt: 'Incantesimi',
        frequency: 'daily',
        requiresInvestment: false,
        listOnly: true,
        needsSpellcasting: true,
        affix: AFFIX_BY_USAGE[item.usage ?? ''] ?? 'armorOrWeapon',
        ...(numbers.attack !== undefined || numbers.dc !== undefined ? { printedStats: { ...numbers, ownIfHigherForCantrips: true } } : {}),
        choices: [{
            value: 'fixed',
            label: 'Spellheart spells',
            labelIt: 'Incantesimi del cuore incantato',
            spellId: spellIds[0],
            ...(spellIds.length > 1 ? { extraSpellIds: spellIds.slice(1) } : {}),
            spellRank: spellRanks[spellIds[0]],
            spellRanks,
            spellUses,
            ...(summon ? { summonByHost: { spellId: summon, creatures } } : {}),
            noLegacyCleanup: true,
            description: 'Spellheart: activate with Cast a Spell while affixed to armor you wear or a weapon you wield',
            descriptionIt: 'Cuore incantato: si attiva con Lanciare un Incantesimo, applicato a un\'armatura indossata o a un\'arma impugnata',
        }],
    };
}

let cache: { gear: LoadedGear[]; byId: Map<string, LoadedGear>; defs: Map<string, SpellGrantingItem | null> } | undefined;

/** Costruito alla prima richiesta: il catalogo non è pronto quando il modulo viene caricato */
function index() {
    const gear = getGear();
    if (cache?.gear !== gear) cache = { gear, byId: new Map(gear.filter(g => g.traits.includes('spellheart')).map(g => [g.id, g])), defs: new Map() };
    return cache;
}

export function getSpellheartItem(itemId: string): SpellGrantingItem | undefined {
    const { byId, defs } = index();
    const item = byId.get(itemId);
    if (!item) return undefined;
    const hit = defs.get(itemId);
    if (hit !== undefined) return hit ?? undefined;
    const def = definitionOf(item);
    defs.set(itemId, def ?? null);
    return def;
}

export function getSpellheartItems(): SpellGrantingItem[] {
    return [...index().byId.keys()].flatMap(id => getSpellheartItem(id) ?? []);
}
