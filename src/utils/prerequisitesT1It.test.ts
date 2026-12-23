import { describe, it, expect } from 'vitest';
import { localizePrerequisite } from './spellText';
import { getFeats } from '../data/pf2e-loader';

/**
 * Lotto T1: prerequisiti dei talenti che si compongono solo di nomi già tradotti (retaggi, ascendenze, talenti, azioni, incantesimi, oggetti, tratti, abilità)
 * più le parole comuni «etnia» e «affiliazione» (decisione del coordinatore 2026-11-25). Prima: 259 testi distinti, 301 occorrenze in inglese; dopo: 163 / 191 (96 testi tradotti).
 * Ogni coppia è «testo inglese → resa»; la prima colonna è lo stato PRIMA del lotto (restava uguale all'inglese). Il tetto del ratchet sta in `prerequisitesL3It.test.ts`.
 */
const loc = (text: string) => localizePrerequisite(text, 'it');

const PAIRS: Array<[string, string]> = [
    ["ability to cast a ritual", "capacità di lanciare un rituale"],
    ["ability to cast at least one polymorph spell", "capacità di lanciare almeno un incantesimo con il tratto polimorfismo"],
    ["ability to cast at least one spell with the darkness trait", "capacità di lanciare almeno un incantesimo con il tratto oscurità"],
    ["ability to create or control undead", "capacità di creare o controllare non morti"],
    ["ability to permanently create or control undead", "capacità di creare o controllare non morti in modo permanente"],
    ["able to create or control undead", "capacità di creare o controllare non morti"],
    ["at least one innate spell from a kitsune heritage or ancestry feat", "almeno un incantesimo innato ottenuto da un retaggio o talento di stirpe kitsune"],
    ["at least one innate spell from a nagaji heritage or ancestry feat", "almeno un incantesimo innato ottenuto da un retaggio o talento di stirpe nagaji"],
    ["Puncturing Horn or xyloshi", "Corno Perforante o Xyloshi"],
    ["any oracle mystery", "qualsiasi mistero dell'oracolo"],
    ["arcane or primal patron", "patrono arcano o primordiale"],
    ["Assurance in that skill", "Garanzia in quell'abilità"],
    ["at least one arcane or occult innate spell gained from a gnome heritage or gnome ancestry feat", "almeno un incantesimo innato arcano o occulto ottenuto da un retaggio o talento di stirpe gnomo"],
    ["at least one innate spell gained from an elf ancestry feat", "almeno un incantesimo innato ottenuto da un talento di stirpe elfo"],
    ["at least one primal innate spell", "almeno un incantesimo innato primordiale"],
    ["at least one summon spell in your spellbook or repertoire", "almeno un incantesimo con il tratto convocazione nel tuo libro degli incantesimi o nel tuo repertorio"],
    ["awakened mind", "Mente Risvegliata"],
    ["beastkin", "Bestiale"],
    ["Blessed Counterstrike feat or Retributive Strike reaction, champion's reaction that grants an ally resistance to an enemy's damage (including the grandeur, justice, liberation, and redemption causes)", "talento Contrattacco Benedetto o reazione Colpo Punitivo, reazione del Campione che concede a un alleato resistenza al danno di un nemico (comprese le cause Grandiosità, Giustizia, Liberazione e Redenzione)"],
    ["bloodline spell", "incantesimo della linea di sangue"],
    ["bloodline that grants arcane spells", "linea di sangue che concede incantesimi arcani"],
    ["bloodline that grants divine or occult spells", "linea di sangue che concede incantesimi divini o occulti"],
    ["bloodline that grants divine spells", "linea di sangue che concede incantesimi divini"],
    ["bloodline that grants primal spells", "linea di sangue che concede incantesimi primordiali"],
    ["bloodline the grants occult spells", "linea di sangue che concede incantesimi occulti"],
    ["Bonuwat ethnicity", "etnia Bonuwat"],
    ["can cast at least one spell with the vitality trait", "puoi lanciare almeno un incantesimo con il tratto vitalità"],
    // le affiliazioni ai rami del Mago sono tradotte ovunque come nel modale (decisione dell'utente 2026-11-25, lotto N2)
    ["Cascade Bearers affiliation", "affiliazione ai Portatori della Cascata"],
    ["class granting no more Hit Points per level than 10 + your Constitution modifier", "classe che concede non più di 10 Punti Ferita + il tuo modificatore di Costituzione per livello"],
    ["class granting no more Hit Points per level than 8 + your Constitution modifier", "classe che concede non più di 8 Punti Ferita + il tuo modificatore di Costituzione per livello"],
    ["construct companion", "compagno costrutto"],
    ["deity that allows clerics to have both fonts", "divinità che permette ai chierici di avere entrambe le sorgenti"],
    ["deity who grants harm divine font", "divinità che concede la Sorgente Dannosa"],
    ["deity who grants heal divine font", "divinità che concede la Sorgente Curativa"],
    ["deity with a simple or unarmed attack favored weapon", "divinità la cui arma preferita è un'arma semplice o un attacco senz'armi"],
    ["dispel magic in your spell repertoire", "Dissolvi Magia nel tuo repertorio di incantesimi"],
    ["divine or occult patron", "patrono divino o occulto"],
    ["Emerald Boughs affiliation", "affiliazione ai Rami di Smeraldo"],
    ["Emerald Boughs Affiliation", "affiliazione ai Rami di Smeraldo"],
    ["expert in at least one of your order's favored weapons", "esperto in almeno una delle armi preferite del tuo ordine"],
    ["expert in Hellknight half plate or Hellknight plate", "esperto in Mezza Armatura dei Cavalieri Infernali o Armatura Completa dei Cavalieri Infernali"],
    ["expert in your deity's favoured weapon", "esperto nell'arma preferita della tua divinità"],
    ["Garundi, Mauxi, or Tian-Uae ethnicity", "etnia Garundi, Mauxi o Tian-Yae"],
    ["Garundi, Mauxi, or Tian-Yae ethnicity", "etnia Garundi, Mauxi o Tian-Yae"],
    ["half moon sarangay", "Sarangay della Mezza Luna"],
    ["Hidden Thorn or thorned rose", "Spina Nascosta o Rosa Spinosa"],
    ["Hunter automaton", "Automa Cacciatore"],
    ["Iruxi Armaments (Claws)", "Armamenti Iruxi (Artigli)"],
    ["Iruxi Armaments (Fangs)", "Armamenti Iruxi (Zanne)"],
    ["Iruxi Armaments (Tail)", "Armamenti Iruxi (Coda)"],
    ["Jadwiga ethnicity", "etnia Jadwiga"],
    ["kijimuna gnome heritage or at least one primal innate spell from a gnome heritage or feat", "retaggio Gnomo Kijimuna o almeno un incantesimo innato primordiale da un retaggio o talento gnomo"],
    ["leaf leshy heritage or Cat Fall skill feat", "retaggio Leshy Foglia o talento di abilità Caduta Felina"],
    ["legendary in Arcana or Religion, depending on your chosen tradition", "leggendario in Arcano o Religione, a seconda della tradizione scelta"],
    ["legendary in Arcana, Nature, Occultism, or Religion depending on bloodline", "leggendario in Arcano, Natura, Occultismo o Religione, a seconda della linea di sangue"],
    ["legendary in either Arcana or Nature and master in the other", "leggendario in Arcano o Natura e maestro nell'altra"],
    ["legendary in the skill associated with your eidolon's tradition", "leggendario nell'abilità associata alla tradizione del tuo eidolon"],
    ["legendary in the skill associated with your patron's tradition", "leggendario nell'abilità associata alla tradizione del tuo patrono"],
    ["legendary in Thievery or master in Arcana, Nature, Occultism, or Religion", "leggendario in Furto o maestro in Arcano, Natura, Occultismo o Religione"],
    ["mage automaton", "Automa Mago"],
    ["master in a Decipher Writing skill", "maestro in un'abilità con l'azione Decifrare Scritti"],
    ["master in Arcana or Religion, depending on your chosen tradition", "maestro in Arcano o Religione, a seconda della tradizione scelta"],
    ["master in Arcana, Nature, Occultism, or Religion, depending on bloodline", "maestro in Arcano, Natura, Occultismo o Religione, a seconda della linea di sangue"],
    ["master in Crafting, Performance, or a Lore skill", "maestro in Artigianato, Esibizione o un'abilità di Sapienza"],
    ["master in Crafting, Quick Repair", "maestro in Artigianato, Riparazione Rapida"],
    ["master in either Arcana or Nature and expert in the other", "maestro in Arcano o Natura ed esperto nell'altra"],
    ["master in Religion or your deity's divine skill", "maestro in Religione o nell'abilità divina della tua divinità"],
    ["master in the skill associated with your eidolon's tradition", "maestro nell'abilità associata alla tradizione del tuo eidolon"],
    ["master in the skill associated with your patron's tradition", "maestro nell'abilità associata alla tradizione del tuo patrono"],
    ["must worship a deity that lists \"holy\" or \"unholy\" in their sanctification", "devi adorare una divinità che elenca «sacro» o «empio» nella sua santificazione"],
    ["new moon sarangay", "Sarangay della Luna Nuova"],
    ["Nidalese ethnicity", "etnia Nidalese"],
    ["Opening Stance (Fighter)", "Posizione di Apertura (Guerriero)"],
    ["paddler shoony", "Shoony Pagaiatore"],
    ["Pickpocket skill feat", "talento di abilità Borseggiare"],
    ["Rain Scribes affiliation", "affiliazione agli Scrivani della Pioggia"],
    ["Rain-Scribes affiliation", "affiliazione agli Scrivani della Pioggia"],
    ["Reflexive Stance (Monk)", "Posizione Riflessa (Monaco)"],
    ["Sharpshooter automaton", "Automa Tiratore Scelto"],
    ["snaptongue tripkee", "Tripkee Lingua Scattante"],
    ["spell repertoire or ability to prepare spells", "repertorio di incantesimi o capacità di preparare incantesimi"],
    ["Tempest-Sun Mages affiliation", "affiliazione ai Maghi del Sole-Tempesta"],
    ["Tian-Dan ethnicity", "etnia Tian-Dan"],
    ["trained in at least one skill and expert in at least one skill", "addestrato in almeno un'abilità ed esperto in almeno un'abilità"],
    ["trained in Hellknight breastplate", "addestrato in Corazza dei Cavalieri Infernali"],
    ["trained in Hellknight plate", "addestrato in Armatura Completa dei Cavalieri Infernali"],
    ["trained in the weapon you chose for Unconventional Weaponry", "addestrato nell'arma scelta per Armamentario Non Convenzionale"],
    ["trained with your deity's favored weapon", "addestrato con l'arma preferita della tua divinità"],
    ["Two of the five elemental stances (Ironblood Stance, Mountain Stance, Reflective Ripple Stance, Stoked Flame Stance, and Tangled Forest Stance)", "due delle cinque posizioni elementali (Posizione del Sangue di Ferro, Posizione della Montagna, Posizione dell'Onda Riflessa, Posizione della Fiamma Alimentata e Posizione della Foresta Intricata)"],
    ["Uzunjati affiliation", "affiliazione Uzunjati"],
    ["Venomous Anadi", "Anadi Velenoso"],
    ["warrior automaton", "Automa Guerriero"],
    ["windweb tripkee", "Tripkee Membrane del Vento"],
    ["worship a deity with a divine font that grants heal", "adori una divinità con una sorgente divina che concede Guarigione"],
    ["You have a fiendish patron deity", "Hai una divinità patrona immonda."],
    ["You have a spellcasting class feature with the divine or primal tradition", "Hai un privilegio di classe da incantatore con la tradizione divina o primordiale."],
];

