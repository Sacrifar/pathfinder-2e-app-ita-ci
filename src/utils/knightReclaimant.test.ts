import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getFocusSpellStats } from './spellPanelStats';
import { getSpellSources } from './spellSources';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

/**
 * Knight Reclaimant (Lastwall):
 *  - For Love, For Lightning (12°): «You learn the For Love, For Lightning focus spell ... Your knight reclaimant focus spells are divine spells; when you gain
 *    this feat, you become trained in divine spell attacks and spell DCs. Charisma is the key spellcasting ability for knight reclaimant focus spells.»
 *  - Crimson Oath Devotion (14°; prerequisiti: la Dedizione e «ability to cast focus spells»): «You become an expert in divine spell attacks and spell DCs.»
 *    (anche: 2 punti focus al Refocus, fuori da questo lotto)
 * Scheda di prova: Saggezza 18, Carisma 10.
 */
const byName = new Map(getFeats().map(f => [f.name, f]));
const spellId = (name: string): string => getSpells().find(s => s.name === name)!.id;

function chain(name: string, acc: string[] = []): string[] {
    const f = byName.get(name);
    if (!f || acc.includes(name)) return acc;
    for (const p of f.prerequisites ?? []) {
        const pn = typeof p === 'string' ? p : (p as { value?: string }).value ?? '';
        if (byName.has(pn)) chain(pn, acc);
    }
    acc.push(name);
    return acc;
}

/** Guerriero (o altra classe) di livello `level` con i talenti e le loro Dedizioni; ogni talento e' preso al suo livello (come nella scheda) */
const sheet = (names: string[], level = 14, over: Partial<Character> = {}, entryExtra: Record<string, unknown> = {}): Character => {
    const all = [...new Set(names.flatMap(n => chain(n)))];
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
        feats: all.map(n => ({ featId: byName.get(n)!.rawId || byName.get(n)!.id, level: Math.min(level, byName.get(n)!.level), source: 'class' as const, slotType: 'class' as const, choices: [], ...entryExtra })),
        ...over,
    } as unknown as Character);
};
const stats = (c: Character, spell: string) => {
    const st = getFocusSpellStats(c, spellId(spell));
    return { source: st.source?.id, tradition: st.source?.tradition, ability: st.keyAbility, rank: st.proficiency };
};

describe('For Love, For Lightning: incantesimo di focalizzazione divino, Carisma', () => {
    it('Guerriero 12°: l\'incantesimo e\' tra i focus, con la sua fonte divina / Carisma / addestrato (non il blocco neutro)', () => {
        const c = sheet(['For Love, For Lightning'], 12);
        expect(c.spellcasting?.focusSpells).toContain(spellId('For Love, For Lightning'));
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        const n = stats(c, 'For Love, For Lightning');
        expect(n.source, 'nessuna fonte: ricade sul blocco').toBeDefined();
        expect([n.tradition, n.ability, n.rank]).toEqual(['divine', 'cha', 'trained']);
    });

    it('con Invoke the Crimson Oath: due incantesimi, due punti focus, stesso gruppo divino', () => {
        const c = sheet(['For Love, For Lightning', 'Invoke the Crimson Oath'], 12);
        expect(c.spellcasting?.focusPool?.max).toBe(2);
        expect(stats(c, 'Invoke the Crimson Oath')).toMatchObject({ tradition: 'divine', ability: 'cha' });
        expect(stats(c, 'For Love, For Lightning')).toMatchObject({ tradition: 'divine', ability: 'cha' });
    });

    it('invariante del builder: sotto il 12° nessun incantesimo ne\' fonte, il talento resta; risalendo torna', () => {
        const up = sheet(['For Love, For Lightning'], 12);
        const down = recalculateCharacter({ ...up, level: 8 });
        expect(down.feats.length).toBe(up.feats.length);
        expect(down.spellcasting?.focusSpells ?? []).not.toContain(spellId('For Love, For Lightning'));
        expect(stats(recalculateCharacter({ ...down, level: 12 }), 'For Love, For Lightning').tradition).toBe('divine');
    });
});

