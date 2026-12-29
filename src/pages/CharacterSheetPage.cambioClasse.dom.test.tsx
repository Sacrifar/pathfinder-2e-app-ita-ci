// @vitest-environment happy-dom
/**
 * Un incantatore cambia classe dalla scheda vera: quello che non viene dalla classe (rituali, innati, incantesimi e punti focus dei talenti,
 * incantesimi degli oggetti, voce della Dedizione) resta com'era e una volta sola; quello della classe se ne va.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { migrateCharacter, type Character } from '../types/character';
import strega from '../../scripts/qa/fixtures/FL7-guerriero-strega-L6.json';
import { getSpellPrintData } from '../utils/printSpells';
import { buildPrintPage4 } from '../utils/printSpellPage';
import { getSummonSpellSources } from '../utils/summonSources';
import { hasSummonSpell } from '../utils/sheetTabs';
import { getEldritchShotOptions, getSelectedEldritchShot, spendEldritchShot } from '../utils/eldritchShotStrike';
import { getWeapons } from '../data';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { classe, incantesimo, personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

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

it('Colpo Mistico dello Stregone segue Evoluzione Arcana e lo slot speso dopo la ricarica', async () => {
    const id = incantesimo('Acid Arrow');
    const arco = getWeapons().find(w => w.name === 'Longbow')!;
    const noto = personaggio('Sorcerer', {
        level: 6, classSpecializationId: 'bloodline_imperial',
        feats: [talento('Eldritch Archer Dedication', 6)],
        equipment: [{ id: arco.id, name: arco.name, instanceId: 'arco', bulk: 2, wielded: { hands: 2 } }],
    }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id] } }));
    const evolution = { ...talento('Arcane Evolution', 4), choiceMap: { dailySpell: id } };
    await apriScheda(prepareCharacterUpdate({ ...noto, feats: [...noto.feats, evolution] }));
    const gradi = () => tutti('.eldritch-shot-select option').map(o => (o as HTMLOptionElement).value)
        .filter(key => key.startsWith(`main|${id}@`));
    expect(gradi()).toEqual([`main|${id}@2`, `main|${id}@3`]);
    await scrivi(uno<HTMLSelectElement>('.eldritch-shot-select'), `main|${id}@3`);
    await riapri();
    expect(uno<HTMLSelectElement>('.eldritch-shot-select').value).toBe(`main|${id}@3`);
    await scheda('spells');
    const max = salvato().spellcasting!.spellSlots[3].max;
    for (let i = 0; i < max; i++) await premi('.spell-cast-btn', conTesto('#spell-rank-rows-3 .spell-row', 'Freccia Acida'));
    await scheda('weapons');
    expect(gradi()).toEqual([`main|${id}@2`]);
    expect(uno<HTMLSelectElement>('.eldritch-shot-select').value).toBe('');
});

describe('Dedizione preparata nel blocco principale', () => {
    const stampa = () => getSpellPrintData(salvato()).entries[0].ranks;
    const pagina = () => {
        const righe = buildPrintPage4(salvato(), 'it')!.columns.columns.flat();
        return righe.slice(righe.findIndex(r => r.kind === 'rank'));
    };
    const righe = (grado: number) => tutti(`#spell-rank-rows-${grado} .spell-row`).map(nome);

    it('FL7 già salvata occupa il posto al 1° anche dopo la ricarica', async () => {
        await apriScheda(migrateCharacter(strega));
        await riapri();
        await voceDellaDedizione();
        expect.soft(righe(1)).toEqual(['Legame con lo Spirito']);
        expect(pagina().slice(0, 3)).toMatchObject([
            { kind: 'rank', rank: 1, known: '1/1' }, { kind: 'spell', name: 'Legame con lo Spirito' }, { kind: 'rank', rank: 2 },
        ]);
    });

    for (const dedica of ['Cleric', 'Druid', 'Wizard', 'Witch']) {
        it(`${dedica} mantiene il 2° tra classi, livelli e ricarica, lo spende e permette di rimuovere la scelta`, async () => {
            const animale = dedica === 'Druid' || dedica === 'Wizard';
            const id = incantesimo(animale ? 'Summon Animal' : 'Summon Undead');
            const nomeIt = animale ? 'Evoca Animale' : 'Evoca Non Morto';
            await apriScheda(personaggio('Sorcerer', {
                level: 8, feats: [talento(`${dedica} Dedication`, 2), talento(`Basic ${dedica} Spellcasting`, 4)],
            }, c => ({ ...c, spellcasting: {
                ...c.spellcasting!, archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [id] },
            } })));
            await voceDellaDedizione();
            const grado = () => uno<HTMLSelectElement>('.spell-rank-select', conTesto('.archetype-spellcasting-section .spell-row', nomeIt));
            await scrivi(grado(), '2');
            await cambiaClasse('Fighter');
            await voceDellaDedizione();
            const verifica = () => {
                expect.soft([1, 2, 3].map(righe)).toEqual([['Non selezionato'], [nomeIt], ['Non selezionato']]);
                expect.soft(pagina().slice(0, 6)).toMatchObject([
                    { kind: 'rank', rank: 1, known: '0/1' }, { kind: 'blank' },
                    { kind: 'rank', rank: 2, known: '1/1' }, { kind: 'spell', name: nomeIt, heightenedFrom: 1 },
                    { kind: 'rank', rank: 3, known: '0/1' }, { kind: 'blank' },
                ]);
                expect.soft(tutti('.spell-row-signature input, .signature-icon')).toHaveLength(0);
                expect.soft(tutti('#spell-rank-rows-2 .spell-summon-btn')).toHaveLength(1);
                expect.soft(hasSummonSpell(salvato())).toBe(true);
                expect.soft(getSummonSpellSources(salvato()).map(s => s.ranks)).toEqual([[2]]);
            };
            verifica();
            for (let i = 0; i < 5; i++) await premi('.level-controls .level-btn');
            expect(salvato().level).toBe(3);
            expect(stampa()).toEqual([]);
            expect(slot()).toEqual([]);
            expect(getSummonSpellSources(salvato())).toEqual([]);
            await riapri();
            for (let i = 0; i < 5; i++) await premi('[data-testid="level-up"]');
            await voceDellaDedizione();
            verifica();
            await premi('#spell-rank-rows-2 .spell-summon-btn');
            expect(tutti<HTMLSelectElement>('.summon-picker-field select').map(s => s.value)).toContain('2');
            await premi('.summon-picker-modal .modal-close');
            await premi('.spell-cast-btn', conTesto('.spell-row', nomeIt));
            expect.soft(slot()).toEqual(['1/1', '0/1', '1/1']);
            expect.soft(stampa().map(r => r.slotsUsed)).toEqual([0, 1, 0]);
            expect(getSummonSpellSources(salvato())).toEqual([]);
            await cambiaClasse('Sorcerer');
            await riapri();
            expect.soft((await voceDellaDedizione()).slot).toEqual(['1/1', '0/1', '1/1']);
            expect(grado().value).toBe('2');
            await cambiaClasse('Fighter');
            await voceDellaDedizione();
            await premi('.spell-remove-btn', conTesto('.spell-row', nomeIt));
            await riapri();
            expect((await voceDellaDedizione()).nomi).toEqual([]);
            expect(salvato().spellcasting?.spellRanks?.[id]).toBeUndefined();
            expect(stampa().map(r => r.knownCount)).toEqual([0, 0, 0]);
        });
    }

    for (const dedica of ['Cleric', 'Bard', 'Sorcerer']) {
        it(`${dedica} su Guerriero applica distintivi e versioni solo se spontaneo`, async () => {
            const id = incantesimo('Fear');
            await apriScheda(personaggio('Fighter', {
                level: 8, feats: [talento(`${dedica} Dedication`, 2), talento(`Basic ${dedica} Spellcasting`, 4)],
            }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id], spellRanks: { [id]: 2 },
                signatureSpells: [id], heightenedSpells: [{ spellId: id, heightenedLevel: 3 }] } })));
            await voceDellaDedizione();
            const spontaneo = dedica !== 'Cleric';
            expect.soft(tutti('.signature-icon')).toHaveLength(spontaneo ? 3 : 0);
            expect.soft(stampa().flatMap(r => r.spells.map(s => [r.rank, s.signature])))
                .toEqual(spontaneo ? [[1, true], [2, true], [3, true]] : [[2, false]]);
            expect(stampa().map(r => r.knownCount)).toEqual([0, 1, spontaneo ? 1 : 0]);
        });
    }

    it('le vecchie preparazioni esplicite restano disponibili anche con un trucchetto noto', () => {
        const id = incantesimo('Acid Arrow');
        const pg = personaggio('Fighter', {
            level: 8, feats: [talento('Wizard Dedication', 2), talento('Basic Wizard Spellcasting', 4), talento('Eldritch Archer Dedication', 8)],
        }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [incantesimo('Light')],
            preparedSlots: { 1: [{ spellId: incantesimo('Summon Animal') }], 2: [{ spellId: id }] } } }));
        expect.soft(getSummonSpellSources(pg).map(s => s.ranks)).toEqual([[1]]);
        expect(getEldritchShotOptions(pg).map(o => o.key)).toEqual([`main|${id}@2`]);
    });

    it('Colpo Mistico offre e spende solo il 3° della Dedizione da mago', async () => {
        const id = incantesimo('Acid Arrow');
        const arco = getWeapons().find(w => w.name === 'Longbow')!;
        await apriScheda(personaggio('Fighter', {
            level: 8, feats: [talento('Wizard Dedication', 2), talento('Basic Wizard Spellcasting', 4), talento('Eldritch Archer Dedication', 8)],
            equipment: [{ id: arco.id, name: arco.name, instanceId: 'arco', bulk: 2, wielded: { hands: 2 } }],
        }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id], spellRanks: { [id]: 3 } } })));
        const chiave = `main|${id}@3`;
        expect(tutti<HTMLOptionElement>('.eldritch-shot-select option').map(o => o.value).filter(k => k.includes(id))).toEqual([chiave]);
        await scrivi(uno<HTMLSelectElement>('.eldritch-shot-select'), chiave);
        await riapri();
        expect(getSelectedEldritchShot(salvato())?.parts[0]?.formula).toBe('3d8');
        const dopo = spendEldritchShot(salvato());
        expect(getSpellPrintData(dopo).entries[0].ranks.map(r => r.slotsUsed)).toEqual([0, 0, 1]);
        expect(getSelectedEldritchShot(dopo)).toBeUndefined();
    });
});

describe('Dedizione da bardo', () => {
    const bardo = () => ({ level: 8, feats: [talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4)] });
    const libro = () => [incantesimo('Daze'), incantesimo('Soothe')];

    it('Evoca Non Morto distintivo imparato al 2° si lancia anche al 1° senza occupare il posto', async () => {
        const id = incantesimo('Summon Undead');
        await apriScheda(personaggio('Wizard', bardo(), c => ({ ...c, spellcasting: {
            ...c.spellcasting!, archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [id] },
        } })));
        await voceDellaDedizione();
        await scrivi(uno<HTMLSelectElement>('.spell-rank-select', conTesto('.spell-row', 'Evoca Non Morto')), '2');
        await cambiaClasse('Fighter');
        await voceDellaDedizione();
        const gruppo = (n: number) => uno(`#spell-rank-rows-${n}`);
        const spunta = () => premi(`[data-testid="signature-${id}"]`, gruppo(2));
        await spunta();
        await riapri();
        await voceDellaDedizione();
        expect([1, 2, 3].map(n => nomi(gruppo(n)))).toEqual(Array(3).fill(['Evoca Non Morto']));
        expect([1, 2, 3].map(n => tutti('.placeholder', gruppo(n)).length)).toEqual([1, 0, 1]);
        expect([1, 2, 3].map(n => tutti('.spell-remove-btn', gruppo(n)).length)).toEqual([0, 1, 0]);
        await premi('.spell-cast-btn', gruppo(1));
        expect(slot()).toEqual(['0/1', '1/1', '1/1']);
        await cambiaClasse('Wizard');
        expect((await voceDellaDedizione()).nomi).toEqual(['Evoca Non Morto']);
        await cambiaClasse('Fighter');
        await voceDellaDedizione();
        await spunta();
        expect([1, 2, 3].map(n => nomi(gruppo(n)))).toEqual([[], ['Evoca Non Morto'], []]);
        expect(salvato().spellcasting?.spellRanks).toEqual({ [id]: 2 });
    });

    it('la sola versione appresa al 2° si può rendere distintiva e togliere separatamente', async () => {
        const spellId = incantesimo('Soothe');
        await apriScheda(personaggio('Fighter', bardo(), c => ({ ...c, spellcasting: {
            ...c.spellcasting!, knownSpells: [], heightenedSpells: [{ spellId, heightenedLevel: 2 }],
        } })));
        await voceDellaDedizione();
        const spunta = () => premi(`#spell-rank-rows-2 [data-testid="signature-${spellId}"]`);
        expect(nomi()).toEqual(['Lenire']);
        await spunta();
        await riapri();
        await voceDellaDedizione();
        expect(nomi()).toEqual(['Lenire', 'Lenire', 'Lenire']);
        await spunta();
        expect(nomi()).toEqual(['Lenire']);
        await premi('#spell-rank-rows-2 .spell-remove-btn');
        expect(nomi()).toEqual([]);
    });

    it('Lenire al 2° resta al 2° da mago a guerriero e ritorno', async () => {
        await apriScheda(personaggio('Wizard', bardo(), c => ({ ...c, spellcasting: {
            ...c.spellcasting!, archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: libro() },
        } })));
        const grado = () => uno<HTMLSelectElement>('.spell-rank-select', conTesto('.spell-row', 'Lenire'));
        await voceDellaDedizione();
        await scrivi(grado(), '2');
        await riapri();
        await voceDellaDedizione();
        expect(grado().value).toBe('2');
        await cambiaClasse('Fighter');
        await riapri();
        await voceDellaDedizione();
        expect.soft(nomi(uno('#spell-rank-rows-1'))).not.toContain('Lenire');
        expect.soft(nomi(uno('#spell-rank-rows-2'))).toEqual(['Lenire']);
        await premi('.spell-cast-btn', conTesto('.spell-row', 'Lenire'));
        expect.soft(slot()).toEqual(['1/1', '0/1', '1/1']);
        await cambiaClasse('Wizard');
        await riapri();
        expect((await voceDellaDedizione()).nomi).toEqual(['Frastornare', 'Lenire']);
        expect.soft(grado().value).toBe('2');
        expect(salvato().spellcasting!.archetypeEntry?.spellRanks).toEqual({ [incantesimo('Soothe')]: 2 });
    });

    it('eliminare Lenire dal blocco principale toglie anche grado e distintivo alla voce del bardo', async () => {
        const spellId = incantesimo('Soothe');
        await apriScheda(personaggio('Fighter', bardo(), c => ({ ...c, spellcasting: {
            ...c.spellcasting!, knownSpells: libro(), signatureSpells: [spellId], spellRanks: { [spellId]: 2 },
        } })));
        await voceDellaDedizione();
        await premi('.spell-remove-btn', conTesto('.spell-row', 'Lenire', uno('#spell-rank-rows-2')));
        await cambiaClasse('Wizard');
        await riapri();
        expect((await voceDellaDedizione()).nomi).toEqual(['Frastornare']);
        const voce = salvato().spellcasting!.archetypeEntry!;
        expect(voce.spellRanks?.[spellId]).toBeUndefined();
        expect(voce.signatureSpells ?? []).toEqual([]);
    });

    it('distintivo e versione appresa seguono il bardo da guerriero a barbaro, mago e guerriero', async () => {
        const signatureSpells = [incantesimo('Soothe')];
        const heightenedSpells = [{ spellId: incantesimo('Fear'), heightenedLevel: 3 }];
        await apriScheda(personaggio('Fighter', bardo(), c => ({ ...c, spellcasting: {
            ...c.spellcasting!, knownSpells: [...libro(), incantesimo('Fear')], signatureSpells, heightenedSpells,
        } })));
        for (const nome of ['Barbarian', 'Wizard', 'Fighter', 'Barbarian']) {
            await cambiaClasse(nome);
            await riapri();
            await voceDellaDedizione();
            const sc = salvato().spellcasting!;
            if (nome === 'Wizard') {
                expect.soft(sc.signatureSpells ?? []).toEqual([]);
                expect.soft(sc.heightenedSpells ?? []).toEqual([]);
                expect.soft(sc.archetypeEntry).toMatchObject({ signatureSpells, heightenedSpells });
            } else {
                expect.soft(uno<HTMLInputElement>('[data-testid="signature-' + signatureSpells[0] + '"]').checked, nome).toBe(true);
                expect.soft(nomi(uno('#spell-rank-rows-3')), nome).toContain('Paura');
                expect.soft(sc, nome).toMatchObject({ signatureSpells, heightenedSpells });
            }
        }
    });
});

describe('Dedizione da chierico', () => {
    it('vecchio C1, il libro misto resta al mago fino al cambio di classe e poi raggiunge il chierico una sola volta', async () => {
        const pg = magoChierico();
        const misto = [incantesimo('Guidance'), incantesimo('Heal')];
        await apriScheda({ ...pg, spellcasting: { ...pg.spellcasting!, archetypeCasting: 'Cleric Archetype',
            tradition: 'divine', knownSpells: misto } });
        await riapri();
        expect(salvato().spellcasting!.knownSpells).toEqual(misto);
        expect((await voceDellaDedizione()).nomi).toEqual(['Guida', 'Benedizione']);
        await cambiaClasse('Sorcerer');
        await riapri();
        expect((await voceDellaDedizione()).nomi).toEqual(['Guida', 'Benedizione', 'Guarire']);
        expect(salvato().spellcasting!.knownSpells).not.toContain(incantesimo('Heal'));
    });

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

it('Benedizione lanciata dal guerriero resta spesa nella Dedizione da chierico del mago', async () => {
    const spellId = incantesimo('Bless');
    await apriScheda(personaggio('Fighter', {
        level: 8, feats: [talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4)],
    }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [spellId] } })));
    expect((await voceDellaDedizione()).slot).toEqual(['1/1', '1/1', '1/1']);
    expect.soft(tutti('#spell-rank-rows-1 .placeholder')).toHaveLength(0);
    expect.soft(getSpellPrintData(salvato()).entries[0].ranks[0]).toMatchObject({ knownCount: 1, knownLimit: 1 });
    await premi('.spell-cast-btn', conTesto('#spell-rank-rows-1 .spell-row', 'Benedizione'));
    const speso = ['0/1', '1/1', '1/1'];
    expect(slot()).toEqual(speso);
    await cambiaClasse('Wizard');
    for (const ricaricata of [false, true]) {
        if (ricaricata) await riapri();
        expect(await voceDellaDedizione()).toMatchObject({ nomi: ['Benedizione'], slot: speso });
        expect(salvato().spellcasting?.archetypeEntry?.spellSlots[1]).toMatchObject({ max: 1, used: 1 });
    }
});

it('mago 2 → 1 → stregone 1 → 2: torna la voce del chierico con entrambi i trucchetti', async () => {
    const libro = [incantesimo('Guidance'), incantesimo('Light')];
    await apriScheda(personaggio('Wizard', { level: 2, feats: [talento('Cleric Dedication', 2)] },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: libro } } })));
    const atteso = { nomi: ['Guida', 'Luce'], slot: [] };
    expect(await voceDellaDedizione()).toMatchObject(atteso);
    await premi('.level-controls .level-btn');
    expect(salvato().level).toBe(1);
    expect(salvato().spellcasting?.archetypeEntry).toBeUndefined();
    await cambiaClasse('Sorcerer');
    expect(salvato().spellcasting?.archetypeEntry).toBeUndefined();
    await premi('[data-testid="level-up"]');
    expect(salvato().level).toBe(2);
    expect(await voceDellaDedizione()).toMatchObject(atteso);
    await riapri();
    expect(await voceDellaDedizione()).toMatchObject(atteso);
    expect(salvato().spellcasting?.archetypeEntry?.knownSpells).toEqual(libro);
});
