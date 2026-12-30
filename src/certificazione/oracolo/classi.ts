/**
 * Tabelle di classe scritte a mano dal manuale, senza dati dell'app.
 * Ladro: Player Core p. 165-168 (competenze iniziali, «Rogue Advancement», privilegi). Bardo: Player Core p. 95-99.
 * Avenger: War of Immortals (class archetype del Ladro), riletto dalla descrizione del JSON di Foundry.
 */
import type { Classe, ClasseScelta, Grado } from './tipi';

export const CATEGORIE = ['perception', 'fortitude', 'reflex', 'will', 'classDC', 'spellAttack', 'spellDC', 'unarmed', 'simple',
    'martial', 'advanced', 'unarmored', 'light', 'medium', 'heavy'] as const;
export type Categoria = typeof CATEGORIE[number];

interface Passo { livello: number; gradi: Partial<Record<Categoria, Grado>>; privilegio: string }

interface TabellaClasse {
    pf: number;
    abilitaFisse: string[];
    /** abilità fisse per sottoclasse */
    abilitaSottoclasse: Record<string, string[]>;
    passi: Passo[];
    /** livelli con un aumento di abilità */
    aumentiAbilita: (livello: number) => boolean;
    specializzazione?: { da: number; maggiore?: number };
    magia?: 'cha';
    velocita?: { da: number; stato: number };
}

const ARMI = (g: Grado) => ({ unarmed: g, simple: g, martial: g });

