// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getFeatById, getSpellById, getSpells } from '../data';
import { choiceTestId } from '../utils/choiceTestId';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { getSpellBySlug, getSpellByStoredId } from '../utils/spellSlug';
import { getInnateSpellList } from '../utils/spellListData';
import { talento } from './personaggioTestUtils';
import { apriScheda, assesta, chiudiPagina, guerriero, premi, preparaPagina, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

beforeEach(preparaPagina);
afterEach(chiudiPagina);

const casella = (flag: string, indice = 1) => `[data-testid="plan-feat-${indice}-${flag}"]`;
const opzione = (id: string) => `[data-testid="option-${choiceTestId(id)}"]`;
// After a level change or a pick the plan is recomputed in slices: until it is ready LevelSidebar ignores clicks on child rows
// and the Feats tab keeps the previous labels.
const pianoPronto = () => vi.waitFor(async () => {
    await assesta();
    expect(tutti(`[data-testid="plan-ready-${salvato().level}"]`)).toHaveLength(1);
}, { timeout: 5000 });
const scegli = async (flag: string, id: string, indice = 1) => {
    await pianoPronto();
    await premi(casella(flag, indice));
    await premi(opzione(id));
    await premi('.plan-choice-modal .modal-btn-primary');
};
const righe = (nome: string) => (salvato().spellcasting?.innateSpells ?? []).filter(r => r.source === 'Feat: ' + nome);
const esoterico = 'Esoteric Spellcasting';
const superiore = 'Greater Esoteric Spellcasting';
const investigatore = () => talento('Palatine Detective Dedication', 2);
const etichette = { language: 'en' as const, t: (k: string) => k, getName: (e: { name: string }) => e.name };

it('Esoteric, la seconda copia vuota offre Illusory Disguise e Soothe dopo Fear', async () => {
    await apriScheda(guerriero({ level: 6, feats: [investigatore(), talento(esoterico, 4), talento(esoterico, 6)] }));
    const [fear, disguise, soothe] = ['fear', 'illusory-disguise', 'soothe'].map(slug => getSpellBySlug(slug)!.id);
    await scegli('spell1', fear);
    await pianoPronto();
    const offerte = getFeatPlanChoices(salvato(), etichette, 2).find(c => c.id.endsWith('-spell1'))!.options;
    expect(offerte.map(o => o.value)).toEqual(expect.arrayContaining([disguise, soothe]));
    await premi(casella('spell1', 2));
    expect(tutti('.plan-choice-list .browser-item')).toHaveLength(offerte.length);
    expect(tutti(opzione(disguise))).toHaveLength(1);
    expect(tutti(opzione(soothe))).toHaveLength(1);
    expect(tutti(opzione(fear))).toHaveLength(0);
    await premi(opzione(disguise));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(esoterico)).toMatchObject([{ spellId: fear, tradition: 'divine' }, { spellId: disguise, tradition: 'occult' }]);
    await scegli('spell1', getSpellBySlug('heal')!.id, 2);
    await riapri();
    expect(righe(esoterico)).toMatchObject([{ spellId: fear, tradition: 'occult' }, { spellId: getSpellBySlug('heal')!.id, tradition: 'divine' }]);
});

it('Greater vuoto offre Divine Wrath dopo Fear senza tradizione salvata', async () => {
    await apriScheda(guerriero({ level: 12, feats: [investigatore(), talento(esoterico, 4), talento(superiore, 12)] }));
    const fear = getSpellBySlug('fear')!.id;
    const wrath = getSpellBySlug('divine-wrath')!.id;
    await scegli('spell1', fear);
    await riapri();
    await premi(casella('spell4', 2));
    expect(tutti(opzione(wrath))).toHaveLength(1);
    await premi(opzione(wrath));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(esoterico)).toMatchObject([{ spellId: fear, tradition: 'divine' }]);
    expect(righe(superiore)).toMatchObject([{ spellId: wrath, tradition: 'divine' }]);
});

