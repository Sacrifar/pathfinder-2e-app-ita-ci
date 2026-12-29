/**
 * Oggetti che lanciano una forma di battaglia (fix-oggetti-forme): cosa vede il giocatore nella linguetta Forma
 * (famiglie, fonte «oggetto», ranghi, varianti) e tra gli incantesimi dagli oggetti.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getGear, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getBattleForms, getBattleFormsByFamily } from '../data/battleForms';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { coveredVariants, getBattleFormFamilyOptions, getBattleFormRankOptions, hasBattleFormTab } from './battleFormTab';
import { activateBattleForm } from './battleFormState';
import { getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { prepareStaff, spendStaffCast } from './staves';
import { getItemFormGrants } from './itemBattleForms';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor()];
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const invested = (name: string, extra: Partial<EquippedItem> = {}) => item(name, { invested: true, ...extra });
const choose = (value: string) => ({ spellGrant: { selectedChoice: value } }) as Partial<EquippedItem>;

const fighter = (level: number, equipment: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, equipment } as Character);
const caster = (className: string, level: number, equipment: EquippedItem[]): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment } as Character));

const family = (c: Character, name: string) => getBattleFormFamilyOptions(c).families.find(f => f.family === name);
const variants = (c: Character, name: string) => family(c, name)?.forms.map(f => f.variant ?? f.name);
const ranks = (c: Character, name: string, variant?: string) => {
    const def = family(c, name)!.forms.find(f => !variant || f.variant === variant)!;
    return getBattleFormRankOptions(c, def, 'item');
};
const rows = (c: Character) => getItemGrantedSpellEntries(c).map(e => [getSpellById(e.spellId)?.name, e.rank]);

describe('talento e oggetto sulla stessa famiglia', () => {
    // Animal Shape (all the variants of Animal Form, rank 5) with the Bag of Cats (the cat only, rank 3)
    it('le varianti sono quelle di tutte le fonti, e ognuna offre solo i ranghi di chi la copre', () => {
        const base = fighter(17, [item('Bag of Cats')]);
        const c = recalculateCharacter({ ...base, feats: [{ featId: 'animal-shape', level: 17, source: 'ancestry' }] } as Character);
        const option = family(c, 'Animal Form')!;
        expect(option.sources).toEqual(['feat', 'item']);
        expect(option.forms).toHaveLength(getBattleFormsByFamily('Animal Form').length);
        const cat = option.forms.find(f => f.variant === 'Cat')!;
        const bear = option.forms.find(f => f.variant === 'Bear')!;
        expect([getBattleFormRankOptions(c, cat, 'feat'), getBattleFormRankOptions(c, cat, 'item')]).toEqual([[5], [3]]);
        expect([getBattleFormRankOptions(c, bear, 'feat'), getBattleFormRankOptions(c, bear, 'item')]).toEqual([[5], []]);
    });

    // Two limited sources: with today's data no pair exists (only Bat Form names variants), so the rule is checked on its own
    it('due fonti entrambe limitate: si offrono le varianti di tutte e due, non tutta la famiglia', () => {
        const aerial = getBattleFormsByFamily('Aerial Form');
        const offered = coveredVariants(aerial, [{ family: 'Aerial Form', rank: 4, variants: ['Bat'] }], [{ family: 'Aerial Form', variants: ['Bird'] }]);
        expect(offered.map(f => f.variant)).toEqual(['Bat', 'Bird']);
        expect(aerial.length).toBeGreaterThan(2);
    });
});

describe('oggetti investiti', () => {
    it('Mantello del Pipistrello: Pest Form di rango 4 solo da investito; la linguetta Forma c\'è con fonte oggetto', () => {
        const off = fighter(10, [item('Cloak of the Bat')]);
        expect(hasBattleFormTab(off)).toBe(false);
        expect(rows(off)).toEqual([]);

        const on = fighter(10, [invested('Cloak of the Bat')]);
        expect(hasBattleFormTab(on)).toBe(true);
        expect(rows(on)).toEqual([['Pest Form', 4]]);
        expect(getBattleFormFamilyOptions(on).fallbackAll).toBe(false);
        expect(getBattleFormFamilyOptions(on).families.map(f => f.family)).toEqual(['Pest Form']);
        expect(family(on, 'Pest Form')!.sources).toEqual(['item']);
        expect(ranks(on, 'Pest Form')).toEqual([4]);
    });

    it('l\'incantesimo dell\'oggetto non entra negli incantesimi conosciuti (non si lancia con gli slot, la fonte «incantesimo» non compare)', () => {
        const c = caster('Sorcerer', 11, [invested('Cloak of the Bat')]);
        expect((c.spellcasting?.knownSpells ?? []).map(id => getSpellById(id)?.name)).not.toContain('Pest Form');
        expect(family(c, 'Pest Form')!.sources).toEqual(['item']);
    });

    it('una volta al giorno il Mantello base, a volontà quello superiore', () => {
        const base = getItemGrantedSpellEntries(fighter(17, [invested('Cloak of the Bat')]))[0];
        expect([base.frequency, base.maxCasts]).toEqual(['daily', 1]);
        const greater = getItemGrantedSpellEntries(fighter(17, [invested('Cloak of the Bat (Greater)')]))[0];
        expect([greater.frequency, greater.maxCasts]).toEqual(['unlimited', 999]);
    });

    it('rango dell\'oggetto anche sopra quello che il livello lancia (Curious Teardrop al 7°, solo metallo)', () => {
        const c = fighter(5, [invested('Curious Teardrop')]);
        expect(ranks(c, 'Elemental Form')).toEqual([7]);
        const grant = getItemFormGrants(c)[0];
        expect(grant.choices).toEqual({ spellEffectElementalForm: ['metal'] });
        const def = family(c, 'Elemental Form')!.forms[0];
        const next = activateBattleForm(c, { formId: def.id, rank: 7, source: 'item', choices: { spellEffectElementalForm: 'metal' } });
        expect(next.battleForm).toMatchObject({ rank: 7, source: 'item' });
    });

    it('Veste di Pietra solo terra, rango base; Corazza dello Scarabeo (armatura investita) Pest Form 1', () => {
        const robe = fighter(11, [invested('Robe of Stone')]);
        expect(ranks(robe, 'Elemental Form')).toEqual([5]);
        expect(getItemFormGrants(robe)[0].choices).toEqual({ spellEffectElementalForm: ['earth'] });
        const scarab = fighter(10, [invested('Scarab Cuirass')]);
        expect(ranks(scarab, 'Pest Form')).toEqual([1]);
    });

    it('The Tyrant: metà livello per difetto, almeno 6', () => {
        expect(ranks(fighter(9, [invested('The Tyrant')]), 'Dragon Form')).toEqual([6]);
        expect(ranks(fighter(17, [invested('The Tyrant')]), 'Dragon Form')).toEqual([8]);
        expect(ranks(fighter(20, [invested('The Tyrant')]), 'Dragon Form')).toEqual([10]);
    });

    it('Ali del Dragone: rango base (superiore) e 8 (maggiore)', () => {
        expect(ranks(fighter(13, [invested("Wyrm's Wingspan (Greater)")]), 'Dragon Form')).toEqual([6]);
        expect(ranks(fighter(17, [invested("Wyrm's Wingspan (Major)")]), 'Dragon Form')).toEqual([8]);
    });

    it('Tatuaggio Zanna e Artiglio: solo l\'animale scelto, ai ranghi 3 / 4 / 5; senza scelta niente', () => {
        expect(hasBattleFormTab(fighter(10, [invested('Tooth and Claw Tattoo')]))).toBe(false);
        for (const [name, rank] of [['Tooth and Claw Tattoo', 3], ['Tooth and Claw Tattoo (Greater)', 4], ['Tooth and Claw Tattoo (Major)', 5]] as const) {
            const c = fighter(10, [invested(name, choose('bear'))]);
            expect(variants(c, 'Animal Form'), name).toEqual(['Bear']);
            expect(ranks(c, 'Animal Form'), name).toEqual([rank]);
        }
    });
});

describe('oggetti impugnati o applicati', () => {
    it('Borsa dei Gatti: Animal Form 3 solo gatto, una volta al giorno, senza investirla', () => {
        const c = fighter(8, [item('Bag of Cats')]);
        expect(variants(c, 'Animal Form')).toEqual(['Cat']);
        expect(ranks(c, 'Animal Form')).toEqual([3]);
        expect(getItemGrantedSpellEntries(c)[0]).toMatchObject({ frequency: 'daily', maxCasts: 1 });
    });

    it('con l\'incantesimo conosciuto restano tutte le varianti, e la fonte oggetto vale solo per il gatto', () => {
        const base = caster('Druid', 9, [item('Bag of Cats')]);
        const animalForm = 'wp09USMB3GIW1qbp';
        const c = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [...(base.spellcasting!.knownSpells ?? []), animalForm] } } as Character;
        expect(family(c, 'Animal Form')!.sources).toEqual(['spell', 'item']);
        expect(variants(c, 'Animal Form')!.length).toBeGreaterThan(5);
        const bear = family(c, 'Animal Form')!.forms.find(f => f.variant === 'Bear')!;
        expect(getBattleFormRankOptions(c, bear, 'item')).toEqual([]);
        expect(ranks(c, 'Animal Form', 'Cat')).toEqual([3]);
        expect(getBattleFormRankOptions(c, bear, 'spell')).toEqual([2, 3, 4, 5]);
    });

    it('Lama d\'Oro di Mzali: Elemental Form 7 solo fuoco; Pistola delle Meraviglie: solo triceratopo', () => {
        const blade = fighter(15, [item('Golden Blade of Mzali')]);
        expect(ranks(blade, 'Elemental Form')).toEqual([7]);
        expect(getItemFormGrants(blade)[0].choices).toEqual({ spellEffectElementalForm: ['fire'] });
        const pistol = fighter(13, [item('Pistol of Wonder')]);
        expect(variants(pistol, 'Dinosaur Form')).toEqual(['Triceratops']);
        expect(ranks(pistol, 'Dinosaur Form')).toEqual([4]);
    });

    /** Un cuore incantato applicato a una spada impugnata */
    const affixed = (name: string) => [item('Longsword', { wielded: { hands: 1 } }), item(name, { affixedTo: 'i-Longsword' })];

    it('Spuntone Sauriano: serve un privilegio di incantatore (attivazione «Cast a Spell»); ranghi 4 / 5 / 7', () => {
        const plain = fighter(9, affixed('Saurian Spike'));
        expect(hasBattleFormTab(plain)).toBe(false);
        expect(getItemGrantedSpellEntries(plain)[0].access?.canCast).toBe(false);
        for (const [name, rank] of [['Saurian Spike', 4], ['Saurian Spike (Greater)', 5], ['Saurian Spike (Major)', 7]] as const) {
            const c = caster('Wizard', 15, affixed(name));
            expect(ranks(c, 'Dinosaur Form'), name).toEqual([rank]);
        }
        expect(ranks(caster('Wizard', 14, affixed('Clay Sphere (Major)')), 'Plant Form', 'Flytrap')).toEqual([5]);
        expect(hasBattleFormTab(caster('Wizard', 15, [item('Saurian Spike')]))).toBe(false);
    });
});

