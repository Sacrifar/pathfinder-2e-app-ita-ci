/**
 * Guardia: un solo nome italiano per lo stesso privilegio o talento. Una stessa chiave inglese presente in più tabelle nome → nome italiano
 * (privilegi di classe, talenti scritti a mano, privilegi di stirpe, nomi in blocco di feats.it.json) deve avere la stessa resa.
 * Caso di partenza: Evasive Reflexes era «Riflessi Evasivi» tra i privilegi e «Riflessi Elusivi» tra i talenti.
 * feats.it.json si legge dal file: la mappa in memoria (`contentTranslationFiles`) è condivisa tra i test, che a volte la riempiono a mano.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classFeatureNamesIt, getClassFeatureNameIt } from './classFeatureNamesIt';
import {
    ancestryFeatureTranslations,
    druidFeatTranslations,
    featTranslations,
    getContentNameIt,
    investigatorFeatTranslations,
    rangerFeatTranslations,
    thaumaturgeFeatTranslations,
    thaumaturgeImplementTranslations,
} from './translations';
import { abilityNameIt } from '../utils/summonLocalization';

/**
 * Divergenze note, in attesa di una decisione sul nome («da decidere»): chiave inglese → rese attuali, tabella per tabella.
 * Vuoto dal 2026-12-10: una divergenza nuova si corregge, oppure si aggiunge qui finché il nome non è deciso.
 */
const DA_DECIDERE: Record<string, string> = {};

/** Privilegi di classe decisi il 2026-12-10 (coordinatore): il nome è lo stesso da qualunque tabella si legga. */
const PRIVILEGI_DECISI: Record<string, string> = {
    'Advanced Design': 'Progetto Avanzato',
    'Earned Resilience': 'Resilienza Conquistata',
    'Evasive Reflexes': 'Riflessi Evasivi',
    'Grave Spells': 'Incantesimi Sepolcrali',
    'Greater Rogue Reflexes': 'Riflessi della Canaglia Superiori',
    'Greater Runic Optimization': 'Ottimizzazione Runica Maggiore',
    'Light Armor Expertise': 'Esperienza con le Armature Leggere',
    'Light Armor Mastery': 'Maestria con le Armature Leggere',
    'Master Tricks': 'Trucchi Magistrali',
    'Mastery of Life and Death': 'Padronanza di Vita e Morte',
    'Mental Wards': 'Difese Mentali',
    'Necromancer Spellcasting': 'Lanciare Incantesimi da Necromante',
    'Perception Legend': 'Percezione Leggendaria',
    'Perception Mastery': 'Percezione Magistrale',
    'Undead Lore': 'Sapienza dei Non Morti',
    'Undying Resilience': 'Resilienza Imperitura',
};

/** Talenti decisi il 2026-12-10 (coordinatore; «Richiamo del Sangue Vitale» approvato dall'utente il 2026-11-28, D11). */
const TALENTI_DECISI: Record<string, string> = {
    "Ally's Shelter": "Rifugio dell'Alleato",
    "Ancestor's Rage": "Furia dell'Antenato",
    "Armiger's Protection": "Protezione dell'Armigero",
    "Azaersi's Roads": 'Le Strade di Azaersi',
    "Calaca's Showstopper": 'Numero Straordinario della Calaca',
    "Can't Fall Here": 'Qui Non Cadi',
    "Caretaker's Restoration": 'Restauro del Custode',
    "Clan's Edge": 'Filo del Clan',
    "Companion's Cry": 'Richiamo del Compagno',
    "Conductor's Redirection": 'Deviazione del Conduttore',
    "Ember's Eyes": 'Occhi di Brace',
    "Empiricist's Eye": "Occhio dell'Empirista",
    "Everyone's a Suspect": 'Tutti Sono Sospettati',
    "Fane's Fourberie": 'Furfanteria di Fane',
    "Harbinger's Caw": "Gracchio dell'Araldo",
    "Healer's Halo": 'Aureola del Guaritore',
    "Hellbreaker's Resolve": 'Determinazione dello Spezzainferno',
    "Jotun's Restoration": 'Restauro del Jotun',
    "Liberty's Devotion": 'Devozione alla Libertà',
    "Lifeblood's Call": 'Richiamo del Sangue Vitale',
    "Maiden's Mending": 'Guarigione della Fanciulla',
    "Make 'Em Sweat": 'Falli Sudare',
    'Mobile Shot Stance': 'Posizione da Tiro in Movimento',
    "Morrigna's Spider Affinity": 'Affinità coi Ragni della Morrigna',
    "Nosoi's Mask": 'Maschera del Nosoi',
    "Olethros's Decree": "Decreto dell'Olethros",
    "Pirate's Pet": 'Animale da Compagnia del Pirata',
    "Ranger's Bramble": 'Rovo del Ranger',
    "Reel 'Em In": 'Tirali a Te',
    "Scalpel's Point": 'Punta del Bisturi',
    "Scout's Warning": "Avvertimento dell'Esploratore",
    "Shoki's Argument": 'Argomento dello Shoki',
    "Stella's Stab and Snag": 'Pugnalata e Strappo di Stella',
    "Stonemason's Eye": 'Occhio da Muratore',
    "Storm's Lash": 'Frusta della Tempesta',
    "Tangle-Tongue's Wit": 'Arguzia della Lingua Aggrovigliata',
    "That's Odd": 'È Strano',
    "Thaumaturge's Demesne": 'Dominio del Taumaturgo',
    "Thaumaturge's Investiture": 'Investitura del Taumaturgo',
    "The Moon Weaver's Art": "L'Arte del Tessitore di Luna",
    "This is What it's Like to Die": "Ecco Com'è Morire",
    "Tomb-Watcher's Glare": 'Sguardo del Guardiano della Tomba',
    "True Dragon's Flight": 'Volo del Vero Drago',
    'Unlimited Demesne': 'Dominio Illimitato',
    "Warden's Boon": 'Dono del Guardiano',
    "Wolf in Sheep's Clothing": 'Lupo in Veste di Pecora',
    "Yamaraj's Grandeur": 'Grandiosità dello Yamaraj',
};

