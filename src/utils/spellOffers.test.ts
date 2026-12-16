import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareAltSpellInSlot, prepareSpellInSlot, setMiraculousSlot } from './preparedSlots';
import { addBrowserSpellTo } from './spellsPanelState';
import { getSecondSpellMode } from './wizardBond';
import { DEFAULT_SPELL_BROWSER_FILTERS, getEmptySpellCount, getOfferedSpells, getRankSpellLimit, getSpellBrowserState, type SpellBrowserQuery } from './spellOffers';

// I casi che il montaggio del pannello non copre (SpellsPanel.offerte.dom.test.tsx copre il resto sulle fixture)
const fixture = (file: string): Character => recalculateCharacter(migrateCharacter(JSON.parse(
    readFileSync(join(process.cwd(), 'scripts/qa/fixtures', file + '.json'), 'utf8'))));
const mago = () => fixture('Q21-mago-bastone-del-fuoco-L5');
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const ordinaria = (c: Character) => query(c, { browserSlotRank: null, browserSlotIndex: null });
const aggiungi = (q: SpellBrowserQuery, name: string) => addBrowserSpellTo(q.character, spell(name), { ...q, ...getSpellBrowserState(q) });
const query = (character: Character, extra: Partial<SpellBrowserQuery> = {}): SpellBrowserQuery => ({
    character, activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null,
    browserSlotRank: 3, browserSlotIndex: 0, browserSlotAlt: false, browserMiraculous: false, ...extra,
});
const rangoMassimo = (spells: Array<{ rank: number }>) => Math.max(...spells.map(s => s.rank));
// il libro della fixture è piccolo: nei casi di slot si guarda la lista completa
const LISTA_COMPLETA = { ...DEFAULT_SPELL_BROWSER_FILTERS, showFullList: true };

