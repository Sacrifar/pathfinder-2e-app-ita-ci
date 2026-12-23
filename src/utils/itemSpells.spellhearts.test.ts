/**
 * Cuori incantati e altri incantesimi degli oggetti (fix-oggetti-incantesimi): cosa vede il giocatore tra gli incantesimi dagli oggetti,
 * quando valgono (applicati a un'armatura indossata o a un'arma impugnata), con quali usi e quali numeri.
 * Le attese sui cuori sono scritte a mano dal testo degli oggetti, non rifatte con il lettore.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getAllSpellGrantingItems, getSpellGrantingItem } from '../data/spellGrantingItems';
import { migrateCharacter } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getAffix, getAffixHosts, setSpellheartAffix } from './spellheartAffix';
import { getItemRowStats } from './spellPanelStats';
import { getSpellcastingStats } from './spellStats';
import { getSuggestedEffects } from './effectSuggestions';
import { getSummonItemSources, getSummonSpellSources } from './summonSources';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const wielded = (name: string, extra: Partial<EquippedItem> = {}) => item(name, { wielded: { hands: 1 }, ...extra });
const on = (name: string, host: string) => item(name, { affixedTo: `i-${host}` });

const build = (className: string, level: number, equipment: EquippedItem[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment, ...extra } as Character));
const wizard = (equipment: EquippedItem[], level = 15, extra: Partial<Character> = {}) => build('Wizard', level, equipment, extra);
const withHeart = (name: string, level = 15) => wizard([wielded('Longsword'), on(name, 'Longsword')], level);

/** [incantesimo, rango, frequenza] di ogni riga */
const rows = (c: Character) => getItemGrantedSpellEntries(c).map(e => [getSpellById(e.spellId)?.name, e.rank, e.frequency]);
const entry = (c: Character, spell: string) => getItemGrantedSpellEntries(c).find(e => getSpellById(e.spellId)?.name === spell)!;
const spend = (c: Character, spell: string) => spendItemGrantedSpell(c, entry(c, spell).castItemKey!, entry(c, spell).spellId);

describe('cuori incantati: gli incantesimi di ognuno', () => {
    it('Bobina a Scossa (Maggiore): trucchetto a volontà, Fulmine di 4° e Attirare il Fulmine una volta al giorno', () => {
        expect(rows(withHeart('Jolt Coil (Major)'))).toEqual([['Electric Arc', 0, 'unlimited'], ['Lightning Bolt', 4, 'daily'], ['Draw the Lightning', expect.any(Number), 'daily']]);
    });

    it('Campanella Allegra (Maggiore): due a volontà (anche uno che non è un trucchetto) e due al giorno', () => {
        expect(rows(withHeart('Cheery Chime (Major)')).map(r => [r[0], r[2]])).toEqual([
            ['Infectious Enthusiasm', 'unlimited'], ['Laughing Fit', 'unlimited'], ['Roaring Applause', 'daily'], ['Zealous Conviction', 'daily'],
        ]);
        expect(entry(withHeart('Cheery Chime (Major)'), 'Roaring Applause').rank).toBe(6);
    });

    it('Punta Saurica, Sfera d\'Argilla: il trucchetto e le forme di cui si parlava', () => {
        expect(rows(withHeart('Saurian Spike'))).toEqual([['Gouging Claw', 0, 'unlimited'], ['Dinosaur Form', 4, 'daily']]);
        expect(rows(withHeart('Clay Sphere (Major)')).map(r => r[0])).toEqual(['Gouging Claw', 'Cursed Metamorphosis', 'Plant Form']);
    });

    it('i nomi scritti in chiaro nel testo si leggono lo stesso', () => {
        expect(rows(withHeart('Energizing Vial (Greater)')).map(r => r[0])).toEqual(['Live Wire', 'Lightning Lasso']);
        expect(rows(withHeart("Jester's Bell (Major)")).map(r => r[0])).toContain('Blistering Invective');
    });

    it('Campana del Giullare (Maggiore) ripete l\'incantesimo del superiore a un rango più alto: vale quello', () => {
        expect(entry(withHeart("Jester's Bell (Major)"), 'Blistering Invective').rank).toBe(4);
        expect(rows(withHeart("Jester's Bell (Major)")).map(r => r[0])).toEqual(['Daze', 'Laughing Fit', 'Blistering Invective', 'Confusion']);
    });

    it('ogni attivazione «Cast a Spell» di ogni cuore dà il suo incantesimo', () => {
        const hearts = getGear().filter(g => g.traits.includes('spellheart'));
        expect(hearts.length).toBeGreaterThanOrEqual(122);
        const problems: string[] = [];
        for (const heart of hearts) {
            // contata sul testo, senza il lettore
            const activations = (heart.rawDescription!.match(/<strong>\s*Activate\s*<\/strong>\s*Cast a Spell/gi) ?? []).length;
            const choice = getSpellGrantingItem(heart.id)?.choices[0];
            const ids = choice ? [choice.spellId!, ...(choice.extraSpellIds ?? [])] : [];
            const covered = new Set(ids.map(id => choice!.spellUses?.[id]?.useKey ?? id)).size;
            if (activations === 0 || covered !== activations) problems.push(`${heart.name}: ${activations} attivazioni, ${covered} lette`);
        }
        // l'unico che ripete un incantesimo (test qui sopra): due attivazioni, una riga
        expect(problems).toEqual(["Jester's Bell (Major): 5 attivazioni, 4 lette"]);
    });

    it('il registro li elenca tutti una volta sola', () => {
        const ids = getAllSpellGrantingItems().map(d => d.id);
        expect(ids.length).toBe(new Set(ids).size);
    });
});

