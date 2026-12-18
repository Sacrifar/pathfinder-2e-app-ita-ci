/**
 * Il lettore di rango e frequenza della guardia, su testi veri del catalogo (attese scritte a mano dal testo), e il confronto
 * con le registrazioni: i file delle categorie sono ancora vuoti, quindi le voci qui sono di prova.
 */
import { describe, expect, it } from 'vitest';
import { getGear, getSpells } from '../pf2e-loader';
import type { CastItemDef, CastSpellDef } from './define';
import { rankAndFrequencyProblems, readCast, type CatalogSpell } from './activationText';

const text = (item: string) => (getGear().find(i => i.name === item) as { rawDescription?: string }).rawDescription!;
const read = (item: string, spell: string) => readCast(text(item), spell);

describe('lettura di rango e frequenza dalla description', () => {
    it.each([
        ["Troubadour's Cap", 'Hypnotize', { frequency: 'hour' }],
        ["Troubadour's Cap", 'Prismatic Spray', { frequency: 'daily' }], // l'altra attivazione dello stesso oggetto
        ['Primeval Mistletoe (Greater)', 'Runic Weapon', { rank: 6, frequency: '10min' }],
        ['Primeval Mistletoe (Greater)', 'One with Plants', { frequency: 'daily' }],
        ['Passage Charm', 'Wall of Stone', { rank: 5, frequency: 'daily' }],
        ['Passage Charm', 'Darkness', { frequency: 'daily', uses: 2 }],
        ['Cloak of the Bat (Greater)', 'Pest Form', { rank: 4, frequency: 'unlimited' }], // «any number of times per day»
        ['Ring of Sigils', 'Sigil', { frequency: 'unlimited' }], // «ogni 10 minuti» è di un'attivazione che non lo lancia
        ['Cloak of Elvenkind (Greater)', 'Invisibility', { rank: 4, frequency: 'daily', usesWith: 2 }], // due con gli Stivali Elfici
        ['Primeval Mistletoe (Greater)', 'Field of Life', { frequency: 'daily' }], // «replicating the effects of»
        // fix-investiti-2: «the constant effect of», «continuously see magic auras, as a 9th-rank Detect Magic»: sempre attivi, niente da lanciare
        ['Elemental Wayfinder (Water)', 'Water Breathing', { frequency: 'constant' }],
        ['Elemental Wayfinder (Water)', 'Hydraulic Torrent', { rank: 4, frequency: 'daily' }],
        // il rango scritto vale anche per un effetto costante (regola unica dei ranghi scritti)
        ['Third Eye', 'Detect Magic', { rank: 9, frequency: 'constant' }],
        ['Robe of Eyes', 'See the Unseen', { rank: 2, frequency: 'constant' }],
        ['Boots of Elvenkind (Greater)', 'Vanishing Tracks', { frequency: 'constant' }],
    ])('%s → %s', (item, spell, expected) => {
        expect(read(item, spell)).toEqual({ halfLevel: false, ...expected });
    });

    it('«Message as a 3rd-rank spell»: il rango scritto dopo il nome', () => {
        const message = readCast('<p><strong>Activate</strong> <strong>Frequency</strong> once per hour <strong>Effect</strong> You cast Message as a 3rd-rank spell.</p>', 'Message');
        expect(message).toEqual({ halfLevel: false, rank: 3, frequency: 'hour' });
    });

    it('anche con «from the …» fra il nome e il rango (armi che lanciano)', () => {
        const cast = (sentence: string, spell: string) => readCast(`<p><strong>Activate</strong> <strong>Effect</strong> ${sentence}</p>`, spell).rank;
        expect(cast('You cast Oaken Resilience from the blunderbuss as a 2nd-rank primal spell.', 'Oaken Resilience')).toBe(2);
        expect(cast('You cast the Ignition cantrip from the sword as a 7th-rank arcane spell.', 'Ignition')).toBe(7);
        expect(cast("You cast Vibrant Pattern from Castrovel's Beacon as a 6th-rank arcane spell.", 'Vibrant Pattern')).toBe(6);
        // il «from» non scavalca la fine della frase
        expect(cast('You cast Fly from the cloak. The wind rises as a 4th-rank gust.', 'Fly')).toBeUndefined();
    });
});