describe('spellOffers: rango massimo dello slot', () => {
    it('slot preparato: fino al rango dello slot, mai i trucchetti', () => {
        const offerti = getOfferedSpells(getSpells(), query(mago()), LISTA_COMPLETA);
        expect(getSpellBrowserState(query(mago()))).toMatchObject({ slotMode: true, altMode: null, maxRank: 3 });
        // senza lista completa: solo il libro
        expect(getOfferedSpells(getSpells(), query(mago())).length).toBeLessThan(offerti.length);
        expect(rangoMassimo(offerti)).toBe(3);
        expect(offerti.every(s => s.rank >= 1)).toBe(true);
    });

    const combinato = (name?: string, rank = 3) => {
        const base = mago();
        const combinazione = getFeats().find(f => f.id === 'spell-combination')!;
        const con = recalculateCharacter({ ...base, level: 20, feats: [...base.feats, { featId: combinazione.rawId!, level: 20, source: 'class', slotType: 'class' }],
            spellcasting: { ...base.spellcasting!, preparedSlots: {} } });
        return query(name ? prepareSpellInSlot(con, rank, 0, spell(name).id, spell(name).rank) : con,
            { browserSlotAlt: true, browserSlotRank: rank });
    };

    it('Combinazione di Incantesimi: il secondo è di due ranghi sotto e usa la stessa risoluzione', () => {
        const q = combinato('Fear');
        expect(getSpellBrowserState(q)).toMatchObject({ altMode: 'combination', maxRank: 1 });
        const offerti = getOfferedSpells(getSpells(), q, LISTA_COMPLETA);
        expect(rangoMassimo(offerti)).toBe(1);
        expect(offerti).toContain(spell('Charm'));
        for (const name of ['Force Barrage', 'Enfeeble', 'Hydraulic Push']) {
            expect.soft(offerti.some(s => s.name === name), name).toBe(false);
            expect.soft(aggiungi(q, name) === q.character, name).toBe(true);
        }
        expect(aggiungi(q, 'Charm').spellcasting!.preparedSlots![3][0].altSpellId).toBe(spell('Charm').id);
        const attacco = combinato('Hydraulic Push');
        expect(getOfferedSpells(getSpells(), attacco, LISTA_COMPLETA)).toContain(spell('Briny Bolt'));
    });

    it('Lock Item richiede sia l’oggetto sia la creatura, anche a parità di TS con Acid Grip', () => {
        for (const [first, second] of [['Acid Grip', 'Lock Item'], ['Lock Item', 'Acid Grip']]) {
            const q = combinato(first, 4);
            expect.soft(getOfferedSpells(getSpells(), q, LISTA_COMPLETA).includes(spell(second))).toBe(false);
            expect.soft(aggiungi(q, second) === q.character).toBe(true);
        }
    });

    it('Tortoise and the Hare richiede un secondo bersaglio anche se lo si può scegliere', () => {
        const q = combinato('Slow', 6);
        const second = spell('Tortoise and the Hare');
        const lista = getOfferedSpells([second], q, { ...LISTA_COMPLETA, traditionFilter: 'all' });
        expect.soft(lista).toHaveLength(0);
        expect(aggiungi(q, second.name) === q.character).toBe(true);
    });

    it('Slow e Duplicate Foe possono bersagliare un solo nemico con TS su Tempra', () => {
        for (const [first, second] of [['Slow', 'Duplicate Foe'], ['Duplicate Foe', 'Slow']]) {
            const q = combinato(first, 9);
            expect.soft(getOfferedSpells(getSpells(), q, LISTA_COMPLETA).includes(spell(second))).toBe(true);
            expect.soft(aggiungi(q, second).spellcasting!.preparedSlots![9][0]).toMatchObject({
                spellId: spell(first).id, altSpellId: spell(second).id, combined: true,
            });
        }
    });

    it.each([
        ['Duplicate Foe', 'Metal Reverberation', false],
        ['Slow', 'Metal Reverberation', false],
        ['Slow', 'Enfeeble', true],
        ['Invisible Item', 'Echoing Weapon', true],
        ['Temporal Twin', 'Haste', true],
        ['Temporal Twin', 'Connective Current', false],
        ['Temporal Twin', 'Invisible Item', false],
        // Metallo e limite di 1 Bulk sono restrizioni indipendenti.
        ['Heat Metal', 'Grease', false],
        ['Heat Metal', 'Acid Grip', true],
        ['Fear', 'Manifold Lives', false],
        ["Necromancer's Generosity", 'Ant Haul', true, 3],
        ['Restyle', 'Invisible Item', true, 3],
        ['Shadow Zombie', 'Laughing Fit', false, 4],
        ['Peaceful Rest', 'Knock', false, 4],
        ['Lock', 'Knock', true, 4],
        ['Restyle', 'Ant Haul', false, 3],
        ['Weaken Earth', 'Slow', true, 5],
        ['Weaken Earth', 'Lignify', false, 8],
        ['Locate', 'Invisible Item', true, 5],
        ['Return To Essence', 'Invisible Item', false, 9],
        ['Detect Creator', 'Haste', false, 6],
        ['Detect Creator', 'Invisible Item', true, 6],
        ['Raise Dead', 'Haste', false, 8],
        ["Familiar's Resurrection", 'Haste', false, 5],
        ['Raise Dead', 'Peaceful Rest', true, 8],
        ['Conductive Weapon', 'Ghostly Weapon', true, 5],
        ['Slow', 'Tortoise and the Hare', false, 6],
        // Campione a seme fisso 800 (estrazione descritta nel report), attesi letti dai bersagli Foundry.
        ['Illusory Disguise', 'Sand Form', true],
        ['Tempest Cloak', 'Celestial Brand', false],
        ['Embed Message', 'Illusory Shroud', true],
        ['Object Memory', 'Touch of the Void', false],
        ['Guiding Star', 'Gentle Landing', false],
        ['Detect Creator', 'Chromatic Armor', false],
        ['Vampiric Feast', 'Metal Reverberation', false],
        ["Bone Moth's Kiss", 'Stop Heart', false, 10],
        ['Magic Stone', 'Soothe', false],
        ['Claim Undead', "Ibex's Harvest", true],
        ['Clawsong', 'Stick On', true],
        ['Magic Stone', "King's Castle", false],
    ] as const)('bersaglio comune di %s e %s in entrambi gli ordini (%s)', (a, b, compatibili, rango: number = 9) => {
        for (const [first, second] of [[a, b], [b, a]]) {
            const q = combinato(first, rango);
            const lista = getOfferedSpells([spell(second)], q, { ...LISTA_COMPLETA, traditionFilter: 'all' });
            expect.soft(lista.includes(spell(second)), first).toBe(compatibili);
            const dopo = aggiungi(q, second);
            if (compatibili) {
                expect.soft(dopo.spellcasting!.preparedSlots![rango][0], first).toMatchObject({
                    spellId: spell(first).id, altSpellId: spell(second).id, combined: true,
                });
            } else expect.soft(dopo === q.character, first).toBe(true);
        }
    });

    it('due attacchi a distanza anche con bersaglio singolo opzionale, mai in mischia', () => {
        const q = combinato('Hydraulic Push', 4);
        const nomi = getOfferedSpells(getSpells(), q, LISTA_COMPLETA).map(s => s.name);
        expect(nomi).toContain('Blazing Bolt');
        expect(nomi).not.toContain('Shocking Grasp');
    });

    it('un contesto obsoleto non trasforma una combinazione in uno slot sdoppiato', () => {
        const q = combinato('Fear');
        const c = addBrowserSpellTo(q.character, spell('Force Barrage'), { ...q, slotMode: true, altMode: null });
        expect(c === q.character).toBe(true);
    });

    it.each([[undefined, 3], ['Fireball', 3], ['Fireball', 5], ['Mind Reading', 3]] as const)(
        'primo assente, di area o troppo alto (%s, slot %i)', (name, rank) => {
            const q = combinato(name, rank);
            expect.soft(getOfferedSpells(getSpells(), q, LISTA_COMPLETA)).toHaveLength(0);
            expect.soft(prepareAltSpellInSlot(q.character, rank, 0, spell('Fear').id, 1, true, getSecondSpellMode) === q.character).toBe(true);
            expect(aggiungi(q, 'Fear') === q.character).toBe(true);
    });

    it('Slot Sdoppiato: il secondo arriva fino al rango dello slot', () => {
        const base = mago();
        const sdoppiato = getFeats().find(f => f.id === 'split-slot')!;
        const con = { ...base, level: 20, feats: [...base.feats, { featId: sdoppiato.id, level: 6, source: 'class', slotType: 'class' }] } as Character;
        // si sdoppia solo uno slot sotto il rango più alto (la Q21 arriva al 3°)
        const q = query(prepareSpellInSlot(con, 2, 0, spell('Fear').id, 1), { browserSlotAlt: true, browserSlotRank: 2 });
        expect(getSpellBrowserState(q)).toMatchObject({ altMode: 'split', maxRank: 2 });
        expect(rangoMassimo(getOfferedSpells(getSpells(), q, LISTA_COMPLETA))).toBe(2);
    });

    it('Possibilità Miracolosa: il rango che concede lo slot designato', () => {
        const c = fixture('Q13-chierico-fonte-divina-L12');
        const cleric = recalculateCharacter({ ...c, level: 18, feats: [...c.feats, { featId: 'miraculous-possibility', level: 18, source: 'class', slotType: 'class' }] });
        const miracle = (rank: number, deityId?: string) => query(setMiraculousSlot({ ...cleric, deityId }, rank, 0),
            { browserMiraculous: true, browserSlotRank: rank });
        const q = miracle(3);
        expect(getSpellBrowserState(q).maxRank).toBe(1);
        expect(rangoMassimo(getOfferedSpells(getSpells(), q, LISTA_COMPLETA))).toBe(1);
        for (const traditionFilter of ['all', 'arcane']) {
            expect.soft(getOfferedSpells([spell('Fireball')], miracle(5), { ...LISTA_COMPLETA, traditionFilter })).toHaveLength(0);
        }
        expect(getOfferedSpells([spell('Fireball')], miracle(5, 'deity-sarenrae'))).toHaveLength(1);
        const raro = getSpells().find(s => s.rank === 1 && s.traditions.includes('divine') && s.rarity !== 'common' && !s.isRitual)!;
        const sc = q.character.spellcasting!;
        const noto = { ...q, character: { ...q.character, spellcasting: { ...sc, knownSpells: [raro.id] } } };
        expect.soft(getOfferedSpells([raro], q)).toHaveLength(0);
        expect(getOfferedSpells([raro], noto)).toHaveLength(1);
    });

    it('nei riti lo slot non conta: tutti i riti non unici', () => {
        const offerti = getOfferedSpells(getSpells(), query(mago(), { activeSubTab: 'rituals', browserSlotAlt: true, browserMiraculous: true }));
        expect(offerti).toContain(spell('Bacchanalia'));
        expect(offerti.every(s => s.isRitual && s.rarity !== 'unique')).toBe(true);
    });
});

