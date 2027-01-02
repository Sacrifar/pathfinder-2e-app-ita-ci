/**
 * Contatori di Mago, Stregone, Oracolo e Bardo nel pannello Risorse: lo speso resta speso, il nuovo arriva pieno; un livello più basso nasconde
 * o taglia gli usi rimasti ma tornando su si ritrova la situazione di prima; vale l'ultimo gesto; un talento tolto e ripreso è nuovo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, migrateCharacter, type Character, type CharacterFeat } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { clearPreviousClassState } from './classChange';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from './secondaryClassView';
import { getWizardArcaneSchools } from './wizardArcaneSchool';
import { DRAIN_RESOURCE_ID as DRAIN, SCROLL_ADEPT_RESOURCE_ID as PERGAMENE, spendDrainBondedItem } from './wizardBond';

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

const TEORIA = () => Object.values(getWizardArcaneSchools()).find(s => s.name === 'School of Unified Magical Theory')!.id;
const CHIAVI = ['slug', '_id'] as const;
type Chiave = typeof CHIAVI[number];
const talento = (slug: string, level: number, chiave: Chiave = 'slug'): CharacterFeat =>
    ({ featId: chiave === 'slug' ? slug : getFeatById(slug)!.rawId!, source: 'class', slotType: 'class', level });
const grezzo = (classe: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}) =>
    ({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level, feats, ...extra }) as Character;
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
/** I talenti si aggiungono dopo l'apertura, che riscriverebbe gli `_id` in slug */
const pg = (classe: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}) => {
    const base = riaperto(grezzo(classe, level, [], classe === 'Sorcerer' ? { classSpecializationId: 'bloodline_aberrant', ...extra } : extra));
    return salva({ ...base, feats: [...base.feats, ...feats] });
};
const unificato = (level: number, feats: CharacterFeat[] = []) => pg('Wizard', level, feats, { classSpecializationId: TEORIA() });
const a = (c: Character, level: number) => salva({ ...c, level });
/** Lo stesso cambio di livello, con la scheda chiusa e riaperta al livello nuovo */
const aRiaperto = (c: Character, level: number) => riaperto(a(c, level));
const usi = (c: Character, id: string) => { const r = c.customResources.find(x => x.id === id); return r && `${r.current}/${r.max}`; };
const spendi = (c: Character, id: string, quanti = 1) => {
    let dopo = c;
    for (let i = 0; i < quanti; i++) dopo = salva({ ...dopo, customResources: dopo.customResources.map(r => r.id === id ? { ...r, current: r.current - 1 } : r) });
    return dopo;
};
const drena = (c: Character, quanti = 1) => { let dopo = c; for (let i = 0; i < quanti; i++) dopo = salva(spendDrainBondedItem(dopo, false)!); return dopo; };
const senza = (c: Character, f: CharacterFeat) => salva({ ...c, feats: c.feats.filter(x => getFeatById(x.featId)?.id !== getFeatById(f.featId)!.id) });
const con = (c: Character, f: CharacterFeat) => salva({ ...c, feats: [...c.feats, f] });

