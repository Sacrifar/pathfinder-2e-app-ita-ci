/**
 * Class Specializations Data
 * Contains all class specialization options (Muses, Doctrines, Instincts, etc.)
 */

import { getCustomSpecials, getCustomSpecialById, isCustomId } from '../utils/customPack';
import { CUSTOM_SPECIAL_SUBCLASS_TYPES } from '../types/customPack';
import { getCustomSpecializationOptions } from './customPackLoaded';
import { getClasses, cleanDescriptionForDisplay } from './pf2e-loader';
import { fixKnownClassFeatureDescription } from './errataSystem';
import { WITCH_PATRONS } from '../utils/witchPatron';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from './classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from '../utils/formatDistance';
import { getClassFeatureNameIt } from './classFeatureNamesIt';

// Import specialization JSON files from pf2e data
import bomberData from './pf2e/class-features/bomber.json';
import chirurgeonData from './pf2e/class-features/chirurgeon.json';
import mutagenistData from './pf2e/class-features/mutagenist.json';
import toxicologistData from './pf2e/class-features/toxicologist.json';

import distantGraspData from './pf2e/class-features/the-distant-grasp.json';
import infiniteEyeData from './pf2e/class-features/the-infinite-eye.json';
import oscillatingWaveData from './pf2e/class-features/the-oscillating-wave.json';
import silentWhisperData from './pf2e/class-features/the-silent-whisper.json';
import tangibleDreamData from './pf2e/class-features/the-tangible-dream.json';
import unboundStepData from './pf2e/class-features/the-unbound-step.json';

import battledancerData from './pf2e/class-features/battledancer.json';
import braggartData from './pf2e/class-features/braggart.json';
import fencerData from './pf2e/class-features/fencer.json';
import gymnastData from './pf2e/class-features/gymnast.json';
import rascalData from './pf2e/class-features/rascal.json';
import witData from './pf2e/class-features/wit.json';

import justiceData from './pf2e/class-features/justice.json';
import liberationData from './pf2e/class-features/liberation.json';
import redemptionData from './pf2e/class-features/redemption.json';
import desecrationData from './pf2e/class-features/desecration.json';
import obedienceData from './pf2e/class-features/obedience.json';
import grandeurData from './pf2e/class-features/grandeur.json';
import iniquityData from './pf2e/class-features/iniquity.json';

import airGateData from './pf2e/class-features/air-gate.json';
import earthGateData from './pf2e/class-features/earth-gate.json';
import fireGateData from './pf2e/class-features/fire-gate.json';
import metalGateData from './pf2e/class-features/metal-gate.json';
import waterGateData from './pf2e/class-features/water-gate.json';
import woodGateData from './pf2e/class-features/wood-gate.json';

import armorInnovationData from './pf2e/class-features/armor-innovation.json';
import constructInnovationData from './pf2e/class-features/construct-innovation.json';
import weaponInnovationData from './pf2e/class-features/weapon-innovation.json';
import lightMortarInnovationData from './pf2e/class-features/light-mortar-innovation.json';

import amuletData from './pf2e/class-features/thaumaturge/amulet.json';
import bellData from './pf2e/class-features/bell.json';
import censerData from './pf2e/class-features/thaumaturge/censer.json';
import chaliceData from './pf2e/class-features/chalice.json';
import lanternData from './pf2e/class-features/lantern.json';
import mirrorData from './pf2e/class-features/mirror.json';
import regaliaData from './pf2e/class-features/regalia.json';
import tomeData from './pf2e/class-features/tome.json';
import shieldData from './pf2e/class-features/shield.json';
import wandData from './pf2e/class-features/wand.json';
import weaponData from './pf2e/class-features/weapon.json';

import _arcaneSchoolData from './pf2e/class-features/arcane-school.json';
import elementalSchoolData from './pf2e/class-features/elemental-school.json';
import schoolOfArsGrammaticaData from './pf2e/class-features/wizard/school-of-ars-grammatica.json';
import schoolOfBattleMagicData from './pf2e/class-features/wizard/school-of-battle-magic.json';
import schoolOfCivicWizardryData from './pf2e/class-features/wizard/school-of-civic-wizardry.json';
import schoolOfGatesData from './pf2e/class-features/wizard/school-of-gates.json';
import schoolOfKalistradeData from './pf2e/class-features/wizard/school-of-kalistrade.json';
import schoolOfMagicalTechnologiesData from './pf2e/class-features/wizard/school-of-magical-technologies.json';
import schoolOfMentalismData from './pf2e/class-features/wizard/school-of-mentalism.json';
import schoolOfProteanFormData from './pf2e/class-features/wizard/school-of-protean-form.json';
import schoolOfRedMantisMagicData from './pf2e/class-features/red-mantis-magic-school.json';
import schoolOfRootedWisdomData from './pf2e/class-features/wizard/school-of-rooted-wisdom.json';
import schoolOfTheBoundaryData from './pf2e/class-features/wizard/school-of-the-boundary.json';
import schoolOfTheReclamationData from './pf2e/class-features/wizard/school-of-the-reclamation.json';
import schoolOfUnifiedMagicalTheoryData from './pf2e/class-features/wizard/school-of-unified-magical-theory.json';

import _arcaneThesisData from './pf2e/class-features/arcane-thesis.json';
import experimentalSpellshapingData from './pf2e/class-features/experimental-spellshaping.json';
import improvedFamiliarAttunementData from './pf2e/class-features/improved-familiar-attunement.json';
import spellBlendingData from './pf2e/class-features/spell-blending.json';
import spellSubstitutionData from './pf2e/class-features/spell-substitution.json';
import staffNexusData from './pf2e/class-features/staff-nexus.json';

import aberrantEidolonData from './pf2e/class-features/summoner/aberrant-eidolon.json';
import oozeEidolonData from './pf2e/class-features/summoner/ooze-eidolon.json';
import swarmEidolonData from './pf2e/class-features/summoner/swarm-eidolon.json';
import angelEidolonData from './pf2e/class-features/summoner/angel-eidolon.json';
import angerPhantomEidolonData from './pf2e/class-features/summoner/anger-phantom-eidolon.json';
import beastEidolonData from './pf2e/class-features/summoner/beast-eidolon.json';
import constructEidolonData from './pf2e/class-features/summoner/construct-eidolon.json';
import demonEidolonData from './pf2e/class-features/summoner/demon-eidolon.json';
import devotionPhantomEidolonData from './pf2e/class-features/summoner/devotion-phantom-eidolon.json';
import dragonEidolonData from './pf2e/class-features/summoner/dragon-eidolon.json';
import elementalEidolonData from './pf2e/class-features/summoner/elemental-eidolon.json';
import feyEidolonData from './pf2e/class-features/summoner/fey-eidolon.json';
import plantEidolonData from './pf2e/class-features/summoner/plant-eidolon.json';
import psychopompEidolonData from './pf2e/class-features/summoner/psychopomp-eidolon.json';
import undeadEidolonData from './pf2e/class-features/summoner/undead-eidolon.json';

import necroPuppeteerData from './pf2e/class-features/necromancer/puppeteer.json';
import necroReaperData from './pf2e/class-features/necromancer/reaper.json';
import necroBloodData from './pf2e/class-features/necromancer/blood.json';
import necroBoneData from './pf2e/class-features/necromancer/bone.json';
import necroFleshData from './pf2e/class-features/necromancer/flesh.json';
import necroSpiritData from './pf2e/class-features/necromancer/spirit.json';
import liturgistData from './pf2e/class-features/liturgist.json';
import mediumData from './pf2e/class-features/medium.json';
import seerData from './pf2e/class-features/seer.json';
import shamanData from './pf2e/class-features/shaman.json';

/**
 * Convert Foundry VTT feat data to ClassSpecialization format
 */
// Italian names for Foundry-derived specializations (arcane schools); the Foundry data has none
const FOUNDRY_SPEC_NAMES_IT: Record<string, string> = {
    // Menti Coscienti dello Psichico (stessi nomi di psychicConsciousMind.ts)
    'The Distant Grasp': 'L\'Afferrare a Distanza',
    'The Infinite Eye': 'L\'Occhio Infinito',
    'The Oscillating Wave': 'L\'Onda Oscillante',
    'The Silent Whisper': 'Il Sussurro Silenzioso',
    'The Tangible Dream': 'Il Sogno Tangibile',
    'The Unbound Step': 'Il Passo Disancorato',
    'Aberrant Eidolon': 'Eidolon Aberrante',
    'Angel Eidolon': 'Eidolon Angelo',
    'Anger Phantom Eidolon': 'Eidolon Fantasma dell\'Ira',
    'Beast Eidolon': 'Eidolon Bestia',
    'Construct Eidolon': 'Eidolon Costrutto',
    'Demon Eidolon': 'Eidolon Demone',
    'Devotion Phantom Eidolon': 'Eidolon Fantasma della Devozione',
    'Dragon Eidolon': 'Eidolon Drago',
    'Elemental Eidolon': 'Eidolon Elementale',
    'Fey Eidolon': 'Eidolon Fatato',
    'Ooze Eidolon': 'Eidolon Melma',
    'Plant Eidolon': 'Eidolon Vegetale',
    'Psychopomp Eidolon': 'Eidolon Psicopompo',
    'Swarm Eidolon': 'Eidolon Sciame',
    'Undead Eidolon': 'Eidolon Non Morto',
    'Elemental School': 'Scuola Elementale',
    'School of Ars Grammatica': 'Scuola dell\'Ars Grammatica',
    'School of Battle Magic': 'Scuola della Magia Bellica',
    'School of Civic Wizardry': 'Scuola della Magia Civile',
    'School of Gates': 'Scuola dei Portali',
    'School of Kalistrade': 'Scuola di Kalistrade',
    'School of Magical Technologies': 'Scuola delle Tecnologie Magiche',
    'School of Mentalism': 'Scuola del Mentalismo',
    'School of Protean Form': 'Scuola della Forma Protean',
    'Red Mantis Magic School': 'Scuola di Magia della Mantide Rossa',
    'School of Rooted Wisdom': 'Scuola della Saggezza Radicata',
    'School of the Boundary': 'Scuola del Confine',
    'School of the Reclamation': 'Scuola della Rivendicazione',
    'School of Unified Magical Theory': 'Scuola della Teoria Magica Unificata',
    // Alchemist research fields (nomi approvati dall'utente; translations.ts ha ancora 'Bombardiere' per Bomber)
    'Bomber': 'Lanciabombe', 'Chirurgeon': 'Chirurgo', 'Mutagenist': 'Mutagenista', 'Toxicologist': 'Tossicologo',
    // Champion causes (stessi nomi di championReactionSystem.ts)
    'Justice': 'Giustizia', 'Liberation': 'Liberazione', 'Redemption': 'Redenzione', 'Desecration': 'Dissacrazione',
    'Obedience': 'Obbedienza', 'Grandeur': 'Grandiosità', 'Iniquity': 'Iniquità',
    // Swashbuckler styles (stessi nomi di swashbucklerPanache.ts)
    'Battledancer': 'Ballerino di Battaglia', 'Braggart': 'Fanfarone', 'Fencer': 'Schermitore',
    'Gymnast': 'Ginnasta', 'Rascal': 'Briccone', 'Wit': 'Arguzia',
    // Thaumaturge implements (stessi nomi di thaumaturgeImplement.ts / translations.ts)
    // Inventor innovations (Light Mortar Innovation: same wording as classFeatureNamesIt)
    'Armor Innovation': 'Innovazione Armatura', 'Construct Innovation': 'Innovazione Costrutto',
    'Weapon Innovation': 'Innovazione Arma', 'Light Mortar Innovation': 'Innovazione Mortaio Leggero',
    'Amulet': 'Amuleto', 'Bell': 'Campana', 'Censer': 'Incensiere', 'Chalice': 'Calice', 'Lantern': 'Lanterna',
    'Mirror': 'Specchio', 'Regalia': 'Regalia', 'Shield': 'Scudo', 'Tome': 'Tomo', 'Wand': 'Bacchetta', 'Weapon': 'Arma',
};

