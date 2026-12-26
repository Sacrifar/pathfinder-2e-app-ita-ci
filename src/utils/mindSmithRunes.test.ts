import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { calculateDamageBreakdown } from './damageBreakdown';
import { getEquippedStrikeItems } from './strikeData';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { getMindRuneOptions, getMindWeaponRune, getMindWeaponRunes, isGhostBladeOn, MIND_RUNE_FLAG, GHOST_BLADE_FLAG } from './mindSmithWeapon';

const slugFeat = (slug: string) => getFeats().find(f => f.id === slug)!;
const dedication = slugFeat('mind-smith-dedication');
const runic = slugFeat('runic-mind-smithing');
const advanced = slugFeat('advanced-runic-mind-smithing');
const ghost = slugFeat('ghost-blade');

const entry = (feat: { id: string }, level: number, extra: Record<string, unknown> = {}) =>
    ({ featId: feat.id, level, source: 'archetype' as const, slotType: 'archetype' as const, ...extra });
// slot 'archetype': attivo solo con Archetipo Gratuito acceso (variantRules.freeArchetype)
const mk = (level: number, feats: unknown[]): Character => ({
    ...createEmptyCharacter(), level, feats, variantRules: { freeArchetype: true },
    abilityScores: { str: 16, dex: 16, con: 10, int: 10, wis: 10, cha: 10 },
    weaponProficiencies: [{ category: 'martial', proficiency: 'trained' }],
} as unknown as Character);
const ded = () => entry(dedication, 2, { choices: ['d8'] });

describe('B110 M3: Runic Mind Smithing e Ghost Blade', () => {
    it('senza Runic Mind Smithing nessuna runa; con il talento la lista base, con quello avanzato anche le maggiori e sacra/sacrilega', () => {
        expect(getMindRuneOptions(mk(10, [ded()]))).toEqual([]);
        expect(getMindRuneOptions(mk(10, [ded(), entry(runic, 10)]))).toEqual(['corrosive', 'flaming', 'frost', 'shock', 'thundering', 'vitalizing']);
        const adv = getMindRuneOptions(mk(16, [ded(), entry(runic, 10), entry(advanced, 16)]));
        expect(adv).toContain('flamingGreater');
        expect(adv).toContain('vitalizingGreater');
        expect(adv).toContain('holy');
        expect(adv).toContain('unholy');
    });

    it('la scelta giornaliera e\' nel pannello e mette la runa sull\'arma mentale', () => {
        let c = mk(10, [ded(), entry(runic, 10)]);
        const pick = listFeatDailyPicks(c).find(p => p.flag === MIND_RUNE_FLAG)!;
        expect(pick).toMatchObject({ kind: 'daily', value: undefined });
        expect(pick.options).toContain('flaming');
        expect(getMindWeaponRunes(c)).toBeUndefined();
        c = setFeatDailyPick(c, runic.id, MIND_RUNE_FLAG, 'flaming');
        expect(getMindWeaponRune(c)).toBe('flaming');
        const mind = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === 'mind-weapon') as { runes?: { propertyRunes?: string[] } };
        expect(mind.runes?.propertyRunes).toEqual(['flaming']);
    });

    it('una runa maggiore scelta resta salvata ma non vale senza il talento avanzato (builder: niente cancellato)', () => {
        let c = mk(16, [ded(), entry(runic, 10), entry(advanced, 16)]);
        c = setFeatDailyPick(c, runic.id, MIND_RUNE_FLAG, 'holy');
        expect(getMindWeaponRune(c)).toBe('holy');
        const lower = { ...c, level: 12 } as Character;
        expect(getMindWeaponRune(lower)).toBeUndefined();
        expect(lower.feats.find(f => f.featId === runic.id)?.choiceMap?.[MIND_RUNE_FLAG]).toBe('holy');
        expect(getMindWeaponRune({ ...c, level: 16 } as Character)).toBe('holy');
    });

    it('Ghost Blade: interruttore del pannello (spento di default) che aggiunge tocco spettrale, sommabile alla runa del giorno', () => {
        let c = mk(10, [ded(), entry(runic, 10), entry(ghost, 4)]);
        const pick = listFeatDailyPicks(c).find(p => p.flag === GHOST_BLADE_FLAG)!;
        expect(pick).toMatchObject({ kind: 'option', value: undefined });
        expect(isGhostBladeOn(c)).toBe(false);
        c = setFeatDailyPick(c, ghost.id, GHOST_BLADE_FLAG, 'on');
        expect(isGhostBladeOn(c)).toBe(true);
        expect(getMindWeaponRunes(c)).toEqual({ propertyRunes: ['ghostTouch'] });
        c = setFeatDailyPick(c, runic.id, MIND_RUNE_FLAG, 'frost');
        expect(getMindWeaponRunes(c)).toEqual({ propertyRunes: ['frost', 'ghostTouch'] });
        // sotto il livello del talento l'interruttore non vale
        expect(isGhostBladeOn({ ...c, level: 3 } as Character)).toBe(false);
    });

    it('Mind Projectiles: la runa arriva anche alla forma a distanza, con il suo danno extra nella Strike', () => {
        const projectiles = slugFeat('mind-projectiles');
        let c = mk(10, [ded(), entry(runic, 10), entry(projectiles, 8)]);
        c = setFeatDailyPick(c, runic.id, MIND_RUNE_FLAG, 'flaming');
        const items = getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ id: string; weaponData: LoadedWeapon; runes?: { propertyRunes?: string[] } }>;
        for (const id of ['mind-weapon', 'mind-weapon-ranged']) {
            const it = items.find(i => i.id === id)!;
            expect(it.runes?.propertyRunes).toEqual(['flaming']);
            const rune = calculateDamageBreakdown(c, it.weaponData, false, it as never, ['flaming']).runes.find(r => r.type === 'rune-property');
            expect(rune).toMatchObject({ value: '1d6', damageType: 'fire' });
        }
    });

    it('_id Foundry al posto degli slug: stessi effetti', () => {
        expect([runic.rawId, advanced.rawId, ghost.rawId]).toEqual(['2uQbQgz1AbjzcFSp', 'fgnfXwFcn9jZlXGD', 'tor4lzY0wpNcJd2U']);
        const raw = (feat: { rawId?: string; id: string }, level: number, extra: Record<string, unknown> = {}) => ({ ...entry({ id: feat.rawId || feat.id }, level), ...extra });
        let c = mk(16, [ded(), raw(runic, 10), raw(advanced, 16), raw(ghost, 4)]);
        expect(getMindRuneOptions(c)).toContain('holy');
        c = setFeatDailyPick(c, runic.rawId!, MIND_RUNE_FLAG, 'holy');
        c = setFeatDailyPick(c, ghost.rawId!, GHOST_BLADE_FLAG, 'on');
        expect(getMindWeaponRunes(c)).toEqual({ propertyRunes: ['holy', 'ghostTouch'] });
    });

    it('senza arma mentale (forma della Dedizione non scelta) la runa non e\' offerta', () => {
        const noShape = mk(10, [entry(dedication, 2), entry(runic, 10)]);
        expect(getMindRuneOptions(noShape)).toEqual([]);
        expect(listFeatDailyPicks(noShape).some(p => p.flag === MIND_RUNE_FLAG)).toBe(false);
    });

    it('senza arma mentale (niente Dedizione) Ghost Blade e la runa non fanno nulla', () => {
        const c = mk(10, [entry(ghost, 4, { choiceMap: { [GHOST_BLADE_FLAG]: 'on' } })]);
        expect(listFeatDailyPicks(c).some(p => p.flag === GHOST_BLADE_FLAG)).toBe(false);
    });
});
