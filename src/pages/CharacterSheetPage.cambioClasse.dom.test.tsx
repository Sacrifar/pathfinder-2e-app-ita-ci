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
