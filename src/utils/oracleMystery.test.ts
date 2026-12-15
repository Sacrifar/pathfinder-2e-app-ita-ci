import { describe, expect, it } from 'vitest';
import { findMysterySpell, getAllMysteries, getMysteryById, getMysterySpellsForLevel } from './oracleMystery';

describe('oracle mysteries', () => {
  it('every revelation and granted spell resolves in the dataset', () => {
    const missing: string[] = [];
    for (const m of getAllMysteries()) {
      for (const id of [...Object.values(m.revelationSpells), ...Object.values(m.grantedSpells)]) {
        if (id && !findMysterySpell(id)) missing.push(`${m.id}:${id}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('Flames initial revelation is Incendiary Aura (Player Core 2)', () => {
    expect(getMysteryById('mystery_flames')?.revelationSpells.initial).toBe('incendiary-aura');
  });
  it('granted spell rank N unlocks at level 2N-1', () => {
    const g = getMysteryById('mystery_flames')!.grantedSpells;
    const at = (lvl: number) => getMysterySpellsForLevel('mystery_flames', lvl);
    expect(at(1)).toContain(g.rank1);
    expect(at(2)).not.toContain(g.rank2);
    expect(at(3)).toContain(g.rank2);
    expect(at(4)).not.toContain(g.rank3);
    expect(at(5)).toContain(g.rank3);
  });
  it('Ashes/Blight/Time revelation spells follow Divine Mysteries / Dark Archive', () => {
    const r = (id: string) => getMysteryById(id)!.revelationSpells;
    expect(r('mystery_ashes')).toMatchObject({ initial: 'ashen-wind', advanced: 'incendiary-ashes', greater: 'ash-form' });
    expect(r('mystery_blight')).toMatchObject({ initial: 'ulcerous-canker', advanced: 'purging-toxins', greater: 'accelerated-decomposition' });
    expect(r('mystery_time')).toMatchObject({ initial: 'temporal-distortion', advanced: 'time-skip', greater: 'manifold-lives' });
  });
  it('Ashes/Blight/Time granted spells follow Divine Mysteries / Dark Archive', () => {
    const g = (id: string) => getMysteryById(id)!.grantedSpells;
    expect(g('mystery_ashes')).toEqual({ cantrip: 'ignition', rank1: 'breathe-fire', rank2: 'mist', rank6: 'disintegrate' });
    expect(g('mystery_blight')).toEqual({ cantrip: 'caustic-blast', rank1: 'noxious-vapors', rank2: 'fungal-infestation', rank5: 'toxic-cloud' });
    expect(g('mystery_time')).toEqual({ cantrip: 'time-sense', rank1: 'deja-vu', rank3: 'time-pocket', rank7: 'time-beacon' });
  });
});
