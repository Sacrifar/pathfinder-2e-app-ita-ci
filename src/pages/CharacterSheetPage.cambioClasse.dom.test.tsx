// @vitest-environment happy-dom
/**
 * Un incantatore cambia classe dalla scheda vera: quello che non viene dalla classe (rituali, innati, incantesimi e punti focus dei talenti,
 * incantesimi degli oggetti, voce della Dedizione) resta com'era e una volta sola; quello della classe se ne va.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import type { Character } from '../types/character';
import { classe, incantesimo, personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, riapri, salvato, scheda, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Il giocatore apre la carta della classe, ne sceglie un'altra e conferma. */
async function cambiaClasse(nome: string) {
    await premi('[data-testid="plan-class"]');
    await premi(`[data-testid="class-${classe(nome)}"]`);
    await premi('.class-browser .modal-btn-primary');
}

const sottoschede = () => tutti('.spell-subtabs button').map(b => b.textContent!.trim());
/** Il nome dell'incantesimo, senza le note che lo seguono dopo « · » (condizione, oggetto, CD). */
const nome = (riga: ParentNode) => uno('.spell-row-name', riga).textContent!.split(' · ')[0].trim();
const nomi = (dentro: ParentNode = uno('.spells-panel')) => tutti('.spell-row', dentro).map(nome).filter(n => n !== 'Non selezionato');
const apri = (sottoscheda: string) => premi(conTesto('.spell-subtabs button', sottoscheda));
/** «rimasti/massimo» di un grado, com'e' scritto accanto alle icone degli slot. */
const slot = (dentro: ParentNode = uno('.spells-panel')) => tutti('[data-testid="slot-count"]', dentro).map(n => n.textContent!.trim());

/** Quello che il giocatore legge nella scheda Incantesimi e che non dipende dalla classe. */
async function nonDiClasse() {
    await scheda('spells');
    await apri('Rituali');
    const rituali = nomi();
    await apri('innati');
    const innati = tutti('.spell-row', uno('.spells-tab-content')).filter(r => !r.closest('.item-granted-spells'))
        .map(r => `${nome(r)} ${uno('.spell-row-uses', r).textContent!.trim()}`);
    const oggetti = tutti('.item-granted-spells .spell-row').map(nome);
    await apri('focalizzazione');
    const focus = { righe: nomi(), punti: `${tutti('.focus-icon.available').length}/${tutti('.focus-icon').length}` };
    return { rituali, innati, oggetti, focus };
}

/** Mago di 8° con un innato, un rituale, un incantesimo focus da un talento d'archetipo e la Spilla del Cacciatore investita. */
const magoCarico = () => personaggio('Wizard', {
    level: 8,
    feats: [talento('Aberration Kinship', 1, 'ancestry'), talento('Blessed One Dedication', 2)],
    equipment: [{ id: '4ObrlZ5GhCPA2E2s', name: "Hunter's Brooch", bulk: 0, quantity: 1, instanceId: 'spilla', invested: true }] as unknown as Character['equipment'],
}, c => ({ ...c, spellcasting: { ...c.spellcasting!, rituals: [incantesimo('Angelic Messenger')] } }));

/** Mago di 8° con la Dedizione da chierico: un trucchetto e un incantesimo di 1° grado imparati li'. */
const magoChierico = (voce: Partial<NonNullable<NonNullable<Character['spellcasting']>['archetypeEntry']>> = {}) => personaggio('Wizard', {
    level: 8, feats: [talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4)],
}, c => ({
    ...c, spellcasting: {
        ...c.spellcasting!,
        archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [incantesimo('Guidance'), incantesimo('Bless')], ...voce },
    },
}));