describe('confronto delle registrazioni con la description', () => {
    const spellOf = (id: string): CatalogSpell | undefined => {
        const spell = getSpells().find(s => s.name === id);
        return spell && { name: spell.name, rank: spell.rank, cantrip: spell.traits.includes('cantrip') };
    };
    const cap = (...casts: [CastSpellDef, ...CastSpellDef[]]): CastItemDef => ({ id: 'cap', name: "Troubadour's Cap", casts, note: '', noteIt: '' });
    const spray: CastSpellDef = { spellId: 'Prismatic Spray', rank: 7, frequency: 'daily' };
    const problems = (item: CastItemDef, extra: { noRankInText?: string[]; checkedByHand?: Record<string, string> } = {}) =>
        rankAndFrequencyProblems({ items: [item], ...extra }, i => text(i.name), spellOf);
    const KEY = "Troubadour's Cap → Prismatic Spray";

    it('una voce giusta passa; senza rango nel testo va nella lista', () => {
        expect(problems(cap(spray), { noRankInText: [KEY] })).toEqual([]);
        expect(problems(cap(spray))).toEqual([`${KEY}: nessun rango letto, va in noRankInText`]);
    });

    it('rango e frequenza sbagliati si vedono, anche su un trucchetto', () => {
        expect(problems(cap({ ...spray, rank: 8, frequency: 'unlimited' }), { noRankInText: [KEY] })).toEqual([
            `${KEY}: rango 8, la description dice il minimo (7)`,
            `${KEY}: frequenza unlimited, la description dice daily`,
        ]);
        expect(problems(cap({ spellId: 'Light', rank: 1, frequency: 'unlimited' }))).toEqual(["Troubadour's Cap → Light: trucchetto a rango 1, vuole 0"]);
    });

    it('un trucchetto di cui l\'oggetto scrive il rango sta a quello: né a un altro, né a 0 (salirebbe col livello)', () => {
        const at = (rank: number): CastItemDef => ({ id: 'd', name: 'Dawnlight (Greater)', casts: [{ spellId: 'Vitality Lash', rank, frequency: 'daily' }], note: '', noteIt: '' });
        expect(problems(at(3))).toEqual([]);
        expect(problems(at(0))).toEqual(['Dawnlight (Greater) → Vitality Lash: trucchetto a rango 0, vuole 3']);
        expect(problems(at(5))).toEqual(['Dawnlight (Greater) → Vitality Lash: trucchetto a rango 5, vuole 3']);
    });

    it('checkedByHand non copre il rango sbagliato di un trucchetto: quella voce di solito parla della frequenza', () => {
        const key = 'Dawnlight (Greater) → Vitality Lash';
        const wrong: CastItemDef = { id: 'd', name: 'Dawnlight (Greater)', casts: [{ spellId: 'Vitality Lash', rank: 0, frequency: 'unlimited' }], note: '', noteIt: '' };
        expect(problems(wrong, { checkedByHand: { [key]: 'frequenza letta a mano' } })).toEqual([`${key}: trucchetto a rango 0, vuole 3`]);
    });

    it('una sola voce in checkedByHand vale per tutte le righe dello stesso oggetto e incantesimo', () => {
        const fan: CastItemDef = {
            id: 'f', name: 'Fan of Soothing Winds', note: '', noteIt: '',
            casts: [{ spellId: 'Heal', rank: 4, frequency: 'daily', uses: 2 }, { spellId: 'Heal', rank: 3, frequency: 'daily', uses: 2 }, { spellId: 'Heal', rank: 2, frequency: 'daily', uses: 2 }],
        };
        expect(problems(fan, { checkedByHand: { 'Fan of Soothing Winds → Heal': 'perle' } })).toEqual([]);
        expect(problems(fan).length).toBeGreaterThan(1);
    });

    it('le liste scritte a mano sono chiuse: una voce vecchia si toglie', () => {
        const checkedByHand = { [KEY]: 'motivo' };
        expect(problems(cap({ ...spray, frequency: 'week' }), { checkedByHand })).toEqual([]);
        expect(problems(cap(spray), { checkedByHand })).toEqual([`${KEY}: il lettore concorda, togli la voce da checkedByHand`]);
        expect(problems(cap(spray), { noRankInText: [KEY, 'Altro → Fly'], checkedByHand: { 'Altro → Haste': 'motivo' } })).toEqual([
            'Altro → Fly: in noRankInText ma il rango si legge (o la voce non esiste)',
            'Altro → Haste: in checkedByHand ma la voce non esiste',
        ]);
    });
});
