import { expect, it } from 'vitest';
import { getArmor, getFeatById, getWeapons } from '../data';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getStrikeRows } from './printStrikes';
import { setSituationToggle } from './situationalToggles';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const taunt = 'target:effect:taunt:{actor|signature}';
function hero(name: string, level: number, raw = false): Character {
    const weapon = getWeapons().find(w => w.name === name)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), level, classId: getClassIdByName('Guardian')!,
        feats: ['proud-nail', 'demolish-defenses', 'clobber'].map(slug => {
            const feat = getFeatById(slug)!;
            return { featId: raw ? feat.rawId! : slug, level: feat.level, source: 'class' as const };
        }),
        equipment: [{ id: weapon.id, name, bulk: 1, wielded: { hands: 1 } }],
    });
}
function damage(c: Character) {
    const item = c.equipment[0];
    const weapon = getWeapons().find(w => w.id === item.id)!;
    const { view, thrown } = buildWeaponStrikeViews(c, weapon, item, false, () => '');
    const paper = getStrikeRows(c, { language: 'it' }).find(r => r.id === item.id)!;
    return { roll: view.damage, printed: paper.damage, thrown: thrown?.damage };
}
const on = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));

it('Clobber richiede armatura media o pesante anche col segno già salvato, consente l’arco', () => {
    for (const [name, allowed] of [['', false], ['Leather Armor', false], ['Breastplate', true], ['Full Plate', true]] as const) {
        const c = { ...hero(allowed ? 'Shortbow' : 'Longsword', 18), equippedArmor: name ? getArmor().find(a => a.name === name)!.id : undefined };
        const active = on(c, 'clobber');
        expect.soft(groupsForPanel(collectSituationalEffects(active).groups).some(g => g.toggle === 'clobber')).toBe(allowed);
        if (allowed) expect(damage(active).roll).toBe(damage(c).roll + '+1d6');
        else expect.soft(damage(active)).toEqual(damage(c));
    }
});

it('un Colpo per attività, comprese le vecchie spunte simultanee', () => {
    const c = { ...hero('Longsword', 20, true), equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id };
    const first = on(on(c, taunt), 'proud-nail');
    const second = on(first, 'clobber');
    const third = on(second, 'demolish-defenses');
    expect.soft(damage(second)).toEqual(damage(on(c, 'clobber')));
    const only = damage(on(on(c, taunt), 'demolish-defenses'));
    expect(only.roll).toBe(damage(c).roll + '+2d8');
    expect.soft(damage(third)).toEqual(only);
    expect.soft(damage({ ...c, activeToggles: [taunt, 'proud-nail', 'clobber', 'demolish-defenses'] })).toEqual(only);
    expect.soft(damage(on(third, 'proud-nail'))).toEqual(damage(first));
});

it.each([
    ['proud-nail', 4, 1], ['proud-nail', 10, 2], ['proud-nail', 18, 3], ['demolish-defenses', 18, 2],
] as const)('%s al %i solo in mischia, anche passando al lancio', (slug, level, extra) => {
    const bow = hero('Shortbow', level, true);
    expect.soft(damage(on(on(bow, taunt), slug))).toEqual(damage(bow));
    const dagger = hero('Dagger', level);
    const result = damage(on(on(dagger, taunt), slug));
    expect.soft(result.thrown).toBe(damage(dagger).thrown);
    expect(result.roll).toContain('+' + extra + 'd4');
    expect(result.printed.replace(/\s/g, '')).toContain('+' + extra + 'd4');
});
