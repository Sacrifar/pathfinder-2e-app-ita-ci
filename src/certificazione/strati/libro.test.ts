import { expect, it } from 'vitest';
import { verificaLibro } from './libro';

const corso = [['luce', 'dardo'], ['passo', 'mani', 'scudo'], ['nebbia']];
const voce = (nome: string, rank: number, source = 'curriculum') => ({ nome, rank, source });
const libro = [voce('luce', 0), voce('passo', 1), voce('mani', 1), voce('suono', 0, 'learned')];
const valido = (v: Record<string, boolean>) => Object.values(v).every(Boolean);

it('accetta scelte diverse e tiene distinta la provenienza delle magie libere', () => {
    expect(valido(verificaLibro(corso, [], 1, [...libro, voce('scudo', 1, 'learned')], ['luce']))).toBe(true);
    expect(valido(verificaLibro(corso, [], 1, [...libro, voce('scudo', 1)], ['luce']))).toBe(false);
    expect(valido(verificaLibro(corso, [], 1, [voce('dardo', 0), ...libro.slice(1)], ['dardo']))).toBe(true);
    expect(valido(verificaLibro([], [], 1, [voce('suono', 0, 'learned')], ['suono']))).toBe(true);
});
it('un ramo allarga il menu solo al rango raggiunto', () => {
    const ramo = [[], [], ['volo']];
    const conRamo = [...libro, voce('volo', 2)];
    expect(valido(verificaLibro(corso, ramo, 2, conRamo, ['luce']))).toBe(false);
    expect(valido(verificaLibro(corso, ramo, 3, conRamo, ['luce']))).toBe(true);
    expect(valido(verificaLibro(corso, [], 3, conRamo, ['luce']))).toBe(false);
});
it('preparati distinti, dal libro e con un trucchetto della scuola', () => {
    for (const nomi of [['luce', 'luce'], ['suono'], ['luce', 'dardo'], ['luce', 'mani']])
        expect(valido(verificaLibro(corso, [], 1, libro, nomi))).toBe(false);
});
