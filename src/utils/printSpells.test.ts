import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ArchetypeSpellcastingEntry, Character, EquippedItem } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { getGear } from '../data';
import { getSpellcastingStats } from './spellStats';
import { getSpellsKnownLimits, getValidKnownSpellIds, getCantripsKnownLimit, getItemUsesDisplay } from './spellListData';
import { getSpellPrintData } from './printSpells';

/**
 * Dati di stampa degli incantesimi (L2b). I valori attesi sono scritti a mano con la regola (CD = 10 + caratteristica + competenza,
 * attacco = caratteristica + competenza, competenza = livello + 2/4/6/8) e sono gli stessi numeri che mostra la tab Incantesimi:
 * il pannello e la stampa usano le stesse funzioni (spellStats, spellListData), quindi qui si confrontano anche i due percorsi.
 */
const base = (classId: string | undefined, level: number, scores: Partial<Character['abilityScores']>, over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: classId ?? '',
    level,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores },
    ...over,
});

const sc = (over: Partial<NonNullable<Character['spellcasting']>>): NonNullable<Character['spellcasting']> => ({
    tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
    spellSlots: {}, knownSpells: [], ...over,
});

// `knownSpells`, firma, potenziati e voci di dedica salvano l'`_id` Foundry (LoadedSpell.id); preparati, focus e innati accettano anche lo slug
const ID = {
    light: 'WBmvzNDfpwka3qT4', shield: 'TVKNbcgTee19PXZR', electricArc: 'kBhaPuzLUSwS6vVf', bless: 'XSujb7EsSwKl19Uu',
    heal: 'rfZpqmj0AIIdkVIs', spiritualWeapon: 'Fq9yCbqI2RDt6Orw', fear: '4koZzrnMXhhosn0D', forceBarrage: 'gKKqvLohtrSJj3BM',
    fireball: 'sxQZ6yqTn0czJxVd', mysticArmor: 'aAbfKn8maGjJjk2W',
};

const names = (refs: Array<{ spell: { name: string } }>) => refs.map(r => r.spell.name);