describe('cuori incantati: applicati a un\'armatura o a un\'arma', () => {
    it('senza essere applicato non dà niente', () => {
        expect(rows(wizard([wielded('Longsword'), item('Flaming Star')]))).toEqual([]);
    });

    it('su un\'arma impugnata vale; riposta in un contenitore o non impugnata no', () => {
        expect(rows(withHeart('Flaming Star'))).toEqual([['Ignition', 0, 'unlimited']]);
        for (const sword of [item('Longsword'), wielded('Longsword', { containerId: 'i-Backpack' })]) {
            const c = wizard([sword, on('Flaming Star', 'Longsword')]);
            expect(rows(c)).toEqual([]);
            expect(getAffix(c, c.equipment[1]).status).toBe('host-idle');
        }
    });

    it('su un\'armatura vale solo se è quella indossata', () => {
        const gear = () => [item('Leather Armor'), on('Flaming Star', 'Leather Armor')];
        expect(rows(wizard(gear()))).toEqual([]);
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        expect(rows(wizard(gear(), 15, { equippedArmor: leather.id, equippedArmorInstanceId: 'i-Leather Armor' }))).toHaveLength(1);
    });

    it('un ospite venduto o perso: il cuore non è più applicato', () => {
        const c = wizard([on('Flaming Star', 'Longsword')]);
        expect(rows(c)).toEqual([]);
        expect(getAffix(c, c.equipment[0]).status).toBe('not-affixed');
    });

    it('un solo cuore per oggetto: applicarne un secondo stacca il primo', () => {
        const c = wizard([wielded('Longsword'), on('Flaming Star', 'Longsword'), item('Jolt Coil')]);
        expect(getAffixHosts(c, c.equipment[2])[0].takenBy).toBe('i-Flaming Star');
        const next = setSpellheartAffix(c, 'i-Jolt Coil', 'i-Longsword');
        expect(next.equipment.map(e => e.affixedTo)).toEqual([undefined, undefined, 'i-Longsword']);
        expect(setSpellheartAffix(next, 'i-Jolt Coil', undefined).equipment[2].affixedTo).toBeUndefined();
        // due legami allo stesso oggetto (scheda importata): ne vale uno
        const both = wizard([wielded('Longsword'), on('Flaming Star', 'Longsword'), on('Jolt Coil', 'Longsword')]);
        expect(new Set(getItemGrantedSpellEntries(both).map(e => e.itemName))).toEqual(new Set(['Flaming Star']));
    });

    it('armatura di metallo o non di metallo secondo il cuore', () => {
        const c = wizard([item('Full Plate'), item('Leather Armor'), wielded('Longsword'), item('Five-Feather Wreath'), item('Thorn Triad'), item('Flaming Star'), item('Steel Shield')]);
        const hosts = (i: number) => getAffixHosts(c, c.equipment[i]).map(h => h.name);
        expect(hosts(3)).toEqual(['Full Plate', 'Longsword']);
        expect(hosts(4)).toEqual(['Leather Armor', 'Longsword']);
        expect(hosts(5)).toEqual(['Full Plate', 'Leather Armor', 'Longsword']);
    });

    it('il legame resta dopo aver riletto la scheda salvata', () => {
        const c = withHeart('Flaming Star');
        expect(migrateCharacter(JSON.parse(JSON.stringify(c))).equipment[1].affixedTo).toBe('i-Longsword');
    });

    it('chi non ha un privilegio da incantatore vede la riga ma non può lanciare', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 9, equipment: [wielded('Longsword'), on('Flaming Star', 'Longsword')] } as Character);
        expect(getItemGrantedSpellEntries(c)[0].access?.canCast).toBe(false);
    });
});

