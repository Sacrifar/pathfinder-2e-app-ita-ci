import { describe, it, expect } from 'vitest';
import { localizePrerequisite } from './spellText';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';

/**
 * Lotto L4: prerequisiti dei talenti rimasti in inglese dopo L3 (317 testi distinti, 385 occorrenze → 259 / 301). Termini approvati dall'utente il 2026-11-24
 * (docs/GLOSSARIO-IT.md, riga «prerequisiti (lotto L4)»). Il tetto del ratchet sta in `prerequisitesL3It.test.ts`.
 */
const loc = (text: string) => localizePrerequisite(text, 'it');

describe('prerequisiti L4: termini approvati', () => {
    it('Prova dei Cavalieri Infernali', () => {
        expect(loc('passed the Hellknight Test')).toBe('aver superato la Prova dei Cavalieri Infernali');
        expect(loc("you've refused to take or have failed the Hellknight Test")).toBe("Hai rifiutato di sostenere la Prova dei Cavalieri Infernali o l'hai fallita.");
    });
    it('incantesimi del Custode, aura del Campione, elemento cinetico', () => {
        expect(loc('warden spells')).toBe('incantesimi del Custode');
        expect(loc("champion's aura")).toBe('aura del Campione');
        expect(loc('exactly one kinetic element')).toBe('esattamente un elemento cinetico');
        expect(loc('two or more kinetic elements')).toBe('due o più elementi cinetici');
    });
    it('filosofia elementale e mente subconscia', () => {
        expect(loc('air is in your elemental philosophy')).toBe("L'aria fa parte della tua filosofia elementale.");
        expect(loc('wood is in your elemental philosophy')).toBe('Il legno fa parte della tua filosofia elementale.');
        expect(loc('emotional acceptance subconscious mind')).toBe('mente subconscia Accettazione Emotiva');
        expect(loc('wandering reverie subconscious mind')).toBe('mente subconscia Fantasticheria Vagante');
    });
    it('Vocazione (Calling)', () => {
        expect(loc("Acrobat's Calling")).toBe("Vocazione dell'Acrobata");
        expect(loc("guardian's Calling")).toBe('Vocazione del Guardiano');
        expect(loc("Hunter's Calling")).toBe('Vocazione del Cacciatore');
        // il prerequisito coincide con il nome localizzato del talento
        for (const n of ['Acrobat', 'Artisan', 'Caretaker', 'Guardian', 'Hunter', 'Sage', 'Thief']) {
            expect(loc(`${n}'s Calling`)).toBe(getClassFeatureNameIt(`${n}'s Calling`));
            expect(loc(`${n}'s Calling`)).not.toBe(`${n}'s Calling`);
        }
        // Lotto T2 (2026-11-25, approvato dall'utente): anche i tre mestieri senza resa in L4 (Handler, Demagogue, Thespian)
        expect(loc("Handler's Calling")).toBe('Vocazione del Domatore');
        expect(loc("Demagogue's Calling or Thespian's Calling")).toBe("Vocazione del Demagogo o Vocazione dell'Attore");
        expect(getClassFeatureNameIt("Handler's Calling")).toBe('Vocazione del Domatore');
    });
    it('cause con i nomi Remaster', () => {
        expect(loc('paladin cause')).toBe('causa della Giustizia');
        expect(loc('redeemer cause')).toBe('causa della Redenzione');
        expect(loc('liberator cause')).toBe('causa della Liberazione');
    });
    it('animali mannari', () => {
        expect(loc('werewolf')).toBe('lupo mannaro');
        expect(loc('werebear')).toBe('orso mannaro');
        expect(loc('wererat')).toBe('ratto mannaro');
        expect(loc('weretiger')).toBe('tigre mannara');
    });
});

describe('prerequisiti L4: decisioni del coordinatore', () => {
    it('vecchi nomi pre-Remaster degli incantesimi → nome Remaster già tradotto', () => {
        expect(loc('ability to cast mage hand')).toBe('capacità di lanciare Mano Telecinetica');
        expect(loc('ability to cast obscuring mist')).toBe('capacità di lanciare Nebbia');
        expect(loc('ability to cast cloudkill')).toBe('capacità di lanciare Nube Tossica');
        expect(loc('ability to cast dancing lights')).toBe('capacità di lanciare Luce');
        expect(loc('ability to cast floating disk')).toBe('capacità di lanciare Portatutto');
        expect(loc('ability to cast vampiric touch')).toBe('capacità di lanciare Banchetto Vampirico');
        expect(loc('ability to cast heal and harm')).toBe('capacità di lanciare Guarire e Ferire');
        expect(loc('Counterspell')).toBe('Controincantesimo');
    });
    it('parti del corpo dei compagni animali', () => {
        expect(loc('animal companion with a claw, fist, pincer, or talon unarmed attack')).toBe("compagno animale con attacco senz'armi (artiglio, pugno, chela o sperone)");
        expect(loc('animal companion with a tail unarmed attack')).toBe("compagno animale con attacco senz'armi (coda)");
        expect(loc('animal companion with wings')).toBe('compagno animale con ali');
        expect(loc('animal companion with a jaws or fangs unarmed attack')).toBe("compagno animale con attacco senz'armi (fauci o zanne)");
        expect(loc('horse animal companion')).toBe('compagno animale cavallo');
    });
    it('reazioni del Campione con le cause', () => {
        expect(loc("champion's reaction that grants an ally resistance to an enemy's damage (including the grandeur, justice, liberation, and redemption causes)"))
            .toBe('reazione del Campione che concede a un alleato resistenza al danno di un nemico (comprese le cause Grandiosità, Giustizia, Liberazione e Redenzione)');
    });
    it('velocità di volo e grado', () => {
        expect(loc('fly Speed of at least 20 feet')).toBe('Velocità di volo di almeno 6 m');
        expect(loc('can cast 3rd rank spells')).toBe('puoi lanciare incantesimi di 3° grado');
    });
    it('un termine senza resa lascia il testo inglese', () => {
        // lotto T2 (decisione del coordinatore 2026-11-25): «incantesimo del Custode» + nome dell'incantesimo
        expect(loc('animal feature warden spell')).toBe('incantesimo del Custode Aspetto Animalesco');
        expect(loc('Tian Xia origin')).toBe('Tian Xia origin');
    });
});
