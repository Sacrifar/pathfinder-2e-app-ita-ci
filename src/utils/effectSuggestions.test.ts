import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getEffectLibrary } from '../data/effectLibrary';
import { getArmor, getFeats, getGear, getShields, getSpells, getWeapons } from '../data/pf2e-loader';
import { getEffectSourceRule, getSuggestedEffects } from './effectSuggestions';
import { EFFECTS_WITHOUT_SOURCE } from './__fixtures__/effectsWithoutSource';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (level = 5, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level, ...extra } as Character);
const spellId = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`spell ${name} missing`);
    return s.id;
};
const itemOf = (name: string): EquippedItem => {
    const all = [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as Array<{ id: string; name: string }>;
    const it = all.find(x => x.name === name);
    if (!it) throw new Error(`item ${name} missing`);
    return { id: it.id, instanceId: `i-${it.id}`, name: it.name, bulk: 0, quantity: 1 } as EquippedItem;
};
const withSpells = (known: string[], extra: Record<string, unknown> = {}): Partial<Character> => ({
    spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: known.map(spellId), ...extra } as Character['spellcasting'],
});
const names = (c: Character) => getSuggestedEffects(c).map(s => s.def.name);

describe('effect suggestions', () => {
    it('suggests nothing for a character with no matching source', () => {
        expect(getSuggestedEffects(base())).toEqual([]);
    });

    it('suggests the effect of a known spell, a prepared spell, an innate spell and a focus spell', () => {
        expect(names(base(5, withSpells(['Resist Energy'])))).toEqual(['Resist Energy']);
        const prepared = withSpells([], { preparedSlots: { 1: [{ spellId: spellId('Bless') }, { spellId: null }] } });
        expect(names(base(5, prepared))).toEqual(['Bless']);
        const innate = withSpells([], { innateSpells: [{ spellId: spellId('Heroism'), uses: 1, maxUses: 1, source: 'x', sourceType: 'feat' }] });
        expect(names(base(5, innate))).toEqual(['Heroism']);
        expect(names(base(5, withSpells([], { focusSpells: [spellId('Soothe')] })))).toEqual(['Soothe']);
        const found = getSuggestedEffects(base(5, withSpells(['Bless'])));
        expect(found[0]).toMatchObject({ sourceType: 'spell', sourceNames: ['Bless'] });
    });

    it('suggests an item effect from the inventory, only while the quantity is above zero', () => {
        const elixir = itemOf("Cheetah's Elixir (Lesser)");
        expect(names(base(5, { equipment: [elixir] }))).toEqual(["Cheetah's Elixir (Lesser)"]);
        expect(names(base(5, { equipment: [{ ...elixir, quantity: 0 }] }))).toEqual([]);
        // The Greater elixir is not the Lesser one
        expect(names(base(5, { equipment: [itemOf("Cheetah's Elixir (Greater)")] }))).toEqual(["Cheetah's Elixir (Greater)"]);
        expect(getSuggestedEffects(base(5, { equipment: [elixir] }))[0].sourceType).toBe('item');
    });

    it('suggests a feat effect by Foundry id and by slug, and ignores feats above the current level', () => {
        // Dueling Parry: a feat effect without an Aura (an own-aura effect such as Aura of Life is hidden: it is already a situational toggle)
        const feat = getFeats().find(f => f.name === 'Dueling Parry')!;
        const entry = (featId: string, level: number) => ({ featId, level, source: 'class', intBonusSkills: {} }) as unknown as Character['feats'][number];
        expect(names(base(10, { feats: [entry(feat.rawId!, 8)] }))).toEqual(['Dueling Parry']);
        expect(names(base(10, { feats: [entry(feat.id, 8)] }))).toEqual(['Dueling Parry']);
        // Builder invariant: the feat stays on the sheet but does not count above the current level
        expect(names(base(4, { feats: [entry(feat.rawId!, 8)] }))).toEqual([]);
        expect(names(base(10, { feats: [entry(feat.rawId!, 8)] }))).toHaveLength(1);
    });

    it('does not suggest the effect of an own aura that the sheet already offers as a situational toggle (Aura of Life)', () => {
        const feat = getFeats().find(f => f.name === 'Aura of Life')!;
        const entry = { featId: feat.rawId!, level: 8, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        expect(names(base(10, { feats: [entry] }))).toEqual([]);
    });

    it('Inspire Heroics needs Fortissimo Composition and the matching composition', () => {
        expect(names(base(10, withSpells(['Fortissimo Composition'])))).toEqual([]);
        // The anthem alone suggests its own effect (Courageous Anthem) but never Inspire Heroics
        expect(names(base(10, withSpells(['Courageous Anthem']))).filter(n => n.startsWith('Inspire Heroics'))).toEqual([]);
        const both = names(base(10, withSpells(['Fortissimo Composition', 'Courageous Anthem'])));
        expect(both.filter(n => n.startsWith('Inspire Heroics'))).toEqual(['Inspire Heroics (Courage, +2)', 'Inspire Heroics (Courage, +3)']);
    });

    it('Courageous Anthem: suggested when the spell is known, not otherwise', () => {
        const known = getSuggestedEffects(base(5, withSpells(['Courageous Anthem'])));
        expect(known.map(s => s.def.name)).toEqual(['Courageous Anthem']);
        expect(known[0]).toMatchObject({ sourceType: 'spell', sourceNames: ['Courageous Anthem'] });
        expect(names(base(5, withSpells(['Heroism'])))).not.toContain('Courageous Anthem');
        expect(names(base(5))).not.toContain('Courageous Anthem');
        expect(names(base(5, withSpells([])))).toEqual([]);
    });

    it('a feat effect made for several feats is suggested by either', () => {
        const feat = getFeats().find(f => f.name === "Guardian's Deflection (Fighter)")!;
        const entry = { featId: feat.rawId ?? feat.id, level: 6, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        expect(names(base(8, { feats: [entry] }))).toEqual(["Guardian's Deflection"]);
    });

    it('L-E5: effects of uncommon and rare sources are suggested only to a character who owns the source', () => {
        // The library itself holds them for everybody (searchable and addable by hand), whatever the character owns
        const libraryNames = new Set(getEffectLibrary().map(d => d.name));
        for (const name of ['Thermal Stasis', 'Bathe in Blood', 'Cloud Buns', 'Storm Chair', 'Living for the Applause']) expect(libraryNames.has(name), name).toBe(true);
        // Spell: Thermal Stasis (uncommon) and Bathe in Blood (rare)
        for (const name of ['Thermal Stasis', 'Bathe in Blood']) {
            const spell = getSpells().find(s => s.name === name)!;
            expect(spell.rarity, name).not.toBe('common');
            expect(names(base(5, withSpells([name])))).toEqual([name]);
            expect(names(base(5, withSpells(['Bless'])))).not.toContain(name);
            expect(names(base(5))).not.toContain(name);
        }
        // Item: Cloud Buns (uncommon) and Storm Chair (rare)
        for (const name of ['Cloud Buns', 'Storm Chair']) {
            const item = [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].find(i => i.name === name)!;
            const raw = item as unknown as { rarity?: string; traits?: { rarity?: string } };
            expect(raw.rarity ?? raw.traits?.rarity, name).toMatch(/^(uncommon|rare)$/);
            expect(names(base(5, { equipment: [itemOf(name)] }))).toEqual([name]);
            expect(names(base(5, { equipment: [{ ...itemOf(name), quantity: 0 }] }))).toEqual([]);
            expect(names(base(5))).not.toContain(name);
        }
        // Feat: Living for the Applause (uncommon)
        const applause = getFeats().find(f => f.name === 'Living for the Applause')!;
        expect(applause.rarity).not.toBe('common');
        const entry = { featId: applause.rawId ?? applause.id, level: 2, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        expect(names(base(5, { feats: [{ ...entry, featId: 'gladiator-dedication' }, entry] }))).toEqual(['Living for the Applause']);
        expect(names(base(5, { feats: [entry] }))).not.toContain('Living for the Applause');
        expect(names(base(5))).not.toContain('Living for the Applause');
    });

    it('covers the library: every mapped source exists in the game data; unmapped entries are the ones with no real source', () => {
        const spells = new Set(getSpells().map(s => s.name));
        const items = new Set([...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].map(i => i.name));
        const feats = new Set(getFeats().map(f => f.name));
        const byKind: Record<string, number> = { spell: 0, item: 0, feat: 0 };
        const unmapped: string[] = [];
        const missing: string[] = [];
        for (const def of getEffectLibrary()) {
            const rule = getEffectSourceRule(def);
            if (!rule) { unmapped.push(def.name); continue; }
            byKind[rule.kind]++;
            const pool = rule.kind === 'spell' ? spells : rule.kind === 'item' ? items : feats;
            for (const n of rule.names) if (!pool.has(n)) missing.push(`${def.name} -> ${n}`);
        }
        expect(missing).toEqual([]);
        // Le giunzioni d'aura del Cineticista non hanno un talento omonimo: dipendono dalla scelta del Varco, non vengono suggerite
        // Gli effetti generici delle azioni e dell'ambiente (Aid, Treat Poison, Aquatic Combat; L-E3: Cover, Avert Gaze, Scout, Follow The Expert, Treat Disease) non hanno una fonte da possedere
        expect(unmapped.sort()).toEqual([...EFFECTS_WITHOUT_SOURCE]); // elenco unico in __fixtures__/effectsWithoutSource.ts (con i motivi)
        // Parry (sf2-protective-sheath): la Parata del tratto parry e' un effetto generico dell'azione, nessuna fonte da possedere (come Scout, Cover)
        // Juvenile Flight (SF-L8): effetto della versione pre-remaster del talento, mai suggerito dal talento Remaster omonimo (errataSystem LEGACY_VERSION_EFFECTS)
        // Desperate Swing (Mazzo dei Punti Eroe, L-K16-3b-3): effetto di una carta, nessuna fonte da possedere
        // Blizzard Evasion e Race the Skies (volo, L3): azioni (`actionspf2e`), non talenti: si trovano con la ricerca, mai suggeriti per fonte
        // (19 = 14 + Bless Ally, Tap the Past, Wish for Luck: azioni, effetti di fortuna e sfortuna; + Parry: effetto generico del tratto parry; + Aquatic Combat: effetto d'ambiente)
        expect(byKind.spell + byKind.item + byKind.feat).toBe(getEffectLibrary().length - EFFECTS_WITHOUT_SOURCE.length);
        // spell: 48 = 47 + the "Courageous Anthem" entry added to the library by batch C
        // feat: 26 = 22 + the 4 "Terrain Attunement" entries (aquatic, mountain, plains, underground) added by SR5
        for (const slug of ['aquatic', 'mountain', 'plains', 'underground']) {
            const def = getEffectLibrary().find(d => d.name.toLowerCase().includes(slug) && /terrain attunement/i.test(d.name));
            expect(def, `Terrain Attunement ${slug}`).toBeDefined();
            expect(getEffectSourceRule(def!)?.kind).toBe('feat');
        }
        // spell: 65 = 48 + the 17 Remaster spell effects added by L-E1 (Darkvision, Adapt Self, Benediction, Endure...; Death Knell is legacy and left out)
        // item: 61 = 40 + the 14 item effects of L-E2a (Sanguine/Serene/Theatrical/Energy Mutagen, Soothing Tonic, Spiderfoot Brew, Sea Touch Elixir)
        //         + the 7 of L-E2b (Bracelet of Dashing, Obsidian Goggles, Slippers of Spider Climbing, Skinstitch Salve, Drowsy Sun Eye Drops, Spun Cloud White/Blue;
        //           Obsidian Goggles Greater/Major keep their own toggle on the item)
        // L-E5 (criterion extended to uncommon/rare sources, suggested only when the character owns the source): +164 = spell 68, item 63, feat 33
        // Review tweaks took 13 out again (6 spell, 4 item, 3 feat: effects on other creatures, duplicates of item toggles, inert)
        //   spell: 127 = 65 + 68 - 6, item: 119 = 61 + 63 - 5, feat: 56 = 26 + 33 - 3
        // L-E5b-1: +34 `received` entries (effects the character suffers: curses, snares, enemy auras): spell +15, item +15, feat +4
        // L-E5b-1 ritocchi: the Codex of Destruction and Renewal is back (regeneration has its own sheet field now): item +1
        // L-K16-3b-2: +8 effects with a degree rule (Silvertongue Mutagen x4, Orchestral Brooch, Discord Fulu: item +6; Reckless Abandon (Goblin): feat +1; Tempt Fate: spell +1)
        // Lotto 1 impulsi del Cinetista: +7 effetti di talento (Cyclonic Ascent, Steam Knight, Lava Leap, Born to the Trees, Sea Glass Guardians, Shattershields, Ghosts in the Storm): feat +7
        // Lotto 2 impulsi del Cinetista: +7 effetti di talento (Fresh Produce, Ocean's Balm, Spike Skin, Kindle Inner Flames, Orchard's Endurance, Thermal Nimbus, Body of Air): feat +7
        // Lotto 3 volo: +6 effetti di talento (Wings of Air, Divine Wings, Energize Wings, Kishin Rage, Ascend, Juvenile Flight): feat +6; Race the Skies e Blizzard Evasion (azioni) sono tra i non mappati
        // B614: +1 feat, Effect: Arcane Propulsion (volo base 5 minuti dell'Automa senza il Potenziamento di Greater Augmentation)
        // Effetti di fortuna e sfortuna: +12 incantesimi, +2 oggetti (Bottled Omen, Whispering Staff), +7 talenti (10 voci meno le 3 azioni qui sopra)
        // Lotto F3: +1 spell, Leaden Steps (effetto ricevuto: Encumbered come condizione derivata; la sua fonte e' l'incantesimo omonimo)
        // Lotto H4 (L14): +1 spell, Enlarge (Ingrandire: taglia Grande/Enorme, portata, +2/+4 di stato al danno in mischia, Maldestro 1): spell 156 → 157 (non viene dall'unione con H3)
        // Effetti sull'arma scelta: +8 incantesimi, +23 oggetti, +10 talenti (47 voci meno le 6 senza fonte)
        // fix-oggetti-incantesimi: +1 oggetto, le ali del Mantello del Pipistrello
        // fix-scudi-effetti: +3 incantesimi (Shield, Glass Shield, Fire Shield), +1 talento (Emblazon Energy, anche per un alleato)
        // fix-contatori-durate: +3 incantesimi, le composizioni del Bardo su sé stesso (Rallying Anthem, Song of Strength, Triple Time)
        // fix-innati-4: +3 talenti (le due trance e il Vortice della Maledizione, che è ricevuto: ha la fonte ma non si suggerisce)
        // fix-innati-5: +5 talenti (le tre Invocazioni, Uno con gli Spiriti, Trance di Celerità; gli esiti di Expel Maelstrom vengono da un'azione)
        // fix-innati-8: +2 oggetti, gli stadi 1 e 2 di Zerk (fonte: la droga)
        // fix-mutageni-seguiti: +16 oggetti, i quattro gradi di Cognitivo, Argento Vivo, Bestiale e Cuore di Drake (fonte: l'elisir)
        // fix-mutageni-libreria: +18 oggetti, le ultime otto famiglie di mutageni (fonte: l'elisir)
        // feat-servitori-iniziativa: +3 incantesimi spirituali (Armamento, Guardiano, Arma Spirituale)
        // B1710: Paragon's Guard and Buckler Dance add two feat sources.
        // Guardian: Armored Courage and Tough Cookie grant temporary HP (tempHpFromEffect.test.ts).
        expect(byKind).toEqual({ spell: 176, item: 217, feat: 123 }); // L6: +6 posizioni. +1 oggetto, +2 talenti: le sole note (Phantasmal Doorknob, Emblazon Antimagic, Shining Arms); +2 incantesimi, +2 oggetti, +3 talenti: gli effetti sull'arma scelta prima lasciati fuori;80 + 1: erano 81 prima di SF-L8 (Juvenile Flight, versione pre-remaster, non e' piu' mappato); +1 Core Cannon (sf2-colpi-lacune)
    });

    it('Arcane Propulsion: non si propone a chi ha gia il Potenziamento di Greater Augmentation (vola sempre); senza si propone', () => {
        const automaton = ancestries.find(a => a.name === 'Automaton')!.id;
        const featEntry = (name: string, level: number, choices?: string[]) => {
            const f = getFeats().find(x => x.name === name)!;
            return { featId: f.rawId || f.id, level, source: 'ancestry', ...(choices ? { choices } : {}) } as unknown as Character['feats'][number];
        };
        const character = (extra: Character['feats']) => base(17, { ancestryId: automaton, feats: [featEntry('Arcane Propulsion', 9), ...extra] });
        expect(names(character([]))).toContain('Arcane Propulsion');
        // Greater Augmentation senza la scelta, o con un altro Potenziamento: l'effetto resta proposto
        expect(names(character([featEntry('Greater Augmentation', 17, [])]))).toContain('Arcane Propulsion');
        // Lesser Augmentation non puo dare questo Potenziamento (lista sbagliata, ignorato)
        expect(names(base(17, { ancestryId: automaton, feats: [featEntry('Arcane Propulsion', 9), featEntry('Lesser Augmentation', 9, ['arcane-propulsion', '', ''])] }))).toContain('Arcane Propulsion');
        // Greater Augmentation con il Potenziamento arcane-propulsion: niente suggerimento
        expect(names(character([featEntry('Greater Augmentation', 17, ['arcane-propulsion', '', '', '', ''])]))).not.toContain('Arcane Propulsion');
        // Sopra il livello del personaggio non conta (invariante del builder): il Potenziamento a L17 non vale a L9
        expect(names(base(9, { ancestryId: automaton, feats: [featEntry('Arcane Propulsion', 9), featEntry('Greater Augmentation', 17, ['arcane-propulsion', '', '', '', ''])] }))).toContain('Arcane Propulsion');
    });

    it('L-E5b-1: received effects are never suggested, even to a character who owns their source; they stay in the library for the search', () => {
        const lib = getEffectLibrary();
        // Spell: the caster of Stumbling Curse knows it; the effect is what the victim takes, so it is not offered
        const stumbling = lib.find(d => d.name === 'Stumbling Curse')!;
        expect(stumbling.received).toBe(true);
        expect(getEffectSourceRule(stumbling)?.names).toEqual(['Stumbling Curse']);
        expect(names(base(5, withSpells(['Stumbling Curse'])))).toEqual([]);
        // Item: a snare in the inventory
        const snare = lib.find(d => d.name === 'Static Snare')!;
        expect(snare.received).toBe(true);
        expect(getEffectSourceRule(snare)?.kind).toBe('item');
        expect(names(base(5, { equipment: [itemOf('Static Snare')] }))).toEqual([]);
        // Feat: Aura of Despair (enemies within 15 feet take the penalty)
        const despair = getFeats().find(f => f.name === 'Aura of Despair')!;
        const entry = { featId: despair.rawId ?? despair.id, level: 4, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
        expect(names(base(10, { feats: [entry] }))).not.toContain('Aura of Despair');
        // No received entry is ever suggested: a character that owns every named source gets none of them
        const received = lib.filter(d => d.received);
        const spellNames = received.flatMap(d => { const r = getEffectSourceRule(d); return r?.kind === 'spell' ? r.names : []; });
        const itemNames = received.flatMap(d => { const r = getEffectSourceRule(d); return r?.kind === 'item' ? r.names : []; });
        const owner = base(10, { ...withSpells(spellNames), equipment: itemNames.map(itemOf) });
        expect(getSuggestedEffects(owner).filter(s => s.def.received)).toEqual([]);
        // Control: the same character is offered an ordinary entry of a source it owns
        expect(names(base(10, withSpells([...spellNames, 'Bless'])))).toContain('Bless');
    });
});
