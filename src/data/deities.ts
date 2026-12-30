/**
 * Deities for Pathfinder 2e: every deity, pantheon, covenant and philosophy of the Foundry pf2e pack
 * (generated into deitiesData.json by scripts/generate-deities.mjs, bundled in the game-data blob), plus our Italian names.
 * Long descriptions are intentionally not shown in the app (user decision 2026-11-12).
 */

import type { Deity, DeityData, DeityRef } from '../types/deity';
import { GameDataNotReadyError, getGameData } from './gameDataStore';
import { skills as SKILLS } from './skills';
import { getContentNameIt } from './translations';

/** Italian deity names, where they differ from the English one (unofficial, see translations.ts) */
const DEITY_NAME_IT: Record<string, string> = {
    'Asmodeus': 'Asmodeo',
    'Atheists and Free Agents': 'Atei e Agenti Liberi',
    // Lotto N2 (2026-11-25, approvati dall'utente; docs/report/lotto-n1-proposte.md): epiteti, titoli e organizzazioni tradotti, nomi propri invariati (Set, Sun Wukong, Teki Stronggut, Lady Razor, The Godclaw)
    'Black Butterfly': 'Farfalla Nera',
    'Breath of the Endless Sky': 'Respiro del Cielo Infinito',
    'Children of the Night': 'Figli della Notte',
    'Conqueror Worm': 'Verme Conquistatore',
    'Cosmic Caravan': 'Carovana Cosmica',
    'Esoteric Order of the Palatine Eye': "Ordine Esoterico dell'Occhio Palatino",
    'Essence Dancers': "Danzatori dell'Essenza",
    'Eyes That Watch': 'Occhi che Vegliano',
    'Faith in the Fallen': 'Fede nei Caduti',
    "Fortune's Fate": 'Destino della Fortuna',
    'God Calling': 'Richiamo del Dio',
    'Good Neighbors': 'Buoni Vicini',
    'Grandmother Spider': 'Nonna Ragno',
    'Grasping Iovett': "Iovett l'Avido",
    "Gravelady's Guard": 'Guardia della Signora delle Tombe',
    'Green Faith': 'Fede Verde',
    'Green Man': 'Uomo Verde',
    'Guardians of the Sacred Self': 'Guardiani del Sé Sacro',
    'Hearth and Harvest': 'Focolare e Raccolto',
    'Immaculate Growth': 'Crescita Immacolata',
    'Insight of Ego Triumphant': "Intuizione dell'Ego Trionfante",
    'Laws of Mortality': 'Leggi della Mortalità',
    'Light of the Everlasting Flame': 'Luce della Fiamma Eterna',
    'Lissala (The Order of Virtue)': "Lissala (L'Ordine della Virtù)",
    'Mother Vulture': 'Madre Avvoltoio',
    'Nameless': 'Senza Nome',
    'Nyarlathotep (Haunter in the Dark)': "Nyarlathotep (Il Frequentatore dell'Oscurità)",
    'Nyarlathotep (The Crawling Chaos)': 'Nyarlathotep (Il Caos Strisciante)',
    'Nyarlathotep (The Faceless Sphinx)': 'Nyarlathotep (La Sfinge Senza Volto)',
    'Nyarlathotep (The Veiled Voice)': 'Nyarlathotep (La Voce Velata)',
    'Pillars of Knowledge': 'Pilastri della Conoscenza',
    'Radiant Prism': 'Prisma Radioso',
    'Reshmit of the Heavy Voice': 'Reshmit dalla Voce Pesante',
    "Seafarers' Hope": 'Speranza dei Naviganti',
    'Shadow Cabinet': 'Gabinetto delle Ombre',
    'Shapes of the Fading Luster': 'Forme del Lustro Sbiadito',
    'Sky Keepers': 'Custodi del Cielo',
    "Sorrow's Sword": 'Spada del Dolore',
    'Stag Mother of the Forest of Stones': 'Madre Cervo della Foresta di Pietre',
    "Stone's Blood": 'Sangue della Pietra',
    'Surveyors of the Deep': 'Esploratori delle Profondità',
    'Talons of the Godclaw': "Artigli del Dio Artiglio",
    'The Godclaw': "L'Artiglio Divino",
    'The Anointing of Kings': "L'Unzione dei Re",
    'The Battered Chains': 'Le Catene Malconce',
    'The Circle of the Damned': 'Il Cerchio dei Dannati',
    'The Curtain Call': 'La Chiamata alla Ribalta',
    'The Deliberate Journey': 'Il Viaggio Deliberato',
    'The Devourer': 'Il Divoratore',
    'The Divine Dare': 'La Sfida Divina',
    'The Endless Road': 'La Strada Infinita',
    "The Enlightened Scholar's Path": 'Il Sentiero dello Studioso Illuminato',
    'The Freeing Flame': 'La Fiamma Liberatrice',
    'The Green Mother': 'La Madre Verde',
    'The Lady of the North Star': 'La Signora della Stella Polare',
    'The Lantern King': 'Il Re delle Lanterne',
    'The Last Breath': "L'Ultimo Respiro",
    'The Lost Prince': 'Il Principe Perduto',
    'The Offering Plate': 'Il Piatto delle Offerte',
    'The Pale Horse': 'Il Cavallo Pallido',
    'The Path of the Heavens': 'Il Sentiero dei Cieli',
    'The Readied Strike': 'Il Colpo Preparato',
    'The Resplendent Court': 'La Corte Splendente',
    'The Spirit Wall': 'Il Muro degli Spiriti',
    'The Tides of Chaos': 'Le Maree del Caos',
    'Touch of the Sun': 'Tocco del Sole',
    'Treasures of the Eternal Delve': "Tesori dell'Eterno Scavo",
    'Treerazer': 'Fitànatos', // nome dell'editore italiano (utente 2026-12-23)
    'Urban Prosperity': 'Prosperità Urbana',
    'Vermilion Mother': 'Madre Vermiglia',
    'Wards of the Pharaoh': 'Protezioni del Faraone',
    'Waves of the Boundless Sea': 'Onde del Mare Sconfinato',
    'Weight of the World': 'Peso del Mondo',
    'Wheels of Innovation': "Ruote dell'Innovazione",
    'Whispering Way': 'Via Sussurrante',
    // Lotto 2P (approvati dall'utente 2026-11-28; docs/report/proposte-nomi-fix.md, gruppo 3): pantheon, patti, filosofie e nomi doppi
    'Keepers of the Hearth': 'Custodi del Focolare',
    "The Laborer's Bastion": 'Il Baluardo del Lavoratore',
    'The Perplexing Jest': 'La Burla Sconcertante',
    'Demon Bringers': 'Portatori di Demoni',
    'Sovyrian Conclave': 'Conclave di Sovyrian',
    'Blooms of the Spreading Weald': 'Fioriture della Selva che si Espande',
    'Rivethun': 'Rivethun',
    'The Pandemonia': 'Le Pandemonie',
    'Prophecies of Kalistrade': 'Profezie di Kalistrade',
    'Sangpotshi': 'Sangpotshi',
    'Shoanti Animism': 'Animismo Shoanti',
    'Upion and Warrik': 'Upion e Warrik',
    'Mugura and Nrithu': 'Mugura e Nrithu',
    'Srikalis, Sritaming, and Sribaril': 'Srikalis, Sritaming e Sribaril',
};