interface FoundryFeatData {
    _id?: string;
    name: string;
    system?: { description?: { value?: string } };
}

/** The six kinetic gates take the Italian name of the class feature */
function kineticGateNameIt(name: string): string | undefined {
    return /\sGate$/.test(name) ? getClassFeatureNameIt(name) : undefined;
}

/**
 * Specializations whose English text takes a blank line between the blocks of the source (QA n263: one wall of ~5,500 characters).
 * A closed list: on sources made of long lists (the Psychic conscious minds) every entry would get its own blank line.
 */
const ENGLISH_WITH_BLOCKS = new Set(['Summoner/Elemental Eidolon']);

/** Mark of a block end, kept through the cleaner (which turns the block tags into spaces); a visible character, so it is not collapsed with the spaces */
const BLOCK_END = '¶';

/** English text of a Foundry specialization; `withBlocks` puts a blank line between the blocks of the source (paragraphs, headings). */
function englishSpecDescription(html: string, withBlocks: boolean): string {
    // the level of a heading floats on the right in Foundry: here it follows the title, «Elemental Burst (7th)»
    const marked = withBlocks
        ? html.replace(/<span style="float:right">([^<]*)<\/span>/g, ' ($1)').replace(/<\/(?:p|h[1-6]|li)>/gi, `$&${BLOCK_END}`)
        : html;
    const text = cleanDescriptionForDisplay(marked).replace(/<[^>]*>/g, '');
    // without blocks the degrees of success are on their own lines (cleaner): the next level heading must not stay in the last one (QA n264)
    return (withBlocks ? text.replace(/\s*(?:¶\s*)+/g, '\n\n') : text.replace(/^(Critical Failure: .*?) (?=Transcendence \(17th\))/m, '$1\n')).trim();
}

function convertFoundryFeatToSpecialization(
    data: FoundryFeatData,
    className: string,
    source: string,
    overrides: Partial<ClassSpecialization> = {}
): ClassSpecialization {
    // `description` is computed on first read: cleaning the Foundry text resolves its @UUID embeds against the game data, which are
    // loaded after the app starts (phase 8), while this module (a few hundred entries below) is evaluated at startup.
    let description: string | undefined;
    const italian = convertFeetInItalianText(FOUNDRY_SPEC_DESCRIPTIONS_IT[`${className}/${data.name}`]);
    const withBlocks = ENGLISH_WITH_BLOCKS.has(`${className}/${data.name}`);
    return {
        id: data._id || data.name.toLowerCase().replace(/\s+/g, '-'),
        name: data.name,
        nameIt: FOUNDRY_SPEC_NAMES_IT[data.name] ?? kineticGateNameIt(data.name) ?? '', // Foundry data has no Italian names
        className: className,
        get description() {
            return description ??= englishSpecDescription(fixKnownClassFeatureDescription(data.name, data.system?.description?.value || ''), withBlocks);
        },
        descriptionIt: italian,
        source: source,
        ...overrides,
    };
}

export interface ClassSpecialization {
    id: string;
    name: string;
    nameIt?: string;
    className: string; // Use class name to match with LoadedClass
    description: string;
    descriptionIt?: string;
    source: string;
}

export interface ClassSpecializationType {
    id: string;
    name: string;
    nameIt?: string;
    className: string; // Use class name to match with LoadedClass
    tag: string;
    options: ClassSpecialization[];
    maxSelections?: number; // For classes that allow multiple selections (e.g., Kineticist Dual Gate = 2)
}

// Cache for class ID mappings
const classIdMapping: Record<string, string> = {};
const classNameMapping: Record<string, string> = {};

/**
 * Build a mapping from class name to class ID and vice versa
 */
function buildClassMappings(): void {
    if (Object.keys(classIdMapping).length > 0) {
        return;
    }

    const classes = getClasses();
    for (const cls of classes) {
        const normalizedName = cls.name.toLowerCase().replace(/\s+/g, '');
        classIdMapping[normalizedName] = cls.id;
        classNameMapping[cls.id] = cls.name;
    }
}

/**
 * Get class ID by class name
 */
export function getClassIdByName(className: string): string | null {
    buildClassMappings();
    const normalizedName = className.toLowerCase().replace(/\s+/g, '');
    return classIdMapping[normalizedName] || null;
}

/**
 * Get class name by class ID
 */
export function getClassNameById(classId: string): string | null {
    buildClassMappings();
    return classNameMapping[classId] || null;
}

// Bard Muses
const BARD_MUSES: ClassSpecialization[] = [
    {
        id: 'muse_enigma',
        name: 'Enigma',
        nameIt: 'Enigmatica',
        className: 'Bard',
        description: 'Your muse is a mystery, driving you to uncover hidden secrets. You gain the Bardic Lore feat and the Sure Strike spell.',
        descriptionIt: 'La tua musa è un mistero e ti spinge a scoprire segreti nascosti. Ottieni il talento Sapienza dei Bardi e l\'incantesimo Colpo Sicuro.',
        source: 'Player Core',
    },
    {
        id: 'muse_maestro',
        name: 'Maestro',
        nameIt: 'Virtuosismo',
        className: 'Bard',
        description: 'Your muse is a performer of peerless skill. You gain the Lingering Composition feat and the Soothe spell.',
        descriptionIt: 'La tua musa è un\'artista dall\'abilità impareggiabile. Ottieni il talento Composizione Prolungata e l\'incantesimo Lenire.',
        source: 'Player Core',
    },
    {
        id: 'muse_polymath',
        name: 'Polymath',
        nameIt: 'Eclettismo',
        className: 'Bard',
        description: 'Your muse is a jack-of-all-trades. You gain the Versatile Performance feat and the Phantasmal Minion spell.',
        descriptionIt: 'La tua musa è un tuttofare. Ottieni il talento Esecuzione Versatile e l\'incantesimo Servitore Fantasma.',
        source: 'Player Core',
    },
    {
        id: 'muse_warrior',
        name: 'Warrior',
        nameIt: 'Combattente',
        className: 'Bard',
        description: 'Your muse is a master of martial combat. You gain the Martial Performance feat and the Fear spell.',
        descriptionIt: 'La tua musa è una maestra del combattimento marziale. Ottieni il talento Esibizione Marziale e l\'incantesimo Paura.',
        source: 'Player Core',
    },
    {
        id: 'muse_zoophonia',
        name: 'Zoophonia',
        nameIt: 'Zoofonia',
        className: 'Bard',
        description: 'Your muse is a master of animal communication. You gain the Zoophonic Communication feat and the Summon Animal spell.',
        descriptionIt: 'La tua musa è una maestra della comunicazione con gli animali. Ottieni il talento Comunicazione Zoofona e l\'incantesimo Evoca Animale.',
        source: 'Howl of the Wild',
    },
    {
        id: 'muse_trickster',
        name: 'Trickster',
        nameIt: 'Truffatore',
        className: 'Bard',
        description: 'Your muse is a roguish agent of chaos who inspires you to manipulate people and circumstances with a silver tongue and razor-sharp wit. You gain the Bamboozling Performance feat and the Biting Words spell.',
        descriptionIt: 'La tua musa è un briccone, agente del caos, che ti ispira a manipolare persone e circostanze con lingua d\'argento e arguzia tagliente. Ottieni il talento Esibizione Ingannevole e l\'incantesimo Parole Mordaci.',
        source: 'Pathfinder Feybound',
    },
];

// Cleric Doctrines
const CLERIC_DOCTRINES: ClassSpecialization[] = [
    {
        id: 'doctrine_cloistered',
        name: 'Cloistered Cleric',
        nameIt: 'Ecclesiastico',
        className: 'Cleric',
        description: 'You are a priest of the cloth, focusing on spellcasting and knowledge. You gain Divine spellcasting and advanced light/medium armor proficiency.',
        descriptionIt: 'Sei un sacerdote del clero, concentrato sul lancio di incantesimi e sulla conoscenza. Ottieni il lancio di incantesimi divini e la competenza avanzata nelle armature leggere e medie.',
        source: 'Player Core',
    },
    {
        id: 'doctrine_warpriest',
        name: 'Warpriest',
        nameIt: 'Soldato della Fede',
        className: 'Cleric',
        description: 'You are a priest of the sword, focusing on martial combat. You gain martial weapon proficiency and advanced medium armor proficiency.',
        descriptionIt: 'Sei un sacerdote della spada, concentrato sul combattimento marziale. Ottieni la competenza nelle armi marziali e la competenza avanzata nelle armature medie.',
        source: 'Player Core',
    },
    {
        id: 'doctrine_battle_creed',
        name: 'Battle Creed',
        nameIt: 'Credo della Battaglia',
        className: 'Cleric',
        description: 'Battle Harbinger: you follow the battle creed instead of a doctrine. Martial training and fewer spell slots; the battle font holds only Bane or Bless; no Resolute Faith or Miraculous Spell. Take Battle Harbinger Dedication as your 2nd-level class feat.',
        descriptionIt: 'Presagio di Battaglia: segui il credo della battaglia al posto di una dottrina. Addestramento marziale e meno slot incantesimo; la sorgente di battaglia contiene solo Anatema o Benedizione; niente Fede Risoluta né Incantesimo Miracoloso. Prendi Dedizione del Presagio di Battaglia come talento di classe di 2° livello.',
        source: 'Lost Omens: Divine Mysteries',
    },
];

