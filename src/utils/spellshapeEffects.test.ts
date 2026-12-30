/**
 * Lotto 4 di sf2-spellshape: i tratti, le aree e il tipo di danno che i plasmaggi della barra danno all'incantesimo lanciato.
 *  - 7 tratti: Burning (fire), Dousing (water), Growth (wood), Rockslide (earth), Wind-Tossed (air), Reverberating (sonic), Conceal (subtle); Spiritual Secret dà
 *    sanctified e spirit. Nei dati si aggiungono a QUALUNQUE incantesimo lanciato col plasmaggio (il predicato è solo `spellshape:<slug>`).
 *  - aree (`area-size`): Widen Spell e Spiritual Expansion Spell (esplosione di raggio ≥10: +5; cono/linea ≤15: +5, >15: +10; solo senza durata) e Growth Spell
 *    (esplosione +5, cono +10, linea +15: solo nel testo, non nei dati; non un trucchetto).
 *  - Spiritual Secret: il danno diventa spirit (DamageAlteration `damage-type` override), solo per un trucchetto o un incantesimo da Strega con danno.
 * Valgono per l'incantesimo CON cui il plasmaggio è stato lanciato (il chip dell'ultimo lancio ricorda quale), e nella finestra dei dadi anche mentre è armato.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { armBarSpellshape, clearCastSpellshape, consumeArmedSpellshape, applySpellshapesOnCast } from './spellshapeBar';
import {
    SPELLSHAPE_EFFECTS, applyAreaRule, applySpellshapeDamageType, getActiveSpellshape, spellshapeAddedTraits, spellshapeArea, spellshapeExtraNote,
} from './spellshapeEffects';

const entry = (slug: string, level = 16) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const };
};
const ALL = ['burning-spell', 'dousing-spell', 'growth-spell', 'rockslide-spell', 'wind-tossed-spell', 'reverberating-spell', 'conceal-spell', 'widen-spell', 'spiritual-expansion-spell', 'spiritual-secret'];
/** Le Dedizioni che i plasmaggi d'archetipo di ALL richiedono (Elementalist per i sei elementali, Seneschal Witch per Spiritual Secret) */
const DEDICATIONS = ['elementalist-dedication', 'seneschal-witch-dedication'];
const heroFeats = () => [...DEDICATIONS, ...ALL].map(s => entry(s, 2));
const hero = (cls = 'Sorcerer', over: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 16, feats: heroFeats(), ...over }) as Character;
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const cast = (c: Character, slug: string, name = 'Fireball'): Character => applySpellshapesOnCast(armBarSpellshape(c, slug), spell(name), 3);

describe('i dati: la tabella ↔ le regole dei talenti', () => {
    function rulesOf(): Record<string, Array<{ key?: string; property?: string; value?: unknown; mode?: string }>> {
        const out: Record<string, Array<{ key?: string; property?: string; value?: unknown; mode?: string }>> = {};
        const walk = (dir: string) => {
            for (const e of readdirSync(dir, { withFileTypes: true })) {
                const p = join(dir, e.name);
                if (e.isDirectory()) walk(p);
                else if (e.name.endsWith('.json') && ALL.includes(e.name.slice(0, -5))) out[e.name.slice(0, -5)] = (JSON.parse(readFileSync(p, 'utf8')) as { system: { rules: never[] } }).system.rules;
            }
        };
        walk('src/data/pf2e/feats');
        return out;
    }
    it('i tratti aggiunti sono quelli delle ItemAlteration `traits` dei dati (uno per plasmaggio, due per Spiritual Secret)', () => {
        const rules = rulesOf();
        for (const slug of ALL) {
            const fromData = (rules[slug] ?? []).filter(r => r.key === 'ItemAlteration' && r.property === 'traits').map(r => String(r.value)).sort();
            expect(SPELLSHAPE_EFFECTS[slug].traits ?? [], slug).toEqual(fromData);
        }
    });
    it('le aree: Widen Spell e Spiritual Expansion Spell hanno la regola `area-size` nei dati, Growth Spell no (solo il testo)', () => {
        const rules = rulesOf();
        const hasArea = (slug: string) => (rules[slug] ?? []).some(r => r.property === 'area-size');
        expect(hasArea('widen-spell')).toBe(true);
        expect(hasArea('spiritual-expansion-spell')).toBe(true);
        expect(hasArea('growth-spell')).toBe(false);
        expect(SPELLSHAPE_EFFECTS['widen-spell'].area).toBe('widen');
        expect(SPELLSHAPE_EFFECTS['spiritual-expansion-spell'].area).toBe('widen');
        expect(SPELLSHAPE_EFFECTS['growth-spell'].area).toBe('growth');
    });
    it('il tipo di danno: solo Spiritual Secret ha una DamageAlteration `damage-type` override (spirit)', () => {
        const rules = rulesOf();
        const withType = ALL.filter(slug => (rules[slug] ?? []).some(r => r.key === 'DamageAlteration' && r.property === 'damage-type' && r.mode === 'override'));
        expect(withType).toEqual(['spiritual-secret']);
        expect(SPELLSHAPE_EFFECTS['spiritual-secret'].damageType).toBe('spirit');
    });
});

