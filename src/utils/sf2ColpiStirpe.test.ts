/**
 * sf2 Colpi di stirpe: le capacita' di stirpe con una regola `Strike` (Corna del Minotauro, Becco del Tengu, Artigli della Lucertola, ...)
 * mostrano il Colpo nel pannello armi come i Colpi dati dalle eredita'. Solo cio' che la stirpe concede davvero (`featureNames`, o un talento
 * con `GrantItem`), non tutta la cartella della stirpe.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon, HANDWRAPS_ID } from './fistStrike';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { alterStrike } from './grantedStrikeAlterations';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { evaluateWeaponPredicate, weaponAtomOutcome } from './weaponPredicateFilter';
import { buildSheetFacts, type ActiveRule } from './activeRules';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' };
};
const build = (anc: string, heritage?: string, level = 5, featNames: string[] = [], over: Partial<Character> = {}): Character => {
    const a = ancestries.find(x => x.name === anc);
    if (!a) throw new Error(`ancestry ${anc} not found`);
    const h = heritage ? getHeritages().find(x => x.name === heritage) : undefined;
    if (heritage && !h) throw new Error(`heritage ${heritage} not found`);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: a.id, heritageId: h?.id, feats: featNames.map(featEntry), ...over,
    } as Character);
};
const strikes = (c: Character) => getRuleGrantedStrikes(c);
const byKey = (c: Character, key: string) => strikes(c).filter(w => w.id.endsWith(`-${key}`));
/** La riga del Colpo come la mostra il pannello armi */
const line = (c: Character, id: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
    expect(item).toBeDefined();
    return getStrikeLine(c, item, { language: 'en', t: k => k });
};

