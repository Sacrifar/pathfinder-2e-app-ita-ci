import { describe, expect, it } from 'vitest';
import { getCreatureIndex, type CreatureIndexEntry } from '../data/creatureIndex';
import { getSpells } from '../data/pf2e-loader';
import {
    SUMMON_SPELL_RULES, filterSummonCandidates, getInnateSummonLaunch, hideBeginnerBoxTwins, getSummonRuleForSpell, getSummonSpellRule, maxSummonLevel, summonSpellSlug,
} from './summonRules';

function entry(id: string, name: string, level: number, traits: string[], extra: Partial<CreatureIndexEntry> = {}): CreatureIndexEntry {
    return {
        id, name, level, traits, rarity: 'common', size: 'med', source: 'Test', pack: 'test',
        creatureType: traits[0] ?? '', perception: 0, remaster: true, ...extra,
    };
}

describe('maxSummonLevel (Player Core p. 360)', () => {
    it('segue la tabella rango -> livello massimo', () => {
        const expected: Array<[number, number]> = [[1, -1], [2, 1], [3, 2], [4, 3], [5, 5], [6, 7], [7, 9], [8, 11], [9, 13], [10, 15]];
        for (const [rank, level] of expected) expect(maxSummonLevel(rank)).toBe(level);
    });
    it('un rango fuori da 1-10 si porta al limite piu\' vicino', () => {
        expect(maxSummonLevel(0)).toBe(-1);
        expect(maxSummonLevel(-3)).toBe(-1);
        expect(maxSummonLevel(11)).toBe(15);
        expect(maxSummonLevel(NaN)).toBe(-1);
        expect(maxSummonLevel(2.9)).toBe(1);
    });
});

describe('SUMMON_SPELL_RULES', () => {
    it('ha le 15 regole e i tratti attesi', () => {
        expect(Object.keys(SUMMON_SPELL_RULES)).toHaveLength(15);
        expect(getSummonSpellRule('summon-plant-or-fungus')?.anyTraits).toEqual(['plant', 'fungus']);
        expect(getSummonSpellRule('summon-elemental')?.minRank).toBe(2);
        expect(getSummonSpellRule('summon-dragon')?.minRank).toBe(5);
        expect(getSummonSpellRule('summon-anarch')?.allTraits).toEqual(['chaotic']);
        expect(getSummonSpellRule('summon-axiom')?.allTraits).toEqual(['lawful']);
        expect(getSummonSpellRule('fireball')).toBeUndefined();
        expect(getSummonSpellRule('constructor')).toBeUndefined();
    });
});

describe('SUMMON_SPELL_RULES contro gli incantesimi reali', () => {
    const spells = getSpells();
    it('ogni regola corrisponde a un incantesimo col tratto summon, e il rango minimo e\' quello dell\'incantesimo', () => {
        for (const rule of Object.values(SUMMON_SPELL_RULES)) {
            // Summon Anarch e Summon Axiom (Secrets of Magic, legacy) nei dati non hanno il tratto summon.
            const legacy = rule.slug === 'summon-anarch' || rule.slug === 'summon-axiom';
            const spell = spells.find(s => summonSpellSlug(s.name) === rule.slug && (legacy || s.traits.includes('summon')));
            expect(spell, rule.slug).toBeDefined();
            expect(spell!.rank, rule.slug).toBe(rule.minRank);
            expect(getSummonRuleForSpell(spell!)).toBe(rule);
        }
    });
    it('un incantesimo senza il tratto summon (o senza regola) non ha regola; Anarch/Axiom legacy si', () => {
        expect(getSummonRuleForSpell({ name: 'Summon Animal', traits: ['concentrate'] })).toBeUndefined();
        expect(getSummonRuleForSpell({ name: 'Summon Anarch', traits: ['concentrate'] })?.slug).toBe('summon-anarch');
        expect(getSummonRuleForSpell({ name: 'Summon Instrument', traits: ['summon'] })).toBeUndefined();
        expect(getSummonRuleForSpell({ name: 'Fireball', traits: ['summon'] })).toBeUndefined();
        expect(summonSpellSlug('Summon Plant or Fungus')).toBe('summon-plant-or-fungus');
    });
});

