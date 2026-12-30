import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import ts from 'typescript';
import { findLanguageTernaries, lineOf, parseSource, walkNodes } from '../utils/localizedTextAst';
import { it as itDict } from './it';
import { CLASS_FEATURE_DESCRIPTIONS_IT } from '../data/classFeatureDescriptionsIt';
import { heritageDescriptionsIt } from '../data/heritageDescriptionsIt';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../data/classSpecializationDescriptionsIt';
import { ancestryDescriptionsIt } from '../data/ancestryDescriptionsIt';
import { ALLY_BUFF_DESCRIPTIONS_IT } from '../data/allyBuffDescriptionsIt';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { getAllMaterials } from '../data/weaponMaterials';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { convertFeetInItalianText } from '../utils/formatDistance';
import { agreeRuneNameIt } from '../utils/runeNameAgreementIt';
import glossary from './glossario-vietati.json';
import whitelistFile from './glossario-whitelist.json';
import {
    applyWhitelist,
    describeViolation,
    dictionaryStrings,
    findViolations,
    flattenStrings,
    loadJsonStrings,
    type ItalianString,
    type TextRule,
    type WhitelistEntry,
} from './glossarioLib';

/**
 * K1b-1: termini vietati nei testi italiani (it.ts + src/data/i18n/**.it.json).
 * Elenco e motivi: glossario-vietati.json ("terms"); eccezioni: glossario-whitelist.json;
 * documentazione: docs/GLOSSARIO-IT.md.
 */
const TERMS = glossary.terms as unknown as TextRule[];
const TERM_IDS = new Set(TERMS.map((r) => r.id));
const WHITELIST = (whitelistFile.entries as unknown as WhitelistEntry[]).filter((w) => TERM_IDS.has(w.rule));

const IT_TS_FILE = 'src/i18n/it.ts';
const sample = (text: string, file = 'src/data/i18n/prova.it.json'): ItalianString[] => [{ file, key: 'descriptions/PROVA', text }];

