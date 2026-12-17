import { describe, it, expect } from 'vitest';
import { heritages } from './index';

describe('nomi italiani dei retaggi elfici (mini 3a)', () => {
    it.each([
        ['Arctic Elf', 'Elfo Artico'],
        ['Desert Elf', 'Elfo del Deserto'],
        ['Cavern Elf', 'Elfo delle Caverne'],
        ['Woodland Elf', 'Elfo dei Boschi'],
    ])('%s -> %s', (name, nameIt) => {
        expect(heritages.find(h => h.name === name)?.nameIt).toBe(nameIt);
    });
});

describe('copertura nomi italiani dei retaggi', () => {
    it('ogni retaggio caricato ha un nome italiano', () => {
        const senzaNome = heritages.filter(h => !h.nameIt).map(h => h.name);
        expect(senzaNome).toEqual([]);
    });

    it('i nuovi nomi seguono "<Stirpe> <aggettivo>" con la stirpe in italiano', () => {
        expect(heritages.find(h => h.name === 'Warrior Android')?.nameIt).toBe('Androide Guerriero');
        expect(heritages.find(h => h.name === 'Winter Kholo')?.nameIt).toBe("Kholo dell'Inverno");
        expect(heritages.find(h => h.name === 'Makari Lizardfolk')?.nameIt).toBe('Lucertoloide Makari');
        expect(heritages.find(h => h.name === 'Respite of a Thousand Roofs')?.nameIt).toBe('Rifugio dei Mille Tetti');
    });
});