describe('filterSummonCandidates (dati finti)', () => {
    const entries = [
        entry('rat', 'Giant Rat', -1, ['animal']),
        entry('wolf', 'Wolf', 1, ['animal']),
        entry('bear', 'Black Bear', 2, ['animal']),
        entry('weak-wolf', 'Weak Wolf', -1, ['animal']),
        entry('elite-rat', 'Elite Giant Rat', 1, ['animal']),
        entry('rare-rat', 'Dire Rat', -1, ['animal'], { rarity: 'rare' }),
        entry('old-cat', 'Cat', -1, ['animal'], { remaster: false, source: 'Bestiary' }),
        entry('new-cat', 'cat', -1, ['animal'], { remaster: true, source: 'Monster Core' }),
        entry('zombie', 'Zombie Shambler', -1, ['undead']),
        entry('moss', 'Moss Sprite', -1, ['plant']),
        entry('mold', 'Brown Mold', -1, ['fungus']),
        entry('mephit', 'Fire Mephit', 1, ['elemental', 'fire']),
        entry('wisp', 'Water Wisp', 0, ['elemental', 'water']),
        entry('lion', 'Lion Dragon', 5, ['dragon']),
        entry('wyrm', 'Young Dragon', 6, ['dragon']),
        entry('chaos', 'Chaos Imp', 1, ['fiend', 'chaotic']),
        entry('law', 'Law Hound', 4, ['monitor', 'lawful']),
        entry('seraph', 'Seraph Child', 1, ['celestial', 'angel']),
    ];
    const names = (list: CreatureIndexEntry[]) => list.map(e => e.name);

    it('Summon Animal 1° rango: solo animali comuni di livello -1, senza varianti Weak/Elite', () => {
        expect(names(filterSummonCandidates(entries, 'summon-animal', 1))).toEqual(['cat', 'Giant Rat']);
    });
    it('Summon Animal 3° rango: livello fino a 2', () => {
        expect(names(filterSummonCandidates(entries, 'summon-animal', 3))).toEqual(['cat', 'Giant Rat', 'Wolf', 'Black Bear']);
    });
    it('B509: nell\'elenco del selettore «Zephyr Hawk (BB)» sparisce se c\'è «Zephyr Hawk»; senza gemella la voce (BB) resta; il filtro le vede entrambe', () => {
        const list = [
            entry('hawk-bb', 'Zephyr Hawk (BB)', 3, ['elemental', 'air'], { remaster: false }),
            entry('hawk', 'Zephyr Hawk', 3, ['elemental', 'air'], { remaster: false }),
            entry('hawk2-bb', 'Spark Moth (BB)', 3, ['elemental', 'air']),
        ];
        const all = filterSummonCandidates(list, 'summon-elemental', 5);
        expect(all.map(e => e.id).sort()).toEqual(['hawk', 'hawk-bb', 'hawk2-bb']);
        expect(hideBeginnerBoxTwins(all).map(e => e.id).sort()).toEqual(['hawk', 'hawk2-bb']);
    });
    it('a pari nome resta la voce Remaster (anche con maiuscole diverse)', () => {
        const cats = filterSummonCandidates(entries, 'summon-animal', 1).filter(e => e.name.toLowerCase() === 'cat');
        expect(cats.map(e => e.id)).toEqual(['new-cat']);
    });
    it('Summon Plant or Fungus accetta plant O fungus', () => {
        expect(names(filterSummonCandidates(entries, 'summon-plant-or-fungus', 1))).toEqual(['Brown Mold', 'Moss Sprite']);
    });
    it('Summon Elemental: sotto il 2° rango nessuno; al 2° solo elementali di livello <= 1', () => {
        expect(filterSummonCandidates(entries, 'summon-elemental', 1)).toEqual([]);
        expect(names(filterSummonCandidates(entries, 'summon-elemental', 2))).toEqual(['Water Wisp', 'Fire Mephit']);
    });
    it('filtro elemento: solo creature col tratto dell\'elemento', () => {
        expect(names(filterSummonCandidates(entries, 'summon-elemental', 2, { element: 'fire' }))).toEqual(['Fire Mephit']);
        expect(filterSummonCandidates(entries, 'summon-elemental', 2, { element: 'metal' })).toEqual([]);
    });
    it('Summon Dragon: dal 5° rango, livello <= 5', () => {
        expect(filterSummonCandidates(entries, 'summon-dragon', 4)).toEqual([]);
        expect(names(filterSummonCandidates(entries, 'summon-dragon', 5))).toEqual(['Lion Dragon']);
        expect(names(filterSummonCandidates(entries, 'summon-dragon', 6))).toEqual(['Lion Dragon', 'Young Dragon']);
    });
    it('Summon Anarch / Axiom richiedono il tratto di allineamento', () => {
        expect(names(filterSummonCandidates(entries, 'summon-anarch', 5))).toEqual(['Chaos Imp']);
        expect(names(filterSummonCandidates(entries, 'summon-axiom', 5))).toEqual(['Law Hound']);
    });
    it('tratti richiesti in piu\' (Nephilim Kin: angel)', () => {
        expect(names(filterSummonCandidates(entries, 'summon-celestial', 5, { requiredTraits: ['angel'] }))).toEqual(['Seraph Child']);
        expect(filterSummonCandidates(entries, 'summon-celestial', 5, { requiredTraits: ['demon'] })).toEqual([]);
    });
    it('Summon Lesser Servitor: il livello non sale oltre il 4° rango (livello 3)', () => {
        const big = [entry('c3', 'Servant', 3, ['celestial']), entry('c4', 'Greater Servant', 4, ['celestial'])];
        expect(names(filterSummonCandidates(big, 'summon-lesser-servitor', 4))).toEqual(['Servant']);
        expect(names(filterSummonCandidates(big, 'summon-lesser-servitor', 9))).toEqual(['Servant']);
    });
    it('slug sconosciuto, rango non valido o elenco vuoto: nessun risultato', () => {
        expect(filterSummonCandidates(entries, 'fireball', 5)).toEqual([]);
        expect(filterSummonCandidates(entries, 'summon-animal', NaN)).toEqual([]);
        expect(filterSummonCandidates(entries, 'summon-animal', 0)).toEqual([]);
        expect(filterSummonCandidates([], 'summon-animal', 1)).toEqual([]);
    });
    it('non modifica l\'elenco in ingresso', () => {
        const copy = [...entries];
        filterSummonCandidates(entries, 'summon-animal', 3);
        expect(entries).toEqual(copy);
    });
});