// Barbarian Instincts (names match the Foundry class features, so their rules resolve by name)
const BARBARIAN_INSTINCTS: ClassSpecialization[] = [
    {
        id: 'instinct_animal',
        name: 'Animal Instinct',
        nameIt: 'Istinto Animale',
        className: 'Barbarian',
        description: "Bestial Rage: while raging you gain your chosen animal's unarmed attacks but cannot use weapons. Raging Resistance: piercing and slashing.",
        descriptionIt: 'Furia Bestiale: mentre sei in furia ottieni gli attacchi senz\'armi dell\'animale scelto, ma non puoi usare armi. Resistenza Furiosa: perforanti e taglienti.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_dragon',
        name: 'Dragon Instinct',
        nameIt: 'Istinto del Drago',
        className: 'Barbarian',
        description: "Draconic Rage: Rage damage 4 in your dragon's breath damage type. Raging Resistance: piercing and your dragon's breath damage type.",
        descriptionIt: 'Furia Draconica: danni della Furia 4 del tipo di danno del soffio del tuo drago. Resistenza Furiosa: perforanti e il tipo di danno del soffio del tuo drago.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_elemental',
        name: 'Elemental Instinct',
        nameIt: 'Istinto Elementale',
        className: 'Barbarian',
        description: "Elemental Rage: concealed against ranged attacks, Rage damage 4 of your element's damage type. Raging Resistance applies to creatures of your element and attacks, spells and abilities with its trait.",
        descriptionIt: 'Furia Elementale: sei Occultato dagli attacchi a distanza, danni della Furia 4 del tipo di danno del tuo elemento. Resistenza Furiosa contro creature del tuo elemento e attacchi, incantesimi e capacità con il suo tratto.',
        source: 'Rage of Elements',
    },
    {
        id: 'instinct_fury',
        name: 'Fury Instinct',
        nameIt: 'Istinto della Furia',
        className: 'Barbarian',
        description: "Unstoppable Frenzy: Rage damage 3 and a bonus 1st-level barbarian feat. Raging Resistance: physical weapon damage.",
        descriptionIt: 'Frenesia Inarrestabile: danni della Furia 3 e un talento da barbaro di 1° livello bonus. Resistenza Furiosa: danni da armi fisiche.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_giant',
        name: 'Giant Instinct',
        nameIt: 'Istinto del Gigante',
        className: 'Barbarian',
        description: "Titan Mauler: wield a weapon one size larger (Rage damage 6, Clumsy 1). Raging Resistance: bludgeoning and cold, electricity or fire.",
        descriptionIt: 'Maciullatore Titanico: impugni un\'arma di una taglia più grande (danni della Furia 6, Maldestro 1). Resistenza Furiosa: contundenti e freddo, elettricità o fuoco.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_spirit',
        name: 'Spirit Instinct',
        nameIt: 'Istinto dello Spirito',
        className: 'Barbarian',
        description: "Spirit Rage: Rage damage 3 as spirit damage with ghost touch. Raging Resistance: void and damage from undead.",
        descriptionIt: 'Furia Spirituale: danni della Furia 3 come danni spirituali con tocco fantasma. Resistenza Furiosa: vuoto e danni dai non morti.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_superstition',
        name: 'Superstition Instinct',
        nameIt: 'Istinto della Superstizione',
        className: 'Barbarian',
        description: "Superstitious Resilience: +2 status to saves against magic while raging, Rage damage 3 (4 against a creature that just cast). Raging Resistance: spells of two traditions. Anathema: casting spells.",
        descriptionIt: 'Resilienza Superstiziosa: +2 di status ai tiri salvezza contro la magia mentre sei in furia, danni della Furia 3 (4 contro una creatura che ha appena lanciato un incantesimo). Resistenza Furiosa: incantesimi di due tradizioni. Anatema: lanciare incantesimi.',
        source: 'Player Core 2',
    },
    {
        id: 'instinct_decay',
        name: 'Decay Instinct',
        nameIt: 'Istinto del Decadimento',
        className: 'Barbarian',
        description: "Rotting Rage: Rage damage 6 as poison, taking 1 damage per turn. Raging Resistance: poison and fungus creatures.",
        descriptionIt: 'Furia Marcescente: danni della Furia 6 come veleno, subendo 1 danno per turno. Resistenza Furiosa: veleno e creature fungine.',
        source: '#202: Severed at the Root',
    },
    {
        id: 'instinct_ligneous',
        name: 'Ligneous Instinct',
        nameIt: 'Istinto Ligneo',
        className: 'Barbarian',
        description: "Wooden Rage: Rage damage 6 at -10 feet Speed. Raging Resistance: piercing and slashing, weakness to fire.",
        descriptionIt: 'Furia Lignea: danni della Furia 6 con -3 m di Velocità. Resistenza Furiosa: perforanti e taglienti, debolezza al fuoco.',
        source: '#202: Severed at the Root',
    },
    {
        id: 'instinct_bloodrager',
        name: 'Bloodrager',
        nameIt: 'Sangue Furioso',
        className: 'Barbarian',
        description: "Blood Rage: physical attacks add persistent bleed, spell attacks add Rage damage. Requires Bloodrager Dedication as 2nd-level class feat. Raging Resistance: bleed and slashing.",
        descriptionIt: 'Furia di Sangue: gli attacchi fisici aggiungono sanguinamento persistente, gli attacchi con incantesimo aggiungono i danni della Furia. Richiede Dedizione del Furiasangue come talento di classe di 2° livello. Resistenza Furiosa: sanguinamento e taglienti.',
        source: 'War of Immortals',
    },
];

// Sorcerer Bloodlines
const SORCERER_BLOODLINES: ClassSpecialization[] = [
    {
        id: 'bloodline_aberrant',
        name: 'Aberrant',
        nameIt: 'Aberrante',
        className: 'Sorcerer',
        description: 'Tradition: occult. Bloodline skills: Intimidation, Occultism. Blood Magic (Eerie Veil): a target takes a –1 status penalty to Will saves, or you gain a +2 status bonus to Will saves, for 1 round.',
        descriptionIt: "Tradizione: occulta. Abilità della linea di sangue: Intimidazione, Occultismo. Magia del Sangue (Velo Inquietante): un bersaglio subisce una penalità di status di –1 ai tiri salvezza su Volontà, oppure ottieni un bonus di status di +2 ai tiri salvezza su Volontà, per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_angelic',
        name: 'Angelic',
        nameIt: 'Angelica',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Diplomacy, Religion. Blood Magic (Divine Aura): you or one target gain a +1 status bonus to saving throws for 1 round.',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Diplomazia, Religione. Magia del Sangue (Aura Divina): tu o un bersaglio ottenete un bonus di status di +1 ai tiri salvezza per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_demonic',
        name: 'Demonic',
        nameIt: 'Demoniaca',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Intimidation, Religion. Blood Magic (Corruption of Sin): a target takes a –1 status penalty to AC, or you gain a +2 status bonus to Intimidation checks, for 1 round.',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Intimidazione, Religione. Magia del Sangue (Corruzione del Peccato): un bersaglio subisce una penalità di status di –1 alla CA, oppure ottieni un bonus di status di +2 alle prove di Intimidazione, per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_draconic',
        name: 'Draconic',
        nameIt: 'Draconica',
        className: 'Sorcerer',
        description: "Tradition: that of your dragon exemplar (arcane, divine, occult or primal). Bloodline skills: Intimidation and the exemplar's skill. Blood Magic (Scaly Hide): you or one target gain a +1 status bonus to AC for 1 round.",
        descriptionIt: "Tradizione: quella del tuo esemplare di drago (arcana, divina, occulta o primeva). Abilità della linea di sangue: Intimidazione e l'abilità dell'esemplare. Magia del Sangue (Pelle Squamosa): tu o un bersaglio ottenete un bonus di status di +1 alla CA per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_elemental',
        name: 'Elemental',
        nameIt: 'Elementale',
        className: 'Sorcerer',
        description: 'Tradition: primal. Bloodline skills: Intimidation, Nature. Blood Magic (Elemental Fury): you gain a +2 status bonus to Intimidation checks for 1 round, or a target takes 1 damage per spell rank, of the type of your elemental influence.',
        descriptionIt: "Tradizione: primeva. Abilità della linea di sangue: Intimidazione, Natura. Magia del Sangue (Furia Elementale): ottieni un bonus di status di +2 alle prove di Intimidazione per 1 round, oppure un bersaglio subisce 1 danno per grado dell'incantesimo, del tipo della tua influenza elementale.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_fey',
        name: 'Fey',
        nameIt: 'Fatata',
        className: 'Sorcerer',
        description: "Tradition: primal. Bloodline skills: Deception, Nature. Blood Magic (Cloak of Ribbons): you gain a +2 status bonus to Performance checks, or you become concealed (it can't be used to Hide), for 1 round.",
        descriptionIt: "Tradizione: primeva. Abilità della linea di sangue: Inganno, Natura. Magia del Sangue (Manto di Nastri): ottieni un bonus di status di +2 alle prove di Esibizione, oppure diventi Occultato (non vale per Nascondersi), per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_aesir',
        name: 'Aesir',
        nameIt: 'Aesir',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Intimidation, Religion. Blood Magic (Call the Storm): you gain a +2 status bonus to Reflex saves for 1 round, or a target takes 1 electricity damage per spell rank.',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Intimidazione, Religione. Magia del Sangue (Richiamare la Tempesta): ottieni un bonus di status di +2 ai tiri salvezza su Riflessi per 1 round, oppure un bersaglio subisce 1 danno da elettricità per grado dell'incantesimo.",
        source: 'Battlecry!',
    },
    {
        id: 'bloodline_diabolic',
        name: 'Diabolic',
        nameIt: 'Diabolica',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Deception, Religion. Blood Magic (Tongue of Flame): a target takes 1 fire damage per spell rank, or you gain a +2 status bonus to Deception checks for 1 round.',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Inganno, Religione. Magia del Sangue (Lingua di Fiamma): un bersaglio subisce 1 danno da fuoco per grado dell'incantesimo, oppure ottieni un bonus di status di +2 alle prove di Inganno per 1 round.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_genie',
        name: 'Genie',
        nameIt: 'Genio',
        className: 'Sorcerer',
        description: 'Tradition: arcane. Bloodline skills: Arcana, Deception. Choose a genie type. Blood Magic: you gain a +1 status bonus to Deception checks, or a target takes a –1 status penalty to Perception, for 1 round.',
        descriptionIt: "Tradizione: arcana. Abilità della linea di sangue: Arcano, Inganno. Scegli un tipo di genio. Magia del Sangue: ottieni un bonus di status di +1 alle prove di Inganno, oppure un bersaglio subisce una penalità di status di –1 alla Percezione, per 1 round.",
        source: 'Advanced Player\'s Guide',
    },
    {
        id: 'bloodline_hag',
        name: 'Hag',
        nameIt: 'Megera',
        className: 'Sorcerer',
        description: "Tradition: occult. Bloodline skills: Deception, Occultism. Blood Magic (Retributive Spite): the first creature that damages you before the end of your next turn takes 4 mental damage per spell rank (basic Will save); if none does, you gain temporary Hit Points equal to the spell's rank.",
        descriptionIt: "Tradizione: occulta. Abilità della linea di sangue: Inganno, Occultismo. Magia del Sangue (Rancore Vendicativo): la prima creatura che ti infligge danni prima della fine del tuo prossimo turno subisce 4 danni mentali per grado dell'incantesimo (tiro salvezza base su Volontà); se nessuna lo fa, ottieni Punti Ferita temporanei pari al grado dell'incantesimo.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_harrow',
        name: 'Harrow',
        nameIt: 'Harrow',
        className: 'Sorcerer',
        description: "Tradition: occult. Bloodline skills: Occultism, Performance. Blood Magic: you become concealed for 1 round (it can't be used to Hide).",
        descriptionIt: "Tradizione: occulta. Abilità della linea di sangue: Occultismo, Esibizione. Magia del Sangue: diventi Occultato per 1 round (non vale per Nascondersi).",
        source: 'Stolen Fate Player\'s Guide',
    },
    {
        id: 'bloodline_imperial',
        name: 'Imperial',
        nameIt: 'Imperiale',
        className: 'Sorcerer',
        description: 'Tradition: arcane. Bloodline skills: Arcana, Society. Blood Magic (Imperious Defense): until the start of your next turn, you gain a +1 status bonus to AC or to saving throws.',
        descriptionIt: "Tradizione: arcana. Abilità della linea di sangue: Arcano, Società. Magia del Sangue (Difesa Imperiosa): fino all'inizio del tuo prossimo turno ottieni un bonus di status di +1 alla CA oppure ai tiri salvezza.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_nymph',
        name: 'Nymph',
        nameIt: 'Ninfa',
        className: 'Sorcerer',
        description: 'Tradition: primal. Bloodline skills: Diplomacy, Nature. Blood Magic: you gain a +1 status bonus to Diplomacy checks, or a target takes a –1 status penalty to Will saves, for 1 round.',
        descriptionIt: "Tradizione: primeva. Abilità della linea di sangue: Diplomazia, Natura. Magia del Sangue: ottieni un bonus di status di +1 alle prove di Diplomazia, oppure un bersaglio subisce una penalità di status di –1 ai tiri salvezza su Volontà, per 1 round.",
        source: 'Advanced Player\'s Guide',
    },
    {
        id: 'bloodline_phoenix',
        name: 'Phoenix',
        nameIt: 'Fenice',
        className: 'Sorcerer',
        description: "Tradition: primal. Bloodline skills: Diplomacy, Nature. Blood Magic: you or a target of the spell gain temporary Hit Points equal to the spell's rank for 1 round, or a target takes fire damage equal to the spell's rank.",
        descriptionIt: "Tradizione: primeva. Abilità della linea di sangue: Diplomazia, Natura. Magia del Sangue: tu o un bersaglio dell'incantesimo ottenete Punti Ferita temporanei pari al grado dell'incantesimo per 1 round, oppure un bersaglio subisce danni da fuoco pari al grado dell'incantesimo.",
        source: '#168: King of the Mountain',
    },
    {
        id: 'bloodline_psychopomp',
        name: 'Psychopomp',
        nameIt: 'Psicopompo',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Intimidation, Religion. Blood Magic: you gain a +2 status bonus to Fortitude saves for 1 round, or a target takes 1 damage per spell rank (void against the living, vitality against undead).',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Intimidazione, Religione. Magia del Sangue: ottieni un bonus di status di +2 ai tiri salvezza su Tempra per 1 round, oppure un bersaglio subisce 1 danno per grado dell'incantesimo (da vuoto se è vivente, da vitalità se è non morto).",
        source: 'Advanced Player\'s Guide',
    },
    {
        id: 'bloodline_shadow',
        name: 'Shadow',
        nameIt: 'Ombra',
        className: 'Sorcerer',
        description: 'Tradition: occult. Bloodline skills: Occultism, Stealth. Blood Magic: you or a target gain a +1 status bonus to Stealth, or a target takes a –1 status penalty to Perception, for 1 round.',
        descriptionIt: "Tradizione: occulta. Abilità della linea di sangue: Occultismo, Furtività. Magia del Sangue: tu o un bersaglio ottenete un bonus di status di +1 alla Furtività, oppure un bersaglio subisce una penalità di status di –1 alla Percezione, per 1 round.",
        source: 'Advanced Player\'s Guide',
    },
    {
        id: 'bloodline_undead',
        name: 'Undead',
        nameIt: 'Non Morta',
        className: 'Sorcerer',
        description: "Tradition: divine. Bloodline skills: Intimidation, Religion. Blood Magic (Stolen Life): you gain temporary Hit Points equal to the spell's rank until the start of your next turn, or a target takes 1 void damage per spell rank.",
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Intimidazione, Religione. Magia del Sangue (Vita Rubata): ottieni Punti Ferita temporanei pari al grado dell'incantesimo fino all'inizio del tuo prossimo turno, oppure un bersaglio subisce 1 danno da vuoto per grado dell'incantesimo.",
        source: 'Player Core 2',
    },
    {
        id: 'bloodline_wyrmblessed',
        name: 'Wyrmblessed',
        nameIt: 'Benedetta dal Drago',
        className: 'Sorcerer',
        description: 'Tradition: divine. Bloodline skills: Intimidation, Religion. Choose a dragon type. Blood Magic: you gain a +1 status bonus to Intimidation checks, or a target takes a –1 status penalty to Will saves, for 1 round.',
        descriptionIt: "Tradizione: divina. Abilità della linea di sangue: Intimidazione, Religione. Scegli un tipo di drago. Magia del Sangue: ottieni un bonus di status di +1 alle prove di Intimidazione, oppure un bersaglio subisce una penalità di status di –1 ai tiri salvezza su Volontà, per 1 round.",
        source: 'Lost Omens: The Mwangi Expanse',
    },
];

