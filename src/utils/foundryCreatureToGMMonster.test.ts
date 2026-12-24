import { describe, expect, it } from 'vitest';
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { isGMMonster } from './gmMonsterStorage';
import { adjustAttackDamage } from './monsterAdjustments';
import { attackDamageRolls } from './monsterDisplay';
import { monsterDamageTextIt } from './monsterTextIt';
import { cleanCreatureText, convertSpellcasting, findLeaks, foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';

async function convert(id: string) {
    const creature = await loadCreature(id);
    expect(creature, id).not.toBeNull();
    return foundryCreatureToGMMonster(creature!, { id: `db:${id}` });
}

/** Tutti i testi visibili dello statblock: qui non deve restare nessuna annotazione Foundry. */
function allText(monster: Awaited<ReturnType<typeof convert>>): string[] {
    return [
        monster.name, monster.traits, monster.speeds, monster.skills, monster.languages, monster.senses,
        monster.immunities, monster.weaknesses, monster.resistances, monster.description,
        monster.source ?? '', monster.acNote ?? '', monster.hpNote ?? '', monster.saveNote ?? '',
        ...monster.attacks.flatMap(a => [a.name, a.damage, a.traits]),
        ...monster.actions.flatMap(a => [a.name, a.text]),
        monster.spells,
        ...(monster.spellcasting ?? []).flatMap(c => [c.tradition, ...c.groups.flatMap(g => g.spells.flatMap(s => [s.name, s.note ?? '']))]),
    ];
}

describe('foundryCreatureToGMMonster - statistiche', () => {
    it('Aapoph Granitescale: PF 120, CA 24, livello 6, tratto serpentfolk', async () => {
        const creature = await loadCreature('aapoph-granitescale');
        const monster = foundryCreatureToGMMonster(creature!, { id: 'db:aapoph-granitescale' });
        expect(monster.id).toBe('db:aapoph-granitescale');
        expect(monster.hp).toBe(120);
        expect(monster.ac).toBe(24);
        expect(monster.level).toBe(6);
        expect(monster.traits.toLowerCase()).toContain('serpentfolk');
        expect(monster.size).toBe('medium');
        expect(monster.rarity).toBe('common');
        expect(monster.perception).toBe(13);
        expect([monster.fortitude, monster.reflex, monster.will]).toEqual([16, 14, 11]);
        expect([monster.str, monster.dex, monster.con, monster.int, monster.wis, monster.cha]).toEqual([5, 4, 4, -1, 1, 1]);
        expect(monster.speeds).toBe('25 ft');
        expect(monster.senses).toBe('darkvision, scent 30 ft (imprecise)');
        expect(monster.languages).toBe('Aklo, Common, Sakvroth (Telepathy 100 feet)');
        expect(monster.skills).toBe('Acrobatics +14, Athletics +15, Intimidation +15');
        expect(monster.resistances).toBe('poison 5');
        expect(monster.acNote).toBe('(22 with shed scales)');
        expect(monster.source).toBe('Pathfinder Monster Core');
        expect(isGMMonster(monster)).toBe(true);
    });

    it('non modifica il JSON di ingresso e non lascia chiavi opzionali a undefined', async () => {
        const creature = await loadCreature('aapoph-granitescale');
        const before = JSON.stringify(creature);
        const monster = foundryCreatureToGMMonster(creature!);
        expect(JSON.stringify(creature)).toBe(before);
        expect(monster.id).toBe(`db:${creature!._id}`);
        expect(Object.values(monster).some(value => value === undefined)).toBe(false);
        expect('hpNote' in monster).toBe(false);
    });

    it('velocita multiple, debolezze e resistenze, note PF (Angelic Chorus)', async () => {
        const monster = await convert('angelic-chorus');
        expect(monster.speeds).toBe('30 ft, fly 40 ft (troop movement)');
        expect(monster.weaknesses).toBe('area damage 10, splash damage 10, unholy 10');
        expect(monster.resistances).toBe('sonic 15');
        expect(monster.skills).toMatch(/^Acrobatics \+22, /);
        expect(monster.hpNote).toContain('Thresholds');
        expect(monster.saveNote).toBe('+1 status to all saves vs. magic');
    });

    it('immunita elencate senza valore (Skeleton Guard)', async () => {
        const monster = await convert('skeleton-guard');
        expect(monster.immunities).toBe('death effects, disease, paralyzed, poison, unconscious, bleed');
    });

    it('voci ripetute nei dati compaiono una volta sola (Banshee «paralyzed», Lythazossa «sleep»)', async () => {
        expect((await convert('banshee')).immunities).toBe('bleed, death effects, disease, paralyzed, poison, precision, unconscious');
        expect((await convert('lythazossa')).immunities.split(', ').filter(x => x === 'sleep')).toHaveLength(1);
    });

    it('abilita con chiave sporca nei dati ("+38", "high jump") non entrano nello statblock', async () => {
        const index = await getCreatureIndex();
        for (const entry of index.filter((_e, i) => i % 300 === 0)) {
            const monster = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            expect(monster.skills, entry.id).not.toMatch(/null|undefined|NaN/);
            expect(monster.skills, entry.id).not.toMatch(/\b(?:jump|swim)\)/);
        }
    });

    it('Lore: "Warfare Lore +24" (First-Class Infantry)', async () => {
        const monster = await convert('first-class-infantry');
        expect(monster.skills).toContain('Warfare Lore +24');
    });

    it('tratti come slug (non tradotti): la copia nel bestiario non resta bloccata in una lingua', async () => {
        const monster = await convert('aapoph-granitescale');
        expect(monster.traits).toBe('humanoid, mutant, serpentfolk');
        expect(monster.attacks[0].traits).toBe('reach');
    });

    it('varianti condizionali delle abilita (Yeti: Stealth +12 (+15 in snow))', async () => {
        const monster = await convert('yeti');
        expect(monster.skills).toContain('Stealth +12 (+15 in snow)');
        expect(monster.skills).toContain('Athletics +14');
    });

    it('danno persistente: resta nel testo con la sua etichetta, il colpo iniziale non lo somma (Augnagar)', async () => {
        const monster = await convert('augnagar');
        const jaws = monster.attacks.find(a => a.name === 'Jaws')!;
        expect(jaws.damage).toBe('3d12+14 piercing plus 3d6 persistent bleed plus rotting curse');
        expect(jaws.traits).toBe('magical, reach-10, unarmed, unholy');
        expect(attackDamageRolls(jaws.damage)).toEqual({ initial: '3d12+14', persistent: '3d6', splash: '' });
    });

    it('danno base prima degli aggiuntivi anche se il JSON li ha al contrario (Drago Diabolico Adulto, fix-fl-creature)', async () => {
        // Monster Core: «Jaws … Damage 3d12+11 piercing plus 2d6 fire»; nel JSON il fuoco viene prima
        const monster = await convert('diabolic-dragon-adult');
        const damage = (name: string) => monster.attacks.find(a => a.name === name)!.damage;
        expect(damage('Jaws')).toBe('3d12+11 piercing plus 2d6 fire');
        expect(damage('Claws')).toBe('3d8+11 piercing plus 2d6 fire plus grab');
        // già nell'ordine giusto: invariato
        expect(damage('Tail')).toBe('3d8+11 bludgeoning plus 2d6 fire plus knockdown');
        // Élite: il +2 va sulla base, non sul fuoco aggiuntivo
        expect(adjustAttackDamage(damage('Jaws'), 2)).toBe('3d12+13 piercing plus 2d6 fire');
        // resa italiana dello statblock (ricette del report)
        expect(monsterDamageTextIt(damage('Jaws'))).toBe('3d12+11 perforante più 2d6 fuoco');
        expect(monsterDamageTextIt(damage('Claws'))).toBe('3d8+11 perforante più 2d6 fuoco più Afferrare');
        expect(monsterDamageTextIt(damage('Tail'))).toBe('3d8+11 contundente più 2d6 fuoco più Sgambettare');
    });

    it('ordine dei danni: si sposta solo l\'unico pezzo con il modificatore fisso; persistente, splash e casi ambigui restano', () => {
        const strike = (rolls: Array<Record<string, string>>) => foundryCreatureToGMMonster({
            _id: 'x', name: 'Test', type: 'npc', system: {}, items: [{
                _id: 'm', name: 'Claw', type: 'melee',
                system: { bonus: { value: 10 }, damageRolls: Object.fromEntries(rolls.map((roll, i) => [`r${i}`, roll])) },
            }],
        } as never, { id: 'db:x' }).attacks[0].damage;
        expect(strike([{ damage: '1d6', damageType: 'spirit' }, { damage: '1d4', damageType: 'spirit' }, { damage: '4d4+12', damageType: 'piercing' }]))
            .toBe('4d4+12 piercing plus 1d6 spirit plus 1d4 spirit');
        // nessun modificatore fisso: non si sa quale sia la base, l'ordine resta
        expect(strike([{ damage: '1d6', damageType: 'fire' }, { damage: '1d8', damageType: 'piercing' }])).toBe('1d6 fire plus 1d8 piercing');
        // due pezzi con il modificatore dopo il primo: ambiguo, l'ordine resta
        expect(strike([{ damage: '1d6', damageType: 'fire' }, { damage: '1d8+2', damageType: 'piercing' }, { damage: '1d4+1', damageType: 'cold' }]))
            .toBe('1d6 fire plus 1d8+2 piercing plus 1d4+1 cold');
        // il persistente non è mai la base
        expect(strike([{ damage: '1d6', damageType: 'fire', category: 'persistent' }, { damage: '2d8+5', damageType: 'slashing' }]))
            .toBe('1d6 persistent fire plus 2d8+5 slashing');
        expect(strike([{ damage: '1d6', damageType: 'fire' }, { damage: '1d8-2', damageType: 'piercing' }])).toBe('1d8-2 piercing plus 1d6 fire');
    });
});