describe('glossario: termini vietati (funzione)', () => {
    it('«Negromante» iniettato in una stringa di prova viene segnalato', () => {
        const v = findViolations(sample('Il Negromante evoca un non morto.'), TERMS);
        expect(v.map((x) => x.rule)).toEqual(['negromante']);
        expect(v[0].match).toBe('Negromante');
    });

    it('T22 (revisione #541): Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo: vietate le forme sbagliate solo nei testi delle creature', () => {
        const rules = (text: string, file: string) => findViolations(sample(text, file), TERMS).map((x) => x.rule);
        const desc = 'src/data/i18n/creatures-descriptions/n1a-01.it.json';
        expect(rules('Gli arconti risiedono in Paradiso.', desc)).toEqual(['creature-heaven-cielo']);
        expect(rules('Gli arconti risiedono in Cielo.', desc)).toEqual([]);
        expect(rules('Nel Grande Oltre.', 'src/data/i18n/creatures-summon-texts/lotto-1.it.json')).toEqual(['creature-grande-aldila']);
        expect(rules('Sul Piano Materiale.', desc)).toEqual(['creature-piano-materiale']);
        expect(rules('Sull\'Universo.', desc)).toEqual([]);
        // fuori dai testi delle creature le stesse parole restano valide (talenti, incantesimi, background)
        expect(rules('Sul Piano Materiale, in Paradiso.', 'src/data/i18n/feats.it.json')).toEqual([]);
        // «Piano Materiale» è vietato solo nelle descrizioni, non negli altri testi delle creature
        expect(rules('Sul Piano Materiale.', 'src/data/i18n/creatures-summon-texts/lotto-1.it.json')).toEqual([]);
    });

    it('T22 (revisioni 2b e 3a): «fey», «allineamento» e «9 metri» / «2 chili» vietati nei testi delle creature (unità e allineamento solo nei file n*)', () => {
        const rules = (text: string, file: string) => findViolations(sample(text, file), TERMS).map((x) => x.rule);
        const desc = 'src/data/i18n/creatures-descriptions/n3a-01.it.json';
        const old = 'src/data/i18n/creatures-descriptions/d01.it.json';
        expect(rules('Una creatura fey antica.', desc)).toEqual(['creature-fey']);
        expect(rules('Una creatura fatata antica.', desc)).toEqual([]);
        expect(rules('Il suo allineamento è caotico.', desc)).toEqual(['creature-allineamento']);
        expect(rules('Il suo allineamento è caotico.', old)).toEqual([]);
        expect(rules('Pesa 90 chili e salta per 9 metri.', desc)).toEqual(['creature-unita-abbreviate']);
        expect(rules('Pesa 1,5 chilogrammi.', desc)).toEqual(['creature-unita-abbreviate']);
        expect(rules('Pesa 90 kg e salta per 9 m, per 1,5 km.', desc)).toEqual([]);
        expect(rules('Pesa 90 chili.', old)).toEqual([]);
        // senza cifra restano parole normali
        expect(rules('Corre per molti metri e pesa pochi chili.', desc)).toEqual([]);
        // fuori dai testi delle creature «fey» non è toccato
        expect(rules('fey', 'src/data/i18n/feats.it.json')).toEqual([]);
    });

    it('«fata/fate» usato come aggettivo è vietato («eidolon fata»); il sostantivo e il tratto restano', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['il tuo eidolon fata', 'Gli eidolon fata nascono', 'creature fata', 'una creatura fata', 'potenti donne fate']) {
            expect(rules(vecchio), vecchio).toEqual(['fata-aggettivo']);
        }
        expect(rules('Tratti: eidolon, fatato. Eidolon Fatato; creature con il tratto fatato; una creatura, fatata o nefanda; piccole fate; una famiglia di fate; Evoca Fatato')).toEqual([]);
    });

    it('«fata» è femminile: «un fata», «questi fate», «i non fate», «fate timidi» vietati; il verbo «fate» e le forme giuste restano', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['chiami un fata', 'questi fate lavorano', 'contro i non fate', 'tutti i non fate', 'tutti le fate', 'malevoli fate imbroglione', 'sono fate timidi', 'Le nereidi sono fate acquatici']) {
            expect(rules(vecchio), vecchio).toContain('fata-accordo');
        }
        for (const buono of ['quando lo fate', 'fate di tutto', 'Fate il Vostro Lavoro!', 'Fate Largo', 'creature con i tratti fatato, spirito o non morto', 'I kelpie sono fatati', 'la Fata dei Denti', 'i sogni delle fate dei denti', 'malevole fate imbroglione', 'tutte le creature non fatate', 'i non morti']) {
            expect(rules(buono), buono).toEqual([]);
        }
    });

    it('i nomi dei tratti di prima del lotto 3b sono vietati negli elenchi di tratti; le stesse parole nella prosa restano', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['Ottieni il tratto fata', 'con il tratto immondo', 'ha il tratto empio', 'i tratti concentrazione e manipolare', 'tratto manipolazione', 'il tratto primordiale', 'il tratto sfoggio', 'con il tratto intermezzo', 'il tratto plasmaggio', 'il tratto polimorfismo',
            'i tratti disarmo e agile', 'il tratto spinta', 'il tratto sgambetto', 'il tratto spazzata', 'il tratto vigorosa', 'il tratto colpo di ritorno', 'il tratto pugnalata alle spalle', 'il tratto demolizione', 'il tratto scrutamento', 'il tratto schizzo', 'il tratto tirapiedi', 'il tratto pianta',
            'il tratto privo di mente e altro', 'il tratto celato', 'il tratto apice', 'il tratto temerario', 'fauci (letale d10)', 'artiglio (agile, sgambetto)', 'corno (vigorosa, portata 3 m)', 'il tratto @UUID[Compendium.pf2e.x.Item.y]{Consumabile}']) {
            expect(rules(vecchio).filter(r => r !== 'senza-mente'), vecchio).toContain('tratti-nomi-precedenti');
        }
        expect(rules('Ottieni il tratto fatato e il tratto maneggiare; i tratti disarmare, spingere e sbilanciare; corno (impeto, micidiale d10); (agile, non letale); un tratto del carattere; la pianta cresce; un colpo letale; una manipolazione abile; Soulrider (Monitor)')).toEqual([]);
    });

    it('nelle frasi il tratto si accorda col nome («incantesimo primevo»): le forme di prima del lotto 3b sono vietate', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['un incantesimo primordiale', 'la tradizione primordiale', 'trucchetti primordiali', 'incantesimi innati primordiali', 'i danni da schizzo', 'oggetti consumabili', 'un consumabile magico', 'il tempo di inattività', 'un\'azione di manipolazione', 'un effetto di polimorfismo', 'un talento generale',
            'Evoca Fata', 'Evoca Immondo', 'Sapienza (Immondi)', 'tutte le fate', 'il mondo delle fate', 'un Plasmaggio', 'Acqua Empia', 'una creatura empia', 'il tuo tirapiedi']) {
            expect(rules(vecchio), vecchio).toEqual(['tratti-forme-precedenti']);
        }
        expect(rules('un incantesimo primevo; la tradizione primeva; Fiamma Primordiale; il caos primordiale; Fata dei Denti; Pergolato della Regina delle Fate; talento generico; Evoca Fatato; danni da spargimento; oggetti monouso; un tirapiedi del signore oscuro; creature immonde; effetto di scrutamento')).toEqual([]);
    });

    it('le parole rimaste dopo il lotto 3b, trovate dal revisore, sono vietate', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ["l'araldo dei daemoni", 'nefando (daemone, demone)', '(Emozione, Linguaggio Demoniaco)', 'un oggetto apicale', "Forma da battaglia polimorfa lanciata come incantesimo", 'La Piaga Polimorfa', 'effetti di plasmatura', 'un talento da mago di plasmatura',
            'Incantesimo modellato: Segreto Spirituale', 'Guidare (sconsiderato)', 'con il tratto splash', 'i tratti acido, bomba e splash', 'un giorno di downtime', 'Talenti di stirpe, generali e di abilità', "umani con un'eredità nephilim"]) {
            expect(rules(vecchio), vecchio).toContain('tratti-parole-rimaste');
        }
        expect(rules("l'araldo dei dàimon; una linea di sangue demoniaca; i predatori apicali; appendici polimorfe; effetto di metamorfosi; un attacco sconsiderato; Tossina Sconsiderata; un giorno di pausa; il folletto; un effetto ad area; lacridaemoni")).toEqual([]);
    });

    it('i nomi degli incantesimi di prima del lotto 4 sono vietati, anche nelle etichette dei collegamenti; le frasi comuni e gli altri nomi restano', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule).filter((rule) => rule.startsWith('incantesimi-nomi-precedenti'));
        for (const vecchio of ['Lanci Dissolvi Magia', 'lanci <em>presa acida</em>', "l'incantesimo Leggere l’Aura", 'una pergamena di fulmine a catena',
            '@UUID[Compendium.pf2e.spells-srd.Item.Pest Form]{Forma di Parassita}']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimi-nomi-precedenti']);
        }
        for (const vecchio of ['Lanci Morso Gelido', 'una Raffica di Vento di 4° grado', "l'incantesimo Respirare sott'Acqua", 'Parlare con le Piante a volontà',
            '@UUID[Compendium.pf2e.spells-srd.Item.False Vitality]{Falsa Vitalità}']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimi-nomi-precedenti-maiuscole']);
        }
        expect(rules("Dissolvi Magie, Stretta Acida, Congelamento, Folata di Vento, Respirare Sott'Acqua, Vitalità Falsa, Forma Minuscola")).toEqual([]);
        expect(rules("una raffica di vento spegne la torcia; puoi respirare sott'acqua; una mente lucida; il raggio di luna; parlare con le piante; il tempo congelato")).toEqual([]);
        // talenti, tratti, azioni e capacità che hanno lo stesso nome di prima di un incantesimo
        expect(rules("Forma Mostruosa; Benedire lo Scudo; il tratto Ammaliamento; Vedere l'Invisibile; Condividere la Vita; Runa dell'Osservazione")).toEqual([]);
    });

    it('le citazioni degli incantesimi tradotte a mano e i participi rimasti al maschile (correttivo del lotto 4) sono vietati', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule).filter((rule) => rule.startsWith('incantesimi-'));
        for (const vecchio of ['non puoi lanciare <em>dardi d\'ago</em>', 'solo <em>velo di privacy</em>', 'lanciare Forma Indomita', 'un rimuovi maledizione riuscito', 'tramite modificare memoria', 'beneficia di vista del vero',
            'un rituale di espiazione', 'un incantesimo di esilio di 10° grado', 'La scrutazione termina', '@UUID[Compendium.pf2e.spells-srd.Item.Tree Shape]{Forma d\'Albero}']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimi-citazioni-precedenti']);
        }
        for (const vecchio of ['una Traslocazione innato', 'Traslocazione (intensificato al 5° grado)', 'Forma di Animale lanciato al 5° grado', 'una Costrizione lanciato da Miogimo']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimi-accordo']);
        }
        expect(rules('Dardi Aghiformi; Velo Privato; il rituale Espiare; l\'espiazione dei peccati; la libertà di movimento; un\'armatura magica; in forma gassosa; un incantesimo di luce; effetti di scrutamento')).toEqual([]);
        expect(rules('una Traslocazione innata; un incantesimo Traslocazione innato; Forma di Animale, intensificata al 5° grado; Forma di Drago come incantesimo innato')).toEqual([]);
        // il participio può riferirsi a «incantesimo» anche con qualche parola in mezzo
        expect(rules('un incantesimo innato Traslocazione, intensificato al 5° grado; l\'incantesimo innato Forma Umanoide (intensificato al 5° grado); un incantesimo di 4° grado Palla di Fuoco lanciato')).toEqual([]);
    });

    it('accordo di genere: determinante maschile davanti a nomi femminili e viceversa', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['I membri di un simile congrega', 'esposto a un potente magia fatata', 'Questo imperioso mazza', 'con un singola runa', 'come un infestazione', 'Guadagni un invocazione', 'un percezione tellurica', 'un Conoscenza corrispondente', 'un Sapienza corrispondente', 'un Esibizione', 'dello scimitarra', 'essere un succube', 'I progenie del peccato', 'dei sanguinari baobhan sith']) {
            expect(rules(vecchio), vecchio).toEqual(['accordo-determinante-maschile']);
        }
        for (const vecchio of ['ma non in una spadone', 'Questa boccale di birra', 'in una costrutto di fiamme', 'Crei una miasma di spore', 'in una carapace organica', 'come una lampo di tempesta']) {
            expect(rules(vecchio), vecchio).toEqual(['accordo-determinante-femminile']);
        }
        expect(rules("una simile congrega; un'arma; un'invocazione; il suono della creatura; su te stesso Resistenza; questo porta; un solo arma; di nuovo arma; un portascudo; lo spadone; il lampo di tempesta; gli arti; i morti; i Tane; un'abilità; il tipo di magia")).toEqual([]);
        for (const vecchio of ['invece del CD di classe', 'al tuo CD su Riflessi', 'nel CD del Pistolero', 'bonus ai CA', 'usando il CD classe', 'al CA']) {
            expect(rules(vecchio), vecchio).toEqual(['cd-ca-femminili']);
        }
        expect(rules('la CD di classe; alla tua CA; contro la CD su Tempra; le CD; il cd della cartella; Cd')).toEqual([]);
    });

    it('seguito della #622: la succube è femminile; geode e amalgama sono maschili', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['Quando un succubo fallisce', 'la Diplomazia del succubo', 'Poiché i succubi sono esseri']) {
            expect(rules(vecchio), vecchio).toEqual(['accordo-determinante-maschile']);
        }
        for (const vecchio of ['Attivando la geode', 'decorato con una geode', 'fondendoli in un\'amalgama', 'in un’orribile amalgama', 'sono sudice amalgame', 'un amalgama mostruosa']) {
            expect(rules(vecchio), vecchio).toEqual(['accordo-determinante-femminile']);
        }
        expect(rules('le succubi; potenti succubi assassine; i tentatori noti come succubi; Bacio della Succube; un geode; Geode della Trinità; un amalgama; l\'amalgama di mummie; la melma amalgama; sudici amalgami')).toEqual([]);
    });

    it('seguito della #622: refusi già visti e nomi inglesi dei tiri salvezza', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['bonus ai tiri salvezzo', 'ma quello rifiutà.', 'e lottà con esso', 'lo appiattà a mani nude', 'abbattà un nemico', 'una bestia morto', 'la dea appena asceso', 'Alla fine livello 1']) {
            expect(rules(vecchio), vecchio).toEqual(['refusi-noti']);
        }
        for (const vecchio of ['con un tiro salvezza Reflex base', 'un TS base Will']) {
            expect(rules(vecchio), vecchio).toEqual(['tiro-salvezza-inglese']);
        }
        expect(rules('tiri salvezza; rifiutò, lottò, appiattì, abbatté; una bestia morta; la dea appena ascesa; alla fine del livello; un tiro salvezza base su Riflessi')).toEqual([]);
    });

    it('Focus Point / Focus Pool:«punti concentrazione», «punti focus», «riserva di concentrazione» vietati nel dizionario UI (decisione 2026-11-20)', () => {
        const rules = (text: string) => findViolations(dictionaryStrings({ 'prova.focus': text }), TERMS).map((x) => x.rule);
        expect(rules('Punti concentrazione')).toEqual(['punto-focalizzazione']);
        expect(rules('Costo 1 punto focus')).toEqual(['punto-focalizzazione']);
        expect(rules('Riserva di Concentrazione massima')).toEqual(['punto-focalizzazione']);
        expect(rules('la tua riserva di focus')).toEqual(['punto-focalizzazione']);
        expect(rules('una riserva focus di 1 punto')).toEqual(['punto-focalizzazione']);
        expect(rules('nella Riserva Focus')).toEqual(['punto-focalizzazione']);
        expect(rules('Punti Focalizzazione e Riserva di Focalizzazione')).toEqual([]);
        // (dal lotto T3 «incantesimo di concentrazione» è vietato dalla regola `incantesimo-focalizzazione`: test sotto)
    });

    it('Focus Spell = «incantesimo di focalizzazione» ovunque: «incantesimo focus» e «incantesimo di concentrazione» vietati (decisione 2026-11-25, lotto T3)', () => {
        const rules = (text: string) => findViolations(dictionaryStrings({ 'prova.focusSpell': text }), TERMS).map((x) => x.rule);
        // campione prima (vietato)
        expect(rules('Incantesimi focus del tuo mistero')).toEqual(['incantesimo-focalizzazione']);
        expect(rules('un incantesimo focus iniziale')).toEqual(['incantesimo-focalizzazione']);
        expect(rules('lanci un incantesimo di concentrazione')).toEqual(['incantesimo-focalizzazione']);
        expect(rules('Incantesimi di Concentrazione')).toEqual(['incantesimo-focalizzazione']);
        // terza forma vecchia (revisione di #276): «incantesimo focalizzato» / «incantesimi focalizzati»
        expect(rules('Lancia incantesimo focalizzato')).toEqual(['incantesimo-focalizzazione']);
        expect(rules('non trucchetti, incantesimi focalizzati o rituali')).toEqual(['incantesimo-focalizzazione']);
        expect(rules('Lancia incantesimo di focalizzazione')).toEqual([]);
        expect(rules('Incantesimi occulti di focalizzazione')).toEqual([]);
        // campione dopo (ammesso)
        expect(rules('Incantesimi di focalizzazione del tuo mistero')).toEqual([]);
        expect(rules('un incantesimo di focalizzazione iniziale')).toEqual([]);
        expect(rules('lanci un incantesimo di focalizzazione')).toEqual([]);
        // il focus di altro tipo non è toccato: focus divino, focus materiale, focus emotivo; «Concentrazione» come nome di privilegio
        expect(rules('usi il simbolo come focus divino')).toEqual([]);
        expect(rules('Chiarezza di Concentrazione')).toEqual([]);
        expect(rules('la concentrazione di un incantesimo')).toEqual([]);
    });

    it('Refocus = «Rifocalizzare»: «Ricalibrare» e «Ricentrarsi» vietati, «ricalibrazioni» (armi) no', () => {
        const rules = (text: string) => findViolations(dictionaryStrings({ 'prova.refocus': text }), TERMS).map((x) => x.rule);
        expect(rules('Ricalibri meditando')).toEqual(['rifocalizzare']);
        expect(rules('Ricalibrare')).toEqual(['rifocalizzare']);
        expect(rules('Ricentrarsi')).toEqual(['rifocalizzare']);
        expect(rules('con Rifocalizzarsi')).toEqual(['rifocalizzare']);
        expect(rules('Rifocalizzi e Rifocalizzazione')).toEqual([]);
        expect(rules('minuscole ricalibrazioni')).toEqual([]);
    });

    it('QA n270: «Spell», «Strike» e «Feat» non restano in inglese («Misteri delle Spell Kitsune»); chiavi, etichette dei tiri e composti no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['Misteri delle Spell Kitsune', 'Perizia nelle Spell Nagaji', 'primo Strike del turno', 'i tuoi Strikes', 'scegli un Feat']) {
            expect(rules(vecchio), vecchio).toEqual(['spell-strike-feat-inglese']);
        }
        expect(rules('Misteri degli Incantesimi Kitsune; Colpo Magico (Spellstrike); [[/r 1d20+7 #Spell Attack Roll]]{+7}')).toEqual([]);
        expect(rules("`${localizeSourceName('Flowing Spirit Strike', 'it')}: secondo Colpo`")).toEqual([]);
        // pezzo fisso di una chiave composta (`builder.${type}Feat`), letto dalla scansione dei componenti
        expect(rules('Feat')).toEqual([]);
    });

    it('tiri salvezza sempre «su», mai «di» (decisione utente 2026-12-04); «CD del tiro salvezza di 19» resta', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        // campione prima (vietato)
        expect(rules('deve riuscire in un tiro salvezza di Tempra CD 19')).toEqual(['tiro-salvezza-di']);
        expect(rules('(tiro salvezza base di Riflessi CD 28)')).toEqual(['tiro-salvezza-di']);
        expect(rules('esperto nei tiri salvezza di Volontà')).toEqual(['tiro-salvezza-di']);
        // il testo arriva senza annotazioni: «salvezza @Check[...] di Riflessi» si legge «salvezza  di Riflessi»
        expect(rules('un tiro salvezza @Check[reflex|against:kineticist] di Riflessi contro')).toEqual(['tiro-salvezza-di']);
        expect(rules('-1 ai TS di Volontà')).toEqual(['tiro-salvezza-di']);
        // campione dopo (ammesso)
        expect(rules('deve riuscire in un tiro salvezza su Tempra CD 19')).toEqual([]);
        expect(rules('(tiro salvezza base su Riflessi CD 28)')).toEqual([]);
        expect(rules('con una CD del tiro salvezza di 19')).toEqual([]);
        expect(rules('per assistere il tiro salvezza di un alleato')).toEqual([]);
    });

    it('unità anglosassoni (decisione utente 2026-12-06): pollici, libbre, once, galloni, pinte, iarde, acri, Fahrenheit e piedi vietati con un numero; i falsi amici no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        // campione prima (vietato)
        expect(rules('Il muro è spesso 1 pollice e lungo da 2 a 8 pollici.')).toEqual(['pollici-in-italiano']);
        expect(rules('spessa 1/2 pollice, alto mezzo pollice, grande quanto un pollice, qualche pollice')).toEqual(['pollici-in-italiano']);
        expect(rules('può reggere 3.000 libbre; fino a 1 libbra di sabbia')).toEqual(['libbre-in-italiano']);
        expect(rules('contiene 4 once di argilla')).toEqual(['once-in-italiano']);
        expect(rules('servono 2 galloni d\'acqua, 1-1/2 galloni di sangue, un gallone di birra')).toEqual(['galloni-in-italiano']);
        expect(rules('richiede 1 pinta di olio, una pinta d\'acqua')).toEqual(['pinte-in-italiano']);
        expect(rules('di solito una iarda o 3 iarde')).toEqual(['iarde-in-italiano']);
        expect(rules('un campo di 2 acri')).toEqual(['acri-in-italiano']);
        expect(rules('rimane a 70° F (21° C)').sort()).toEqual(['celsius-spazio', 'fahrenheit-in-italiano']);
        // revisione #569 (2026-12-07): quantità senza numero e frazioni, una per una
        expect(rules('le aste hanno un quarto di pollice di diametro')).toEqual(['pollici-in-italiano']);
        expect(rules('tre quarti di pollice di spessore')).toEqual(['pollici-in-italiano']);
        expect(rules('contiene circa un quarto di gallone di sabbia')).toEqual(['galloni-in-italiano']);
        expect(rules('lungo non più di qualche piede')).toEqual(['piedi-in-italiano']);
        expect(rules('un paio di piedi più in là')).toEqual(['piedi-in-italiano']);
        expect(rules('il bastone è lungo diversi piedi; nuota per pochi piedi')).toEqual(['piedi-in-italiano']);
        expect(rules('più lunga di diversi pollici')).toEqual(['pollici-in-italiano']);
        expect(rules('ti limita a pochi pollici da terra')).toEqual(['pollici-in-italiano']);
        expect(rules('spazi larghi solo pochi pollici')).toEqual(['pollici-in-italiano']);
        expect(rules('pesa parecchie libbre')).toEqual(['libbre-in-italiano']);
        // gradi Celsius: una sola forma, «21 °C»
        expect(rules('a 21° C di giorno')).toEqual(['celsius-spazio']);
        expect(rules('a 21°C di giorno')).toEqual(['celsius-spazio']);
        expect(rules('a 21 °C di giorno, sotto i -18 °C')).toEqual([]);
        expect(rules('una temperatura di 90° Fahrenheit')).toEqual(['fahrenheit-in-italiano']);
        expect(rules('entro 30 ft; un raggio di 5 piedi; lunga circa un piede; alti dieci piedi; 20-foot')).toEqual(['piedi-in-italiano']);
        // campione dopo (ammesso)
        expect(rules('spesso 2,5 cm, 1.500 kg, 120 g, 8 L, 0,5 L, 0,9 m, 21 °C, 1,5 m, circa 30 cm, 6 mm')).toEqual([]);
        // falsi amici: pollice del corpo, il nome del talento, «una pinta al pub», «acre fetore», piede di porco, centopiedi, piede del corpo, dadi
        expect(rules('Più che un pollice verde; due pollici invece di uno; Pugno da un Pollice; Pugno a Un Pollice')).toEqual([]);
        expect(rules('farsi una pinta al pub')).toEqual([]);
        expect(rules('Un acre fetore di letame; acre e pungente')).toEqual([]);
        expect(rules('con un piede di porco e un centopiedi gigante; batti un piede; sei in piedi; ai piedi della statua')).toEqual([]);
        expect(rules('infligge 1d6 ft e 2d6 once')).toEqual([]);    });

    it('QA n274-B2: Signature Spell = «incantesimo distintivo»; «incantesimo (di) firma» e «repertoire» vietati, la firma sui documenti no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['un incantesimo firma', 'due incantesimi di firma', 'incantesimi signature']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimo-firma']);
        }
        expect(rules('il tuo repertoire')).toEqual(['repertoire-inglese']);
        expect(rules('un incantesimo distintivo del tuo repertorio; le firme del mago')).toEqual([]);
    });

    it('QA insieme KO1: Signature Spell = «incantesimo distintivo», Signature Trick = «trucco distintivo»; «caratteristico» vietato', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['un incantesimo caratteristico aggiuntivo', 'incantesimi caratteristici', 'il tuo trucco caratteristico', 'i trucchi caratteristici']) {
            expect(rules(vecchio), vecchio).toEqual(['incantesimo-caratteristico']);
        }
        // «caratteristico» in senso comune (tipico) resta ammesso; «Arma Caratteristica» (Signature Weapon) non è un incantesimo
        expect(rules('un caratteristico aspetto di scrimshaw; il caratteristico odore; poteri caratteristici di un rokoa; un incantesimo distintivo; il tuo trucco distintivo')).toEqual([]);
    });

    it('QA insieme F-16: il refuso «minacia» (per «minaccia») è vietato; il testo del Campione è corretto', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        expect(rules('per porre fine alla minacia del male')).toEqual(['minacia-refuso']);
        expect(rules('per porre fine alla minaccia del male; le minacce')).toEqual([]);
        expect(itDict['champion.theChampionIsAnEmissary']).toContain('alla minaccia del male');
    });

    it('QA insieme KO1: la descrizione di Distintivo Versatile (toFhkS9QbObxg6cp) usa «distintivi», non «caratteristici»', () => {
        const feats = JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n/feats.it.json'), 'utf8')) as Record<string, unknown>;
        const testo = JSON.stringify(feats).match(/"toFhkS9QbObxg6cp":\s*"([^"]*(?:\\.[^"]*)*)"/)?.[1] ?? '';
        expect(testo.length).toBeGreaterThan(50);
        expect(testo).not.toMatch(/caratteristic/i);
        expect(testo).toMatch(/incantesimi distintivi/);
    });

    it('Apocalypse mount = «cavalcatura apocalittica»: «cavalcatura dell\'apocalisse» è vietato, l\'archetipo «Cavaliere dell\'Apocalisse» no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ["la tua cavalcatura dell'apocalisse", 'Cavalcatura dell’Apocalisse', "le cavalcature dell'apocalisse"]) {
            expect(rules(vecchio), vecchio).toEqual(['cavalcatura-apocalittica']);
        }
        expect(rules("la tua cavalcatura apocalittica; il Cavaliere dell'Apocalisse; un cavaliere dell'apocalisse in sella")).toEqual([]);
    });

    it('Pristine Weapon = «Arma Incontaminata»: «Arma Purificata» è vietato, «purificata» nel senso comune no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        expect(rules('Arma Purificata')).toEqual(['arma-incontaminata']);
        expect(rules('Arma Incontaminata; l\'acqua purificata; la tua arma viene purificata')).toEqual([]);
    });

    it('Evasive Reflexes = «Riflessi Evasivi»: «Riflessi Elusivi» è vietato, le creature elusive no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        expect(rules('Riflessi Elusivi')).toEqual(['riflessi-elusivi']);
        expect(rules('Riflessi Evasivi; creature elusive; i suoi movimenti elusivi')).toEqual([]);
    });

    it('Sneak Attack = «Attacco Furtivo» con le maiuscole anche nel testo corrente (anche nelle tabelle che la scansione non legge)', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const sbagliato of ['danni da attacco furtivo', 'Attacco furtivo', 'i tuoi attacchi furtivi', 'attacco Furtivo']) {
            expect(rules(sbagliato), sbagliato).toEqual(['attacco-furtivo-minuscolo']);
        }
        expect(rules('danni da Attacco Furtivo; i tuoi Attacchi Furtivi; un attacco in Furtività')).toEqual([]);
        // termini di difesa dei mostri ed etichette delle icone: valori sotto chiavi inglesi, fuori dalla scansione generale
        for (const file of ['src/utils/monsterTextIt.ts', 'src/icons/names.ts']) {
            expect(readFileSync(join(process.cwd(), file), 'utf8'), file).not.toMatch(/[Aa]ttacco furtivo/);
        }
    });

    it('anche nel dizionario it.ts (valore di una chiave UI)', () => {
        const v = findViolations(dictionaryStrings({ 'prova.chiave': 'Scheda del Negromante' }), TERMS);
        expect(v.map((x) => `${x.rule}@${x.file}#${x.key}`)).toEqual([`negromante@${IT_TS_FILE}#prova.chiave`]);
    });

    it('aggettivi e nomi comuni di «Negromante» sono vietati come la forma maiuscola', () => {
        expect(findViolations(sample('un rito negromantico'), TERMS).map((x) => x.rule)).toEqual(['negromante']);
        expect(findViolations(sample('i negromanti del culto'), TERMS).map((x) => x.rule)).toEqual(['negromante']);
    });

    it('«negromanzia» e «negromantico/a» sono vietati (decisione utente 2026-11-13: necromanzia/necromantico)', () => {
        expect(findViolations(sample('studia la negromanzia'), TERMS).map((x) => x.rule)).toEqual(['negromanzia']);
        expect(findViolations(sample('Negromanzia Esperta'), TERMS).map((x) => x.rule)).toEqual(['negromanzia']);
        expect(findViolations(sample('la magia negromantica'), TERMS).map((x) => x.rule)).toEqual(['negromante']);
    });

    it('«Cursebound», «Major Curse» ed «Extreme Curse» non restano in inglese nei testi italiani', () => {
        expect(findViolations(sample('Valore Cursebound'), TERMS).map((x) => x.rule)).toEqual(['cursebound']);
        expect(findViolations(sample('Sblocca: Liv. 11 (Major Curse)'), TERMS).map((x) => x.rule)).toEqual(['cursebound']);
        expect(findViolations(sample('Sblocca: Liv. 17 (Extreme Curse)'), TERMS).map((x) => x.rule)).toEqual(['cursebound']);
        expect(findViolations(sample('Vincolato dalla Maledizione,Maledizione Maggiore, Maledizione Estrema'), TERMS)).toEqual([]);
    });

    it('Counterspell = «Controincantesimo»: «Contromagia», «Contro-incantesimo», «Contraincantesimo» sono vietati', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Contromagia (Preparato)')).toEqual(['contromagia']);
        expect(rules('{Contromagia} contro un incantesimo')).toEqual(['contromagia']);
        expect(rules('Contro-incantesimo Astuto')).toEqual(['contromagia']);
        expect(rules('Contraincantesimo del Peccato')).toEqual(['contromagia']);
        expect(rules('Contrincantesimo')).toEqual(['contromagia']);
        expect(rules('le contromagie del mago')).toEqual(['contromagia']);
        expect(rules('Contro-magie')).toEqual(['contromagia']);
        expect(rules('Controincantesimo (Preparato), Anello dei Controincantesimi')).toEqual([]);
    });

    it('Abysium = «Abisio», Mithral = «Mitral» (decisione utente 2026-11-27): «abysium» e «mitrile» sono vietati', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Frammento di Abysium')).toEqual(['abysium']);
        expect(rules("estrarre l'abysium è pericoloso")).toEqual(['abysium']);
        expect(rules('Mitrile')).toEqual(['mitrile']);
        expect(rules('una lama di mitrile')).toEqual(['mitrile']);
        expect(rules("l'abisio irradia; Frammento di Abisio; una lama di mitral")).toEqual([]);
        // non è testo italiano: il nome inglese di una creatura in un elenco, e i riferimenti agli oggetti
        expect(rules('Abysium Horror')).toEqual([]);
        expect(rules('@UUID[Compendium.pf2e.equipment-srd.Item.Abysium Powder] velenosa')).toEqual([]);
    });

    it('lotto fix-materiali-it: i nomi inglesi dei materiali del Remaster sono vietati nei testi italiani; i casi voluti no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        const vietati: [string, string][] = [
            ['una cotta di maglia di dawnsilver', 'dawnsilver'],
            ['un ferro da cialde di Dawn Silver', 'dawnsilver'],
            ['un arco di duskwood', 'duskwood'],
            ['un arco di darkwood', 'duskwood'],
            ['una lancia +2 di legno scuro colpo potente superiore', 'legno-scuro'],
            ['Legno Scuro', 'legno-scuro'],
            ['un ramo di peachwood', 'peachwood'],
            ["l'orichalcum è molto ambito", 'orichalcum'],
            ['un lingotto di sovereign steel', 'sovereign-steel'],
            ['una lama di cold iron', 'cold-iron'],
            ['proiettili di cold-iron', 'cold-iron'],
            ['una lama di adamantine', 'adamantine'],
            ["l'adamantine è duro", 'adamantine'],
            ['fisico 15 (eccetto adamantine)', 'adamantine'],
            ['scolpito nel ferro o nel mithral', 'mithral'],
            ['questo prezioso skymetal', 'skymetal'],
            ['i sette skymetals', 'skymetal'],
            ['un amuleto di keep stone', 'keep-stone'],
            ['un frammento di sisterstone', 'sisterstone'],
            ['una scheggia di throneglass', 'throneglass'],
            ['1.250 mo di dragonhide', 'dragonhide'],
            ['uno specchio di warpglass', 'materiali-senza-nome-it'],
            ['un mantello di dreamweb', 'materiali-senza-nome-it'],
            ['una pietra di sloughstone', 'materiali-senza-nome-it'],
            ['una pelliccia grisantian', 'materiali-senza-nome-it'],
        ];
        for (const [testo, regola] of vietati) expect(rules(testo), testo).toEqual([regola]);
        // le rese italiane e i casi voluti restano
        expect(rules("una lama in argento dell'alba")).toEqual(['dawnsilver']); // il nome di prima del lotto 5
        expect(rules("argentalba, legno crepuscolare, legno di pesco, oricalco, acciaio sovrano, ferro freddo")).toEqual([]);
        expect(rules("adamantio, mitral, metallo celeste, pietra della rocca, sorellapietra, vetro del trono, pelle di drago")).toEqual([]);
        // aggettivo italiano «adamantino» (il plurale femminile «adamantine» va in whitelist, come «Lame Adamantine») e nome approvato
        // della creatura «Colpitore di Skymetal» (caso D11)
        expect(rules('Mantra Adamantino; Colpi di Adamantio')).toEqual([]);
        expect(rules('Il Colpitore di Skymetal effettua un Colpo; un colpitore di skymetal somiglia a un serpente')).toEqual([]);
        // i materiali con il nome italiano uguale all'inglese non sono vietati
        expect(rules('djezet, inubrix, noqual, siccatite')).toEqual([]);
        // i riferimenti agli oggetti non sono testo visibile
        expect(rules('@UUID[Compendium.pf2e.equipment-srd.Item.Dawnsilver Tree]')).toEqual([]);
    });

    it('Low-light vision = «visione crepuscolare»: «visione in penombra» è vietato, la penombra come luce fioca no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Visione in penombra')).toEqual(['visione-in-penombra']);
        expect(rules('Ottieni visione nella penombra')).toEqual(['visione-in-penombra']);
        expect(rules('Visione crepuscolare; vede nella penombra come se fosse luce intensa; in luce intensa o in penombra')).toEqual([]);
    });

    it('Darkvision = «scurovisione»: «visione al buio» è vietato, «vedere al buio» resta', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Ottieni visione al buio')).toEqual(['visione-al-buio']);
        expect(rules('Visione al buio superiore')).toEqual(['visione-al-buio']);
        expect(rules('Ottieni scurovisione; puoi vedere al buio; visione crepuscolare')).toEqual([]);
    });

    it('un tratto si chiama col suo nome («tratto lotta», mai «tratto afferrare»); disarmare, spingere, spazzare e sbilanciare sono i nomi della wiki', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['ottiene il tratto afferrare', 'il tratto arma sgambettare', 'i tratti disarmato e afferrare', 'tratti contraccolpo, impeto, afferrare', 'i seguenti tratti di arma: lottare', 'con il tratto disarmare o parare', 'onde (portata 4,5 m, sgambettare, lancio 6 m)', 'fauci (afferrare)']) {
            expect(rules(vecchio), vecchio).toEqual(['tratto-col-verbo']);
        }
        expect(rules('il tratto spingere per questo tentativo di Spingere; frusta (disarmare, accurata, sbilanciare); un tratto di catena, che aiuta a lottare; può usare Afferrare')).toEqual([]);
    });

    it('backswing è «recupero» e forceful «impeto»; contraccolpo (kickback) e le parole comuni restano', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['il tratto controcolpo o poderoso', 'i tratti contraccolpo, impetuoso, portata', 'ottiene il tratto potente', 'ha il tratto parata all\'indietro', 'i tratti agile e forzante', 'i tratti backswing e forceful', 'i tratti agile, accurato, vigoroso', 'falcione (impetuosa, portata 4,5 m)', 'Fauci (poderoso)']) {
            expect(rules(vecchio), vecchio).toContain('tratto-colpo-di-ritorno-vigorosa');
        }
        expect(rules('il tratto contraccolpo; i tratti recupero e impeto. Colpi poderosi; la Mano Potente; un bracciale di quarzo vigoroso')).toEqual([]);
    });

    it('tremorsense è «percezione tellurica»; il talento «Senso delle Vibrazioni» resta', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['hai senso del tremore', 'percezione del tremore come senso impreciso', 'un senso tellurico impreciso', 'Percezione delle Vibrazioni (terra)', 'percezione tremorica imprecisa', 'il tremorsenso diventa preciso', 'il senso del tremito', 'la sensibilità alle vibrazioni', 'il tuo percepire le vibrazioni diventa preciso', 'Percepire le Vibrazioni 18 m']) {
            expect(rules(vecchio), vecchio).toEqual(['percezione-tellurica']);
        }
        expect(rules('percezione tellurica (imprecisa); Senso delle Vibrazioni; puoi percepire le vibrazioni del terreno')).toEqual([]);
    });

    it('lifesense è «senso vitale»; il talento «Percezione Vitale Necromantica» resta', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['ottieni percezione della vita imprecisa', 'Percezione vitale', 'per ingannare il senso della vita']) {
            expect(rules(vecchio), vecchio).toEqual(['senso-vitale']);
        }
        expect(rules('senso vitale (impreciso); Percezione Vitale Necromantica; la percezione degli spiriti')).toEqual([]);
    });

    it('il tratto finesse è «accurata», mai «finezza»; la parola comune resta', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['un\'arma agile o a finezza', 'con armi agili o finezza', 'tratti agile e finezza', 'il tratto finezza', 'hanno i tratti agile, disarmare, finezza, non letale', 'artiglio (agile, finezza)']) {
            expect(rules(vecchio), vecchio).toEqual(['finezza-tratto']);
        }
        expect(rules('la loro naturale finezza, i vishkanya; richiede finezza e astuzia; inganno magistrale, finezza fisica')).toEqual([]);
    });

    it('il tratto finesse non resta in inglese in una frase italiana', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['Des ai danni con armi finesse', 'un\'arma finesse o un\'asta', 'un\'arma da mischia non finesse a due mani', 'un attacco finesse', 'armi agili o finesse']) {
            expect(rules(vecchio), vecchio).toEqual(['finesse-in-italiano']);
        }
        expect(rules('un\'arma accurata o un attacco senz\'armi accurato; Dex to damage with finesse weapons; non-finesse melee weapon')).toEqual([]);
    });

    it('Mindless = «privo di intelletto»: «senza mente» e «privo di mente» sono vietati, «senza anima né mente» no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['una creatura senza mente', 'Pur senza mente, i globster', 'predatori Senza Mente.', 'il tratto @UUID[x]{senza mente}', 'creature senza menti', 'una creatura priva di mente', 'sono privi di mente', 'melme prive di mente']) {
            expect(rules(vecchio), vecchio).toEqual(['senza-mente']);
        }
        expect(rules('privo di intelletto, priva di intelletto, privi di intelletto, prive di intelletto; senza anima né mente; senza mentire')).toEqual([]);
    });

    it('anche le descrizioni delle stirpi sono scansionate', () => {
        expect(ancestryStrings().length).toBeGreaterThan(20);
        const prova = ancestryStrings().slice(0, 1).map((s) => ({ ...s, text: `${s.text} Creature senza mente.` }));
        expect(findViolations(prova, TERMS).map((x) => x.rule)).toContain('senza-mente');
    });

    it('le glosse volute da una decisione restano: «(Dragon Claws)» (utente 2026-12-08) e «yo-yo (bandalore)»', () => {
        expect(findViolations(sample('sostituisce il vecchio Artigli di Drago (Dragon Claws); uno yo-yo (bandalore)'), TERMS)).toEqual([]);
    });

    it('l\'inglese di un termine di gioco tra parentesi è vietato («robusto (tough)»); i nomi propri e l\'italiano tra parentesi restano', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['scurovisione e robusto (tough)', 'gruppo da rissa (brawling)', 'i tratti accurato (Finesse)', 'Sapienza (Lore)', 'Attivazione 1 (concentrazione, morph)', 'il tratto evocazione (summon)', 'incarnazione (incarnate)']) {
            expect(rules(vecchio), vecchio).toEqual(['glossa-inglese-tra-parentesi']);
        }
        expect(rules('Sapienza (Katapesh); Sapienza (Mercantile); Piastre (Moderate); Ladro (Arbiter); la Caduta della Terra (Earthfall); Manette (Discrete); Martelli (For); (concentrazione, morfosi)')).toEqual([]);
        // glosse volute (src/audit/testoIt.eccezioni.ts, decisione del coordinatore 2026-11-27): restano ammesse
        expect(rules('Avanzi (Stride), poi sei Accelerato (Quickened) e usi il Vantaggio Superare in Astuzia (Outwit)')).toEqual([]);
    });

    it('Thievery = «Furto»: «Latrocinio» è vietato (revisione della PR #472, 2026-12-04)', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('tenta una prova di Latrocinio')).toEqual(['latrocinio']);
        expect(rules('Competenza in latrocinio')).toEqual(['latrocinio']);
        expect(rules('tenta una prova di Furto; Furto Rapido')).toEqual([]);
    });

    it('lotto 5 (2026-12-23): i nomi di prima degli oggetti e delle rune sono vietati, quelli della wiki e le parole comuni no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['Spada Lunga', 'due spade lunghe', 'una grande clava', 'Ascia Bipenne', 'il tuo trovastrada', 'Fasciature dei Colpi Potenti', "Abiti dell'Esploratore", 'un libro di formule', 'Pietra dell\'Eone (Mezzaluna)', 'un elisir di vita',
            'Fiala di Acido (Superiore)', 'una pozione curativa', 'Borsa Capiente', 'proiettili da fionda', 'Attrezzi da Ladro', 'kit da guaritore', 'Tocco Spettrale', '@UUID[Compendium.pf2e.equipment-srd.Item.x]{Kit da Riparazione}']) {
            expect(rules(vecchio), vecchio).toEqual(['oggetti-nomi-precedenti']);
        }
        for (const vecchio of ['una runa di colpo potente', 'Runa Flagello', 'la runa ferente', 'la runa del ritorno', 'un pugnale +1 colpo potente', 'un\'ascia +2 ferente']) {
            expect(rules(vecchio), vecchio).toEqual(['rune-forme-precedenti']);
        }
        for (const vecchio of ['uno stocco', 'Fioretto', 'due rapiere']) expect(rules(vecchio), vecchio).toEqual(['stocco']);
        expect(rules("Spada d'Arme; Randello Pesante; Grande Ascia; Navimagnete; Fasciature dei Colpi Possenti; Vestiti da Esploratore; Formulario; Pietra degli Eoni (Mezzaluna); Ampolla d'Acido; Borsa Spaziosa; Strumenti da Scasso; "
            + "Tocco Fantasma; la runa ritornante; un'ascia di ferimento +2; un pugnale poderoso +1; sferra un colpo potente; la spada è lunga; Spada da Lato; Stocco d'Ombra")).toEqual([]);
    });

    it('Reinforcing Rune = «Runa Rinforzante (…)» (lotto 5; prima «Runa di Rinforzo», decisione utente 2026-11-28, C9): «runa Rinforzo» è vietato', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('uno scudo ottiene la runa Rinforzo minore')).toEqual(['runa-rinforzo']);
        expect(rules('Runa rinforzo')).toEqual(['runa-rinforzo']);
        expect(rules('Le rune Rinforzo incise sullo scudo')).toEqual(['runa-rinforzo']);
        expect(findViolations(dictionaryStrings({ 'prova.runa': 'Runa Rinforzo' }), TERMS).map((x) => x.rule)).toEqual(['runa-rinforzo']);
        for (const vecchio of ['Runa di Rinforzo (Minore)', 'la runa di rinforzo del tuo livello', 'le rune di rinforzo']) expect(rules(vecchio), vecchio).toEqual(['runa-rinforzo']);
        expect(rules("Runa Rinforzante (Minore); la runa rinforzante del tuo livello; Runa rinforzante concessa; le rune rinforzanti; Scudo d'Acciaio (Rinforzante Moderata)")).toEqual([]);
    });

    it('Striking = «Poderosa» (lotto 5; prima «Colpo Potente», C12): «runa Colpitore» è vietato, i talenti «Colpitore …» no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['Runa colpitore', 'la runa di Colpitore', 'le rune colpitore', 'Colpitore (Superiore)', 'Colpitore (Maggiore)', 'Colpitore Mitico']) {
            expect(rules(vecchio), vecchio).toEqual(['runa-colpo-potente']);
        }
        expect(rules('Colpitore Reattivo, Colpitore Letale, Colpitore Magico; una runa poderosa; Poderosa (Superiore)')).toEqual([]);
    });

    it('la cifra sta in fondo alle rune, come nella wiki: «pugnale poderoso +1», mai «pugnale +1 poderoso»', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['un pugnale +1 poderoso', 'armi +2 poderose superiori', 'mazzafrusto +1, poderoso', "Spada d'Arme +2 (Poderosa Superiore)", 'corazza +2 resiliente',
            'un\'ascia +1 di ferimento', 'una lama poderosa +1 infuocata', 'uno spadone poderoso superiore +3 e folgorante']) expect(rules(vecchio), vecchio).toEqual(['cifra-prima-della-runa']);
        expect(rules("un pugnale poderoso +1; armi poderose superiori infuocate +2; armatura resiliente superiore +2; Runa di Potenziamento +1; una spada poderosa +2 con tocco fantasma; "
            + 'poderosa superiore sacra +2 di ferro freddo; un bonus di +2 ai tiri per colpire; +1 a Furtività')).toEqual([]);
        // Testi giusti che la regola larga potrebbe prendere: un elenco di rune separate, le prove, un participio, un materiale senza runa
        expect(rules('se la tua arma avesse le rune +1, Poderosa e Riserva di Incantesimi; Magia della Linea di Sangue (+1 Inganno); +2 di status a Volontà; +1 di status alle tue prove di Inganno; Car +4 Forza; '
            + "una spada d'arme poderosa +1 animata dalla coscienza di un bardo; armatura completa +1 di ottone è rivestita; un potenziamento d'arma +1 e di una runa poderosa")).toEqual([]);
    });

    it('la regola della cifra vede ogni runa dei cataloghi, accordata, e ogni materiale in mezzo', () => {
        const hits = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule).includes('cifra-prima-della-runa');
        const runes = [...Object.values(PROPERTY_RUNES), ...Object.values(ARMOR_PROPERTY_RUNES)].map(r => r.nameIt!);
        expect(runes.length).toBeGreaterThan(150);
        const missed = runes.flatMap(name => {
            const forms = (['ms', 'fs', 'mp', 'fp'] as const).map(form => agreeRuneNameIt(name, form).toLowerCase());
            // Una runa-aggettivo cambia con l'arma («spada +1 alata»); un sostantivo si scrive con «di» («tessuto di foglie +1 di assistenza»)
            const texts = new Set(forms).size > 1 || /^(?:resistente|di lancio)/.test(forms[0]) ? forms : [`di ${forms[0]}`];
            return texts.filter(text => !hits(`un'arma +1 ${text}`));
        });
        expect(missed).toEqual([]);
        const materials = getAllMaterials().map(m => m.nameIt!.replace(/[()]/g, '').toLowerCase()).filter(name => !name.includes('/'));
        expect(materials.length).toBeGreaterThan(20);
        expect(materials.flatMap(m => [`una lancia +2 di ${m} poderosa superiore`, `una lancia +3 di ${m} di qualità alta infuocata`]).filter(t => !hits(t))).toEqual([]);
    });

    it('Nanites = «naniti» (decisione utente 2026-12-05, revisione #493): «Nanoniti» e «nanobot» sono vietati', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Ondata di Nanoniti')).toEqual(['naniti']);
        expect(rules('Velo di nanoniti')).toEqual(['naniti']);
        expect(rules('I tuoi nanobot escono in volo dal tuo corpo')).toEqual(['naniti']);
        expect(rules('Ondata di Naniti (Bagliore); i tuoi naniti; Naniti Riparatori')).toEqual([]);
    });

    it('Witchflame = «Fiamma Stregata» (decisione utente 2026-12-05, revisione #493): «Fuoco di Strega» è vietato, il «fuoco stregato» (creatura) no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Effetto: Fuoco di Strega (Successo)')).toEqual(['fiamma-stregata']);
        expect(rules('immune al fuoco di strega per 1 ora')).toEqual(['fiamma-stregata']);
        expect(rules('Innesco del Fuoco di Strega')).toEqual(['fiamma-stregata']);
        expect(rules("Fiamma Stregata Opportuna; immune alla fiamma stregata; il fuoco stregato; i fuochi stregati")).toEqual([]);
    });

    it('QA n244: Red Mantis = «Mantide Rossa» («Mantis Rossa» vietato), ratfolk = «rattoidi» («Ratfolk» vietato nei testi italiani)', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Scuola di Magia della Mantis Rossa')).toEqual(['mantis-rossa']);
        expect(rules('Scuola di Magia della Mantide Rossa; Dedizione dell\'Assassino della Mantide Rossa; Dio Mantide Achaekek')).toEqual([]);
        expect(rules('Capriola Ratfolk')).toEqual(['ratfolk']);
        expect(rules('con altri ratfolk in battaglia')).toEqual(['ratfolk']);
        expect(rules('Riposizione Rapida (Ratfolk)')).toEqual(['ratfolk']);
        expect(rules('Capriola dei Rattoidi; Sapienza dei Rattoidi; Riposizione Rapida (Rattoidi); Granatiere Rattoide')).toEqual([]);
        // il campo «en» dei testi delle creature resta inglese e non conta
        const creatura = flattenStrings({ entries: [{ name: 'Swarming', creatures: ['Gref'], en: 'A ratfolk can end its movement', it: 'Un rattoide può terminare il movimento' }] }, 'src/data/i18n/creatures-tranche-texts/prova.it.json');
        expect(findViolations(creatura, TERMS).map((x) => x.rule)).toEqual([]);
    });

    it('«Runa Rinforzante» con il grado senza parentesi è vietato, e «Rinforzo» anche se è il testo di un collegamento (C9, lotto 5)', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        // com'è scritto nella descrizione del privilegio del Campione
        expect(rules('uno scudo ottiene la runa di @UUID[Compendium.pf2e.equipment-srd.Item.Reinforcing Rune (Minor)]{Rinforzo} minore. Man mano')).toEqual(['runa-rinforzo']);
        for (const grado of ['minore', 'inferiore', 'moderato', 'moderata', 'superiore', 'maggiore', 'supremo', 'Suprema']) {
            expect(rules(`la runa di Rinforzo ${grado}`), grado).toEqual(['runa-rinforzo']);
            expect(rules(`la runa rinforzante ${grado}`), grado).toEqual(['runa-rinforzo']);
        }
        expect(rules('le rune di rinforzo minori')).toEqual(['runa-rinforzo']);
        expect(rules('la runa di <strong>Rinforzo</strong> maggiore')).toEqual(['runa-rinforzo']);
        expect(rules("la @UUID[Compendium.pf2e.equipment-srd.Item.Reinforcing Rune (Minor)]{Runa Rinforzante (Minore)}; la runa rinforzante del tuo livello (inferiore al 7° livello); Scudo d'Acciaio (Rinforzante Moderata)")).toEqual([]);
        // le altre regole continuano a non leggere il testo dei collegamenti
        expect(rules('@UUID[Compendium.pf2e.spell-effects.Item.Spell Effect: Prova]{Il Negromante}')).toEqual([]);
    });

    it('«Velocità» maiuscola nei tipi di Velocità (lotto tratti-cavalcature) e «dàimon» per il nome della creatura (lotto 3b)', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['una velocità di volo di 9 m', 'velocità di nuoto', 'velocità di scalata', 'velocità di scavo', 'la tua velocità terrestre', 'pari alla velocità sul terreno', 'la sua velocità a terra']) {
            expect(rules(vecchio), vecchio).toEqual(['velocita-tipi-maiuscola']);
        }
        expect(rules('Velocità di volo, Velocità sul terreno; la velocità di viaggio; a metà velocità; uno scatto di velocità')).toEqual([]);
        // Land Speed ha una forma sola (lotto compagni-testi)
        for (const vecchio of ['la tua Velocità terrestre', 'le Velocità terrestri', 'Velocità di terra', 'Velocità di Terra', 'Velocità a terra 4,5 m', 'la Velocità sulla terraferma']) {
            expect(rules(vecchio), vecchio).toEqual(['velocita-sul-terreno']);
        }
        expect(rules('Corre a gran velocità sulla terraferma.')).toEqual([]);
        for (const vecchio of ['i daimon organizzano', 'una forma di daimonion Grande', 'scegli lacridaimon', 'un Leucodaimon', 'due daimoni', 'i daemon organizzano', 'il tratto daemon']) {
            expect(rules(vecchio), vecchio).toEqual(['daemon-non-daimon']);
        }
        expect(rules('i dàimon organizzano; un Dàimon; lacridaemon; Patto Daimonico; Energie daimoniche; aura daimonica; spiriti daimonici')).toEqual([]);
    });

    it('il riflessivo si scrive «sé stesso», senza toccare il verbo «come se stessi usando» (lotto compagni-testi)', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['protegge se stesso', 'Donare Se Stessi', 'una parte di se stessa', 'mettere in pericolo se stesse e la loro prole', 'curano solo se stessi.']) {
            expect(rules(vecchio), vecchio).toEqual(['se-stesso-accento']);
        }
        for (const giusto of [
            'sé stesso, sé stessa, sé stessi e sé stesse',
            'come se stesse usando l’azione Impersonare',
            'come se stesse sempre usando un incantesimo',
            'Determina il dado come se stessi attaccando con l’arma',
            'Per esempio, se stessi costruendo una mazzastella',
            'quindi, se stessi lanciando questo rituale',
            'mentre se stessi per colpire un bersaglio',
        ]) {
            expect(rules(giusto), giusto).toEqual([]);
        }
    });

    it('le parole italiane corrette non scattano (Necromante, necromanzia, grado di competenza/successo)', () => {
        const ok = sample('Il Necromante studia la necromanzia e la magia necromantica; il tuo grado di competenza e il grado di successo contano. Qualità standard 5 20 10.');
        expect(findViolations(ok, TERMS)).toEqual([]);
    });

    it('«rango» riferito a incantesimi, slot, contrasto o competenza viene segnalato (lotto 3b); «grado» e il rango sociale no', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['un incantesimo di 3° rango', 'uno slot di rango 2', 'il rango dell\'incantesimo', 'il rango dell’incantesimo', 'Rango 4', 'il rango di contrasto', 'il tuo rango di competenza', 'Intensificato (5° rango)', 'incantesimi del rango più alto', 'rango e rarità']) {
            expect(rules(vecchio), vecchio).toEqual(['rango-incantesimo']);
        }
        for (const giusto of ['un incantesimo di 3° grado', 'uno slot di grado 2', 'sei in grado di lanciare incantesimi', 'un nobile di alto rango', 'i membri di rango superiore del culto', 'nei ranghi dell\'esercito']) {
            expect(rules(giusto), giusto).toEqual([]);
        }
    });

    it('lotto 3b: «bonus di stato» e le forme precedenti dei termini del personaggio sono vietate; il senso comune resta', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        for (const vecchio of ['un bonus di stato di +1', 'una penalità di stato', 'un bonus di +2 di stato', 'bonus di circostanza o di stato', '+1 di stato ai tiri salvezza', 'bonus stato']) {
            expect(rules(vecchio), vecchio).toEqual(['bonus-di-stato']);
        }
        for (const vecchio of ['status bonus', 'un bonus status', 'Status:']) expect(rules(vecchio), vecchio).toEqual(['status']);
        for (const vecchio of ['un aumento di caratteristica', 'il modificatore della tua caratteristica', 'la tua caratteristica chiave', 'la caratteristica da incantatore', 'sei non addestrato', 'un\'abilità non addestrata', 'la Fonte Divina',
            'tenti di controbilanciare l\'effetto', 'una prova di controbilanciamento', 'un incantesimo di retaggio', 'un retaggio versatile', 'Ingombro 2', 'ingombro leggero', 'il tuo limite di ingombro', '2 di ingombro', 'Ingombro L']) {
            expect(rules(vecchio), vecchio).toEqual(['termini-forme-precedenti']);
        }
        expect(rules('un bonus di status di +1; una penalità di status; +1 di status alla CA; lo stato d\'animo; un capo di stato; un aumento di attributo; attributo chiave; caratteristiche fisiche; Caratteristiche Chiave; '
            + 'senza addestramento; un occhio inesperto; un occhio non addestrato; Sorgente Divina; contrastare; prova di contrasto; ciondoli controbilancianti; talento di retaggio; il tuo retaggio culturale; lignaggio versatile; Volume 2; spazi ingombri; Ingombrato 1')).toEqual([]);
    });

    it('sigle inglesi: gp, BT, HP, Rank, un unica', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Costa 5 gp')).toEqual(['gp-valuta']);
        expect(rules('Durezza 8, PF 32, BT 16')).toEqual(['bt-soglia-rottura']);
        expect(rules('HP compagno')).toEqual(['hp-inglese']);
        expect(rules('Rank 2')).toEqual(['rank-inglese']);
        expect(rules('un unica volta')).toEqual(['un-unica']);
        expect(rules("un'unica volta, 5 mo, SR 16, PF 32")).toEqual([]);
    });

    it('«Lv»/«Lv.» è vietato, «Liv.» no (decisione utente 2026-11-13)', () => {
        const rules = (t: string) => findViolations(sample(t), TERMS).map((x) => x.rule);
        expect(rules('Forma del Drago (Lv. 12)')).toEqual(['lv-livello']);
        expect(rules('Lv 3')).toEqual(['lv-livello']);
        expect(rules('Forma del Drago (Liv. 12)')).toEqual([]);
        expect(rules('Lvl, lvl e Livello 3')).toEqual([]);
    });

    it('i riferimenti @UUID[...] e i tag HTML non contano come testo visibile', () => {
        const t = '<p>@UUID[Compendium.pf2e.spell-effects.Item.Spell Effect: Iron Gut (3rd Rank)]{Intestino di Ferro}</p>';
        expect(findViolations(sample(t), TERMS)).toEqual([]);
    });

    it('la whitelist copre solo le voci elencate e segnala quelle obsolete', () => {
        const v = findViolations(sample('Costa 5 gp'), TERMS);
        const ok = applyWhitelist(v, [{ rule: 'gp-valuta', file: v[0].file, keys: ['descriptions/PROVA'], motivo: 'prova' }]);
        expect(ok).toEqual({ unexpected: [], obsolete: [] });
        const stale = applyWhitelist([], [{ rule: 'gp-valuta', file: 'x.it.json', keys: ['descriptions/VECCHIA'], motivo: 'prova' }]);
        expect(stale.obsolete).toEqual([{ rule: 'gp-valuta', file: 'x.it.json', key: 'descriptions/VECCHIA' }]);
    });

    it('ogni regola ha id univoco, motivo e una regex valida', () => {
        const ids = TERMS.map((r) => r.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const r of TERMS) {
            expect(r.motivo.length, r.id).toBeGreaterThan(10);
            expect(() => new RegExp(r.pattern, r.flags ?? ''), r.id).not.toThrow();
        }
    });

    it('QA n243b: «Performance»/«Performances» in maiuscolo vietati (Well-Versed era «Esperto Performances»), il nome comune e l\'etichetta dei tiri no', () => {
        const rules = (text: string, file?: string) => findViolations(sample(text, file), TERMS).map((x) => x.rule);
        expect(rules('Esperto Performances', 'src/data/translations.ts')).toEqual(['performance-inglese']);
        expect(rules('Ottieni il talento Performance Marziale.')).toEqual(['performance-inglese']);
        expect(rules('identificare la magia usando Performance.')).toEqual(['performance-inglese']);
        expect(rules('Ben Ferrato')).toEqual([]);
        expect(rules('Le tue performance militari ispirano, con una performance visiva.')).toEqual([]);
        expect(rules('Attivazione—Contro Esibizione; il talento Controesibirsi')).toEqual([]);
        expect(rules('Esibizione [[/r 1d20+35 #Performance]]{+35}')).toEqual([]);
    });

    it('nomi dei manuali italiani (2026-12-22): i nomi precedenti di abilità, condizioni e Recall Knowledge sono vietati, le parole comuni no', () => {
        const rules = (text: string) => findViolations(sample(text), TERMS).map((x) => x.rule);
        for (const vecchio of ['una prova di Intimidire', 'prove di Intrattenere.', 'il talento Intrattenimento Versatile', 'Artigianato e Intrattenimento', 'alle prove di Spettacolo', 'addestrato in Conoscenza (Guerra)', 'due Conoscenze (a tua scelta)', '@UUID[Compendium.x.Item.y]{Conoscenza (Guerra)}']) {
            expect(rules(vecchio), vecchio).toEqual(['abilita-nomi-precedenti']);
        }
        for (const vecchio of ['diventa Infiacchita 2', 'è Stupefatto', 'sono stupefatte 1', 'sei Velocizzato', 'è Prosciugata 1', 'diventa Scortese', 'subisce Danni Persistenti', '@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Prosciugato 1}']) {
            expect(rules(vecchio), vecchio).toEqual(['condizioni-nomi-precedenti']);
        }
        for (const vecchio of ['per Ricordare Conoscenza', 'Ricordi Conoscenza su', 'Ricordare Sapienza', 'Ricordare Nozioni', 'Rievocare Conoscenze', '@UUID[Compendium.pf2e.actionspf2e.Item.Recall Knowledge]{Ricordare Conoscenza}']) {
            expect(rules(vecchio), vecchio).toEqual(['ricordare-conoscenza']);
        }
        // lotto 2: azioni, talenti generici e di abilità, bardo
        for (const vecchio of ['Rotolare Attraverso il suo spazio', 'Rotoli Attraverso', 'ti Metti al Riparo', 'ti Getti a Terra', 'Fare una Buona Impressione', 'Intuisci le Intenzioni', 'Alzi uno Scudo', 'la reazione Blocco con lo Scudo', 'Specializzazione nelle Armi', 'il talento Medicina da Battaglia', 'Tradizione Bardica', 'Dedizione del Maestro di Sapere', 'il trucchetto Inno Coraggioso', 'Attivazione—Controesibizione', 'la musa Enigma', '@UUID[Compendium.pf2e.feats-srd.Item.x]{Polimata Eclettico}']) {
            expect(rules(vecchio), vecchio).toEqual(['azioni-talenti-nomi-precedenti']);
        }
        // lotto 3a: stirpi, archetipi e classi (solo i nomi vecchi non ambigui)
        for (const vecchio of ['Dedizione del Ladro', 'la Dedizione della Strega', 'Racket del Ladro', 'il racket Ladro Rissoso', 'Flessibilità in Combattimento', 'il tuo Terreno favorito', 'Percorso Senza Ostacoli: +3 m', 'Fonte Curativa', 'Compagno Animale Maturo (Druido)', 'Riparo Rapido (Ramingo)', 'un Goblin Infrangibile', '@UUID[Compendium.pf2e.feats-srd.Item.x]{Distrazione Perfetta}']) {
            expect(rules(vecchio), vecchio).toEqual(['classi-archetipi-nomi-precedenti']);
        }
        expect(rules("Dedizione della Canaglia; il racket Ladro; Canaglia (Ladro); un ladro di strada; la strega del villaggio; Dedizione del Fattucchiere; Terreno Prescelto; la fonte di luce; Sorgente Curativa; Emulo dei Fatati; Gettare a Terra Migliorato; Mimo Selvaggio; un umano esperto; (Ranger)")).toEqual([]);
        // lotto 3a: nomi dell'editore italiano (utente 2026-12-23)
        for (const vecchio of ["Dedizione dell'Evocatore", 'la Dedizione del Pistolero', 'Archetipo Pistolero', 'Evocatore Maestro', 'Precisione del Pistolero', 'Ricarica del Frombolieri', 'la tua Stirpe Magica', 'Stirpe Superiore', 'il signore dei demoni Treerazer', 'uno Squalo di Salamoia', 'Zombie Barcollante', 'Sciame di Pipistrelli Vampiro', 'La Guardia Portuale', '@UUID[Compendium.pf2e.pathfinder-monster-core.Actor.x]{Homunculus}']) {
            expect(rules(vecchio), vecchio).toEqual(['editore-nomi-precedenti']);
        }
        expect(rules("Dedizione del Convocatore; Dedizione dell'Evocatore Animale; Via del Pistolero; Sfida del Pistolero; un pistolero; l'evocatore di elementali; Linea di Sangue: Draconica; talento di stirpe; Fitànatos; Omuncolo; Mummia Barcollante; Guardia del Porto")).toEqual([]);
        // correttivo del lotto 3a: forme rimaste nelle frasi, nelle etichette d'archetipo e nelle tabelle interne
        for (const vecchio of ['nel tuo terreno prediletto', '@UUID[Compendium.pf2e.journals.x]{Padrone delle Bestie}', 'Sigillo del Domatore (Superiore)', 'Incantesimi del Convocatore', "Incantesimi dell'Oracolo", 'Ampiezza della Linea di Sangue', 'la Sorgente di Guarigione', 'i pistolieri', 'una gunwitch', 'fattucchiere pistolero', 'Stanza Protettiva', 'Protetto del Guardiacorpi', "Paragone dell'Armamento", 'la tua specializzazione nelle armi', 'dalla specializzazione in arma superiore', 'Aura della Vita','CD del cronoscivolatore', 'una lezione di base', "l'incantesimo di discendenza"]) {
            expect(rules(vecchio), vecchio).toEqual(['lotto3a-forme-precedenti']);
        }
        expect(rules("terreno preferito; il malocchio della vecchia; un pistolero; i tiratori; le streghe pistolere; Incantesimi del Convocatore al Giorno; Lanciare Incantesimi da Convocatore; Concentrazione della Linea; Specializzazione in Arma Mitica; specializzazione critica; Paragone dell'Implemento; Paragone della Linea di Sangue; la stanza protetta; Vocazione del Domatore; Aura di Vita; l'aura della vita; Elisir della Vita (Minore); la lezione di ballo; Lezione Base")).toEqual([]);
        // correttivo del lotto 2: forme delle azioni rimaste nelle frasi
        for (const vecchio of ['Effettui una Falcata e devi', 'Mezza Falcata', 'Fai un Passo fino alla tua Velocità', 'durante quelle azioni di Movimento', 'finché non Scappa', 'I tentativi di Scappare', "Puoi congedare l'incantesimo", "finché non congedi l'attivazione", 'gli effetti vengono anche congedati', "Sostieni l'Incantesimo", "puoi sostenere l'Incantesimo", "finché non Termini l'attivazione", 'se Termini la tua postura', 'mentre Ti Aggrappi a un Appiglio', 'per Aggrapparti a un bordo', 'quando li sgambetti', '@UUID[Compendium.pf2e.actionspf2e.Item.x]{celare un oggetto}', 'Scappare richiede una prova', 'le Falcate del tuo compagno', 'la Falcata iniziale', 'esegui di nuovo una Falcata', 'uno Sgambetto critico', 'Ogni volta che lo sostieni', 'per sostenere un maleficio', 'il requisito di Sgambetto di', 'sia lo Sgambetto sia il Colpo', 'essere sgambettato', 'contro la sua CD di Equilibrio', 'per Comandare un Animale', "l'azione Comanda un Animale", '@UUID[Compendium.pf2e.actionspf2e.Item.x]{Comandare un Animale}', 'mentre Fai Colpo', 'Attivazione—Decifra Scrittura', '@UUID[Compendium.pf2e.actionspf2e.Item.x]{Celare un Oggetto}', 'Percepire la Direzione', "per Apprendere l'Incantesimo", 'Sopravvivere, Tracciare e Coprire Tracce', "i personaggi che Individuano in un'area"]) {
            expect(rules(vecchio), vecchio).toEqual(['azioni-forme-precedenti']);
        }
        // frasi legittime che la prima stesura della regola vietava, e «congedarla» che resta libera
        for (const giusta of ['usa lo Sgambetto di Coda', "un'arma con lo sgambetto", 'impugni una Falcata', 'La Falcata è una spada', 'Individuano in un attimo la creatura', 'non puoi più congedarla', 'Scappare Via', "Termini un effetto che puoi Interrompere", 'usa lo Sgambetto della Foresta Intricata']) {
            expect(rules(giusta), giusta).toEqual([]);
        }
        expect(rules("Avanzi e devi; Avanzare a Metà; Falcata di Pietra; la falcata è una spada; fai un Passo; il tratto movimento; finché non Sfugge; prova a scappare; Pugnala e Scappa; Interrompi l'incantesimo; il wisp verrebbe semplicemente congedato; congedare un numero qualsiasi dei suoi simulacri; Mantieni l'incantesimo; un terreno che può sostenere il peso; sostenere la vita; il tratto sbilanciare; Sgambetto di Coda; la capacità Sgambettare; mantenere l'equilibrio; Equilibrio Saldo; Comandi un Animale; Comandare Animali; Tracciare la Runa; usare Individuare in un cono")).toEqual([]);
        expect(rules('ti Destreggi; Andare in Copertura; Cadi a Terra; Impressionare; Intuire; Alzi lo Scudo; Alzare uno Scudo di metallo; Parare con lo Scudo; Specializzazione con le Armi; Medicina di Combattimento; Sapienza dei Bardi; Inno di Coraggio; Contro Esibizione; la musa Enigmatica; mettersi al riparo dalla pioggia; gettarsi a terra; intuire le intenzioni di qualcuno; Rialzarsi di Colpo')).toEqual([]);
        expect(rules('una prova di Intimidazione; prove di Esibizione; Sapienza (Guerra); Ricordi Conoscenze; Ricordare Conoscenze (con Arcano); diventa Indebolita 2; sei Accelerato; Risucchiato 1; Sbigottite 1; è Maldisposto; Danno Persistente')).toEqual([]);
        expect(rules('per intrattenere la gente; intimidire un nemico; Intimidire la Folla; Intrattenere Impennata; Intrattenere di Jumping Jenny; Mente Prosciugata; prosciugato di vitalità; è così stupefatto dal tiro; una versione velocizzata; essere scortesi; 1d6 danni persistenti da fuoco; la conoscenza (quella vera)')).toEqual([]);
    });
});

