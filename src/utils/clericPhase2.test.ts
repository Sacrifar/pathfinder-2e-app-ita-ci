import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { applyFontHandsDice, applyClericDivineSkill } from './clericDivineFont';
import { resolveSpellDamage } from './spellRollModifiers';
import { getSelectedDomains } from './clericDomainSystem';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { clericFavoredWeaponRank } from './weaponFamiliarity';
import { getSyncretismFavoredWeaponIds } from './clericSyncretism';
import { getFeats, getSpells } from '../data/pf2e-loader';

vi.mock('../services/gmSession', () => ({}));

const mk = (feats: Array<{ featId: string; level: number; choices?: string[] }>, extra: Partial<Character> = {}): Character =>
    ({
        classId: getClassIdByName('Cleric'), level: 5, deityId: 'deity-pharasma', classSpecializationId: 'doctrine_cloistered',
        feats: feats.map(f => ({ source: 'class', ...f })), skills: [{ name: 'Religion', ability: 'wis', proficiency: 'untrained' }, { name: 'Medicine', ability: 'wis', proficiency: 'expert' }],
        ...extra,
    } as unknown as Character);

describe('Healing / Harming Hands', () => {
    it('d8 -> d10 su Heal e Harm solo con il talento', () => {
        const withHands = mk([{ featId: 'healing-hands', level: 1 }, { featId: '1W0a6YCyoYv8dm4e', level: 1 }]);
        expect(applyFontHandsDice(withHands, 'heal', '2d8 vitality')).toBe('2d10 vitality');
        expect(applyFontHandsDice(withHands, 'harm', '1d8 void')).toBe('1d10 void');
        expect(applyFontHandsDice(withHands, 'fireball', '6d6 fire')).toBe('6d6 fire');
        const only = mk([{ featId: 'healing-hands', level: 1 }]);
        expect(applyFontHandsDice(only, 'harm', '1d8 void')).toBe('1d8 void');
        expect(applyFontHandsDice(mk([]), 'heal', '1d8 vitality')).toBe('1d8 vitality');
    });

    it('con gli incantesimi veri (LoadedSpell.id = _id Foundry) Guarigione e Danno passano a d10', () => {
        const withHands = mk([{ featId: 'healing-hands', level: 1 }, { featId: '1W0a6YCyoYv8dm4e', level: 1 }]);
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const harm = getSpells().find(s => s.name === 'Harm')!;
        expect(heal.id).not.toBe('heal');
        expect(heal.damage).toMatch(/d8/);
        expect(applyFontHandsDice(withHands, heal.id, heal.damage)).toMatch(/d10/);
        expect(applyFontHandsDice(withHands, harm.id, harm.damage)).toMatch(/d10/);
        expect(applyFontHandsDice(mk([]), heal.id, heal.damage)).toBe(heal.damage);
    });

    it('resolveSpellDamage (riga, tiro e dettaglio di ogni fonte: slot, repertorio, innato, oggetto) dà d10 a Guarigione e Danno e lascia d8 agli altri', () => {
        const withHands = mk([{ featId: 'healing-hands', level: 1 }, { featId: '1W0a6YCyoYv8dm4e', level: 1 }]);
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const harm = getSpells().find(s => s.name === 'Harm')!;
        const spiritual = getSpells().find(s => s.damage && /d8/.test(s.damage) && s.name !== 'Heal' && s.name !== 'Harm')!;
        for (const s of [heal, harm]) {
            const r = resolveSpellDamage(withHands, s, s.damage, s.rank);
            expect(r.damage, s.name).toMatch(/d10/);
            expect(r.damage, s.name).not.toMatch(/d8/);
            expect(r.healing, s.name).toMatch(/d10/);
            expect(resolveSpellDamage(mk([]), s, s.damage, s.rank).damage, `${s.name} senza talento`).toMatch(/d8/);
        }
        expect(resolveSpellDamage(withHands, spiritual, spiritual.damage, spiritual.rank).damage).toBe(spiritual.damage);
    });
});

describe('divinita del Chierico: abilita divina', () => {
    it('addestra l\'abilita della divinita senza abbassare gradi piu alti', () => {
        const c = mk([]);
        const deity = getDeities().find(d => d.id === 'deity-pharasma')!;
        const skill = deity.skills[0].name;
        const out = applyClericDivineSkill({ ...c, skills: [{ name: skill, ability: 'wis', proficiency: 'untrained' }, { name: 'Athletics', ability: 'str', proficiency: 'expert' }] } as Character, true);
        expect(out.find(s => s.name === skill)!.proficiency).toBe('trained');
        expect(out.find(s => s.name === 'Athletics')!.proficiency).toBe('expert');
        expect(applyClericDivineSkill(c, false)).toBe(c.skills);
    });
});

describe('Syncretism', () => {
    const second = getDeities().find(d => d.id !== 'deity-pharasma' && d.domains.length > 0 && d.favoredWeapons.length > 0)!;
    it('espone la scelta di divinita e beneficio', () => {
        const f = getFeats().find(x => x.id === 'syncretism')!;
        expect(parseFeatChoices(f).map(c => c.flag)).toEqual(['syncretismDeity', 'syncretismBenefit']);
        const c = mk([]);
        const [dChoice, bChoice] = parseFeatChoices(f);
        expect(getChoiceOptions(dChoice, c)).not.toContain('deity-pharasma');
        expect(getChoiceOptions(bChoice, c, { syncretismDeity: second.id }).length).toBeGreaterThan(0);
        expect(getChoiceOptions(bChoice, mk([], { classSpecializationId: 'doctrine_warpriest' }), { syncretismDeity: second.id })).toEqual(['favored-weapon']);
    });
    it('Cloistered: dominio della seconda divinita', () => {
        const d = second.domains[0];
        const c = mk([{ featId: 'syncretism', level: 1, choices: [second.id, d] }]);
        expect(getSelectedDomains(c)).toContain(d);
    });
    it('Warpriest: arma preferita della seconda divinita con il suo rango', () => {
        const c = mk([{ featId: 'syncretism', level: 1, choices: [second.id, 'favored-weapon'] }], { classSpecializationId: 'doctrine_warpriest' });
        expect(getSyncretismFavoredWeaponIds(c)).toEqual(second.favoredWeapons.map(w => w.id));
        const w = second.favoredWeapons.find(x => x.id !== 'fist');
        if (w) expect(clericFavoredWeaponRank(c, { name: w.name, category: 'martial' } as never)).toBe(1);
    });
});

describe('promemoria talenti del Chierico', () => {
    it('elenca solo i talenti posseduti al livello corrente, con rango delle aure', async () => {
        const { getClericFeatReminders } = await import('./clericReminders');
        const c = mk([{ featId: 'cast-down', level: 6 }, { featId: 'kMLvQnx2vY7F3bjI', level: 16 }, { featId: 'martyr', level: 8 }], { level: 17 });
        const r = getClericFeatReminders(c);
        expect(r.map(x => x.id)).toEqual(['cast-down', 'martyr', 'eternal-blessing']);
        expect(r.find(x => x.id === 'eternal-blessing')!.text).toContain('rank 9');
        expect(getClericFeatReminders({ ...c, level: 7 } as Character).map(x => x.id)).toEqual(['cast-down']);
    });
});
