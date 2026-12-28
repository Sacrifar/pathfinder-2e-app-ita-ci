/**
 * Incantesimi delle voci di lancio delle creature -> incantesimo dei nostri dati, nella versione Remaster quando esiste.
 *
 * Le creature tengono il nome scritto nei loro dati (anche quelle già salvate dal GM): la sostituzione avviene solo alla resa
 * (`GMMonsterStatBlock`, quindi archivio, bestiario del GM ed evocazioni), con nome, collegamento e dettaglio Remaster; rango, CD, attacco
 * e usi restano quelli della creatura.
 *
 * Ordine della ricerca, per nome (minuscolo, `spellLookupKey`):
 * 1. alias verificati a mano (`LEGACY_SPELL_ALIASES`, vince sulla tabella generata: «Planar Binding»);
 * 2. sostituzioni di incantesimi Legacy ancora nei dati (`MERGED_LEGACY_SPELLS`, `REPLACED_LEGACY_SPELLS`): vincono sul nome diretto,
 *    tranne quelle `needsDc` in una voce senza CD;
 * 3. rinomini del journal Foundry (`REMASTER_ALIASES.spells`, generata; il vecchio nome non è più nei dati);
 * 4. il nome com'è.
 */
import { getSpells } from '../data';
import type { LoadedSpell } from '../data/pf2e-loader';
import { REMASTER_ALIASES } from '../data/remasterAliases.generated';
import type { MonsterSpellcasting, MonsterSpellEntry } from '../data/gmMonsters';
import { LEGACY_SPELL_ALIASES, MERGED_LEGACY_SPELLS, REPLACED_LEGACY_SPELLS, spellLookupKey } from './monsterSpellNames';

export interface CreatureSpellOptions {
    /** La voce di lancio ha una CD (serve agli incantesimi Remaster con un tiro salvezza al posto del tiro per colpire). */
    hasDc: boolean;
    /** Una capacità della creatura lega gli incantesimi al suo tiro per colpire (`creatureUsesSpellAttack`): niente sostituzioni `attackToSave`. */
    usesSpellAttack?: boolean;
}

// Spellstrike (magus: «couples it with a Strike», «the spell is coupled with the attack»), Spell-Imbued Blade («the spell's attack roll»).
// Non basta «spell attack»: Quintessivore ha solo un bonus al tiro per colpire degli incantesimi, e Spell Punch (Mage of Many Styles)
// prevede sia il tiro per colpire sia il tiro salvezza: lì la sostituzione non rompe niente.
const SPELL_ATTACK_ABILITY = /\bspellstrike\b|\bspell-imbued blade\b|\bcoupl(?:e|es|ed)\b[^.]*\bwith\b|\bspell's attack roll\b/i;

/** Una capacità della creatura usa il tiro per colpire dell'incantesimo (la consegna attacco → TS del Remaster ne romperebbe la meccanica). */
export function creatureUsesSpellAttack(actions: ReadonlyArray<{ name: string; text: string }>): boolean {
    return actions.some(action => SPELL_ATTACK_ABILITY.test(action.name) || SPELL_ATTACK_ABILITY.test(action.text));
}

let generatedAliases: Map<string, string> | null = null;
const remasterRename = (key: string): string | undefined => {
    generatedAliases ??= new Map(REMASTER_ALIASES.spells.map(([oldName, newName]) => [oldName.toLowerCase(), newName.toLowerCase()]));
    return generatedAliases.get(key);
};

/** Nome Remaster (minuscolo) da cercare nei dati per un nome di incantesimo di una creatura, o `undefined` se non è un nome vecchio. */
export function remasterSpellKey(name: string, options: CreatureSpellOptions): string | undefined {
    const key = spellLookupKey(name);
    const manual = LEGACY_SPELL_ALIASES[key];
    if (manual) return manual;
    const replacement = MERGED_LEGACY_SPELLS[key] ?? REPLACED_LEGACY_SPELLS[key];
    if (replacement) {
        if (replacement.needsDc && !options.hasDc) return undefined;
        return replacement.attackToSave && options.usesSpellAttack ? undefined : replacement.remaster;
    }
    return remasterRename(key);
}

// Nome inglese (minuscolo) -> incantesimo dei nostri dati; ricostruito solo se cambia l'elenco (incantesimi custom)
let spellsByName: Map<string, LoadedSpell> | null = null;
let spellsSource: readonly LoadedSpell[] | null = null;
const spellByName = (key: string): LoadedSpell | undefined => {
    const all = getSpells();
    if (!spellsByName || spellsSource !== all) {
        spellsByName = new Map();
        for (const spell of all) if (!spellsByName.has(spell.name.toLowerCase())) spellsByName.set(spell.name.toLowerCase(), spell);
        spellsSource = all;
    }
    return spellsByName.get(key);
};