describe('prerequisiti T1: prima (inglese) → dopo (italiano)', () => {
    it.each(PAIRS)('%s', (en, itText) => {
        expect(loc(en)).toBe(itText);
    });
    it('i testi restano tutti inglesi se una parte non ha resa (tutto o niente)', () => {
        // (dopo il lotto T2 anche Elven/Gambling Lore, polearm e Living Hair hanno la resa approvata: prerequisitesT2It.test.ts)
        expect(loc('trained in Belkzen Lore or Society')).toBe('trained in Belkzen Lore or Society');
        expect(loc('expert in Pickpocketing Lore')).toBe('expert in Pickpocketing Lore');
        expect(loc('Tian Xia origin')).toBe('Tian Xia origin');
        expect(loc('bloodline that grants arcane or dragon spells')).toBe('bloodline that grants arcane or dragon spells');
        expect(loc('Opening Stance (Wizard-ish)')).toBe('Opening Stance (Wizard-ish)');
        expect(loc('at least one innate spell from a zzz heritage or ancestry feat')).toBe('at least one innate spell from a zzz heritage or ancestry feat');
    });
    it('«ethnicity» ed «affiliation» sono parole comuni, i nomi propri restano invariati', () => {
        expect(loc('Nidalese ethnicity')).toBe('etnia Nidalese');
        expect(loc('Uzunjati affiliation')).toBe('affiliazione Uzunjati');
        expect(loc('Adhyabhau')).toBe('Adhyabhau');
        expect(loc('Ponpoko')).toBe('Ponpoko');
        expect(loc('Ru-Shi')).toBe('Ru-Shi');
    });
    it('nessun prerequisito inglese perde la resa che aveva (i testi già tradotti prima restano uguali)', () => {
        expect(loc('Charisma +3')).toBe('Carisma +3');
        expect(loc('trained in Acrobatics')).toBe('addestrato in Acrobazia');
        expect(loc('master in Arcana')).toBe('maestro in Arcano');
    });
    it('dopo il lotto i testi distinti ancora inglesi non superano 163 (191 occorrenze)', () => {
        const counts = new Map<string, number>();
        for (const f of getFeats()) for (const p of f.prerequisites ?? []) if (localizePrerequisite(p, 'it') === p) counts.set(p, (counts.get(p) ?? 0) + 1);
        const occurrences = [...counts.values()].reduce((a, b) => a + b, 0);
        expect(counts.size, 'distinti').toBeLessThanOrEqual(163);
        expect(occurrences, 'occorrenze').toBeLessThanOrEqual(191);
    });
});