describe('Colpi dati dalle capacita\' di stirpe', () => {
    it('Minotauro: Corna 1d8 perforante, tratto unarmed, gruppo rissa; riga del Colpo con danno e Forza', () => {
        const c = build('Minotaur');
        const horns = byKey(c, 'horns');
        expect(horns).toHaveLength(1);
        expect([horns[0].damage, horns[0].damageType, horns[0].category, horns[0].group]).toEqual(['1d8', 'piercing', 'unarmed', 'brawling']);
        expect(horns[0].traits).toContain('unarmed');
        const l = line(c, horns[0].id);
        expect(l.damageText).toMatch(/1d8/);
        expect(l.strikeTraits).toContain('unarmed');
    });
    it('calcolato come gli altri Colpi senz\'armi: stesso bonus d\'attacco del Pugno, Forza nel danno, fasce di striking dalle fasce', () => {
        const empty = createEmptyCharacter();
        const strong = build('Minotaur', undefined, 12, [], { abilityBoosts: { ...empty.abilityBoosts, class: 'str', free: ['str'], levelUp: { 5: ['str'], 10: ['str'] } } } as Partial<Character>);
        expect(Math.floor((strong.abilityScores.str - 10) / 2)).toBe(4);
        const hornsId = byKey(strong, 'horns')[0].id;
        const horns = line(strong, hornsId);
        const fist = line(strong, 'fist');
        // stesse competenza, caratteristica e bonus: l'attacco delle Corna e' quello del Pugno
        expect(horns.baseAttackBonus).toBe(fist.baseAttackBonus);
        expect(horns.baseAttackBonus).toBeGreaterThan(0);
        // la Forza (+4) entra nel danno come per il Pugno: stesso bonus fisso (Forza + specializzazione nelle armi del Guerriero), non 0
        const flat = (text: string) => Number(/\d+d\d+\s*\+\s*(\d+)/.exec(text)?.[1]);
        expect(flat(horns.damageText)).toBe(flat(fist.damageText));
        expect(flat(horns.damageText)).toBeGreaterThanOrEqual(4);
        // con le fasce da polso con striking i dadi delle Corna passano a 2d8, come quelli del Pugno
        const wrapped = recalculateCharacter({
            ...strong,
            equipment: [...strong.equipment, { id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', bulk: 0, invested: true, runes: { strikingRune: 'striking' } } as never],
        } as Character);
        expect(line(wrapped, hornsId).damageText).toMatch(/2d8/);
    });
    it('altre stirpi con la capacita\' che concedono: Tengu (becco 1d6 finesse), Lucertoloide (artiglio 1d4 agile), Uomotopo (fauci 1d4), Sarangay (corna 1d6 spinta)', () => {
        expect(byKey(build('Tengu'), 'beak').map(w => [w.damage, w.traits.join('/')])).toEqual([['1d6', 'finesse/unarmed']]);
        expect(byKey(build('Lizardfolk'), 'claw').map(w => [w.damage, w.damageType])).toEqual([['1d4', 'slashing']]);
        expect(byKey(build('Ratfolk'), 'jaws').map(w => w.damage)).toEqual(['1d4']);
        expect(byKey(build('Sarangay'), 'horns').map(w => [w.damage, w.traits.includes('shove')])).toEqual([['1d6', true]]);
    });
    it('Anadi: le fauci (predicato sulla forma, Forma ibrida / ragno): senza scegliere la forma non compaiono', () => {
        expect(byKey(build('Anadi'), 'fangs')).toEqual([]);
    });
    it('regola Strike con predicato NON soddisfatto: assente (Nagaji sacro non ha le zanne «not sacred-nagaji»)', () => {
        expect(strikes(build('Nagaji', 'Sacred Nagaji')).some(w => w.name === 'Fangs')).toBe(false);
        expect(strikes(build('Nagaji', 'Hooded Nagaji')).some(w => w.name === 'Fangs')).toBe(true);
    });
    it('una stirpe che NON concede la capacita\' non la riceve dalla cartella (Coboldo: niente fauci; con Strongjaw solo quelle dell\'eredita\')', () => {
        expect(strikes(build('Kobold'))).toEqual([]);
        expect(strikes(build('Kobold', 'Strongjaw Kobold')).map(w => w.id)).toEqual(['granted-strongjaw-kobold-jaws']);
    });
    it('invariante del livello del builder: il livello sale e scende senza perdere ne\' duplicare il Colpo e senza toccare i talenti', () => {
        // Le capacita\' di stirpe con Strike sono di livello 0-1 (le Corna del Minotauro: 1) e nessun talento le concede con GrantItem (verificato
        // sul JSON), quindi qui il livello non puo\' far sparire il Colpo: si prova che il ciclo su/giu\' lo lascia uno solo e intatto.
        const mino = build('Minotaur', undefined, 5);
        expect(byKey(mino, 'horns')).toHaveLength(1);
        const down = recalculateCharacter({ ...mino, level: 1 } as Character);
        expect(byKey(down, 'horns')).toHaveLength(1);
        const up = recalculateCharacter({ ...down, level: 12 } as Character);
        expect(byKey(up, 'horns')).toHaveLength(1);
        expect(up.feats).toEqual(mino.feats);
    });
    it('le regole Strike di stirpe non passano per i calcoli difensivi/di CA (nessun effetto collaterale)', () => {
        const plain = build('Human');
        const mino = build('Minotaur');
        expect(mino.resistances).toEqual(plain.resistances);
        expect(mino.armorClass).toEqual(plain.armorClass);
    });
});

describe('Effetto collaterale voluto di `self:heritage`: Morphic Strike (Yaoguai) da il Colpo dell\'eredita\' giusta', () => {
    it('Nato dall\'Animale: artiglio; Nato dal Celestiale: tocco spirituale; nessuno dei due senza il talento', () => {
        const names = (c: Character) => strikes(c).map(w => w.name);
        const animal = build('Yaoguai', 'Born of Animal', 1, ['Morphic Strike']);
        const celestial = build('Yaoguai', 'Born of Celestial', 1, ['Morphic Strike']);
        expect(names(animal)).toEqual(['Claw']);
        expect(names(celestial)).toEqual(['Spirit Touch']);
        expect(names(build('Yaoguai', 'Born of Animal', 1))).toEqual([]);
    });
});

describe('Goring Charge (Minotauro 9): sanguinamento persistente a pulsante sul Colpo di Corna', () => {
    const mino = build('Minotaur', undefined, 9, ['Goring Charge']);
    const ticks = (c: Character, id: string) => {
        const w = strikes(c).find(x => x.id === id)!;
        expect(w).toBeDefined();
        return getWeaponOptionalModifiers(c, w, undefined, undefined, `test:${id}`);
    };
    it('le Corna del Minotauro hanno il pulsante: 1d6 sanguinamento persistente, con la condizione (mosso almeno 6 m) scritta, non nel totale', () => {
        const hornsId = strikes(mino).find(w => w.id.endsWith('-horns'))!.id;
        const m = ticks(mino, hornsId).find(x => x.id.includes('strike-goring-charge'))!;
        expect(m).toBeDefined();
        expect(m.bonus).toBe(0);
        expect(m.dice).toBeUndefined();
        expect(m.persistentRoll).toMatchObject({ base: '1d6', damageType: 'bleed', multiplies: true, criticalOnly: false });
        expect(m.source).toBe('Goring Charge (moved 20+ feet)');
        expect(m.sourceIt).toBe('Incornata in Carica (mosso di almeno 6 m)');
    });
    it('non su altri Colpi: pugno, ne\' sulle corna di un\'altra fonte (Fauno cornuto)', () => {
        const faun = build('Faun', 'Horned Faun', 9, ['Goring Charge']);
        const faunHorns = strikes(faun).find(w => w.id.endsWith('-horns'))!;
        expect(ticks(faun, faunHorns.id).some(x => x.id.includes('strike-goring-charge'))).toBe(false);
        const fist = getWeaponOptionalModifiers(mino, getFistWeapon(mino), undefined, undefined, 'test:fist');
        expect(fist.some(x => x.id.includes('strike-goring-charge'))).toBe(false);
    });
    it('senza il talento o sotto il suo livello non c\'e\'', () => {
        const hornsId = strikes(mino).find(w => w.id.endsWith('-horns'))!.id;
        expect(ticks(build('Minotaur', undefined, 9), hornsId).some(x => x.id.includes('strike-goring-charge'))).toBe(false);
        expect(ticks(build('Minotaur', undefined, 5, ['Goring Charge']), hornsId).some(x => x.id.includes('strike-goring-charge'))).toBe(false);
    });
});

/** Un talento con la scelta gia' fatta (`choices` come elenco + `choiceMap` coi nomi dei flag, come li salva la scheda) */
const featPicked = (name: string, choiceMap: Record<string, string>): CharacterFeat =>
    ({ ...featEntry(name), choices: Object.values(choiceMap), choiceMap } as CharacterFeat);

describe('Colpi di stirpe modificati da eredita\' e talenti (ItemAlteration e override di dado)', () => {
    it('Minotauro Cornine: Corna 1d6 e tratto agile (override del dado + ItemAlteration); il Minotauro comune resta 1d8 senza agile', () => {
        const little = byKey(build('Minotaur', 'Littlehorn Minotaur'), 'horns')[0];
        expect([little.damage, little.traits.includes('agile')]).toEqual(['1d6', true]);
        const normal = byKey(build('Minotaur'), 'horns')[0];
        expect([normal.damage, normal.traits.includes('agile')]).toEqual(['1d8', false]);
        // la riga del Colpo (agile: MAP ridotto)
        expect(line(build('Minotaur', 'Littlehorn Minotaur'), little.id).isAgile).toBe(true);
    });
    it('Vicious Incisors (Uomotopo): fauci 1d6 con backstabber; senza il talento 1d4', () => {
        const j = byKey(build('Ratfolk', undefined, 1, ['Vicious Incisors']), 'jaws')[0];
        expect([j.damage, j.traits.includes('backstabber')]).toEqual(['1d6', true]);
        const base = byKey(build('Ratfolk'), 'jaws')[0];
        expect([base.damage, base.traits.includes('backstabber')]).toEqual(['1d4', false]);
    });
    it('Tengu Dogtooth: becco deadly-d8; non sul pugno, non sul Tengu comune', () => {
        const dog = build('Tengu', 'Dogtooth Tengu');
        expect(byKey(dog, 'beak')[0].traits).toContain('deadly-d8');
        expect(getFistWeapon(dog).traits).not.toContain('deadly-d8');
        expect(byKey(build('Tengu'), 'beak')[0].traits).not.toContain('deadly-d8');
    });
    it('Iruxi Armaments, scelta Artigli: artiglio 1d6 con versatile-p (tag lizardfolk-claws dalla capacita\'); con la scelta Zanne gli artigli restano 1d4', () => {
        const claws = (pick: string) => byKey(build('Lizardfolk', undefined, 1, [], { feats: [featPicked('Iruxi Armaments', { iruxiArmaments: pick })] }), 'claw')[0];
        const c = claws('claw');
        expect([c.damage, c.traits.includes('versatile-p')]).toEqual(['1d6', true]);
        const f = claws('fangs');
        expect([f.damage, f.traits.includes('versatile-p')]).toEqual(['1d4', false]);
    });
    it('Iruxi Armaments preso piu\' volte: ogni voce legge la SUA scelta (Artigli e Zanne in tutti e due gli ordini; tre prese)', () => {
        const feats = (...picks: string[]) => picks.map((p, i) => ({ ...featPicked('Iruxi Armaments', { iruxiArmaments: p }), level: 1 + i * 4 }) as CharacterFeat);
        const claw = (...picks: string[]) => byKey(build('Lizardfolk', undefined, 9, [], { feats: feats(...picks) }), 'claw')[0];
        for (const order of [['claw', 'fangs'], ['fangs', 'claw']]) {
            const c = claw(...order);
            expect([c.damage, c.traits.includes('versatile-p')]).toEqual(['1d6', true]);
            const ids = strikes(build('Lizardfolk', undefined, 9, [], { feats: feats(...order) })).map(w => w.id.replace('granted-', '')).sort();
            expect(ids).toEqual(['claws-claw', 'iruxi-armaments-fangs']);
        }
        const three = build('Lizardfolk', undefined, 9, [], { feats: feats('claw', 'fangs', 'tail') });
        expect(strikes(three).map(w => w.id.replace('granted-', '')).sort()).toEqual(['claws-claw', 'iruxi-armaments-fangs', 'iruxi-armaments-tail']);
        expect(byKey(three, 'claw')[0].damage).toBe('1d6');
        // Zanne e Coda senza Artigli: l'artiglio resta 1d4
        expect(claw('fangs', 'tail').damage).toBe('1d4');
    });
    describe('Fearsome Fangs (Ursine Avenger Form) sulle zanne di Iruxi: ordine di Foundry (passo di dado dell\'oggetto, poi override)', () => {
        const ff = (effectOn: boolean) => build('Lizardfolk', undefined, 16, [], {
            feats: [featPicked('Iruxi Armaments', { iruxiArmaments: 'claw' }), { ...featEntry('Fearsome Fangs'), level: 16 } as CharacterFeat],
            activeToggles: effectOn ? ['self:effect:ursine-avenger-form'] : [],
        });
        it('con il talento e l\'effetto SPENTO: l\'artiglio e\' quello di Iruxi (1d6), l\'override non vale', () => {
            expect(byKey(ff(false), 'claw')[0].damage).toBe('1d6');
        });
        it('con il talento e l\'effetto ACCESO: l\'override imposta d8 (1d8, non 1d10: niente passo sopra l\'override)', () => {
            const c = byKey(ff(true), 'claw')[0];
            expect(c.damage).toBe('1d8');
            expect(c.traits).toContain('versatile-p');
        });
        it('senza Iruxi, l\'effetto acceso porta l\'artiglio base da 1d4 a 1d8', () => {
            const only = build('Lizardfolk', undefined, 16, [], { feats: [{ ...featEntry('Fearsome Fangs'), level: 16 } as CharacterFeat], activeToggles: ['self:effect:ursine-avenger-form'] });
            expect(byKey(only, 'claw')[0].damage).toBe('1d8');
        });
    });
});

describe('Slug del Colpo dalla regola Strike (`slug`), non dal tipo base: Goblin Razortooth e Fang Sharpener', () => {
    const jaws = (c: Character) => byKey(c, 'jaws')[0];
    it('senza Fang Sharpener: fauci 1d6 con finesse', () => {
        const j = jaws(build('Goblin', 'Razortooth Goblin'));
        expect([j.damage, j.traits.includes('finesse')]).toEqual(['1d6', true]);
    });
    it('con Fang Sharpener: 1d8 (DamageDice upgrade su razortooth-jaws-damage) e senza finesse (ItemAlteration remove su item:slug:razortooth-jaws)', () => {
        const j = jaws(build('Goblin', 'Razortooth Goblin', 1, ['Fang Sharpener']));
        expect([j.damage, j.traits.includes('finesse')]).toEqual(['1d8', false]);
    });
    it('il cambio di slug non muove gli id: l\'id resta quello del tipo base (e Goring Charge continua a riconoscere le Corna)', () => {
        const j = jaws(build('Goblin', 'Razortooth Goblin'));
        expect(j.id).toBe('granted-razortooth-goblin-jaws');
        expect(byKey(build('Minotaur'), 'horns')[0].id).toBe('granted-horns-minotaur-horns');
    });
    it('lo slug della regola vale anche per i predicati dei modificatori (item:slug:razortooth-jaws), non solo per le alterazioni', () => {
        const c = build('Goblin', 'Razortooth Goblin', 1, ['Fang Sharpener']);
        const razor = jaws(c);
        expect(razor.ruleSlug).toBe('razortooth-jaws');
        const pw = buildPredicateWeapon(c, razor, undefined);
        // il FlatModifier di Fang Sharpener (sanguinamento sul critico) e' legato a item:slug:razortooth-jaws: ora vale; item:slug:jaws (nome) non piu'
        expect(weaponAtomOutcome('item:slug:razortooth-jaws', pw)).toBe('pass');
        expect(evaluateWeaponPredicate({ or: ['item:slug:irongut-jaws', 'item:slug:razortooth-jaws'] }, pw)).toBe('pass');
        expect(weaponAtomOutcome('item:slug:jaws', pw)).toBe('fail');
        // id e nome restano quelli di prima
        expect([razor.id, razor.name]).toEqual(['granted-razortooth-goblin-jaws', 'Jaws']);
    });
    it('un Colpo senza slug di regola non cambia: lo slug resta quello del nome (fauci del Ratfolk, Spada lunga)', () => {
        const rat = jaws(build('Ratfolk'));
        expect(rat.ruleSlug).toBeUndefined();
        expect(weaponAtomOutcome('item:slug:jaws', buildPredicateWeapon(build('Ratfolk'), rat, undefined))).toBe('pass');
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(weaponAtomOutcome('item:slug:longsword', buildPredicateWeapon(build('Human'), sword, undefined))).toBe('pass');
        expect(weaponAtomOutcome('item:slug:jaws', buildPredicateWeapon(build('Human'), sword, undefined))).toBe('fail');
    });
    it('Irongut con Fang Sharpener: le fauci del talento (slug irongut-jaws) hanno 1d4 e NON prendono le alterazioni del Razortooth (nemmeno il passo di dado)', () => {
        const j = strikes(build('Goblin', 'Irongut Goblin', 1, ['Fang Sharpener'])).find(w => w.id.endsWith('-jaws'))!;
        expect(j.ruleSlug).toBe('irongut-jaws');
        expect(j.damage).toBe('1d4');
    });
    it('il remove del Razortooth tocca SOLO le sue fauci: un altro Colpo «jaws» con finesse (fauci del Ghoul) lo conserva', () => {
        const c = build('Goblin', 'Razortooth Goblin', 2, ['Fang Sharpener', 'Ghoul Dedication']);
        const all = strikes(c);
        const razor = all.find(w => w.id === 'granted-razortooth-goblin-jaws')!;
        const ghoul = all.find(w => w.id.includes('ghoul') && w.id.endsWith('jaws'))!;
        expect([razor.damage, razor.traits.includes('finesse')]).toEqual(['1d8', false]);
        expect(ghoul).toBeDefined();
        expect(ghoul.traits).toContain('finesse');
    });
});

describe('alterStrike (regole sintetiche): limiti di Foundry sui passi di dado', () => {
    const base = build('Human');
    const facts = buildSheetFacts(base);
    const strike = { ...getFistWeapon(base), name: 'Horns', damage: '1d4', traits: ['unarmed'] };
    const src = { kind: 'feat' as const, id: 'x', name: 'X', slug: 'x' };
    const ia = (mode: string, property: string, value?: string): ActiveRule => ({ rule: { key: 'ItemAlteration', itemType: 'weapon', mode, property, predicate: ['item:slug:horns'], ...(value ? { value } : {}) }, source: src, selections: {} });
    const dd = (override: Record<string, unknown>): ActiveRule => ({ rule: { key: 'DamageDice', selector: 'horns-damage', override }, source: src, selections: {} });
    const alter = (rules: ActiveRule[]) => alterStrike(strike as never, 'horns', new Set(), rules, facts).damage;
    it('un aumento di ItemAlteration + un upgrade di DamageDice sullo stesso Colpo: d6, non d8 (dopo l\'aumento dell\'oggetto niente passi)', () => {
        expect(alter([ia('upgrade', 'damage-dice-faces'), dd({ upgrade: true })])).toBe('1d6');
    });
    it('due aumenti di ItemAlteration valgono una volta sola', () => {
        expect(alter([ia('upgrade', 'damage-dice-faces'), ia('upgrade', 'damage-dice-faces')])).toBe('1d6');
    });
    it('senza aumento dell\'oggetto: due upgrade di DamageDice = un solo passo (tetto per le armi)', () => {
        expect(alter([dd({ upgrade: true }), dd({ upgrade: true })])).toBe('1d6');
        expect(alter([dd({ upgrade: true })])).toBe('1d6');
    });
    it('dopo l\'aumento dell\'oggetto un downgrade di DamageDice non riduce (nessuna riduzione)', () => {
        expect(alter([ia('upgrade', 'damage-dice-faces'), dd({ downgrade: true })])).toBe('1d6');
    });
    it('l\'override dieSize vince per ultimo: aumento + override d8 = d8', () => {
        expect(alter([ia('upgrade', 'damage-dice-faces'), dd({ dieSize: 'd8' })])).toBe('1d8');
    });
    it('tratti: add e remove', () => {
        const traits = (rules: ActiveRule[]) => alterStrike({ ...strike, traits: ['unarmed', 'finesse'] } as never, 'horns', new Set(), rules, facts).traits;
        expect(traits([ia('add', 'traits', 'agile')])).toEqual(['unarmed', 'finesse', 'agile']);
        expect(traits([ia('remove', 'traits', 'finesse')])).toEqual(['unarmed']);
        expect(traits([ia('remove', 'traits', 'agile')])).toEqual(['unarmed', 'finesse']);
    });
});

describe('Nato dall\'Oggetto (Morphic Strike): il tipo di danno viene dalla scelta, mai dalla stringa grezza', () => {
    const born = (pick?: string) => build('Yaoguai', 'Born of Item', 1, [], { feats: [pick ? featPicked('Morphic Strike', { objectDamageType: pick }) : featEntry('Morphic Strike')] });
    it('con la scelta fatta: contundente o tagliente', () => {
        const s = strikes(born('slashing')).find(w => w.id.endsWith('striking-surface'))!;
        expect([s.damage, s.damageType]).toEqual(['1d8', 'slashing']);
        expect(strikes(born('bludgeoning')).find(w => w.id.endsWith('striking-surface'))!.damageType).toBe('bludgeoning');
    });
    it('senza la scelta il Colpo non c’è ancora (lo chiede la casella del talento): mai un Colpo senza tipo', () => {
        expect(strikes(born()).filter(w => w.id.endsWith('striking-surface'))).toEqual([]);
        expect(JSON.stringify(strikes(born()))).not.toContain('{item|');
    });
});

describe('Sputo Velenoso: nessun gruppo ne\' specializzazione critica; nomi italiani dei Colpi nuovi', () => {
    it('lo Sputo non ha gruppo (non e\' «rissa») e non mostra la specializzazione critica', () => {
        const hooded = build('Nagaji', 'Hooded Nagaji');
        const spit = strikes(hooded).find(w => w.id.endsWith('venom-spit'))!;
        expect(spit.group ?? '').toBe('');
    });
    it('Tocco Spirituale, Radice, Superficie d\'Urto (nomi dai dati)', () => {
        expect(strikes(build('Yaoguai', 'Born of Celestial', 1, ['Morphic Strike']))[0].nameIt).toBe('Tocco Spirituale');
        expect(strikes(build('Yaoguai', 'Born of Vegetation', 1, ['Morphic Strike']))[0].nameIt).toBe('Radice');
        expect(strikes(build('Yaoguai', 'Born of Item', 1, [], { feats: [featPicked('Morphic Strike', { objectDamageType: 'bludgeoning' })] }))[0].nameIt).toBe('Superficie d\'Urto');
    });
});

describe('Difetto preesistente: lo Sputo Velenoso del Nagaji Incappucciato non e\' «Aculei»', () => {
    const hooded = build('Nagaji', 'Hooded Nagaji');
    it('il Colpo e\' lo Sputo Velenoso a distanza (veleno, 1d4, gittata 10), non gli aculei della Strega', () => {
        const spit = strikes(hooded).find(w => w.id.endsWith('venom-spit'));
        expect(spit).toBeDefined();
        expect(strikes(hooded).some(w => w.id.endsWith('quills'))).toBe(false);
        expect([spit!.name, spit!.nameIt, spit!.damage, spit!.damageType, spit!.range]).toEqual(['Venom Spit', 'Sputo Velenoso', '1d4', 'poison', 10]);
    });
});
