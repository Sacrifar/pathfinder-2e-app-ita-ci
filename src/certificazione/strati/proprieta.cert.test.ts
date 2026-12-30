import { expect, it, vi } from 'vitest';
import * as concessioni from '../../utils/grantOwnership';
import * as scenari from '../contratti/scenari';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { createAnimalCompanion, getAncestryById, getFeatById } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { applyFeatSelection } from '../../utils/featSelection';
import { enLabels } from './scelte';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { cambiDopoIlLivello, chiave, confrontoCopie, confrontoIncantesimi, confrontoOrdine, copie, derivati, differenze, rimettili, rispondi, verificaOrdineMagia } from './proprieta';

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

it('fra due livelli una lista di distintivi vuota vale come assente, una scelta persa resta rossa', () => {
    const con = (magia: Partial<NonNullable<Character['spellcasting']>>) =>
        ({ ...createEmptyCharacter(), spellcasting: { knownSpells: [], ...magia } }) as unknown as Character;
    const vuote = con({ signatureSpells: [], heightenedSpells: [] });
    expect.soft(cambiDopoIlLivello(vuote, con({}))).toEqual([]);
    expect.soft(cambiDopoIlLivello(vuote, con({ signatureSpells: ['a'] }))).toEqual(['spellcasting.signatureSpells']);
    expect.soft(cambiDopoIlLivello(con({ signatureSpells: ['a'] }), vuote)).toEqual(['spellcasting.signatureSpells']);
    expect.soft(cambiDopoIlLivello(con({ heightenedSpells: [{ spellId: 'a', heightenedLevel: 3 }] }), con({})))
        .toEqual(['spellcasting.heightenedSpells']);
    // Le altre liste restano com'erano: anche vuote devono esserci
    expect(cambiDopoIlLivello(vuote, con({ knownSpells: undefined }))).toEqual(['spellcasting.knownSpells']);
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
    // Una voce del retaggio riscritta in fondo non conta; la stessa voce data da un talento sì
    const data = (grantedBy: string) => {
        const d = { ...talento('intimidating-glare'), grantedBy };
        return confrontoOrdine({ ...pg, feats: [d,a,b,c] }, { ...pg, feats: [b,c,d,a] }, { ...pg, feats: [b,c,d] });
    };
    expect(data('heritage-grant:x')).toEqual([]);
    expect(data('nimble-dodge')).not.toEqual([]);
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

it('Quah Bond aggiunge Garanzia a quella già scelta prima della copia di prova', () => {
    const prima = recalculateCharacter({ ...createEmptyCharacter(), level: 17, classId: getClassIdByName('Rogue')!,
        ancestryId: getAncestryById('Human')!.id, manualSkillTraining: ['Occultism'],
        feats: [{ featId: getFeatById('assurance')!.rawId!, level: 2, source: 'skill', slotType: 'skill', choices: ['Occultism'] }] });
    const feat = getFeatById('quah-bond')!;
    const dopo = applyFeatSelection(prima, { feat, level: 17, source: 'ancestry', slotType: 'ancestry',
        grantedItems: parseGrantedItems(feat) }, prima.feats.length)!;
    const figlia = dopo.feats.find(f => f.grantedBy === feat.id)!;
    const scelta = getFeatPlanChoices(dopo, enLabels).find(b => b.id.endsWith('-quahSkill'))!.select(dopo, 'medicine');
    expect(scelta.skills.filter(s => s.assuranceRanks).map(s => s.name).sort()).toEqual(['Medicine', 'Occultism']);
    expect(copie({ prima, dopo, azione: { a: 'talento', nome: feat.name, posto: 'ancestry', livello: 17 } }, figlia, [])).toEqual([]);
});

it('Musa Molteplice concede Sapienza dei Bardi al 2° anche con la copia manuale al 20°', () => {
    const prima = recalculateCharacter({ ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Bard')!,
        classSpecializationId: 'muse_maestro', feats: [{ ...talento('multifarious-muse'), level: 2, choices: ['enigma'] }] });
    const box = getFeatPlanChoices(prima, enLabels).find(b => b.id.endsWith('-feat'))!;
    const dopo = box.select(prima, box.options[0].value);
    const figlia = dopo.feats.find(f => f.grantedBy === 'multifarious-muse')!;
    expect(getFeatById(figlia.featId)?.id).toBe('bardic-lore');
    const scelta = { fonte: 'Multifarious Muse', flag: 'feat', valore: 'Bardic Lore', variante: 0 };
    expect(copie({ prima, dopo, azione: { a: 'scelta', scelta, livello: 2, copia: 0, riservati: [] } }, figlia, [])).toEqual([]);
});

it('la voce data dalla Dedizione di Multitalented si prova come una concessione, e se la catena si rompe è rossa', () => {
    const prima = scenari.talento({ tipo: 'ancestry', livello: 13 }, 'multitalented').metti(scenari.scheda('rogue', 'racket_thief'))!;
    const dopo = scenari.talento({ tipo: 'ancestry', livello: 13 }, 'multitalented', 'alchemist-dedication')
        .metti(scenari.scheda('rogue', 'racket_thief'))!;
    const nipote = dopo.feats.find(f => getFeatById(f.featId)?.id === 'alchemical-crafting')!;
    expect(getFeatById(nipote.grantedBy)?.id).toBe('alchemist-dedication');
    const box = getFeatPlanChoices(prima, enLabels).find(b => b.grantsFeat && b.options.some(o => getFeatById(o.value)?.id === 'alchemist-dedication'))!;
    const scelta = { fonte: 'Multitalented', flag: box.id.slice(box.parentId.length + 1), valore: 'Alchemist Dedication', variante: 0 };
    const prova = () => copie({ prima, dopo, azione: { a: 'scelta', scelta, livello: 13, copia: 0, riservati: [] } }, nipote, []);
    expect(prova()).toEqual([]);
    // La catena che si ferma quando sulla scheda c'è una copia a mano, anche al 20°
    const vero = concessioni.completeFeatGrants;
    const rotta = vi.spyOn(concessioni, 'completeFeatGrants').mockImplementation((...x) => {
        const c = vero(...x);
        const crafting = c.feats.filter(f => getFeatById(f.featId)?.id === 'alchemical-crafting');
        return crafting.some(f => !f.grantedBy) ? { ...c, feats: c.feats.filter(f => !crafting.includes(f) || !f.grantedBy) } : c;
    });
    try { expect(prova()).toContain('fonte assente al suo livello'); } finally { rotta.mockRestore(); }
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