// Champion Causes
const CHAMPION_CAUSES: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(justiceData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(liberationData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(redemptionData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(desecrationData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(obedienceData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(grandeurData, 'Champion', 'Player Core 2'),
    convertFoundryFeatToSpecialization(iniquityData, 'Champion', 'Player Core 2'),
];

// Druid Orders
const DRUID_ORDERS: ClassSpecialization[] = [
    // Cultivation, Flame, Spore, Stone, Wave: Player Core 2 / Rage of Elements / Howl of the Wild (data in druidOrderSystem.ts)
    { id: 'order_cultivation', name: 'Cultivation Order', nameIt: 'Ordine della Coltivazione', className: 'Druid', description: 'A variant of the leaf order: you are trained in Crafting and gain the Leshy Familiar feat and the Cornucopia order spell.', descriptionIt: 'Una variante dell\'ordine della foglia: sei addestrato in Artigianato e ottieni il talento Famiglio Leshy e l\'incantesimo d\'ordine Cornucopia.', source: 'Player Core 2' },
    { id: 'order_flame', name: 'Flame Order', nameIt: 'Ordine della Fiamma', className: 'Druid', description: 'You are trained in Acrobatics and gain the Fire Lung feat and the Wildfire order spell.', descriptionIt: 'Sei addestrato in Acrobazia e ottieni il talento Polmoni di Fuoco e l\'incantesimo d\'ordine Incendio Selvaggio.', source: 'Rage of Elements' },
    { id: 'order_spore', name: 'Spore Order', nameIt: 'Ordine delle Spore', className: 'Druid', description: 'A variant of the leaf order: you are trained in Intimidation and gain the Leshy Familiar feat (fungus leshy) and the Mushroom Patch order spell.', descriptionIt: 'Una variante dell\'ordine della foglia: sei addestrato in Intimidazione e ottieni il talento Famiglio Leshy (leshy fungino) e l\'incantesimo d\'ordine Chiazza di Funghi.', source: 'Player Core 2' },
    { id: 'order_stone', name: 'Stone Order', nameIt: 'Ordine della Pietra', className: 'Druid', description: 'You are trained in Crafting and gain the Steadying Stone feat and the Crushing Ground order spell.', descriptionIt: 'Sei addestrato in Artigianato e ottieni il talento Pietra Stabilizzatrice e l\'incantesimo d\'ordine Terreno Schiacciante.', source: 'Rage of Elements' },
    { id: 'order_wave', name: 'Wave Order', nameIt: "Ordine dell'Onda", className: 'Druid', description: 'You are trained in Medicine and gain the Shore Step feat and the Rising Surf order spell.', descriptionIt: 'Sei addestrato in Medicina e ottieni il talento Passo del Lido e l\'incantesimo d\'ordine Risacca Crescente.', source: 'Rage of Elements' },
    {
        id: 'order_animal',
        name: 'Animal Order',
        nameIt: 'Ordine Animale',
        className: 'Druid',
        description: 'You are trained in Athletics and gain the Animal Companion feat and the Heal Animal order spell.',
        descriptionIt: 'Sei addestrato in Atletica e ottieni il talento Compagno Animale e l\'incantesimo d\'ordine Guarire Animale.',
        source: 'Player Core',
    },
    {
        id: 'order_leaf',
        name: 'Leaf Order',
        nameIt: 'Ordine della Foglia',
        className: 'Druid',
        description: 'You are trained in Diplomacy and gain the Leshy Familiar feat and the Cornucopia order spell.',
        descriptionIt: 'Sei addestrato in Diplomazia e ottieni il talento Famiglio Leshy e l\'incantesimo d\'ordine Cornucopia.',
        source: 'Player Core',
    },
    {
        id: 'order_storm',
        name: 'Storm Order',
        nameIt: 'Ordine della Tempesta',
        className: 'Druid',
        description: 'You are trained in Acrobatics and gain the Storm Born feat and the Tempest Surge order spell.',
        descriptionIt: 'Sei addestrato in Acrobazia e ottieni il talento Nato nella Tempesta e l\'incantesimo d\'ordine Ondata di Tempesta.',
        source: 'Player Core',
    },
    {
        id: 'order_wild',
        name: 'Untamed Order',
        nameIt: 'Ordine Selvaggio',
        className: 'Druid',
        description: 'You are trained in Intimidation and gain the Untamed Form feat and the Untamed Shift order spell.',
        descriptionIt: 'Sei addestrato in Intimidazione e ottieni il talento Forma Selvaggia e l\'incantesimo d\'ordine Morfosi Selvaggia.',
        source: 'Player Core',
    },
];

// Ranger Hunter's Edges
const RANGER_EDGES: ClassSpecialization[] = [
    {
        id: 'edge_flurry',
        name: 'Flurry',
        nameIt: 'Raffica',
        className: 'Ranger',
        description: 'Reduced multiple attack penalty against your hunted prey (-3, or -2 with an agile attack; -6 or -4 from the third attack).',
        descriptionIt: 'Penalità per attacchi multipli ridotta contro la tua preda cacciata (-3, o -2 con un attacco agile; -6 o -4 dal terzo attacco).',
        source: 'Player Core',
    },
    {
        id: 'edge_outwit',
        name: 'Outwit',
        nameIt: 'Astuzia Superiore',
        className: 'Ranger',
        description: '+1 circumstance bonus to AC against your hunted prey and +2 to Deception, Intimidation, Stealth and Recall Knowledge checks about it.',
        descriptionIt: '+1 di circostanza alla CA contro la tua preda cacciata e +2 alle prove di Inganno, Intimidazione, Furtività e Ricordare Conoscenze su di essa.',
        source: 'Player Core',
    },
    {
        id: 'edge_precision',
        name: 'Precision',
        nameIt: 'Precisione',
        className: 'Ranger',
        description: 'The first time you hit your hunted prey in a round, you deal 1d8 extra precision damage (2d8 at level 11, 3d8 at level 19).',
        descriptionIt: 'La prima volta che colpisci la tua preda cacciata in un round, infliggi 1d8 danni di precisione extra (2d8 al 11° livello, 3d8 al 19°).',
        source: 'Player Core',
    },
    {
        id: 'edge_vindication',
        name: 'Vindicator',
        nameIt: 'Giustiziere',
        className: 'Ranger',
        description: "Vindicator (War of Immortals): you follow a deity (and gain its sanctification), are trained in Religion instead of Nature and in your deity's favored weapon, learn warden spells as divine spells and gain the Vindicator's Mark warden spell. +1 status bonus to spell attack rolls against your hunted prey, who takes a -1 status penalty to saves against your divine spells (+2 / -2 at level 17). Requires Vindicator Dedication as 2nd-level class feat.",
        descriptionIt: 'Giustiziere (War of Immortals): segui una divinità (e ottieni la sua santificazione), sei addestrato in Religione invece che in Natura e nell\'arma preferita della tua divinità, apprendi gli incantesimi del guardiano come incantesimi divini e ottieni l\'incantesimo del guardiano Marchio del Giustiziere. +1 di status ai tiri per colpire con incantesimo contro la tua preda cacciata, che subisce una penalità di status di -1 ai tiri salvezza contro i tuoi incantesimi divini (+2 / -2 al 17° livello). Richiede Dedizione del Giustiziere come talento di classe di 2° livello.',
        source: 'War of Immortals',
    },
];

// Rogue Rackets
const ROGUE_RACKETS: ClassSpecialization[] = [
    {
        id: 'racket_avenger',
        name: 'Avenger',
        nameIt: 'Vendicatore',
        className: 'Rogue',
        description: "You follow a deity and are trained in Intimidation, Religion, Stealth, your deity's divine skill, its favored weapon and medium armor. Against your prey, the favored weapon also qualifies for Sneak Attack. Its critical specialization applies against off-guard targets. You lose Surprise Attack and gain Hunt Prey. Avenger Dedication is your 2nd-level class feat. Strength can be your key attribute.",
        descriptionIt: 'Segui una divinità e sei addestrato in Intimidazione, Religione, Furtività, nell\'abilità divina della tua divinità, nella sua arma preferita e nelle armature medie. Contro la tua preda, alle armi ammesse per l\'Attacco Furtivo si aggiunge quella preferita. La sua specializzazione critica si applica contro bersagli Impreparati. Perdi Attacco Improvviso e ottieni Cacciare la Preda. Dedizione del Vendicatore è il tuo talento di classe di 2° livello. La Forza può essere il tuo attributo chiave.',
        source: 'War of Immortals',
    },
    {
        id: 'racket_eldritch_trickster',
        name: 'Eldritch Trickster',
        nameIt: 'Truffatore Mistico',
        className: 'Rogue',
        description: "Choose a multiclass archetype with basic, expert, and master spellcasting feats. You gain its dedication as a bonus feat. You can ignore its level prerequisite but must meet all other prerequisites.",
        descriptionIt: "Scegli un archetipo multiclasse con talenti di incantesimi base, esperto e maestro. Ottieni la sua Dedizione come talento bonus. Puoi ignorare il prerequisito di livello, ma devi soddisfare tutti gli altri prerequisiti.",
        source: 'Advanced Player\'s Guide',
    },
    {
        id: 'racket_mastermind',
        name: 'Mastermind',
        nameIt: 'Stratega',
        className: 'Rogue',
        description: 'When you successfully Recall Knowledge about a creature, it is off-guard against your attacks until the start of your next turn (1 minute on a critical success). Trained in Society and one of Arcana, Nature, Occultism or Religion; Intelligence can be your key attribute.',
        descriptionIt: 'Quando riesci a Ricordare Conoscenze su una creatura, questa è Impreparata contro i tuoi attacchi fino all\'inizio del tuo prossimo turno (1 minuto con un successo critico). Sei addestrato in Società e in una tra Arcano, Natura, Occultismo o Religione; l\'Intelligenza può essere il tuo attributo chiave.',
        source: 'Player Core',
    },
    {
        id: 'racket_scoundrel',
        name: 'Scoundrel',
        nameIt: 'Furfante',
        className: 'Rogue',
        description: 'When you successfully Feint, the target is off-guard against your melee attacks until the end of your next turn (all melee attacks on a critical success). If you Feint with an agile or finesse melee weapon you can Step as a free action. Trained in Deception and Diplomacy; Charisma can be your key attribute.',
        descriptionIt: 'Quando riesci a Fintare, il bersaglio è Impreparato contro i tuoi attacchi in mischia fino alla fine del tuo prossimo turno (tutti gli attacchi in mischia con un successo critico). Se Finti con un\'arma da mischia agile o accurata puoi fare un Passo come azione gratuita. Sei addestrato in Inganno e Diplomazia; il Carisma può essere il tuo attributo chiave.',
        source: 'Player Core',
    },
    {
        id: 'racket_ruffian',
        name: 'Ruffian',
        nameIt: 'Picchiatore',
        className: 'Rogue',
        description: 'You can deal sneak attack damage with any weapon, except simple weapons with a damage die above d8 and martial or advanced weapons above d6. Critical hits with these weapons gain critical specialization against off-guard targets. Trained in Intimidation and medium armor; Strength can be your key attribute.',
        descriptionIt: 'Puoi infliggere danni da Attacco Furtivo con qualsiasi arma, tranne le armi semplici con un dado di danno superiore a d8 e le armi marziali o avanzate superiori a d6. I colpi critici con queste armi ottengono la specializzazione critica contro bersagli Impreparati. Sei addestrato in Intimidazione e nelle armature medie; la Forza può essere il tuo attributo chiave.',
        source: 'Player Core',
    },
    {
        id: 'racket_thief',
        name: 'Thief',
        nameIt: 'Ladro',
        className: 'Rogue',
        description: 'When you make a melee Strike with a finesse weapon or finesse unarmed attack, you can add your Dexterity modifier to damage instead of Strength. Trained in Thievery.',
        descriptionIt: 'Quando effettui un Colpo in mischia con un\'arma accurata o un attacco senz\'armi accurato, puoi aggiungere il tuo modificatore di Destrezza ai danni al posto di quello di Forza. Sei addestrato in Furto.',
        source: 'Player Core',
    },
];

// Oracle Mysteries
const ORACLE_MYSTRIES: ClassSpecialization[] = [
    {
        id: 'mystery_ancestors',
        name: 'Ancestors',
        nameIt: 'Antenati',
        className: 'Oracle',
        description: 'The voices of past generations speak to you. You become trained in Society. Curse: Ancestral Meddling.',
        descriptionIt: 'Le voci delle generazioni passate ti parlano. Diventi addestrato in Società. Hai la Maledizione dell\'Ingerenza Ancestrale.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_ashes',
        name: 'Ashes',
        nameIt: 'Ceneri',
        className: 'Oracle',
        description: 'You see all things as fleeting, waiting to be purified into ash. You become trained in Occultism. Curse: Creeping Ashes.',
        descriptionIt: 'Vedi tutte le cose come effimere, in attesa di essere purificate in cenere. Diventi addestrato in Occultismo. Hai la Maledizione delle Ceneri Striscianti.',
        source: 'Lost Omens: Divine Mysteries',
    },
    {
        id: 'mystery_battle',
        name: 'Battle',
        nameIt: 'Battaglia',
        className: 'Oracle',
        description: 'Warlike forces fill you with physical might and tactical knowledge. You become trained in Athletics. Curse: the Mortal Warrior.',
        descriptionIt: 'Forze bellicose ti riempiono di potenza fisica e di conoscenza tattica. Diventi addestrato in Atletica. Hai la Maledizione del Guerriero Mortale.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_blight',
        name: 'Blight',
        nameIt: 'Morbo',
        className: 'Oracle',
        description: 'Decay is an essential part of the cycle of nature. You become trained in Nature. Curse: Inevitable Rot.',
        descriptionIt: 'La decomposizione è una parte essenziale del ciclo della natura. Diventi addestrato in Natura. Hai la Maledizione della Putrefazione Inevitabile.',
        source: 'Lost Omens: Divine Mysteries',
    },
    {
        id: 'mystery_bones',
        name: 'Bones',
        nameIt: 'Ossa',
        className: 'Oracle',
        description: 'Your mystery imparts an understanding of death and undeath. You become trained in Medicine. Curse: the Living Death.',
        descriptionIt: 'Il tuo mistero ti dona una comprensione della morte e della non morte. Diventi addestrato in Medicina. Hai la Maledizione della Morte Vivente.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_cosmos',
        name: 'Cosmos',
        nameIt: 'Cosmo',
        className: 'Oracle',
        description: 'Celestial bodies exert influence on you. You become trained in Nature. Curse: Sky Call.',
        descriptionIt: 'I corpi celesti esercitano un\'influenza su di te. Diventi addestrato in Natura. Hai la Maledizione del Richiamo del Cielo.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_flames',
        name: 'Flames',
        nameIt: 'Fiamme',
        className: 'Oracle',
        description: 'Fire lives at the center of the world. You become trained in Acrobatics. Curse: Engulfing Flames.',
        descriptionIt: 'Il fuoco vive al centro del mondo. Diventi addestrato in Acrobazia. Hai la Maledizione delle Fiamme Avvolgenti.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_life',
        name: 'Life',
        nameIt: 'Vita',
        className: 'Oracle',
        description: 'The flow of life force within living beings is palpable to you. You become trained in Medicine. Curse: Outpouring Life.',
        descriptionIt: 'Il flusso della forza vitale negli esseri viventi è tangibile per te. Diventi addestrato in Medicina. Hai la Maledizione della Vita Traboccante.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_lore',
        name: 'Lore',
        nameIt: 'Sapienza',
        className: 'Oracle',
        description: 'Knowledge and information come freely to you. You become trained in Occultism and in a Lore skill of your choice. Curse: Torrential Knowledge.',
        descriptionIt: 'Conoscenza e informazioni ti giungono con facilità. Diventi addestrato in Occultismo e in un\'abilità di Sapienza a tua scelta. Hai la Maledizione della Conoscenza Torrenziale.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_tempest',
        name: 'Tempest',
        nameIt: 'Tempesta',
        className: 'Oracle',
        description: 'The fury of the wind and waves pounds in your heart. You become trained in Nature. Curse: Inclement Headwinds.',
        descriptionIt: 'La furia del vento e delle onde ti martella nel cuore. Diventi addestrato in Natura. Hai la Maledizione dei Venti Contrari Inclementi.',
        source: 'Player Core 2',
    },
    {
        id: 'mystery_time',
        name: 'Time',
        nameIt: 'Tempo',
        className: 'Oracle',
        description: 'You exist slightly outside of time. You become trained in Occultism. Curse: Turbulent Moments.',
        descriptionIt: 'Esisti leggermente al di fuori del tempo. Diventi addestrato in Occultismo. Hai la Maledizione dei Momenti Turbolenti.',
        source: 'Dark Archive (Remastered)',
    },
];

// Investigator Methodologies
const INVESTIGATOR_METHODOLOGIES: ClassSpecialization[] = [
    {
        id: 'method_alchemy',
        name: 'Alchemical Sciences',
        nameIt: 'Scienze Alchemiche',
        className: 'Investigator',
        description: 'You use alchemy to solve crimes. You are trained in Crafting, gain Alchemical Crafting and Quick Tincture, and can create versatile vials equal to your Intelligence modifier each day.',
        descriptionIt: 'Usi l\'alchimia per risolvere i crimini. Sei addestrato in Artigianato, ottieni Fabbricare Oggetti Alchemici e Tintura Rapida e puoi creare ogni giorno un numero di fiale versatili pari al tuo modificatore di Intelligenza.',
        source: 'Player Core 2',
    },
    {
        id: 'method_empiricism',
        name: 'Empiricism',
        nameIt: 'Empirismo',
        className: 'Investigator',
        description: 'You rely on practical experience. You are trained in one Intelligence-based skill and gain That’s Odd and Expeditious Inspection.',
        descriptionIt: 'Ti affidi all\'esperienza pratica. Sei addestrato in un\'abilità basata sull\'Intelligenza e ottieni È Strano e Ispezione Rapida.',
        source: 'Player Core 2',
    },
    {
        id: 'method_forensic',
        name: 'Forensic Medicine',
        nameIt: 'Medicina Forense',
        className: 'Investigator',
        description: 'You use medical knowledge. You are trained in Medicine and gain Forensic Acumen and Battle Medicine (extra Hit Points equal to your level, immunity lasts 1 hour).',
        descriptionIt: 'Usi le tue conoscenze mediche. Sei addestrato in Medicina e ottieni Acume Forense e Medicina di Combattimento (Punti Ferita extra pari al tuo livello, l\'immunità dura 1 ora).',
        source: 'Player Core 2',
    },
    {
        id: 'method_interrogation',
        name: 'Interrogation',
        nameIt: 'Interrogatorio',
        className: 'Investigator',
        description: 'You are trained in Diplomacy and gain No Cause for Alarm; you can Pursue a Lead while Making an Impression.',
        descriptionIt: 'Sei addestrato in Diplomazia e ottieni Non C\'È Motivo di Allarmarsi; puoi Seguire una Pista mentre Impressioni qualcuno.',
        source: 'Player Core 2',
    },
    {
        id: 'method_esoterica',
        name: 'Esoterica',
        nameIt: 'Esoterica',
        className: 'Investigator',
        description: 'Palatine Detective class archetype only: replaces the other methodologies. Trained in Occultism or Religion, Quick Identification, and one common divine and one common occult cantrip as innate spells (Intelligence).',
        descriptionIt: 'Solo per l’archetipo di classe Detective Palatino: sostituisce le altre metodologie. Diventi addestrato in Occultismo o Religione, ottieni Identificazione Rapida e un trucchetto comune divino e uno occulto come incantesimi innati a volontà (Intelligenza).',
        source: 'Dark Archive',
    },
];

// Magus Hybrid Studies
const MAGUS_HYBRID_STUDIES: ClassSpecialization[] = [
    {
        id: 'study_aloof_firmament',
        name: 'Aloof Firmament',
        nameIt: 'Firmamento Distaccato',
        className: 'Magus',
        description: 'Light qinggong swordplay: Cat Fall (no shield, light or no armor); in Arcane Cascade you gain Quick Jump and flying or jumping does not trigger reactions; after such a move your next one-handed sword Strike with a free hand deals Cascade extra damage 4/6/8. Conflux spell: Sky Laughs at Waves.',
        descriptionIt: 'Scherma qinggong leggera: Caduta Felina (senza scudo, armatura leggera o assente); nella Cascata Arcana ottieni Salto Rapido e volare o saltare non innesca reazioni; dopo un tale movimento il tuo prossimo Colpo con una spada a una mano e una mano libera infligge danni extra della Cascata 4/6/8. Incantesimo di confluenza: Il Cielo Ride delle Onde.',
        source: 'Lost Omens: Tian Xia Character Guide',
    },
    {
        id: 'study_inexorable_iron',
        name: 'Inexorable Iron',
        nameIt: 'Ferro Inesorabile',
        className: 'Magus',
        description: 'Enormous weapons: entering Arcane Cascade and at the start of each turn in it, wielding a melee weapon in two hands, you gain temporary Hit Points equal to half your level (minimum 1). Conflux spell: Thunderous Strike.',
        descriptionIt: 'Armi enormi: quando entri nella Cascata Arcana e all\'inizio di ogni turno trascorso in essa, impugnando un\'arma da mischia con due mani, ottieni PF temporanei pari a metà del tuo livello (minimo 1). Incantesimo di confluenza: Colpo Fragoroso.',
        source: 'Impossible Magic',
    },
    {
        id: 'study_laughing_shadow',
        name: 'Laughing Shadow',
        nameIt: 'Ombra Ridente',
        className: 'Magus',
        description: 'In Arcane Cascade you gain a +5 ft status bonus to Speed (+10 ft unarmored); striking an off-guard creature with your other hand completely free raises the Cascade extra damage to 3/5/7. Conflux spell: Dimensional Assault.',
        descriptionIt: 'Nella Cascata Arcana ottieni un bonus di status di +1,5 m alla Velocità (+3 m senza armatura); colpire una creatura Impreparata con l\'altra mano completamente libera porta i danni extra della Cascata a 3/5/7. Incantesimo di confluenza: Assalto Dimensionale.',
        source: 'Impossible Magic',
    },
    {
        id: 'study_resurgent_maelstrom',
        name: 'Resurgent Maelstrom',
        nameIt: 'Maelstrom Resurgente',
        className: 'Magus',
        description: 'Improvised weapons: no -2 item penalty, water trait, minimum die d6 (d4 if agile), backstabber (one hand) or forceful (two hands); versatile traits in Arcane Cascade. Conflux spell: Turbulent Tide.',
        descriptionIt: 'Armi improvvisate: nessuna penalità di oggetto di -2, tratto acqua, dado minimo d6 (d4 se agile), vile (una mano) o impeto (due mani); tratti versatile nella Cascata Arcana. Incantesimo di confluenza: Marea Turbolenta.',
        source: 'Lost Omens: Rival Academies',
    },
    {
        id: 'study_sparkling_targe',
        name: 'Sparkling Targe',
        nameIt: 'Rinforziatore Scintillante',
        className: 'Magus',
        description: 'Shield defense: Shield Block; in Arcane Cascade with the shield raised its circumstance bonus also applies to saves against magic, and Shield Block works on magical damage. Conflux spell: Shielding Strike.',
        descriptionIt: 'Difesa con lo scudo: Parare con lo Scudo; nella Cascata Arcana con lo scudo alzato il suo bonus di circostanza si applica anche ai tiri salvezza contro la magia, e Parare con lo Scudo funziona sui danni magici. Incantesimo di confluenza: Colpo Protettivo.',
        source: 'Impossible Magic',
    },
    {
        id: 'study_starlit_span',
        name: 'Starlit Span',
        nameIt: 'Campitura Stellata',
        className: 'Magus',
        description: 'Spellstrike can be a ranged Strike within the first range increment; in Arcane Cascade your ranged attacks ignore the lesser cover of allies. Conflux spell: Shooting Star.',
        descriptionIt: 'Il Colpo Magico può essere un Colpo a distanza entro il primo incremento di gittata; nella Cascata Arcana i tuoi attacchi a distanza ignorano la copertura minore degli alleati. Incantesimo di confluenza: Stella Cadente.',
        source: 'Impossible Magic',
    },
    {
        id: 'study_twisting_tree',
        name: 'Twisting Tree',
        nameIt: 'Albero Tortuoso',
        className: 'Magus',
        description: 'Staff: one-handed it is agile with a d6 die; two-handed it gains parry, reach and trip; free grip change once per round in Arcane Cascade. Conflux spell: Spinning Staff.',
        descriptionIt: 'Bastone: a una mano è agile con un dado d6; a due mani ottiene parata, portata e sbilanciare; cambio di impugnatura gratuito una volta per round nella Cascata Arcana. Incantesimo di confluenza: Bastone Rotante.',
        source: 'Impossible Magic',
    },
    {
        id: 'study_unfurling_brocade',
        name: 'Unfurling Brocade',
        nameIt: 'Vestito Srotolante',
        className: 'Magus',
        description: 'Qi-infused fabric used as a bladed scarf (one-handed d4); in Arcane Cascade it gains grapple and improves Disarm, Grapple and Trip. Conflux spell: Home Among Mulberry Leaves.',
        descriptionIt: 'Tessuto infuso di qi usato come sciarpa tagliente (d4 a una mano); nella Cascata Arcana ottiene afferrare e migliora Disarmare, Lottare e Sbilanciare. Incantesimo di confluenza: Casa tra le Foglie di Gelso.',
        source: 'Lost Omens: Tian Xia Character Guide',
    },
    {
        id: 'study_twofold_tine',
        name: 'Twofold Tine',
        nameIt: 'Doppia Punta',
        className: 'Magus',
        description: 'Magic dances between the two weapons you wield. In Arcane Cascade, a melee Strike also intensifies the stance for a melee weapon in your other hand. Conflux spell: force fling.',
        descriptionIt: 'La magia danza tra le due armi che impugni. Nella Cascata Arcana, un Colpo in mischia intensifica anche la posizione per un\'arma da mischia nell\'altra mano. Incantesimo di confluenza: forza scagliata (force fling).',
        source: 'Impossible Magic',
    },
    {
        id: 'study_volatile_spark',
        name: 'Volatile Spark',
        nameIt: 'Scintilla Volatile',
        className: 'Magus',
        description: 'You blend firearm shots with your magic. Spellstrike can be a ranged firearm Strike within the first range increment; you gain Reloading Cascade. Conflux spell: booming blast.',
        descriptionIt: 'Unisci i colpi di arma da fuoco alla tua magia. Il Colpo Magico può essere un Colpo a distanza con arma da fuoco entro il primo incremento di gittata; ottieni Cascata di Ricarica. Incantesimo di confluenza: Esplosione Rimbombante.',
        source: 'Impossible Magic',
    },
];

// Witch Patrons (id = WITCH_PATRONS slug, the key witchPatron.ts / witchSpells.ts look up)
const WITCH_PATRON_SPECS: ClassSpecialization[] = Object.values(WITCH_PATRONS).map(p => ({
    id: p.id,
    name: p.name,
    nameIt: p.nameIt,
    className: 'Witch',
    description: p.description,
    descriptionIt: p.descriptionIt,
    source: 'Player Core',
}));

// Gunslinger Ways (Remaster; skill/reload/deeds in utils/gunslingerWay.ts)
const GUNSLINGER_WAYS: ClassSpecialization[] = [
    {
        id: 'way_drifter',
        name: 'Way of the Drifter',
        nameIt: 'Via del Vagabondo',
        className: 'Gunslinger',
        description: 'A wanderer with a gun and a melee weapon, winning through mobility and flexible use of weapons. Trained in Acrobatics.',
        descriptionIt: 'Un viandante con arma da fuoco e arma da mischia, che vince con mobilità e uso flessibile delle armi. Addestrato in Acrobazia.',
        source: 'Guns & Gears',
    },
    {
        id: 'way_pistolero',
        name: 'Way of the Pistolero',
        nameIt: 'Via del Pistolero',
        className: 'Gunslinger',
        description: 'A duelist or pistol-twirling entertainer with quick feet and a sharp tongue. Trained in Deception or Intimidation.',
        descriptionIt: 'Un duellante o intrattenitore che fa roteare la pistola, con piedi svelti e lingua tagliente. Addestrato in Inganno o Intimidazione.',
        source: 'Guns & Gears',
    },
    {
        id: 'way_sniper',
        name: 'Way of the Sniper',
        nameIt: 'Via del Cecchino',
        className: 'Gunslinger',
        description: 'Unerring accuracy and a perfectly placed first shot, from hiding or at a distance. Trained in Stealth.',
        descriptionIt: 'Precisione infallibile e primo colpo perfetto, da nascosto o a distanza. Addestrato in Furtività.',
        source: 'Guns & Gears',
    },
    {
        id: 'way_vanguard',
        name: 'Way of the Vanguard',
        nameIt: "Via dell'Avanguardia",
        className: 'Gunslinger',
        description: 'Heavy weapons with wide attack areas to blast through enemy lines and hold the ground. Trained in Athletics.',
        descriptionIt: 'Armi pesanti ad ampia area per aprire brecce nelle linee nemiche e tenere il terreno. Addestrato in Atletica.',
        source: 'Guns & Gears',
    },
    {
        id: 'way_triggerbrand',
        name: 'Way of the Triggerbrand',
        nameIt: 'Via del Triggerbrand',
        className: 'Gunslinger',
        description: 'Firearms that work in melee and at range, with style and flair; grants access to combination weapons. Trained in Thievery.',
        descriptionIt: 'Armi da fuoco efficaci in mischia e a distanza, con stile; dà accesso alle armi combinate. Addestrato in Furto.',
        source: 'Guns & Gears',
    },
    {
        id: 'way_spellshot',
        name: 'Way of the Spellshot',
        nameIt: 'Via dello Spellshot',
        className: 'Gunslinger',
        description: 'Class archetype: blends magic and firearms (energy shots, conjured bullets). Trained in Arcana; Intelligence is your class DC attribute; Spellshot Dedication is your 2nd-level class feat.',
        descriptionIt: 'Archetipo di classe: unisce magia e armi da fuoco (colpi energetici, proiettili evocati). Addestrato in Arcano; Intelligenza è l\'attributo della tua CD di classe; Dedizione dello Spellshot è il tuo talento di classe di 2º livello.',
        source: 'Guns & Gears',
    },
];

// Swashbuckler Styles
const SWASHBUCKLER_STYLES: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(battledancerData, 'Swashbuckler', 'Player Core 2'),
    convertFoundryFeatToSpecialization(braggartData, 'Swashbuckler', 'Player Core 2'),
    convertFoundryFeatToSpecialization(fencerData, 'Swashbuckler', 'Player Core 2'),
    convertFoundryFeatToSpecialization(gymnastData, 'Swashbuckler', 'Player Core 2'),
    convertFoundryFeatToSpecialization(rascalData, 'Swashbuckler', 'Player Core 2'),
    convertFoundryFeatToSpecialization(witData, 'Swashbuckler', 'Player Core 2'),
];

// Alchemist Research Fields - loaded from Foundry VTT data
const ALCHEMIST_RESEARCH_FIELDS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(bomberData, 'Alchemist', 'Player Core 2'),
    convertFoundryFeatToSpecialization(chirurgeonData, 'Alchemist', 'Player Core 2'),
    convertFoundryFeatToSpecialization(mutagenistData, 'Alchemist', 'Player Core 2'),
    convertFoundryFeatToSpecialization(toxicologistData, 'Alchemist', 'Player Core 2'),
];

// Psychic Conscious Minds - loaded from Foundry VTT data
const PSYCHIC_CONSCIOUS_MINDS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(distantGraspData, 'Psychic', 'Dark Archive'),
    convertFoundryFeatToSpecialization(infiniteEyeData, 'Psychic', 'Dark Archive'),
    convertFoundryFeatToSpecialization(oscillatingWaveData, 'Psychic', 'Dark Archive'),
    convertFoundryFeatToSpecialization(silentWhisperData, 'Psychic', 'Dark Archive'),
    convertFoundryFeatToSpecialization(tangibleDreamData, 'Psychic', 'Dark Archive'),
    convertFoundryFeatToSpecialization(unboundStepData, 'Psychic', 'Dark Archive'),
];

// Kineticist Gates - loaded from Foundry VTT data
const KINETICIST_SINGLE_GATES: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(airGateData, 'Kineticist', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(earthGateData, 'Kineticist', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(fireGateData, 'Kineticist', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(metalGateData, 'Kineticist', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(waterGateData, 'Kineticist', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(woodGateData, 'Kineticist', 'Rage of Elements'),
];

// Dual Gate uses same options as single gate
const KINETICIST_DUAL_GATES: ClassSpecialization[] = KINETICIST_SINGLE_GATES;

// Kineticist Gate's Threshold Options
const KINETICIST_GATES_THRESHOLD: ClassSpecialization[] = [
    {
        id: 'expand_the_portal',
        name: 'Expand the Portal',
        nameIt: 'Espandi il Portale',
        className: 'Kineticist',
        description: 'Choose a junction from your current element(s).',
        descriptionIt: 'Scegli una giunzione tra i tuoi elementi attuali.',
        source: 'Rage of Elements',
    },
    {
        id: 'fork_the_path',
        name: 'Fork the Path',
        nameIt: 'Dividi il Sentiero',
        className: 'Kineticist',
        description: 'Choose a new element and gain 1 impulse feat from that element.',
        descriptionIt: 'Scegli un nuovo elemento e ottieni 1 talento di impulso di quell\'elemento.',
        source: 'Rage of Elements',
    },
];

// Kineticist Junctions - these are chosen with "Expand the Portal" option
const KINETICIST_JUNCTIONS: Record<string, ClassSpecialization[]> = {
    'air': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'air_impulse_junction',
            name: 'Air Impulse Junction',
            nameIt: 'Aria: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'air_gate_aura_junction',
            name: 'Air Gate Junction: Aura Junction',
            nameIt: 'Aria: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'air_gate_critical_blast',
            name: 'Air Gate Junction: Critical Blast',
            nameIt: 'Aria: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'air_gate_elemental_resistance',
            name: 'Air Gate Junction: Elemental Resistance',
            nameIt: 'Aria: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'air_gate_skill_junction',
            name: 'Air Gate Junction: Skill Junction',
            nameIt: 'Aria: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
    'earth': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'earth_impulse_junction',
            name: 'Earth Impulse Junction',
            nameIt: 'Terra: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'earth_gate_aura_junction',
            name: 'Earth Gate Junction: Aura Junction',
            nameIt: 'Terra: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'earth_gate_critical_blast',
            name: 'Earth Gate Junction: Critical Blast',
            nameIt: 'Terra: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'earth_gate_elemental_resistance',
            name: 'Earth Gate Junction: Elemental Resistance',
            nameIt: 'Terra: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'earth_gate_skill_junction',
            name: 'Earth Gate Junction: Skill Junction',
            nameIt: 'Terra: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
    'fire': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'fire_impulse_junction',
            name: 'Fire Impulse Junction',
            nameIt: 'Fuoco: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'fire_gate_aura_junction',
            name: 'Fire Gate Junction: Aura Junction',
            nameIt: 'Fuoco: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'fire_gate_critical_blast',
            name: 'Fire Gate Junction: Critical Blast',
            nameIt: 'Fuoco: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'fire_gate_elemental_resistance',
            name: 'Fire Gate Junction: Elemental Resistance',
            nameIt: 'Fuoco: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'fire_gate_skill_junction',
            name: 'Fire Gate Junction: Skill Junction',
            nameIt: 'Fuoco: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
    'metal': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'metal_impulse_junction',
            name: 'Metal Impulse Junction',
            nameIt: 'Metallo: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'metal_gate_aura_junction',
            name: 'Metal Gate Junction: Aura Junction',
            nameIt: 'Metallo: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'metal_gate_critical_blast',
            name: 'Metal Gate Junction: Critical Blast',
            nameIt: 'Metallo: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'metal_gate_elemental_resistance',
            name: 'Metal Gate Junction: Elemental Resistance',
            nameIt: 'Metallo: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'metal_gate_skill_junction',
            name: 'Metal Gate Junction: Skill Junction',
            nameIt: 'Metallo: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
    'water': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'water_impulse_junction',
            name: 'Water Impulse Junction',
            nameIt: 'Acqua: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'water_gate_aura_junction',
            name: 'Water Gate Junction: Aura Junction',
            nameIt: 'Acqua: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'water_gate_critical_blast',
            name: 'Water Gate Junction: Critical Blast',
            nameIt: 'Acqua: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'water_gate_elemental_resistance',
            name: 'Water Gate Junction: Elemental Resistance',
            nameIt: 'Acqua: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'water_gate_skill_junction',
            name: 'Water Gate Junction: Skill Junction',
            nameIt: 'Acqua: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
    'wood': [
        // Base junction (automatically gained with Single Gate)
        {
            id: 'wood_impulse_junction',
            name: 'Wood Impulse Junction',
            nameIt: 'Legno: Giunzione impulso',
            className: 'Kineticist',
            description: 'Base junction gained with Single Gate. Unlocks your elemental impulses.',
            descriptionIt: 'Giunzione di base ottenuta con il Portale Singolo. Sblocca i tuoi impulsi elementali.',
            source: 'Rage of Elements',
        },
        // Gate's Threshold junctions (levels 5, 9, 13, 17)
        {
            id: 'wood_gate_aura_junction',
            name: 'Wood Gate Junction: Aura Junction',
            nameIt: 'Legno: Giunzione aura',
            className: 'Kineticist',
            description: 'Impulses that create persistent auras or emanations.',
            descriptionIt: 'Impulsi che creano aure o emanazioni persistenti.',
            source: 'Rage of Elements',
        },
        {
            id: 'wood_gate_critical_blast',
            name: 'Wood Gate Junction: Critical Blast',
            nameIt: 'Legno: Colpo critico',
            className: 'Kineticist',
            description: 'Impulses that modify your blast on a critical hit.',
            descriptionIt: 'Impulsi che modificano il tuo getto in caso di colpo critico.',
            source: 'Rage of Elements',
        },
        {
            id: 'wood_gate_elemental_resistance',
            name: 'Wood Gate Junction: Elemental Resistance',
            nameIt: 'Legno: Resistenza elementale',
            className: 'Kineticist',
            description: 'Impulses that provide resistance to your element.',
            descriptionIt: 'Impulsi che forniscono resistenza al tuo elemento.',
            source: 'Rage of Elements',
        },
        {
            id: 'wood_gate_skill_junction',
            name: 'Wood Gate Junction: Skill Junction',
            nameIt: 'Legno: Giunzione abilità',
            className: 'Kineticist',
            description: 'Impulses that enhance skills or skill checks.',
            descriptionIt: 'Impulsi che potenziano le abilità o le prove di abilità.',
            source: 'Rage of Elements',
        },
    ],
};

// Get the base junction for an element (automatically gained with Single Gate)
export function getBaseJunctionForElement(element: string): string | null {
    const junctions = KINETICIST_JUNCTIONS[element];
    if (junctions && junctions.length > 0) {
        return junctions[0].id; // First junction is the base one (Element Impulse Junction)
    }
    return null;
}

// Inventor Innovations - loaded from Foundry VTT data
const INVENTOR_INNOVATIONS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(armorInnovationData, 'Inventor', 'Guns & Gears'),
    convertFoundryFeatToSpecialization(constructInnovationData, 'Inventor', 'Guns & Gears'),
    convertFoundryFeatToSpecialization(weaponInnovationData, 'Inventor', 'Guns & Gears'),
    // Munitions Master class archetype: replaces the innovation with a light mortar (needs Munitions Master Dedication)
    convertFoundryFeatToSpecialization(lightMortarInnovationData, 'Inventor', 'Battlecry!'),
];

// Thaumaturge Implements - loaded from Foundry VTT data
const THAUMATURGE_IMPLEMENTS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(amuletData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(bellData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(censerData, 'Thaumaturge', 'Lost Omens Cheliax, Infernal Inheritance'),
    convertFoundryFeatToSpecialization(chaliceData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(lanternData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(mirrorData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(regaliaData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(shieldData, 'Thaumaturge', 'Battlecry!'),
    convertFoundryFeatToSpecialization(tomeData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(wandData, 'Thaumaturge', 'Dark Archive'),
    convertFoundryFeatToSpecialization(weaponData, 'Thaumaturge', 'Dark Archive'),
];

// Wizard Arcane Schools - loaded from Foundry VTT data
const WIZARD_ARCANE_SCHOOLS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(elementalSchoolData, 'Wizard', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(schoolOfArsGrammaticaData, 'Wizard', 'Dark Archive'),
    convertFoundryFeatToSpecialization(schoolOfBattleMagicData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfCivicWizardryData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfGatesData, 'Wizard', 'Dark Archive'),
    convertFoundryFeatToSpecialization(schoolOfKalistradeData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfMagicalTechnologiesData, 'Wizard', 'Guns & Gears'),
    convertFoundryFeatToSpecialization(schoolOfMentalismData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfProteanFormData, 'Wizard', 'Dark Archive'),
    convertFoundryFeatToSpecialization(schoolOfRedMantisMagicData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfRootedWisdomData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(schoolOfTheBoundaryData, 'Wizard', 'Dark Archive'),
    convertFoundryFeatToSpecialization(schoolOfTheReclamationData, 'Wizard', 'Dark Archive'),
    convertFoundryFeatToSpecialization(schoolOfUnifiedMagicalTheoryData, 'Wizard', 'Player Core'),
];

// Wizard Arcane Theses - loaded from Foundry VTT data
const WIZARD_ARCANE_THESES: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(experimentalSpellshapingData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(improvedFamiliarAttunementData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(spellBlendingData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(spellSubstitutionData, 'Wizard', 'Player Core'),
    convertFoundryFeatToSpecialization(staffNexusData, 'Wizard', 'Player Core'),
];

// Summoner Eidolons - loaded from Foundry VTT data
const SUMMONER_EIDOLONS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(aberrantEidolonData, 'Summoner', 'Impossible Magic'),
    convertFoundryFeatToSpecialization(angelEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(angerPhantomEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(beastEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(constructEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(demonEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(devotionPhantomEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(dragonEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(elementalEidolonData, 'Summoner', 'Rage of Elements'),
    convertFoundryFeatToSpecialization(feyEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(oozeEidolonData, 'Summoner', 'Impossible Magic'),
    convertFoundryFeatToSpecialization(plantEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(psychopompEidolonData, 'Summoner', 'Secrets of Magic'),
    convertFoundryFeatToSpecialization(swarmEidolonData, 'Summoner', 'Battlecry!'),
    convertFoundryFeatToSpecialization(undeadEidolonData, 'Summoner', 'Impossible Magic'),
];

// Animist Animistic Practices - loaded from Foundry VTT data
const ANIMIST_ANIMISTIC_PRACTICES: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(liturgistData, 'Animist', 'War of Immortals'),
    convertFoundryFeatToSpecialization(mediumData, 'Animist', 'War of Immortals'),
    convertFoundryFeatToSpecialization(seerData, 'Animist', 'War of Immortals'),
    convertFoundryFeatToSpecialization(shamanData, 'Animist', 'War of Immortals'),
];

// Necromancer Fatal Methods and Grim Fascinations - loaded from Foundry VTT data
const NECROMANCER_FATAL_METHODS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(necroPuppeteerData, 'Necromancer', 'Impossible Magic', { nameIt: 'Burattinaio' }),
    convertFoundryFeatToSpecialization(necroReaperData, 'Necromancer', 'Impossible Magic', { nameIt: 'Mietitore' }),
];
const NECROMANCER_GRIM_FASCINATIONS: ClassSpecialization[] = [
    convertFoundryFeatToSpecialization(necroBloodData, 'Necromancer', 'Impossible Magic', { nameIt: 'Sangue' }),
    convertFoundryFeatToSpecialization(necroBoneData, 'Necromancer', 'Impossible Magic', { nameIt: 'Ossa' }),
    convertFoundryFeatToSpecialization(necroFleshData, 'Necromancer', 'Impossible Magic', { nameIt: 'Carne' }),
    convertFoundryFeatToSpecialization(necroSpiritData, 'Necromancer', 'Impossible Magic', { nameIt: 'Spirito' }),
];

// All class specializations by class name (not ID)
export const CLASS_SPECIALIZATIONS_BY_NAME: Record<string, ClassSpecializationType[]> = {
    'Bard': [
        {
            id: 'bard_muses',
            name: 'Muse',
            nameIt: 'Musa',
            className: 'Bard',
            tag: 'bard-muse',
            options: BARD_MUSES,
        },
    ],
    'Cleric': [
        {
            id: 'cleric_doctrines',
            name: 'Doctrine',
            nameIt: 'Dottrina',
            className: 'Cleric',
            tag: 'cleric-doctrine',
            options: CLERIC_DOCTRINES,
        },
    ],
    'Barbarian': [
        {
            id: 'barbarian_instincts',
            name: 'Instinct',
            nameIt: 'Istinto',
            className: 'Barbarian',
            tag: 'barbarian-instinct',
            options: BARBARIAN_INSTINCTS,
        },
    ],
    'Sorcerer': [
        {
            id: 'sorcerer_bloodlines',
            name: 'Bloodline',
            nameIt: 'Linea di Sangue',
            className: 'Sorcerer',
            tag: 'sorcerer-bloodline',
            options: SORCERER_BLOODLINES,
        },
    ],
    'Champion': [
        {
            id: 'champion_causes',
            name: 'Cause',
            nameIt: 'Causa',
            className: 'Champion',
            tag: 'champion-cause',
            options: CHAMPION_CAUSES,
        },
    ],
    'Druid': [
        {
            id: 'druid_orders',
            name: 'Order',
            nameIt: 'Ordine',
            className: 'Druid',
            tag: 'druid-order',
            options: DRUID_ORDERS,
        },
    ],
    'Ranger': [
        {
            id: 'ranger_edges',
            name: "Hunter's Edge",
            nameIt: 'Vantaggio del Cacciatore',
            className: 'Ranger',
            tag: 'ranger-hunters-edge',
            options: RANGER_EDGES,
        },
    ],
    'Rogue': [
        {
            id: 'rogue_rackets',
            name: 'Racket',
            nameIt: 'Racket',
            className: 'Rogue',
            tag: 'rogue-racket',
            options: ROGUE_RACKETS,
        },
    ],
    'Oracle': [
        {
            id: 'oracle_mysteries',
            name: 'Mystery',
            nameIt: 'Mistero',
            className: 'Oracle',
            tag: 'oracle-mystery',
            options: ORACLE_MYSTRIES,
        },
    ],
    'Investigator': [
        {
            id: 'investigator_methodologies',
            name: 'Methodology',
            nameIt: 'Metodologia',
            className: 'Investigator',
            tag: 'investigator-methodology',
            options: INVESTIGATOR_METHODOLOGIES,
        },
    ],
    'Magus': [
        {
            id: 'magus_hybrid_studies',
            name: 'Hybrid Study',
            nameIt: 'Studio Ibrido',
            className: 'Magus',
            tag: 'magus-hybrid-study',
            options: MAGUS_HYBRID_STUDIES,
        },
    ],
    'Witch': [
        {
            id: 'witch_patrons',
            name: 'Patron',
            nameIt: 'Patrono',
            className: 'Witch',
            tag: 'witch-patron',
            options: WITCH_PATRON_SPECS,
        },
    ],
    'Gunslinger': [
        {
            id: 'gunslinger_ways',
            name: 'Way',
            nameIt: 'Via',
            className: 'Gunslinger',
            tag: 'gunslinger-way',
            options: GUNSLINGER_WAYS,
        },
    ],
    'Swashbuckler': [
        {
            id: 'swashbuckler_styles',
            name: 'Style',
            nameIt: 'Stile',
            className: 'Swashbuckler',
            tag: 'swashbuckler-style',
            options: SWASHBUCKLER_STYLES,
        },
    ],
    'Alchemist': [
        {
            id: 'alchemist_research_fields',
            name: 'Research Field',
            nameIt: 'Campo di Ricerca',
            className: 'Alchemist',
            tag: 'alchemist-research-field',
            options: ALCHEMIST_RESEARCH_FIELDS,
        },
    ],
    'Psychic': [
        {
            id: 'psychic_conscious_minds',
            name: 'Conscious Mind',
            nameIt: 'Mente Cosciente',
            className: 'Psychic',
            tag: 'psychic-conscious-mind',
            options: PSYCHIC_CONSCIOUS_MINDS,
        },
    ],
    'Kineticist': [
        {
            id: 'kineticist_single_gate',
            name: 'Single Gate',
            nameIt: 'Portale Singolo',
            className: 'Kineticist',
            tag: 'kineticist-single-gate',
            options: KINETICIST_SINGLE_GATES,
            maxSelections: 1,
        },
        {
            id: 'kineticist_dual_gate',
            name: 'Dual Gate',
            nameIt: 'Doppio Portale',
            className: 'Kineticist',
            tag: 'kineticist-dual-gate',
            options: KINETICIST_DUAL_GATES,
            maxSelections: 2,
        },
        {
            id: 'kineticist_gates_threshold',
            name: "Gate's Threshold",
            nameIt: "Soglia del Portale",
            className: 'Kineticist',
            tag: 'kineticist-gates-threshold',
            options: KINETICIST_GATES_THRESHOLD,
            maxSelections: 1,
        },
    ],
    'Inventor': [
        {
            id: 'inventor_innovations',
            name: 'Innovation',
            nameIt: 'Innovazione',
            className: 'Inventor',
            tag: 'inventor-innovation',
            options: INVENTOR_INNOVATIONS,
        },
    ],
    'Thaumaturge': [
        {
            id: 'thaumaturge_implements',
            name: 'Implement',
            nameIt: 'Implemento',
            className: 'Thaumaturge',
            tag: 'thaumaturge-implement',
            options: THAUMATURGE_IMPLEMENTS,
        },
    ],
    'Wizard': [
        {
            id: 'wizard_arcane_schools',
            name: 'Arcane School',
            nameIt: 'Scuola Arcana',
            className: 'Wizard',
            tag: 'wizard-arcane-school',
            options: WIZARD_ARCANE_SCHOOLS,
        },
        {
            id: 'wizard_arcane_theses',
            name: 'Arcane Thesis',
            nameIt: 'Tesi Arcana',
            className: 'Wizard',
            tag: 'wizard-arcane-thesis',
            options: WIZARD_ARCANE_THESES,
        },
    ],
    'Summoner': [
        {
            id: 'summoner_eidolons',
            name: 'Eidolon',
            nameIt: 'Eidolon',
            className: 'Summoner',
            tag: 'summoner-eidolon',
            options: SUMMONER_EIDOLONS,
        },
    ],
    'Necromancer': [
        {
            id: 'necromancer_fatal_methods',
            name: 'Fatal Method',
            nameIt: 'Metodo Fatale',
            className: 'Necromancer',
            tag: 'necromancer-fatal-method',
            options: NECROMANCER_FATAL_METHODS,
        },
        {
            id: 'necromancer_grim_fascinations',
            name: 'Grim Fascination',
            nameIt: 'Fascinazione Macabra',
            className: 'Necromancer',
            tag: 'necromancer-grim-fascination',
            options: NECROMANCER_GRIM_FASCINATIONS,
        },
    ],
    'Animist': [
        {
            id: 'animist_animistic_practices',
            name: 'Animistic Practice',
            nameIt: 'Pratica Animistica',
            className: 'Animist',
            tag: 'animist-animistic-practice',
            options: ANIMIST_ANIMISTIC_PRACTICES,
        },
    ],
};

// Classes that don't have specializations or have complex/unsupported systems
const _CLASSES_WITHOUT_SPECIALIZATIONS = [
    'Fighter', // No specialization by design
    'Monk', // No specialization by design
    'Guardian', // No specialization by design
    // Newer classes without simple specializations or insufficient data
    'Exemplar', // Requires multi-select system (3 ikons) - see TODO-EXEMPLAR.md
    'Commander', // Requires multi-select system (3 tactics) - see TODO-COMMANDER.md
];

/**
 * Get specializations for a specific class by ID
 */
export function getSpecializationsForClass(classId: string): ClassSpecializationType[] {
    const className = getClassNameById(classId);
    if (!className) return [];
    const types = CLASS_SPECIALIZATIONS_BY_NAME[className] || [];
    // Custom Pack specials of a subclass type are extra options of the matching type
    if (getCustomSpecials().length === 0) return types;
    return types.map((type, i) => {
        const extra = getCustomSpecializationOptions(className, type.name, i === 0);
        return extra.length ? { ...type, options: [...type.options, ...extra] } : type;
    });
}

/**
 * Check if a class has specializations by ID
 */
export function classHasSpecializations(classId: string): boolean {
    const className = getClassNameById(classId);
    if (!className) return false;
    return className in CLASS_SPECIALIZATIONS_BY_NAME;
}

/**
 * Get specialization by ID
 */
export function getSpecializationById(specializationId: string): ClassSpecialization | null {
    if (isCustomId(specializationId)) {
        const spec = getCustomSpecialById(specializationId);
        const mapping = spec && CUSTOM_SPECIAL_SUBCLASS_TYPES[spec.specialType];
        return spec && mapping
            ? { id: spec.id, name: spec.name, nameIt: spec.nameIt, className: mapping.className, description: spec.description, descriptionIt: spec.descriptionIt, source: 'Custom Pack' }
            : null;
    }
    for (const className in CLASS_SPECIALIZATIONS_BY_NAME) {
        for (const specType of CLASS_SPECIALIZATIONS_BY_NAME[className]) {
            const found = specType.options.find(opt => opt.id === specializationId);
            if (found) return found;
        }
    }
    return null;
}

/**
 * Get a default specialization for a class by class ID
 * Returns the first (most common) specialization for each class
 */
export function getDefaultSpecializationForClass(classId: string): string | null {
    const specializations = getSpecializationsForClass(classId);
    if (specializations.length === 0 || specializations[0].options.length === 0) {
        return null;
    }
    // Return the first specialization option (usually the most common/basic one)
    return specializations[0].options[0].id;
}

/**
 * Map Kineticist gate IDs to their element traits
 */
export function getKineticistElementFromGateId(gateId: string): string | null {
    // First, try to get the specialization and use its name
    const spec = getSpecializationById(gateId);
    if (spec) {
        const elementMap: Record<string, string> = {
            'air': 'air',
            'earth': 'earth',
            'fire': 'fire',
            'metal': 'metal',
            'water': 'water',
            'wood': 'wood',
        };

        // The English name carries the element word (the Italian one does not)
        const nameToCheck = spec.name.toLowerCase();
        for (const [element, trait] of Object.entries(elementMap)) {
            if (nameToCheck.includes(element)) {
                return trait;
            }
        }
    }

    // Fallback: try to match by element name in the ID
    const elementMap: Record<string, string> = {
        'air': 'air',
        'earth': 'earth',
        'fire': 'fire',
        'metal': 'metal',
        'water': 'water',
        'wood': 'wood',
    };

    const lowerId = gateId.toLowerCase();
    for (const [element, trait] of Object.entries(elementMap)) {
        if (lowerId.includes(element)) {
            return trait;
        }
    }

    return null;
}

/**
 * Get junctions for a specific Kineticist element
 */
export function getKineticistJunctionsForElement(element: string): ClassSpecialization[] {
    return KINETICIST_JUNCTIONS[element] || [];
}