describe('Mago della Teoria Magica Unificata: un Drain per ogni rango richiamabile', () => {
    // Archwizard's Spellcraft esclude il 10° dagli usi senza consumo di slot.
    const ranghi = (level: number) => Math.min(9, Math.ceil(level / 2));

    it('salendo un livello alla volta è sempre pieno', () => {
        let c = unificato(1);
        for (let level = 1; level <= 20; level++) {
            c = a(c, level);
            expect(usi(c, DRAIN), `${level}°`).toBe(`${ranghi(level)}/${ranghi(level)}`);
        }
    });

    it('un uso speso resta speso salendo: 2/3 al 5° diventa 3/4 al 7°', () => {
        const c = drena(unificato(5));
        expect(usi(c, DRAIN)).toBe('2/3');
        expect(usi(a(c, 7), DRAIN)).toBe('3/4');
        expect(usi(aRiaperto(c, 7), DRAIN)).toBe('3/4');
    });

    it.each([a, aRiaperto])('3/5 al 9°, giù al 3° e di nuovo su: 3/5', sposta => {
        const c = drena(unificato(9), 2);
        expect(usi(c, DRAIN)).toBe('3/5');
        const giu = sposta(c, 3);
        expect(usi(giu, DRAIN)).toBe('2/2');
        expect(usi(sposta(giu, 9), DRAIN)).toBe('3/5');
        expect(usi(sposta(sposta(c, 1), 9), DRAIN)).toBe('3/5');
    });

    it('un uso speso al livello più basso sostituisce il ricordo', () => {
        const giu = drena(a(drena(unificato(9), 2), 3));
        expect(usi(giu, DRAIN)).toBe('1/2');
        const su = a(giu, 9);
        expect(usi(su, DRAIN)).toBe('4/5');
        expect(usi(a(su, 3), DRAIN)).toBe('1/2');
    });

    it('un uso ripreso al livello più basso sostituisce il ricordo', () => {
        const giu = a(drena(unificato(9), 4), 3);
        expect(usi(giu, DRAIN)).toBe('1/2');
        expect(usi(a(spendi(giu, DRAIN, -1), 9), DRAIN)).toBe('1/5');
        const ripreso = salva({ ...giu, customResources: giu.customResources.map(r => r.id === DRAIN ? { ...r, current: 2 } : r) });
        expect(usi(a(ripreso, 9), DRAIN)).toBe('5/5');
    });

    it('allo stesso livello lo speso resta speso, e gli usi non superano mai il massimo', () => {
        const c = drena(unificato(9), 2);
        expect(usi(salva(salva(c)), DRAIN)).toBe('3/5');
        expect(usi(riaperto(c), DRAIN)).toBe('3/5');
        const troppi = salva({ ...c, customResources: c.customResources.map(r => ({ ...r, current: 9 })) });
        expect(usi(troppi, DRAIN)).toBe('5/5');
    });

    it('una scheda senza usi spesi non porta ricordi con sé', () => {
        expect(a(a(unificato(9), 3), 9).dormantResources).toBeUndefined();
    });
});

describe.each(CHIAVI)('Superior Bond (%s)', chiave => {
    const legame = talento('superior-bond', 14, chiave);

    it('preso al 14°: l\'uso nuovo arriva pieno, quello speso resta speso', () => {
        const c = pg('Wizard', 14);
        expect(usi(con(c, legame), DRAIN)).toBe('2/2');
        expect(usi(con(drena(c), legame), DRAIN)).toBe('1/2');
        expect(usi(a(pg('Wizard', 13, [legame]), 14), DRAIN)).toBe('2/2');
    });

    it.each([a, aRiaperto])('scendere sotto il 14° e risalire non ridà nulla', sposta => {
        for (const spesi of [1, 2]) {
            const c = drena(pg('Wizard', 14, [legame]), spesi);
            expect(usi(sposta(sposta(c, 10), 14), DRAIN)).toBe(`${2 - spesi}/2`);
        }
    });

    it('tolto e ripreso non regala usi: il legame arcano resta anche senza', () => {
        for (const [spesi, tolto] of [[1, '1/1'], [2, '0/1']] as const) {
            const c = drena(pg('Wizard', 14, [legame]), spesi);
            expect(usi(senza(c, legame), DRAIN)).toBe(tolto);
            expect(usi(con(senza(c, legame), legame), DRAIN)).toBe(`${2 - spesi}/2`);
            expect(usi(con(riaperto(senza(c, legame)), legame), DRAIN)).toBe(`${2 - spesi}/2`);
            // Lo stesso togliendolo mentre il livello è più basso
            expect(usi(a(con(senza(a(c, 10), legame), legame), 14), DRAIN)).toBe(`${2 - spesi}/2`);
        }
    });

    it('un uso speso senza il talento sostituisce il ricordo', () => {
        const c = senza(drena(pg('Wizard', 14, [legame])), legame);
        expect(usi(c, DRAIN)).toBe('1/1');
        expect(usi(con(drena(c), legame), DRAIN)).toBe('1/2');
    });
});

