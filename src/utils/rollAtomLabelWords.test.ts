/**
 * Lotto 2G (T05, T01): le condizioni «solo se: …» con le parole approvate (docs/report/proposte-nomi-fix.md, 2c) e i segnaposto
 * `{actor|…}` / `{item|…}` mai a schermo. Le rese passano dal resolver vero (useRollAtomFormatter), quello del pannello.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { it as dictIt } from '../i18n/it';
import { en as dictEn } from '../i18n/en';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtom, formatRollAtoms, type RollAtomContext } from './rollAtomLabel';

const context = (language: 'it' | 'en'): RollAtomContext => {
    const dict = (language === 'it' ? dictIt : dictEn) as Record<string, string>;
    const t = (k: string) => dict[k] ?? k;
    return { t, language, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, language, t) };
};

beforeAll(async () => { await loadContentTranslations(); });

const CASES: Array<[atom: string, italian: string]> = [
    // senza etichetta
    ['size', 'Taglia'], ['origin:size', 'Taglia'], ['item:area:size', 'Taglia'],
    ['religious-rite', 'rito religioso'], ['contact-in-settlement', 'contatto nell\'insediamento'],
    ['lighting:bright-light', 'luce intensa'], ['dim-light', 'penombra'],
    ['proficiency:expert', 'esperto'], ['proficiency:master', 'maestro'], ['proficiency:legendary', 'leggendario'],
    ['weapon-of-false-illusions', 'Arma delle False Ferite'], ['same-affiliation', 'stessa affiliazione'],
    ['armor', 'Armatura'], ['item:type:armor', 'Armatura'], ['jewelry', 'gioielleria'], ['metalworking', 'lavorazione dei metalli'],
    ['tiefling-version-of-self', 'la tua versione tiefling'], ['identify-celestial-body', 'identificare un corpo celeste'],
    ['associated-business', 'attività collegata'], ['target:concealable-tools', 'Strumenti da Scasso (Nascondibili)'],
    ['item:material:abysium', 'Abisio'], ['item:material:dawnsilver', 'Argentalba'], ['item:material:keep-stone', 'Pietra della Rocca'],
    ['item:material:sovereign-steel', 'Acciaio Sovrano'],
    ['target:tag:reptile', 'rettile'], ['target:pony', 'pony'], ['target:riding-dog', 'Cane da Sella'], ['target:goblin-dog', 'Cane dei Goblin'],
    ['target:wolf', 'Lupo'], ['target:tag:bat', 'Pipistrello'], ['target:tag:rat', 'ratto'], ['target:tag:wolf', 'Lupo'],
    ['target:tag:non-sapient-dragon', 'drago non senziente'], ['target:tag:alghollthu-servant', 'servitore degli alghollthu'],
    ['target:tag:alghollthu', 'alghollthu'], ['hazard', 'pericolo'],
    ['using-physiology', 'usando la fisiologia'], ['initiative', 'Iniziativa'], ['check:type:initiative', 'Iniziativa'],
    ['self-activated', 'attivato da te'], ['accurate-reading', 'lettura accurata'], ['act-against-will', 'agire contro la propria volontà'],
    ['activate-the-owl', 'attivi Il Gufo'], ['affected-by-mental-spell', "sotto l'effetto di un incantesimo mentale"],
    ['affliction', 'afflizione'], ['alchemical-vapors', 'vapori alchemici'], ['avoid-disarm', 'contro Disarmare'],
    ['calvarys-commander-lance', 'Lancia del Comandante di Cavalleria'], ['can-see-stars', 'vedi le stelle'], ['night-time', 'di notte'],
    ['climbing-cavern-wall-or-tree', 'scalando una parete di caverna o un albero'], ['curved-bolt', 'quadrello curvo'],
    ['damaging-effect', 'effetto che infligge danni'], ['dead-body', 'cadavere'], ['target:dead', 'creatura morta'],
    ['decipher-writing-contract', 'decifrare un contratto'], ['demoralized-by-you', 'demoralizzato da te'],
    ['designated-offender', 'colpevole designato'], ['details-at-a-distance', 'dettagli da lontano'], ['distance', 'da lontano'],
    ['dongun-ally', 'alleato di Dongun'], ['enemy-of-taargick', 'nemico di Taargick'], ['ally-of-taargick', 'alleato di Taargick'],
    ['forced-movement', 'movimento forzato'], ['has-sarangay-head-gem', 'Gemma della Fronte'],
    ['heroic-scion:ally-servant-of-nemesis', 'alleato di un servitore della nemesi'], ['hoax-hunter', 'col Kit del Cacciatore di Bufale'],
    ['impersonate-human-self', 'impersonare la tua versione umana'], ['impersonate-self', 'impersonare te stesso'],
    ['involves-vigor', 'prova che richiede vigore'], ['knights-repair', 'riparazione col Kit di Manutenzione del Cavaliere'],
    ['known-liar', 'bugiardo noto'], ['marked-for-death', 'marchiato per la morte'], ['member-of-your-faith', 'fedele della tua religione'],
    ['minute-details', 'dettagli minuti'], ['missing-person', 'persona scomparsa'],
    ['mystic-strike', 'Colpo Mistico subito dopo un incantesimo diverso da un trucchetto (una volta ogni 10 minuti)'],
    ['not-a-half-elf', 'senza spacciarti per mezzelfo'], ['notice-falsehoods', 'accorgersi delle menzogne'], ['orating', 'orazione'],
    ['own-blood', 'il tuo sangue'], ['performing-comedy', 'recitando una commedia'],
    ['playing-other-than-spurned-lute', 'suoni qualcosa di diverso dal Liuto Rifiutato'], ['readied', "pronto all'uso"],
    ['related-to-yig', 'legato a Yig'], ['same-language', 'stessa lingua'], ['same-scale-type', 'stesso tipo di scaglie'],
    ['second-identity', 'seconda identità'], ['secondary-caster', 'incantatore secondario'], ['primary-check', 'tiro primario'],
    ['secondary-check', 'tiro secondario'], ['stonework', 'muratura'], ['unusual-stonework', 'muratura insolita'],
    ['using-stars', 'orientandoti con le stelle'], ['using-the-chair', 'usando la sedia'], ['while-squeezing', 'mentre ti infili'],
    ['with-subsist', 'con Sussistere'], ['target:contents', 'il contenuto'], ['target:disguised', 'travestito'],
    ['target:marked-creature', 'creatura segnata'], ['target:level', 'livello'], ['origin:level', 'livello'], ['parent:level', 'livello'],
    ['item:tag:object', 'oggetto'], ['item:tag:food', 'cibo'], ['item:tag:drink', 'bevanda'], ['item:tag:witchs-armaments', 'Armamenti del Fattucchiere'],
    ['item:slug:eldritch-nails', 'Unghie occulte'], ['witchs-armaments:nails', 'unghie'], ['wild-witchs-armaments:nails', 'unghie'],
    ['item:slug:sunlight-healing', 'Guarigione alla Luce del Sole'], ['spell-effect:tongues', 'Lingua Primeva'],
    ['spellcasting:innate', 'innato'], ['spellcasting:category:innate', 'innato'], ['damage:category:persistent', 'persistente'],
    ['origin:enemy', 'da un nemico'], ['destructive-vengeance:enemy', 'da un nemico'], ['origin:ally', 'da un alleato'],
    ['origin:tag:outer-rifts', 'Squarci Esterni'], ['origin:effect:exalted-reaction-desecrator', 'Reazione Esaltata del dissacratore'],
    ['feature:divine-smite', 'Castigo Divino'], ['harrow-omen:stars', 'Stelle'], ['harrow-omen:shields', 'Scudi'],
    ['time:day', 'giorno'], ['target:deity:slug:droskar', 'Droskar'], ['item:damage:type:bludgeoning', 'contundente'],
    ['draconic-resistance:piercing', 'perforante'], ['draconic-resistance:slashing', 'tagliente'],
    ['blood-magic:hag', 'Megera'], ['blood-magic:psychopomp', 'Psicopompo'], ['self:path-to-perfection:will', 'Volontà'],
    ['speed', 'Velocità'], ['awakening:propulsive-leap:speed', 'Velocità'], ['speed:land', 'terra'], ['animal-swiftness:land', 'terra'],
    ['beastkin-senses:low-light-vision', 'visione crepuscolare'], ['beastkin-senses:scent', 'Fiuto'],
    ['beastkin-greater-senses:echo-precise', 'ecolocalizzazione precisa'], ['beastkin-greater-senses:echo-imprecise', 'ecolocalizzazione imprecisa'],
    ['beastkin-greater-senses:tremor-precise', 'percezione tellurica precisa'], ['beastkin-greater-senses:tremor-imprecise', 'percezione tellurica imprecisa'],
    ['aqueous-dragonblood:existing-swim-speed', 'hai già una Velocità di nuoto'], ['aqueous-dragonblood:no-swim-speed', 'non hai una Velocità di nuoto'],
    ['summiting-dragonblood:existing-climb-speed', 'hai già una Velocità di scalata'], ['summiting-dragonblood:no-climb-speed', 'non hai una Velocità di scalata'],
    ['bloodline-mutation-benefit:resistance', 'Resistenza'], ['guided-by-the-stars:saving-throw', 'tiro salvezza'],
    // con l'etichetta davanti
    ['action:battle-medicine', 'Azione: Medicina di Combattimento'], ['action:bon-mot', 'Azione: Battuta Pungente'],
    ['action:dance-of-intercession', "Azione: Danza dell'Intercessione"], ['action:divine-disharmony', 'Azione: Disonanza Divina'],
    ['action:engulf', 'Azione: Inglobare'], ['action:identify', 'Azione: identificare'], ['action:lift-heavy-object', 'Azione: sollevare un oggetto pesante'],
    ['action:retch', 'Azione: vomitare'], ['action:reverse-engineer', 'Azione: Ingegnerizzare a Ritroso'],
    ['action:trick-magic-item', 'Azione: Ingannare Oggetti Magici'],
    ['inflicts:paralysis', 'Infligge: Paralisi'], ['check:statistic:base:perception', 'Prova di: Percezione'],
    ['check:statistic:initiative', 'Prova di: Iniziativa'], ['check:statistic:will', 'Prova di: Volontà'],
    ['check:type:saving-throw', 'tiro salvezza'],
    ['origin:trait:demon', 'Tratto origine: Demone'], ['origin:trait:devil', 'Tratto origine: Diavolo'], ['origin:trait:hag', 'Tratto origine: Megera'],
    ['origin:trait:environmental', 'Tratto origine: ambientale'], ['target:trait:demon', 'Tratto bersaglio: Demone'],
    ['target:trait:devil', 'Tratto bersaglio: Diavolo'], ['target:trait:dinosaur', 'Tratto bersaglio: Dinosauro'],
    ['target:trait:possessed', 'Tratto bersaglio: posseduto'], ['target:trait:psychopomp', 'Tratto bersaglio: Psicopompo'],
    ['target:trait:stone', 'Tratto bersaglio: pietra'], ['target:mark:ride-them-down', 'Bersaglio marcato: Lancia del Comandante di Cavalleria'],
    // approvati dall'utente il 2026-11-30
    ['serene-mutagen-dc-penalty', 'incantesimo offensivo'], ['panache-granting', 'azione che dà panache'], ['item:tag:diamond-fists-dice-upgrade', "l'attacco aveva già Micidiale d10 o Impeto"],
    // tratti con un numero: i nomi di traitLabel, le distanze in metri
    ['dice:slug:deadly-d4', 'Micidiale d4'], ['dice:slug:deadly-d12', 'Micidiale d12'], ['volley-30', 'Parabola 9 m'], ['reload-0', 'Ricarica 0'],
];

describe('T05: le condizioni «solo se» con le parole approvate', () => {
    it.each(CASES)('%s', (atom, italian) => {
        expect(formatRollAtom(atom, context('it'))).toBe(italian);
    });

    it('la negazione tiene il «non:»', () => {
        expect(formatRollAtom('not:damaging-effect', context('it'))).toBe('non: effetto che infligge danni');
    });

    it('le parole sono solo italiane: in inglese restano come prima', () => {
        expect(formatRollAtom('forced-movement', context('en'))).toBe('Forced Movement');
        expect(formatRollAtom('action:retch', context('en'))).toBe('Action: Retch');
    });

    it.each(['deadly-from-deadly-grace','not:deadly-from-deadly-grace','not:item:tag:deadly-from-deadly-grace'])(
        'l\'etichetta interna %s non è una condizione', atom => {
            expect(formatRollAtoms([atom], context('it'))).toBe('');
            expect(formatRollAtoms([atom], context('en'))).toBe('');
        });

    it('in inglese la specialità di Perform sta tra parentesi, non nel predicato grezzo', () => {
        expect(formatRollAtom('action:perform:singing', context('en'))).toBe('Action: Perform (Singing)');
        expect(formatRollAtom('action:perform:singing', context('it'))).toBe('Azione: Esibirsi: Canto');
    });
});

describe('T01: un riferimento non risolto non arriva mai a schermo', () => {
    it.each([
        'item:trait:{actor|flags.system.dragonblood.tradition}', 'spellcasting:{actor|flags.system.dragonblood.tradition}',
        'not:item:trait:{item|flags.system.rulesSelections.trait}',
    ])('%s', atom => {
        expect(formatRollAtom(atom, context('it'))).toBe('');
        expect(formatRollAtom(atom, context('en'))).toBe('');
    });

    it('un riferimento con una voce nel dizionario resta quella voce', () => {
        expect(formatRollAtom('target:effect:taunt:{actor|signature}', context('it'))).toBe('Il bersaglio è il tuo nemico provocato');
    });
});
