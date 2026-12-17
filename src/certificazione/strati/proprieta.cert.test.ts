import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { createAnimalCompanion } from '../../data';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { chiave, confrontoCopie, confrontoIncantesimi, confrontoOrdine, derivati, differenze, rimettili, rispondi, verificaOrdineMagia } from './proprieta';

it('segnala una scelta scomparsa anche a numeri invariati', () => {
    const prima = { hp: 100, feats: [{ choices: ['a', 'b'] }] };
    const dopo = { feats: [{ choices: ['a'] }], hp: 100 };
    expect(differenze(prima, dopo)).toEqual(['feats.0.choices.1']);
    expect(differenze(dopo, prima)).toEqual(['feats.0.choices.1']);
});

it('distingue il riordino di una lista dal riordino delle chiavi JSON', () => {
    expect(differenze({ a: 2, b: 3 }, { b: 3, a: 2 })).toEqual([]);
    expect(differenze({ focus: ['a', 'b'] }, { focus: ['b', 'a'] })).toEqual(['focus.0', 'focus.1']);
    expect(differenze({ focus: [] }, { focus: {} })).toEqual(['focus']);
});

const talento = (featId: string): CharacterFeat => ({ featId, source: 'class', level: 1, slotType: 'class' });
function ladro() {
    const pg = createEmptyCharacter();
    pg.name = 'rogue-02';
    pg.feats = ['nimble-dodge', 'trap-finder', 'tumble-behind'].map(talento);
    return pg;
}

it('01 accetta solo la ripresa in coda mantenendo il resto in ordine', () => {
    const pg = ladro(), [a,b,c] = pg.feats;
    const via = { ...pg, feats: [b,c] };
    expect(confrontoOrdine(pg, { ...pg, feats: [b,c,a] }, via)).toEqual([]);
    expect(confrontoOrdine(pg, { ...pg, feats: [c,b,a] }, via)).not.toEqual([]);
});

it('08 non riprende un secondo talento manuale perso per errore', () => {
    const pg = ladro();
    expect(() => rimettili(pg, pg.feats[0], { ...pg, feats: pg.feats.slice(2) })).toThrow(/perdita collaterale/);
});

it('09 conta le copie in eccesso e boccia un effetto doppio anche con ordini concordi', () => {
    const doppia = { attive: ['shield-block','shield-block'], derivati: { bonus: 1 } };
    const info: string[] = [];
    expect.soft(confrontoCopie(doppia, doppia, false, { bonus: 1 }, info)).toEqual([]);
    expect(info).toHaveLength(2);
    expect(confrontoCopie({ ...doppia, attive: [] }, doppia, false, { bonus: 1 })).not.toEqual([]);
    expect(confrontoCopie({ ...doppia, attive: ['a'] }, doppia, true, { bonus: 1 })).not.toEqual([]);
    const doppio = { attive: ['shield-block'], derivati: { bonus: 2 } };
    expect(confrontoCopie(doppio, doppio, false, { bonus: 1 })).not.toEqual([]);
});

it('11 misura maturità e abilità del compagno salvato in pets', () => {
    const c = createEmptyCharacter();
    c.level = 4;
    c.feats = [{ ...talento('beastmaster-dedication'), level: 2 }];
    c.pets = [createAnimalCompanion('Bear', 'bear', 2)];
    const giovane = derivati(c);
    c.feats.push({ ...talento('mature-beastmaster-companion'), level: 4 });
    expect(differenze(giovane, derivati(c))).toContain('animali.0.stage');
    const maturo = derivati(c);
    expect(differenze(giovane, maturo).some(k => k.startsWith('animali.0.skills'))).toBe(true);
    expect(differenze(maturo, { ...maturo, animali: [{ ...maturo.animali[0], esibizione: 'expert' }] }))
        .toContain('animali.0.esibizione');
    c.level = 2;
    expect(derivati(c).animali[0].stage).toBe('young');
});

it('18 distingue le concessioni ripetute da due genitori dello stesso tipo', () => {
    const figlia = { ...talento('additional-lore'), grantedBy: 'parent', choiceParentId: 'p:1' };
    expect(chiave(figlia)).not.toBe(chiave({ ...figlia, choiceParentId: 'p:2' }));
});

it('19 continua le altre risposte dopo la sostituzione di Acrobazia', () => {
    const f = { ...talento('wizard-dedication'), choiceMap: { conditionalSkill_0: 'Acrobatics', school: 'battle' } };
    const pg = { ...ladro(), feats: [f] };
    const c = { ...pg, feats: [{ ...f, choiceMap: {} }] };
    const messaggi: string[] = [];
    const leggi = (p: Character) => ['conditionalSkill_0','school'].map((k,i) => ({
        parentId: 'feat-0', id: 'feat-0-' + k, value: p.feats[0].choiceMap?.[k],
        options: [{ value: i ? 'battle' : 'Society', label: k }],
        select: (x: Character, v: string) => ({ ...x, feats: [{ ...f, choiceMap: { ...x.feats[0].choiceMap, [k]: v } }] }),
    } as PlanChoice));
    const ripreso = rispondi(c, f, pg, undefined, messaggi, leggi);
    expect(messaggi.join()).toContain('non offerta Acrobatics');
    expect(ripreso.feats[0].choiceMap?.school).toBe('battle');
});

it('riconosce la ripresa nel gruppo di devozione senza spostare l’archetipo', () => {
    const magia = (devozione: string[], ordine = ['classe', ...devozione, 'archetipo']) => ({
        spellcasting: { focusSpells: ordine, devotionFocusSpells: devozione, archetypeFocusSpells: ['archetipo'] } as Character['spellcasting'],
    });
    const prima = magia(['a','b']), via = magia(['b']);
    expect(verificaOrdineMagia(prima, magia(['b','a']), via)).toEqual([]);
    expect(verificaOrdineMagia(prima, magia(['b','a'], ['classe','b','archetipo','a']), via)).not.toEqual([]);
    expect(verificaOrdineMagia(prima, magia(['b','b']), via)).not.toEqual([]);
});

it('20 distingue due rotazioni degli stessi tre incantesimi', () => {
    const prima = ['a','b','c'], via = ['b','c'];
    expect(confrontoIncantesimi(prima, ['b','c','a'], via)).not.toEqual(confrontoIncantesimi(prima, ['c','a','b'], via));
});