describe.each(CHIAVI)('Scroll Adept (%s): 2 pergamene, 3 da maestro, 4 da leggendario', chiave => {
    const pergamene = talento('scroll-adept', 10, chiave);

    it.each([[10, 2], [14, 2], [15, 3], [18, 3], [19, 4], [20, 4]])('al %i° sono %i già al primo ricalcolo', (level, quante) => {
        const nuovo = grezzo('Wizard', level, [pergamene]);
        expect(usi(riaperto(nuovo), PERGAMENE)).toBe(`${quante}/${quante}`);
        expect(usi(salva(riaperto(nuovo)), PERGAMENE)).toBe(`${quante}/${quante}`);
        const daUno = recalculateCharacter({ ...pg('Wizard', 1), level, feats: [pergamene] });
        expect(usi(daUno, PERGAMENE)).toBe(`${quante}/${quante}`);
        // Scheda mai aperta: il blocco degli incantesimi nasce durante il ricalcolo stesso
        expect(usi(recalculateCharacter(nuovo), PERGAMENE)).toBe(`${quante}/${quante}`);
        expect(usi(salva(nuovo), PERGAMENE)).toBe(`${quante}/${quante}`);
    });

    it('intero dal 14° al 15°: 3/3; con una usata 2/3', () => {
        const c = pg('Wizard', 14, [pergamene]);
        expect(usi(a(c, 15), PERGAMENE)).toBe('3/3');
        expect(usi(a(spendi(c, PERGAMENE), 15), PERGAMENE)).toBe('2/3');
    });
});

/** Le risorse che un talento dà per intero: talento, livello, usi, risorsa */
const DEI_TALENTI = [
    ['Wizard', 'infinite-possibilities', 18, 1, 'wizard-infinite-possibilities'],
    ['Wizard', 'scroll-adept', 10, 4, PERGAMENE],
    ['Wizard', 'linked-focus', 4, 1, 'wizard-linked-focus'],
    ['Sorcerer', 'greater-vital-evolution', 16, 2, 'sorcerer-greater-vital-evolution'],
    ['Sorcerer', 'greater-physical-evolution', 12, 1, 'sorcerer-greater-physical-evolution'],
    ['Sorcerer', 'occult-evolution', 4, 1, 'sorcerer-occult-evolution'],
    ['Sorcerer', 'bloodline-conduit', 20, 1, 'sorcerer-bloodline-conduit'],
    ['Oracle', 'divine-effusion', 18, 2, 'oracle-divine-effusion'],
    ['Oracle', 'forestall-curse', 14, 1, 'forestall-curse'],
    ['Bard', 'studious-capacity', 16, 1, 'bard-studious-capacity'],
] as const;

describe.each(DEI_TALENTI)('%s, %s (%i°)', (classe, slug, livello, massimo, id) => {
    describe.each(CHIAVI)('salvato con %s', chiave => {
        const preso = talento(slug, livello, chiave);

        it('sotto il livello del talento la risorsa sparisce, risalendo è come prima, anche riaprendo in basso', () => {
            const pieno = pg(classe, 20, [preso]);
            expect(usi(pieno, id)).toBe(`${massimo}/${massimo}`);
            for (let spesi = 0; spesi <= massimo; spesi++) {
                const c = spendi(pieno, id, spesi), atteso = `${massimo - spesi}/${massimo}`;
                for (const basso of new Set([1, livello - 1])) for (const sposta of [a, aRiaperto]) {
                    const giu = sposta(c, basso);
                    expect(usi(giu, id)).toBeUndefined();
                    expect(usi(sposta(giu, 20), id), `${spesi} spesi, dal ${basso}°`).toBe(atteso);
                }
            }
        });

        it('tolto e ripreso è pieno, al livello alto e a quello basso', () => {
            const c = spendi(pg(classe, 20, [preso]), id);
            expect(usi(senza(c, preso), id)).toBeUndefined();
            expect(usi(con(senza(c, preso), preso), id)).toBe(`${massimo}/${massimo}`);
            expect(usi(a(con(senza(a(c, 1), preso), preso), 20), id)).toBe(`${massimo}/${massimo}`);
        });
    });
});