it('Esoteric, riaprire Paura senza tradizione permette di passare a Guarire', async () => {
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), talento(esoterico, 4)] }));
    const prima = () => getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell1'))!;
    const iniziali = prima().options.map(o => o.value);
    await scegli('spell1', getSpellBySlug('fear')!.id);
    await riapri();
    await premi(casella('spell1'));
    expect(tutti('.plan-choice-list .browser-item')).toHaveLength(iniziali.length);
    const id = getSpellBySlug('heal')!.id;
    await premi(opzione(id));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(esoterico)).toMatchObject([{ spellId: id, tradition: 'divine' }]);
    expect(prima().options.map(o => o.value)).toEqual(iniziali);
    expect(getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell2'))!.options
        .some(o => o.value === getSpellBySlug('invisibility')!.id)).toBe(false);
});

it.each([2, 3])('Esoteric, anche il grado %i si può cambiare senza vincolarsi alla propria risposta', async grado => {
    const opzioni = getSpells().filter(s => s.rank === grado && !s.isRitual && !s.traits.includes('focus'));
    const occulto = opzioni.find(s => s.traditions.includes('occult') && !s.traditions.includes('divine'))!;
    const divino = opzioni.find(s => s.traditions.includes('divine') && !s.traditions.includes('occult'))!;
    const flag = 'spell' + grado;
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), { ...talento(esoterico, 4), choiceMap: { [flag]: occulto.id } }] }));
    await premi(casella(flag));
    expect(tutti(opzione(divino.id))).toHaveLength(1);
    await premi(opzione(divino.id));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(esoterico)).toMatchObject([{ spellId: divino.id, tradition: 'divine' }]);
    await premi(casella('spell1'));
    expect(tutti(opzione(getSpellBySlug('soothe')!.id))).toHaveLength(0);
});

it('Esoteric, un Greater compatibile con entrambe le tradizioni segue il cambio della base', async () => {
    const quarto = getSpells().find(s => s.rank === 4 && !s.isRitual && !s.traits.includes('focus')
        && s.traditions.includes('occult') && s.traditions.includes('divine'))!;
    await apriScheda(guerriero({ level: 12, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['heal'] },
        { ...talento(superiore, 12), choices: [quarto.id] }] }));
    expect(righe(superiore)).toMatchObject([{ tradition: 'divine' }]);
    await premi(casella('spell1'));
    const id = getSpellBySlug('soothe')!.id;
    expect(tutti(opzione(id))).toHaveLength(1);
    await premi(opzione(id));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(superiore)).toMatchObject([{ spellId: quarto.id, tradition: 'occult' }]);
});

it('Captivator, i due menu escludono il trucchetto dell’altro anche dopo la riapertura', async () => {
    const nome = 'Captivator Dedication';
    const [primo, secondo] = ['daze', 'figment'].map(slug => getSpellBySlug(slug)!.id);
    await apriScheda(guerriero({ level: 2, feats: [talento(nome, 2)] }));
    await scegli('cantrip1', primo, 0);
    await riapri();
    await premi(casella('cantrip2', 0));
    expect(tutti(opzione(primo))).toHaveLength(0);
    await premi(opzione(secondo));
    await premi('.plan-choice-modal .modal-btn-primary');
    await riapri();
    expect(righe(nome).map(r => r.spellId)).toEqual([primo, secondo]);
    await premi(casella('cantrip1', 0));
    expect(tutti(opzione(secondo))).toHaveLength(0);
    expect(uno(opzione(primo)).getAttribute('aria-pressed')).toBe('true');
});

it('Captivator, doppione storico per slug e ID conservato, segnalato e correggibile', async () => {
    const nome = 'Captivator Dedication';
    const primo = getSpellBySlug('daze')!;
    await apriScheda(guerriero({ level: 2, feats: [{ ...talento(nome, 2), featId: 'captivator-dedication',
        choices: ['deception-trained', 'daze', primo.id] }] }));
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(salvato().feats[0].choices).toEqual(['deception-trained', 'daze', primo.id]);
    expect(uno(casella('cantrip2', 0)).textContent).toContain('Salvato: ' + primo.nameIt + ', non valido');
    expect(righe(nome).map(r => r.spellId)).toEqual([primo.id]);
    const secondo = getSpellBySlug('figment')!.id;
    await scegli('cantrip2', secondo, 0);
    await riapri();
    expect(uno(casella('cantrip2', 0)).textContent).not.toContain('non valido');
    expect(righe(nome).map(r => r.spellId)).toEqual([primo.id, secondo]);
});

