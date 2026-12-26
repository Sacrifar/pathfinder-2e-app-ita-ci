/**
 * Talenti di archetipo (non multiclasse) che insegnano un incantesimo di focalizzazione. La Riserva ha un punto per incantesimo di
 * focalizzazione, al massimo 3 (Player Core p. 298); i trucchetti non ne danno.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getSpellIdByName } from './magusSpellcasting';
import { getFocusSpellSource } from './spellSources';
import { parseFeatChoices } from './featChoiceParsing';
import { getAllArcaneSchools } from './wizardArcaneSchool';

const loaded = (name: string) => getFeats().find(x => x.name === name)!;

function feat(name: string, level: number, spell?: string, bySlug = false): CharacterFeat {
    const f = loaded(name);
    const key = bySlug ? f.id : f.rawId || f.id;
    return {
        featId: key, level, source: 'class', slotType: 'archetype',
        ...(spell ? { choiceMap: { archetypeSpell: spell }, choices: [spell] } : {}),
    } as CharacterFeat;
}

function hero(cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass({
        ...c, level, classId: getClassIdByName(cls)!, variantRules: { ...c.variantRules, freeArchetype: true }, feats, ...extra,
    } as Character)));
}

const id = (name: string) => getSpellIdByName(name)!;
const focus = (c: Character) => c.spellcasting?.focusSpells ?? [];
const pool = (c: Character) => c.spellcasting?.focusPool?.max ?? 0;
const numbersOf = (c: Character, spell: string) => {
    const s = getFocusSpellSource(c, id(spell));
    return s && [s.tradition, s.keyAbility];
};

interface Case {
    feat: string;
    level: number;
    dedication: string;
    /** Points the Dedication gives on its own (devotion sources) */
    own: number;
    spell: string;
    numbers?: [string, string];
}

const CASES: Case[] = [
    { dedication: 'Beastmaster Dedication', feat: 'Heal Animal', level: 4, own: 0, spell: 'Heal Animal', numbers: ['primal', 'cha'] },
    { dedication: 'Dragon Disciple Dedication', feat: 'Wings of the Dragon', level: 12, own: 0, spell: 'Dragon Wings', numbers: ['arcane', 'cha'] },
    { dedication: 'Hallowed Necromancer Dedication', feat: 'Positive Luminance', level: 8, own: 1, spell: 'Vital Luminance', numbers: ['divine', 'cha'] },
    { dedication: 'Shadowcaster Dedication', feat: 'Disciple of Shade', level: 6, own: 1, spell: 'Inscrutable Mask', numbers: ['divine', 'cha'] },
    { dedication: 'Shadowcaster Dedication', feat: 'Unending Emptiness', level: 14, own: 1, spell: 'Darklight', numbers: ['divine', 'cha'] },
    { dedication: 'Rivethun Emissary Dedication', feat: 'Manifold Conduit', level: 12, own: 1, spell: 'Entreat the Many', numbers: ['divine', 'wis'] },
    { dedication: 'Stellar Dancer Dedication', feat: 'Dance of the Guiding Lights', level: 4, own: 0, spell: 'Zenith Star', numbers: ['primal', 'cha'] },
    { dedication: 'Stellar Dancer Dedication', feat: 'Figure of the Burning Star', level: 12, own: 0, spell: 'Asterism', numbers: ['primal', 'cha'] },
    { dedication: 'Wildspell Dedication', feat: 'Mana Detonation', level: 18, own: 1, spell: 'Arcane Explosion', numbers: ['arcane', 'int'] },
    { dedication: 'Crystal Keeper Dedication', feat: 'Crystal Ward Spells', level: 4, own: 0, spell: 'Electrified Crystal Ward', numbers: ['arcane', 'int'] },
];

