// @vitest-environment happy-dom
/**
 * Il confronto dell'origine vede ogni meccanismo che dichiara: su ciascuno dei PG vari si toglie dalla scheda una fonte per volta (retaggio,
 * background, ogni talento di stirpe) e gli attesi, che la contano ancora, devono dare un rosso in più.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Character } from '../../types';
import { getFeatById } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { copione, type Copione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import type { Personaggio } from '../banco/piano';
import { Sessione } from '../banco/sessione';
import { pianoCompleto } from '../banco/vari';
import { attesiOrigine, FATTI, type Attesi } from '../oracolo/origine';
import { attesiDi, comeLetto, confrontaVoci, ingressoOrigine, leggiOrigine } from './origine';

const GRADI = { Rogue: { simple: 3, martial: 3, advanced: 0 }, Bard: { simple: 2, martial: 2, advanced: 0 } };
type Classe = keyof typeof GRADI;

/** Fonti che la scheda non mostra con un numero, una riga o una spunta propria. Il motivo sta in `soloTesto`, o un'altra fonte dà lo stesso */
const NON_OSSERVABILI = [
    'Aiuvarin', // visione crepuscolare, che il Leshy ha già
    'Solar Rejuvenation', 'Sheltering Slab', 'Vivacious Conduit', 'Learn by Watching', 'Awakened Stride', 'Intimidating Glare',
];

const rossi = (classe: Classe, a: Attesi, c: Character) => {
    const voci: string[] = [];
    confrontaVoci(comeLetto(a, GRADI[classe]), leggiOrigine(c, a), (voce, atteso, letto) => { if (atteso !== letto) voci.push(`${voce}: ${letto}`); });
    return voci;
};

let pg: { classe: Classe; p: Personaggio }[];
beforeAll(() => {
    pg = (['Rogue', 'Bard'] as const).flatMap(classe => pianoCompleto(inventario(classe)).personaggi.filter(p => p.origine).map(p => ({ classe, p })));
});

function costruisci(id: string) {
    const { classe, p } = pg.find(x => x.p.id === id)!;
    const azioni: Copione = copione(classe, p), sessione = new Sessione();
    for (const a of azioni) sessione.esegui(a, []);
    const c = sessione.personaggio;
    return { classe, p, c, azioni, des: azioni.some(a => a.a === 'aumenti iniziali' && a.chiave === 'dex') };
}

function senza(c: Character, p: Personaggio, fonte: string): Character {
    if (fonte === p.origine!.retaggio) return recalculateCharacter({ ...c, heritageId: '', heritageChoices: {} });
    if (fonte === p.origine!.background) {
        const propri = delBackground(p);
        return recalculateCharacter({ ...c, backgroundId: '', backgroundChoices: {}, feats: c.feats.filter(f => !propri.includes(getFeatById(f.featId)?.name ?? '')) });
    }
    return recalculateCharacter({ ...c, feats: c.feats.filter(f => getFeatById(f.featId)?.name !== fonte) });
}
/** I talenti che il background dà, dagli attesi */
const delBackground = (p: Personaggio) => FATTI['background-' + p.origine!.background.toLowerCase().replace(/ /g, '-')](
    { livello: 20, scelte: {}, possiede: () => false, des: true, crepuscolare: false }).talenti ?? [];

describe('ogni fonte dell’origine tolta dalla scheda fa diventare rosso il confronto', () => {
    const prova = (id: string) => () => {
        const { classe, p, c, azioni, des } = costruisci(id);
        const a = attesiDi(c, azioni, des)!;
        const base = rossi(classe, a, c);
        expect(base).toEqual([]);
        expect(a.fonti.length).toBeGreaterThan(6);
        // Un talento dato dal background torna col ricalcolo: lo si toglie insieme al background
        const fonti = a.fonti.filter(f => !delBackground(p).includes(f));
        const invisibili = fonti.filter(fonte => !rossi(classe, a, senza(c, p, fonte)).some(v => !base.includes(v)));
        expect(invisibili).toEqual(fonti.filter(f => NON_OSSERVABILI.includes(f)));
    };
    it('rogue-38', prova('rogue-38'));
    it('rogue-39', prova('rogue-39'));
    it('rogue-40', prova('rogue-40'));
    it('rogue-41', prova('rogue-41'));
    it('bard-21', prova('bard-21'));
    it('bard-22', prova('bard-22'));
    it('bard-23', prova('bard-23'));
    it('bard-24', prova('bard-24'));
});

it('una fonte senza attesi ferma il confronto, e una stirpe sconosciuta anche', () => {
    const base = { stirpe: 'orc', retaggio: 'battle-ready-orc', background: 'artisan', livello: 1, scelte: {}, talenti: [], posseduti: [], des: true };
    expect(attesiOrigine(base).pf).toBe(10);
    expect(() => attesiOrigine({ ...base, background: 'farmhand' })).toThrow('origine senza attesi: background-farmhand');
    expect(() => attesiOrigine({ ...base, talenti: [{ slug: 'tusks-orc', scelte: {} }] })).toThrow('origine senza attesi: tusks-orc');
    expect(() => attesiOrigine({ ...base, stirpe: 'orco' })).toThrow('stirpe sconosciuta orco');
});

