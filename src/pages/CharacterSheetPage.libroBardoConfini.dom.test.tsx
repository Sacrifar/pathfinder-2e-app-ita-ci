// @vitest-environment happy-dom
/**
 * Libro del Cultore dell'Esoterismo, dalla scheda vera: che cosa offre la finestra «Aggiungi», che cosa resta fuori dal libro e che cosa
 * resta dentro togliendo una pergamena.
 * Player Core, Esoteric Polymath: e' un libro di incantesimi occulti. Le altre tradizioni le apre solo Impossible Polymath (18°),
 * che questo bardo di 5° non ha.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getSpells } from '../data';
import type { Character } from '../types/character';
import { incantesimo, personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

async function apriLibro() {
    await scheda('spells');
    await premi('.esoteric-polymath-btn');
}
/** Bardo di 5° (slot fino al 3° grado) che conosce Frastornare e Lenire, con il libro aperto. */
async function apriBardo() {
    await apriScheda(personaggio('Bard', { level: 5, classSpecializationId: 'muse_polymath', feats: [talento('Esoteric Polymath', 2)] },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['Daze', 'Soothe'].map(incantesimo) } })));
    await apriLibro();
}

const apriRicerca = () => premi('.spellbook-header .btn-secondary');
const offerti = () => tutti('.browser-spell-item').map(e => ({
    nome: uno('.spell-name', e).textContent!.trim(), grado: uno('.spell-rank', e).textContent!.trim(),
}));
async function cerca(testo: string) {
    await scrivi(uno<HTMLInputElement>('.spell-browser-panel .search-input'), testo);
    return offerti().map(o => o.nome);
}
const filtra = (grado: string) => premi(tutti('.rank-filters .filter-btn').find(b => b.textContent!.trim() === grado)!);

const voce = (nome: string) => conTesto('.esoteric-spell-item', nome);
/** I nomi nel libro, senza le etichette accanto. */
const libro = () => tutti('.esoteric-spell-item .spell-name').map(n => n.firstChild!.textContent!.trim());

it('«Aggiungi» offre solo incantesimi occulti', async () => {
    // Palla di Fuoco e' arcana e primeva, Guarire divina e primeva, Lentezza arcana, occulta e primeva
    for (const [nome, occulto] of [['Fireball', false], ['Heal', false], ['Slow', true]] as const) {
        expect(getSpells().find(s => s.name === nome)!.traditions.includes('occult'), nome).toBe(occulto);
    }
    await apriBardo();
    await apriRicerca();
    expect(await cerca('slow')).toContain('Lentezza');
    for (const testo of ['fireball', 'palla di fuoco']) expect.soft(await cerca(testo), testo).toEqual([]);
    expect(await cerca('heal')).not.toContain('Guarire');
});

it('Frastornare rimasto solo nel vecchio libro si prepara e torna selezionato alla riapertura', async () => {
    const daze = incantesimo('Daze');
    await apriScheda(personaggio('Bard', {
        level: 5, classSpecializationId: 'muse_polymath', feats: [talento('Esoteric Polymath', 2)],
        spellbook: { esotericPolymath: { occultSpells: [daze], dailyPreparation: null } },
    }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [incantesimo('Shield')] } })));
    await apriLibro();
    await premi(conTesto('.esoteric-tab', 'Preparazione'));
    expect(libro().sort()).toEqual(['Frastornare', 'Servitore Fantasma']);
    await premi(voce('Frastornare'));
    await premi('.modal-actions .btn-primary');
    await riapri();
    await apriLibro();
    await premi(conTesto('.esoteric-tab', 'Preparazione'));
    expect(uno('.current-prep-spell strong').textContent).toBe('Frastornare');
    expect(voce('Frastornare').getAttribute('aria-pressed')).toBe('true');
});