describe('getSpellPrintData: chierico preparato (divino) con focus', () => {
    // Chierico L5, Sag 16 (+3), addestrato: competenza 5+2=7, attacco +10, CD 20
    const cleric = base(getClassIdByName('Cleric'), 5, { wis: 16 }, {
        spellcasting: sc({
            spellSlots: { 1: { max: 3, used: 1 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 2 } },
            knownSpells: [ID.light, ID.shield, ID.bless, ID.heal, ID.spiritualWeapon],
            preparedSlots: { 1: [{ spellId: 'bless' }, { spellId: 'heal', expended: true }], 2: [{ spellId: 'spiritual-weapon' }] },
            focusPool: { current: 1, max: 2 },
            focusSpells: ['dazzling-flash'],
        }),
    });
    const data = getSpellPrintData(cleric);

    it('una voce di classe con tradizione, tipo, attacco e CD', () => {
        expect(data.entries).toHaveLength(1);
        const e = data.entries[0];
        expect(e.kind).toBe('class');
        expect(e.tradition).toBe('divine');
        expect(e.spellcastingType).toBe('prepared');
        expect(e.keyAbility).toBe('wis');
        expect(e.stats.keyMod).toBe(3);
        expect(e.stats.spellAttack).toBe(10);
        expect(e.stats.spellDC).toBe(20);
        // stessi numeri dell'intestazione del pannello
        expect(e.stats).toEqual(getSpellcastingStats(cleric));
    });

    it('trucchetti noti con il limite del pannello', () => {
        const e = data.entries[0];
        expect(names(e.cantrips.spells).sort()).toEqual(['Light', 'Shield']);
        expect(e.cantrips.limit).toBe(getCantripsKnownLimit(cleric));
        expect(e.cantrips.limit).toBe(5); // Chierico: 5 trucchetti noti
    });

    it('slot per rango 1-3 con max/usati/disponibili', () => {
        const [r1, r2, r3] = data.entries[0].ranks;
        expect([r1.rank, r1.slotsMax, r1.slotsUsed, r1.slotsAvailable]).toEqual([1, 3, 1, 2]);
        expect([r2.rank, r2.slotsMax, r2.slotsUsed, r2.slotsAvailable]).toEqual([2, 3, 0, 3]);
        expect([r3.rank, r3.slotsMax, r3.slotsUsed, r3.slotsAvailable]).toEqual([3, 2, 2, 0]);
    });

    it('slot preparati: uno per slot, esaurito, vuoto, riempiti col rango dello slot', () => {
        const [r1, r2, r3] = data.entries[0].ranks;
        expect(r1.preparedSlots).toHaveLength(3);
        expect(r1.preparedSlots![0].spell?.spell.name).toBe('Bless');
        expect(r1.preparedSlots![0].spell?.rank).toBe(1);
        expect(r1.preparedSlots![1].spell?.spell.name).toBe('Heal');
        expect(r1.preparedSlots![1].expended).toBe(true);
        expect(r1.preparedSlots![2].spell).toBeUndefined(); // slot senza incantesimo
        expect(r2.preparedSlots!.map(s => s.spell?.spell.name)).toEqual(['Spiritual Weapon', undefined, undefined]);
        expect(r3.preparedSlots!.every(s => !s.spell)).toBe(true);
        expect(r1.spells).toEqual([]); // i preparati non hanno elenco «noti per rango»
    });

    it('focus: punti e incantesimi con i numeri del pannello', () => {
        expect(data.focus.pool).toEqual({ current: 1, max: 2 });
        expect(names(data.focus.spells.map(spell => ({ spell })))).toContain('Dazzling Flash');
        expect(data.focus.groups.length).toBeGreaterThan(0);
        expect(data.focus.groups[0].stats.spellDC).toBe(20);
        expect(data.focus.groups[0].stats.spellAttack).toBe(10);
    });

    it('niente innati, oggetti o rituali', () => {
        expect(data.innate.rows).toEqual([]);
        expect(data.itemSpells).toEqual([]);
        expect(data.rituals).toEqual([]);
        expect(data.hasContent).toBe(true);
    });
});

describe('getSpellPrintData: stregone spontaneo con incantesimi potenziati', () => {
    // Stregone L5, Car 18 (+4), addestrato: competenza 7, attacco +11, CD 21
    const sorcerer = base(getClassIdByName('Sorcerer'), 5, { cha: 18 }, {
        spellcasting: sc({
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 1 }, 3: { max: 2, used: 0 } },
            knownSpells: [ID.electricArc, ID.shield, ID.forceBarrage, ID.fear, ID.fireball],
            signatureSpells: [ID.forceBarrage],
            heightenedSpells: [{ spellId: ID.fear, heightenedLevel: 2 }],
        }),
    });
    const data = getSpellPrintData(sorcerer);
    const e = data.entries[0];

    it('attacco e CD', () => {
        expect(e.spellcastingType).toBe('spontaneous');
        expect(e.tradition).toBe('arcane');
        expect(e.stats.spellAttack).toBe(11);
        expect(e.stats.spellDC).toBe(21);
    });

    it('trucchetti e incantesimi per rango (noti + potenziati a quel rango)', () => {
        expect(names(e.cantrips.spells).sort()).toEqual(['Electric Arc', 'Shield']);
        const [r1, r2, r3] = e.ranks;
        expect(names(r1.spells).sort()).toEqual(['Fear', 'Force Barrage']);
        // rango 2: Force Barrage (firma) e Fear (versione potenziata scelta) compaiono potenziati
        expect(names(r2.spells).sort()).toEqual(['Fear', 'Force Barrage']);
        expect(r2.spells.every(s => s.heightened && s.rank === 2 && s.baseRank === 1)).toBe(true);
        expect(r2.spells.find(s => s.spell.name === 'Force Barrage')?.signature).toBe(true);
        expect(names(r3.spells).sort()).toEqual(['Fireball', 'Force Barrage']); // Force Barrage firma: anche al rango 3
        expect([r2.slotsMax, r2.slotsUsed, r2.slotsAvailable]).toEqual([3, 1, 2]);
    });

    it('i limiti del repertorio sono quelli del pannello', () => {
        // numero a mano: 3 slot di rango 1 (uno incantesimo per slot) + 1 scelta libera al posto dell'incantesimo di lignaggio, che qui manca
        expect(e.ranks[0].knownLimit).toBe(4);
        // e coincide con la funzione del pannello
        expect(e.ranks[0].knownLimit).toBe(getSpellsKnownLimits(sorcerer, getSpells())[1]);
        expect(e.ranks.every(r => r.preparedSlots === undefined)).toBe(true);
    });

    it('gli incantesimi noti validi sono quelli del pannello', () => {
        expect(getValidKnownSpellIds(sorcerer, getSpells())).toHaveLength(5);
    });
});

