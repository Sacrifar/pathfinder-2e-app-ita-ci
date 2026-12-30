import { expect, it } from 'vitest';
import { attesiOrigine } from './origine';

it.each(['human', 'tanuki'])('%s Beastkin può usare la visione crepuscolare data da una copia precedente di Sensi Animali, mai da una futura', stirpe => {
    const sensi = (...scelte: string[]) => attesiOrigine({
        stirpe, retaggio: 'beastkin', background: 'artisan', livello: 5, scelte: {}, des: true,
        posseduti: scelte.map(() => 'animal-senses'),
        talenti: scelte.map(animalSenses => ({ slug: 'animal-senses', scelte: { animalSenses } })),
    }).sensi;
    expect(sensi('darkvision', 'low-light-vision')).toEqual(['Low-Light Vision']);
    expect(sensi('low-light-vision', 'darkvision')).toEqual(['Darkvision']);
});
