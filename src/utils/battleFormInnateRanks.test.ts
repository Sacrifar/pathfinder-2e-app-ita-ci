/**
 * Linguetta Forma con un incantesimo di forma INNATO (lotto 2 di fix-forme-talenti, richiesta del coordinatore per la #698 degli innati):
 * un innato si lancia al suo rango (`heightenedRank` fissato dalla fonte, altrimenti il rango dell'incantesimo), non a qualunque rango
 * fino al massimo del livello. Se lo stesso incantesimo arriva anche da un'altra fonte (noto, preparato...), restano tutti i ranghi.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type InnateSpell } from '../types/character';
import { getBattleFormsByFamily } from '../data/battleForms';
import { getSpells } from '../data/pf2e-loader';
import { getBattleFormFamilyOptions, getBattleFormRankOptions } from './battleFormTab';

const spellId = (name: string) => getSpells().find(x => x.name === name)!.id;

const pc = (level: number, innate: Partial<InnateSpell>[], knownSpells: string[] = []): Character => {
    const base = createEmptyCharacter();
    return {
        ...base, id: 'pg-innato-forma', level,
        spellcasting: {
            ...base.spellcasting!, knownSpells,
            innateSpells: innate.map(i => ({ uses: 1, maxUses: 1, source: 'Feat', sourceType: 'feat', ...i }) as InnateSpell),
        },
    } as Character;
};

const ranksOf = (c: Character, family: string) => getBattleFormRankOptions(c, getBattleFormsByFamily(family)[0], 'spell');

describe('forma da un incantesimo innato: solo il rango dell\'innato', () => {
    // Forma di Drago è di 6° rango nel Remaster
    it('innato senza rango fissato: il rango dell\'incantesimo, anche quando il livello permetterebbe di più', () => {
        const c = pc(20, [{ spellId: spellId('Dragon Form') }]);
        expect(getBattleFormFamilyOptions(c).families.find(f => f.family === 'Dragon Form')?.sources).toContain('spell');
        expect(ranksOf(c, 'Dragon Form')).toEqual([6]);
    });

    it('innato con il rango fissato dalla fonte: solo quello', () => {
        expect(ranksOf(pc(20, [{ spellId: spellId('Dragon Form'), heightenedRank: 8 }]), 'Dragon Form')).toEqual([8]);
    });

    it('due fonti innate a ranghi diversi: entrambi i ranghi', () => {
        const c = pc(20, [{ spellId: spellId('Dragon Form') }, { spellId: spellId('Dragon Form'), heightenedRank: 7, source: 'Altro' }]);
        expect(ranksOf(c, 'Dragon Form')).toEqual([6, 7]);
    });

    it('lo stesso incantesimo anche come noto: tutti i ranghi fino al massimo del livello', () => {
        const id = spellId('Dragon Form');
        expect(ranksOf(pc(20, [{ spellId: id }], [id]), 'Dragon Form')).toEqual([6, 7, 8, 9, 10]);
    });

    it('incantesimo solo noto (nessun innato): come prima', () => {
        const id = spellId('Dragon Form');
        expect(ranksOf(pc(14, [], [id]), 'Dragon Form')).toEqual([6, 7]);
    });
});