describe('getSpellPrintData: guerriero con Dedica da Mago e incantesimi innati', () => {
    // Dedica Mago: Int 14 (+2), addestrato, L6: competenza 8, attacco +10, CD 20. Innati: Car 12 (+1), addestrato: attacco +9, CD 19
    const entry: ArchetypeSpellcastingEntry = {
        archetype: 'Wizard', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int',
        proficiency: 'trained', spellSlots: { 1: { max: 2, used: 1 }, 2: { max: 1, used: 0 } },
        knownSpells: [ID.shield, ID.forceBarrage, ID.mysticArmor], cantrips: 2, spellRanks: { [ID.forceBarrage]: 2 },
    };
    const fighter = base(getClassIdByName('Fighter'), 6, { int: 14, cha: 12 }, {
        spellcasting: sc({
            tradition: 'arcane', keyAbility: 'int', archetypeEntry: entry,
            innateSpells: [
                { spellId: 'light', uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane' },
                { spellId: 'darkness', uses: 0, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane' },
            ],
        }),
    });
    const data = getSpellPrintData(fighter);

    it('nessuna voce di classe, una voce di dedica con i suoi numeri', () => {
        expect(data.entries).toHaveLength(1);
        const e = data.entries[0];
        expect(e.kind).toBe('archetype');
        expect(e.id).toBe('wizard');
        expect(e.archetype).toBe('Wizard');
        expect([e.stats.keyMod, e.stats.spellAttack, e.stats.spellDC]).toEqual([2, 10, 20]);
        expect(e.stats).toEqual(getSpellcastingStats(fighter, { kind: 'archetype', entry }));
    });

    it('trucchetti, slot e incantesimi piazzati per rango', () => {
        const e = data.entries[0];
        expect(e.cantrips.limit).toBe(2);
        expect(names(e.cantrips.spells)).toEqual(['Shield']);
        const [r1, r2] = e.ranks;
        expect([r1.slotsMax, r1.slotsUsed, r1.slotsAvailable]).toEqual([2, 1, 1]);
        expect(names(r1.spells)).toEqual(['Mystic Armor']);
        expect(names(r2.spells)).toEqual(['Force Barrage']); // piazzato al rango 2
        expect(r2.spells[0].heightened).toBe(true);
    });

    it('innati: righe con usi e i numeri di attacco e CD', () => {
        expect(data.innate.rows.map(r => [r.spell.name, r.rank, r.displayUses, r.displayMax, r.isUnlimited])).toEqual([
            ['Light', 0, 1, 1, true], // trucchetto: illimitato
            ['Darkness', 2, 0, 1, false],
        ]);
        // la voce di dedica usa Int, gli innati Car: i numeri innati non coincidono col blocco, quindi c'è la riga di intestazione
        expect(data.innate.headerStats).toBeUndefined();
        expect(data.innate.strips).toHaveLength(1);
        const st = data.innate.strips[0].stats;
        expect([st.keyAbility, st.spellAttack, st.spellDC]).toEqual(['cha', 9, 19]);
    });
});

describe('getSpellPrintData: firma, Musa e Faceless Trickster del Bardo', () => {
    // Bardo L8, Car 18 (+4), addestrato: competenza 10, attacco +14, CD 24
    const bard = base(getClassIdByName('Bard'), 8, { cha: 18 }, {
        classSpecializationId: 'muse_maestro', // Musa del Maestro: Soothe
        feats: [{ featId: 'faceless-trickster', level: 8, source: 'class' }],
        spellcasting: sc({
            tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 2, used: 0 } },
            knownSpells: [ID.fear],
        }),
    });
    const e = getSpellPrintData(bard).entries[0];
    const all = e.ranks.flatMap(r => r.spells);

    it('la Musa aggiunge il suo incantesimo al repertorio senza segnarlo come firma', () => {
        const soothe = e.ranks[0].spells.find(s => s.spell.name === 'Soothe');
        expect(soothe).toBeDefined();
        expect(soothe?.signature).toBe(false);
    });

    it('Pest Form e Animal Form del Faceless Trickster sono firma anche se non in signatureSpells', () => {
        expect(bard.spellcasting?.signatureSpells ?? []).toEqual([]);
        const pest = all.filter(s => s.spell.name === 'Pest Form');
        const animal = all.filter(s => s.spell.name === 'Animal Form');
        expect(pest.length).toBeGreaterThan(0);
        expect(animal.length).toBeGreaterThan(0);
        expect([...pest, ...animal].every(s => s.signature === true)).toBe(true);
        // Fear (scelto, non firma) resta non firma
        expect(all.find(s => s.spell.name === 'Fear')?.signature).toBe(false);
    });

    it('senza il talento le due forme non compaiono', () => {
        const without = getSpellPrintData({ ...bard, feats: [] }).entries[0].ranks.flatMap(r => r.spells);
        expect(without.some(s => s.spell.name === 'Pest Form')).toBe(false);
    });
});