describe('le aree', () => {
    it('Widen Spell: esplosione di raggio ≥10 piedi +5; più piccola, invariata', () => {
        expect(applyAreaRule('widen', '20-foot burst', '', true)).toBe('25-foot burst');
        expect(applyAreaRule('widen', '10-foot burst', '', true)).toBe('15-foot burst');
        expect(applyAreaRule('widen', '5-foot burst', '', true), 'raggio < 10: invariata').toBe('5-foot burst');
    });
    it('Widen Spell: cono o linea ≤15 piedi +5, più lunga +10', () => {
        expect(applyAreaRule('widen', '15-foot cone', '', true)).toBe('20-foot cone');
        expect(applyAreaRule('widen', '10-foot line', '', true)).toBe('15-foot line');
        expect(applyAreaRule('widen', '30-foot cone', '', true)).toBe('40-foot cone');
        expect(applyAreaRule('widen', '60-foot line', '', true)).toBe('70-foot line');
    });
    it('Widen Spell: niente con una durata, né su un\'emanazione o un\'area diversa, né senza area', () => {
        expect(applyAreaRule('widen', '20-foot burst', '1 minute', true)).toBe('20-foot burst');
        expect(applyAreaRule('widen', '30-foot emanation', '', true)).toBe('30-foot emanation');
        expect(applyAreaRule('widen', '10-foot square', '', true)).toBe('10-foot square');
        expect(applyAreaRule('widen', null, '', true)).toBeNull();
        expect(applyAreaRule('widen', 'varies', '', true)).toBe('varies');
    });
    it('Growth Spell: esplosione +5, cono +10, linea +15; non un trucchetto; la durata non conta; le emanazioni no', () => {
        expect(applyAreaRule('growth', '20-foot burst', '', true)).toBe('25-foot burst');
        expect(applyAreaRule('growth', '30-foot cone', '', true)).toBe('40-foot cone');
        expect(applyAreaRule('growth', '60-foot line', '', true)).toBe('75-foot line');
        expect(applyAreaRule('growth', '20-foot burst', '1 minute', true), 'la durata non conta').toBe('25-foot burst');
        expect(applyAreaRule('growth', '20-foot burst', '', false), 'un trucchetto no').toBe('20-foot burst');
        expect(applyAreaRule('growth', '30-foot emanation', '', true)).toBe('30-foot emanation');
    });
    it('con incantesimi veri e il plasmaggio lanciato: Palla di Fuoco 6 m → 7,5 m (20 → 25 piedi); un cono diverso dalla stessa riga', () => {
        const c = cast(hero(), 'widen-spell');
        expect(c.castSpellshape).toBe('widen-spell');
        expect(spellshapeArea(c, spell('Fireball'))).toBe('25-foot burst');
        const cone = getSpells().find(s => /cone$/.test(s.area ?? '') && !s.duration)!;
        expect(spellshapeArea(cast(hero(), 'widen-spell', cone.name), cone)).not.toBe(cone.area);
    });
    it('solo per l\'incantesimo lanciato: un altro incantesimo (stessa barra, stesso chip) resta com\'è', () => {
        const c = cast(hero(), 'widen-spell');
        expect(spellshapeArea(c, spell('Lightning Bolt'))).toBe(spell('Lightning Bolt').area);
    });
    it('il rango innalzato: l\'area della riga (dopo l\'innalzamento) è quella a cui si aggiunge', () => {
        const c = cast(hero(), 'widen-spell');
        expect(spellshapeArea(c, { ...spell('Fireball'), area: '30-foot burst' })).toBe('35-foot burst');
    });
    it('senza plasmaggio, o con un plasmaggio senza area (Burning Spell): invariata', () => {
        expect(spellshapeArea(hero(), spell('Fireball'))).toBe('20-foot burst');
        expect(spellshapeArea(cast(hero(), 'burning-spell'), spell('Fireball'))).toBe('20-foot burst');
    });
    it('un plasmaggio ARMATO (non ancora lanciato) non cambia la riga: solo con `armed` (la finestra dei dadi)', () => {
        const armed = armBarSpellshape(hero(), 'widen-spell');
        expect(spellshapeArea(armed, spell('Fireball'))).toBe('20-foot burst');
        expect(spellshapeArea(armed, spell('Fireball'), { armed: true })).toBe('25-foot burst');
    });
});