it('Talenti, le rune future restano salvate ma compaiono solo al livello giusto', async () => {
    const scelte = ['grease', getSpellBySlug('invisibility')!.id, 'haste'];
    await apriScheda(guerriero({ level: 5, feats: [talento('Runescarred Dedication', 2), { ...talento('Spell Runes', 4), choices: scelte }] }));
    await scheda('feats');
    for (const livello of [5, 6, 7, 8, 7, 6, 5, 6, 7, 8]) {
        if (livello !== salvato().level) await premi(livello > salvato().level ? '[data-testid="level-up"]' : '.level-controls .level-btn');
        await pianoPronto();
        const testo = uno('.feat-choices').textContent!;
        expect(testo).toContain('Unto');
        expect(testo.includes('Invisibilità')).toBe(livello >= 6);
        expect(testo.includes('Velocità')).toBe(livello >= 8);
        expect(salvato().feats[1].choices).toEqual(scelte);
    }
});

it('vecchie copie, Fear lascia la tradizione occulta a Illusory Disguise', async () => {
    const id = getSpellBySlug('illusory-disguise')!.id;
    await apriScheda(guerriero({ level: 6, feats: [investigatore(),
        { ...talento(esoterico, 4), featId: 'esoteric-spellcasting', choices: ['fear'] },
        { ...talento(esoterico, 6), choices: [id] }] }));
    for (const livello of [6, 5, 4, 5, 6]) {
        if (livello !== salvato().level) {
            await premi(livello > salvato().level ? '[data-testid="level-up"]' : '.level-controls .level-btn');
            await riapri();
        }
        expect(righe(esoterico).map(r => r.spellId)).toEqual([getSpellBySlug('fear')!.id, id].slice(0, livello < 6 ? 1 : 2));
        if (livello === 6) {
            expect(righe(esoterico).map(r => r.tradition)).toEqual(['divine', 'occult']);
            expect(getFeatPlanChoices(salvato(), etichette).filter(c => c.id.endsWith('-tradition')).map(c => c.value)).toEqual(['divine', 'occult']);
            expect(getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell1'))!.options
                .some(o => o.value === getSpellBySlug('soothe')!.id)).toBe(false);
        }
    }
});

it('vecchia scheda, Divine Wrath determina la tradizione di Fear anche dopo la riapertura', async () => {
    await apriScheda(guerriero({ level: 12, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['fear'] },
        { ...talento(superiore, 12), choices: ['divine-wrath'] }] }));
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(righe(superiore).map(r => r.spellId)).toEqual([getSpellBySlug('divine-wrath')!.id]);
    expect(righe(esoterico)[0].tradition).toBe('divine');
    expect(uno(casella('spell4', 2)).textContent).toContain(getSpellBySlug('divine-wrath')!.nameIt);
    await premi(casella('spell1'));
    expect(tutti(opzione(getSpellBySlug('soothe')!.id))).toHaveLength(0);
});

it('due Greater e una sola tradizione acquisita, vale solo la copia con più incantesimi compatibili', async () => {
    const divino = getSpells().find(s => s.rank === 5 && s.traditions.includes('divine') && !s.isRitual && !s.traits.includes('focus'))!;
    const altro = getSpells().find(s => s.rank === 4 && s.traditions.includes('divine') && !s.isRitual && !s.traits.includes('focus') && s.name !== 'Divine Wrath')!;
    await apriScheda(guerriero({ level: 14, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['heal'] },
        { ...talento(superiore, 12), choices: [altro.id] },
        { ...talento(superiore, 14), featId: 'greater-esoteric-spellcasting', choiceMap: { spell4: 'divine-wrath', spell5: divino.id } }] }));
    expect(righe(superiore).map(r => r.spellId)).toEqual([getSpellBySlug('divine-wrath')!.id, divino.id]);
    expect(getFeatPlanChoices(salvato(), etichette, 2).find(c => c.id.endsWith('-spell4'))?.stalePick?.label).toBe(altro.name);
});