describe('Talenti di archetipo con un incantesimo di focalizzazione fisso', () => {
    for (const bySlug of [false, true]) {
        it.each(CASES)(`$feat: incantesimo e 1 Punto (salvato per ${bySlug ? 'slug' : '_id'})`, ({ dedication, feat: name, level, own, spell, numbers }) => {
            const c = hero('Fighter', level, [feat(dedication, 2, undefined, bySlug), feat(name, level, undefined, bySlug)]);
            expect(focus(c)).toContain(id(spell));
            expect(pool(c)).toBe(own + 1);
            if (numbers) expect(numbersOf(c, spell)).toEqual(numbers);
            // sotto il livello del talento: niente incantesimo, il talento resta
            const low = recalculateCharacter({ ...c, level: level - 1 });
            expect(focus(low)).not.toContain(id(spell));
            expect(low.feats).toHaveLength(c.feats.length);
        });
    }

    it('Wildspell Dedication: Spellsurge costa un Punto, quindi la Riserva lo ha', () => {
        const c = hero('Fighter', 12, [feat('Wildspell Dedication', 12)]);
        expect(focus(c)).toContain(id('Spellsurge'));
        expect(pool(c)).toBe(1);
    });

    it('chi lancia usa i propri numeri dove il talento non ne dà (Positive Luminance di un Mago)', () => {
        const c = hero('Wizard', 8, [feat('Hallowed Necromancer Dedication', 2), feat('Positive Luminance', 8)]);
        expect(focus(c)).toContain(id('Vital Luminance'));
        expect(numbersOf(c, 'Vital Luminance')).toEqual(['arcane', 'int']);
    });

    it('Rites of Liberation: due incantesimi, due Punti', () => {
        const c = hero('Fighter', 14, [feat('Broken Chain Dedication', 12), feat('Rites of Liberation', 14)]);
        expect(focus(c)).toEqual(expect.arrayContaining([id('Unimpeded Stride'), id('Word of Freedom')]));
        expect(pool(c)).toBe(2);
    });

    it('Thrall Charger: trucchetto di tomba, nessun Punto, occulto su Intelligenza', () => {
        const c = hero('Fighter', 4, [feat('Necromancer Dedication', 2), feat('Thrall Charger', 4)]);
        expect(focus(c)).toContain(id('Thrall Charge'));
        expect(pool(c)).toBe(0);
        expect(numbersOf(c, 'Thrall Charge')).toEqual(['occult', 'int']);
    });

    it('lo stesso incantesimo da due talenti dà un Punto solo', () => {
        const c = hero('Fighter', 8, [feat('Stellar Dancer Dedication', 2), feat('Dance of the Guiding Lights', 4), feat("Night's Glow", 8, 'Zenith Star')]);
        expect(focus(c)).toEqual([id('Zenith Star')]);
        expect(pool(c)).toBe(1);
    });
});

/** La classe ha già quell'incantesimo: il talento d'archetipo non ne fa un secondo, e toglierlo non toglie quello di classe */
describe('Niente doppi con la classe', () => {
    const domainFeat = { ...feat('Domain Initiate', 1), slotType: 'class', choiceMap: { domain: 'star' }, choices: ['star'] } as CharacterFeat;
    const OWNERS = [
        {
            name: 'Stregone draconico (Stirpe Superiore) e Ali del Drago', cls: 'Sorcerer', level: 12, extra: { classSpecializationId: 'bloodline_draconic' },
            own: [{ ...feat('Greater Bloodline', 10), slotType: 'class' } as CharacterFeat], dedication: 'Dragon Disciple Dedication', added: 'Wings of the Dragon', spell: 'Dragon Wings',
        },
        {
            name: 'Chierico del dominio delle stelle e Danza delle Luci Guida', cls: 'Cleric', level: 8, extra: {},
            own: [domainFeat], dedication: 'Stellar Dancer Dedication', added: 'Dance of the Guiding Lights', spell: 'Zenith Star',
        },
        {
            name: 'Druido dell\'ordine animale e Guarire Animale', cls: 'Druid', level: 8, extra: { classSpecializationId: 'order_animal' },
            own: [] as CharacterFeat[], dedication: 'Beastmaster Dedication', added: 'Heal Animal', spell: 'Heal Animal',
        },
    ];

    it.each(OWNERS)('$name', ({ cls, level, extra, own, dedication, added, spell }) => {
        const before = hero(cls, level, [...own, feat(dedication, 2)], extra);
        expect(focus(before)).toContain(id(spell));
        const addedFeat = feat(added, level);
        const c = hero(cls, level, [...own, feat(dedication, 2), addedFeat], extra);
        expect(focus(c).filter(s => s === id(spell))).toHaveLength(1);
        expect(pool(c)).toBe(pool(before));
        expect(numbersOf(c, spell)).toEqual(numbersOf(before, spell));
        // tolto il talento, l'incantesimo di classe resta già al primo ricalcolo
        const removed = recalculateCharacter({ ...c, feats: c.feats.filter(f => f.featId !== addedFeat.featId) });
        expect(focus(removed)).toContain(id(spell));
        expect(pool(removed)).toBe(pool(before));
    });

    it.each(OWNERS.filter(o => o.own.length))('$name: l\'incantesimo di classe arriva dopo il talento', ({ cls, level, extra, own, dedication, added, spell }) => {
        const first = hero(cls, level, [feat(dedication, 2), feat(added, level)], extra);
        expect(focus(first)).toContain(id(spell));
        const c = recalculateCharacter({ ...first, feats: [...first.feats, ...own] });
        expect(focus(c).filter(s => s === id(spell))).toHaveLength(1);
        expect(pool(c)).toBe(pool(hero(cls, level, [...own, feat(dedication, 2)], extra)));
    });

    it('Ali del Drago senza la stirpe: arcane su Carisma anche per un Chierico', () => {
        const c = hero('Cleric', 12, [feat('Dragon Disciple Dedication', 2), feat('Wings of the Dragon', 12)]);
        expect(numbersOf(c, 'Dragon Wings')).toEqual(['arcane', 'cha']);
    });

    it('Ali del Drago di uno Stregone: incantesimo di stirpe, con i numeri dello Stregone', () => {
        const c = hero('Sorcerer', 12, [feat('Dragon Disciple Dedication', 2), feat('Wings of the Dragon', 12)], { classSpecializationId: 'bloodline_imperial' });
        const d = hero('Sorcerer', 12, [feat('Dragon Disciple Dedication', 2), feat('Wings of the Dragon', 12)], { classSpecializationId: 'bloodline_demonic' });
        expect(numbersOf(c, 'Dragon Wings')).toEqual(['arcane', 'cha']);
        expect(numbersOf(d, 'Dragon Wings')).toEqual(['divine', 'cha']);
    });
});

