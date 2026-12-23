import { afterAll, expect, it, vi } from 'vitest';
import { azzeraLessico, testiStampa, Verifica, verificaScheda } from './scheda';
import { getFeatById } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter } from '../../types/character';
import * as azioni from '../../utils/characterActions';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';

afterAll(azzeraLessico);

for (const fonte of ['talento', 'basic', 'skill'] as const) {
    it('attraversa verificaScheda con una sola descrizione guasta, ' + fonte, () => {
        const feat = getFeatById('nimble-dodge')!;
        const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
            feats: [{ featId: feat.id, level: 1, source: 'class' }] });
        const guasto = '<p>Ottieni un bonus alle prove di Acrobatics.</p>';
        const originale = feat.rawDescriptionIt;
        const leggi = azioni.getCharacterActions;
        const azione = leggi(pg, 'it').find(a => a.source === fonte);
        const percorso = fonte === 'talento' ? 'talento ' + feat.id : 'azione ' + azione!.id;
        const spia = vi.spyOn(azioni, 'getCharacterActions');
        try {
            if (fonte === 'talento') feat.rawDescriptionIt = guasto;
            else spia.mockImplementation((...args) => leggi(...args).map(a =>
                a.id === azione!.id ? { ...a, rawDescription: guasto } : a));
            for (const lingua of ['it', 'en'] as const) {
                const v = new Verifica(lingua);
                verificaScheda(v, pg, []);
                expect([...v.errori].some(e => e.startsWith(percorso + ' ') && e.includes('Acrobatics'))).toBe(lingua === 'it');
            }
        } finally {
            spia.mockRestore();
            feat.rawDescriptionIt = originale;
            azzeraLessico();
        }
    });
}

it('legge il nome dell’archetipo solo nelle intestazioni che lo stampano', () => {
    const v = new Verifica('it');
    const voce = { kind: 'entry', archetype: 'Psychic Archetype' };
    for (const entryKind of ['class', 'secondaryClass']) testiStampa(v, 4, { ...voce, entryKind });
    expect([...v.errori]).toEqual([]);
    testiStampa(v, 4, { ...voce, entryKind: 'archetype' });
    expect([...v.errori]).toEqual(['stampa 4 inglese Psychic Archetype']);
});

it('legge il termine interno alla descrizione, il predicato e il nome misto', () => {
    const v = new Verifica('it');
    for (const s of ['Ottieni un bonus alle prove di Acrobatics.', 'Si attiva con target:trait:giant', 'Scuola del Fighter']) {
        const prima = v.errori.size;
        v.testo('dettaglio', s);
        expect.soft(v.errori.size, s).toBe(prima + 1);
    }
});

it('ammette le stesse voci localizzate e il termine inglese in EN', () => {
    const v = new Verifica('it');
    v.testo('dettaglio', 'Ottieni un bonus alle prove di Acrobazia.');
    v.testo('classe', 'Scuola del Guerriero');
    expect([...v.errori]).toEqual([]);
    const en = new Verifica('en');
    en.testo('dettaglio', 'You gain a bonus to Acrobatics checks.');
    expect([...en.errori]).toEqual([]);
});

it('verifica il testo dopo la resa, anche con enfasi interna e nomi propri', () => {
    const v = new Verifica('it');
    v.nomePG = 'eroe-02';
    v.testo('scheda', 'eroe-02 – Ladro');
    v.testo('fonte', 'Player Core');
    v.testo('oggetto', 'Trapano Highhelm Mark II');
    v.descrizione('dettaglio', '<p>Infliggi @Damage[1d6[fire]].</p>', 2);
    expect([...v.errori]).toEqual([]);
    v.descrizione('dettaglio', '<p>Prova di <strong>Acrobatics</strong>.</p>', 2);
    v.testo('scheda', 'eroe-02 – Scuola del Fighter');
    expect(v.errori.size).toBe(2);
});