describe('aggiunta ordinaria', () => {
    it('i riti restano separati anche con un rango disponibile', () => {
        const q = ordinaria(fixture('Q12-bardo-composizioni-L20'));
        expect.soft(getOfferedSpells([spell('Bacchanalia')], q)).toHaveLength(0);
        expect(aggiungi(q, 'Bacchanalia') === q.character).toBe(true);
    });

    it('Bardo 4: massimo 2 anche con filtro esplicito, poi il rango 5 si sblocca', () => {
        const q = ordinaria(fixture('QLV-04-bardo-L4'));
        expect.soft(rangoMassimo(getOfferedSpells(getSpells(), q))).toBe(2);
        expect.soft(getOfferedSpells(getSpells(), q, { ...LISTA_COMPLETA, rankFilter: 5 })).toHaveLength(0);
        expect.soft(aggiungi(q, 'Aberrant Form') === q.character).toBe(true);
        const sopra = ordinaria(recalculateCharacter({ ...q.character, level: 9 }));
        expect(getOfferedSpells([spell('Aberrant Form')], sopra)).toHaveLength(1);
        expect(aggiungi(sopra, 'Aberrant Form').spellcasting!.knownSpells).toContain(spell('Aberrant Form').id);
    });

    it('il Chierico multiclasse non concede i doni della divinità a sé o al Mago', () => {
        const c = fixture('DD1-guerriero-dedizione-chierico-L2');
        const sc = c.spellcasting!;
        const spellSlots = { 3: { max: 1, used: 0 }, 5: { max: 1, used: 0 } };
        const character: Character = { ...c, deityId: 'deity-sarenrae', spellcasting: { ...sc, spellSlots, archetypeEntries: [{
            archetype: 'Wizard', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared',
            keyAbility: 'int', proficiency: 'trained', spellSlots, knownSpells: [], cantrips: 2,
        }] } };
        const q = { ...ordinaria(character), browserTarget: 'archetype' as const, browserArchetypeSlug: 'wizard' };
        expect(getOfferedSpells([spell('Fireball')], q)).toHaveLength(1);
        expect.soft(getOfferedSpells([spell('Fireball')], ordinaria(character))).toHaveLength(0);
        const erastil = { ...character, deityId: 'deity-erastil' };
        expect.soft(getOfferedSpells([spell("Nature's Pathway")], { ...q, character: erastil })).toHaveLength(0);
        const divine = { ...q, browserArchetypeSlug: 'cleric', character: { ...character, spellcasting: {
            ...character.spellcasting!, archetypeEntry: { ...character.spellcasting!.archetypeEntries![0],
                archetype: 'Cleric', archetypeSlug: 'cleric', tradition: 'divine' as const },
        } } };
        expect(getOfferedSpells([spell('Fireball')], divine)).toHaveLength(0);
    });
});

