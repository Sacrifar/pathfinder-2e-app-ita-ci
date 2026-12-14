/**
 * QA giro E (KO 4): il pannello situazionale mostrava la spunta di Fighter's Fork come «Fluid Length» anche in italiano e il tratto perso come «Thrown 20».
 * Causa: il nome della spunta veniva dall'atomo (`fighters-fork:fluid-length` → slug prettificato) e non dall'etichetta Foundry della RollOption
 * (`PF2E.SpecificRule.Equipment.FightersFork.FluidLengthLabel`); i tratti persi passavano da `traitNameIt(slug)`, che non conosce «thrown-20».
 */
import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { rollOptionToggleName } from './rollOptionToggleName';
import { strikeTraitText } from './traitLabel';

const tIt = (k: string) => (italian as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;

describe('nome della spunta nata da una RollOption (Fighter\'s Fork)', () => {
    it('italiano «Lunghezza Fluida», inglese «Fluid Length»', () => {
        expect(rollOptionToggleName('fighters-fork:fluid-length', 'it')).toBe('Lunghezza Fluida');
        expect(rollOptionToggleName('fighters-fork:fluid-length', 'en')).toBe('Fluid Length');
    });
    it('una RollOption senza etichetta, propria di un solo oggetto, prende il nome tradotto di quell\'oggetto', () => {
        expect(rollOptionToggleName('chimeras-claw', 'en')).toBe('Chimera\'s Claw');
        expect(rollOptionToggleName('chimeras-claw', 'it')).not.toBe('Chimera\'s Claw');
    });
    it('un atomo sconosciuto non ha nome (resta il ripiego del pannello)', () => {
        expect(rollOptionToggleName('atomo-che-non-esiste', 'it')).toBeUndefined();
    });
});

describe('le spunte senza traduzione dell\'etichetta Foundry (rese dai nomi già nei dati)', () => {
    const EXPECTED: Array<[string, string, string]> = [
        ['alternate-amp', 'Amp alternativo', 'Alternate Amp'],
        ['amp-spell', 'Amp', 'Amp'],
        ['blood-magic', 'Magia del Sangue', 'Blood Magic'],
        ['second-blood-magic', 'Secondo effetto di Magia del Sangue', 'Second Blood Magic'],
        ['environment:severe-cold', 'Freddo intenso', 'Severe Cold'],
        ['spell-shift', 'Mutaincantesimi', 'Spellshifter'],
        ['spell-trickster', 'Truffatore Magico', 'Spell Trickster'],
        ['spell-type', 'Codice della Distruzione e del Rinnovamento', 'Codex of Destruction and Renewal'],
        ['worldsphere-type', 'Gravità della Sfera del Mondo', 'Worldsphere Gravity'],
        ['unstable-state', 'Funzione Instabile', 'Unstable Function'],
        ['walking-cauldron-walking', 'Calderone Ambulante', 'Walking Cauldron'],
    ];
    for (const [atom, itName, enName] of EXPECTED) {
        it(`${atom}: «${itName}» / «${enName}»`, () => {
            expect(rollOptionToggleName(atom, 'it')).toBe(itName);
            expect(rollOptionToggleName(atom, 'en')).toBe(enName);
        });
    }
    it('oggetti con lo stesso atomo e un nome per grado: il nome dell\'oggetto senza il grado', () => {
        // Lo Scudo di Virgulto ha la forma «oggetto – attivazione» (revisione #754): l'oggetto resta senza il grado, e la condizione «solo se» prende l'attivazione
        expect(rollOptionToggleName('expanded-buckler', 'it')).toBe('Scudo di Virgulto – Brocchiere Espanso');
        expect(rollOptionToggleName('expanded-buckler', 'en')).toBe('Sapling Shield - Expanded Buckler');
        expect(rollOptionToggleName('wand-of-widening', 'it')).toBe('Bacchetta dell\'Ampliamento');
        expect(rollOptionToggleName('wand-of-widening', 'en')).toBe('Wand of Widening');
    });
});

describe('tratto tolto o dato a un Colpo, con la distanza', () => {
    it('thrown-20: «Da lancio 6 m» in italiano, «Thrown 20 ft» in inglese', () => {
        expect(strikeTraitText('thrown-20', 'it', tIt)).toBe('Da lancio 6 m');
        expect(strikeTraitText('thrown-20', 'en', tEn)).toBe('Thrown 20 ft');
    });
    it('gli altri tratti passano da localizeTrait come sulle carte', () => {
        expect(strikeTraitText('reach', 'it', tIt)).toBe('Portata');
        expect(strikeTraitText('reach', 'en', tEn)).toBe('Reach');
        expect(strikeTraitText('deadly-d10', 'it', tIt)).toBe('Letale d10');
        expect(strikeTraitText('versatile-s', 'it', tIt)).toBe('Versatile T');
    });
});
