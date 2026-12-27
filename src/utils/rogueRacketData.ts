export interface RogueRacket {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    source: string;

    // Skills granted by racket
    grantedSkills: string[];
    additionalSkills?: string[]; // Choose from these options

    // Armor proficiencies (for Ruffian)
    armorProficiencies?: {
        light?: boolean;        // Trained in light armor
        medium?: boolean;       // Medium armor progression
    };

    // Key ability option (can be different from default Dex)
    keyAbilityOption?: string; // e.g., 'str' for Ruffian, 'int' for Mastermind

    // Special abilities
    abilities: {
        // Scoundrel: Feint creates off-guard condition
        feintOffGuard?: boolean;

        // Ruffian: Can sneak attack with any weapon
        anyWeaponSneakAttack?: boolean;
        anyWeaponSneakAttackRestriction?: string; // Weapon die restriction

        // Thief: Add Dex to damage instead of Str with finesse weapons
        dexToDamage?: boolean;

        // Mastermind: Recall Knowledge creates off-guard
        recallKnowledgeOffGuard?: boolean;

        // Avenger: deity's favored weapon (trained, sneak attack, critical specialization); no Surprise Attack
        avenger?: boolean;

        // Eldritch Trickster: Multiclass archetype dedication
        eldritchDedication?: boolean;
        eldritchTraditions?: string[]; // Allowed traditions
    };
}

/**
 * All Rogue Rackets
 * Based on Player Core and Advanced Player's Guide
 */