describe('spellOffers: posti del repertorio', () => {
    const spontaneo = { spellcasting: { spellcastingType: 'spontaneous', spellSlots: { 2: { max: 3, used: 0 } }, heightenedSpells: [{ spellId: 'a', heightenedLevel: 2 }, { spellId: 'b', heightenedLevel: 3 }] } } as unknown as Character;

    it.each([
        ['il limite dei noti vince sugli slot', 2, { 2: 4 }, 4],
        ['senza limite contano gli slot', 2, {}, 3],
        ['rango senza slot né limite', 5, {}, 0],
    ])('%s', (_nome, rango, limiti, atteso) => {
        expect(getRankSpellLimit(spontaneo, rango as number, limiti as Record<number, number>)).toBe(atteso);
    });

    it('senza blocco incantesimi le voci aggiunte contano tutte, come per un preparato', () => {
        // il pannello di prima ripiegava su un blocco vuoto di tipo «prepared»
        expect(getEmptySpellCount({} as Character, 2, 4, 1, [{ id: 'a' }, { id: 'b' }])).toBe(1);
        expect(getRankSpellLimit({} as Character, 2, {})).toBe(0);
    });

    it('le caselle vuote tolgono i noti e le versioni potenziate del rango, mai sotto zero', () => {
        expect(getEmptySpellCount(spontaneo, 2, 4, 1, [{ id: 'a' }, { id: 'b' }])).toBe(2);
        expect(getEmptySpellCount(spontaneo, 2, 2, 5)).toBe(0);
    });
});