describe.each(CHIAVI)('Forestall Curse di un Oracolo con il suo mistero (%s)', chiave => {
    const ID = 'forestall-curse', preso = talento(ID, 14, chiave);
    const oracolo = (level: number) => pg('Oracle', level, [preso], { classSpecializationId: 'mystery_flames' });

    it('la riga c\'è dal primo salvataggio', () =>
        expect(usi(salva(grezzo('Oracle', 14, [preso], { classSpecializationId: 'mystery_flames' })), ID)).toBe('1/1'));

    it.each([['tolto il talento', (c: Character) => senza(c, preso)], ['sotto il 14°', (c: Character) => a(c, 13)],
        ['cambiata classe', (c: Character) => { const classId = getClassIdByName('Wizard')!; return salva({ ...clearPreviousClassState(c, classId), classId }); }],
    ] as const)('%s, la riga se ne va, piena o spesa, anche riaprendo', (_, gesto) => {
        const pieno = salva(oracolo(20));
        for (const c of [pieno, spendi(pieno, ID)]) for (const dopo of [gesto(c), riaperto(gesto(c))]) expect(usi(dopo, ID)).toBeUndefined();
    });

    it('una riga rimasta in una scheda di prima se ne va da sola', () => {
        const riga = salva(oracolo(20)).customResources.find(r => r.id === ID)!;
        expect(usi(riaperto({ ...pg('Wizard', 20), customResources: [riga] }), ID)).toBeUndefined();
    });
});

describe('Fonte sospesa, non tolta: gli usi spesi si ritrovano', () => {
    it.each([['Wizard', 'infinite-possibilities', 'wizard-infinite-possibilities', '0/1'], ['Oracle', 'divine-effusion', 'oracle-divine-effusion', '1/2'],
        ['Oracle', 'forestall-curse', 'forestall-curse', '0/1'],
        ['Wizard', 'superior-bond', DRAIN, '1/2']])('%s, %s nel posto che Battle Creed occupa', (classe, slug, id, usato) => {
        const base = pg(classe, 20);
        const dottrina = (c: Character, d: string) => riaperto(salva({ ...c, secondaryClassSpecializationId: `doctrine_${d}` }));
        const c = spendi(dottrina({ ...base, secondaryClassId: getClassIdByName('Cleric')!,
            variantRules: { ...base.variantRules, freeArchetype: true, dualClass: true },
            feats: [{ ...talento(slug, 2), slotType: 'secondClass' }, { ...talento('battle-harbinger-dedication', 4), slotType: 'archetype' }] }, 'warpriest'), id);
        expect(usi(c, id)).toBe(usato);
        const sospeso = dottrina(c, 'battle_creed');
        expect(sospeso.feats).toContainEqual(expect.objectContaining({ featId: slug, dedicationSlotConflict: true }));
        expect(usi(sospeso, id)).toBe(id === DRAIN ? '1/1' : undefined);
        expect(usi(dottrina(sospeso, 'warpriest'), id)).toBe(usato);
    });

    it.each([['Oracle', 'divine-effusion', 'oracle-divine-effusion', '1/2'], ['Oracle', 'forestall-curse', 'forestall-curse', '0/1'],
        ['Bard', 'studious-capacity', 'bard-studious-capacity', '0/1']])('%s come seconda classe, spenta e riaccesa (%s)', (classe, slug, id, usato) => {
        const base = pg('Fighter', 20), variantRules = { ...base.variantRules, dualClass: true };
        const c = spendi(salva({ ...base, secondaryClassId: getClassIdByName(classe)!, variantRules,
            feats: [...base.feats, { ...talento(slug, 18), slotType: 'secondClass' }] }), id);
        expect(usi(c, id)).toBe(usato);
        const spenta = riaperto(salva({ ...c, variantRules: { ...variantRules, dualClass: false } }));
        expect(usi(spenta, id)).toBeUndefined();
        expect(usi(riaperto(salva({ ...spenta, variantRules })), id)).toBe(usato);
    });
});