export const ROGUE_RACKETS: Record<string, RogueRacket> = {
    avenger: {
        id: 'racket_avenger',
        name: 'Avenger',
        nameIt: 'Vendicatore',
        description: "You follow a deity and are trained in Intimidation, Religion, Stealth, your deity's divine skill (another skill of your choice if you already have it) and medium armor. You are trained in your deity's favored weapon, and whenever a class feature grants you expert or greater proficiency with simple or martial weapons, you gain it with that weapon too. You can deal sneak attack damage to your prey with your deity's favored weapon in addition to the weapons that normally qualify for Sneak Attack. When you critically succeed with it against an off-guard target, you apply its critical specialization effect. You don't gain Surprise Attack. You gain the Hunt Prey action instead. Avenger Dedication is your 2nd-level class feat. You can choose Strength as your key attribute. When you gain light armor expertise or mastery, you gain the same proficiency in medium armor.",
        descriptionIt: "Segui una divinità e sei addestrato in Intimidazione, Religione, Furtività, nell'abilità divina della tua divinità (un'altra abilità a scelta se l'hai già) e in armatura media. Sei addestrato nell'arma preferita della tua divinità e, ogni volta che un privilegio di classe ti concede competenza esperta o superiore con le armi semplici o marziali, la ottieni anche con quell'arma. Puoi infliggere danno da Attacco Furtivo alla tua preda con l'arma preferita della divinità, oltre alle armi normalmente ammesse per l'Attacco Furtivo. Quando ottieni un successo critico con essa contro un bersaglio Impreparato, applichi il suo effetto di specializzazione critica. Ottieni l'azione Cacciare la Preda al posto di Attacco Improvviso. Dedizione del Vendicatore è il tuo talento di classe di 2° livello. Puoi scegliere Forza come attributo chiave. Quando ottieni Maestria con armature leggere (esperta o maestra), ottieni la stessa competenza con l'armatura media.",
        source: 'War of Immortals',
        grantedSkills: ['intimidation', 'religion'],
        armorProficiencies: { light: true, medium: true },
        keyAbilityOption: 'str',
        abilities: {
            avenger: true,
        },
    },

    eldritch_trickster: {
        id: 'racket_eldritch_trickster',
        name: 'Eldritch Trickster',
        nameIt: 'Truffatore Mistico',
        description: 'Choose a multiclass archetype that has basic, expert, and master spellcasting feats. You gain that archetype\'s dedication feat as a bonus feat, even if you don\'t meet its level prerequisite. You must meet its other prerequisites. The Magical Trickster feat has its level prerequisite reduced to 2nd level for you.',
        descriptionIt: 'Scegli un archetipo multiclasse che abbia i talenti di incantesimi base, esperto e maestro. Ottieni il talento di dedizione di quell\'archetipo come talento bonus, anche se non soddisfi il suo prerequisito di livello. Devi soddisfare gli altri prerequisiti. Imbroglione Magico ha il suo prerequisito di livello ridotto a 2 per te.',
        source: 'Advanced Player\'s Guide',
        grantedSkills: [], // Skills depend on chosen archetype
        keyAbilityOption: 'int', // Can choose Int, Wis, or Cha
        abilities: {
            eldritchDedication: true,
            eldritchTraditions: ['arcane', 'divine', 'occult', 'primal'],
        },
    },

    mastermind: {
        id: 'racket_mastermind',
        name: 'Mastermind',
        nameIt: 'Stratega',
        description: 'You are trained in Society and one additional skill chosen from Arcana, Nature, Occultism, or Religion. When you successfully identify a creature using Recall Knowledge, that creature is off-guard against your attacks until the start of your next turn. If you critically succeed, it\'s off-guard against your attacks for 1 minute.',
        descriptionIt: 'Sei addestrato in Società e in un\'abilità aggiuntiva scelta tra Arcano, Natura, Occultismo o Religione. Quando identifichi con successo una creatura usando Ricordare Conoscenze, quella creatura è Impreparata contro i tuoi attacchi fino all\'inizio del tuo prossimo turno. Se ottieni un successo critico, è Impreparata contro i tuoi attacchi per 1 minuto.',
        source: 'Player Core',
        grantedSkills: ['society'],
        additionalSkills: ['arcana', 'nature', 'occultism', 'religion'],
        keyAbilityOption: 'int',
        abilities: {
            recallKnowledgeOffGuard: true,
        },
    },

    ruffian: {
        id: 'racket_ruffian',
        name: 'Ruffian',
        nameIt: 'Picchiatore',
        description: 'You can deal sneak attack damage with any weapon, not just agile or finesse weapons. This benefit applies up to d8 for simple weapons and d6 for martial or advanced weapons, after changes to die size. Critical hits with these weapons grant critical specialization if the target is off-guard to you. You are trained in Intimidation and medium armor. When you become an expert or master in light armor, you gain the same rank in medium armor.',
        descriptionIt: 'Puoi infliggere danno da Attacco Furtivo con qualsiasi arma, non solo armi agili o accurate. Questo beneficio si applica fino a d8 per le armi semplici e d6 per quelle marziali o avanzate, dopo le modifiche al dado di danno. I colpi critici con queste armi ottengono la specializzazione critica se il bersaglio è Impreparato nei tuoi confronti. Sei addestrato in Intimidazione e armatura media. Quando diventi esperto o maestro in armatura leggera, ottieni lo stesso grado in armatura media.',
        source: 'Player Core',
        grantedSkills: ['intimidation'],
        armorProficiencies: {
            light: true,
            medium: true,
        },
        keyAbilityOption: 'str',
        abilities: {
            anyWeaponSneakAttack: true,
            anyWeaponSneakAttackRestriction: 'Simple weapons up to d8, martial/advanced up to d6',
        },
    },

    scoundrel: {
        id: 'racket_scoundrel',
        name: 'Scoundrel',
        nameIt: 'Furfante',
        description: 'You are trained in Deception and Diplomacy. When you successfully Feint, the target is off-guard against your melee attacks until the end of your next turn. If you critically succeed, it\'s off-guard against all melee attacks until the end of your next turn. If you\'re wielding an agile or finesse melee weapon and you Feint, you can Step as a free action immediately after the Feint.',
        descriptionIt: 'Sei addestrato in Inganno e Diplomazia. Quando usi Fintare con successo, il bersaglio è Impreparato contro i tuoi attacchi in mischia fino alla fine del tuo prossimo turno. Se ottieni un successo critico, è Impreparato contro tutti gli attacchi in mischia fino alla fine del tuo prossimo turno. Se impugni un\'arma da mischia agile o accurata e usi Fintare, puoi fare un Passo come azione gratuita subito dopo Fintare.',
        source: 'Player Core',
        grantedSkills: ['deception', 'diplomacy'],
        keyAbilityOption: 'cha',
        abilities: {
            feintOffGuard: true,
        },
    },

    thief: {
        id: 'racket_thief',
        name: 'Thief',
        nameIt: 'Ladro',
        description: 'You are trained in Thievery. When you make a melee Strike with a finesse weapon or a finesse unarmed attack, you can add your Dexterity modifier to damage rolls instead of your Strength modifier.',
        descriptionIt: 'Sei addestrato in Furto. Quando effettui un Colpo in mischia con un\'arma accurata o un attacco senz\'armi accurato, puoi aggiungere il tuo modificatore di Destrezza ai tiri di danno invece del tuo modificatore di Forza.',
        source: 'Player Core',
        grantedSkills: ['thievery'],
        keyAbilityOption: 'dex',
        abilities: {
            dexToDamage: true,
        },
    },
};

/**
 * Get racket by ID
 */
export function getRacketById(racketId: string): RogueRacket | null {
    return ROGUE_RACKETS[racketId] || Object.values(ROGUE_RACKETS).find(r => r.id === racketId) || null;
}

/** Archetipi con talenti di incantesimo base/esperto/maestro (tag spellcasting-multiclass-archetype). */
export const ELDRITCH_TRICKSTER_ARCHETYPES: { id: string; en: string; it: string }[] = [
    { id: 'animist', en: 'Animist', it: 'Animista' },
    { id: 'bard', en: 'Bard', it: 'Bardo' },
    { id: 'cleric', en: 'Cleric', it: 'Chierico' },
    { id: 'druid', en: 'Druid', it: 'Druido' },
    { id: 'magus', en: 'Magus', it: 'Magus' },
    { id: 'necromancer', en: 'Necromancer', it: 'Necromante' },
    { id: 'oracle', en: 'Oracle', it: 'Oracolo' },
    { id: 'psychic', en: 'Psychic', it: 'Psichico' },
    { id: 'sorcerer', en: 'Sorcerer', it: 'Stregone' },
    { id: 'summoner', en: 'Summoner', it: 'Convocatore' },
    { id: 'witch', en: 'Witch', it: 'Fattucchiere' },
    { id: 'wizard', en: 'Wizard', it: 'Mago' },
];
