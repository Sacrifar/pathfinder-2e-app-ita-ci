import { describe, expect, it } from 'vitest';
import { stripTrailingAbilityName } from './trailingAbilityName';

describe('nome della capacità ripetuto in coda al testo', () => {
    it('lo toglie dopo un punto o un numero, in italiano o in inglese', () => {
        expect(stripTrailingAbilityName('Un solo incantesimo della sua congrega. Congrega', ['Congrega', 'Coven'])).toBe('Un solo incantesimo della sua congrega.');
        expect(stripTrailingAbilityName('27 m. tiro salvezza su Volontà CD 43 Presenza Spaventosa', ['Presenza Spaventosa', 'Frightful Presence']))
            .toBe('27 m. tiro salvezza su Volontà CD 43');
        expect(stripTrailingAbilityName('30 feet. will save DC 43 Frightful Presence', [undefined, 'Frightful Presence'])).toBe('30 feet. will save DC 43');
    });

    it('lascia le frasi che finiscono davvero con il nome', () => {
        expect(stripTrailingAbilityName('Il mostro usa Afferrare', ['Afferrare'])).toBe('Il mostro usa Afferrare');
        expect(stripTrailingAbilityName('Poi usa la sua Congrega.', ['Congrega'])).toBe('Poi usa la sua Congrega.');
    });

    it('se il testo è solo il nome non resta nulla', () => {
        expect(stripTrailingAbilityName('Congrega', ['Congrega'])).toBe('');
        expect(stripTrailingAbilityName('Negative Healing', [undefined, 'Void Healing'])).toBe('');
        expect(stripTrailingAbilityName('All Around Vision', [undefined, 'All-Around Vision'])).toBe('');
        expect(stripTrailingAbilityName('Solo fauci Attacco di Opportunità', ['Attacco di Opportunità (solo fauci)'])).toBe('');
        expect(stripTrailingAbilityName('Rigenerazione', ['Rigenerazione 30 (Disattivata da acido o fuoco)'])).toBe('');
        expect(stripTrailingAbilityName('Tirare', ['Tirare di 3 m'])).toBe('');
    });

    it('il valore e i tratti restano', () => {
        expect(stripTrailingAbilityName('(Aura, Magico) Telepatia', ['Telepatia 1,5 km'])).toBe('(Aura, Magico)');
        expect(stripTrailingAbilityName('15 m Imboscata Acquatica', ['Imboscata Acquatica'])).toBe('15 m');
        expect(stripTrailingAbilityName('Squarciare con gli Artigli', ['Squarciare'])).toBe('Squarciare con gli Artigli');
    });

    it('toglie l’etichetta «Effetto: …» e «Antimagia del Golem»', () => {
        expect(stripTrailingAbilityName('Immune per 1 minuto. Effetto: Fetore', ['Fetore'])).toBe('Immune per 1 minuto.');
        expect(stripTrailingAbilityName('A wolf form. Effect: Wolf Shape Change Shape', ['Change Shape'])).toBe('A wolf form.');
        expect(stripTrailingAbilityName('Rallentato dal freddo Antimagia del Golem', ['Antimagia del Golem'])).toBe('Rallentato dal freddo');
        expect(stripTrailingAbilityName('Effetto: la creatura cade.', ['Caduta'])).toBe('Effetto: la creatura cade.');
    });

    it('QA n255: nome con parentesi come unico testo', () => {
        expect(stripTrailingAbilityName('Attacco di Opportunità (solo fauci)', ['Attacco di Opportunità (solo fauci)'])).toBe('');
    });

    it('QA n255: più etichette in coda e «!» nel nome', () => {
        expect(stripTrailingAbilityName('Durano 1 minuto. Effetto: Spavalderia Feroce Effetto: Spavalderia Feroce (Successo critico)', ['Spavalderia Feroce'])).toBe('Durano 1 minuto.');
        expect(stripTrailingAbilityName('Fino al turno successivo. Effetto: Nessuna Pietà!', ['Nessuna Pietà!'])).toBe('Fino al turno successivo.');
        expect(stripTrailingAbilityName('Su Volontà. Effetto: Sotto Comando Effetto: Aura di Comando', ['Aura di Comando'])).toBe('Su Volontà.');
    });

    it('QA n255: in mezzo cade solo l’etichetta col nome della capacità', () => {
        expect(stripTrailingAbilityName('Vale il doppio. Effetto: Leggere le Carte Martelli: +2.', ['Leggere le Carte'])).toBe('Vale il doppio. Martelli: +2.');
        expect(stripTrailingAbilityName('Un minuto. Effetto: Canto Goblin (Successo) Fallimento critico: immune.', ['Canto Goblin'])).toBe('Un minuto. Fallimento critico: immune.');
        expect(stripTrailingAbilityName('Poi cade. Effetto: Il bersaglio è Prono.', ['Spinta'])).toBe('Poi cade. Effetto: Il bersaglio è Prono.');
    });

    it('QA n255: nome incollato a una riga di statistiche', () => {
        expect(stripTrailingAbilityName('più 1d4 da veleno Cambiare Forma', ['Cambiare Forma'])).toBe('più 1d4 da veleno');
        expect(stripTrailingAbilityName('Marciume della Palude, Rottura [35] Inghiottire Intero', ['Inghiottire Intero'])).toBe('Marciume della Palude, Rottura [35]');
        expect(stripTrailingAbilityName('nessun tiro salvezza su Tempra indicato Stritolare', ['Stritolare'])).toBe('nessun tiro salvezza su Tempra indicato');
        expect(stripTrailingAbilityName('cadono anche Prone Calpestare', ['Calpestare'])).toBe('cadono anche Prone');
        expect(stripTrailingAbilityName('80 (2 segmenti) Difese della Truppa', ['Blocco con lo Scudo'])).toBe('80 (2 segmenti)');
        expect(stripTrailingAbilityName('solo se è Attorcigliato. Colpo Reattivo', ['Colpo Attorcigliato (speciale)'])).toBe('solo se è Attorcigliato.');
        expect(stripTrailingAbilityName('usare solo per un Attacco di Opportunità', ['Attacco di Opportunità (speciale)'])).toBe('usare solo per un Attacco di Opportunità');
    });
});