describe('foundryCreatureToGMMonster - attacchi e azioni', () => {
    it('attacchi: bonus, danni tipizzati, tratti, gittata ed effetti (Aapoph Granitescale)', async () => {
        const monster = await convert('aapoph-granitescale');
        expect(monster.attacks.map(a => a.name)).toEqual(['Longspear', 'Fangs', 'Javelin']);
        expect(monster.attacks[0]).toEqual({ name: 'Longspear', bonus: 17, damage: '1d8+11 piercing', traits: 'reach' });
        expect(monster.attacks[1].damage).toBe('1d8+11 piercing plus serpentfolk venom');
        expect(monster.attacks[2].traits).toBe('range-increment-30');
    });

    it('reazione con il proprio costo, passive e azione da 1 azione', async () => {
        const monster = await convert('aapoph-granitescale');
        const byName = Object.fromEntries(monster.actions.map(a => [a.name, a]));
        expect(byName['Chipping Scales'].cost).toBe('reaction');
        expect(byName['Reactive Strike'].cost).toBe('reaction');
        expect(byName['Rattling Spear'].cost).toBe('one');
        expect(byName['Telepathy 100 feet'].cost).toBe('passive');
        expect(byName['Serpentfolk Venom'].cost).toBe('passive');
    });

    it('testo gia risolto: @Damage, @Check e @UUID diventano parole (Serpentfolk Venom)', async () => {
        const monster = await convert('aapoph-granitescale');
        const venom = monster.actions.find(a => a.name === 'Serpentfolk Venom')!;
        expect(venom.text).toContain('(Poison)');
        expect(venom.text).toContain('DC 22');
        expect(venom.text).toContain('1d4 poison');
        expect(venom.text).toContain('Enfeebled 1');
        expect(findLeaks(venom.text)).toEqual([]);
        const rattling = monster.actions.find(a => a.name === 'Rattling Spear')!;
        expect(rattling.text).toContain('Demoralize');
        expect(rattling.text).not.toContain('@UUID');
    });

    it('un mostro con azioni da 2 e 3 costi e a costo libero converte i costi', async () => {
        const index = await getCreatureIndex();
        const costs = new Set<string>();
        const wanted = ['one', 'two', 'three', 'reaction', 'passive'] as const;
        // Stesso campione (1 creatura su 15) ma ci si ferma appena i 5 costi sono tutti comparsi:
        // caricare l'intero campione (centinaia di creature, shard compresi) costava ~15 s.
        for (const entry of index.filter((_e, i) => i % 15 === 0)) {
            const monster = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            monster.actions.forEach(a => costs.add(a.cost));
            if (wanted.every(c => costs.has(c))) break;
        }
        for (const cost of wanted) expect(costs.has(cost), cost).toBe(true);
    });
});