describe('getSpellPrintData: dedica e apparizione', () => {
    const mk = (slug: string, spells: string[]): ArchetypeSpellcastingEntry => ({
        archetype: slug, archetypeSlug: slug, tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha',
        proficiency: 'trained', spellSlots: { 1: { max: 1, used: 0 } }, knownSpells: spells, cantrips: 1,
    });
    const dedication = mk('bard', [ID.fear]);
    const apparition = { ...mk('apparition', [ID.fear]), readOnly: true };
    const ch = base(getClassIdByName('Fighter'), 4, { cha: 14 }, {
        spellcasting: sc({ tradition: 'occult', keyAbility: 'cha', signatureSpells: [ID.fear], archetypeEntry: dedication, apparitionEntry: apparition }),
    });
    const data = getSpellPrintData(ch);

    it('la voce di apparizione ha kind apparition, quella di dedica archetype', () => {
        expect(data.entries.map(e => [e.id, e.kind])).toEqual([['bard', 'archetype'], ['apparition', 'apparition']]);
    });

    it('le righe delle voci non portano la firma (il pannello non la mostra lì)', () => {
        for (const e of data.entries) {
            expect(e.ranks[0].spells.map(s => s.spell.name)).toEqual(['Fear']);
            expect(e.ranks[0].spells.every(s => !s.signature)).toBe(true);
        }
    });
});

describe('getSpellPrintData: Mago con secondo incantesimo salvato', () => {
    // Mago L5: Split Slot è dal livello 6, quindi un altSpellId salvato non conta (come nel pannello)
    const wizard = (level: number, feats: Character['feats']) => base(getClassIdByName('Wizard'), level, { int: 18 }, {
        feats,
        spellcasting: sc({
            tradition: 'arcane', keyAbility: 'int',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
            knownSpells: [ID.shield, ID.forceBarrage, ID.mysticArmor],
            preparedSlots: { 1: [{ spellId: ID.forceBarrage, altSpellId: ID.mysticArmor }] },
        }),
    });
    const slotOf = (c: Character) => getSpellPrintData(c).entries[0].ranks[0].preparedSlots![0];

    it('senza Split Slot (o sopra il suo livello) nessun altSpell in stampa', () => {
        expect(slotOf(wizard(5, [])).spell?.spell.name).toBe('Force Barrage');
        expect(slotOf(wizard(5, [])).altSpell).toBeUndefined();
        // talento scelto a livello 6 ma PG a livello 5: non attivo
        expect(slotOf(wizard(5, [{ featId: 'split-slot', level: 6, source: 'class' }])).altSpell).toBeUndefined();
    });

    it('con Split Slot attivo (rango sotto il massimo) l\'altSpell compare', () => {
        const alt = slotOf(wizard(6, [{ featId: 'split-slot', level: 6, source: 'class' }])).altSpell;
        expect(alt?.spell.name).toBe('Mystic Armor');
    });
});

