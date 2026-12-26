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
const scegli = async (flag: string, id: string) => {
    await premi(casella(flag));
    await premi(opzione(id));
    await premi('.plan-choice-modal .modal-btn-primary');
};
const righe = (nome: string) => (salvato().spellcasting?.innateSpells ?? []).filter(r => r.source === 'Feat: ' + nome);
const esoterico = 'Esoteric Spellcasting';
const investigatore = () => talento('Palatine Detective Dedication', 2);
const etichette = { language: 'en' as const, t: (k: string) => k, getName: (e: { name: string }) => e.name };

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