/** L'incantesimo dei nostri dati per un nome di una voce di lancio di creatura, nella versione Remaster quando esiste. */
export function findCreatureSpell(name: string, options: CreatureSpellOptions): LoadedSpell | undefined {
    const remaster = remasterSpellKey(name, options);
    return (remaster ? spellByName(remaster) : undefined) ?? spellByName(spellLookupKey(name));
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let textReplacements: Array<{ key: string; legacy: RegExp; remaster: string; repeated: RegExp; attackToSave: boolean; needsDc: boolean }> | null = null;

/** Opzioni della resa inglese dei testi: le stesse condizioni dell'elenco degli incantesimi, così testo ed elenco non divergono. */
export interface EnglishTextOptions {
    usesSpellAttack?: boolean;
    /** Voci di lancio della creatura: una sostituzione `needsDc` non si fa se l'incantesimo sta in una voce senza CD (resta nell'elenco). */
    spellcasting?: readonly MonsterSpellcasting[];
}

const keptWithoutDc = (key: string, spellcasting: readonly MonsterSpellcasting[] | undefined): boolean =>
    !!spellcasting?.some(casting => casting.dc === undefined && casting.groups.some(group => group.spells.some(spell => spellLookupKey(spell.name) === key)));

/**
 * Testo INGLESE di una capacità di creatura, solo alla resa: i nomi degli incantesimi Legacy ancora nei dati (`MERGED_LEGACY_SPELLS`,
 * `REPLACED_LEGACY_SPELLS`: gli unici che i rimandi @UUID delle capacità nominano ancora col nome vecchio) diventano il nome Remaster.
 * Il testo salvato non cambia: è la chiave dei testi italiani (`cleanCreatureText`), che usano già i nomi Remaster.
 * Solo il nome con l'iniziale maiuscola, come lo scrive l'etichetta del rimando: «a 30-foot cone of cold» (un soffio) resta.
 * Un elenco che nominava sia il vecchio sia il nuovo («except Faerie Fire, Revealing Light, …») non ripete il nome.
 * Stesse condizioni dell'elenco degli incantesimi: con `usesSpellAttack` (Spellstrike e simili) le sostituzioni `attackToSave` non si
 * fanno; una sostituzione `needsDc` non si fa se la creatura ha quell'incantesimo in una voce senza CD (lì l'elenco tiene il vecchio).
 */
export function remasterSpellNamesInEnglishText(text: string, options: EnglishTextOptions = {}): string {
    if (!text) return text;
    textReplacements ??= Object.entries({ ...MERGED_LEGACY_SPELLS, ...REPLACED_LEGACY_SPELLS }).flatMap(([legacy, { remaster, attackToSave, needsDc }]) => {
        const name = spellByName(remaster)?.name;
        if (!name) return [];
        return [{
            key: legacy,
            legacy: new RegExp(`\\b${escapeRegExp(legacy)}\\b`, 'gi'),
            remaster: name,
            repeated: new RegExp(`\\b${escapeRegExp(name)}, ${escapeRegExp(name)}\\b`, 'g'),
            attackToSave: attackToSave === true,
            needsDc: needsDc === true,
        }];
    });
    let out = text;
    for (const { key, legacy, remaster, repeated, attackToSave, needsDc } of textReplacements) {
        if (attackToSave && options.usesSpellAttack) continue;
        if (needsDc && keptWithoutDc(key, options.spellcasting)) continue;
        legacy.lastIndex = 0;
        if (!legacy.test(out)) continue;
        out = out.replace(legacy, match => (/^[A-Z]/.test(match) ? remaster : match)).replace(repeated, remaster);
    }
    return out;
}

/**
 * Copia di resa di una voce di lancio con i nomi Remaster (quelli dei dati) al posto dei vecchi. Non modifica l'ingresso.
 * Due incantesimi vecchi che diventano lo stesso nello stesso gruppo (Remove Curse e Remove Disease → Cleanse Affliction) si mostrano una
 * volta: nei gruppi di rango delle voci preparate e innate le copie e gli usi si sommano; nei repertori (spontanei, focalizzazione,
 * rituali), nei trucchetti, a volontà e costanti resta una voce sola.
 */
export function remasterSpellcastingForDisplay(casting: MonsterSpellcasting, options: CreatureSpellOptions): MonsterSpellcasting {
    let changed = false;
    const groups = casting.groups.map(group => {
        const spells: MonsterSpellEntry[] = [];
        for (const entry of group.spells) {
            const known = remasterSpellKey(entry.name, options) ? findCreatureSpell(entry.name, options) : undefined;
            const name = known ? known.name : entry.name;
            if (name !== entry.name) changed = true;
            const same = spells.find(spell => spell.name.toLowerCase() === name.toLowerCase() && spell.note === entry.note);
            if (!same) { spells.push({ ...entry, name }); continue; }
            changed = true;
            // Copie preparate e usi innati si sommano; un repertorio spontaneo, di focalizzazione o di rituali non ha copie
            if (group.kind === 'rank' && (casting.kind === 'prepared' || casting.kind === 'innate')) same.times = (same.times ?? 1) + (entry.times ?? 1);
        }
        return { ...group, spells };
    });
    return changed ? { ...casting, groups } : casting;
}