describe('getSpellPrintData: innati, oggetti e rituali', () => {
    it('investigatore non incantatore con innati di Esoterica (Int): riga propria con i numeri Int', () => {
        // Investigatore L5, Int 18 (+4), Car 10: competenza 5+2=7, attacco +11, CD 21
        const inv = base(getClassIdByName('Investigator'), 5, { int: 18 }, {
            spellcasting: sc({
                tradition: 'occult', keyAbility: 'int',
                innateSpells: [{ spellId: 'light', uses: 1, maxUses: 1, source: 'Esoterica Initiate', sourceType: 'feat', tradition: 'occult', keyAbility: 'int' }],
            }),
        });
        const d = getSpellPrintData(inv);
        expect(d.innate.ownStrips).toHaveLength(1);
        expect(d.innate.ownStrips[0].tradition).toBe('occult');
        expect(d.innate.ownStrips[0].source).toBe('Esoterica Initiate');
        const st = d.innate.ownStrips[0].stats;
        expect([st.keyAbility, st.keyMod, st.spellAttack, st.spellDC]).toEqual(['int', 4, 11, 21]);
    });

    it('un innato di oggetto (itemGrantKey) non è mai illimitato per rango, nemmeno se trucchetto', () => {
        const ch = base(getClassIdByName('Fighter'), 3, { cha: 10 }, {
            spellcasting: sc({
                tradition: 'arcane', keyAbility: 'cha',
                innateSpells: [{ spellId: 'light', uses: 1, maxUses: 1, source: 'Anello', sourceType: 'item', tradition: 'arcane', itemGrantKey: 'ring:1' }],
            }),
        });
        const row = getSpellPrintData(ch).innate.rows[0];
        expect(row.itemGrantKey).toBe('ring:1');
        expect([row.isUnlimited, row.displayUses, row.displayMax]).toEqual([false, 1, 1]);
    });

    it('oggetto con usi giornalieri: usi rimasti e massimo; senza massimo è illimitato', () => {
        const att = getGear().find(i => i.name === 'Gate Attenuator')!;
        const ch = base(getClassIdByName('Fighter'), 3, {}, {
            equipment: [{ id: att.id, name: att.name, bulk: 0, invested: true, spellGrant: { selectedChoice: 'air' } } as unknown as EquippedItem],
        });
        const [row] = getSpellPrintData(ch).itemSpells;
        expect([row.maxCasts, row.left, row.isUnlimited]).toEqual([1, 1, false]);
        expect(getItemUsesDisplay({ castsLeft: 5, maxCasts: 999 })).toEqual({ isUnlimited: true, left: 5 });
        expect(getItemUsesDisplay({})).toEqual({ isUnlimited: true, left: 999 });
        expect(getItemUsesDisplay({ castsLeft: 0, maxCasts: 1 })).toEqual({ isUnlimited: false, left: 0 });
    });

    it('rituali: compaiono in elenco e fanno contenuto', () => {
        const ritual = getSpells().find(s => s.ritualInfo);
        expect(ritual).toBeDefined();
        const ch = base(getClassIdByName('Fighter'), 3, {}, { spellcasting: sc({ rituals: [ritual!.id] }) });
        const d = getSpellPrintData(ch);
        expect(d.rituals.map(r => r.id)).toEqual([ritual!.id]);
        expect(d.hasContent).toBe(true);
    });
});

describe('getSpellPrintData: personaggio senza incantesimi', () => {
    it('nessun contenuto', () => {
        const d = getSpellPrintData(base(getClassIdByName('Fighter'), 3, {}));
        expect(d.entries).toEqual([]);
        expect(d.focus.groups).toEqual([]);
        expect(d.hasContent).toBe(false);
    });
});