it('tradizioni incompatibili, conserva due scelte su tre e indica la casella da correggere', async () => {
    const divini = [2, 3].map(rank => getSpells().find(s => s.rank === rank && !s.isRitual && !s.traits.includes('focus')
        && s.traditions.includes('divine') && !s.traditions.includes('occult'))!.id);
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['soothe', ...divini] }] }));
    expect(righe(esoterico).map(r => r.spellId)).toEqual(divini);
    const primo = getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell1'));
    expect(primo).toMatchObject({ value: '', stalePick: { label: 'Soothe', reason: 'unavailable' } });
    expect(salvato().feats[1].choices?.[0]).toBe('soothe');
});

it('Talenti traduce lo slug semplice di Grease e il suo ID', async () => {
    await apriScheda(guerriero({ level: 4, feats: [talento('Runescarred Dedication', 2), { ...talento('Spell Runes', 4), choices: ['grease'] }] }));
    await scheda('feats');
    expect(uno('.feat-choices').textContent).toContain('Unto');
    await riapri();
    await scegli('spell1', getSpellBySlug('grease')!.id);
    await riapri();
    await scheda('feats');
    expect(uno('.feat-choices').textContent).toContain('Unto');
});

it.each([
    ['Spell Runes', 'Runescarred', 'arcane', 'grease'],
    ['Spirit Spells', 'Ghost Hunter', 'occult', 'fear'],
    [esoterico, 'Palatine Detective', 'divine', 'heal'],
    ['Basic Captivator Spellcasting', 'Captivator', 'occult', 'fear'],
])('%s, vecchia scelta e nuovi gradi nel piano e fra gli innati', async (nome, archetipo, tradizione, primo) => {
    const feat = talento(nome, 4);
    await apriScheda(guerriero({ level: 5, feats: [talento(archetipo + ' Dedication', 2), { ...feat, choices: [primo] }] }));
    const ids = [getSpellBySlug(primo)!.id];
    for (const [grado, livello] of [[2, 6], [3, 8]]) {
        expect(uno(casella('spell' + grado)).closest('[data-level-section]')?.getAttribute('data-level-section')).toBe(String(livello));
        expect(uno(casella('spell' + grado)).textContent).toContain(grado + '° grado');
        expect(righe(nome)).toHaveLength(grado - 1);
        await premi('[data-testid="level-up"]');
        const scelte = getSpells().filter(s => s.rank === grado && s.traditions.includes(tradizione) && !s.isRitual && !s.traits.includes('focus')
            && (nome === 'Spirit Spells' ? s.traits.some(t => ['divination', 'mental', 'necromancy'].includes(t))
                : archetipo !== 'Captivator' || s.traits.some(t => ['illusion', 'mental'].includes(t))));
        const slot = getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell' + grado))!;
        expect(slot.options.map(o => o.value).sort()).toEqual(scelte.map(s => s.id).sort());
        ids.push(scelte[0].id);
        await scegli('spell' + grado, scelte[0].id);
        await riapri();
        if (grado === 2) await premi('[data-testid="level-up"]');
    }
    const verifica = (n: number) => {
        expect(righe(nome).map(r => [r.spellId, r.tradition, r.uses, r.maxUses])).toEqual(ids.slice(0, n).map(id => [id, tradizione, 1, 1]));
    };
    verifica(3);
    await scheda('spells');
    for (const id of ids) {
        const s = getSpellById(id)!;
        const riga = tutti('.spell-row-name').filter(el => el.textContent?.includes(s.nameIt || s.name));
        expect(riga).toHaveLength(1);
        expect(riga[0].textContent).toContain('Grado ' + s.rank);
        expect(riga[0].textContent).toContain(tradizione === 'occult' ? 'Occulto' : tradizione === 'arcane' ? 'Arcano' : 'Divino');
        expect(riga[0].closest('.spell-row')?.querySelector('.spell-row-uses')?.textContent).toBe('1/1');
        expect(riga[0].closest('.spell-row')?.querySelector('.spell-row-uses span')?.getAttribute('title')).toBe('Una volta al giorno');
    }
    for (const n of [2, 2, 1]) {
        await premi('.level-controls .level-btn');
        verifica(n);
    }
    await riapri();
    for (let livello = 6; livello <= 20; livello++) {
        await premi('[data-testid="level-up"]');
        verifica(livello < 8 ? 2 : 3);
    }
    await riapri();
    verifica(3);
}, 60000);