/** Descrizioni italiane dei privilegi di classe (src/data/classFeatureDescriptionsIt/**, lotti D1/D2): stessa scansione dei JSON. */
// (con le misure convertite come a schermo: `getClassFeatureDescriptionIt` e l'indice dei dati le passano da `convertFeetInItalianText`)
const classFeatureStrings = (): ItalianString[] => Object.entries(CLASS_FEATURE_DESCRIPTIONS_IT)
    .map(([key, text]) => ({ file: 'src/data/classFeatureDescriptionsIt/', key, text: convertFeetInItalianText(text) }));

/** Descrizioni italiane delle eredità (src/data/heritageDescriptionsIt*): chiavi con il nome inglese, che la scansione dei moduli (chiavi `*It`) non vede. */
const heritageStrings = (): ItalianString[] => Object.entries(heritageDescriptionsIt)
    .map(([key, text]) => ({ file: 'src/data/heritageDescriptionsIt', key, text: convertFeetInItalianText(text) }));

/** Descrizioni italiane delle specializzazioni (eidolon, stirpi, misteri…): stesso caso delle eredità, chiavi senza `*It`. */
const specializationStrings = (): ItalianString[] => Object.entries(FOUNDRY_SPEC_DESCRIPTIONS_IT)
    .map(([key, text]) => ({ file: 'src/data/classSpecializationDescriptionsIt.ts', key, text: convertFeetInItalianText(text) }));

