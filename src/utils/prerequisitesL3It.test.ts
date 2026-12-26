import { describe, it, expect } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { localizePrerequisite } from './spellText';

/**
 * Lotto L3: prerequisiti dei talenti. Prima del lotto 490 testi distinti (650 occorrenze) restavano in inglese; le regole di frase
 * (`prerequisitePhrasesIt.ts`) e l'estensione di `namedPrerequisiteIt` ad azioni/incantesimi ne chiudono una parte. Il resto è nome proprio
 * (fazioni, etnie, luoghi), testo libero o termine nuovo: elenco in docs/report/lotto-l3-testi.md («termini nuovi per l'utente»).
 */
const loc = (text: string) => localizePrerequisite(text, 'it');

describe('prerequisiti L3: nomi di azioni, incantesimi, talenti e privilegi', () => {
    it('i 17 nomi già tradotti altrove si risolvono', () => {
        expect(loc('Debilitating Strike')).toBe('Colpo Debilitante');
        expect(loc('Envenom')).toBe('Avvelenare');
        expect(loc('Incredible Companion')).toBe('Compagno Incredibile');
        expect(loc('Breath of the Dragon')).toBe('Soffio del Drago');
        expect(loc('Intercept Attack')).toBe("Intercettare l'Attacco");
        expect(loc('Call Companion')).toBe('Chiamare il Compagno');
        expect(loc('Mature Animal Companion')).toBe('Compagno Animale Adulto');
        expect(loc('mature animal companion')).toBe('Compagno Animale Adulto');
        expect(loc('Inner Upheaval')).toBe('Sconvolgimento Interiore');
        expect(loc('courageous anthem')).toBe('Inno di Coraggio');
        expect(loc('Drain Bonded Item')).toBe('Scaricare Oggetto Legato');
        expect(loc('Intercept Attack or Shield Block')).toBe("Intercettare l'Attacco o Parare con lo Scudo");
        expect(loc('perpetual infusions')).toBe('Infusi Perpetui');
    });
    it('Darkvision in minuscolo: è un senso («scurovisione»)', () => {
        expect(loc('darkvision')).toBe('scurovisione');
    });
    it('le Dedizioni (Acrobat, Gladiator, Dandy, Celebrity) usano i nomi già in feats.it.json', () => {
        expect(loc('Acrobat Dedication')).toBe("Dedizione dell'Acrobata");
        expect(loc('Acrobat or Gladiator Dedication')).toBe("Dedizione dell'Acrobata o Dedizione del Gladiatore");
        expect(loc('Celebrity or Dandy Dedication')).toBe('Dedizione della Celebrità o Dedizione del Damerino');
        expect(loc('Acrobat, Celebrity, Dandy, or Gladiator Dedication')).toBe("Dedizione dell'Acrobata, Dedizione della Celebrità, Dedizione del Damerino o Dedizione del Gladiatore");
        expect(loc('Acrobat or Dandy Dedication')).toBe("Dedizione dell'Acrobata o Dedizione del Damerino");
    });
});

