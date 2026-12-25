/**
 * Lotto 3a di sf2-spellshape: i NUMERI delle modifiche Spell Trickster.
 *  - i dadi di Choking Smoke (rango ≥ 6) e di Lingering Flames sulla Palla di Fuoco, con il persistente di Lingering scritto a mano (solo il testo del talento lo
 *    dice: «2 persistent fire damage to creatures that fail their save, doubled as normal on a critical failure», +2 per rango);
 *  - il tiro per colpire che Forceful Push, Animate Net e Toppling Tentacles aggiungono (per quest'ultimo solo su Slither);
 *  - il rango minimo si applica al lancio (rango del lancio), non nella riga senza rango.
 * Aggancio unico del danno: resolveSpellDamage (riga, finestra, dettaglio).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { resolveSpellDamage } from './spellRollModifiers';
import { getHeightenedSpellData } from './spellHeightening';
import { getSpellBySlug } from './spellSlug';
import { parseDiceFormula } from './rollFrom3DResults';
import {
    SPELL_MODIFICATIONS, getActiveSpellModification, getModificationDiceCount, getSpellModificationsFor, setSpellModification, spellHasAttackRoll,
} from './spellModifications';

const featEntry = (slug: string, level = 4) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const };
};
const build = (slugs: string[], level = 14): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level, feats: [featEntry('spell-trickster-dedication', 2), ...slugs.map(s => featEntry(s, Math.min(level, 12)))] } as Character);
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const chosen = (slugs: string[], name: string, feat: string, level = 14) => setSpellModification(build(slugs, level), spell(name), feat);
/** the base damage of a Fireball cast at `rank` (6d6 + 2d6 per rank above 3): what the row / window hand to the resolver */
const fireballAt = (rank: number) => `${2 * rank}d6 fire`;

it('Toppling Tentacles sostituisce anche il veleno intensificato solo su Slither attivo', () => {
    const slither = spell('Slither');
    const legacy = spell('Black Tentacles');
    const bard = { ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 14,
        feats: [{ featId: 'spell-trickster-dedication', level: 2, source: 'class' as const }, { featId: 'toppling-tentacles', level: 10, source: 'class' as const }] };
    const c = setSpellModification(setSpellModification(bard, slither, 'toppling-tentacles'), legacy, 'toppling-tentacles');
    const normal = setSpellModification(c, slither, undefined);
    expect(normal.spellModification).toEqual({ 'black-tentacles': 'toppling-tentacles' });
    for (let rank = 5; rank <= 10; rank++) {
        const base = getHeightenedSpellData(slither, rank).damage;
        expect(resolveSpellDamage(normal, slither, base, rank).damage).toBe(base);
        expect(resolveSpellDamage({ ...c, level: 9 }, slither, base, rank).damage).toBe(base);
        expect(resolveSpellDamage(c, legacy, legacy.damage, rank).damage).toBe('3d6 bludgeoning');
        expect(resolveSpellDamage(c, slither, base, rank).damage).toBe('3d6 bludgeoning');
    }
    const boosted: Character = { ...c, buffs: [{ id: 'b', name: 'b', selector: 'damage', type: 'status', bonus: 2 }] };
    expect(resolveSpellDamage(boosted, slither, slither.damage, 5).damage).toBe('3d6+2 bludgeoning');
});

