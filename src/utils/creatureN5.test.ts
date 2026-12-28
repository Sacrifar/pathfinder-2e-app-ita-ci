import { describe, expect, it } from 'vitest';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { strikeNameIt } from './summonLocalization';
import { traitNameIt } from './traitLabel';

/* Creature N5 (nomi delle altre 701 creature evocabili, approvati dall'utente il 2026-12-04 con le opzioni consigliate; docs/report/evocazioni-n5.md). */
describe('N5: nomi delle altre creature evocabili', () => {
    it('casi dubbi decisi (D1-D15)', () => {
        expect(creatureNameIt('Erinys')).toBe('Erinni');
        expect(creatureNameIt('Summoning Chamber Erinys')).toBe("Erinni della Camera d'Evocazione");
        expect(creatureNameIt('Cairn Wight')).toBe('Wight dei Tumuli');
        expect(creatureNameIt('Travel Worn Lurker In Light')).toBe('Lurker In Light Logorato dal Viaggio');
        expect(creatureNameIt('Raja Rakshasa')).toBe('Rakshasa Raja');
        expect(creatureNameIt('Weary Raja Rakshasa')).toBe('Rakshasa Raja Stanco');
        expect(creatureNameIt('Wraithvine Offshoot')).toBe('Germoglio di Liana dei Wraith');
        expect(creatureNameIt('Gibbering Mouther')).toBe('Bocca Farfugliante');
        expect(creatureNameIt('Comozant Wyrd')).toBe("Wyrd di Sant'Elmo");
        expect(creatureNameIt('Vrykolakas Master')).toBe('Signore Vrykolakas');
        expect(creatureNameIt('Vrykolakas Spawn')).toBe('Progenie Vrykolakas');
        expect(creatureNameIt('Skymetal Striker')).toBe('Colpitore di Skymetal');
        expect(creatureNameIt('Blood Elegecide')).toBe('Elegecide di Sangue');
        expect(creatureNameIt('Arboreal Sapstriker')).toBe('Percuotilinfa Arboreo');
    });

    it('qualificatori: tipo di tortura del Tormentato e luoghi della Spugna del Mago', () => {
        expect(creatureNameIt('Tormented (Burning)')).toBe('Tormentato (Rogo)');
        expect(creatureNameIt('Tormented (Crushing)')).toBe('Tormentato (Schiacciamento)');
        expect(creatureNameIt('Tormented (Starvation)')).toBe('Tormentato (Inedia)');
        expect(creatureNameIt('Wizard Sponge (Underwater)')).toBe('Spugna del Mago (Subacquea)');
        expect(creatureNameIt('Wizard Sponge (Fey Domain)')).toBe('Spugna del Mago (Dominio Fatato)');
    });

    it('sigle di fonte tra parentesi restano come sono (D16)', () => {
        expect(creatureNameIt('Cairn Wight (PFS 1-20)')).toBe('Wight dei Tumuli (PFS 1-20)');
    });

    it('«in originale»: nomi propri e mostri senza resa diversa', () => {
        for (const name of ['Web Lurker', 'Lurker In Light', 'Grimstalker', 'Babau', 'Vrock', 'Ghul', 'Kasesh']) {
            expect(isLeftOriginal('names', name)).toBe(true);
            expect(creatureNameIt(name)).toBe(name);
        }
        expect(isLeftOriginal('names', 'Erinys')).toBe(false);
    });
});

describe('N5: Colpi', () => {
    it('collisioni evitate e maiuscole diverse con lo stesso valore (D12, D13)', () => {
        expect(strikeTableNameIt('Nail')).toBe('Chiodo');
        expect(strikeTableNameIt('Spar')).toBe('Pennone');
        expect(strikeTableNameIt('Spectral Hand')).toBe('Mano Fantasma');
        expect(strikeTableNameIt('Hot Oil')).toBe('Olio Bollente');
        expect(strikeTableNameIt('Scalding Oil')).toBe('Olio Ustionante');
        expect(strikeTableNameIt('Pinion')).toBe('Remigante');
        expect(strikeTableNameIt('Greater Frost Rapier')).toBe('Spada da Lato Gelida Superiore');
        expect(strikeTableNameIt('Flame Of Justice')).toBe('Fiamma della Giustizia');
        expect(strikeTableNameIt('Flame of Justice')).toBe('Fiamma della Giustizia');
        expect(strikeTableNameIt('Hunk Of Meat')).toBe(strikeTableNameIt('Hunk of Meat'));
        expect(strikeNameIt('Nail')).toBe('Chiodo');
    });
});

describe('N5: tratti', () => {
    it('tradotti', () => {
        expect(traitNameIt('inevitable')).toBe('Inevitabile');
        expect(traitNameIt('wraithvine')).toBe('Liana dei Wraith');
    });

    it('ghul in originale', () => {
        expect(traitNameIt('ghul')).toBeUndefined();
        expect(isLeftOriginal('traits', 'ghul')).toBe(true);
    });

    it('nome base in originale: qualificatori e Weak/Elite si traducono, il nome resta', () => {
        // Prima il nome intero restava inglese («Kasesh (Stone)»): il nome base non sta in `names` ma in creatures-original.json.
        // Misura sull'indice delle creature (revisione PR #481): cambiano solo queste due.
        expect(creatureNameIt('Kasesh (Stone)')).toBe('Kasesh (Pietra)');
        expect(creatureNameIt('Weak Ceustodaemon (PFS 1-01)')).toBe('Ceustodaemon Debole (PFS 1-01)');
        // Senza qualificatori traducibili nulla cambia
        expect(creatureNameIt('Kasesh')).toBe('Kasesh');
        expect(creatureNameIt('Vrock')).toBe('Vrock');
        // Un nome che manca (né tradotto né in originale) resta inglese per intero, qualificatori compresi
        expect(creatureNameIt('Nonexistent Beast (Stone)')).toBe('Nonexistent Beast (Stone)');
    });
});