/** Descrizioni italiane delle stirpi: chiavi con l'id della stirpe, anche loro fuori dalla scansione dei moduli. */
const ancestryStrings = (): ItalianString[] => Object.entries(ancestryDescriptionsIt)
    .map(([key, text]) => ({ file: 'src/data/ancestryDescriptionsIt.ts', key, text: convertFeetInItalianText(text) }));

/** Descrizioni italiane delle offerte agli alleati: chiavi con l'id della voce, fuori dalla scansione dei moduli (le misure sono già in metri). */
const allyBuffStrings = (): ItalianString[] => Object.entries(ALLY_BUFF_DESCRIPTIONS_IT)
    .map(([key, text]) => ({ file: 'src/data/allyBuffDescriptionsIt.ts', key, text }));

/**
 * Stringhe italiane dei moduli di codice: valori delle chiavi `*It` (stringa o array di stringhe) in src/utils, src/data, src/components
 * (ricorsivo; fuori test, dati pf2e, generati, codice Foundry legacy). Stessa scansione dei JSON (lotto QA descrizioni, B2).
 * LIMITE: legge solo i valori delle chiavi `xxxIt` (stringa o array di stringhe); NON vede i ternari `it ? '…' : '…'` dei componenti,
 * i `t('chiave')` né altre stringhe italiane senza una chiave `*It` (il dizionario `it.ts` è già scansionato a parte).
 */