const soloNomi = (tabella: Record<string, { nameIt: string }>): Record<string, string> =>
    Object.fromEntries(Object.entries(tabella).map(([en, voce]) => [en, voce.nameIt]));

const nomiInBlocco = (JSON.parse(readFileSync(join(__dirname, 'i18n', 'feats.it.json'), 'utf8')) as { names: Record<string, string> }).names;

const TABELLE: Record<string, Record<string, string>> = {
    classFeatureNamesIt,
    featTranslations: soloNomi(featTranslations),
    druidFeatTranslations: soloNomi(druidFeatTranslations),
    rangerFeatTranslations: soloNomi(rangerFeatTranslations),
    thaumaturgeFeatTranslations: soloNomi(thaumaturgeFeatTranslations),
    thaumaturgeImplementTranslations: soloNomi(thaumaturgeImplementTranslations),
    investigatorFeatTranslations: soloNomi(investigatorFeatTranslations),
    ancestryFeatureTranslations: soloNomi(ancestryFeatureTranslations),
    'feats.it.json': nomiInBlocco,
};

/** Chiavi con più rese diverse: chiave inglese → «tabella: nome | tabella: nome». */
function nomiDivergenti(sorgenti: Record<string, Record<string, string>>): Record<string, string> {
    const perChiave = new Map<string, [string, string][]>();
    for (const [tabella, nomi] of Object.entries(sorgenti)) {
        for (const [en, nome] of Object.entries(nomi)) {
            if (!nome) continue;
            perChiave.set(en, [...(perChiave.get(en) ?? []), [tabella, nome]]);
        }
    }
    const out: Record<string, string> = {};
    for (const [en, rese] of [...perChiave].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
        if (new Set(rese.map(([, nome]) => nome)).size > 1) out[en] = rese.map(([tabella, nome]) => `${tabella}: ${nome}`).join(' | ');
    }
    return out;
}

describe('nomi italiani di privilegi e talenti: uguali in tutte le tabelle', () => {
    it('la guardia vede due rese diverse della stessa chiave, non due uguali', () => {
        expect(nomiDivergenti({ a: { 'Evasive Reflexes': 'Riflessi Evasivi', Evasion: 'Evasione' }, b: { 'Evasive Reflexes': 'Riflessi Elusivi', Evasion: 'Evasione' } }))
            .toEqual({ 'Evasive Reflexes': 'a: Riflessi Evasivi | b: Riflessi Elusivi' });
    });

    it('le tabelle sono davvero lette (nessuna vuota)', () => {
        for (const [nome, tabella] of Object.entries(TABELLE)) expect(Object.keys(tabella).length, nome).toBeGreaterThan(0);
        expect(Object.keys(nomiInBlocco).length).toBeGreaterThan(4000);
    });

    it('i privilegi decisi si leggono uguali come privilegio e come talento (nomi a schermo)', () => {
        const letti = Object.keys(PRIVILEGI_DECISI).map(en => [en, getClassFeatureNameIt(en), getContentNameIt('feat', en)]);
        expect(letti).toEqual(Object.entries(PRIVILEGI_DECISI).map(([en, nome]) => [en, nome, nome]));
        // la capacità omonima delle creature (Naiad Water Defender) prende il nome dalla tabella dei talenti
        expect(abilityNameIt('Evasive Reflexes')).toBe('Riflessi Evasivi');
    });

    it('i talenti decisi si leggono con il nome deciso (nomi a schermo)', () => {
        const letti = Object.fromEntries(Object.keys(TALENTI_DECISI).map(en => [en, getContentNameIt('feat', en)]));
        expect(letti).toEqual(TALENTI_DECISI);
    });

    it('nessuna divergenza fuori dall\'elenco «da decidere», e l\'elenco non ha voci superate', () => {
        expect(nomiDivergenti(TABELLE)).toEqual(DA_DECIDERE);
    });
});