it.each([
    [superiore, 'Palatine Detective', esoterico, 'divine', 12],
    ['Greater Spell Runes', 'Runescarred', 'Spell Runes', 'arcane', 10],
] as const)('%s, gradi 4–6, livelli in entrambe le direzioni e uso speso', async (nome, archetipo, base, tradizione, soglia) => {
    const feat = talento(nome, soglia);
    const ids = [4, 5, 6].map(rank => getSpells().find(s => s.rank === rank && s.traditions.includes(tradizione)
        && !s.isRitual && !s.traits.includes('focus'))!.id);
    await apriScheda(guerriero({ level: 10, feats: [talento(archetipo + ' Dedication', 2),
        { ...talento(base, 4), choices: [base === esoterico ? 'heal' : 'grease'] },
        nome === superiore ? { ...feat, choices: [ids[0], tradizione] } : feat] }));
    for (const [i, livello] of [soglia, 12, 14].entries()) {
        const flag = 'spell' + (i + 4);
        expect(uno(casella(flag, 2)).closest('[data-level-section]')?.getAttribute('data-level-section')).toBe(String(livello));
        const slot = getFeatPlanChoices(salvato(), etichette, 2).find(c => c.id.endsWith('-' + flag))!;
        expect(slot.options.map(o => o.value)).toContain(ids[i]);
        expect(slot.options.every(o => getSpellById(o.value)?.traditions.includes(tradizione) && getSpellById(o.value)?.rank === i + 4)).toBe(true);
        if (i || nome !== superiore) await scegli(flag, ids[i], 2);
    }
    const verifica = (level: number, speso: boolean) => {
        expect(righe(nome).map(r => [r.spellId, r.tradition, r.uses, r.maxUses])).toEqual(ids
            .filter((_, i) => level >= [soglia, 12, 14][i]).map((id, i) => [id, tradizione, i === 2 && speso ? 0 : 1, 1]));
    };
    for (let l = 10; l <= 20; l++) {
        if (l > 10) await premi('[data-testid="level-up"]');
        verifica(l, false);
    }
    await scheda('spells');
    const sesto = getSpellById(ids[2])!;
    const riga = tutti('.spell-row-name').find(el => el.textContent?.includes(sesto.nameIt || sesto.name))!.closest('.spell-row')!;
    await premi('.spell-cast-btn.innate-spell', riga);
    await riapri();
    verifica(20, true);
    for (let l = 19; l >= 4; l--) {
        await premi('.level-controls .level-btn');
        verifica(l, true);
    }
    await riapri();
    for (let l = 5; l <= 14; l++) {
        await premi('[data-testid="level-up"]');
        verifica(l, true);
    }
    await riapri();
    verifica(14, true);
}, 90000);

it.each(['Runescarred Dedication', 'Ghost Hunter Dedication'])('%s, trucchetti a volontà e Sapienza conservata', async nome => {
    const fantasma = nome === 'Ghost Hunter Dedication';
    const tradizione = fantasma ? 'occult' : 'arcane';
    const concessi = getSpells().filter(s => s.traits.includes('cantrip') && !s.traits.includes('focus') && !s.isRitual
        && s.traditions.includes(tradizione) && (!fantasma || s.traits.some(t => ['divination', 'enchantment', 'mental', 'necromancy'].includes(t))));
    const feat = talento(nome, 2);
    await apriScheda(guerriero({ level: 4, feats: [fantasma ? { ...feat, choices: ['Spirit Lore'] } : feat] }));
    const caselle = () => getFeatPlanChoices(salvato(), etichette, 0).filter(c => c.id.includes('-cantrip'));
    expect(caselle()).toHaveLength(fantasma ? 2 : 1);
    expect(caselle()[0].options.map(o => o.value).sort()).toEqual(concessi.map(s => s.id).sort());
    for (const [i, c] of caselle().entries()) {
        expect(uno(casella('cantrip' + (i + 1), 0)).textContent).toContain('trucchetto');
        expect(c.value).toBe('');
        await scegli('cantrip' + (i + 1), concessi[i].id, 0);
        await riapri();
    }
    expect(righe(nome).map(r => [r.spellId, r.tradition, r.uses, r.maxUses])).toEqual(concessi.slice(0, fantasma ? 2 : 1).map(s => [s.id, tradizione, -1, -1]));
    if (fantasma) {
        expect(caselle()[1].options.map(o => o.value)).not.toContain(concessi[0].id);
        expect(getFeatPlanChoices(salvato(), etichette, 0).find(c => c.id.endsWith('-grantPick_0'))?.value).toBe('Spirit Lore');
    }
});