describe('prerequisiti L3: regole di frase fatte solo di termini già tradotti', () => {
    it('sacro / sacrilego e le Fonti del Chierico', () => {
        expect(loc('holy')).toBe('sacro');
        expect(loc('unholy')).toBe('sacrilego');
        expect(loc('holy or unholy trait')).toBe('tratto sacro o sacrilego');
        expect(loc("You aren't holy")).toBe('Non sei sacro.');
        expect(loc('healing font')).toBe('Sorgente Curativa');
        expect(loc('harmful font')).toBe('Sorgente Dannosa');
        expect(loc('harmful font or healing font')).toBe('Sorgente Dannosa o Sorgente Curativa');
        expect(loc('lay on hands')).toBe('Imposizione delle Mani');
        expect(loc('you follow a deity')).toBe('Segui una divinità.');
        expect(loc('you worship a good-aligned deity')).toBe('Adori una divinità di allineamento buono.');
        expect(loc('you worship Milani')).toBe('Adori Milani.');
    });
    it('competenze: tiri salvezza, Sapienza e abilità', () => {
        expect(loc('expert in Fortitude saves')).toBe('esperto nei tiri salvezza su Tempra');
        expect(loc('expert in Will')).toBe('esperto nei tiri salvezza su Volontà');
        expect(loc('master in Fortitude or Reflex saves')).toBe('maestro nei tiri salvezza su Tempra o Riflessi');
        expect(loc('expert in Warfare Lore')).toBe('esperto in Sapienza (Guerra)');
        expect(loc('expert in Crafting or Cooking Lore')).toBe('esperto in Artigianato o Sapienza (Cucina)');
        expect(loc('trained in Society or Warfare Lore')).toBe('addestrato in Società o Sapienza (Guerra)');
        expect(loc('legendary Stealth')).toBe('leggendario in Furtività');
        expect(loc('master in a Recall Knowledge skill')).toBe("maestro in un'abilità con l'azione Ricordare Conoscenze");
        expect(loc('trained in a skill with the Recall Knowledge action')).toBe("addestrato in un'abilità con l'azione Ricordare Conoscenze");
    });
    it('sottoclassi: racket, metodologia, innovazione, mistero con i nomi già tradotti', () => {
        expect(loc('thief racket')).toBe('racket Ladro');
        expect(loc('mastermind racket')).toBe('racket Stratega');
        expect(loc('empiricism methodology')).toBe('metodologia Empirismo');
        expect(loc('empiricism or interrogation methodology')).toBe('metodologia Empirismo o Interrogatorio');
        expect(loc('armor, construct, or weapon innovation')).toBe('innovazioni Armatura, Costrutto o Arma');
        expect(loc('life or tempest mystery')).toBe('mistero Vita o Tempesta');
        expect(loc('puppeteer fatal method')).toBe('metodo fatale Burattinaio');
    });
    it('un testo con una parte senza resa resta intero in inglese (mai tradotto a metà)', () => {
        // Lotto T2 (2026-11-25): i tre esempi di L3 hanno ora la resa decisa dal coordinatore / approvata dall'utente («accompagnatore psicopompo», «incantesimo del Custode
        // Aspetto Animalesco», «Sapienza (Zevgavizeb)»); resta intero in inglese un testo che il lotto non copre
        expect(loc('worships Pharasma or a psychopomp usher')).toBe('adora Pharasma o un accompagnatore psicopompo');
        expect(loc('animal feature warden spell')).toBe('incantesimo del Custode Aspetto Animalesco');
        expect(loc('trained in Zevgavizeb Lore')).toBe('addestrato in Sapienza (Zevgavizeb)');
        expect(loc('trained in Belkzen Lore or Society')).toBe('trained in Belkzen Lore or Society');
        // «affiliation» ed «ethnicity» hanno la resa dal lotto T1 (decisione del coordinatore 2026-11-25: «affiliazione», «etnia»)
        // i rami del Mago sono tradotti ovunque come nel modale (decisione dell'utente 2026-11-25, lotto N2)
        expect(loc('Cascade Bearers affiliation')).toBe('affiliazione ai Portatori della Cascata');
        expect(loc('Living Hair')).toBe('Capelli Viventi'); // lotto T2 (approvato dall'utente)
        // un nome proprio invariato resta com'è (lista chiusa di T2: Adhyabhau, Ponpoko, Ru-Shi)
        expect(loc('Adhyabhau')).toBe('Adhyabhau');
    });
});

describe('prerequisiti dei talenti non tradotti: lista chiusa (lotto L3)', () => {
    // Fotografia dopo il lotto L3 (era 490 testi distinti, 650 occorrenze). Il conteggio non può crescere: un talento nuovo con un prerequisito inglese fa
    // fallire il test (si traduce, o si aggiorna il tetto con il motivo). Quando i testi calano, si abbassa il tetto.
    // Lotto L4 (2026-11-24): 317/385 → 259/301 (cause, Vocazioni, mannari, incantesimi pre-Remaster, parti del corpo dei compagni…)
    // Lotto T1 (2026-11-25): 259/301 → 163/191 (retaggi e ascendenze per nome, etnia/affiliazione, lignaggio e patrono, capacità di lanciare, divinità e fonti, competenze
    // con «a seconda di…», armature dei Cavalieri Infernali, posizioni con la classe; prima/dopo in prerequisitesT1It.test.ts). Restano 3 nomi propri invariati
    // (Adhyabhau, Ponpoko, Ru-Shi) e i testi senza resa del gruppo (c) di docs/report/lotto-t1-proposte.md.
    // Lotto T2 (2026-11-25): 163/191 → 5/5 (tutti i nomi del gruppo (c) approvati dall'utente; restano Adhyabhau, Ponpoko, Ru-Shi, Megavolt e magnum opus, nomi identici all'inglese)
    // Nomi dei manuali italiani (2026-12-22): 5/5 → 4/4 (magnum opus = «Capolavoro»)
    const MAX_DISTINCT = 4;
    const MAX_OCCURRENCES = 4;

    it('i prerequisiti rimasti in inglese non crescono', () => {
        const counts = new Map<string, number>();
        for (const f of getFeats()) {
            for (const p of f.prerequisites ?? []) {
                const t = p.trim();
                if (t && /[a-z]{3}/i.test(t) && loc(t) === t) counts.set(t, (counts.get(t) ?? 0) + 1);
            }
        }
        const occurrences = [...counts.values()].reduce((s, n) => s + n, 0);
        expect(counts.size, `prerequisiti distinti ancora in inglese: ${counts.size} (tetto ${MAX_DISTINCT})`).toBeLessThanOrEqual(MAX_DISTINCT);
        expect(occurrences, `occorrenze ancora in inglese: ${occurrences} (tetto ${MAX_OCCURRENCES})`).toBeLessThanOrEqual(MAX_OCCURRENCES);
    });
});