describe('mago senza Dedizione che diventa guerriero', () => {
    it('restano l\'innato e il rituale, gli slot spariscono', async () => {
        await apriScheda(personaggio('Wizard', { level: 8, feats: [talento('Aberration Kinship', 1, 'ancestry')] },
            c => ({ ...c, spellcasting: { ...c.spellcasting!, rituals: [incantesimo('Angelic Messenger')] } })));
        await scheda('spells');
        // Mago di 8°: tre slot per ogni grado dal 1° al 4° (Player Core, tabella del mago)
        expect(slot()).toEqual(['3/3', '3/3', '3/3', '3/3']);
        await cambiaClasse('Fighter');
        for (const ricaricata of [false, true]) {
            if (ricaricata) await riapri();
            await scheda('spells');
            expect(sottoschede().some(s => /mago/i.test(s))).toBe(false);
            expect(slot()).toEqual([]);
            expect(salvato().spellcasting!.spellSlots, 'slot salvati').toEqual({});
            await apri('Rituali');
            expect(nomi()).toEqual(['Messaggero Angelico']);
            await apri('innati');
            expect(nomi()).toEqual(['Connessione Mentale']);
        }
    });
});

describe('quello che non e\' della classe', () => {
    it('resta uguale e una volta sola da mago a guerriero, a stregone e di nuovo a mago, anche dopo la ricarica', async () => {
        await apriScheda(magoCarico());
        await scheda('spells');
        await apri('innati');
        // L'uso del giorno e il punto focus sono spesi: un cambio di classe non li restituisce
        await premi('.spell-cast-btn.innate-spell');
        await apri('focalizzazione');
        await premi(uno('.spell-cast-btn', conTesto('.spell-row', 'Imposizione delle Mani')));
        const atteso = {
            rituali: ['Messaggero Angelico'],
            innati: ['Connessione Mentale 0/1'],
            oggetti: ['Sferzata di Vitalità'],
            focus: { righe: ['Imposizione delle Mani'], punti: '0/1' },
        };
        expect(await nonDiClasse()).toEqual(atteso);
        for (const nome of ['Fighter', 'Sorcerer', 'Wizard']) {
            await cambiaClasse(nome);
            expect(await nonDiClasse(), nome).toEqual(atteso);
            // Gli elenchi nascondono i doppioni: si guarda anche quello che resta salvato
            expect(salvato().spellcasting!.rituals, nome).toEqual([incantesimo('Angelic Messenger')]);
            expect(salvato().equipment, nome).toHaveLength(1);
        }
        await riapri();
        expect(await nonDiClasse(), 'dopo la ricarica').toEqual(atteso);
        expect(slot(await classeAperta())).toEqual(['3/3', '3/3', '3/3', '3/3']);
    });
});

/** Apre la sottoscheda della classe (la prima) e ne restituisce il pannello. */
async function classeAperta() {
    await premi(tutti('.spell-subtabs button')[0]);
    return uno('.spells-panel');
}

/** La voce della Dedizione, sia sotto gli incantesimi di una classe da incantatore sia da sola nella scheda di un guerriero. */
async function voceDellaDedizione() {
    await scheda('spells');
    const pannello = await classeAperta();
    const dentro = pannello.querySelector<HTMLElement>('.archetype-spellcasting-section') ?? pannello;
    return { nomi: nomi(dentro), slot: slot(dentro), testo: dentro.textContent! };
}