describe('cuori incantati: usi e numeri', () => {
    it('il trucchetto non si consuma, gli altri sì (ognuno il suo) e tornano con il riposo', () => {
        let c = withHeart('Jolt Coil (Major)');
        expect(spend(c, 'Electric Arc')).toBe(c);
        c = spend(c, 'Lightning Bolt');
        expect([entry(c, 'Lightning Bolt').castsLeft, entry(c, 'Draw the Lightning').castsLeft]).toEqual([0, 1]);
        expect(entry(resetItemGrantedSpellsOnRest(c), 'Lightning Bolt').castsLeft).toBe(1);
    });

    it('«X oppure Y» (Perfect Droplet superiore): un uso in comune', () => {
        let c = withHeart('Perfect Droplet (Greater)');
        expect(rows(c).map(r => r[0])).toEqual(['Spout', 'Aqueous Orb', 'Feet to Fins']);
        c = spend(c, 'Feet to Fins');
        expect([entry(c, 'Aqueous Orb').castsLeft, entry(c, 'Feet to Fins').castsLeft]).toEqual([0, 0]);
        expect(spend(c, 'Aqueous Orb')).toBe(c);
    });

    it('numeri stampati; sul trucchetto valgono i tuoi se più alti', () => {
        const c = withHeart('Flaming Star', 15);
        const own = getSpellcastingStats(c);
        expect(own.spellDC).toBeGreaterThan(17);
        const stats = (character: Character, spell: string) => {
            const e = entry(character, spell);
            const s = getItemRowStats(character, e.itemId, e.spellId)!;
            return [s.attack, s.dc];
        };
        expect(stats(c, 'Ignition')).toEqual([own.spellAttack, own.spellDC]);
        // non il trucchetto: i numeri dell'oggetto anche se i tuoi sono più alti
        expect(stats(withHeart('Jolt Coil (Major)', 17), 'Lightning Bolt')[1]).toBe(29);
        // al 1° livello i numeri dell'oggetto sono più alti dei tuoi
        expect(stats(withHeart('Flaming Star', 1), 'Ignition')).toEqual([7, 17]);
        // solo l'attacco stampato (Cerebral Barbell): la CD è la tua
        const low = withHeart('Saurian Spike', 7);
        expect(stats(low, 'Dinosaur Form')).toEqual([15, getSpellcastingStats(low).spellDC]);
    });
});