describe('guardia: nessun residuo Foundry negli statblock', () => {
    it('findLeaks riconosce i residui noti e passa il testo pulito', () => {
        expect(findLeaks('@UUID[Compendium.x]{y} and @Check[will|dc:20] and @Damage[1d6[fire]] null undefined {item|x}')).toEqual(
            ['@UUID', '@Check', '@Damage', 'null', 'undefined', '{item|']);
        expect(findLeaks('Nullify the nullifier: 1d6 fire damage (DC 20 Reflex).')).toEqual([]);
    });

    it('cleanCreatureText: HTML, annotazioni e segnaposto {item|...}', () => {
        const text = cleanCreatureText('<p>Hits for @Damage[2d6[fire]] with @Check[reflex|dc:25|basic] and {item|Strike}.</p>');
        expect(findLeaks(text)).toEqual([]);
        expect(text).toContain('2d6 fire');
        expect(cleanCreatureText(undefined)).toBe('');
        expect(cleanCreatureText(null)).toBe('');
    });

    it('50 creature a passo regolare dall\'indice: 0 residui, tutte valide per il bestiario', async () => {
        const index = await getCreatureIndex();
        const step = Math.floor(index.length / 50);
        const sample = Array.from({ length: 50 }, (_v, i) => index[i * step]);
        expect(new Set(sample.map(e => e.id)).size).toBe(50);
        for (const entry of sample) {
            const monster = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            expect(isGMMonster(monster), entry.id).toBe(true);
            for (const text of allText(monster)) expect(findLeaks(text), `${entry.id}: ${text.slice(0, 120)}`).toEqual([]);
        }
    }, 60_000);

    it('campione per categoria: un incantatore, un mostro con reazioni, un non morto', async () => {
        const index = await getCreatureIndex();
        const withTrait = (trait: string) => index.filter(e => e.traits.includes(trait)).filter((_e, i) => i % 7 === 0).slice(0, 8);
        const picks = [...withTrait('undead'), ...withTrait('dragon'), ...withTrait('fiend'), ...withTrait('construct')];
        expect(picks.length).toBeGreaterThanOrEqual(20);
        let reactions = 0;
        for (const entry of picks) {
            const monster = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            reactions += monster.actions.filter(a => a.cost === 'reaction').length;
            for (const text of allText(monster)) expect(findLeaks(text), `${entry.id}: ${text.slice(0, 120)}`).toEqual([]);
        }
        expect(reactions).toBeGreaterThan(0);
    }, 60_000);
});