describe('consumabili', () => {
    it('Frammento Elementale: l\'elemento del frammento, rango 5 / 6 / 7, uno per copia', () => {
        for (const [name, rank] of [['Elemental Fragment', 5], ['Elemental Fragment (Greater)', 6], ['Elemental Fragment (Major)', 7]] as const) {
            const c = fighter(10, [item(name, { ...choose('water'), quantity: 2 })]);
            expect(ranks(c, 'Elemental Form'), name).toEqual([rank]);
            expect(getItemFormGrants(c)[0]).toMatchObject({ consumed: true, choices: { spellEffectElementalForm: ['water'] } });
        }
    });

    it('usarne uno toglie una copia; l\'ultima lascia l\'inventario', () => {
        let c = fighter(10, [item('Spirit Bulb', { quantity: 2 })]);
        expect(ranks(c, 'Plant Form', 'Arboreal')).toEqual([5]);
        const grant = getItemFormGrants(c)[0];
        c = spendItemGrantedSpell(c, grant.castItemKey, grant.spellId);
        expect(c.equipment.map(e => e.quantity)).toEqual([1]);
        c = spendItemGrantedSpell(c, grant.castItemKey, grant.spellId);
        expect(c.equipment).toEqual([]);
        expect(hasBattleFormTab(c)).toBe(false);
    });

    it('Riserva di Bloodhammer: base nove animali al 2°, Select tutti con 10 PF temporanei, Black Label 4° con 20; Tea Fancies Pest Form 1', () => {
        const base = fighter(4, [item('Bloodhammer Reserve')]);
        expect(variants(base, 'Animal Form')).toEqual(['Ape', 'Bear', 'Bull', 'Canine', 'Cat', 'Deer', 'Frog', 'Shark', 'Snake']);
        expect(ranks(base, 'Animal Form')).toEqual([2]);
        const select = fighter(6, [item('Bloodhammer Reserve Select')]);
        expect(variants(select, 'Animal Form')!.length).toBe(13);
        expect(getItemFormGrants(select)[0].tempHp).toBe(10);
        const black = fighter(8, [item('Bloodhammer Reserve Black Label')]);
        expect(ranks(black, 'Animal Form')).toEqual([4]);
        expect(getItemFormGrants(black)[0].tempHp).toBe(20);
        const def = family(select, 'Animal Form')!.forms[0];
        const next = activateBattleForm(select, { formId: def.id, rank: 2, source: 'item', tempHp: 10 });
        expect(next.hitPoints.temporary).toBe(10);
        expect(ranks(fighter(4, [item('Tea Fancies')]), 'Pest Form')).toEqual([1]);
    });
});