describe('gli altri incantesimi degli oggetti che lanciano una forma', () => {
    const fighter = (equipment: EquippedItem[], level = 12) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, equipment } as Character);

    it('Sacco di Gatti: Evoca Animale di 3°, con un uso suo; la forma limitata resta della sola forma', () => {
        let c = fighter([item('Bag of Cats')]);
        expect(rows(c)).toEqual([['Animal Form', 3, 'daily'], ['Summon Animal', 3, 'daily']]);
        expect(entry(c, 'Summon Animal').form).toBeUndefined();
        c = spend(c, 'Summon Animal');
        expect([entry(c, 'Summon Animal').castsLeft, entry(c, 'Animal Form').castsLeft]).toEqual([0, 1]);
        // l'evocazione è offerta come fonte dell'oggetto (solo il leopardo), non come Evoca Animale libero
        expect(getSummonSpellSources(c)).toEqual([]);
        expect(getSummonItemSources(c).map(s => [s.sourceId, s.castRank, s.creatures?.map(x => x.creatureId)])).toEqual([['bag-of-cats', 3, ['leopard']]]);
    });

    it('frammento e bulbo: anche l\'evocazione dello stesso rango, e usarla consuma l\'oggetto', () => {
        const c = fighter([item('Elemental Fragment (Greater)', { spellGrant: { selectedChoice: 'water' }, quantity: 2 } as Partial<EquippedItem>)]);
        expect(rows(c).map(r => [r[0], r[1]])).toEqual([['Elemental Form', 6], ['Summon Elemental', 6]]);
        expect(entry(c, 'Summon Elemental').form).toBeUndefined();
        expect(spend(c, 'Summon Elemental').equipment[0].quantity).toBe(1);
        expect(rows(fighter([item('Spirit Bulb')])).map(r => [r[0], r[1]])).toEqual([['Plant Form', 5], ['Summon Plant or Fungus', 5]]);
    });

    it('Lacrima Curiosa: tre incantesimi, un solo uso al giorno', () => {
        let c = fighter([item('Curious Teardrop', { invested: true })]);
        expect(rows(c).map(r => [r[0], r[1]])).toEqual([['Elemental Form', 7], ['Curse of Lost Time', 3], ['Ferrous Form', 8]]);
        c = spend(c, 'Ferrous Form');
        expect(getItemGrantedSpellEntries(c).map(e => e.castsLeft)).toEqual([0, 0, 0]);
    });

    it('Apertura Alare del Wyrm: Ali di Drago in tutte le versioni, con un uso diverso dalla Forma; l\'effetto è suggerito', () => {
        expect(rows(fighter([item("Wyrm's Wingspan", { invested: true })])).map(r => [r[0], r[1]])).toEqual([['Dragon Wings', 5]]);
        let c = fighter([item("Wyrm's Wingspan (Greater)", { invested: true })], 13);
        expect(rows(c).map(r => [r[0], r[1]])).toEqual([['Dragon Form', 6], ['Dragon Wings', 5]]);
        c = spend(c, 'Dragon Wings');
        expect([entry(c, 'Dragon Wings').castsLeft, entry(c, 'Dragon Form').castsLeft]).toEqual([0, 1]);
        expect(getSuggestedEffects(c).map(s => s.def.name)).toContain('Dragon Wings');
    });

    it('Mantello del Pipistrello: le ali sono un effetto suggerito, anche da quello superiore', () => {
        for (const name of ['Cloak of the Bat', 'Cloak of the Bat (Greater)']) {
            const found = getSuggestedEffects(fighter([item(name, { invested: true })])).find(s => s.def.name === 'Cloak of the Bat');
            expect(found?.def.rules, name).toEqual([{ key: 'BaseSpeed', selector: 'fly', value: 30 }]);
        }
    });

    it('oggetti che prestano un incantesimo e ne lanciano un altro: il secondo è solo una riga, con i suoi usi', () => {
        const caster = wizard([item("Messenger's Ring (Greater)", { invested: true })]);
        expect(rows(caster).map(r => [r[0], r[2]])).toEqual([['Message', 'unlimited'], ['Animal Messenger', 'daily'], ['Sending', 'hour']]);
        const known = (caster.spellcasting?.knownSpells ?? []).map(id => getSpellById(id)?.name);
        expect(known).toContain('Message');
        expect(known).not.toContain('Animal Messenger');
        expect(known).not.toContain('Sending');
        // fix-investiti-2: Leggere l'Aura è il potere risonante («The resonant power allows you to cast the Read Aura cantrip»): solo con la pietra in un Trovastrada
        expect(rows(fighter([item('Aeon Stone (Pale Lavender Ellipsoid)', { invested: true })])).map(r => [r[0], r[1]])).toEqual([['Dispel Magic', 6]]);
        const wayfinder = item('Wayfinder', { invested: true, instanceId: 'wf' });
        // (la Luce del Trovastrada è del Trovastrada: il suo rango lo decide un altro lotto)
        expect(rows(fighter([item('Aeon Stone (Pale Lavender Ellipsoid)', { invested: true, affixedTo: 'wf' }), wayfinder])).filter(r => r[0] !== 'Light').map(r => [r[0], r[1]]))
            .toEqual([['Read Aura', 0], ['Dispel Magic', 6]]);
        expect(rows(fighter([item('Passage Charm', { invested: true })])).map(r => [r[0], r[1]])).toEqual([['Darkness', 2], ['Wall of Stone', 5]]);
        expect(rows(fighter([item('Pendant of the Occult (Greater)', { invested: true })])).map(r => r[0])).toEqual(['Guidance', 'Dream Message']);
    });

    it('Lama Dorata di Mzali: Cecità di 7° con la CD dell\'arma, con un uso suo', () => {
        const c = fighter([item('Golden Blade of Mzali')]);
        expect(rows(c).map(r => [r[0], r[1]])).toEqual([['Elemental Form', 7], ['Blindness', 7]]);
        const blindness = entry(c, 'Blindness');
        expect(getItemRowStats(c, blindness.itemId, blindness.spellId)?.dc).toBe(34);
        expect(getItemRowStats(c, blindness.itemId, entry(c, 'Elemental Form').spellId)).toBeUndefined();
    });

    it('Sigillo del Signore delle Bestie: la creatura evocata dipende da dove è applicato', () => {
        const sigil = (host: EquippedItem[], extra: Partial<Character> = {}) => entry(wizard([...host, on("Beastmaster's Sigil", host[0].name)], 7, extra), 'Summon Animal');
        expect(sigil([wielded('Longsword')]).note).toContain('Wolf');
        expect(sigil([wielded('Shortbow')]).note).toContain('Vampire Bat Swarm');
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        expect(sigil([item('Leather Armor')], { equippedArmor: leather.id, equippedArmorInstanceId: 'i-Leather Armor' }).noteIt).toContain('Evoca:');
        expect(sigil([wielded('Longsword')]).rank).toBe(2);
    });
});