describe('Classe Doppia: la classe è la seconda', () => {
    const accesa = { ...createEmptyCharacter().variantRules, dualClass: true };
    /** La scheda di una classe sola, rifatta con quella classe come seconda del Guerriero */
    const seconda = (classe: string, level: number, feats: CharacterFeat[] = [], scuola?: string) => {
        const base = pg('Fighter', level, [], { secondaryClassId: getClassIdByName(classe)!, secondaryClassSpecializationId: scuola, variantRules: accesa });
        return salva({ ...base, feats: [...base.feats, ...feats.map(f => ({ ...f, slotType: 'secondClass' as const }))] });
    };
    const maghi = (level: number, feats: CharacterFeat[] = []) => seconda('Wizard', level, feats, TEORIA());
    const doppia = (c: Character, dualClass: boolean) => salva({ ...c, variantRules: { ...c.variantRules, dualClass } });
    const righe = (c: Character) => c.customResources.map(r => [r.id, r.max, r.description]);

    describe.each(DEI_TALENTI)('%s, %s (%i°)', (classe, slug, livello, massimo, id) => {
        it.each(CHIAVI)('la riga nasce, tiene gli usi e si ricorda come nella classe singola (%s)', chiave => {
            const preso = talento(slug, livello, chiave), pieno = seconda(classe, 20, [preso], classe === 'Sorcerer' ? 'bloodline_aberrant' : undefined);
            expect(usi(pieno, id)).toBe(`${massimo}/${massimo}`);
            const c = spendi(pieno, id), usato = `${massimo - 1}/${massimo}`;
            expect(usi(riaperto(c), id)).toBe(usato);
            for (const sposta of [a, aRiaperto]) expect(usi(sposta(sposta(c, 1), 20), id)).toBe(usato);
            const spenta = riaperto(doppia(c, false));
            expect(usi(spenta, id)).toBeUndefined();
            expect(usi(riaperto(doppia(spenta, true)), id)).toBe(usato);
            expect(usi(doppia(a(a(spenta, 1), 20), true), id)).toBe(usato);
            expect(usi(con(senza(c, preso), { ...preso, slotType: 'secondClass' }), id)).toBe(`${massimo}/${massimo}`);
        });
    });

    it('Drain e Scroll Adept contano i ranghi e la competenza della seconda classe, a ogni livello e al primo ricalcolo', () => {
        const scroll = talento('scroll-adept', 10), bond = talento('superior-bond', 14);
        for (let level = 1; level <= 20; level++) {
            const doppio = maghi(level, [scroll, bond]), singolo = unificato(level, [scroll, bond]);
            expect(righe(doppio), `${level}°`).toEqual(righe(singolo));
            expect(righe(recalculateCharacter({ ...maghi(1, [scroll, bond]), level })), `dal 1° al ${level}°`).toEqual(righe(singolo));
        }
    });

    it('prima Mago e seconda Guerriero, poi le classi scambiate: la riga c\'è', () => {
        const prima = salva({ ...unificato(9), secondaryClassId: getClassIdByName('Fighter')!, variantRules: accesa });
        expect(usi(prima, DRAIN)).toBe('5/5');
        const classId = getClassIdByName('Fighter')!;
        const scambiata = salva({ ...clearPreviousClassState(prima, classId), classId, secondaryClassId: getClassIdByName('Wizard')!, secondaryClassSpecializationId: TEORIA() });
        expect(usi(scambiata, DRAIN)).toBe('5/5');
        expect(usi(riaperto(scambiata), DRAIN)).toBe('5/5');
    });

    it('una scheda Guerriero/Mago salvata con 3/5 si apre con 3/5; la riga del giocatore con lo stesso nome resta', () => {
        const riga = { ...unificato(9).customResources.find(r => r.id === DRAIN)!, current: 3 };
        const mia = { id: 'mia', name: riga.name, max: 2, current: 1, frequency: 'daily' as const };
        const aperta = riaperto(grezzo('Fighter', 9, [], { secondaryClassId: getClassIdByName('Wizard')!, secondaryClassSpecializationId: TEORIA(),
            variantRules: accesa, customResources: [mia, riga] }));
        expect([usi(aperta, 'mia'), usi(aperta, DRAIN)]).toEqual(['1/2', '3/5']);
        const spenta = doppia(aperta, false);
        expect([usi(spenta, 'mia'), usi(spenta, DRAIN)]).toEqual(['1/2', undefined]);
        expect(usi(doppia(spenta, true), DRAIN)).toBe('3/5');
    });

    it('il modale della seconda classe spende la riga della scheda, con Linked Focus e Bond Conservation', () => {
        const c = maghi(14, [talento('linked-focus', 4), talento('bond-conservation', 8)]);
        const scarico = { ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } };
        const dopo = salva(applySecondaryClassModalUpdate(scarico, spendDrainBondedItem(secondaryClassModalView(scarico)!, true)!));
        expect([usi(dopo, DRAIN), usi(dopo, 'wizard-linked-focus'), dopo.spellcasting!.focusPool!.current, dopo.wizardBondConservation]).toEqual(['6/7', '0/1', 1, true]);
    });

    it('Mago e Stregone insieme: ognuno ha le sue righe', () => {
        const c = pg('Wizard', 20, [talento('infinite-possibilities', 18), { ...talento('greater-vital-evolution', 16), slotType: 'secondClass' }],
            { secondaryClassId: getClassIdByName('Sorcerer')!, variantRules: accesa });
        expect([usi(c, DRAIN), usi(c, 'wizard-infinite-possibilities'), usi(c, 'sorcerer-greater-vital-evolution')]).toEqual(['1/1', '1/1', '2/2']);
    });

    it('cambiata la seconda classe, la riga se ne va e tornando Mago è nuova', () => {
        const c = drena({ ...maghi(9) }, 2), cambia = (x: Character, classe: string, secondaryClassSpecializationId?: string) =>
            riaperto(salva({ ...x, secondaryClassId: getClassIdByName(classe)!, secondaryClassSpecializationId }));
        expect(usi(c, DRAIN)).toBe('3/5');
        const ladro = cambia(c, 'Rogue');
        expect(usi(ladro, DRAIN)).toBeUndefined();
        expect(ladro.dormantResources).toBeUndefined();
        expect(usi(cambia(ladro, 'Wizard', TEORIA()), DRAIN)).toBe('5/5');
    });
});

