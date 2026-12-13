import { describe, expect, it } from 'vitest';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { strikeNameIt } from './summonLocalization';
import { traitNameIt } from './traitLabel';

/* Creature N3 (nomi di Monster Core 2, approvati dall'utente il 2026-12-03 in blocco con i dubbi consigliati; docs/report/creature-n3.md). */
describe('N3: nomi di creatura di Monster Core 2', () => {
    it('ruolo prima, stirpe come aggettivo (regola di N2, D8 e D16)', () => {
        expect(creatureNameIt('Fetchling Scout')).toBe('Esploratore Fetchling');
        expect(creatureNameIt('Jotunborn Sage')).toBe('Saggio Nato dai Jotun');
        expect(creatureNameIt('Poppet Mage')).toBe('Mago Bambola');
        expect(creatureNameIt('Graveknight Captain')).toBe('Capitano Cavaliere Tombale');
        expect(creatureNameIt('Tripkee Rain-Caller')).toBe('Richiamapioggia Tripkee');
    });

    it('famiglie regolari e dubbi decisi', () => {
        expect(creatureNameIt('Clockwork Dragon')).toBe('Drago a Orologeria');
        expect(creatureNameIt('Hekatonkheires Titan')).toBe('Titano Ecatonchiro');
        expect(creatureNameIt('Tiger Topiary')).toBe('Tigre Topiaria');
        expect(creatureNameIt('Winter Hag')).toBe("Megera dell'Inverno");
        expect(creatureNameIt('Lampad Queen')).toBe('Regina delle Lampadi');
        expect(creatureNameIt('Ostiarius')).toBe('Ostiario');
        expect(creatureNameIt('Deep One Hybrid')).toBe('Ibrido degli Abitatori del Profondo');
        expect(creatureNameIt('Nightgaunt')).toBe('Magro Notturno');
        expect(creatureNameIt('Mist Stalker')).toBe('Inseguitore della Foschia');
        expect(creatureNameIt('Shambler Troop')).toBe('Truppa di Barcollanti');
    });

    it('qualificatori degli Shade come i titoli «Incarnazione Planare», e Monitor', () => {
        expect(creatureNameIt("Shade (Creation's Forge)")).toBe('Shade (Fucina della Creazione)');
        expect(creatureNameIt('Shade (Plane of Wood)')).toBe('Shade (Piano del Legno)');
        expect(creatureNameIt('Shade (Outer Rifts)')).toBe('Shade (Fratture Esterne)');
        expect(creatureNameIt('Shade (Axis)')).toBe('Shade (Axis)');
        expect(creatureNameIt('Spawning Soulrider (Monitor)')).toBe('Soulrider Proliferante (Monitor)');
    });

    it('«in originale»: nomi propri senza resa diversa', () => {
        for (const name of ['Hārakasura', "D'ziriak", 'Betobeto-San', 'Mi-Go', 'Sorvuth-Ka', 'Brainchild', 'Shoggoth']) {
            expect(isLeftOriginal('names', name)).toBe(true);
            expect(creatureNameIt(name)).toBe(name);
        }
        expect(isLeftOriginal('names', 'Mandragora')).toBe(false);
    });

    it('nomi pre-Remaster dei veleni delle creature (residui N4 chiusi)', () => {
        expect(creatureNameIt('Azure Worm')).toBe(creatureNameIt('Benthic Worm'));
        expect(creatureNameIt('Azure Worm')).toBe('Verme Bentonico');
        expect(creatureNameIt('Pit Fiend')).toBe('Nessari');
        expect(creatureNameIt('Mix Couatl')).toBe('Mix Coatl');
        expect(creatureNameIt('Mandragora')).toBe('Mandragora');
    });
});

describe('N3: Colpi', () => {
    it('rune dai nomi delle armi, raggi distinti, collisioni evitate', () => {
        expect(strikeTableNameIt('Flaming Ghost Touch Longspear')).toBe('Lancia Lunga Infuocata del Tocco Spettrale');
        expect(strikeTableNameIt('Holy Katana')).toBe('Katana Sacra');
        expect(strikeTableNameIt('Eye Beam')).toBe('Fascio Oculare');
        expect(strikeTableNameIt('Eye Ray')).toBe('Raggio Oculare');
        expect(strikeTableNameIt('Energy Ray')).toBe('Raggio Energetico');
        expect(strikeTableNameIt('Caber')).toBe('Tronco da Lancio');
        expect(strikeTableNameIt('Enraged Home (Slashing)')).toBe('Casa Infuriata (Tagliente)');
        expect(strikeNameIt('Kukri')).toBe('Kukri');
    });
});

describe('N3: tratti', () => {
    it('tradotti', () => {
        expect(traitNameIt('summoned')).toBe('Evocato');
        expect(traitNameIt('time')).toBe('Tempo');
        expect(traitNameIt('titan')).toBe('Titano');
    });

    it('in originale', () => {
        for (const trait of ['velstrac', 'sahkil', 'shade', 'kitsune', 'div']) {
            expect(traitNameIt(trait)).toBeUndefined();
            expect(isLeftOriginal('traits', trait)).toBe(true);
        }
    });
});