export const TABELLE: Record<Classe, TabellaClasse> = {
    rogue: {
        pf: 8,
        abilitaFisse: ['stealth'],
        abilitaSottoclasse: {
            Thief: ['thievery'], Ruffian: ['intimidation'], Scoundrel: ['deception', 'diplomacy'], Mastermind: ['society'],
            // War of Immortals: Intimidation, Religion, Stealth e l'abilità della divinità al posto delle iniziali.
            Avenger: ['intimidation', 'religion'],
            'Eldritch Trickster': [],
        },
        passi: [
            { livello: 1, privilegio: 'competenze iniziali (p. 165)', gradi: {
                perception: 2, fortitude: 1, reflex: 2, will: 2, classDC: 1, ...ARMI(1), unarmored: 1, light: 1 } },
            { livello: 5, privilegio: 'Weapon Tricks (p. 167)', gradi: ARMI(2) },
            { livello: 7, privilegio: 'Evasive Reflexes, Perception Mastery (p. 167)', gradi: { reflex: 3, perception: 3 } },
            { livello: 9, privilegio: 'Rogue Resilience (p. 168)', gradi: { fortitude: 2 } },
            { livello: 11, privilegio: 'Rogue Expertise (p. 168)', gradi: { classDC: 2 } },
            { livello: 13, privilegio: 'Greater Rogue Reflexes, Perception Legend, Light Armor Expertise, Master Tricks (p. 168)',
                gradi: { reflex: 4, perception: 4, unarmored: 2, light: 2, ...ARMI(3) } },
            { livello: 17, privilegio: 'Agile Mind (p. 168)', gradi: { will: 3 } },
            { livello: 19, privilegio: 'Light Armor Mastery, Master Strike (p. 168)', gradi: { unarmored: 3, light: 3, classDC: 3 } },
        ],
        aumentiAbilita: l => l >= 2,
        specializzazione: { da: 7, maggiore: 15 },
    },
    // Player Core 2, Barbarian Advancement. Bloodrager sostituisce le abilità (WoI p. 60).
    barbarian: {
        pf: 12, abilitaFisse: ['athletics'], abilitaSottoclasse: { Bloodrager: ['medicine'] },
        passi: [
            { livello: 1, privilegio: 'competenze iniziali del Barbaro', gradi: {
                perception: 2, fortitude: 2, reflex: 1, will: 2, classDC: 1, ...ARMI(1), unarmored: 1, light: 1, medium: 1 } },
            { livello: 5, privilegio: 'Brutality', gradi: ARMI(2) },
            { livello: 7, privilegio: 'Juggernaut', gradi: { fortitude: 3 } },
            { livello: 9, privilegio: 'Reflex Expertise', gradi: { reflex: 2 } },
            { livello: 11, privilegio: 'Mighty Rage', gradi: { classDC: 2 } },
            { livello: 13, privilegio: 'Greater Juggernaut, Medium Armor Expertise, Weapon Mastery',
                gradi: { fortitude: 4, unarmored: 2, light: 2, medium: 2, ...ARMI(3) } },
            { livello: 15, privilegio: 'Indomitable Will', gradi: { will: 3 } },
            { livello: 17, privilegio: 'Perception Mastery', gradi: { perception: 3 } },
            { livello: 19, privilegio: 'Devastator, Armor Mastery', gradi: { classDC: 3, unarmored: 3, light: 3, medium: 3 } },
        ],
        aumentiAbilita: l => l >= 3 && l % 2 === 1,
        specializzazione: { da: 7, maggiore: 15 }, velocita: { da: 3, stato: 5 },
    },
    // Player Core 2, Sorcerer Advancement. L'abilità della tradizione draconica viene dalla scelta dell'esemplare.
    sorcerer: {
        pf: 6, abilitaFisse: [],
        abilitaSottoclasse: {
            'Bloodline: Aberrant': ['intimidation', 'occultism'], 'Bloodline: Aesir': ['intimidation', 'religion'],
            'Bloodline: Angelic': ['diplomacy', 'religion'], 'Bloodline: Demonic': ['intimidation', 'religion'],
            'Bloodline: Diabolic': ['deception', 'religion'], 'Bloodline: Draconic': ['intimidation'],
            'Bloodline: Elemental': ['intimidation', 'nature'], 'Bloodline: Fey': ['deception', 'nature'],
            'Bloodline: Genie': ['arcana', 'deception'], 'Bloodline: Hag': ['deception', 'occultism'],
            'Bloodline: Harrow': ['occultism', 'performance'], 'Bloodline: Imperial': ['arcana', 'society'],
            'Bloodline: Nymph': ['diplomacy', 'nature'], 'Bloodline: Phoenix': ['diplomacy', 'nature'],
            'Bloodline: Psychopomp': ['intimidation', 'religion'], 'Bloodline: Shadow': ['occultism', 'stealth'],
            'Bloodline: Undead': ['intimidation', 'religion'], 'Bloodline: Wyrmblessed': ['intimidation', 'religion'],
        },
        passi: [
            { livello: 1, privilegio: 'competenze iniziali dello Stregone', gradi: {
                perception: 1, fortitude: 1, reflex: 1, will: 2, classDC: 1, spellAttack: 1, spellDC: 1, unarmed: 1, simple: 1, unarmored: 1 } },
            { livello: 5, privilegio: 'Magical Fortitude', gradi: { fortitude: 2 } },
            { livello: 7, privilegio: 'Expert Spellcaster', gradi: { spellAttack: 2, spellDC: 2 } },
            { livello: 9, privilegio: 'Reflex Expertise', gradi: { reflex: 2 } },
            { livello: 11, privilegio: 'Perception Expertise, Weapon Expertise', gradi: { unarmed: 2, simple: 2, perception: 2 } },
            { livello: 13, privilegio: 'Defensive Robes', gradi: { unarmored: 2 } },
            { livello: 15, privilegio: 'Master Spellcaster', gradi: { spellAttack: 3, spellDC: 3 } },
            { livello: 17, privilegio: 'Majestic Will', gradi: { will: 3 } },
            { livello: 19, privilegio: 'Legendary Spellcaster', gradi: { spellAttack: 4, spellDC: 4 } },
        ],
        aumentiAbilita: l => l >= 3 && l % 2 === 1,
        specializzazione: { da: 13 }, magia: 'cha',
    },
    bard: {
        pf: 8,
        abilitaFisse: ['occultism', 'performance'],
        abilitaSottoclasse: {},
        passi: [
            { livello: 1, privilegio: 'competenze iniziali (p. 95)', gradi: {
                perception: 2, fortitude: 1, reflex: 1, will: 2, classDC: 1, spellAttack: 1, spellDC: 1, ...ARMI(1), unarmored: 1, light: 1 } },
            { livello: 3, privilegio: 'Reflex Expertise (p. 98)', gradi: { reflex: 2 } },
            { livello: 7, privilegio: 'Expert Spellcaster (p. 99)', gradi: { spellAttack: 2, spellDC: 2 } },
            { livello: 9, privilegio: 'Fortitude Expertise, Performer’s Heart (p. 99)', gradi: { fortitude: 2, will: 3 } },
            { livello: 11, privilegio: 'Bard Weapon Expertise, Perception Mastery (p. 99)', gradi: { ...ARMI(2), perception: 3 } },
            { livello: 13, privilegio: 'Light Armor Expertise (p. 99)', gradi: { unarmored: 2, light: 2 } },
            { livello: 15, privilegio: 'Master Spellcaster (p. 99)', gradi: { spellAttack: 3, spellDC: 3 } },
            { livello: 17, privilegio: 'Greater Performer’s Heart (p. 100)', gradi: { will: 4 } },
            { livello: 19, privilegio: 'Legendary Spellcaster (p. 100)', gradi: { spellAttack: 4, spellDC: 4 } },
        ],
        aumentiAbilita: l => l >= 3 && l % 2 === 1,
        specializzazione: { da: 13 },
        magia: 'cha',
    },
};

