/**
 * Eidolon types of the remastered Summoner (Impossible Magic / Rage of Elements, Foundry class features
 * `class-features/summoner/*-eidolon.json`). Every type fixes four attributes (Con, Int, Wis, Cha) and the
 * player picks Strength or Dexterity as the key attribute (+4; the other +2): that sets the item bonus to AC
 * and the Dexterity cap (Str: +2 / cap 3; Dex: +1 / cap 4). Elemental and Swarm list a second array for the
 * Dexterity key attribute (`dexArray`).
 * The Italian texts are unofficial translations.
 */

import type { PetAbility, Speed } from '../types/character';
import type { PetAttackTemplate, PetAttributes } from './pets';

export type EidolonTradition = 'arcane' | 'divine' | 'occult' | 'primal';
export type EidolonKeyAttribute = 'str' | 'dex';

/** The four attributes fixed by the eidolon type (Strength and Dexterity come from the key attribute) */
export type EidolonFixedAttributes = Pick<PetAttributes, 'con' | 'int' | 'wis' | 'cha'>;

export interface EidolonTemplate {
    id: string;
    name: string;
    nameIt: string;
    size: 'small' | 'medium' | 'large';
    /** Sizes the player may choose from, for the types whose entry says «Medium or Small» (Impossible Magic) */
    sizes?: Array<'small' | 'medium'>;
    speed: Speed;
    /** Custom Pack eidolon (utils/customPets.ts) */
    custom?: boolean;
    /** Custom eidolon: the traits typed in the editor, shown on its card */
    cardTraits?: string[];
    /** Custom eidolon: AC item bonus and Dexterity cap of the Dexterity key attribute (official types use +1 / cap 4) */
    dexDefense?: { acBonus: number; dexCap: number };
    /** Complete array for the default key attribute (Strength) */
    attributes: PetAttributes;
    /** AC item bonus and Dexterity cap of the default (Strength) key attribute */
    acBonus: number;
    dexCap: number;
    /** Attributes other than Strength and Dexterity */
    fixedAttributes: EidolonFixedAttributes;
    /** Elemental and Swarm only: the array (Str, Dex and the fixed attributes) of the Dexterity key attribute */
    dexArray?: PetAttributes;
    /** Tradition of the eidolon ('' for the dragon: the player chooses) */
    tradition: EidolonTradition | '';
    /** Skills the summoner is trained in (the dragon adds the skill of its tradition) */
    skills: string[];
    /** Senses of the type (English labels) */
    senses: string[];
    /** Primary attack (1d8) then secondary attack (always 1d6 agile finesse) */
    attacks: PetAttackTemplate[];
    /** Initial (level 1), symbiosis (7) and transcendence (17) abilities of the type */
    abilities: PetAbility[];
}

const BASE_SPEED: Speed = { land: 25 };

const SMALL_OR_MEDIUM: Array<'small' | 'medium'> = ['medium', 'small'];

function primary(name: string, nameIt: string, damageType: string, traits: string[] = ['shove']): PetAttackTemplate {
    return { name, nameIt, die: 'd8', damageType, traits };
}

function secondary(name: string, nameIt: string, damageType: string): PetAttackTemplate {
    return { name, nameIt, die: 'd6', damageType, traits: ['agile', 'finesse'] };
}

function ability(
    id: string,
    kind: 'initial' | 'symbiosis' | 'transcendence',
    name: string,
    nameIt: string,
    type: PetAbility['type'],
    actionCost: number | undefined,
    description: string,
    descriptionIt: string
): PetAbility {
    return {
        id: `eid-${id}`,
        kind,
        name,
        nameIt,
        description,
        descriptionIt,
        type,
        ...(actionCost ? { actionCost } : {}),
        minLevel: kind === 'initial' ? 1 : kind === 'symbiosis' ? 7 : 17,
    };
}

function template(
    base: Omit<EidolonTemplate, 'attributes' | 'acBonus' | 'dexCap' | 'size' | 'speed'> & Partial<Pick<EidolonTemplate, 'size' | 'speed'>>
): EidolonTemplate {
    return {
        size: 'medium',
        speed: BASE_SPEED,
        ...base,
        attributes: { str: 4, dex: 2, ...base.fixedAttributes },
        acBonus: 2,
        dexCap: 3,
    };
}

