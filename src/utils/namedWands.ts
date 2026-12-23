/**
 * Bacchette nominate con incantesimo fisso (lotto I3, seguito di H8). Wand of Hawthorn, Wand of Slaughter, Wand of Rolling Flames… hanno lo stesso flusso della Magic Wand (GM Core, «Wands»:
 * una volta al giorno più il sovraccarico) ma l'incantesimo e il rango sono decisi dall'oggetto: Foundry li tiene in `system.spell` (il passo `slim` tiene solo nome e rango, `LoadedGear.fixedSpell`).
 * Nessuno stato salvato per l'incantesimo: si ricava dall'oggetto. Le bacchette senza `system.spell` (Continuation, Reaching, Mercy, Purification, Cyrusian…) non sono qui.
 */
import { getGear, getSpells } from '../data/pf2e-loader';

export interface NamedWandSpell { spellId: string; rank: number }

/** Un tiro proprio della bacchetta (danno in più scritto nell'«Effect» dell'oggetto) */
export interface WandRoll { formula: string; type: string; persistent: boolean }

/**
 * Bacchette senza `system.spell` (lotto R1) il cui incantesimo è scritto nel testo: «Effect You cast @UUID[…spells-srd.Item.Spiritual Weapon] at 2nd-rank» (Wand of Spiritual Warfare),
 * «Effect You cast @UUID[…Noise Blast] of the indicated level» (Thundering Echoes, rango nel nome), «Effect You cast @UUID[…Mirror Image]» (Shattering Images), Grease (Caustic Effluence).
 * Il bersaglio è quello dell'@UUID (mai l'alias fra graffe). Il rango viene dal testo («at 2nd-rank») o dal nome («(3rd-Rank Spell)»); se non c'è, `rank: 0` e vale il rango base
 * dell'incantesimo (Shattering Images e Caustic Effluence non scrivono un rango: da ricontrollare sul manuale dell'oggetto). Tutto o niente: solo oggetti con il sovraccarico («plus overcharge»)
 * il cui primo «Effect» comincia con «You cast» + un @UUID di incantesimo. Le bacchette a scelta (Purification, Cyrusian, Reaching, Continuation, Mercy, Hybrid Form, Legerdemain: «You Cast the
 * Spell» senza un incantesimo nel testo) NON entrano qui: restano senza incantesimo fisso.
 */
export function wandSpellFromText(name: string, rawDescription: string | undefined): { name: string; rank: number } | undefined {
    const raw = rawDescription ?? '';
    if (!/plus overcharge/i.test(raw)) return undefined;
    const effect = /<strong>Effect<\/strong>\s*You cast\s*@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\](?:\{[^}]*\})?([^<]*)/i.exec(raw);
    if (!effect) return undefined;
    const rankText = /\bat (\d+)(?:st|nd|rd|th)[- ]rank/i.exec(effect[2]) ?? /\((\d+)(?:st|nd|rd|th)-Rank(?: Spell)?\)/i.exec(name);
    return { name: effect[1].trim(), rank: rankText ? Number(rankText[1]) : 0 };
}

/** L'incantesimo fisso e il suo rango di una bacchetta nominata; `undefined` per ogni altro oggetto (anche la Magic Wand e la Wand of Widening) */
export function namedWandSpell(gearId: string | undefined): NamedWandSpell | undefined {
    if (!gearId) return undefined;
    const gear = getGear().find(g => g.id === gearId);
    const fixed = gear?.fixedSpell ?? (gear ? wandSpellFromText(gear.name, gear.rawDescription) : undefined);
    if (!fixed) return undefined;
    const lower = fixed.name.toLowerCase();
    const spell = getSpells().find(s => s.name.toLowerCase() === lower);
    return spell ? { spellId: spell.id, rank: Math.max(spell.rank, fixed.rank) } : undefined;
}

/** I sette colori (tipi di danno) dell'Armatura Cromatica: la riga «Matching Color» ripete uno di questi, quindi il tipo è sempre uno dei sette (descrizione dell'incantesimo) */
export const CHROMATIC_BURST_TYPES = ['fire', 'acid', 'electricity', 'poison', 'sonic', 'mental', 'force'] as const;

/** Un'azione a parte dell'oggetto con un tiro per ogni scelta del giocatore (Chromatic Armor Burst) */
export interface WandActionRolls { name: string; nameIt: string; rolls: WandRoll[] }

/**
 * Chromatic Armor Burst (Wand of Chromatic Burst, 4° e 7° rango): «Choose one color of the Chromatic Armor the wand created for you … Creatures in the area take 4d6 [8d6 al 7° rango] damage
 * of the type associated with the color you chose, with a basic Reflex save against your spell DC» (dopo il primo <hr> della descrizione). Il colore lo sceglie il giocatore a tavolo: un
 * pulsante per tipo, mai applicato da solo. `undefined` per ogni altro oggetto.
 */
export function wandActionRolls(gearId: string | undefined): WandActionRolls | undefined {
    const raw = getGear().find(g => g.id === gearId)?.rawDescription ?? '';
    const at = raw.search(/<strong>Chromatic Armor Burst<\/strong>/);
    if (at < 0) return undefined;
    const dice = /@Damage\[(\d+d\d+)\[untyped\]\]/.exec(raw.slice(at));
    if (!dice) return undefined;
    return {
        name: 'Chromatic Armor Burst', nameIt: "Esplosione dell'Armatura Cromatica",
        rolls: CHROMATIC_BURST_TYPES.map(type => ({ formula: dice[1], type, persistent: false })),
    };
}

const DAMAGE_RE =/@Damage\[([^[\]]+)\[([^\]]*)\]\]/g;

/**
 * I danni propri della bacchetta: gli `@Damage[…]` dell'«Effect» (fino al primo <hr>), per esempio `1d6[persistent,fire]` della Smoldering Fireballs o `14[void]` della Slaughter.
 * Sono tiri che il giocatore fa a mano quando la condizione del testo si avvera: la riga li offre come pulsanti. Le azioni a parte (Chromatic Armor Burst) sono in `wandActionRolls`.
 */
export function wandOwnRolls(gearId: string | undefined): WandRoll[] {
    const raw = getGear().find(g => g.id === gearId)?.rawDescription ?? '';
    const start = raw.search(/<strong>Effect<\/strong>/);
    if (start < 0) return [];
    const rest = raw.slice(start);
    const end = rest.search(/<hr/);
    const effect = end < 0 ? rest : rest.slice(0, end);
    const rolls = [...effect.matchAll(DAMAGE_RE)].map(m => {
        const tags = m[2].split(',').map(t => t.trim()).filter(Boolean);
        return { formula: m[1].trim(), type: tags.filter(t => t !== 'persistent')[0] ?? 'untyped', persistent: tags.includes('persistent') };
    });
    // The same roll written for several situations (Wand of Caustic Effluence: 1d6 acid for the area and for a worn object, 1d6 persistent acid for an unattended and an attended object)
    // is ONE button: which situation applies stays in the description (fix QA R1)
    return rolls.filter((r, i) => rolls.findIndex(x => x.formula === r.formula && x.type === r.type && x.persistent === r.persistent) === i);
}
