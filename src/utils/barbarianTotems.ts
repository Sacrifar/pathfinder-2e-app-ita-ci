/**
 * Barbarian instincts: descriptive data for the modal (Player Core 2 / Foundry class features, summarised in our own words).
 * The old "totem" abilities of this file (level 6/10 totem powers, breath weapon, spirit protection, concentrate/manipulate
 * restrictions) were not Pathfinder 2e rules and have been removed. Numbers (rage damage, resistances) live in
 * barbarianRage.ts / barbarianRagingResistance.ts. Italian text is unofficial.
 */

import type { Character } from '@/types/character';
import { getRageInstinct, type RageInstinct } from './barbarianRage';

export interface InstinctInfo {
    /** Same key as getRageInstinct() */
    id: RageInstinct;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    /** Instinct ability (1st level) */
    ability: string;
    abilityIt: string;
    /** Raging Resistance (9th level) */
    resistance: string;
    resistanceIt: string;
    /** Anathema / limits worth remembering */
    restrictions?: string[];
    restrictionsIt?: string[];
}

export const INSTINCTS: InstinctInfo[] = [
    {
        id: 'animal', name: 'Animal Instinct', nameIt: 'Istinto Animale',
        description: 'Your rage is bestial; you take on the form of a chosen animal.',
        descriptionIt: 'La tua furia è bestiale: assumi i tratti di un animale a tua scelta.',
        ability: 'Bestial Rage: while raging you gain the unarmed attacks of your animal (brawling group) and cannot use weapons. Rage gains the morph and primal traits.',
        abilityIt: 'Furia Bestiale: mentre sei in furia ottieni gli attacchi disarmati del tuo animale (gruppo rissa) e non puoi usare armi. Furia ottiene i tratti Morfosi e Primevo.',
        resistance: 'Piercing and slashing.', resistanceIt: 'Perforante e tagliente.',
        restrictions: ['Cannot use weapons while raging'], restrictionsIt: ['Non puoi usare armi mentre sei in furia'],
    },
    {
        id: 'bloodrager', name: 'Bloodrager', nameIt: 'Sangue Furioso',
        description: 'You fuel your rage with the magical blood of supernatural creatures (requires Bloodrager Dedication as 2nd-level class feat).',
        descriptionIt: 'Alimenti la furia con il sangue magico di creature soprannaturali (richiede Dedizione del Furiasangue come talento di classe di 2° livello).',
        ability: 'Blood Rage: physical attacks deal persistent bleed damage equal to half the Rage damage; spell attacks apply the Rage damage.',
        abilityIt: 'Furia di Sangue: gli attacchi fisici infliggono sanguinamento persistente pari alla metà del danno da Furia; gli attacchi con incantesimo applicano il danno da Furia.',
        resistance: 'Slashing, bleed, and damage from the creature whose blood you last harvested.',
        resistanceIt: 'Tagliente, sanguinamento e danni della creatura di cui hai raccolto per ultima il sangue.',
    },
    {
        id: 'decay', name: 'Decay Instinct', nameIt: 'Istinto del Decadimento',
        description: 'Your rage is tied to rot and the growth that follows it.',
        descriptionIt: 'La tua furia è legata alla putrefazione e alla crescita che ne segue.',
        ability: 'Rotting Rage: when you Rage you may raise Rage damage from 2 to 6 as poison damage, taking 1 damage at the end of each of your turns (5/10 at 7th/15th level with specialization).',
        abilityIt: 'Furia Marcescente: quando entri in furia puoi portare il danno da Furia da 2 a 6 come danno da veleno, subendo 1 danno alla fine di ogni tuo turno (5/10 al 7°/15° livello con la specializzazione).',
        resistance: 'Poison and damage from fungus creatures.', resistanceIt: 'Veleno e danni delle creature fungo.',
        restrictions: ['Anathema: preventing decomposition or destroying natural fungi'], restrictionsIt: ['Anatema: impedire la decomposizione o distruggere funghi in natura'],
    },
    {
        id: 'dragon', name: 'Dragon Instinct', nameIt: 'Istinto del Drago',
        description: 'You channel the fury of a dragon of your chosen type.',
        descriptionIt: 'Incanali la furia di un drago del tipo scelto.',
        ability: 'Draconic Rage: when you Rage you may raise Rage damage from 2 to 4 and change its type to your dragon\'s breath damage type.',
        abilityIt: 'Furia Draconica: quando entri in furia puoi portare il danno da Furia da 2 a 4 e cambiarne il tipo in quello del soffio del tuo drago.',
        resistance: 'Piercing and the damage type of your dragon\'s breath.', resistanceIt: 'Perforante e il tipo di danno del soffio del tuo drago.',
    },
    {
        id: 'elemental', name: 'Elemental Instinct', nameIt: 'Istinto Elementale',
        description: 'You channel an element and its plane.',
        descriptionIt: 'Incanali un elemento e il suo piano.',
        ability: 'Elemental Rage: while raging you are concealed against ranged attacks (not usable to Hide or Sneak) and Rage damage becomes 4 of the damage type you chose for your element.',
        abilityIt: 'Furia Elementale: mentre sei in Furia sei Occultato contro gli attacchi a distanza (non puoi sfruttarlo per Nasconderti o Muoverti Furtivamente) e il danno da Furia diventa 4 del tipo scelto per il tuo elemento.',
        resistance: 'Damage from elementals of your element, creatures made of it and attacks, spells and abilities with its trait.',
        resistanceIt: 'Danni dagli elementali del tuo elemento, dalle creature fatte di esso e da attacchi, incantesimi e capacità con il suo tratto.',
        restrictions: ['Anathema: disrespecting elemental creatures or despoiling the element\'s plane'], restrictionsIt: ['Anatema: mancare di rispetto alle creature elementali o saccheggiare il piano dell\'elemento'],
    },
    {
        id: 'fury', name: 'Fury Instinct', nameIt: 'Istinto della Furia',
        description: 'Your rage is a pure, personal well of fury.',
        descriptionIt: 'La tua furia è una fonte pura e personale.',
        ability: 'Unstoppable Frenzy: Rage damage becomes 3 and you gain a bonus 1st-level barbarian feat.',
        abilityIt: 'Frenesia Inarrestabile: il danno da Furia diventa 3 e ottieni un talento da barbaro di 1° livello bonus.',
        resistance: 'Physical weapon damage (not other physical damage).', resistanceIt: 'Danno fisico delle armi (non altro danno fisico).',
    },
    {
        id: 'giant', name: 'Giant Instinct', nameIt: 'Istinto del Gigante',
        description: 'You rage with the strength of giants.',
        descriptionIt: 'Fai furia con la forza dei giganti.',
        ability: 'Titan Mauler: you can use a weapon built for a creature one size larger; wielding it raises Rage damage to 6 but you are Clumsy 1.',
        abilityIt: 'Massacratore Titanico: puoi usare un\'arma costruita per una creatura di una taglia più grande; impugnarla porta il danno da Furia a 6 ma sei Maldestro 1.',
        resistance: 'Bludgeoning and your choice of cold, electricity or fire.', resistanceIt: 'Contundente e, a scelta, freddo, elettricità o fuoco.',
    },
    {
        id: 'ligneous', name: 'Ligneous Instinct', nameIt: 'Istinto Ligneo',
        description: 'Your rage grows like bark and branches from the natural world.',
        descriptionIt: 'La tua furia cresce come corteccia e rami dal mondo naturale.',
        ability: 'Wooden Rage: while raging you may raise Rage damage from 2 to 6, reducing your Speed by 10 feet.',
        abilityIt: 'Furia Lignea: mentre sei in furia puoi portare il danno da Furia da 2 a 6, riducendo la tua Velocità di 3 m.',
        resistance: 'Piercing and slashing, but weakness to fire 3 + Con.', resistanceIt: 'Perforante e tagliente, ma debolezza al fuoco 3 + Cos.',
        restrictions: ['Anathema: despoiling nature or needlessly killing plants'], restrictionsIt: ['Anatema: devastare la natura o uccidere piante senza necessità'],
    },
    {
        id: 'spirit', name: 'Spirit Instinct', nameIt: 'Istinto dello Spirito',
        description: 'Your rage is a spiritual possession.',
        descriptionIt: 'La tua furia è una possessione spirituale.',
        ability: 'Spirit Rage: each Rage you may raise Rage damage from 2 to 3 as spirit damage; your weapon or unarmed attack then gains ghost touch.',
        abilityIt: 'Furia Spirituale: a ogni Furia puoi portare il danno da Furia da 2 a 3 come danno spirituale; la tua arma o il tuo attacco disarmato ottiene allora Tocco Fantasma.',
        resistance: 'Void and damage from undead creatures.', resistanceIt: 'Vuoto e danni delle creature non morte.',
    },
    {
        id: 'superstition', name: 'Superstition Instinct', nameIt: 'Istinto della Superstizione',
        description: 'A deep distrust of magic drives your rage.',
        descriptionIt: 'Una profonda diffidenza verso la magia alimenta la tua furia.',
        ability: 'Superstitious Resilience: +2 status bonus to saves against magic while raging; Rage damage becomes 3 (4 against a creature you saw cast a spell in the last hour); you regain HP equal to the Rage temporary HP once per 10 minutes.',
        abilityIt: 'Resilienza Superstiziosa: bonus di status +2 ai TS contro la magia mentre sei in furia; il danno da Furia diventa 3 (4 contro una creatura che hai visto lanciare un incantesimo nell\'ultima ora); recuperi PF pari ai PF temporanei della Furia una volta ogni 10 minuti.',
        resistance: 'Damage from spells of two chosen magical traditions.', resistanceIt: 'Danni da incantesimi di due tradizioni magiche scelte.',
        restrictions: ['Anathema: learning or casting spells, or using items that Cast a Spell'], restrictionsIt: ['Anatema: imparare o lanciare incantesimi, o usare oggetti che Lanciano un Incantesimo'],
    },
];

export function getAllInstincts(): InstinctInfo[] {
    return INSTINCTS;
}

export function getInstinctInfo(id: RageInstinct | null): InstinctInfo | null {
    return id ? INSTINCTS.find(i => i.id === id) ?? null : null;
}

/** Restrictions of the character's instinct (anathema, no weapons...) */
export function getInstinctRestrictions(character: Character): { restrictions: string[]; restrictionsIt: string[] } {
    const info = getInstinctInfo(getRageInstinct(character, 'choice'));
    return { restrictions: info?.restrictions ?? [], restrictionsIt: info?.restrictionsIt ?? [] };
}