it('Ghost Hunter, lo slug riserva lo stesso trucchetto anche per ID', async () => {
    const id = getSpellBySlug('daze')!.id;
    await apriScheda(guerriero({ level: 4, feats: [{ ...talento('Ghost Hunter Dedication', 2), featId: 'ghost-hunter-dedication',
        choiceMap: { cantrip1: 'daze', cantrip2: id, grantPick_0: 'Haunt Lore' } }] }));
    const menu = getFeatPlanChoices(salvato(), etichette, 0);
    expect(menu.find(c => c.id.endsWith('-cantrip2'))?.options.some(o => o.value === id)).toBe(false);
    expect(menu.find(c => c.id.endsWith('-grantPick_0'))?.value).toBe('Haunt Lore');
    expect(righe('Ghost Hunter Dedication').map(r => r.spellId)).toEqual([id]);
});

it('Greater senza incantesimo base indica quale talento completare', async () => {
    await apriScheda(guerriero({ level: 12, feats: [investigatore(), talento(esoterico, 4), talento(superiore, 12)] }));
    expect(uno(casella('spell4', 2)).textContent).toContain('Lancio Esoterico di Incantesimi');
    expect(uno(casella('spell4', 2)).textContent).toContain('Fai prima la scelta');
    await scegli('spell1', getSpellBySlug('heal')!.id);
    await pianoPronto();
    expect(uno(casella('spell4', 2)).textContent).not.toContain('Fai prima la scelta');
});

it.each(['fear', 'grease'])('Spell Runes, una sola opzione per %s salvato come slug e poi come id', async slug => {
    await apriScheda(guerriero({ level: 5, feats: [talento('Runescarred Dedication', 2), { ...talento('Spell Runes', 4), choices: [slug] }] }));
    const id = getSpellBySlug(slug)!.id;
    for (const passaggio of [1, 2]) {
        await premi(casella('spell1'));
        expect(tutti(opzione(slug) + ', ' + opzione(id)), String(passaggio)).toHaveLength(1);
        expect(uno(opzione(id)).getAttribute('aria-pressed')).toBe('true');
        await premi('.plan-choice-modal .modal-btn-primary');
        await riapri();
        expect(righe('Spell Runes').map(r => r.spellId)).toEqual([id]);
    }
});

it('Esoteric Spellcasting, solo gradi e tradizioni ammessi, risposta non valida conservata e segnalata', async () => {
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['grease'] }] }));
    const prima = () => getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell1'))!;
    expect(prima().options.map(o => o.value).sort()).toEqual(getSpells().filter(s => s.rank === 1 && !s.isRitual && !s.traits.includes('focus')
        && s.traditions.some(t => ['divine', 'occult'].includes(t))).map(s => s.id).sort());
    expect(prima()).toMatchObject({ value: '', stalePick: { label: 'Grease', reason: 'unavailable' } });
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(salvato().feats[1].choices).toEqual(['grease']);
    expect(righe(esoterico)).toHaveLength(0);
    await scegli('spell1', getSpellBySlug('fear')!.id);
    const cambia = async (valore: string) => {
        await scrivi(uno<HTMLSelectElement>(casella('tradition') + ' select'), valore);
        await assesta();
    };
    await cambia('occult');
    expect(prima().options.some(o => o.value === getSpellBySlug('heal')!.id)).toBe(false);
    await scegli('spell2', getSpellBySlug('invisibility')!.id);
    await cambia('divine');
    await riapri();
    expect(righe(esoterico).map(r => r.tradition)).toEqual(['divine']);
    expect(getFeatPlanChoices(salvato(), etichette, 1).find(c => c.id.endsWith('-spell2'))?.stalePick?.label).toBe('Invisibility');
    await cambia('occult');
    expect(righe(esoterico).map(r => r.tradition)).toEqual(['occult', 'occult']);
});