describe('foundryCreatureToGMMonster - incantesimi (L8b)', () => {
    const spellCount = (casting: NonNullable<Awaited<ReturnType<typeof convert>>['spellcasting']>[number]) =>
        casting.groups.reduce((sum, group) => sum + group.spells.reduce((inner, spell) => inner + (spell.times ?? 1), 0), 0);

    it('Dark Naga (spontanea arcana, lvl 7): CD e attacco del JSON, ranghi, slot, trucchetti al rango 4', async () => {
        const monster = await convert('dark-naga');
        expect(monster.spells).toBe('');
        expect(monster.spellcasting).toHaveLength(2);
        const [spontaneous, innate] = monster.spellcasting!;
        expect(spontaneous).toMatchObject({ tradition: 'arcane', kind: 'spontaneous', dc: 26, attack: 18 });
        expect(spontaneous.groups.map(g => `${g.kind}${g.rank}`)).toEqual(['rank4', 'rank3', 'rank2', 'rank1', 'cantrip4']);
        const byKey = (key: string) => spontaneous.groups.find(g => `${g.kind}${g.rank}` === key)!;
        expect(byKey('rank4').spells.map(s => s.name)).toEqual(['Blink', 'Wall of Fire']);
        expect(byKey('rank4').slots).toBe(3);
        expect(byKey('rank3').spells.map(s => s.name).sort()).toEqual(['Dispel Magic', 'Haste', 'Lightning Bolt']);   // Dispel Magic: base 2, potenziato al 3
        expect(byKey('rank2').spells.map(s => s.name)).toContain('Magic Missile');                                   // base 1, potenziato al 2
        expect(byKey('cantrip4').spells.map(s => s.name).sort()).toEqual(['Daze', 'Detect Magic', 'Mage Hand', 'Read Aura', 'Shield']);
        expect(byKey('cantrip4').slots).toBeUndefined();
        expect(spellCount(spontaneous)).toBe(16);
        expect(innate).toMatchObject({ tradition: 'occult', kind: 'innate', dc: 25, attack: 17 });
        expect(innate.groups).toEqual([{ kind: 'constant', rank: 3, spells: [{ name: 'Mind Reading' }] }]);
    });

    it('Adamantine Dragon Adult Spellcaster (preparata primale): rango dello slot, 22 incantesimi, trucchetti', async () => {
        const monster = await convert('adamantine-dragon-adult-spellcaster');
        const casting = monster.spellcasting!;
        expect(casting).toHaveLength(1);
        expect(casting[0]).toMatchObject({ tradition: 'primal', kind: 'prepared', dc: 34, attack: 27 });
        expect(spellCount(casting[0])).toBe(22);
        expect(casting[0].groups.filter(g => g.kind === 'rank').map(g => g.rank)).toEqual([6, 5, 4, 3, 2, 1]);
        expect(casting[0].groups.find(g => g.kind === 'rank' && g.rank === 6)!.spells.map(s => s.name).sort()).toEqual(['Petrify', 'Tangling Creepers']);
        expect(casting[0].groups.find(g => g.kind === 'cantrip')!.spells).toHaveLength(5);
        expect(casting[0].groups.every(g => g.slots === undefined)).toBe(true);
    });

    it('innata con costanti, a volonta e usi (Angelic Chorus): gruppi a parte, rango potenziato, nomi puliti', async () => {
        const monster = await convert('angelic-chorus');
        const casting = monster.spellcasting![0];
        expect(casting).toMatchObject({ tradition: 'divine', kind: 'innate' });
        const constant = casting.groups.find(g => g.kind === 'constant')!;
        expect(constant).toEqual({ kind: 'constant', rank: 5, spells: [{ name: 'Truespeech' }] });
        const atWill = casting.groups.filter(g => g.kind === 'atWill');
        expect(atWill.map(g => `${g.rank}:${g.spells.map(s => s.name).join('/')}`).sort()).toEqual(['3:Counter Performance', '4:Cleanse Affliction/Clear Mind/Noise Blast']);
        for (const group of casting.groups) for (const spell of group.spells) expect(spell.name).not.toMatch(/\(/);
        expect(casting.groups.find(g => g.kind === 'rank' && g.rank === 6)!.spells.map(s => s.name).sort()).toEqual(['Clear Mind', 'Heal', 'Noise Blast', 'Zealous Conviction']);
    });

    it('focus: punti dalla creatura e trucchetti (Paga Nikohian)', async () => {
        const monster = await convert('paga-nikohian');
        const focus = monster.spellcasting!.find(c => c.kind === 'focus')!;
        expect(focus).toMatchObject({ tradition: 'occult', dc: 28, attack: 21 });
        expect(focus.focusPoints).toBeGreaterThan(0);
        expect(focus.groups.find(g => g.kind === 'cantrip')!.spells.map(s => s.name).sort()).toEqual(['Dirge of Doom', 'Inspire Courage']);
    });

    it('una creatura senza incantesimi: nessun campo spellcasting e spells vuoto', async () => {
        const monster = await convert('aapoph-granitescale');
        expect(monster.spellcasting).toBeUndefined();
        expect('spellcasting' in monster).toBe(false);
        expect(monster.spells).toBe('');
    });

    it('suffissi del nome: Constant, At Will e restrizioni diventano gruppo o nota', () => {
        const item = (id: string, name: string, rank: number, extra: Record<string, unknown> = {}) => ({
            _id: id, name, type: 'spell', system: { level: { value: rank }, traits: { value: [] }, location: { value: 'E', ...extra } },
        });
        const casting = convertSpellcasting([
            { _id: 'E', name: 'Innate', type: 'spellcastingEntry', system: { prepared: { value: 'innate' }, tradition: { value: 'occult' }, spelldc: { dc: 30, value: 0 }, slots: {} } },
            item('a', 'Fly (At Will, Self Only)', 4),
            item('b', 'Detect Magic (Constant)', 2, { heightenedLevel: 3 }),
            item('c', 'Banishment', 5, { uses: { max: 3, value: 3 } }),
            item('d', 'Charm (Evil Only)', 1),
            item('e', 'Create Water (At Will) (See Desert Thirst)', 1),
        ] as never, 8);
        expect(casting).toHaveLength(1);
        expect(casting[0].dc).toBe(30);
        expect(casting[0].attack).toBeUndefined();       // 0 = non impostato nei dati: non si mostra
        expect(casting[0].groups).toEqual([
            { kind: 'rank', rank: 5, spells: [{ name: 'Banishment', times: 3 }] },
            { kind: 'rank', rank: 1, spells: [{ name: 'Charm', note: 'Evil Only' }] },
            { kind: 'atWill', rank: 4, spells: [{ name: 'Fly', note: 'Self Only' }] },
            { kind: 'atWill', rank: 1, spells: [{ name: 'Create Water', note: 'See Desert Thirst' }] },
            { kind: 'constant', rank: 3, spells: [{ name: 'Detect Magic' }] },
        ]);
    });

    it('un trucchetto con la frequenza (Detect Magic (Constant), tratto cantrip) sta tra le costanti, non tra i trucchetti', () => {
        const item = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
            _id: id, name, type: 'spell', system: { level: { value: 1 }, traits: { value: ['cantrip'] }, location: { value: 'E', ...extra } },
        });
        const casting = convertSpellcasting([
            { _id: 'E', name: 'Innate', type: 'spellcastingEntry', system: { prepared: { value: 'innate' }, tradition: { value: 'arcane' }, spelldc: { dc: 20, value: 12 }, slots: {} } },
            item('a', 'Detect Magic (Constant)'),
            item('b', 'Read Aura (At Will)'),
            item('c', 'Light'),
        ] as never, 10);
        expect(casting[0].groups).toEqual([
            { kind: 'cantrip', rank: 5, spells: [{ name: 'Light' }] },
            { kind: 'atWill', rank: 5, spells: [{ name: 'Read Aura' }] },
            { kind: 'constant', rank: 5, spells: [{ name: 'Detect Magic' }] },
        ]);
    });

    it('Orc Hunter (focus, livello 9, autoHeightenLevel 3): Gravity Weapon ed Ephemeral Tracking entrambi al 3°', async () => {
        const monster = await convert('orc-hunter');
        const focus = monster.spellcasting!.find(c => c.kind === 'focus')!;
        expect(focus.groups).toHaveLength(1);
        expect(focus.groups[0].rank).toBe(3);
        expect(focus.groups[0].spells.map(s => s.name).sort()).toEqual(['Ephemeral Tracking', 'Gravity Weapon']);
    });

    it('rituali (Vrock, Abyssal Pact): gruppo «ritual» dopo le voci di lancio, senza tradizione', async () => {
        const monster = await convert('vrock');
        const casting = monster.spellcasting!;
        expect(casting.map(c => c.kind)).toEqual(['innate', 'ritual']);
        expect(casting[1]).toEqual({ tradition: '', kind: 'ritual', groups: [{ kind: 'rank', rank: 1, spells: [{ name: 'Abyssal Pact' }] }] });
        // Gli incantesimi della voce innata non perdono nulla
        expect(casting[0].groups.flatMap(g => g.spells.map(s => s.name)).sort()).toEqual(['Dimension Door', 'Dimension Door', 'Mirror Image']);
    });

    it('guardia su un quarto dell\'archivio: ranghi sensati, nomi puliti, nessun gruppo vuoto, 0 residui', async () => {
        const index = await getCreatureIndex();
        let casters = 0;
        for (const entry of index.filter((_e, i) => i % 4 === 0)) {
            const monster = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            if (!monster.spellcasting) continue;
            casters++;
            expect(isGMMonster(monster), entry.id).toBe(true);
            for (const casting of monster.spellcasting) {
                expect(casting.groups.length, entry.id).toBeGreaterThan(0);
                for (const group of casting.groups) {
                    expect(group.spells.length, entry.id).toBeGreaterThan(0);
                    expect(group.rank, `${entry.id} rank`).toBeGreaterThanOrEqual(1);
                    expect(group.rank, `${entry.id} rank`).toBeLessThanOrEqual(10);
                    for (const spell of group.spells) {
                        expect(spell.name.trim(), entry.id).not.toBe('');
                        expect(spell.name, entry.id).not.toMatch(/\((?:constant|at[- ]will)/i);
                    }
                }
            }
            for (const text of allText(monster)) expect(findLeaks(text), entry.id).toEqual([]);
        }
        expect(casters).toBeGreaterThan(50);
    }, 120_000);
});