describe('i tratti aggiunti', () => {
    const traitsOf = (slug: string, name = 'Fireball') => spellshapeAddedTraits(cast(hero(), slug, name), spell(name));
    it('uno per ciascuno dei 7 plasmaggi dei tratti', () => {
        expect(traitsOf('burning-spell', 'Fireball')).toEqual([]); // Fireball has fire already: not added twice
        expect(traitsOf('burning-spell', 'Lightning Bolt')).toEqual(['fire']);
        expect(traitsOf('dousing-spell')).toEqual(['water']);
        expect(traitsOf('growth-spell')).toEqual(['wood']);
        expect(traitsOf('rockslide-spell')).toEqual(['earth']);
        expect(traitsOf('wind-tossed-spell')).toEqual(['air']);
        expect(traitsOf('reverberating-spell')).toEqual(['sonic']);
        expect(traitsOf('conceal-spell')).toEqual(['subtle']);
    });
    it('Spiritual Secret: sanctified e spirit; Widen Spell e Spiritual Expansion Spell: nessun tratto', () => {
        // Spiritual Secret follows the same condition as its damage type: a Witch, a class spell, with damage
        const witchCast = cast(hero('Witch'), 'spiritual-secret', 'Fireball');
        expect(spellshapeAddedTraits(witchCast, spell('Fireball'), { classSpell: true })).toEqual(['sanctified', 'spirit']);
        expect(spellshapeAddedTraits(witchCast, spell('Fireball'), { classSpell: false }), 'innato o da oggetto').toEqual([]);
        expect(spellshapeAddedTraits(witchCast, { ...spell('Fireball'), damage: null }, { classSpell: true }), 'senza danno').toEqual([]);
        expect(traitsOf('spiritual-secret'), 'uno Stregone: nessun tratto').toEqual([]);
        expect(spellshapeAddedTraits(cast(hero('Sorcerer'), 'spiritual-secret', 'Fireball'), spell('Fireball'), { classSpell: true }), 'nemmeno come incantesimo di classe').toEqual([]);
        expect(traitsOf('widen-spell')).toEqual([]);
        expect(traitsOf('spiritual-expansion-spell')).toEqual([]);
    });
    it('un tratto già presente non si aggiunge due volte', () => {
        expect(spell('Fireball').traits).toContain('fire');
        expect(traitsOf('burning-spell')).toEqual([]);
    });
    it('solo sull\'incantesimo lanciato; mai da armato (senza `armed`)', () => {
        const c = cast(hero(), 'dousing-spell');
        expect(spellshapeAddedTraits(c, spell('Lightning Bolt'))).toEqual([]);
        const armed = armBarSpellshape(hero(), 'dousing-spell');
        expect(spellshapeAddedTraits(armed, spell('Fireball'))).toEqual([]);
        expect(spellshapeAddedTraits(armed, spell('Fireball'), { armed: true })).toEqual(['water']);
    });
});