describe('Ricordi', () => {
    const infinite = talento('infinite-possibilities', 18);
    const ID = 'wizard-infinite-possibilities';

    it('cambiare classe li cancella con le risorse della classe di prima', () => {
        const giu = a(spendi(pg('Wizard', 20, [infinite]), ID), 1);
        expect(giu.dormantResources).toHaveLength(1);
        const cambia = (c: Character, classe: string) => {
            const classId = getClassIdByName(classe)!;
            return salva(riaperto({ ...clearPreviousClassState(c, classId), classId }));
        };
        const guerriero = cambia(giu, 'Fighter');
        expect(guerriero.dormantResources).toBeUndefined();
        expect(guerriero.customResources).toEqual([]);
        expect(usi(a(cambia(guerriero, 'Wizard'), 20), ID)).toBe('1/1');
    });

    it('non dipendono dalla strada: stessa scheda scendendo in un colpo o a tappe', () => {
        const talenti = [talento('linked-focus', 4), talento('scroll-adept', 10), infinite];
        const c = [DRAIN, 'wizard-linked-focus', PERGAMENE, ID].reduce((x, id) => spendi(x, id), salva({ ...unificato(20), feats: talenti }));
        const diretto = a(c, 3).dormantResources;
        expect(diretto).toHaveLength(4);
        for (const strada of [[17, 3], [9, 3], [1, 12, 3], [15, 5, 19, 2, 3]]) expect(strada.reduce(a, c).dormantResources).toEqual(diretto);
    });

    it('una scheda di prima, senza il campo, si apre come prima', () => {
        const c = spendi(pg('Wizard', 20, [infinite]), ID);
        expect(c.dormantResources).toBeUndefined();
        expect(usi(riaperto(c), ID)).toBe('0/1');
    });

    it('un file rovinato non rompe la scheda: le voci non valide si scartano', () => {
        const buona = { id: ID, frequency: 'daily', max: 1, current: 0 };
        const aperta = (dormantResources: unknown) => migrateCharacter({ ...grezzo('Wizard', 1, [infinite]), dormantResources } as never).dormantResources;
        expect(aperta([buona, null, 'x', { id: 3, max: 1, current: 0 }, { id: 'y', max: 'a', current: 0 }, { id: 'z', max: 2, current: -1 },
            { id: 'v', max: 1.5, current: 0 }, { id: 'w', max: 2, current: 0.5 }])).toEqual([buona]);
        for (const guasto of [[], 'x', 3, {}, null]) expect(aperta(guasto)).toBeUndefined();
    });

    it('le altre risorse, il loro ordine e la capacità del Bardo non si toccano', () => {
        const mia = { id: 'mia', name: 'Mia', max: 3, current: 1, frequency: 'daily' as const };
        const c = pg('Wizard', 20, [infinite]);
        const conMia = salva({ ...c, customResources: [mia, ...c.customResources] });
        expect(conMia.customResources.map(r => r.id)).toEqual(['mia', DRAIN, ID]);
        expect(a(a(conMia, 1), 20).customResources.map(r => [r.id, r.current])).toEqual([['mia', 1], [DRAIN, 1], [ID, 1]]);
    });
});