describe('Crimson Oath Devotion: esperto negli incantesimi divini', () => {
    const DEVOTION = ['Invoke the Crimson Oath', 'Crimson Oath Devotion'];

    it('Guerriero 14°: Invoke the Crimson Oath addestrato senza il talento, esperto con', () => {
        expect(stats(sheet(['Invoke the Crimson Oath'], 14), 'Invoke the Crimson Oath').rank).toBe('trained');
        const c = sheet(DEVOTION, 14);
        expect(stats(c, 'Invoke the Crimson Oath')).toMatchObject({ tradition: 'divine', rank: 'expert' });
        expect(getFocusSpellStats(c, spellId('Invoke the Crimson Oath')).spellDC).toBe(10 + 0 + 14 + 4); // Carisma +0, esperto al 14°
    });

    it('alza la statistica base (Foundry: subfeatures.proficiencies.spellcasting.rank 2): TUTTE le fonti, anche Blessed One e una fonte occulta (Perfect Strike)', () => {
        const c = sheet([...DEVOTION, 'Blessed One Dedication', 'Perfect Strike'], 14);
        expect(stats(c, 'Lay on Hands')).toMatchObject({ tradition: 'divine', rank: 'expert' });
        // decisione del coordinatore 2026-11-19: una sola statistica, non limitata alle fonti divine (prima: l'occulta restava addestrata)
        expect(stats(c, 'Perfect Strike')).toMatchObject({ tradition: 'occult', rank: 'expert' });
        expect(getSpellSources(c).every(s => s.proficiency === 'expert')).toBe(true);
    });

    it('un incantatore divino piu\' alto non scende: Chierico 15° (maestro) con la Dedizione e il talento resta maestro', () => {
        const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 15,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 } } as Character);
        const feats = [...new Set(DEVOTION.flatMap(n => chain(n)))].map(n => ({ featId: byName.get(n)!.rawId!, level: Math.min(15, byName.get(n)!.level), source: 'class' as const, slotType: 'class' as const, choices: [] }));
        const c = recalculateCharacter({ ...base, feats } as unknown as Character);
        const cls = getSpellSources(c).find(s => s.kind === 'class')!;
        expect(cls.proficiency).toBe('master');
        expect(stats(c, 'Invoke the Crimson Oath').rank).toBe('master'); // il grado di classe nella tradizione (e non scende a esperto)
    });

    it('sotto il 14° il talento non agisce (resta nella scheda, risalendo torna); con l\'archetipo spento niente', () => {
        const up = sheet(DEVOTION, 14);
        const down = recalculateCharacter({ ...up, level: 12 });
        expect(down.feats.length).toBe(up.feats.length);
        expect(stats(down, 'Invoke the Crimson Oath').rank).toBe('trained');
        expect(stats(recalculateCharacter({ ...down, level: 14 }), 'Invoke the Crimson Oath').rank).toBe('expert');
        const off = recalculateCharacter({ ...up, feats: up.feats.map(f => (byName.get('Crimson Oath Devotion')!.rawId === f.featId ? { ...f, slotType: 'archetype' as const } : f)) } as Character);
        expect(stats(off, 'Invoke the Crimson Oath').rank).toBe('trained');
        // controprova: la stessa voce nello slot archetipo con Archetipo Gratuito ACCESO torna attiva (la causa e' lo slot, non un talento senza effetto)
        expect(stats(recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } } as Character), 'Invoke the Crimson Oath').rank).toBe('expert');
    });

    it('ricalcolo idempotente', () => {
        const c = sheet([...DEVOTION, 'Blessed One Dedication'], 14);
        const again = recalculateCharacter(c);
        expect(again.spellcasting).toEqual(c.spellcasting);
        expect(getSpellSources(again)).toEqual(getSpellSources(c));
    });
});