describe('Spiritual Secret: il tipo di danno', () => {
    const witch = () => hero('Witch');
    it('una Strega: il danno diretto diventa spirit (il tipo e solo il tipo)', () => {
        const c = cast(witch(), 'spiritual-secret');
        expect(applySpellshapeDamageType(c, spell('Fireball'), '6d6 fire', { classSpell: true })).toBe('6d6 spirit');
        expect(applySpellshapeDamageType(c, spell('Fireball'), '2d6+3 fire', { classSpell: true })).toBe('2d6+3 spirit');
    });
    it('non un\'altra classe, non un incantesimo che non è della Strega (innato, oggetto), non un plasmaggio diverso', () => {
        const c = cast(hero('Sorcerer'), 'spiritual-secret');
        expect(applySpellshapeDamageType(c, spell('Fireball'), '6d6 fire', { classSpell: true })).toBe('6d6 fire');
        const w = cast(witch(), 'spiritual-secret');
        expect(applySpellshapeDamageType(w, spell('Fireball'), '6d6 fire', { classSpell: false }), 'non della Strega').toBe('6d6 fire');
        expect(applySpellshapeDamageType(cast(witch(), 'burning-spell'), spell('Fireball'), '6d6 fire', { classSpell: true })).toBe('6d6 fire');
    });
    it('persistente, schizzo e cura restano; senza danno non fa nulla; un altro incantesimo no', () => {
        const c = cast(witch(), 'spiritual-secret');
        expect(applySpellshapeDamageType(c, spell('Fireball'), '6d6 fire + 2 persistent fire', { classSpell: true })).toBe('6d6 spirit + 2 persistent fire');
        expect(applySpellshapeDamageType(c, spell('Fireball'), null, { classSpell: true })).toBeNull();
        expect(applySpellshapeDamageType(c, spell('Lightning Bolt'), '6d12 electricity', { classSpell: true })).toBe('6d12 electricity');
    });
    it('armato (finestra): vale per qualunque incantesimo da Strega con `armed`, non senza', () => {
        const armed = armBarSpellshape(witch(), 'spiritual-secret');
        expect(applySpellshapeDamageType(armed, spell('Fireball'), '6d6 fire', { classSpell: true })).toBe('6d6 fire');
        expect(applySpellshapeDamageType(armed, spell('Fireball'), '6d6 fire', { classSpell: true, armed: true })).toBe('6d6 spirit');
    });
});

describe('il numero scritto nel testo: Burning Spell e Reverberating Spell', () => {
    const noteOf = (slug: string, name: string, rank: number, opts = {}) => spellshapeExtraNote(cast(hero(), slug, name), spell(name), rank, opts);
    const single = () => getSpells().find(s => s.damage && !s.area && !(s.traits ?? []).includes('cantrip') && s.rank >= 1 && !/persistent/.test(s.damage))!;
    it('Burning Spell: danno persistente da fuoco pari al RANGO del lancio (un incantesimo a un solo bersaglio con danno, non un trucchetto)', () => {
        const s = single();
        expect(noteOf('burning-spell', s.name, s.rank)).toBe(`${s.rank} persistent fire`);
        expect(noteOf('burning-spell', s.name, s.rank + 2), 'innalzato: il rango del lancio').toBe(`${s.rank + 2} persistent fire`);
    });
    it('Burning Spell: nessun numero per un incantesimo ad area, senza danno, un trucchetto o che ha già un persistente da fuoco', () => {
        expect(noteOf('burning-spell', 'Fireball', 3), 'ad area').toBeUndefined();
        expect(spellshapeExtraNote(cast(hero(), 'burning-spell', 'Shield'), spell('Shield'), 1), 'senza danno').toBeUndefined();
        expect(spellshapeExtraNote(cast(hero(), 'burning-spell', 'Fireball'), { ...spell('Fireball'), area: null, damage: '2d6 fire + 2 persistent fire' }, 3)).toBeUndefined();
        expect(spellshapeExtraNote(cast(hero(), 'burning-spell', 'Fireball'), { ...spell('Fireball'), area: null, rank: 0, traits: ['cantrip'] }, 1), 'trucchetto').toBeUndefined();
    });
    it('Reverberating Spell: 1d8 sonoro in più, per un incantesimo ad area con danno (non un trucchetto); fisso, non dipende dal rango', () => {
        expect(noteOf('reverberating-spell', 'Fireball', 3)).toBe('1d8 sonic');
        expect(noteOf('reverberating-spell', 'Fireball', 8)).toBe('1d8 sonic');
        expect(spellshapeExtraNote(cast(hero(), 'reverberating-spell', 'Fireball'), { ...spell('Fireball'), area: null }, 3), 'senza area').toBeUndefined();
    });
    it('solo per l\'incantesimo lanciato (o armato con `armed`); senza plasmaggio o con un altro plasmaggio nulla', () => {
        expect(spellshapeExtraNote(hero(), spell('Fireball'), 3)).toBeUndefined();
        expect(noteOf('dousing-spell', 'Fireball', 3)).toBeUndefined();
        const c = cast(hero(), 'reverberating-spell', 'Fireball');
        expect(spellshapeExtraNote(c, spell('Lightning Bolt'), 3)).toBeUndefined();
        const armed = armBarSpellshape(hero(), 'reverberating-spell');
        expect(spellshapeExtraNote(armed, spell('Fireball'), 3)).toBeUndefined();
        expect(spellshapeExtraNote(armed, spell('Fireball'), 3, { armed: true })).toBe('1d8 sonic');
    });
});