it('due copie di Esoteric Spellcasting, paura in slug e id conta come doppione', async () => {
    const id = getSpellBySlug('fear')!.id;
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), { ...talento(esoterico, 4), choices: ['fear'] },
        { ...talento(esoterico, 6), choices: [id] }] }));
    const copie = getFeatPlanChoices(salvato(), etichette).filter(c => c.id.endsWith('-spell1'));
    expect(copie.map(c => c.duplicate)).toEqual([true, true]);
    expect(copie.map(c => c.options.filter(o => o.value === id || o.value === 'fear').length)).toEqual([1, 1]);
    expect(righe(esoterico).map(r => r.tradition)).toEqual(['occult', 'divine']);
});

it('lista degli innati, slug e id della stessa fonte contano una volta, una seconda fonte conserva il proprio uso', async () => {
    const pg = guerriero({ level: 8, feats: [talento('Runescarred Dedication', 2), { ...talento('Spell Runes', 4), choices: ['fear'] }] });
    const riga = pg.spellcasting!.innateSpells!.find(r => r.source === 'Feat: Spell Runes')!;
    const altra = { ...riga, sourceKey: 'altra', source: 'Altra fonte' };
    const vecchio = { ...pg, spellcasting: { ...pg.spellcasting!, innateSpells: [{ ...riga, spellId: 'fear', uses: 0 }, riga, altra] } };
    expect(getInnateSpellList(vecchio, getSpellByStoredId).map(r => r.sourceKey)).toEqual([riga.sourceKey, 'altra']);
    await apriScheda({ ...vecchio, spellcasting: { ...vecchio.spellcasting, innateSpells: vecchio.spellcasting.innateSpells.slice(0, 1) } });
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(righe('Spell Runes').map(r => r.uses)).toEqual([0]);
});

it('Greater Esoteric Spellcasting offre solo la tradizione già acquisita', async () => {
    localStorage.setItem('pf2e-language', 'en');
    await apriScheda(guerriero({ level: 12, feats: [investigatore(), { ...talento(esoterico, 4), choiceMap: { spell1: 'heal' } },
        talento('Greater Esoteric Spellcasting', 12)] }));
    const caselle = getFeatPlanChoices(salvato(), etichette, 2);
    const opzioni = caselle.find(c => c.id.endsWith('-spell4'))!.options;
    expect(opzioni.length).toBeGreaterThan(0);
    expect(opzioni.every(o => getSpellById(o.value)?.traditions.includes('divine'))).toBe(true);
    await scheda('spells');
    expect(uno('.spell-row .spell-name-text').textContent).toContain('Heal · Rank 1 · Divine');
});

it('una risposta futura da sola non riserva la tradizione della seconda copia prima dell’8°', async () => {
    await apriScheda(guerriero({ level: 8, feats: [investigatore(), { ...talento(esoterico, 4), choiceMap: { spell3: 'heroism' } },
        { ...talento(esoterico, 6), choices: ['soothe'] }] }));
    await premi('.level-controls .level-btn');
    await riapri();
    expect(righe(esoterico).map(r => r.spellId)).toEqual([getSpellBySlug('soothe')!.id]);
    await premi('[data-testid="level-up"]');
    expect(righe(esoterico).map(r => r.spellId)).toContain(getSpellBySlug('heroism')!.id);
});

it('K3, salvataggio minimo con Student al 2° e Jalmeri al 4° rigenera solo il Qi di Student', async () => {
    const pg = guerriero({ level: 4 });
    await apriScheda({ ...pg, feats: [talento('Student of Perfection Dedication', 2), talento('Jalmeri Heavenseeker Dedication', 4)] });
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(salvato().feats.filter(f => getFeatById(f.featId)?.id === 'qi-spells').map(f => f.grantedBy)).toEqual(['student-of-perfection-dedication']);
    expect(tutti('[data-testid$="-qiSpell"]')).toHaveLength(1);
    expect(uno(casella('feat'))).toBeTruthy();
});

it('K3, un Qi Spells a mano al 6° non nasconde il recupero al 2°', async () => {
    await apriScheda({ ...guerriero({ level: 4 }), feats: [talento('Jalmeri Heavenseeker Dedication', 4),
        talento('Student of Perfection Dedication', 2), talento('Qi Spells', 6)] });
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(salvato().feats.filter(f => getFeatById(f.featId)?.id === 'qi-spells').map(f => f.level).sort()).toEqual([2, 6]);
});