it('il filtro del grado lascia solo quel grado, anche insieme alla ricerca', async () => {
    await apriBardo();
    await apriRicerca();
    for (const grado of ['3', '1']) {
        await filtra(grado);
        expect(offerti().length, grado).toBeGreaterThan(0);
        expect([...new Set(offerti().map(o => o.grado))]).toEqual([grado]);
    }
    // Lentezza e' di 3° grado
    expect(await cerca('slow')).not.toContain('Lentezza');
    await filtra('3');
    expect(offerti().map(o => o.nome)).toContain('Lentezza');
    await filtra('2');
    expect(offerti().map(o => o.nome)).not.toContain('Lentezza');
});

it('innati, focalizzati e incantesimi da oggetti restano fuori dal libro', async () => {
    // Decisione del 25/12: nel libro entra il repertorio, con le concessioni di musa e talenti; queste tre fonti non ne fanno parte
    await apriScheda(personaggio('Bard', {
        level: 5, classSpecializationId: 'muse_polymath',
        feats: [talento('Aberration Kinship', 1, 'ancestry'), talento('Blessed One Dedication', 2), talento('Esoteric Polymath', 4)],
        equipment: [{ id: '4ObrlZ5GhCPA2E2s', name: "Hunter's Brooch", bulk: 0, quantity: 1, instanceId: 'spilla', invested: true }] as unknown as Character['equipment'],
    }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['Daze', 'Soothe'].map(incantesimo) } })));
    const righe = (dentro: string) => tutti(`${dentro} .spell-row-name`).map(n => n.textContent!.split(' · ')[0].trim());
    const sottoscheda = (nome: string) => premi(conTesto('.spell-subtabs button', nome));
    for (const ricaricata of [false, true]) {
        if (ricaricata) await riapri();
        await scheda('spells');
        await sottoscheda('innati');
        expect(righe('.spells-tab-content')).toContain('Connessione Mentale');
        expect(righe('.item-granted-spells')).toContain('Sferzata di Vitalità');
        await sottoscheda('focalizzazione');
        expect(righe('.spells-panel')).toContain('Imposizione delle Mani');
        await premi(tutti('.spell-subtabs button')[0]);
        await premi('.esoteric-polymath-btn');
        // Servitore Fantasma viene dalla musa
        const atteso = ['Frastornare', 'Lenire', 'Servitore Fantasma'];
        expect([...libro()].sort(), `ricaricata: ${ricaricata}`).toEqual(atteso);
        await premi(conTesto('.esoteric-tab', 'Preparazione'));
        expect([...libro()].sort(), 'da preparare').toEqual(['Lenire', 'Servitore Fantasma']);
        await premi('.modal-actions .btn-primary');
    }
});

it('con due pergamene nel libro se ne toglie una sola, e l\'altra resta segnata e preparata', async () => {
    await apriBardo();
    for (const [inglese, italiano] of [['slow', 'Lentezza'], ['haste', 'Velocità']]) {
        await apriRicerca();
        const posto = (await cerca(inglese)).indexOf(italiano);
        await premi('.manual-spell-checkbox input');
        await premi(tutti('.browser-spell-item')[posto]);
    }
    const tutte = libro();
    expect(tutte).toEqual(expect.arrayContaining(['Lenire', 'Lentezza', 'Velocità']));
    await premi(conTesto('.esoteric-tab', 'Preparazione'));
    await premi(voce('Lentezza'));
    await premi(conTesto('.esoteric-tab', 'Libro'));
    await premi('.remove-spell-btn', voce('Velocità'));
    for (const ricaricata of [false, true]) {
        if (ricaricata) {
            await riapri();
            await apriLibro();
        }
        expect(libro(), `ricaricata: ${ricaricata}`).toEqual(tutte.filter(n => n !== 'Velocità'));
        expect(voce('Lentezza').querySelector('.manual-badge')).not.toBeNull();
        await premi(conTesto('.esoteric-tab', 'Preparazione'));
        expect(uno('.current-prep-spell strong').textContent).toBe('Lentezza');
        await premi(conTesto('.esoteric-tab', 'Libro'));
    }
});