export const eidolonTemplates: EidolonTemplate[] = [
    template({
        id: 'aberrant',
        sizes: SMALL_OR_MEDIUM,
        name: 'Aberrant',
        nameIt: 'Aberrante',
        fixedAttributes: { con: 2, int: 1, wis: 1, cha: -1 },
        tradition: 'occult',
        skills: ['Athletics', 'Occultism'],
        senses: ['darkvision'],
        attacks: [primary('Claw', 'Artiglio', 'slashing'), secondary('Tentacle', 'Tentacolo', 'bludgeoning')],
        abilities: [
            ability('aberrant-surprising-anatomy', 'initial', 'Surprising Anatomy', 'Anatomia Sorprendente', 'reaction', undefined,
                'Trigger: an enemy adjacent to your eidolon deals damage to it. Your eidolon makes a melee unarmed Strike against the triggering enemy.',
                'Innesco: un nemico adiacente all\'eidolon gli infligge danni. L\'eidolon effettua un Colpo senz\'armi in mischia contro il nemico che ha causato l\'innesco.'),
            ability('aberrant-unfathomable-mind', 'symbiosis', 'Unfathomable Mind', 'Mente Insondabile', 'passive', undefined,
                'When your eidolon succeeds at a save against a mental effect from a creature, that creature takes mental damage (4d6, +1d6 at 9th level and every 2 levels after) with a basic Will save against your spell DC; on a failure it is also stupefied 1 (stupefied 2 on a critical failure).',
                'Quando l\'eidolon riesce in un tiro salvezza contro un effetto mentale di una creatura, questa subisce danni mentali (4d6, +1d6 al 9º livello e ogni 2 livelli) con tiro salvezza base su Volontà contro la tua CD degli incantesimi; se fallisce è anche Sbigottito 1 (Sbigottito 2 con fallimento critico).'),
            ability('aberrant-maddening-whispers', 'transcendence', 'Maddening Whispers', 'Sussurri Folli', 'passive', undefined,
                'Your eidolon can cast unfathomable song once per day as an innate occult spell; it can Sustain it as a free action if it spent at least one action Striding toward one of the targets.',
                'L\'eidolon può lanciare Canzone Incomprensibile una volta al giorno come incantesimo innato occulto; può Mantenerlo come azione gratuita se ha speso almeno un\'azione per Avanzare verso uno dei bersagli.'),
        ],
    }),
    template({
        id: 'angel',
        sizes: SMALL_OR_MEDIUM,
        name: 'Angel',
        nameIt: 'Angelo',
        fixedAttributes: { con: 1, int: -1, wis: 1, cha: 2 },
        tradition: 'divine',
        skills: ['Diplomacy', 'Religion'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Wing', 'Ala', 'bludgeoning')],
        abilities: [
            ability('angel-hallowed-strikes', 'initial', 'Hallowed Strikes', 'Colpi Consacrati', 'passive', undefined,
                'The eidolon\'s unarmed Strikes gain the holy trait and deal 1 extra spirit damage to unholy creatures and creatures with weakness to holy. It can make nonlethal attacks with its unarmed attacks without the -2 circumstance penalty.',
                'I Colpi senz\'armi dell\'eidolon ottengono il tratto sacro e infliggono 1 danno spirituale extra alle creature sacrileghe e a quelle con debolezza al sacro. Può effettuare attacchi non letali con i suoi attacchi senz\'armi senza la penalità di circostanza di -2.'),
            ability('angel-travelers-aura', 'symbiosis', 'Traveler\'s Aura', 'Aura del Viandante', 'passive', undefined,
                'A 20 ft emanation (aura, divine) protects the eidolon and its allies (you included) from severe heat and cold, and the eidolon is never off-guard to lower-level creatures inside it. From 17th level it also protects from environmental damage of any plane.',
                'Un\'emanazione di 6 m (aura, divino) protegge l\'eidolon e i suoi alleati (te compreso) dal caldo e dal freddo severi, e l\'eidolon non è mai Impreparato contro creature di livello inferiore al tuo al suo interno. Dal 17º livello protegge anche dai danni ambientali di qualunque piano.'),
            ability('angel-angelic-mercy', 'transcendence', 'Angelic Mercy', 'Misericordia Angelica', 'passive', undefined,
                'Once per day each, the eidolon can cast cleanse affliction, clear mind and heal as 9th-rank divine innate spells.',
                'Una volta al giorno ciascuno, l\'eidolon può lanciare Purificare Afflizione, Svuotare la Mente e Guarire come incantesimi innati divini di 9º grado.'),
        ],
    }),
    template({
        id: 'anger-phantom',
        sizes: SMALL_OR_MEDIUM,
        name: 'Anger Phantom',
        nameIt: 'Fantasma dell\'Ira',
        fixedAttributes: { con: 3, int: 0, wis: -1, cha: 1 },
        tradition: 'occult',
        skills: ['Intimidation', 'Occultism'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Tendril', 'Tentacolo', 'bludgeoning')],
        abilities: [
            ability('anger-phantom-furious-strike', 'initial', 'Furious Strike', 'Colpo Furioso', 'action', 2,
                'The eidolon makes a melee Strike that counts as two attacks for the multiple attack penalty. On a hit it deals an extra die of weapon damage and gains a +1 circumstance bonus to the damage roll (two dice and +2 from 10th level, three dice and +3 from 18th).',
                'L\'eidolon effettua un Colpo in mischia che conta come due attacchi per la penalità di attacchi multipli. Se colpisce infligge un dado di danno dell\'arma extra e ottiene un bonus di circostanza di +1 al danno (due dadi e +2 dal 10º livello, tre dadi e +3 dal 18º).'),
            ability('anger-phantom-seething-frenzy', 'symbiosis', 'Seething Frenzy', 'Frenesia Ribollente', 'action', 1,
                'For 1 minute (or until unmanifested) the eidolon is affected by boost eidolon, gains temporary Hit Points equal to your level and takes a -1 penalty to AC. It can\'t end the frenzy voluntarily; afterwards it can\'t frenzy again for 1 minute. With Furious Strike the boost eidolon bonus is 3 per damage die.',
                'Per 1 minuto (o finché non è dismanifestato) l\'eidolon è influenzato da potenzia eidolon, ottiene Punti Ferita temporanei pari al tuo livello e subisce una penalità di -1 alla CA. Non può terminare la frenesia volontariamente e dopo non può rientrare in frenesia per 1 minuto. Con Colpo Furioso il bonus di potenzia eidolon è 3 per dado di danno.'),
            ability('anger-phantom-anger-aura', 'transcendence', 'Anger Aura', 'Aura d\'Ira', 'passive', undefined,
                'A 20 ft emanation reduces the resistances of every creature in it (you, allies, enemies and the eidolon) by 10. The eidolon can spend an action to limit the aura to itself, and again to restore it. Creatures in a Rage, Seething Frenzy or similar are unaffected.',
                'Un\'emanazione di 6 m riduce di 10 le resistenze di ogni creatura al suo interno (te, alleati, nemici e l\'eidolon). L\'eidolon può spendere un\'azione per limitare l\'aura a sé stesso e di nuovo per ripristinarla. Le creature in Ira, Frenesia Ribollente o simili non sono influenzate.'),
        ],
    }),
    template({
        id: 'beast',
        name: 'Beast',
        nameIt: 'Bestia',
        fixedAttributes: { con: 3, int: -1, wis: 1, cha: 0 },
        tradition: 'primal',
        skills: ['Intimidation', 'Nature'],
        senses: ['low-light vision'],
        attacks: [primary('Claw', 'Artiglio', 'slashing'), secondary('Jaws', 'Fauci', 'piercing')],
        abilities: [
            ability('beast-beasts-charge', 'initial', 'Beast\'s Charge', 'Carica della Bestia', 'action', 2,
                'The eidolon Strides twice and then Strikes. If it moved at least 20 ft away from its starting position, entirely in a straight line, it gains a +1 circumstance bonus to this attack roll.',
                'L\'eidolon Avanza due volte e poi Colpisce. Se si è spostato di almeno 6 m dalla posizione di partenza, interamente in linea retta, ottiene un bonus di circostanza di +1 a questo tiro per colpire.'),
            ability('beast-primal-roar', 'symbiosis', 'Primal Roar', 'Ruggito Primevo', 'action', 2,
                'The eidolon attempts to Demoralize each enemy that can hear the roar, comparing a single Intimidation check to the Will DC of each target, with no penalty for not sharing a language.',
                'L\'eidolon tenta di Demoralizzare ogni nemico che può sentire il ruggito, confrontando un solo tiro di Intimidazione con la CD su Volontà di ciascun bersaglio, senza penalità per la lingua non condivisa.'),
            ability('beast-whirlwind-maul', 'transcendence', 'Whirlwind Maul', 'Strazio Vorticoso', 'action', 2,
                'The eidolon makes a melee unarmed Strike against up to four enemies within reach (it can choose a different attack for each). All count toward the multiple attack penalty, which increases only after all of them.',
                'L\'eidolon effettua un Colpo senz\'armi in mischia contro un massimo di quattro nemici alla portata (può scegliere un attacco diverso per ciascuno). Contano tutti per la penalità di attacchi multipli, che aumenta solo dopo tutti.'),
        ],
    }),
    template({
        id: 'construct',
        name: 'Construct',
        nameIt: 'Costrutto',
        fixedAttributes: { con: 3, int: 1, wis: 0, cha: -1 },
        tradition: 'arcane',
        skills: ['Arcana', 'Crafting'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Fist', 'Pugno', 'bludgeoning')],
        abilities: [
            ability('construct-construct-heart', 'initial', 'Construct Heart', 'Cuore di Costrutto', 'passive', undefined,
                'The eidolon is a living creature but gains a +2 circumstance bonus to saves against death effects, disease, poison and spirit effects, and against effects causing fatigued or sickened. The flat check to end persistent bleed is DC 10 (5 with aid).',
                'L\'eidolon è una creatura vivente ma ottiene un bonus di circostanza di +2 ai tiri salvezza contro effetti di morte, malattie, veleni ed effetti spirituali, e contro effetti che causano Affaticato o Malato. La prova semplice per far cessare il sanguinamento persistente è CD 10 (5 con aiuto).'),
            ability('construct-reconfigured-evolution', 'symbiosis', 'Reconfigured Evolution', 'Evoluzione Riconfigurata', 'passive', undefined,
                'The eidolon gains one additional evolution feat of 6th level or lower, which you can retrain with one day of downtime and a successful Crafting check (standard DC of its level).',
                'L\'eidolon ottiene un talento evoluzione aggiuntivo di 6º livello o inferiore, che puoi riaddestrare con un giorno di pausa e una prova di Artigianato riuscita (CD standard del suo livello).'),
            ability('construct-ultimate-reconfiguration', 'transcendence', 'Ultimate Reconfiguration', 'Riconfigurazione Suprema', 'passive', undefined,
                'The eidolon gains one more evolution feat of 16th level or lower, adjustable with downtime and Crafting like the previous one.',
                'L\'eidolon ottiene un ulteriore talento evoluzione di 16º livello o inferiore, modificabile con pausa e Artigianato come il precedente.'),
        ],
    }),
    template({
        id: 'demon',
        sizes: SMALL_OR_MEDIUM,
        name: 'Demon',
        nameIt: 'Demone',
        fixedAttributes: { con: 3, int: 0, wis: -1, cha: 1 },
        tradition: 'divine',
        skills: ['Intimidation', 'Religion'],
        senses: ['darkvision'],
        attacks: [primary('Claw', 'Artiglio', 'slashing', ['disarm']), secondary('Jaws', 'Fauci', 'piercing')],
        abilities: [
            ability('demon-demonic-strikes', 'initial', 'Demonic Strikes', 'Colpi Demoniaci', 'passive', undefined,
                'The eidolon\'s unarmed Strikes gain the unholy trait and deal 1 extra spirit damage to holy creatures and creatures with weakness to unholy. One physical unarmed attack also gains versatile B, P or S (your choice).',
                'I Colpi senz\'armi dell\'eidolon ottengono il tratto sacrilego e infliggono 1 danno spirituale extra alle creature sacre e a quelle con debolezza al sacrilego. Un attacco senz\'armi fisico ottiene anche versatile B, P o S a tua scelta.'),
            ability('demon-visions-of-sin', 'symbiosis', 'Visions of Sin', 'Visioni del Peccato', 'action', 2,
                'Frequency once per 10 minutes. A target within 30 ft makes a Will save against your spell DC (-2 if unholy), then is immune for 1 day. Success: no reactions. Failure: slowed 1 and no reactions. Critical failure: also confused 1 round. Lasts until the end of your next turn (Sustain up to 1 minute).',
                'Frequenza una volta ogni 10 minuti. Un bersaglio entro 9 m effettua un tiro salvezza su Volontà contro la tua CD degli incantesimi (-2 se sacrilego), poi è immune per 1 giorno. Successo: niente reazioni. Fallimento: Rallentato 1 e niente reazioni. Fallimento critico: anche Confuso per 1 round. Dura fino alla fine del tuo prossimo turno (puoi Mantenerlo fino a 1 minuto).'),
            ability('demon-blasphemous-decree', 'transcendence', 'Blasphemous Decree', 'Decreto Blasfemo', 'passive', undefined,
                'Once per day the eidolon can cast divine decree as a 9th-rank spell (10th rank from level 19). You are unaffected by it.',
                'Una volta al giorno l\'eidolon può lanciare Sentenza Divina come incantesimo di 9º grado (10º grado dal livello 19). Tu non ne sei influenzato.'),
        ],
    }),
    template({
        id: 'devotion-phantom',
        sizes: SMALL_OR_MEDIUM,
        name: 'Devotion Phantom',
        nameIt: 'Fantasma della Devozione',
        fixedAttributes: { con: 3, int: 0, wis: 0, cha: 0 },
        tradition: 'occult',
        skills: ['Medicine', 'Occultism'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Tendril', 'Tentacolo', 'bludgeoning')],
        abilities: [
            ability('devotion-phantom-dutiful-retaliation', 'initial', 'Dutiful Retaliation', 'Rappresaglia Doverosa', 'reaction', undefined,
                'Trigger: an enemy within 15 ft of you hits you with a Strike and damages you (the eidolon must be within 15 ft of you). The eidolon makes a melee unarmed Strike against the enemy, even if it is not within its reach.',
                'Innesco: un nemico entro 4,5 m da te ti colpisce con un Colpo e ti infligge danni (l\'eidolon deve essere entro 4,5 m da te). L\'eidolon effettua un Colpo senz\'armi in mischia contro il nemico, anche se non è alla sua portata.'),
            ability('devotion-phantom-steadfast-devotion', 'symbiosis', 'Steadfast Devotion', 'Devozione Incrollabile', 'passive', undefined,
                '+2 circumstance bonus to the eidolon\'s saves against mental effects; a success against such an effect becomes a critical success (and, with shared resolve, a critical failure becomes a failure).',
                'Bonus di circostanza di +2 ai tiri salvezza dell\'eidolon contro effetti mentali; un successo contro tali effetti diventa un successo critico (e, con risolutezza condivisa, un fallimento critico diventa un fallimento).'),
            ability('devotion-phantom-devotion-aura', 'transcendence', 'Devotion Aura', 'Aura di Devozione', 'passive', undefined,
                'A 20 ft aura: when an ally of the eidolon (you included) in it takes damage, you can reduce the damage by 6 and you lose Hit Points equal to half the damage prevented (rounded down).',
                'Un\'aura di 6 m: quando un alleato dell\'eidolon (te compreso) al suo interno subisce danni, puoi ridurli di 6 e perdi Punti Ferita pari alla metà dei danni prevenuti (arrotondata per difetto).'),
        ],
    }),
    template({
        id: 'dragon',
        name: 'Dragon',
        nameIt: 'Drago',
        fixedAttributes: { con: 1, int: 1, wis: 0, cha: 1 },
        tradition: '',
        skills: ['Intimidation'],
        senses: ['darkvision'],
        attacks: [primary('Claw', 'Artiglio', 'slashing'), secondary('Jaws', 'Fauci', 'piercing')],
        abilities: [
            ability('dragon-dragon-breath', 'initial', 'Dragon Breath (Eidolon)', 'Soffio del Drago (Eidolon)', 'action', 2,
                'The eidolon exhales energy in the line (60 ft) or cone (30 ft) you chose: damage to everyone in the area (d6s equal to half your level rounded up), basic Reflex save against your spell DC. It can\'t use it again for 1d4 rounds.',
                'L\'eidolon esala energia nella linea (18 m) o nel cono (9 m) scelti: danni a tutti nell\'area (d6 pari a metà del tuo livello arrotondata per eccesso), tiro salvezza base su Riflessi contro la tua CD degli incantesimi. Non può riusarlo per 1d4 round.'),
            ability('dragon-draconic-frenzy', 'symbiosis', 'Draconic Frenzy', 'Frenesia Draconica', 'action', 2,
                'The eidolon makes one Strike with its primary unarmed attack and two with its secondary (in any order). If any of them is a critical hit, it recovers the use of Dragon Breath.',
                'L\'eidolon effettua un Colpo con il suo attacco senz\'armi primario e due con il secondario (in qualsiasi ordine). Se uno di essi è un colpo critico, recupera l\'uso del Soffio del Drago.'),
            ability('dragon-empower-breath', 'transcendence', 'Empower Breath', 'Soffio Potenziato', 'free', undefined,
                'Frequency once per minute. If the eidolon\'s next action is Dragon Breath, both its damage dice and its area are doubled.',
                'Frequenza una volta al minuto. Se la prossima azione dell\'eidolon è il Soffio del Drago, sia i suoi dadi di danno sia la sua area sono raddoppiati.'),
        ],
    }),
    template({
        id: 'elemental',
        name: 'Elemental',
        nameIt: 'Elementale',
        fixedAttributes: { con: 3, int: -1, wis: 1, cha: 0 },
        dexArray: { str: 1, dex: 4, con: 3, int: 0, wis: 1, cha: 0 },
        tradition: 'primal',
        skills: ['Nature', 'Survival'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Tendril', 'Tentacolo', 'bludgeoning')],
        abilities: [
            ability('elemental-core', 'initial', 'Elemental Core', 'Nucleo Elementale', 'passive', undefined,
                '+2 circumstance bonus to saves against poison, sleep and paralysis; flat check to end persistent bleed DC 10 (5 with aid). Choose air, earth, fire, metal, water or wood: the eidolon and its unarmed attacks gain that trait plus an element benefit (air: jumps twice as far and no fall damage; earth: +2 to Fort/Reflex DC vs Shove/Trip; fire: resistance fire half level, weakness cold/water, +1 fire damage; metal: one attack gains versatile; water: amphibious, land Speed 15 and swim 25; wood: regains double your level HP when you Refocus).',
                'Bonus di circostanza di +2 ai tiri salvezza contro veleno, sonno e paralisi; la prova semplice per far cessare il sanguinamento persistente è CD 10 (5 con aiuto). Scegli aria, terra, fuoco, metallo, acqua o legno: l\'eidolon e i suoi attacchi senz\'armi ottengono quel tratto più un beneficio dell\'elemento (aria: salta il doppio e niente danni da caduta; terra: +2 alle CD su Tempra/Riflessi contro Spingere/Sbilanciare; fuoco: resistenza fuoco pari a metà livello, debolezza freddo/acqua, +1 danno da fuoco; metallo: un attacco ottiene versatile; acqua: anfibio, Velocità sul terreno 4,5 m e nuoto 7,5 m; legno: recupera PF pari al doppio del tuo livello quando ti Rifocalizzi).'),
            ability('elemental-burst', 'symbiosis', 'Elemental Burst', 'Scoppio Elementale', 'action', 2,
                'Frequency once per 10 minutes. The eidolon loses HP equal to your level and hurls elemental matter: a 20 ft burst within 60 ft, damage d6s equal to your level - 1 (minimum 6), basic Reflex save against your spell DC. Fire for a fire elemental, otherwise the damage type of its primary unarmed attack.',
                'Frequenza una volta ogni 10 minuti. L\'eidolon perde PF pari al tuo livello e scaglia materia elementale: esplosione di 6 m entro 18 m, danni d6 pari al tuo livello - 1 (minimo 6), tiro salvezza base su Riflessi contro la tua CD degli incantesimi. Fuoco per un elementale del fuoco, altrimenti il tipo di danno del suo attacco senz\'armi primario.'),
            ability('elemental-maelstrom', 'transcendence', 'Elemental Maelstrom', 'Vortice Elementale', 'action', 3,
                'The eidolon Strides and, during the movement, Strikes each enemy within its reach once (all count for the multiple attack penalty, which increases only after all of them). It can Climb, Fly or Swim instead of Stride.',
                'L\'eidolon Avanza e, durante il movimento, Colpisce una volta ogni nemico nella sua portata (contano tutti per la penalità di attacchi multipli, che aumenta solo dopo tutti). Può Scalare, Volare o Nuotare invece di Avanzare.'),
        ],
    }),
    template({
        id: 'fey',
        sizes: SMALL_OR_MEDIUM,
        name: 'Fey',
        nameIt: 'Fatato',
        fixedAttributes: { con: 0, int: 1, wis: -1, cha: 3 },
        tradition: 'primal',
        skills: ['Deception', 'Nature'],
        senses: ['low-light vision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Wing', 'Ala', 'bludgeoning')],
        abilities: [
            ability('fey-fey-gift-spells', 'initial', 'Fey Gift Spells', 'Incantesimi Dono Fatato', 'passive', undefined,
                'Your repertoire can include primal spells plus spells with the illusion or mental traits from the arcane list (you remain a primal caster). The eidolon gains Magical Understudy (and may pick fey gift cantrips).',
                'Il tuo repertorio può includere incantesimi primevi più incantesimi con i tratti illusione o mentale della lista arcana (resti un incantatore primevo). L\'eidolon ottiene Allievo Magico (e può scegliere trucchetti dono fatato).'),
            ability('fey-fey-mischief', 'symbiosis', 'Fey Mischief', 'Malizia Fatata', 'passive', undefined,
                'The eidolon gains Magical Adept and can pick fey gift spells as well as primal spells.',
                'L\'eidolon ottiene Adepto Magico e può scegliere incantesimi dono fatato oltre a quelli primevi.'),
            ability('fey-fey-chicanery', 'transcendence', 'Fey Chicanery', 'Raggiro Fatato', 'passive', undefined,
                'During daily preparations the eidolon can cast a contingency spell (4th-rank spell from the primal or fey gift list, common or otherwise available to you).',
                'Durante i preparativi giornalieri l\'eidolon può lanciare un incantesimo contingenza (incantesimo di 4º grado della lista primeva o dono fatato, comune o a te accessibile).'),
        ],
    }),
    template({
        id: 'ooze',
        name: 'Ooze',
        nameIt: 'Melma',
        // Impossible Magic lists the ooze eidolon as arcane (the Foundry rule element says occult by mistake)
        fixedAttributes: { con: 3, int: -1, wis: 1, cha: 0 },
        speed: { land: 20 },
        tradition: 'arcane',
        skills: ['Arcana', 'Athletics'],
        senses: ['motion sense (precise) 60 ft', 'no vision'],
        attacks: [primary('Pseudopod', 'Pseudopodo', 'bludgeoning'), secondary('Pseudopod', 'Pseudopodo', 'bludgeoning')],
        abilities: [
            ability('ooze-ooze-physiology', 'initial', 'Ooze Physiology', 'Fisiologia della Melma', 'passive', undefined,
                'The eidolon gains resistance equal to half your level (minimum 1) to acid, critical hits and precision damage, and a +2 circumstance bonus to saves against mental effects. The flat check to end persistent bleed is DC 10 (5 with aid).',
                'L\'eidolon ottiene resistenza pari a metà del tuo livello (minimo 1) ad acido, colpi critici e danni di precisione, e un bonus di circostanza di +2 ai tiri salvezza contro effetti mentali. La prova semplice per far cessare il sanguinamento persistente è CD 10 (5 con aiuto).'),
            ability('ooze-stretching-pseudopods', 'symbiosis', 'Stretching Pseudopods', 'Pseudopodi Estensibili', 'passive', undefined,
                'All the eidolon\'s melee unarmed attacks gain the reach trait.',
                'Tutti gli attacchi senz\'armi in mischia dell\'eidolon ottengono il tratto portata.'),
            ability('ooze-flowing-engulf', 'transcendence', 'Flowing Engulf', 'Inglobare Fluente', 'action', 3,
                'The eidolon Strides up to double its Speed and can move through creatures\' spaces; creatures of its size or smaller it passes through are engulfed (grabbed and slowed) unless they succeed at a Reflex save against your spell DC.',
                'L\'eidolon Avanza fino al doppio della sua Velocità e può attraversare gli spazi delle creature; le creature della sua taglia o più piccole attraversate sono inglobate (Afferrate e Rallentate) a meno che riescano in un tiro salvezza su Riflessi contro la tua CD degli incantesimi.'),
        ],
    }),
    template({
        id: 'plant',
        name: 'Plant',
        nameIt: 'Vegetale',
        fixedAttributes: { con: 3, int: -1, wis: 1, cha: 0 },
        tradition: 'primal',
        skills: ['Nature', 'Survival'],
        senses: ['low-light vision'],
        attacks: [primary('Branch', 'Ramo', 'bludgeoning'), secondary('Vine', 'Liana', 'bludgeoning')],
        abilities: [
            ability('plant-tendril-strike', 'initial', 'Tendril Strike', 'Colpo Tentacolare', 'action', 1,
                'The eidolon makes a melee unarmed Strike with +5 ft reach for that Strike. If the attack has disarm, shove or trip, it can use that action instead of the Strike.',
                'L\'eidolon effettua un Colpo senz\'armi in mischia con portata +1,5 m per quel Colpo. Se l\'attacco ha il tratto disarmare, spingere o sbilanciare, può usare la relativa azione al posto del Colpo.'),
            ability('plant-growing-vines', 'symbiosis', 'Growing Vines', 'Rampicanti Crescenti', 'passive', undefined,
                'All the eidolon\'s melee unarmed attacks gain the reach trait.',
                'Tutti gli attacchi senz\'armi in mischia dell\'eidolon ottengono il tratto portata.'),
            ability('plant-field-of-roots', 'transcendence', 'Field of Roots', 'Campo di Radici', 'action', 2,
                'All enemies within the eidolon\'s reach take damage equal to its most damaging Strike (Reflex save against your spell DC); afterwards the eidolon is immobilized until it takes an Interact action to detach.',
                'Tutti i nemici alla portata dell\'eidolon subiscono danni pari al suo Colpo più dannoso (tiro salvezza su Riflessi contro la tua CD degli incantesimi); poi l\'eidolon è Immobilizzato finché non compie un\'azione Interagire per staccarsi.'),
        ],
    }),
    template({
        id: 'psychopomp',
        name: 'Psychopomp',
        nameIt: 'Psicopompo',
        fixedAttributes: { con: 3, int: 0, wis: 1, cha: -1 },
        tradition: 'divine',
        skills: ['Intimidation', 'Religion'],
        senses: ['darkvision'],
        attacks: [primary('Fist', 'Pugno', 'bludgeoning'), secondary('Claw', 'Artiglio', 'slashing')],
        abilities: [
            ability('psychopomp-spirit-touch', 'initial', 'Spirit Touch', 'Tocco Spirituale', 'passive', undefined,
                'The eidolon\'s unarmed Strikes affect incorporeal creatures as if etched with ghost touch and deal 1 extra void damage to living creatures and 1 extra vitality damage to undead.',
                'I Colpi senz\'armi dell\'eidolon influenzano le creature incorporee come se avessero una runa tocco spettrale e infliggono 1 danno extra da vuoto alle creature viventi e 1 danno extra da vitalità ai non morti.'),
            ability('psychopomp-hidden-watcher', 'symbiosis', 'Hidden Watcher', 'Osservatore Nascosto', 'passive', undefined,
                'Once per hour the eidolon can cast invisibility as a divine innate spell on you, itself or both (if both, it ends for both when either takes a hostile action).',
                'Una volta all\'ora l\'eidolon può lanciare invisibilità come incantesimo innato divino su di te, su sé stesso o su entrambi (se su entrambi, termina per entrambi quando uno compie un\'azione ostile).'),
            ability('psychopomp-spirit-taker', 'transcendence', 'Spirit Taker', 'Cattura Spiriti', 'passive', undefined,
                'The eidolon sees incorporeal creatures inside solid objects and Strikes them without penalty, can target projected or possessing consciousnesses, sends undead it destroys to the Boneyard, and gains temporary HP equal to your level for 1 minute when it destroys an undead.',
                'L\'eidolon vede le creature incorporee dentro oggetti solidi e le Colpisce senza penalità, può bersagliare coscienze proiettate o possessori, invia i non morti che distrugge al Cimitero e ottiene PF temporanei pari al tuo livello per 1 minuto quando distrugge un non morto.'),
        ],
    }),
    template({
        id: 'swarm',
        name: 'Swarm',
        nameIt: 'Sciame',
        // Brazen Swarm (Str key); Slinking Swarm (Dex key) below
        fixedAttributes: { con: 3, int: 0, wis: 0, cha: 0 },
        dexArray: { str: 2, dex: 4, con: 3, int: 0, wis: 1, cha: -1 },
        tradition: 'primal',
        skills: ['Nature', 'Survival'],
        senses: ['low-light vision'],
        attacks: [primary('Claws', 'Artigli', 'slashing'), secondary('Beaks', 'Becchi', 'piercing')],
        abilities: [
            ability('swarm-swarm-form', 'initial', 'Swarm Form', 'Forma di Sciame', 'passive', undefined,
                'Immune to grabbed, prone and restrained; fits through tight spaces as a Tiny creature; weakness to area damage equal to its level. Condensed form (Medium, reach 5 ft, can Strike, can use Haunting Visage) or dispersed form (Large, reach 0 ft, no Strikes, shares spaces, can use Swarming Assault); switching is a single action.',
                'Immune a Afferrato, Prono e Trattenuto; passa in spazi stretti come una creatura Minuscola; debolezza ai danni ad area pari al suo livello. Forma condensata (Media, portata 1,5 m, può Colpire, può usare Aspetto Spettrale) o dispersa (Grande, portata 0 m, niente Colpi, condivide gli spazi, può usare Assalto dello Sciame); cambiare forma è un\'azione singola.'),
            ability('swarm-sudden-shift', 'symbiosis', 'Sudden Shift', 'Cambio Improvviso', 'passive', undefined,
                'Once per round the eidolon can change form as a free action. It also gains the Redistribute reaction (once per 10 minutes: an enemy critical hit against it becomes a hit and it switches form).',
                'Una volta per round l\'eidolon può cambiare forma come azione gratuita. Ottiene anche la reazione Ridistribuire (una volta ogni 10 minuti: un colpo critico nemico contro di lui diventa un colpo normale e cambia forma).'),
            ability('swarm-sickening-form', 'transcendence', 'Sickening Form', 'Forma Nauseante', 'passive', undefined,
                'While dispersed, the spaces it occupies are difficult terrain for other creatures. It gains Sickening Assault (free, once per minute: its next Swarming Assault has doubled dice and sickens creatures that fail the save).',
                'Mentre è disperso, gli spazi che occupa sono terreno difficile per le altre creature. Ottiene Assalto Nauseante (gratuita, una volta al minuto: il suo prossimo Assalto dello Sciame ha i dadi raddoppiati e rende Malate le creature che falliscono il tiro salvezza).'),
        ],
    }),
    template({
        id: 'undead',
        sizes: SMALL_OR_MEDIUM,
        name: 'Undead',
        nameIt: 'Non morto',
        fixedAttributes: { con: 3, int: -1, wis: 1, cha: 0 },
        tradition: 'divine',
        skills: ['Intimidation', 'Religion'],
        senses: ['darkvision'],
        attacks: [primary('Claw', 'Artiglio', 'slashing'), secondary('Jaws', 'Fauci', 'piercing')],
        abilities: [
            ability('undead-void-essence', 'initial', 'Void Essence', 'Essenza del Vuoto', 'passive', undefined,
                'The eidolon is living but has void healing (healed by void, harmed by vitality) and a +2 circumstance bonus to saves against death effects, disease, poison and non-damaging effects that target only undead. The flat check to end persistent bleed is DC 10 (5 with aid).',
                'L\'eidolon è vivente ma ha guarigione del vuoto (curato dal vuoto, ferito dalla vitalità) e un bonus di circostanza di +2 ai tiri salvezza contro effetti di morte, malattie, veleni ed effetti senza danni che bersagliano solo i non morti. La prova semplice per far cessare il sanguinamento persistente è CD 10 (5 con aiuto).'),
            ability('undead-drain-life', 'symbiosis', 'Drain Life', 'Prosciugare la Vita', 'action', 2,
                'The eidolon Strikes a living enemy; if it hits and deals damage, the target makes a Fortitude save against your spell DC (one degree worse on a critical hit). Success: extra void damage equal to half your level. Failure: also drained 1 and the eidolon gains temporary HP equal to the enemy\'s level for 1 minute (double and drained 2 on a critical failure).',
                'L\'eidolon Colpisce un nemico vivente; se colpisce e infligge danni, il bersaglio effettua un tiro salvezza su Tempra contro la tua CD degli incantesimi (un grado peggiore con colpo critico). Successo: danni da vuoto extra pari a metà del tuo livello. Fallimento: anche Risucchiato 1 e l\'eidolon ottiene PF temporanei pari al livello del nemico per 1 minuto (doppi e Risucchiato 2 con fallimento critico).'),
            ability('undead-rejuvenation', 'transcendence', 'Rejuvenation', 'Rigenerazione', 'passive', undefined,
                'The first time each day your turn begins while you are dying, you regain Hit Points equal to three times your level and wake up (wounded increases as normal); you can Manifest your eidolon as a free action.',
                'La prima volta ogni giorno che il tuo turno inizia mentre sei Morente, recuperi Punti Ferita pari a tre volte il tuo livello e ti risvegli (Ferito aumenta normalmente); puoi Manifestare l\'eidolon come azione gratuita.'),
        ],
    }),
];