describe('filterSummonCandidates (archivio reale)', () => {
    // I conteggi 39/4/12 sono la fotografia dell'indice generato: si aggiornano con i dati pf2e (non sono regole di gioco).
    // Calcolati con uno script indipendente (regola scritta a parte).
    it('Summon Animal 1°: 39 animali di livello -1, tra cui Giant Rat; nessuno di altro tratto o livello', async () => {
        const index = await getCreatureIndex();
        const list = filterSummonCandidates(index, 'summon-animal', 1);
        expect(list).toHaveLength(39);
        expect(list.some(e => e.id === 'giant-rat')).toBe(true);
        expect(list.every(e => e.traits.includes('animal') && e.level === -1 && e.rarity === 'common')).toBe(true);
        expect(list.some(e => /^(weak|elite) /i.test(e.name))).toBe(false);
        expect(new Set(list.map(e => e.name.toLowerCase())).size).toBe(list.length);
    });
    it('Summon Elemental 2° con elemento fuoco: 4 creature, tutte con il tratto fire', async () => {
        const list = filterSummonCandidates(await getCreatureIndex(), 'summon-elemental', 2, { element: 'fire' });
        expect(list.map(e => e.name)).toEqual(['Fire Wisp', 'Fire Mephit', 'Fire Scamp', 'Lava Otter']);
        expect(list.every(e => e.traits.includes('fire') && e.traits.includes('elemental') && e.level <= 1)).toBe(true);
    });
    it('Summon Dragon 5°: 12 draghi comuni di livello <= 5', async () => {
        const list = filterSummonCandidates(await getCreatureIndex(), 'summon-dragon', 5);
        expect(list).toHaveLength(12);
        expect(list.every(e => e.traits.includes('dragon') && e.level <= 5)).toBe(true);
    });
    it('Summon Anarch e Summon Axiom al 5°: almeno una creatura, col tratto d\'allineamento richiesto', async () => {
        const index = await getCreatureIndex();
        const anarch = filterSummonCandidates(index, 'summon-anarch', 5);
        const axiom = filterSummonCandidates(index, 'summon-axiom', 5);
        expect(anarch.length).toBeGreaterThan(0);
        expect(axiom.length).toBeGreaterThan(0);
        expect(anarch.every(e => e.traits.includes('chaotic') && e.level <= 5)).toBe(true);
        expect(axiom.every(e => e.traits.includes('lawful') && e.level <= 5)).toBe(true);
    });
});

describe('getInnateSummonLaunch (riga innata -> «Evoca…»)', () => {
    const elemental = getSpells().find(s => s.name === 'Summon Elemental')!;
    const animal = getSpells().find(s => s.name === 'Summon Animal')!;

    it('Silfo: Summon Elemental innato al 5° rango da «Summon Air Elemental» -> slug, rango 5 fisso, elemento aria', () => {
        const launch = getInnateSummonLaunch({ spell: elemental, heightenedRank: 5, source: 'Summon Air Elemental (Evocare Elementale dell\'Aria)' });
        expect(launch?.rule.slug).toBe('summon-elemental');
        expect(launch).toMatchObject({ rank: 5, rankFixed: true, element: 'air' });
    });

    it.each(['Air', 'Earth', 'Fire', 'Water', 'Metal', 'Wood'])('elemento fissato dal talento Summon %s Elemental', name => {
        expect(getInnateSummonLaunch({ spell: elemental, heightenedRank: 5, source: `Summon ${name} Elemental` })?.element).toBe(name.toLowerCase());
    });

    it('una fonte senza elemento (o un altro incantesimo) non fissa l\'elemento', () => {
        expect(getInnateSummonLaunch({ spell: elemental, heightenedRank: 5, source: 'Heritage: Qualcosa' })?.element).toBeUndefined();
        expect(getInnateSummonLaunch({ spell: animal, source: 'Summon Air Elemental' })?.element).toBeUndefined();
    });

    it('senza heightenedRank usa il rango dell\'incantesimo (almeno il minimo) e lo blocca comunque: la riga innata si lancia al suo rango', () => {
        expect(getInnateSummonLaunch({ spell: animal })).toMatchObject({ rank: 1, rankFixed: true });
        expect(getInnateSummonLaunch({ spell: elemental, source: 'x' })).toMatchObject({ rank: 2, rankFixed: true });
    });

    it('un incantesimo che non evoca una creatura non ha «Evoca…»', () => {
        const fireball = getSpells().find(s => s.name === 'Fireball')!;
        expect(getInnateSummonLaunch({ spell: fireball, heightenedRank: 3 })).toBeUndefined();
    });
});