/** Italian names of favored weapons (by Foundry weapon slug) */
const WEAPON_NAME_IT: Record<string, string> = {
    'greatsword': 'Spadone',
    'longsword': "Spada d'Arme",
    'mace': 'Mazza',
    'starknife': 'Astrum',
    'shield-boss': 'Umbone per Scudo',
    'crossbow': 'Balestra',
    'trident': 'Tridente',
    'whip': 'Frusta',
    'flail': 'Mazzafrusto',
    'fist': 'Pugno',
    'jaws': 'Fauci',
    'claw': 'Artiglio',
    'nails': 'Unghie',
    'fangs': 'Zanne',
    'alchemical-bomb': 'Bomba Alchemica',
    'dagger': 'Pugnale',
    'scimitar': 'Scimitarra',
    'spiked-chain': 'Catena Chiodata',
};

/** Ids stored by older versions of the app (hand-written deity list) */
const LEGACY_DEITY_IDS: Record<string, string> = {
    'deity-ercil': 'deity-erastil',
};

function toDeity(d: DeityData): Deity {
    const { weapons, skills, domains, ...rest } = d;
    // nameIt lazy: the bulk Italian equipment file loads asynchronously, possibly after this runs
    const favoredWeapons: DeityRef[] = (weapons || []).map(w => ({
        ...w,
        get nameIt() { return getContentNameIt('equipment', w.name) ?? WEAPON_NAME_IT[w.id]; },
    }));
    const skillRefs: DeityRef[] = (skills || []).map(id => {
        const s = SKILLS.find(x => x.id === id);
        return { id, name: s?.name ?? id, nameIt: s?.nameIt };
    });
    return {
        ...rest,
        nameIt: DEITY_NAME_IT[d.name],
        categories: [d.group],
        domains: domains || [],
        favoredWeapons,
        favoredWeapon: favoredWeapons[0],
        skills: skillRefs,
        skill: skillRefs[0],
    };
}

let deities: Deity[] | undefined;
let byId: Map<string, Deity> | undefined;

/**
 * The generated deity records (deitiesData.json), from the game-data blob: the 440 KB array is not in the startup chunk any more.
 * Throws GameDataNotReadyError before loadGameData() resolves (read inside the functions, never at module level).
 */
export function getDeityData(): DeityData[] {
    const file = getGameData('getDeities').deities?.['./deitiesData.json'];
    // A blob without the file (old or broken) is "not ready", never an empty list
    if (!file) throw new GameDataNotReadyError('getDeities');
    return file.default as DeityData[];
}

/**
 * Get all deities
 */
export function getDeities(): Deity[] {
    return (deities ??= getDeityData().map(toDeity));
}

/**
 * Get a specific deity by ID (also accepts the Foundry _id and legacy ids)
 */
export function getDeityById(id: string): Deity | undefined {
    if (!byId) {
        byId = new Map();
        for (const d of getDeities()) {
            byId.set(d.id, d);
            byId.set(d.rawId, d);
        }
    }
    return byId.get(LEGACY_DEITY_IDS[id] ?? id);
}
