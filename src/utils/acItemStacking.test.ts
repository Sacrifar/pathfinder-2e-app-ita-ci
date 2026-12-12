/**
 * Bonus di oggetto alla CA: non si sommano, vale il più alto (l'armatura con la sua runa è uno di loro). Fanno eccezione le armature
 * naturali (Posizione della Montagna, Pelle Animale, le Scaglie), che per testo si sommano alla runa di potenza, ad Armatura Mistica
 * e ai Bracciali di Forza, e a nient'altro.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats, getGear } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { BUFF_PRESETS } from './buffPresets';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';

beforeAll(async () => {
    await loadContentTranslations();
});

const feat = (name: string): CharacterFeat => {
    const found = getFeats().find(f => f.name === name)!;
    expect(found, name).toBeDefined();
    return { featId: found.id, level: 1, source: 'class', slotType: 'class' };
};

const build = (level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, classId: classes.find(x => x.name === 'Monk')!.id, level, feats, ...extra } as Character);
};

/** Il ricalcolo rifà la classe armatura dall'equipaggiamento: l'armatura di prova si scrive dopo */
const armored = (c: Character, acBonus: number): Character => ({ ...c, armorClass: { ...c.armorClass, acBonus, dexCap: 99 } });

const itemBuff = (bonus: number, over: Partial<Buff> = {}): Buff => ({ id: `b${bonus}`, name: 'Prova', bonus, type: 'item', selector: 'ac', ...over });
const mystic = (): Buff => {
    const { key: _key, spell: _spell, ...preset } = BUFF_PRESETS.find(p => p.key === 'mageArmor')!;
    return { ...preset, id: 'mystic' };
};
const bands: Buff = itemBuff(1, { id: 'equipment:bands:ac', name: 'Bands of Force', source: 'equipment:Bands of Force', slug: 'bands-of-force' });

const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));
const withBuffs = (c: Character, ...buffs: Buff[]): Character => ({ ...c, buffs: [...(c.buffs ?? []), ...buffs] });

describe('CA: armatura e altri bonus di oggetto', () => {
    const leather = () => armored(build(1), 1);

    it('armatura +1 e un bonus di oggetto +1 da un effetto: non si sommano', () => {
        expect(ac(withBuffs(leather(), itemBuff(1)))).toBe(ac(leather()));
    });

    it('armatura +1 e Armatura Mistica: non si sommano', () => {
        expect(ac(withBuffs(leather(), mystic()))).toBe(ac(leather()));
    });

    it('con un bonus più alto dell\'armatura vale quello: +4 su armatura +1 dà 3 in più', () => {
        expect(ac(withBuffs(leather(), itemBuff(4))) - ac(leather())).toBe(3);
    });

    it('con ABP il potenziamento sta con l\'armatura', () => {
        const c = armored(build(5, [], { variantRules: { automaticBonusProgression: true } as Character['variantRules'] }), 1);
        // 5°: potenziamento di difesa +1, quindi l'armatura vale +2
        expect(ac(withBuffs(c, itemBuff(1)))).toBe(ac(c));
        expect(ac(withBuffs(c, itemBuff(3))) - ac(c)).toBe(1);
    });

    it('senza armatura un bonus di oggetto conta per intero', () => {
        expect(ac(withBuffs(build(1), itemBuff(2))) - ac(build(1))).toBe(2);
    });
});

describe('CA: armature naturali', () => {
    const stance = (c: Character): Character => ({ ...c, activeToggles: [...(c.activeToggles ?? []), 'stance:mountain-stance'] });
    const mountain = () => build(1, [feat('Mountain Stance')]);

    it('Posizione della Montagna si somma ad Armatura Mistica e ai Bracciali di Forza, non fra loro', () => {
        const base = stance(mountain());
        expect(ac(withBuffs(base, mystic())) - ac(base)).toBe(1);
        expect(ac(withBuffs(base, bands)) - ac(base)).toBe(1);
        expect(ac(withBuffs(base, mystic(), bands)) - ac(base)).toBe(1);
    });

    it('un altro bonus di oggetto non si somma alla postura', () => {
        const base = stance(mountain());
        expect(ac(withBuffs(base, itemBuff(2)))).toBe(ac(base));
        expect(ac(withBuffs(base, itemBuff(6))) - ac(base)).toBe(2);
    });

    it('Squame d\'Acciaio si sommano alla runa di potenza', () => {
        const scales = build(1, [feat('Scales of Steel')]);
        const plain = build(1);
        const withRune = (c: Character) => ac(withBuffs(c, itemBuff(1, { id: 'rune', source: 'equipment:Bands of Force', slug: 'bands-of-force' })));
        expect(ac(scales) - ac(plain)).toBe(1);
        expect(withRune(scales) - withRune(plain)).toBe(1);
    });

    /**
     * Foundry scrive il cumulo con i Bracciali di Forza anche come AdjustModifier sul loro slug (+2 da Scaglie del Drago): la CA lo
     * calcola già da sé, e il bonus non va contato due volte. Qui i Bracciali sono indossati davvero, prima del ricalcolo.
     */
    it.each([
        ['Scales of the Dragon', 5, ['Dragon Disciple Dedication', 'Scales of the Dragon'], {}],
        ['Scales of Steel', 5, ['Scales of Steel'], {}],
        ['Scales of the Dragon con Scaly Hide', 5, ['Scaly Hide', 'Dragon Disciple Dedication', 'Scales of the Dragon'], {}],
        ['Posizione della Montagna', 5, ['Mountain Stance'], { activeToggles: ['stance:mountain-stance'] }],
        ['Pelle Animale in ira', 6, ['Animal Skin'], { conditions: [{ id: 'rage' }] }],
    ] as const)('%s con i Bracciali di Forza indossati: natura più bracciali, una volta sola', (_name, level, names, extra) => {
        const item = getGear().find(g => g.name === 'Bands of Force')!;
        const feats = () => names.map(feat);
        const wear = { equipment: [{ id: item.id, name: item.name, bulk: 0, worn: true, invested: true }] };
        const bare = build(level, feats(), extra as unknown as Partial<Character>);
        const worn = build(level, feats(), { ...(extra as unknown as Partial<Character>), ...wear });
        const plain = build(level);
        const skin = ac(bare) - ac(plain);
        expect(skin).toBeGreaterThan(0);
        expect(ac(worn) - ac(plain)).toBe(skin + 1);
    });

    it('Scaly Hide: +1, +2 dal 5°; con i Bracciali di Forza si somma una volta sola', () => {
        const item = getGear().find(g => g.name === 'Bands of Force')!;
        const wear = { equipment: [{ id: item.id, name: item.name, bulk: 0, worn: true, invested: true }] };
        for (const [level, bonus] of [[1, 1], [5, 2]] as const) {
            const plain = ac(build(level));
            expect(ac(build(level, [feat('Scaly Hide')])) - plain, `livello ${level}`).toBe(bonus);
            expect(ac(build(level, [feat('Scaly Hide')], wear)) - plain, `livello ${level}`).toBe(bonus + 1);
        }
    });

    it('due armature naturali non si sommano', () => {
        const both = stance(build(1, [feat('Mountain Stance'), feat('Scales of Steel')]));
        expect(ac(both)).toBe(ac(stance(mountain())));
    });
});