/**
 * Player Core p. 298: la Riserva ha un punto per incantesimo di focalizzazione, anche quando il talento dice solo «se non ne hai già
 * una, ottieni una Riserva di 1 Punto» (o non dice nulla). Qui il secondo incantesimo arriva da un altro archetipo (Guarire Animale).
 */
describe('Un Punto per ogni incantesimo di focalizzazione, anche da strade diverse', () => {
    const with_ = (name: string, level: number, choiceMap?: Record<string, string>): CharacterFeat =>
        ({ ...feat(name, level), ...(choiceMap ? { choiceMap, choices: Object.values(choiceMap) } : {}) }) as CharacterFeat;
    const school = getAllArcaneSchools().find(s => s.name === 'School of Battle Magic')!.id;
    const fixed = (name: string, level = 8): [string, CharacterFeat[]] => [name, [with_(name, level)]];
    const picked = (name: string, spell: string): [string, CharacterFeat[]] => [name, [with_(name, 8, { archetypeSpell: spell })]];

    const SECOND: [string, CharacterFeat[]][] = [
        ['Arcane School Spell', [with_('Wizard Dedication', 2, { school }), with_('Arcane School Spell', 4)]],
        fixed('Red Mantis School Spell'),
        ['Basic Bloodline Spell', [with_('Sorcerer Dedication', 2, { bloodline: 'draconic' }), with_('Basic Bloodline Spell', 4)]],
        ['First Revelation', [with_('Oracle Dedication', 2, { mystery: 'flames' }), with_('First Revelation', 4)]],
        ['Hybrid Study Spell', [with_('Magus Dedication', 2), with_('Hybrid Study Spell', 4, { hybridStudy: 'aRDNtB0mh6MMRSKf' })]],
        ['Shadow Magic', [with_('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' })]],
        fixed('Necrotic Bomber'), fixed('Spirit of the Beast'), fixed('Mantis Form'), fixed('Transcribe Moment'),
        fixed('Magic Warrior Aspect'), fixed('Magic Warrior Transformation'), fixed('Pin the Spears in the Lamb'),
        fixed('Glimpse the Netherworld'), fixed('Waking Dream'), fixed('Shielding Formation'), fixed("Vindicator's Judgment", 10),
        fixed('Immortal Lightness'), fixed("Achaekek's Grip"),
        picked("Chronomancer's Secrets", 'Stasis'), picked('Primal Guardian', 'Vicious Howl'), picked('Wyldsinger', 'Valiant Anthem'),
        picked('Seeker of Truths', 'Word of Truth'),
        ['Holy Bloom', [with_('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]],
    ];

    it.each(SECOND)('%s accanto a un altro incantesimo: 2 incantesimi, 2 Punti', (_name, feats) => {
        // Isolate each spell from any extra points its own Dedication would give.
        const isolated = feats.map(f => ({ ...f, customSlot: true }));
        const alone = hero('Fighter', 12, isolated);
        expect(focus(alone)).toHaveLength(1);
        expect(pool(alone)).toBe(1);
        const both = hero('Fighter', 12, [...isolated, feat('Beastmaster Dedication', 2), feat('Heal Animal', 12)]);
        expect(focus(both)).toHaveLength(2);
        expect(pool(both)).toBe(2);
    });

    it('Basic Bloodline Spell e Ali del Drago: 2 Punti', () => {
        const c = hero('Fighter', 12, [with_('Sorcerer Dedication', 2, { bloodline: 'draconic' }), with_('Basic Bloodline Spell', 4), feat('Dragon Disciple Dedication', 2), feat('Wings of the Dragon', 12)]);
        expect(focus(c)).toHaveLength(2);
        expect(pool(c)).toBe(2);
    });

    it('Archdiabolic Usurpation: l\'incantesimo di dominio avanzato ha il suo Punto', () => {
        const c = hero('Fighter', 12, [feat('Infernal Pactbreaker Dedication', 2), with_('Diabolic Usurpation', 4, { diabolicDomain: 'tyranny' }), with_('Archdiabolic Usurpation', 12, { archdiabolicDomain: 'tyranny' })]);
        expect(focus(c)).toHaveLength(2);
        expect(pool(c)).toBe(2);
    });

    it('Claim Cardinal Domains: tanti Punti quanti incantesimi appresi, al massimo 3', () => {
        const c = hero('Fighter', 14, [with_('Godling Dedication', 2, { godlingDomain: 'fire' }), with_('Claim Cardinal Domains', 14, { claimedDomain1: 'moon', claimedDomain2: 'star', claimedDomain3: 'sun' })]);
        expect(focus(c).length).toBeGreaterThanOrEqual(3);
        expect(pool(c)).toBe(3);
    });
});

/** Il talento di dominio della classe e il talento d'archetipo danno lo stesso incantesimo: uno solo, un Punto */
describe('Campione e Oracolo con lo stesso incantesimo di dominio', () => {
    it.each([
        { name: 'Campione (Dominio della Divinità: stelle)', cls: 'Champion', extra: {}, own: ["Deity's Domain", { deitysDomain: 'star' }], dedication: 'Stellar Dancer Dedication', added: 'Dance of the Guiding Lights', pick: undefined, spell: 'Zenith Star' },
        { name: 'Oracolo (Acume del Dominio: luna)', cls: 'Oracle', extra: { classSpecializationId: 'mystery_flames' }, own: ['Domain Acumen', { domainAcumen: 'moon' }], dedication: 'Oatia Skysage Dedication', added: "Night's Glow", pick: 'Moonbeam', spell: 'Moonbeam' },
    ])('$name', ({ cls, extra, own, dedication, added, pick, spell }) => {
        const [ownName, ownChoice] = own as [string, Record<string, string>];
        const ownFeat = { ...feat(ownName, 2), slotType: 'class', choiceMap: ownChoice, choices: Object.values(ownChoice) } as CharacterFeat;
        const before = hero(cls, 8, [ownFeat, feat(dedication, 4)], extra);
        expect(focus(before)).toContain(id(spell));
        const addedFeat = feat(added, 8, pick);
        const c = hero(cls, 8, [ownFeat, feat(dedication, 4), addedFeat], extra);
        expect(focus(c).filter(s => s === id(spell))).toHaveLength(1);
        expect(pool(c)).toBe(pool(before));
        // il talento d'archetipo non cambia i numeri dell'incantesimo della classe
        expect(numbersOf(c, spell)).toEqual(numbersOf(before, spell));
        const removed = recalculateCharacter({ ...c, feats: c.feats.filter(f => f.featId !== addedFeat.featId) });
        expect(focus(removed)).toContain(id(spell));
        expect(pool(removed)).toBe(pool(before));
    });
});

const PICKS: { dedication: string; feat: string; level: number; options: [string, string]; numbers: [string, string] }[] = [
    { dedication: 'Oatia Skysage Dedication', feat: "Night's Glow", level: 6, options: ['Moonbeam', 'Zenith Star'], numbers: ['occult', 'int'] },
    { dedication: 'Oatia Skysage Dedication', feat: "Night's Shine", level: 12, options: ['Asterism', 'Touch of the Moon'], numbers: ['occult', 'int'] },
    { dedication: 'Starlit Sentinel Dedication', feat: 'Special Sentinel Technique', level: 4, options: ['Luminous Stardust Healing', 'Shining Starlight Attack'], numbers: ['arcane', 'cha'] },
];

describe('Talenti di archetipo con l\'incantesimo di focalizzazione a scelta', () => {
    it.each(PICKS)('$feat: offre i due incantesimi, quello scelto vale 1 Punto, preso due volte 2', ({ dedication, feat: name, level, options, numbers }) => {
        expect(parseFeatChoices(loaded(name)).find(c => c.flag === 'archetypeSpell')?.options?.map(o => o.value)).toEqual(options);
        const none = hero('Fighter', level, [feat(dedication, 2), feat(name, level)]);
        expect(pool(none)).toBe(0);
        const one = hero('Fighter', level, [feat(dedication, 2), feat(name, level, options[1], true)]);
        expect(focus(one)).toEqual([id(options[1])]);
        expect(pool(one)).toBe(1);
        expect(numbersOf(one, options[1])).toEqual(numbers);
        const two = hero('Fighter', level + 2, [feat(dedication, 2), feat(name, level, options[0]), feat(name, level + 2, options[1])]);
        expect(focus(two)).toEqual([id(options[0]), id(options[1])]);
        expect(pool(two)).toBe(2);
    });
});
