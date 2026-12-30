import { expect, it } from 'vitest';
import { perPersonaggio } from './parte';

it('registra il fallimento e prosegue anche dopo un errore asincrono', async () => {
    const fatti: string[] = [];
    const errori = await perPersonaggio(['uno', 'due', 'tre'], id => id, async id => {
        if (id === 'due') throw new Error('gesto rifiutato');
        fatti.push(id);
    });
    expect(fatti).toEqual(['uno', 'tre']);
    expect(errori).toHaveLength(1);
    expect(errori[0]).toContain('due');
    expect(errori[0]).toContain('gesto rifiutato');
});