it('taglia, Velocità, PF, colpi, resistenze, innati, armi e spunte sbagliate danno ciascuna la propria voce', () => {
    const o = { livello: 9, scelte: {}, posseduti: ['mountains-stoutness'], des: true };
    const nano = attesiOrigine({ ...o, stirpe: 'dwarf', retaggio: 'strong-blooded-dwarf', background: 'acolyte', talenti: [{ slug: 'mountains-stoutness', scelte: {} }] });
    expect([nano.pf, nano.passo.land, nano.recupero, nano.resistenze]).toEqual([19, 20, -1, { Poison: 4 }]);
    const orco = attesiOrigine({ ...o, stirpe: 'orc', retaggio: 'battle-ready-orc', background: 'artisan', posseduti: [], talenti: [{ slug: 'iron-fists', scelte: {} }, { slug: 'lifebloods-call', scelte: {} }] });
    const elfo = attesiOrigine({ ...o, stirpe: 'elf', retaggio: 'seer-elf', background: 'acrobat', posseduti: [], talenti: ['martial-experience', 'elven-weapon-familiarity', 'ageless-patience'].map(slug => ({ slug, scelte: {} })) });
    const gradi = { simple: 2, martial: 2, advanced: 0 };
    const guasti: [Attesi, string, unknown][] = [
        [nano, 'taglia', 'Small'], [nano, 'passo/land', 25], [nano, 'recupero', 0], [nano, 'resistenze', ['Poison 9']], [nano, 'sensi', []], [nano, 'oggetti', []],
        [orco, 'colpo/Fist', ['1d4 bludgeoning', ['Agile', 'Finesse', 'Nonlethal', 'Unarmed'], 'melee', 4]], [orco, 'sanguinamento', [10, 5]],
        [orco, 'spunta/Ferito 2 e Condannato 2/casi', []], [orco, 'talento/Intimidating Glare', false],
        [elfo, 'innato/Detect Magic', ['occult', 'a volontà', undefined]], [elfo, 'nonAddestrate', [0, 0]], [elfo, 'armi', []], [elfo, 'casi', []],
        [elfo, 'spunta/ageless-patience', { perception: 2 }], [elfo, 'iniziativa', 2], [elfo, 'persistente', '1d4+1 persistent fire'],
    ];
    for (const [a, voce, letto] of guasti) {
        const attese = comeLetto(a, gradi), diverse: string[] = [];
        confrontaVoci(attese, { ...attese, [voce]: letto }, (k, x, y) => { if (x !== y) diverse.push(k); });
        expect(diverse).toEqual([voce]);
    }
});

it('un movimento, un innato, una immunità o un oggetto in più sono rossi anche senza voci attese', () => {
    const { c, classe, azioni, des } = costruisci('bard-23');
    const a = attesiDi(c, azioni, des)!;
    expect(rossi(classe, a, c)).toEqual([]);
    const sc = c.spellcasting!;
    const innato = { spellId: 'detect-magic', uses: 1, maxUses: 1, source: a.fonti[0], sourceType: 'heritage' } as const;
    const guasti: [string, Partial<Character>][] = [
        ['passo/climb', { speed: { ...c.speed, climb: 20 } }],
        ['passo/fly', { speed: { ...c.speed, fly: 30 } }],
        ['innati', { spellcasting: { ...sc, innateSpells: [...sc.innateSpells ?? [], innato] } }],
        ['immunità', { immunities: [...c.immunities, { id: 'prova', type: 'fire' }] }],
        ['oggetti', { equipment: [...c.equipment, { id: 'clan-dagger', name: 'Clan Dagger', bulk: 0.1 }] }],
        ['oggetti', { equipment: [...c.equipment, { id: 'prova', name: a.fonti[0], bulk: 0 }] }],
    ];
    for (const [voce, guasto] of guasti) {
        expect.soft(rossi(classe, a, { ...c, ...guasto }).map(v => v.split(':')[0]), voce).toEqual([voce]);
    }
});

it('due Bardi in fila imparano incantesimi diversi, e con lo stesso giro gli stessi', () => {
    const bardi = pianoCompleto(inventario('Bard')).personaggi;
    const imparati = (p: Personaggio, giro?: number) => {
        const sessione = new Sessione();
        for (const a of copione('Bard', p).filter(x => x.livello === 1)) sessione.esegui(a.a === 'repertorio' && giro !== undefined ? { ...a, giro } : a, []);
        return sessione.personaggio.spellcasting!.knownSpells;
    };
    const comuni = (a: string[], b: string[]) => a.filter(x => b.includes(x));
    // Un incantesimo dato dalla musa può coincidere: conta ciò che il repertorio aggiunge
    const [primo, secondo] = [imparati(bardi[0]), imparati(bardi[1])];
    expect(primo.length).toBeGreaterThanOrEqual(7);
    expect(comuni(primo, secondo).length).toBeLessThanOrEqual(1);
    expect(comuni(imparati(bardi[0], 0), imparati(bardi[1], 0)).length).toBeGreaterThanOrEqual(5);
});

it('chi ha l’origine del piano non passa da qui', () => {
    const umano = pianoCompleto(inventario('Bard')).personaggi.find(p => !p.origine)!;
    const azioni = copione('Bard', umano), s = new Sessione();
    for (const a of azioni.filter(x => x.livello === 1)) s.esegui(a, []);
    expect(ingressoOrigine(s.personaggio, azioni, false)).toBeUndefined();
});