/** L'oracolo conosce questa classe? Delle altre non giudica ciò che dipende dalla classe, e lo dice con `SENZA_TABELLA`. */
export const conOracolo = (classe: string): classe is Classe => Object.hasOwn(TABELLE, classe);
export const SENZA_TABELLA = 'classe senza tabella nell’oracolo';
/** Le sole misure che si calcolano anche senza la tabella: vengono dall'arma e dal manuale, non dalla classe */
export const senzaClasse = (chiave: string) => /^(?:temporaryHP$|(?:dice|faces|map|tipo|soloExtra|componente):)/.test(chiave);

/** Gradi della classe al livello, con le eccezioni di sottoclasse; la fonte di ogni grado accanto. */
export function gradiClasse(classe: ClasseScelta, sottoclasse: string, livello: number): Record<Categoria, { grado: Grado; fonte: string }> {
    const nota = conOracolo(classe) ? TABELLE[classe].passi : undefined;
    const g = Object.fromEntries(CATEGORIE.map(k => [k, { grado: 0 as Grado, fonte: nota ? 'non addestrato' : SENZA_TABELLA }])) as Record<Categoria, { grado: Grado; fonte: string }>;
    for (const p of nota ?? []) {
        if (p.livello > livello) continue;
        for (const [k, v] of Object.entries(p.gradi) as [Categoria, Grado][]) {
            if (v > g[k].grado) g[k] = { grado: v, fonte: p.privilegio };
        }
    }
    if (classe === 'rogue' && sottoclasse === 'Ruffian') {
        // Ruffian (p. 166): addestrato nelle armature medie, esperto con Light Armor Expertise, maestro con Light Armor Mastery.
        const medio: Grado = livello >= 19 ? 3 : livello >= 13 ? 2 : 1;
        g.medium = { grado: medio, fonte: 'Ruffian (p. 166)' };
    }
    if (classe === 'rogue' && sottoclasse === 'Avenger') {
        // Avenger (War of Immortals): il grado nelle armature medie è quello delle leggere.
        g.medium = { grado: g.light.grado, fonte: 'Avenger (War of Immortals)' };
    }
    return g;
}

/** Bonus della specializzazione con l'arma (Ladro p. 167-168, Bardo p. 99) per il grado con quell'arma */
export function specializzazione(classe: ClasseScelta, livello: number, grado: Grado): { valore: number; fonte: string } {
    const s = conOracolo(classe) ? TABELLE[classe].specializzazione : undefined;
    if (!s || livello < s.da || grado < 2) return { valore: 0, fonte: 'nessuna specializzazione' };
    const maggiore = s.maggiore !== undefined && livello >= s.maggiore;
    const valore = maggiore ? [4, 6, 8][grado - 2] : [2, 3, 4][grado - 2];
    return { valore, fonte: maggiore ? 'Greater Weapon Specialization' : 'Weapon Specialization' };
}

/** Dadi dell'Attacco Furtivo (p. 167): 1d6, un dado in più al 5°, 11°, 17° */
export const dadiFurtivo = (livello: number) => 1 + [5, 11, 17].filter(l => livello >= l).length;

export const PF_STIRPE = { human: 8 };
export const VELOCITA_STIRPE = { human: 25 };
/** Tomb Born (Book of the Dead, background): addestrato in Undead Lore */
export const ABILITA_BACKGROUND = ['undead-lore'];