describe('bastoni, bacchette e pergamene con una forma', () => {
    const staff = (level: number, name: string) => caster('Druid', level, [item(name)]);

    it('Bastone Animale (Maggiore): Animal Form solo ai ranghi del bastone (3 e 5), fonte oggetto', () => {
        const c = staff(12, 'Animal Staff (Major)');
        expect(hasBattleFormTab(c)).toBe(true);
        expect(family(c, 'Animal Form')!.sources).toContain('item');
        expect(ranks(c, 'Animal Form')).toEqual([3, 5]);
    });

    it('le cariche finite non tolgono la forma (prima si lancia, poi si attiva)', () => {
        let c = prepareStaff(staff(12, 'Animal Staff (Major)'), 'i-Animal Staff (Major)');
        const animalForm = 'wp09USMB3GIW1qbp';
        c = spendStaffCast(c, 'i-Animal Staff (Major)', animalForm, 5);
        c = spendStaffCast(c, 'i-Animal Staff (Major)', animalForm, 3);
        expect(ranks(c, 'Animal Form')).toEqual([3, 5]);
    });

    it('note del bastone: solo aria o fuoco, solo aria, solo arboreo', () => {
        const desert = caster('Druid', 12, [item('Staff of the Desert Winds (Greater)')]);
        expect(getItemFormGrants(desert).map(g => g.choices)).toEqual([{ spellEffectElementalForm: ['air', 'fire'] }]);
        const sky = caster('Druid', 16, [item('Atmospheric Staff (Major)')]);
        expect(getItemFormGrants(sky).map(g => [g.ranks, g.choices])).toEqual([[[5, 7], { spellEffectElementalForm: ['air'] }]]);
        const spores = caster('Druid', 12, [item("Spore Shephard's Staff (Major)")]);
        expect(variants(spores, 'Plant Form')).toEqual(['Arboreal']);
    });

    it('Bastone della Forma Fluida (Maggiore): anche Plant Form di 6° (collegamento sbagliato nei dati, GM Core)', () => {
        const c = caster('Druid', 14, [item('Fluid Form Staff (Major)')]);
        expect(getItemFormGrants(c).filter(g => g.family === 'Plant Form').map(g => g.ranks)).toEqual([[6]]);
    });

    it('chi non può lanciare dal bastone non ha la linguetta', () => {
        expect(hasBattleFormTab(fighter(12, [item('Animal Staff (Major)')]))).toBe(false);
    });

    it('bacchetta e pergamena con una forma scelta: rango dell\'oggetto; un uso speso non toglie la forma', () => {
        const wand = item('Magic Wand (2nd-Rank Spell)', { wand: { spellId: 'wp09USMB3GIW1qbp' } });
        let c = caster('Druid', 7, [wand]);
        expect(ranks(c, 'Animal Form')).toEqual([2]);
        c = spendItemGrantedSpell(c, wand.instanceId!, 'wp09USMB3GIW1qbp');
        expect(ranks(c, 'Animal Form')).toEqual([2]);
        expect(ranks(resetItemGrantedSpellsOnRest(c), 'Animal Form')).toEqual([2]);

        const scroll = caster('Druid', 7, [item('Scroll of 3rd-rank Spell', { scroll: { spellId: 'wp09USMB3GIW1qbp' } })]);
        expect(ranks(scroll, 'Animal Form')).toEqual([3]);
        expect(getItemFormGrants(scroll)[0].consumed).toBe(true);
        expect(hasBattleFormTab(fighter(7, [wand]))).toBe(false);
    });
});