describe('dadi: Choking Smoke e Lingering Flames sulla Palla di Fuoco', () => {
    it('il numero di dadi viene dalla DamageAlteration `dice-number` dei dati (@spell.rank valutato): Choking Smoke 2×(rango−3), Lingering Flames 2+rango', () => {
        const c = build(['choking-smoke', 'lingering-flames']);
        const mod = (feat: string) => getSpellModificationsFor(c, spell('Fireball')).find(m => m.feat === feat)!;
        for (const r of [6, 7, 8, 9, 10]) expect(getModificationDiceCount(mod('choking-smoke'), r), `Choking Smoke rango ${r}`).toBe(2 * (r - 3));
        for (const r of [3, 4, 5, 6, 7, 8, 9, 10]) expect(getModificationDiceCount(mod('lingering-flames'), r), `Lingering Flames rango ${r}`).toBe(2 + r);
    });
    it('una modifica senza DamageAlteration sui dadi non dà un numero di dadi', () => {
        const c = build(['scattered-fire']);
        expect(getModificationDiceCount(getSpellModificationsFor(c, spell('Fireball'))[0], 5)).toBeUndefined();
    });
    it('Choking Smoke: rango 6 → 6d6, 7 → 8d6, 10 → 14d6 (il tipo di danno resta); sotto il rango 6 il danno è quello normale', () => {
        const c = chosen(['choking-smoke'], 'Fireball', 'choking-smoke');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(6), 6).damage).toBe('6d6 fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(7), 7).damage).toBe('8d6 fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(10), 10).damage).toBe('14d6 fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(5), 5).damage, 'rango 5: sotto il minimo').toBe('10d6 fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(3), 3).damage, 'rango 3').toBe('6d6 fire');
    });
    it('Lingering Flames: i dadi scendono di uno per rango (rango 3 → 5d6, 4 → 6d6) e il persistente è 2 per rango meno 4 (2, 4, 6…), dopo il danno diretto', () => {
        const c = chosen(['lingering-flames'], 'Fireball', 'lingering-flames');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(3), 3).damage).toBe('5d6 fire + 2 persistent fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(4), 4).damage).toBe('6d6 fire + 4 persistent fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(5), 5).damage).toBe('7d6 fire + 6 persistent fire');
        expect(resolveSpellDamage(c, spell('Fireball'), fireballAt(9), 9).damage).toBe('11d6 fire + 14 persistent fire');
    });
    it('senza la modifica scelta (Normale), con un\'altra modifica o su un altro incantesimo il danno non cambia', () => {
        const feats = ['choking-smoke', 'lingering-flames', 'scattered-fire'];
        expect(resolveSpellDamage(build(feats), spell('Fireball'), fireballAt(6), 6).damage, 'Normale').toBe('12d6 fire');
        expect(resolveSpellDamage(chosen(feats, 'Fireball', 'scattered-fire'), spell('Fireball'), fireballAt(6), 6).damage, 'Scattered Fire').toBe('12d6 fire');
        expect(resolveSpellDamage(chosen(feats, 'Fireball', 'lingering-flames'), spell('Lightning Bolt'), '12d12 electricity', 6).damage, 'altro incantesimo').toBe('12d12 electricity');
    });
    it('un talento sopra il livello del personaggio o perso: danno normale (la scelta resta salvata)', () => {
        const c = chosen(['lingering-flames'], 'Fireball', 'lingering-flames', 14);
        expect(resolveSpellDamage({ ...c, level: 6 }, spell('Fireball'), fireballAt(3), 3).damage).toBe('6d6 fire');
        expect(resolveSpellDamage({ ...c, feats: [] }, spell('Fireball'), fireballAt(3), 3).damage).toBe('6d6 fire');
    });
    it('un danno assente o senza dadi non si rompe (nessun «0d6»)', () => {
        const c = chosen(['lingering-flames'], 'Fireball', 'lingering-flames');
        expect(resolveSpellDamage(c, spell('Fireball'), undefined, 3).damage).toBeUndefined();
        expect(resolveSpellDamage(c, spell('Fireball'), null, 3).damage).toBeNull();
        expect(resolveSpellDamage(c, spell('Fireball'), '', 3).damage).toBe('');
        expect(resolveSpellDamage(c, { healingOnly: true }, fireballAt(3), 3).damage, 'senza il nome dell\'incantesimo').toBe(fireballAt(3));
    });
    it('il persistente NON si tira né entra nel totale: il lettore delle formule della finestra (parseDiceFormula) toglie tutto dopo il primo tipo di danno, come per ogni persistente di un incantesimo', () => {
        const rolled = parseDiceFormula('5d6 fire + 2 persistent fire');
        expect(rolled.dice).toEqual([{ count: 5, sides: 6 }]);
        expect(rolled.modifier, 'il 2 persistente non si somma al totale').toBe(0);
        // the same for an existing spell with a persistent partial (here an invented «3d6 fire + 1d6 persistent fire»): 3d6 only
        expect(parseDiceFormula('3d6 fire + 1d6 persistent fire').dice).toEqual([{ count: 3, sides: 6 }]);
    });
    it('il bonus ai danni va ancora al danno diretto (mai al persistente), dopo il cambio dei dadi', () => {
        const c = chosen(['lingering-flames'], 'Fireball', 'lingering-flames');
        const withBuff = { ...c, buffs: [{ id: 'b', name: 'b', selector: 'damage', type: 'status', bonus: 2, enabled: true }] } as unknown as Character;
        expect(resolveSpellDamage(withBuff, spell('Fireball'), fireballAt(3), 3).damage).toBe('5d6+2 fire + 2 persistent fire');
    });
});

