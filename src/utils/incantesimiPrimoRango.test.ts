/**
 * Una domanda «a 1st-rank spell» non accetta trucchetti: i dati la scrivono `item:level:1`, e in Foundry quel filtro li elenca.
 * Al contrario della Dedizione dell'Ammaliatore, che chiede solo trucchetti (`fixQaN265F.test.ts`, FL-1).
 */
import { describe, expect, it } from 'vitest';
import { getFeatById, getFeats, getSpellById, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellSelections } from '../data/innateSpellSources';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getSpellBySlug } from './spellSlug';

const etichette: PlanChoiceLabels = { language: 'en', t: k => k, getName: e => e.name };
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const incantesimo = (nome: string) => getSpells().find(s => s.name === nome)!;
const trova = (id: string) => getSpellById(id) ?? getSpellBySlug(id);
const voce = (featId: string, level: number, choices?: string[]): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', customSlot: true, ...(choices ? { choices } : {}) });
const scheda = (level: number, ...feats: CharacterFeat[]) =>
    salva({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats } as Character);

/** Le domande di incantesimo con un rango nei dati, lette dalle regole e non dal codice che le filtra */
const domande = getFeats().flatMap(def => parseFeatChoices(def)
    .filter(c => c.type === 'spell' && (c.filter?.level ?? 0) >= 1)
    .map(c => ({ def, c, trucchetti: JSON.stringify(def.rules ?? []).includes('item:trait:cantrip') })));

describe('Le caselle con un rango', () => {
    it('ci sono tutte quelle con «1st-rank» nel testo', () => {
        const nomi = domande.filter(d => d.c.filter!.level === 1 && !d.trucchetti).map(d => d.def.name);
        // Core Attunement conserva la prima domanda nel registro, accanto a quelle «or lower».
        const registrati = getFeats().filter(f => getSpellSelections(f.rawId || f.id).some(s => s.filter.maxRank === 1));
        for (const def of registrati) {
            expect(def.description).toMatch(/1st-rank/);
            nomi.push(def.name);
        }
        expect(new Set(nomi)).toEqual(new Set(['Basic Captivator Spellcasting', 'Core Attunement', 'Esoteric Spellcasting', 'Ornate Tattoo',
            'Spell Runes', 'Spirit Spells', 'Unlock Secret']));
        for (const { def } of domande.filter(d => nomi.includes(d.def.name))) expect(def.description).toMatch(/1st-rank/);
    });

    // Questi due hanno la stessa domanda nei dati, ma le loro caselle vengono dal registro degli innati
    it.each(['Dracomancer', 'Evolved Spellhorn'])('%s: le caselle del registro non hanno trucchetti', nome => {
        const def = getFeats().find(f => f.name === nome)!;
        const opzioni = getFeatPlanChoices(scheda(20, voce(def.id, def.level)), etichette, 0).flatMap(b => b.options).map(o => trova(o.value)).filter(s => !!s);
        expect(opzioni.length).toBeGreaterThan(0);
        expect(opzioni.filter(s => s.traits.includes('cantrip')).map(s => s.name)).toEqual([]);
    });

    it.each(domande.map(d => [`${d.def.name} ${d.c.flag}`, d] as const))('%s', (_, { def, c, trucchetti }) => {
        const pg = scheda(20, voce(def.id, Math.max(def.level, 1)));
        const opzioni = getChoiceOptions(c, pg).map(id => getSpellById(id)!);
        expect(opzioni.length).toBeGreaterThan(0);
        expect(opzioni.filter(s => s.traits.includes('cantrip') !== trucchetti || (!trucchetti && s.rank !== c.filter!.level)).map(s => s.name)).toEqual([]);
        // Le stesse nella casella del piano
        const casella = getFeatPlanChoices(pg, etichette, 0).find(b => b.id === `feat-0-${c.flag}`);
        expect((casella?.options ?? []).filter(o => trova(o.value)!.traits.includes('cantrip') !== trucchetti).map(o => o.label)).toEqual([]);
    });
});

describe('Basic Captivator Spellcasting', () => {
    const basic = getFeatById('basic-captivator-spellcasting')!;
    const crea = (id: string, scelta: string) => scheda(5, voce('captivator-dedication', 2, ['deception-trained', 'daze', 'figment']), voce(id, 4, [scelta]));
    const casella = (c: Character) => getFeatPlanChoices(c, etichette, 1).find(b => b.id === 'feat-1-spell1')!;
    const righe = (c: Character) => (c.spellcasting?.innateSpells ?? []).filter(s => s.sourceKey === basic.rawId).map(s => [getSpellById(s.spellId)!.name, s.uses, s.maxUses]);

    it('elenca tutti e soli gli incantesimi occulti di 1° rango di illusione o mentali', () => {
        const attesi = getSpells().filter(s => s.rank === 1 && !s.traits.includes('cantrip') && s.traditions.includes('occult')
            && !s.traits.includes('focus') && s.traits.some(t => t === 'illusion' || t === 'mental')).map(s => s.name).sort();
        const nomi = casella(crea(basic.id, incantesimo('Fear').id)).options.map(o => trova(o.value)!.name).sort();
        expect(nomi).toEqual(attesi);
        expect(nomi).toEqual(expect.arrayContaining(['Fear', 'Command', 'Charm']));
        for (const nome of ['Daze', 'Figment']) expect(nomi).not.toContain(nome);
    });

    it.each([['slug', 'slug'], ['slug', '_id'], ['_id', 'slug'], ['_id', '_id']])('un trucchetto già salvato non è concesso e la casella lo richiede (talento %s, incantesimo %s)', (talento, scelta) => {
        const salvato = crea(talento === '_id' ? basic.rawId! : basic.id, scelta === '_id' ? incantesimo('Daze').id : 'daze');
        const giro = salva({ ...salva({ ...salvato, level: 1 }), level: 5 });
        for (const c of [salvato, riaperto(salvato), giro, riaperto(giro)]) {
            expect(righe(c)).toEqual([]);
            expect([casella(c).value, casella(c).stalePick?.label]).toEqual(['', 'Daze']);
            // I due della Dedizione restano
            expect((c.spellcasting?.innateSpells ?? []).map(s => getSpellById(s.spellId)!.name).sort()).toEqual(['Daze', 'Figment']);
        }
        const dopo = salva(casella(giro).select(giro, incantesimo('Fear').id));
        expect(righe(dopo)).toEqual([['Fear', 1, 1]]);
        expect([casella(dopo).value, casella(dopo).stalePick]).toEqual([incantesimo('Fear').id, undefined]);
    });
});
