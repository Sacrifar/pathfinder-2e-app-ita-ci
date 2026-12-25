/** GM-owned creatures, independent of Foundry identifiers and character recalculation. */
export const monsterNumberFields = ['level', 'perception', 'fortitude', 'reflex', 'will', 'ac', 'hp', 'hardness', 'str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const monsterTextFields = ['name', 'nameIt', 'traits', 'speeds', 'skills', 'languages', 'senses', 'immunities', 'weaknesses', 'resistances', 'spells', 'description', 'descriptionIt'] as const;
export const monsterSizes = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'] as const;
export const monsterRarities = ['common', 'uncommon', 'rare', 'unique'] as const;
export const monsterActionCosts = ['one', 'two', 'three', 'free', 'reaction', 'passive'] as const;
/** `nameIt` (opzionale): nome italiano mostrato in IT; `name` resta l'inglese su cui si basano glossario, ricariche e manovre. */
export interface MonsterAttack { name: string; nameIt?: string; bonus: number; damage: string; traits: string }
/** `textIt` (opzionale, solo nelle copie di visualizzazione): testo italiano dell'azione; `text` resta l'inglese. */
export interface MonsterAction { name: string; nameIt?: string; cost: typeof monsterActionCosts[number]; text: string; textIt?: string }
/** `ritual` non e' una voce di lancio dei dati: raccoglie i rituali della creatura (senza tradizione ne' CD). */
export const monsterSpellcastingKinds = ['prepared', 'spontaneous', 'innate', 'focus', 'ritual'] as const;
/** Un incantesimo di una voce di lancio. `name` e' il nome inglese senza suffissi ("Truespeech", non "Truespeech (Constant)"). */
export interface MonsterSpellEntry {
    name: string;
    /** Restrizioni scritte nei dati ("Self Only", "Evil Only"); mai "At Will" / "Constant", che sono gruppi a parte. */
    note?: string;
    /** Copie preparate, o usi al giorno di un incantesimo innato ("x3"); assente = 1. */
    times?: number;
}
/** Un blocco di incantesimi dello stesso rango: `rank` e' quello a cui si lancia (rango potenziato incluso). */
export interface MonsterSpellGroup {
    kind: 'rank' | 'cantrip' | 'constant' | 'atWill';
    rank: number;
    /** Slot per giorno (solo spontanei). */
    slots?: number;
    spells: MonsterSpellEntry[];
}
/** Voce di lancio strutturata (archivio creature, fase 6 L8b). Le abilita' speciali complesse restano testo nelle azioni. */
export interface MonsterSpellcasting {
    tradition: string;
    kind: typeof monsterSpellcastingKinds[number];
    dc?: number;
    attack?: number;
    focusPoints?: number;
    /** Voce «Coven Spells» di Foundry: il titolo la distingue dagli incantesimi propri. */
    coven?: boolean;
    groups: MonsterSpellGroup[];
}
export type GMMonster = Record<typeof monsterNumberFields[number], number> & Record<typeof monsterTextFields[number], string> & {
    id: string;
    size: typeof monsterSizes[number];
    rarity: typeof monsterRarities[number];
    attacks: MonsterAttack[];
    actions: MonsterAction[];
    /** Last edit (ms since epoch), set by the Bestiary on every change: the cloud sync keeps the newest copy. Missing = never edited since before the cloud sync. */
    updatedAt?: number;
    /** Optional notes of a creature copied from the archive (English content): publication, and details shown next to AC, HP and saves. */
    source?: string;
    acNote?: string;
    hpNote?: string;
    saveNote?: string;
    /** Incantesimi strutturati di una creatura copiata dall'archivio (contenuto inglese). Assente = nessuna voce di lancio. */
    spellcasting?: MonsterSpellcasting[];
    /** Aggiustamento ufficiale applicato (Monster Core pp. 6-7, fase 6 L9): una creatura gia' elite/debole non se ne vede applicare un secondo. */
    adjustment?: 'elite' | 'weak';
    /**
     * `nameIt` composto dall'app con l'aggiustamento («Cacciatore Orco (Élite)», QA n243b / rev. #521 M1), non scritto dal GM: la resa usa la
     * traduzione corrente della creatura e la sessione il nome inglese. Lo mette `applyAdjustment`, lo toglie l'editor quando il GM cambia il nome italiano o inglese.
     */
    nameItAuto?: boolean;
    /** Il GM ha svuotato apposta «Nome (italiano)» (QA n258 R4g): l'editor non lo precompila più. Assente = campo mai toccato. */
    nameItCleared?: boolean;
    /** PNG (personaggio non giocante): scelta del GM nell'editor, mai dedotta dalla rarita'. Le copie in iniziativa nascono gia' segnate; assente = nessun PNG. */
    isNpc?: boolean;
};
export function createGMMonster(): GMMonster {
    return { id: crypto.randomUUID(), name: '', nameIt: '', level: 0, traits: '', size: 'medium', rarity: 'common', perception: 0,
        fortitude: 0, reflex: 0, will: 0, ac: 10, hp: 1, hardness: 0, speeds: '', str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0,
        skills: '', languages: '', senses: '', immunities: '', weaknesses: '', resistances: '', attacks: [], actions: [], spells: '', description: '', descriptionIt: '' };
}
/** Starter collection intentionally contains only GM-created creatures. */
export const initialGMMonsters: readonly GMMonster[] = [];