it('ogni forma di un oggetto esiste nel catalogo al rango dato', () => {
    const everything = [
        'Cloak of the Bat', 'Cloak of the Bat (Greater)', 'Curious Teardrop', 'Robe of Stone', 'Scarab Cuirass', 'The Tyrant',
        "Wyrm's Wingspan (Greater)", "Wyrm's Wingspan (Major)", 'Bag of Cats', 'Golden Blade of Mzali', 'Pistol of Wonder',
        'Bloodhammer Reserve', 'Bloodhammer Reserve Select', 'Bloodhammer Reserve Black Label', 'Tea Fancies',
        'Spirit Bulb', 'Spirit Bulb (Greater)', 'Spirit Bulb (Major)',
    ];
    const c = caster('Druid', 20, everything.map(n => invested(n)));
    const forms = getBattleForms();
    const grants = getItemFormGrants(c);
    expect(grants.map(g => g.itemName).sort()).toEqual([...everything].sort());
    for (const g of grants) {
        const covered = forms.filter(f => f.family === g.family && (!g.variants || g.variants.includes(f.variant!)));
        expect(covered.length, g.itemName).toBeGreaterThan(0);
        expect(g.ranks.every(r => covered.some(f => r >= f.rank)), `${g.itemName} ${g.ranks}`).toBe(true);
    }
});