describe('un plasmaggio armato sostituisce il chip dell\'ultimo lancio (finestra)', () => {
    const witchChip = () => cast(hero('Witch', { feats: [...heroFeats(), entry('quickened-casting', 10)] }), 'spiritual-secret', 'Fireball');
    it('con niente armato vale il chip legato all\'incantesimo (anche con `armed`)', () => {
        const c = witchChip();
        expect(getActiveSpellshape(c, spell('Fireball'), { armed: true })).toBe('spiritual-secret');
    });
    it('con un altro plasmaggio della barra armato (anche fuori tabella: Quickened Casting) il chip NON vale: la finestra mostra quello armato o niente', () => {
        const c = armBarSpellshape(witchChip(), 'quickened-casting');
        expect(c.armedSpellshape).toBe('quickened-casting');
        expect(getActiveSpellshape(c, spell('Fireball'), { armed: true }), 'armato fuori tabella: niente').toBeUndefined();
        expect(getActiveSpellshape(c, spell('Fireball')), 'senza `armed` (righe) il chip vale ancora').toBe('spiritual-secret');
        const dousing = armBarSpellshape(witchChip(), 'dousing-spell');
        expect(getActiveSpellshape(dousing, spell('Fireball'), { armed: true }), 'armato in tabella: quello').toBe('dousing-spell');
    });
    it('con un plasmaggio del Mago o del Druido armato il chip non vale', () => {
        const wizard = { ...witchChip(), wizardArmedSpellshape: 'elemental-defense' } as Character;
        const druid = { ...witchChip(), druidArmedSpellshape: 'widen-spell' } as Character;
        expect(getActiveSpellshape(wizard, spell('Fireball'), { armed: true })).toBeUndefined();
        expect(getActiveSpellshape(druid, spell('Fireball'), { armed: true })).toBeUndefined();
    });
    it('i tratti, il tipo di danno e il numero seguono: nessun effetto del chip con un altro plasmaggio armato', () => {
        const c = armBarSpellshape(witchChip(), 'quickened-casting');
        expect(applySpellshapeDamageType(c, spell('Fireball'), '6d6 fire', { armed: true, classSpell: true })).toBe('6d6 fire');
        expect(spellshapeAddedTraits(c, spell('Fireball'), { armed: true, classSpell: true })).toEqual([]);
    });
});

describe('gli incantesimi mantenuti non si allargano (hanno una durata)', () => {
    it('Quench (20 piedi, mantenuto, durata vuota nei dati): Widen Spell e Spiritual Expansion non lo allargano; il caricatore porta `sustained`', () => {
        const quench = spell('Quench');
        expect(quench.area).toBe('20-foot burst');
        expect(quench.sustained, 'sustained nel LoadedSpell').toBe(true);
        expect(quench.duration).toBe('');
        for (const slug of ['widen-spell', 'spiritual-expansion-spell']) {
            expect(spellshapeArea(cast(hero(), slug, 'Quench'), quench), slug).toBe('20-foot burst');
        }
        expect(spellshapeArea(cast(hero(), 'growth-spell', 'Quench'), quench), 'Growth Spell non guarda la durata').toBe('25-foot burst');
    });
    it('Breath of Drought (mantenuto) idem; Fireball (non mantenuto) si allarga come prima', () => {
        expect(spell('Breath of Drought').sustained).toBe(true);
        expect(spellshapeArea(cast(hero(), 'widen-spell', 'Breath of Drought'), spell('Breath of Drought'))).toBe(spell('Breath of Drought').area);
        expect(spell('Fireball').sustained).toBeUndefined();
        expect(spellshapeArea(cast(hero(), 'widen-spell', 'Fireball'), spell('Fireball'))).toBe('25-foot burst');
    });
});