describe('tiro per colpire aggiunto: Forceful Push (Telekinetic Hand) e Animate Net (Animate Rope)', () => {
    it('aggiunge un tiro se il testo dice «spell attack roll» e manca il tratto `attack`, anche su Slither', () => {
        const withAttackText = SPELL_MODIFICATIONS.filter(m => /spell attack roll/i.test(getFeats().find(f => f.id === m.feat)!.description));
        expect(withAttackText.map(m => m.feat).sort()).toEqual(['animate-net', 'forceful-push', 'toppling-tentacles']);
        const adds = withAttackText.filter(m => !getSpellBySlug(m.spell)!.traits.includes('attack'));
        expect(adds.map(m => m.feat).sort()).toEqual(['animate-net', 'forceful-push', 'toppling-tentacles']);
        const flagged = (c: Character, name: string) => getSpellModificationsFor(c, spell(name)).filter(m => m.addsAttackRoll).map(m => m.feat);
        expect(flagged(build(['forceful-push', 'agile-hand', 'larcenous-hand']), 'Telekinetic Hand')).toEqual(['forceful-push']);
        expect(flagged(build(['animate-net']), 'Animate Rope')).toEqual(['animate-net']);
        expect(flagged(build(['toppling-tentacles'], 14), 'Black Tentacles'), 'Black Tentacles ha già il tratto').toEqual([]);
        expect(spellHasAttackRoll(build(['toppling-tentacles'], 14), spell('Slither'))).toBe(false);
        expect(spellHasAttackRoll(chosen(['toppling-tentacles'], 'Slither', 'toppling-tentacles', 14), spell('Slither'))).toBe(true);
    });
    it('con Forceful Push scelto Telekinetic Hand ha il tiro per colpire; con Normale, Agile Hand o Larcenous Hand no', () => {
        const feats = ['forceful-push', 'agile-hand', 'larcenous-hand'];
        expect(spellHasAttackRoll(build(feats), spell('Telekinetic Hand'))).toBe(false);
        expect(spellHasAttackRoll(chosen(feats, 'Telekinetic Hand', 'forceful-push'), spell('Telekinetic Hand'))).toBe(true);
        expect(spellHasAttackRoll(chosen(feats, 'Telekinetic Hand', 'agile-hand'), spell('Telekinetic Hand'))).toBe(false);
        expect(spellHasAttackRoll(chosen(feats, 'Telekinetic Hand', 'larcenous-hand'), spell('Telekinetic Hand'))).toBe(false);
    });
    it('con Animate Net scelto Animate Rope ha il tiro per colpire; senza no', () => {
        expect(spellHasAttackRoll(build(['animate-net']), spell('Animate Rope'))).toBe(false);
        expect(spellHasAttackRoll(chosen(['animate-net'], 'Animate Rope', 'animate-net'), spell('Animate Rope'))).toBe(true);
    });
    it('Black Tentacles resta com\'è (ha già il tratto `attack`), con o senza Toppling Tentacles; un incantesimo senza tratto e senza modifica no', () => {
        expect(spellHasAttackRoll(build([]), spell('Black Tentacles'))).toBe(true);
        expect(spellHasAttackRoll(chosen(['toppling-tentacles'], 'Black Tentacles', 'toppling-tentacles'), spell('Black Tentacles'))).toBe(true);
        expect(spellHasAttackRoll(build([]), spell('Shield'))).toBe(false);
    });
    it('un talento sopra il livello o perso non aggiunge il tiro (la scelta resta salvata)', () => {
        const c = chosen(['forceful-push'], 'Telekinetic Hand', 'forceful-push', 14);
        expect(spellHasAttackRoll({ ...c, level: 2 }, spell('Telekinetic Hand'))).toBe(false);
        expect(spellHasAttackRoll({ ...c, feats: [] }, spell('Telekinetic Hand'))).toBe(false);
    });
});

describe('rango minimo al lancio', () => {
    it('la modifica scelta vale con il rango del lancio, non con il rango della riga senza lancio: Choking Smoke a 5 non vale, a 6 sì', () => {
        const c = chosen(['choking-smoke'], 'Fireball', 'choking-smoke');
        expect(getActiveSpellModification(c, spell('Fireball'), 5)).toBeUndefined();
        expect(getActiveSpellModification(c, spell('Fireball'), 6)?.feat).toBe('choking-smoke');
        expect(getActiveSpellModification(c, spell('Fireball'))?.feat, 'senza rango (nessun lancio in vista)').toBe('choking-smoke');
    });
});