const moduleItStrings = (): ItalianString[] => {
    const radice = join(__dirname, '..');
    const SALTA = new Set(['pf2e', 'generated', 'module', 'scripts', 'util', 'node_modules', '__fixtures__', '__reference__']);
    const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
        const p = join(cartella, e.name);
        if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
        return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
    });
    const stringa = '(?:\'((?:[^\'\\\\]|\\\\.)*)\'|"((?:[^"\\\\]|\\\\.)*)"|`((?:[^`\\\\]|\\\\.)*)`)';
    const valore = new RegExp(`\\b([A-Za-z]*It)\\s*:\\s*(?:${stringa}|\\[([^\\]]*)\\])`, 'g');
    const out: ItalianString[] = [];
    for (const f of ['utils', 'data', 'components'].flatMap(c => cammina(join(radice, c)))) {
        const sorgente = readFileSync(f, 'utf8');
        for (const m of sorgente.matchAll(valore)) {
            const testi = m[5] !== undefined
                ? [...m[5].matchAll(new RegExp(stringa, 'g'))].map(s => s[1] ?? s[2] ?? s[3] ?? '')
                : [m[2] ?? m[3] ?? m[4] ?? ''];
            testi.forEach((text, i) => out.push({ file: `src/${f.slice(radice.length + 1).replace(/\\/g, '/')}`, key: `${m[1]}@${sorgente.slice(0, m.index).split('\n').length}${testi.length > 1 ? `#${i}` : ''}`, text: text.replace(/\\'/g, "'").replace(/\\"/g, '"') }));
        }
    }
    return out;
};

/**
 * Nomi italiani delle condizioni dei tiri (rollAtomWordsIt*.ts, rimando del lotto 3a): tabelle «atomo → nome», senza chiavi `*It`.
 * Si leggono i valori delle tabelle, il nome (primo argomento) di `same` e quello (secondo) di `graded`; le chiavi sono slug inglesi.
 */
const rollAtomStrings = (): ItalianString[] => {
    const cartella = join(__dirname, '..', 'utils');
    return readdirSync(cartella).filter(f => /^rollAtomWordsIt.*\.ts$/.test(f) && !/\.test\.ts$/.test(f)).flatMap(f => {
        const albero = parseSource(f, readFileSync(join(cartella, f), 'utf8'));
        const out: ItalianString[] = [];
        const aggiungi = (nodo: ts.Node | undefined) => {
            if (nodo && ts.isStringLiteralLike(nodo)) out.push({ file: `src/utils/${f}`, key: `riga ${lineOf(albero, nodo)}`, text: nodo.text });
        };
        walkNodes(albero, nodo => {
            if (ts.isPropertyAssignment(nodo)) aggiungi(nodo.initializer);
            if (ts.isArrayLiteralExpression(nodo) && nodo.elements.length === 2) aggiungi(nodo.elements[1]);
            if (ts.isCallExpression(nodo)) aggiungi(({ same: nodo.arguments[0], graded: nodo.arguments[1] } as Record<string, ts.Node | undefined>)[nodo.expression.getText(albero)]);
        });
        return out;
    });
};

/**
 * Metà italiana delle `description` bilingui dei moduli («Testo italiano. / English text.», es. sorcererEvolutions): si legge solo ciò
 * che precede «. / » (o «) / »), così l'inglese non conta. LIMITE: serve quel separatore, con la stringa scritta per intero.
 */
const bilingualStrings = (): ItalianString[] => {
    const radice = join(__dirname, '..');
    return ['utils', 'data'].flatMap(cartella => readdirSync(join(radice, cartella))
        .filter(f => /\.ts$/.test(f) && !/\.test\.ts$/.test(f))
        .flatMap(f => {
            const sorgente = readFileSync(join(radice, cartella, f), 'utf8');
            return [...sorgente.matchAll(/\bdescription:\s*(['"`])((?:(?!\1)[^\\\n]|\\.)*?[.)]) \/ [A-Z]/g)]
                .map(m => ({ file: `src/${cartella}/${f}`, key: `description@${sorgente.slice(0, m.index).split('\n').length}`, text: m[2].replace(/\\'/g, "'") }));
        }));
};

/**
 * Scritte composte nei componenti e nelle pagine (QA E1-5, Q: «Compra (250 gp)» nel browser delle armi, che la scansione dei dizionari
 * non vede): il testo JSX, i pezzi fissi dei template e le stringhe degli attributi, esclusi i rami inglesi di una scelta di lingua.
 * Non vede le stringhe tra apici dentro il codice (ripieghi come `t('x') || 'Buy'`, o `rank === 0 ? 'Cantrip' : …`) né i testi
 * composti nei moduli `.ts`.
 */
const componentStrings = (): ItalianString[] => {
    const radice = join(__dirname, '..');
    const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
        const p = join(cartella, e.name);
        if (e.isDirectory()) return cammina(p);
        return /\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) ? [p] : [];
    });
    const out: ItalianString[] = [];
    for (const f of ['components', 'pages'].flatMap(c => cammina(join(radice, c)))) {
        const albero = parseSource(f, readFileSync(f, 'utf8'));
        const file = `src/${f.slice(radice.length + 1).replace(/\\/g, '/')}`;
        const inglese = findLanguageTernaries(albero).map(t => t.english);
        walkNodes(albero, nodo => {
            const testo = ts.isJsxText(nodo) || ts.isTemplateLiteralToken(nodo) ? nodo.text
                : ts.isStringLiteral(nodo) && ts.isJsxAttribute(nodo.parent) ? nodo.text : '';
            if (!testo.trim() || nonSiLegge(nodo, albero) || inglese.some(ramo => nodo.pos >= ramo.pos && nodo.end <= ramo.end)) return;
            out.push({ file, key: `riga ${lineOf(albero, nodo)}`, text: testo });
        });
    }
    return out;
};

/** Testo di un attributo che non si legge sullo schermo (classi, identificatori, valori), anche se composto con un template */
const nonSiLegge = (nodo: ts.Node, albero: ts.SourceFile): boolean => {
    for (let su: ts.Node | undefined = nodo.parent; su && !ts.isJsxElement(su); su = su.parent) {
        if (ts.isJsxAttribute(su)) return /^(className|key|id|type|value|name|htmlFor|role|src|href|data-[\w-]+)$/.test(su.name.getText(albero));
    }
    return false;
};

/** Le altre sigle inglesi delle monete (in italiano ma, mr, mp): solo qui, nei dizionari «cp» e «sp» hanno altri usi */
const COIN_RULE: TextRule = {
    id: 'moneta-inglese-componenti', pattern: '(?:^|[\\s(])(?:sp|cp|pp)(?=$|[\\s)/.,;])', correct: 'ma / mr / mp (chiavi currency.*)',
    motivo: 'Le sigle delle monete scritte a mano restano inglesi in italiano: usare getCurrencyUnits(t).',
};

describe('glossario: scritte composte nei componenti', () => {
    it('vede il testo JSX, i template e gli attributi', () => {
        const strings = componentStrings();
        expect(strings.length).toBeGreaterThan(3000);
        const rules = (text: string) => findViolations([{ file: 'src/components/Prova.tsx', key: 'riga 1', text }], [...TERMS, COIN_RULE]).map(x => x.rule);
        expect(rules(' gp)')).toEqual(['gp-valuta']);
        expect(rules(' gp/day')).toEqual(['gp-valuta']);
        expect(rules(' sp')).toEqual(['moneta-inglese-componenti']);
        expect(rules(' mo (5 ma)')).toEqual([]);
    });

    // senza le unità `formatCurrency` scrive «gp», «sp»…, e il testo non sta nel componente: la scansione qui sopra non lo vedrebbe
    it('nei componenti le somme di monete passano le unità della lingua', () => {
        const radice = join(__dirname, '..');
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = join(cartella, e.name);
            if (e.isDirectory()) return cammina(p);
            return /\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) ? [p] : [];
        });
        const senzaUnita: string[] = [];
        let chiamate = 0;
        for (const f of ['components', 'pages'].flatMap(c => cammina(join(radice, c)))) {
            const albero = parseSource(f, readFileSync(f, 'utf8'));
            walkNodes(albero, nodo => {
                if (!ts.isCallExpression(nodo) || nodo.expression.getText(albero) !== 'formatCurrency') return;
                chiamate++;
                if (nodo.arguments.length < 2) senzaUnita.push(`${f.slice(radice.length + 1)}:${lineOf(albero, nodo)}`);
            });
        }
        expect(senzaUnita).toEqual([]);
        expect(chiamate).toBeGreaterThan(3);
    });

    // La scansione qui sopra salta le stringhe tra apici dei ternari di lingua: per accordi di genere e refusi si leggono anche i rami italiani
    it('accordi di genere e refusi nei rami italiani dei ternari di lingua', () => {
        const regole = TERMS.filter(r => r.id.startsWith('accordo-determinante-') || ['cd-ca-femminili', 'refusi-noti', 'incantesimo-firma', 'repertoire-inglese'].includes(r.id));
        expect(regole).toHaveLength(6);
        const radice = join(__dirname, '..');
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = join(cartella, e.name);
            if (e.isDirectory()) return cammina(p);
            return /\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) ? [p] : [];
        });
        const rami: ItalianString[] = [];
        for (const f of ['components', 'pages'].flatMap(c => cammina(join(radice, c)))) {
            const albero = parseSource(f, readFileSync(f, 'utf8'));
            const file = `src/${f.slice(radice.length + 1).replace(/\\/g, '/')}`;
            for (const ramo of findLanguageTernaries(albero)) {
                walkNodes(albero, nodo => {
                    if (nodo.pos < ramo.italian.pos || nodo.end > ramo.italian.end) return;
                    if (ts.isStringLiteral(nodo) || ts.isTemplateLiteralToken(nodo) || ts.isJsxText(nodo)) rami.push({ file, key: `riga ${lineOf(albero, nodo)}`, text: nodo.text });
                });
            }
        }
        expect(rami.length).toBeGreaterThan(500);
        expect(findViolations(rami, regole).map(v => `${v.rule} | ${v.file} | ${v.key} | ${v.match.trim()}`)).toEqual([]);
    });

    it('nessuna scritta con un termine vietato', () => {
        const found = findViolations(componentStrings(), [...TERMS, COIN_RULE]).map(v => `${v.rule} | ${v.file} | ${v.key} | ${v.match.trim()}`);
        expect(found).toEqual([]);
    });
});

describe('glossario: termini vietati nei testi attuali', () => {
    const violations = findViolations([...loadJsonStrings(), ...dictionaryStrings(itDict), ...classFeatureStrings(), ...heritageStrings(), ...specializationStrings(), ...ancestryStrings(), ...allyBuffStrings(), ...moduleItStrings(), ...bilingualStrings(), ...rollAtomStrings()], TERMS);
    const { unexpected, obsolete } = applyWhitelist(violations, WHITELIST);

    it('la scansione legge davvero i dati (JSON, it.ts e descrizioni dei privilegi non vuoti)', () => {
        expect(loadJsonStrings().length).toBeGreaterThan(20000);
        expect(Object.keys(itDict).length).toBeGreaterThan(3000);
        expect(loadJsonStrings().some((s) => s.file.includes('/deities/'))).toBe(true);
        expect(classFeatureStrings().length).toBeGreaterThan(800);
        expect(allyBuffStrings().length).toBeGreaterThan(50);
        expect(moduleItStrings().length).toBeGreaterThan(1500);
        expect(bilingualStrings().some(s => s.file === 'src/utils/sorcererEvolutions.ts' && s.text.includes('forma da battaglia'))).toBe(true);
    });

    it('anche i nomi delle condizioni dei tiri sono scansionati: un nome vecchio in una tabella verrebbe segnalato', () => {
        const strings = rollAtomStrings();
        for (const f of ['rollAtomWordsIt.ts', 'rollAtomWordsItSlugs.ts']) expect(strings.filter(s => s.file.endsWith(`/${f}`)).length, f).toBeGreaterThan(100);
        // le tre forme: valore di una tabella, nome di `same`, nome di `graded`
        for (const nome of ['movimento forzato', 'Megera', 'Corno di Demone Lucidato']) expect(strings.some(s => s.text === nome), nome).toBe(true);
        const prova = strings.slice(0, 1).map(s => ({ ...s, text: `${s.text} (sgambetto)` }));
        expect(findViolations(prova, TERMS).map(x => x.rule)).toContain('tratti-nomi-precedenti');
    });

    it('anche le descrizioni delle eredità sono scansionate: «negromantica» iniettata in una di esse verrebbe segnalata', () => {
        expect(heritageStrings().length).toBeGreaterThan(300);
        const prova = heritageStrings().slice(0, 1).map((s) => ({ ...s, text: `${s.text} L'energia negromantica.` }));
        expect(findViolations(prova, TERMS).map((x) => x.rule)).toContain('negromante');
    });

    it('le descrizioni dei privilegi di classe sono davvero scansionate: «negromantica» iniettata in una di esse verrebbe segnalata', () => {
        const prova = classFeatureStrings().slice(0, 1).map((s) => ({ ...s, text: `${s.text} L'energia negromantica.` }));
        expect(findViolations(prova, TERMS).map((x) => x.rule)).toContain('negromante');
    });

    it('anche le descrizioni delle specializzazioni sono scansionate: «eidolon fata» iniettato in una di esse verrebbe segnalato', () => {
        expect(specializationStrings().length).toBeGreaterThan(50);
        const prova = specializationStrings().slice(0, 1).map((s) => ({ ...s, text: `${s.text} Il tuo eidolon fata.` }));
        expect(findViolations(prova, TERMS).map((x) => x.rule)).toContain('fata-aggettivo');
    });

    // I testi italiani composti nei moduli (note, voci dei cataloghi, descrizioni scritte a mano) non passano dalle raccolte qui sopra
    it('il nome di Ricordare Conoscenze e quelli degli incantesimi (lotto 4) sono giusti anche nei moduli e nei componenti', () => {
        const patterns = TERMS.filter(t => t.id === 'ricordare-conoscenza' || t.id.startsWith('incantesimi-nomi-precedenti'))
            .map(t => new RegExp(t.pattern, `g${(t.flags ?? '').replace('g', '')}`));
        expect(patterns).toHaveLength(3);
        // «dissolvi magia»: chiave di ricerca del GM, che trova l'incantesimo anche col nome di prima
        const ammessi = ['data/gmCheatCounteract.ts: dissolvi magia'];
        const radice = join(__dirname, '..');
        // dati di Foundry, file generati e strumenti di verifica non arrivano a schermo
        const escluse = ['audit', 'data/generated', 'data/pf2e', 'data/module', 'data/scripts', 'data/util'].map(c => join(radice, c));
        const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
            const p = join(cartella, e.name);
            if (e.isDirectory()) return escluse.includes(p) ? [] : cammina(p);
            return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
        });
        const files = cammina(radice);
        expect(files.length).toBeGreaterThan(900);
        expect(files.some(f => /exemplarEpithets\.ts$/.test(f))).toBe(true);
        const found = files.flatMap(f => {
            const testo = readFileSync(f, 'utf8');
            return patterns.flatMap(pattern => [...testo.matchAll(pattern)].map(m => `${f.slice(radice.length + 1).replace(/\\/g, '/')}: ${m[0]}`));
        });
        expect(found).toEqual(ammessi);
    });

    it('nessun termine vietato fuori dalla whitelist', () => {
        expect(unexpected.map(describeViolation)).toEqual([]);
    });

    it('la whitelist non contiene voci ormai corrette (da togliere)', () => {
        expect(obsolete).toEqual([]);
    });

    it('ogni voce di whitelist ha uno stato e un motivo', () => {
        for (const w of WHITELIST) {
            expect(w.motivo.length, w.rule).toBeGreaterThan(10);
            expect(['bug-candidato', 'falso-positivo', 'bug-aperto'], w.rule).toContain(w.stato);
        }
    });
});