describe('il chip legato a nome + origine', () => {
    it('lanciato dalla classe: vale sulle righe della classe; non sulla riga innata né da oggetto dello stesso incantesimo; `any` (il dettaglio) vale per il nome', () => {
        const c = cast(hero(), 'widen-spell', 'Fireball');
        expect(c.castSpellshapeSpell).toBe('fireball@class');
        expect(spellshapeArea(c, spell('Fireball'), { origin: 'class' })).toBe('25-foot burst');
        expect(spellshapeArea(c, spell('Fireball'), { origin: 'innate' })).toBe('20-foot burst');
        expect(spellshapeArea(c, spell('Fireball'), { origin: 'item' })).toBe('20-foot burst');
        expect(spellshapeArea(c, spell('Fireball'), { origin: 'any' })).toBe('25-foot burst');
    });
    it('lanciato da una riga innata o da un oggetto: vale solo lì', () => {
        const innate = applySpellshapesOnCast(armBarSpellshape(hero(), 'widen-spell'), spell('Fireball'), 3, 'innate');
        expect(innate.castSpellshapeSpell).toBe('fireball@innate');
        expect(spellshapeArea(innate, spell('Fireball'), { origin: 'innate' })).toBe('25-foot burst');
        expect(spellshapeArea(innate, spell('Fireball'))).toBe('20-foot burst');
        const item = consumeArmedSpellshape(armBarSpellshape(hero(), 'widen-spell'), spell('Fireball'), 'item');
        expect(item.castSpellshapeSpell).toBe('fireball@item');
        expect(spellshapeArea(item, spell('Fireball'), { origin: 'item' })).toBe('25-foot burst');
        expect(spellshapeArea(item, spell('Fireball'), { origin: 'innate' })).toBe('20-foot burst');
    });
    it('un legame senza origine (dato vecchio) vale per ogni origine', () => {
        const old = { ...cast(hero(), 'widen-spell', 'Fireball'), castSpellshapeSpell: 'fireball' } as Character;
        expect(spellshapeArea(old, spell('Fireball'), { origin: 'innate' })).toBe('25-foot burst');
    });
});

describe('il chip legato all\'incantesimo lanciato', () => {
    it('applySpellshapesOnCast lega il chip all\'incantesimo (slug del nome); il Lancia successivo lo sostituisce o lo toglie', () => {
        const c = cast(hero(), 'widen-spell', 'Fireball');
        expect(c.castSpellshapeSpell).toBe('fireball@class');
        expect(getActiveSpellshape(c, spell('Fireball'))).toBe('widen-spell');
        expect(getActiveSpellshape(c, spell('Lightning Bolt'))).toBeUndefined();
        const next = cast(c, 'conceal-spell', 'Lightning Bolt');
        expect(next.castSpellshapeSpell).toBe('lightning-bolt@class');
        expect(getActiveSpellshape(next, spell('Fireball'))).toBeUndefined();
        const plain = applySpellshapesOnCast(next, spell('Lightning Bolt'), 3);
        expect(plain.castSpellshape, 'un Lancia senza plasmaggio toglie il chip').toBeUndefined();
        expect(plain.castSpellshapeSpell, 'e il legame').toBeUndefined();
    });
    it('un lancio senza incantesimo noto (consumeArmedSpellshape da solo) lascia il chip senza legame: nessun incantesimo ne è toccato', () => {
        const c = consumeArmedSpellshape(armBarSpellshape(hero(), 'widen-spell'));
        expect(c.castSpellshape).toBe('widen-spell');
        expect(c.castSpellshapeSpell).toBeUndefined();
        expect(spellshapeArea(c, spell('Fireball'))).toBe('20-foot burst');
    });
    it('il ✕ del chip toglie anche il legame; il campo sporco di migrateCharacter si scarta', () => {
        const c = clearCastSpellshape(cast(hero(), 'widen-spell'));
        expect(c.castSpellshape).toBeUndefined();
        expect(c.castSpellshapeSpell).toBeUndefined();
        expect(migrateCharacter({ ...createEmptyCharacter(), castSpellshape: 'widen-spell', castSpellshapeSpell: 5 } as never).castSpellshapeSpell).toBeUndefined();
        expect(migrateCharacter({ ...createEmptyCharacter(), castSpellshape: 'widen-spell', castSpellshapeSpell: 'fireball' } as never).castSpellshapeSpell).toBe('fireball');
    });
    it('un plasmaggio perso o sopra il livello prima del lancio: nessun chip e nessun legame', () => {
        const armed = armBarSpellshape(hero(), 'widen-spell');
        const lost = applySpellshapesOnCast({ ...armed, feats: [] } as Character, spell('Fireball'), 3);
        expect(lost.castSpellshape).toBeUndefined();
        expect(lost.castSpellshapeSpell).toBeUndefined();
    });
});