describe('Dedizione da chierico', () => {
    it('guerriero → mago → stregone → guerriero tiene Guida e Benedizione solo nella Dedizione', async () => {
        const libro = [incantesimo('Guidance'), incantesimo('Bless')];
        const pg = personaggio('Fighter', {
            level: 8, feats: [talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4)],
        }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: libro } }));
        expect(pg.spellcasting!.builtForClassId).toBeUndefined();
        await apriScheda(pg);
        for (const nome of ['Wizard', 'Sorcerer', 'Fighter']) {
            await cambiaClasse(nome);
            expect.soft((await voceDellaDedizione()).nomi, nome).toEqual(['Guida', 'Benedizione']);
            const sc = salvato().spellcasting!;
            if (nome === 'Wizard') expect.soft(sc.tradition).toBe('arcane');
            if (nome !== 'Fighter') {
                expect.soft(sc.knownSpells.filter(id => libro.includes(id))).toEqual([]);
                expect.soft(sc.archetypeEntry?.knownSpells).toEqual(libro);
                expect.soft(sc.archetypeCasting).toBeUndefined();
            } else expect.soft(sc.knownSpells).toEqual(libro);
        }
        await riapri();
        expect((await voceDellaDedizione()).nomi).toEqual(['Guida', 'Benedizione']);
    });

    it('la seconda Dedizione conserva Frastornare e Lenire cambiando classe', async () => {
        const pg = personaggio('Wizard', {
            level: 8, feats: [talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4),
                talento('Bard Dedication', 6), talento('Basic Bard Spellcasting', 8)],
        }, c => ({ ...c, spellcasting: {
            ...c.spellcasting!,
            archetypeEntries: [{ ...c.spellcasting!.archetypeEntries![0], knownSpells: [incantesimo('Daze'), incantesimo('Soothe')] }],
        } }));
        await apriScheda(pg);
        const leggi = async () => {
            await scheda('spells');
            return nomi(conTesto('.archetype-spellcasting-section', 'Bardo', await classeAperta()));
        };
        expect(await leggi()).toEqual(['Frastornare', 'Lenire']);
        for (const nome of ['Sorcerer', 'Fighter', 'Wizard']) {
            await cambiaClasse(nome);
            expect(await leggi(), nome).toEqual(['Frastornare', 'Lenire']);
        }
    });

    it('la Dedizione torna dopo il passaggio dalla sua stessa classe e la ricarica', async () => {
        await apriScheda(magoChierico());
        await cambiaClasse('Cleric');
        expect(salvato().spellcasting!.archetypeEntry).toBeUndefined();
        expect(salvato().spellcasting!.knownSpells).not.toContain(incantesimo('Bless'));
        await riapri();
        await cambiaClasse('Wizard');
        expect((await voceDellaDedizione()).nomi).toEqual(['Guida', 'Benedizione']);
        expect(salvato().spellcasting!.dormantArchetypeEntries).toBeUndefined();
    });

    it('da mago a guerriero e ritorno conserva slot spesi e preparazioni del chierico', async () => {
        const preparedSlots = { 1: [{ spellId: incantesimo('Bless'), expended: true }] };
        await apriScheda(magoChierico({ preparedSlots }));
        await voceDellaDedizione();
        await premi('.archetype-spellcasting-section .slot-icons [role="button"], .archetype-spellcasting-section .slot-icons button');
        const speso = (await voceDellaDedizione()).slot;
        expect([...speso].sort()).toEqual(['0/1', '1/1', '1/1']);
        await cambiaClasse('Fighter');
        expect.soft((await voceDellaDedizione()).slot).toEqual(speso);
        expect.soft(salvato().spellcasting!.preparedSlots).toEqual(preparedSlots);
        await riapri();
        await cambiaClasse('Wizard');
        expect.soft((await voceDellaDedizione()).slot).toEqual(speso);
        expect(salvato().spellcasting!.archetypeEntry?.preparedSlots).toEqual(preparedSlots);
    });

    it('da mago a guerriero, a stregone e di nuovo a mago la voce resta la stessa', async () => {
        await apriScheda(magoChierico());
        // Lancio Base al 4°, personaggio di 8°: uno slot di 1°, uno di 2° e uno di 3° (Player Core, «Spellcasting Archetypes»)
        const atteso = { nomi: ['Guida', 'Benedizione'], slot: ['1/1', '1/1', '1/1'] };
        const leggi = async () => {
            const { nomi: n, slot: s, testo } = await voceDellaDedizione();
            expect(testo).toContain('Chierico');
            return { nomi: n, slot: s };
        };
        expect(await leggi()).toEqual(atteso);
        for (const nome of ['Fighter', 'Sorcerer', 'Wizard']) {
            await cambiaClasse(nome);
            expect(await leggi(), nome).toEqual(atteso);
        }
        await riapri();
        expect(await leggi(), 'dopo la ricarica').toEqual(atteso);
    });

    it('fra due classi da incantatore lo slot speso resta speso', async () => {
        await apriScheda(magoChierico());
        await scheda('spells');
        await classeAperta();
        await premi(uno('.archetype-spellcasting-section .slot-icons [role="button"], .archetype-spellcasting-section .slot-icons button'));
        const speso = (await voceDellaDedizione()).slot;
        expect([...speso].sort()).toEqual(['0/1', '1/1', '1/1']);
        for (const nome of ['Sorcerer', 'Wizard']) {
            await cambiaClasse(nome);
            expect((await voceDellaDedizione()).slot, nome).toEqual(speso);
        }
    });
});
