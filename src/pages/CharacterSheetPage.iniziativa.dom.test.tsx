// @vitest-environment happy-dom
/**
 * L'iniziativa vista dalla scheda, nell'app intera: il riquadro dei turni (chi conduce e chi gioca) e il tiro del giocatore con i dadi dell'app,
 * con il dado fisico o sostituito da un talento. Il numero si controlla dove lo legge ognuno: sulla scheda e nella tabella di tutti.
 *
 * Attesi a mano. Valeros e' un guerriero di 1° livello: Percezione da esperto (4 + 1) e Saggezza +0, quindi +5; ogni d20 fa 11.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rete } from '../services/firestoreFintoTestUtils';
import { getInitiativeSubstitution } from '../utils/initiativeSubstitution';
import { clearArmedModifiers } from '../utils/optionalRollStore';
import type { Character } from '../types/character';
import { flushCharacterStorage, waitForCloudOps } from '../utils/characterStorage';
import { exportCharacterAsJSON, importCharacterFromJSON, prepareImportedCharacter } from '../utils/characterExport';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { getSessionTurn } from '../utils/sessionTurnStore';
import { assesta, chiudiPagina, conTesto, preparaPagina, premi, pulsante, riapri, salvato, scheda, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import { apreIlGiocatore, apreIlGm, CODICE, iniziativaAMano, ORCO, preparaTavolo, riga, siede, TAVOLO, tiraIniziativa } from './tavoloVeroTestUtils';

vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
// Senza scheda grafica i dadi 3D non partono e vale il tiro calcolato
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));

const testo = (nodo: Element | null) => (nodo?.textContent ?? '').replace(/\s+/g, ' ').trim();
const apreRiquadro = () => premi('.sheet-initiative-toggle-btn');
/** I turni come si leggono nel riquadro aperto: «>» davanti a chi tocca. */
const turni = () => tutti('.sheet-initiative ol > li').map(li => {
    const nome = uno('.sheet-initiative-name', li);
    return `${li.getAttribute('aria-current') === 'step' ? '> ' : ''}${testo(nome.querySelector('strong'))} ${/:\s*(-?\d+)/.exec(testo(nome))?.[1]}`;
});
const round = () => testo(uno('.sheet-initiative-round-pill'));
const rigaDi = (nome: string) => conTesto('.sheet-initiative ol > li', nome);
const tavolo = () => { const { currentTurn, round: r } = rete.leggi(TAVOLO)!; return [currentTurn, r]; };

const mostro = { id: 'm1', name: 'Orco', total: 17, isMonster: true, dex: 1, order: 1, monsterId: ORCO.id };
const inizio = { currentTurn: 'kyra', round: 1, manualPlayerInitiatives: { io: 12, kyra: 20 }, monsters: [mostro] };

beforeEach(() => {
    preparaPagina();
    clearArmedModifiers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
});
afterEach(async () => { clearArmedModifiers(); await chiudiPagina(); });

describe('il riquadro dei turni', () => {
    beforeEach(() => {
        preparaTavolo(inizio);
        siede('io', 'Valeros');
        siede('kyra', 'Kyra');
    });

    it('«Passa al successivo» scende di una riga per volta, e solo dopo l\'ultima comincia il round nuovo', async () => {
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        expect([round(), turni()]).toEqual(['Round 1', ['> Kyra 20', 'Orco 17', 'Valeros 12']]);
        await premi(uno('.sheet-initiative-next-btn'));
        expect([round(), turni()]).toEqual(['Round 1', ['Kyra 20', '> Orco 17', 'Valeros 12']]);
        await premi(uno('.sheet-initiative-pass-turn-btn'));
        expect([round(), turni()]).toEqual(['Round 1', ['Kyra 20', 'Orco 17', '> Valeros 12']]);
        await premi(uno('.sheet-initiative-next-btn'));
        expect([round(), turni()]).toEqual(['Round 2', ['> Kyra 20', 'Orco 17', 'Valeros 12']]);
        expect(tavolo()).toEqual(['kyra', 2]);
    });

    it('una riga spostata a mano cambia chi tocca dopo, per tutti, finche\' non si ripristina l\'ordine', async () => {
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        await premi(uno('[aria-label="Sposta su nell\'iniziativa"]', rigaDi('Valeros')));
        expect(turni()).toEqual(['> Kyra 20', 'Valeros 12', 'Orco 17']);
        await premi(uno('.sheet-initiative-next-btn'));
        expect(tavolo()).toEqual(['io', 1]);
        await apreIlGiocatore('kyra', 'Kyra', '/sheet/pg-kyra');
        await apreRiquadro();
        expect(turni()).toEqual(['Kyra 20', '> Valeros 12', 'Orco 17']);
        await premi(pulsante('Ripristina ordine automatico'));
        expect(turni()).toEqual(['Kyra 20', 'Orco 17', '> Valeros 12']);
    });

    it('i pulsanti del round e «Dai il turno» cambiano solo quello che dicono; sotto il primo round non si scende', async () => {
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        expect(uno<HTMLButtonElement>('[title="Round precedente"]').disabled).toBe(true);
        await premi(uno('[title="Prossimo round"]'));
        await premi(uno('[title="Prossimo round"]'));
        expect(tavolo()).toEqual(['kyra', 3]);
        await premi(uno('[aria-label="Dai il turno a questo combattente"]', rigaDi('Valeros')));
        expect(tavolo()).toEqual(['io', 3]);
        await premi(uno('[title="Round precedente"]'));
        expect([round(), turni()]).toEqual(['Round 2', ['Kyra 20', 'Orco 17', '> Valeros 12']]);
    });

    it('la ricarica di un mostro scala quando tocca a lui, una volta per round', async () => {
        const attesa = () => (rete.leggi(`${TAVOLO}/gmState/monsterStats`) as { stats: Record<string, { cooldowns: Record<string, { left: number }> }> }).stats.m1.cooldowns.Soffio.left;
        rete.scrivi(`${TAVOLO}/gmState/monsterStats`, { stats: { m1: { cooldowns: { Soffio: { left: 3, tickedRound: 1, used: 1 } } } } });
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        const passa = () => premi(uno('.sheet-initiative-next-btn'));
        // Usato in questo round: il primo turno che conta e' quello del prossimo
        await passa();
        expect([tavolo(), attesa()]).toEqual([['m1', 1], 3]);
        await passa();
        await passa();
        expect([tavolo(), attesa()]).toEqual([['kyra', 2], 3]);
        await passa();
        expect([tavolo(), attesa()]).toEqual([['m1', 2], 2]);
        // Il GM torna su Kyra e di nuovo sull'orco nello stesso round
        await premi(uno('[aria-label="Dai il turno a questo combattente"]', rigaDi('Kyra')));
        await passa();
        expect([tavolo(), attesa()]).toEqual([['m1', 2], 2]);
    });

    it('«Svuota iniziativa» ricarica una volta le risorse Per incontro sulla scheda del giocatore', async () => {
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io', { customResources: [
            { id: 'lotta', name: 'Lotta', frequency: 'per-encounter', current: 0, max: 3 },
            { id: 'giorno', name: 'Giorno', frequency: 'daily', current: 0, max: 2 },
        ] });
        const aggiorna = async (campi: object) => {
            await act(async () => { rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), ...campi }); });
            await assesta();
        };
        await premi(pulsante('+Bonus'));
        await premi(conTesto('.buff-preset-card', 'Benedizione'));
        await scheda('resources');
        const valori = () => tutti('.resource-value').map(testo);
        await aggiorna({ currentTurn: 'io' });
        expect(valori()).toEqual(['0 / 3', '0 / 2']);
        expect(tutti('.active-effect-card.buff')).toHaveLength(1);
        await aggiorna({ currentTurn: '', round: 1, monsters: [], manualPlayerInitiatives: {}, initiativeClearedAt: 1000 });
        expect(tutti('.active-effect-card.buff')).toHaveLength(0);
        expect(valori()).toEqual(['3 / 3', '0 / 2']);
        await premi('.resource-btn');
        await aggiorna({ initiativeClearedAt: 1000, initiativeClearedAtServerFor: 1000 });
        expect(valori()).toEqual(['2 / 3', '0 / 2']);
        expect(salvato('pg-io').customResources.map(r => r.current)).toEqual([2, 0]);
    });

    const svuota = async (initiativeClearedAt: number) => {
        await act(async () => { rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), currentTurn: '', round: 1, initiativeClearedAt }); });
        await assesta();
    };
    const lotta = (current: number): Character['customResources'] => [
        { id: 'lotta', name: 'Lotta', frequency: 'per-encounter', current, max: 3 },
    ];
    const apriRisorse = async (extra: Partial<Character>) => {
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io', extra);
        await scheda('resources');
    };
    const usi = () => testo(uno('.resource-value'));
    const segno = { sessionCode: CODICE, initiativeClearedAt: 2000 };

    const turno = async (currentTurn: string, initiativeClearedAt?: number, round?: number) => {
        await act(async () => {
            rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), currentTurn, ...(initiativeClearedAt && { initiativeClearedAt }), ...(round && { round }) });
            await vi.advanceTimersByTimeAsync(0);
        });
    };

    it('dal vivo anche con orologio indietro di 10 s ricarica subito e segue il turno senza leggere il cloud', async () => {
        await apriRisorse({ customResources: lotta(0), conditions: [{ id: 'frightened', value: 3 }] });
        const sync = vi.spyOn(await import('../services/firebaseSync'), 'syncCharactersThrottled').mockImplementation(() => new Promise(() => {}));
        vi.useFakeTimers();
        try {
            await turno('', Date.now());
            expect.soft(usi()).toBe('3 / 3');
            act(() => uno('.resource-btn').click());
            await turno('', Date.now() - 10_000);
            expect.soft(usi()).toBe('3 / 3');
            await turno('io');
            expect.soft(getSessionTurn()?.currentTurn).toBe('io');
            await turno('kyra');
            expect.soft(salvato('pg-io').conditions[0].value).toBe(2);
            expect(sync).not.toHaveBeenCalled();
        } finally { vi.useRealTimers(); }
    });

    it.each([
        ['dal vivo', 10_000, 4],
        ['al risveglio', 10_001, 5],
    ] as const)('%s, se il PC ha già applicato Svuota, all’inizio turno ricevuto dopo %i ms restano %i round', async (_, ritardo, rimasti) => {
        await apriRisorse({ customResources: lotta(1), lastInitiativeClear: segno, rageTempHpLock: { roundsRemaining: 5 } });
        vi.useFakeTimers({ now: segno.initiativeClearedAt + ritardo });
        try {
            await turno('io', segno.initiativeClearedAt);
            expect(usi()).toBe('1 / 3');
            expect(getSessionTurn()?.currentTurn).toBe('io');
            expect(salvato('pg-io').rageTempHpLock?.roundsRemaining).toBe(rimasti);
        } finally { vi.useRealTimers(); }
    });

    it.each([
        ['dal vivo', 10_000, 2],
        ['al risveglio', 10_001, 3],
    ] as const)('%s, se il PC ha già applicato Svuota, il passaggio a Kyra dopo %i ms lascia Spaventato %i', async (_, ritardo, valore) => {
        preparaTavolo({ ...inizio, currentTurn: 'io', initiativeClearedAt: 3000 });
        await apriRisorse({ customResources: lotta(1), lastInitiativeClear: segno, conditions: [{ id: 'frightened', value: 3 }] });
        vi.useFakeTimers({ now: segno.initiativeClearedAt + ritardo });
        try {
            await turno('kyra', segno.initiativeClearedAt);
            expect(usi()).toBe('1 / 3');
            expect(getSessionTurn()?.currentTurn).toBe('kyra');
            expect(salvato('pg-io').conditions[0].value).toBe(valore);
        } finally { vi.useRealTimers(); }
    });

    const percorsoPG = 'users/io/characters/pg-io';
    const salvaNelCloud = async () => {
        flushCharacterStorage();
        await waitForCloudOps();
        return rete.leggi(percorsoPG)!;
    };
    const risvegliaTelefono = async (vecchia: Character, turnoSospeso: string) => {
        const pc = await salvaNelCloud();
        const tavoloPC = rete.leggi(TAVOLO)!;
        // Il telefono era già aperto sulla vecchia scheda e vede solo l'ultimo stato del tavolo.
        vi.useRealTimers();
        preparaTavolo({ ...inizio, currentTurn: turnoSospeso });
        rete.togli(percorsoPG);
        await apriRisorse(vecchia);
        expect(salvato('pg-io').lastInitiativeClear).toBeUndefined();
        vi.useFakeTimers({ now: Number(tavoloPC.initiativeClearedAt) + 30_000 });
        await act(async () => {
            rete.scrivi(percorsoPG, pc);
            rete.scrivi(TAVOLO, tavoloPC);
            await vi.advanceTimersByTimeAsync(1);
        });
        expect(salvato('pg-io').lastInitiativeClear).toEqual({ sessionCode: CODICE, initiativeClearedAt: tavoloPC.initiativeClearedAt });
        expect(getSessionTurn()).toMatchObject({ currentTurn: tavoloPC.currentTurn, round: tavoloPC.round });
    };

    it('al risveglio su Kyra dopo Svuota, Spaventato cala solo alla prossima fine turno di Valeros', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'io' });
        await apriRisorse({ conditions: [{ id: 'frightened', value: 3 }] });
        const vecchia = salvato('pg-io');
        const verifica = async (valore: number) => {
            expect.soft(testo(uno('.condition-value-control span'))).toBe(String(valore));
            expect.soft((await salvaNelCloud()).conditions).toMatchObject([{ id: 'frightened', value: valore }]);
        };
        vi.useFakeTimers();
        try {
            await turno('', Date.now());
            await turno('kyra');
            await verifica(3);
            await risvegliaTelefono(vecchia, 'io');
            await verifica(3);
            await turno('io');
            await turno('kyra', undefined, 2);
            await verifica(2);
        } finally { vi.useRealTimers(); }
    });

    it('al risveglio sul secondo turno di Valeros dopo Svuota, il bonus resta a 99 round e passa a 98 al terzo', async () => {
        await apriRisorse({ buffs: [{ id: 'difesa', name: 'Difesa', type: 'status', selector: 'ac', bonus: 1, duration: 100, initialDuration: 100 }] });
        const vecchia = salvato('pg-io');
        const verifica = async (rimasti: number) => {
            expect.soft(testo(uno('.active-effect-card.buff .duration-control span'))).toBe(`${rimasti} round`);
            expect.soft((await salvaNelCloud()).buffs).toContainEqual(expect.objectContaining({ id: 'difesa', duration: rimasti }));
        };
        vi.useFakeTimers();
        try {
            await turno('', Date.now());
            await turno('kyra');
            await turno('io');
            await turno('kyra', undefined, 2);
            await turno('io');
            await verifica(99);
            await risvegliaTelefono(vecchia, 'kyra');
            await verifica(99);
            await turno('kyra', undefined, 3);
            await turno('io');
            await verifica(98);
        } finally { vi.useRealTimers(); }
    });

    it.each(['', 'kyra'])('al risveglio con turno «%s», il round 1 già contato prima di dormire non blocca il primo turno nuovo', async corrente => {
        await apriRisorse({
            conditions: [{ id: 'frightened', value: 3 }],
            buffs: [{ id: 'difesa', name: 'Difesa', type: 'status', selector: 'ac', bonus: 1, duration: 100, initialDuration: 100 }],
        });
        const verifica = async (spaventato: number, durata: number) => {
            expect.soft(testo(uno('.condition-value-control span'))).toBe(String(spaventato));
            expect.soft(testo(uno('.active-effect-card.buff .duration-control span'))).toBe(`${durata} round`);
            const cloud = await salvaNelCloud();
            expect.soft(cloud.conditions).toMatchObject([{ id: 'frightened', value: spaventato }]);
            expect.soft(cloud.buffs).toContainEqual(expect.objectContaining({ id: 'difesa', duration: durata }));
        };
        vi.useFakeTimers();
        try {
            await turno('io');
            await turno('kyra', undefined, 2);
            await verifica(2, 100);
            // Mentre il telefono dorme il PC salva lo svuotamento e si chiude.
            const initiativeClearedAt = Date.now() + 1000;
            const lastInitiativeClear = { sessionCode: CODICE, initiativeClearedAt };
            rete.scrivi(percorsoPG, { ...rete.leggi(percorsoPG), lastInitiativeClear, updatedAt: new Date(initiativeClearedAt).toISOString() });
            vi.setSystemTime(initiativeClearedAt + 30_000);
            await turno(corrente, initiativeClearedAt, 1);
            expect(salvato('pg-io').lastInitiativeClear).toEqual(lastInitiativeClear);
            await verifica(2, 100);
            await turno('io');
            await verifica(2, 99);
            await turno('kyra', undefined, 2);
            await verifica(1, 99);
        } finally { vi.useRealTimers(); }
    });

    it.each(['errore', 'silenzio'])('al risveglio, cloud in %s: entro 3 s chiude la Furia e applica i turni una volta', async guasto => {
        await apriRisorse({ customResources: lotta(0), conditions: [{ id: 'frightened', value: 3 }],
            activeRage: { roundsRemaining: 8, damageBonus: 2, tempHP: 7, acPenalty: 0 } });
        let rispondi!: () => void;
        const attesa = new Promise<void>(resolve => { rispondi = resolve; });
        const sync = vi.spyOn(await import('../services/firebaseSync'), 'syncCharactersThrottled').mockImplementation(async () => {
            if (guasto === 'errore') throw new Error('offline');
            await attesa;
            return { merged: [], uploaded: 0, downloaded: 0, removed: 0, rejected: [], rejectedIds: [], conflicts: [] };
        });
        vi.useFakeTimers();
        try {
            await turno('', Date.now() - 10_001);
            await turno('io');
            await turno('kyra');
            if (guasto === 'silenzio') {
                await act(() => vi.advanceTimersByTimeAsync(2999));
                expect(usi()).toBe('0 / 3');
                expect(salvato('pg-io').conditions[0].value).toBe(3);
                await act(() => vi.advanceTimersByTimeAsync(1));
            }
            expect.soft(usi()).toBe('3 / 3');
            expect.soft(salvato('pg-io').activeRage).toBeUndefined();
            expect.soft(salvato('pg-io').conditions[0].value).toBe(2);
            expect(sync).toHaveBeenCalledTimes(1);
            act(() => uno('.resource-btn').click());
            await act(async () => { rispondi(); });
            expect(usi()).toBe('2 / 3');
            expect(salvato('pg-io').conditions[0].value).toBe(2);
        } finally { vi.useRealTimers(); }
    });

    it('alla chiusura della scheda applica lo svuotamento in attesa prima di perdere la coda', async () => {
        await apriRisorse({ customResources: lotta(0) });
        vi.spyOn(await import('../services/firebaseSync'), 'syncCharactersThrottled').mockImplementationOnce(() => new Promise(() => {}));
        await svuota(2000);
        expect(usi()).toBe('0 / 3');
        await riapri();
        await scheda('resources');
        expect(usi()).toBe('3 / 3');
    });

    it('la scheda esportata dopo due spese ignora lo stesso svuotamento e quelli precedenti', async () => {
        await apriRisorse({ customResources: lotta(3) });
        await svuota(2000); // anche con tutte le risorse già piene
        await premi('.resource-btn');
        await premi('.resource-btn');
        const download = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:scheda');
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        exportCharacterAsJSON(salvato('pg-io'));
        const file = new File([download.mock.calls[0][0] as Blob], 'scheda.json');
        const copia = prepareStoredCharacter(prepareImportedCharacter(await importCharacterFromJSON(file)));
        expect(copia.id).not.toBe('pg-io');
        expect.soft(copia.lastInitiativeClear).toEqual(segno);
        preparaTavolo({ initiativeClearedAt: 500 });
        await apriRisorse({ ...copia, id: 'pg-io' });
        await svuota(2000);
        expect.soft(usi()).toBe('1 / 3');
        await svuota(1000);
        expect.soft(usi()).toBe('1 / 3');
        await svuota(3000);
        expect(usi()).toBe('3 / 3');
    });

    it('al risveglio il telefono riceve Svuota prima della scheda cloud con le due spese del PC', async () => {
        await apriRisorse({ customResources: lotta(0) });
        const vecchia = salvato('pg-io');
        await svuota(2000);
        await premi('.resource-btn');
        await premi('.resource-btn');
        flushCharacterStorage();
        await waitForCloudOps();
        const percorso = 'users/io/characters/pg-io';
        const pc = rete.leggi(percorso)!;
        expect(pc.customResources).toMatchObject([{ current: 1 }]);
        // Il telefono era già aperto sulla vecchia copia quando il PC ha salvato.
        preparaTavolo(inizio);
        rete.togli(percorso);
        await apriRisorse(vecchia);
        expect(usi()).toBe('0 / 3');
        rete.scrivi(percorso, pc);
        await svuota(2000);
        flushCharacterStorage();
        await waitForCloudOps();
        expect.soft(usi()).toBe('1 / 3');
        expect.soft(rete.leggi(percorso)?.customResources).toMatchObject([{ current: 1 }]);
        await svuota(3000);
        expect(usi()).toBe('3 / 3');
    });

    it('i turni arrivati mentre si attende il cloud seguono lo svuotamento in ordine', async () => {
        await apriRisorse({ customResources: lotta(0), conditions: [{ id: 'frightened', value: 2 }] });
        const sync = await import('../services/firebaseSync');
        const sincronizza = sync.syncCharactersThrottled;
        let riprendi!: () => void;
        const attesa = new Promise<void>(resolve => { riprendi = resolve; });
        vi.spyOn(sync, 'syncCharactersThrottled').mockImplementationOnce(async (...args) => {
            await attesa;
            return sincronizza(...args)!;
        });
        await svuota(2000);
        for (const currentTurn of ['io', 'kyra']) {
            await act(async () => { rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), currentTurn }); });
            await assesta();
        }
        expect(usi()).toBe('0 / 3');
        expect(salvato('pg-io').conditions[0].value).toBe(2);
        await act(async () => { riprendi(); });
        await assesta();
        expect(usi()).toBe('3 / 3');
        expect(salvato('pg-io').conditions[0].value).toBe(1);
        expect(salvato('pg-io').lastInitiativeClear).toEqual(segno);
    });

    it('lo svuotamento non ricrea il PG eliminato sul PC mentre il telefono era sospeso', async () => {
        await apriRisorse({ customResources: lotta(0) });
        const percorso = 'users/io/characters/pg-io';
        const deletedAt = new Date(Date.parse(salvato('pg-io').updatedAt!) + 1000).toISOString();
        rete.scrivi(percorso, { id: 'pg-io', deleted: true, deletedAt });
        await svuota(2000);
        flushCharacterStorage();
        await waitForCloudOps();
        expect(rete.leggi(percorso)?.deleted).toBe(true);
        expect(salvato('pg-io')).toBeUndefined();
    });

    it('uno svuotamento più vecchio vale in una sessione diversa, il primo stato fa solo da riferimento', async () => {
        preparaTavolo({ initiativeClearedAt: 500 });
        await apriRisorse({ customResources: lotta(0), lastInitiativeClear: { ...segno, sessionCode: 'ALTRO123' } });
        expect(usi()).toBe('0 / 3');
        await svuota(1000);
        expect(usi()).toBe('3 / 3');
        await premi('.resource-btn');
        await svuota(500);
        expect(usi()).toBe('2 / 3');
        expect(salvato('pg-io').lastInitiativeClear).toEqual({ sessionCode: CODICE, initiativeClearedAt: 1000 });
    });

    it('«Svuota iniziativa» chiede conferma; poi lo scontro riparte dal primo round senza mostri', async () => {
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        await premi(uno('.sheet-initiative-next-btn'));
        await premi(uno('[aria-label="Svuota iniziativa"]'));
        await premi(uno('.sheet-initiative [aria-label="Annulla"]'));
        expect(turni()).toEqual(['Kyra 20', '> Orco 17', 'Valeros 12']);
        await premi(uno('[aria-label="Svuota iniziativa"]'));
        await premi(uno('[aria-label="Conferma svuotamento"]'));
        expect([round(), turni().sort()]).toEqual(['Round 1', ['Kyra 0', 'Valeros 0']]);
    });

    it('dopo «Svuota iniziativa» non torna niente dello scontro di prima: ne\' i tiri dei giocatori ne\' l\'ordine a mano', async () => {
        // Senza characterId, come i tiri di una pagina non aggiornata: decide il nome del personaggio al tavolo
        const nomi = { io: 'Valeros', kyra: 'Kyra' };
        const tirato = (uid: keyof typeof nomi, total: number, timestamp: number) => rete.scrivi(`${TAVOLO}/rolls/tiro-${uid}-${total}`, {
            id: `tiro-${uid}-${total}`, uid, rollerName: uid, characterName: nomi[uid], perception: 5, visibility: 'public', kind: 'initiative', formula: '1d20+5', label: 'Iniziativa',
            total, modifier: 5, rolls: [{ sides: 20, count: 1, results: [total - 5], total: total - 5 }], timestamp,
        });
        preparaTavolo({ monsters: [mostro] });
        tirato('io', 12, Date.now() - 2000);
        tirato('kyra', 20, Date.now() - 1000);
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        await premi(uno('[aria-label="Sposta su nell\'iniziativa"]', rigaDi('Valeros')));
        expect(turni()).toEqual(['Kyra 20', 'Valeros 12', 'Orco 17']);
        await premi(uno('[aria-label="Svuota iniziativa"]'));
        await premi(uno('[aria-label="Conferma svuotamento"]'));
        expect(turni().sort()).toEqual(['Kyra 0', 'Valeros 0']);
        // Lo scontro nuovo si ordina con i suoi tiri
        await act(async () => { tirato('io', 21, Date.now() + 1000); tirato('kyra', 9, Date.now() + 2000); });
        await assesta();
        expect(turni()).toEqual(['Valeros 21', 'Kyra 9']);
    });

    it('il giocatore segue turno e round senza ricaricare, e non ha i comandi di chi conduce', async () => {
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
        // Chiuso, il riquadro dice round, a chi tocca, il suo totale e quanti sono
        expect(testo(uno('.sheet-initiative-toggle-btn'))).toBe('Round 1 · Kyra · 123');
        await apreRiquadro();
        expect(turni()).toEqual(['> Kyra 20', 'Orco 17', 'Valeros 12']);
        await act(async () => { rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), currentTurn: 'io', round: 2 }); });
        await assesta();
        expect([round(), turni()]).toEqual(['Round 2', ['Kyra 20', 'Orco 17', '> Valeros 12']]);
        expect(tutti('.sheet-initiative-next-btn, .sheet-initiative-pass-turn-btn, .sheet-initiative-turn-btn, .sheet-initiative [aria-label="Svuota iniziativa"]')).toEqual([]);
        expect(tutti('.sheet-initiative [title="Prossimo round"]')).toEqual([]);
    });
});

/** Quello che gli altri leggono dell'iniziativa di Valeros: [totale, modificatore, facce del d20]. */
const spediti = () => rete.raccolta(`${TAVOLO}/rolls`).map(({ dati }) => [dati.total, dati.modifier, (dati.rolls as { results: number[] }[]).flatMap(r => r.results)]);
const comando = () => uno('.initiative-display');
const mostrato = () => testo(uno('.initiative-value'));
const matita = () => uno<HTMLButtonElement>('.initiative-manual-icon-btn');
const tira = () => tiraIniziativa(comando);
const campi = () => tutti<HTMLInputElement>('.selection-modal input[type="number"]');
const talento = (featId: string, level = 1) => ({ featId, level, source: 'class' as const });
const siedeValeros = async (extra: Partial<Character> = {}) => {
    preparaTavolo({ monsters: [mostro] });
    siede('io', 'Valeros');
    await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io', extra);
};

describe('il tiro del giocatore', () => {
    it('dalla scheda: 11 + 5 = 16, lo stesso numero sulla scheda e nella tabella di tutti', async () => {
        await siedeValeros();
        expect(mostrato()).toBe('+5');
        await tira();
        expect(spediti()).toEqual([[16, 5, [11]]]);
        await apreRiquadro();
        expect(turni()).toEqual(['Orco 17', 'Valeros 16']);
        // Un secondo tiro corregge il primo: vale l'ultimo
        vi.mocked(Math.random).mockReturnValue(0.99);
        await tira();
        expect(turni()).toEqual(['Valeros 25', 'Orco 17']);
    });

    it('con il dado fisico: 14 diventa 19, parte una volta sola e nessun dado viene tirato', async () => {
        await siedeValeros();
        await premi(matita());
        await scrivi(campi()[0], '14');
        expect(campi()[1].value).toBe('19');
        await premi(pulsante('Invia iniziativa'));
        expect(spediti()).toEqual([[19, 5, [14]]]);
        expect(tutti('.selection-modal')).toEqual([]);
        await apreRiquadro();
        expect(turni()).toEqual(['Valeros 19', 'Orco 17']);
    });

    it('con il dado fisico si puo\' scrivere il totale; un d20 impossibile non parte', async () => {
        await siedeValeros();
        await premi(matita());
        for (const totale of ['5', '26', '']) {
            await scrivi(campi()[1], totale);
            expect(pulsante('Invia iniziativa').disabled).toBe(true);
            await act(async () => { campi()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
        }
        await assesta();
        expect(spediti()).toEqual([]);
        await scrivi(campi()[1], '25');
        expect(campi()[0].value).toBe('20');
        await premi(pulsante('Invia iniziativa'));
        expect(spediti()).toEqual([[25, 5, [20]]]);
    });

    // Iniziativa Incredibile: +2 di circostanza ai tiri di iniziativa. Spaventato 1: -1 di stato a tutte le prove. 5 + 2 - 1 = +6
    it.each([
        ['dado dell\'app', async () => { await tira(); }, [17, 6, [11]]],
        ['dado fisico', async () => { await premi(matita()); await scrivi(campi()[0], '11'); await premi(pulsante('Invia iniziativa')); }, [17, 6, [11]]],
    ])('i modificatori contano una volta sola: %s', async (_nome, gesto, atteso) => {
        await siedeValeros({ feats: [talento('incredible-initiative')], conditions: [{ id: 'frightened', value: 1 }] });
        expect(mostrato()).toBe('+6');
        await gesto();
        expect(spediti()).toEqual([atteso]);
        expect(mostrato()).toBe('+6');
    });
});

/** La scelta del talento nel pannello degli effetti situazionali. */
const sceglie = (valore: string) => {
    const tendina = tutti<HTMLSelectElement>('.situational-panel select').find(s => [...s.options].some(o => o.value === 'stabilize'));
    if (!tendina) throw new Error('La scelta del flusso temporale non c\'e\'');
    return scrivi(tendina, valore);
};

/** Dedizione da Cronosaltatore: «you don't roll initiative, and instead your initiative is equal to 10 + the modifier» (19 o 1 destabilizzando). */
describe('un talento al posto del dado', () => {
    const cronosaltatore = { level: 2, feats: [talento('chronoskimmer-dedication', 2)] };
    // Al 2° livello la Percezione e' +6
    it.each([['stabilize', 16], ['destabilize-success', 25], ['destabilize-failure', 7]])('%s: %i, senza d20, una volta sola', async (scelta, totale) => {
        await siedeValeros(cronosaltatore);
        await sceglie(scelta);
        expect(mostrato()).toBe(String(totale));
        // Il risultato e' fisso: non c'e' un dado fisico da scrivere
        expect(matita().disabled).toBe(true);
        await premi(comando());
        expect(spediti()).toEqual([[totale, 0, []]]);
        // La scelta era di quel tiro: il prossimo torna al dado, anche per la scheda salvata
        expect(mostrato()).toBe('+6');
        expect(getInitiativeSubstitution(salvato('pg-io'))).toBeUndefined();
        await tira();
        expect(spediti()[1]).toEqual([17, 6, [11]]);
    });

    it('il modificatore si aggiunge al risultato fisso una volta sola', async () => {
        await siedeValeros({ level: 2, feats: [...cronosaltatore.feats, talento('incredible-initiative')], conditions: [{ id: 'frightened', value: 1 }] });
        await sceglie('stabilize');
        // 10 + 6 + 2 - 1
        expect(mostrato()).toBe('17');
        await premi(comando());
        expect(spediti()).toEqual([[17, 0, []]]);
    });

    it('a pari merito con un avversario chi ha la dedizione va per primo', async () => {
        await siedeValeros(cronosaltatore);
        await tira();
        await apreRiquadro();
        // 11 + 6 = 17, come l'orco
        expect(turni()).toEqual(['Valeros 17', 'Orco 17']);
        expect(testoPagina()).toContain('Vince i pareggi');
    });

    // Pianificatore di Battaglie: «you can use the Warfare Lore result you previously rolled for your initiative roll»
    it('il piano di battaglia usa il risultato gia\' tirato, senza sommargli di nuovo niente', async () => {
        // Sopravvissuto di Breachill: addestrato in Conoscenza della Guerra
        await siedeValeros({ level: 2, backgroundId: 'OL58pki9nNu608hp', feats: [talento('qvLcZGsV0HP2O0CG', 2)], initiativeSkill: 'warfare-lore' });
        const spunta = (inizio: string) => premi(tutti('label').find(l => testo(l).startsWith(inizio))!.querySelector('input')!);
        await spunta('Usa il risultato preparato');
        await scrivi(uno<HTMLInputElement>('input[type="number"][step="1"]'), '23');
        // Vale solo se le informazioni sono ancora corrette: lo dice il giocatore
        await premi(comando());
        expect(spediti()).toEqual([]);
        await spunta('Battle Planner: ho preparato un piano');
        expect(mostrato()).toBe('23');
        expect(matita().disabled).toBe(true);
        await premi(comando());
        expect(spediti()).toEqual([[23, 0, []]]);
    });
});

describe('rimozione durante il turno', () => {
    beforeEach(() => {
        preparaTavolo({ ...inizio, currentTurn: 'm1' });
        siede('io', 'Valeros');
        siede('kyra', 'Kyra');
    });
    const togliOrco = async () => {
        await premi(uno('.gm-row-toggle', riga('Orco')));
        await premi(pulsante('Rimuovi: Orco'));
    };
    const passa = () => premi('.gm-next-turn-btn');

    it('dopo l’Orco tocca a Valeros anche passando dalla scheda', async () => {
        await apreIlGm();
        await togliOrco();
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        await premi('.sheet-initiative-next-btn');
        expect([round(), turni()]).toEqual(['Round 1', ['Kyra 20', '> Valeros 12']]);
        await premi('.sheet-initiative-next-btn');
        expect(tavolo()).toEqual(['kyra', 2]);
    });

    it('ultimo in ordine manuale, senza GM, il prossimo apre il secondo round', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
        await premi(uno('[aria-label="Sposta su nell\'iniziativa"]', riga('Valeros')));
        await togliOrco();
        await passa();
        expect(tavolo()).toEqual(['kyra', 2]);
    });

    it('tolto l’unico combattente non resta un turno fantasma', async () => {
        rete.togli(`${TAVOLO}/members/io`);
        rete.togli(`${TAVOLO}/members/kyra`);
        await apreIlGm();
        await togliOrco();
        expect(tavolo()).toEqual(['', 1]);
    });

    it('togliere un altro combattente lascia il turno a Kyra', async () => {
        preparaTavolo(inizio);
        await apreIlGm();
        await togliOrco();
        expect(tavolo()).toEqual(['kyra', 1]);
        await passa();
        expect(tavolo()).toEqual(['io', 1]);
    });

    it('disconnettere Valeros lo lascia di turno, rimuoverlo passa al successivo al prossimo clic', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'io', manualPlayerInitiatives: { io: 18, kyra: 20 } });
        await apreIlGiocatore('io', 'Valeros');
        await premi(pulsante('Disconnetti'));
        await apreIlGm();
        expect(tavolo()).toEqual(['io', 1]);
        await premi(pulsante('Rimuovi dalla sessione: Valeros'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        await passa();
        expect(tavolo()).toEqual(['m1', 1]);
    });
});

describe('passare il turno rimasto vuoto', () => {
    const goblin = { ...mostro, id: 'm2', name: 'Goblin', monsterId: 'goblin', total: 15 };
    beforeEach(() => {
        preparaTavolo({ ...inizio, currentTurn: 'm1' });
        siede('io', 'Valeros');
        siede('kyra', 'Kyra');
    });
    const togli = async (nome: string) => {
        await premi(uno('.gm-row-toggle', riga(nome)));
        await premi(pulsante(`Rimuovi: ${nome}`));
    };
    const passa = async (nome: string, numero: number) => {
        await premi('.gm-next-turn-btn');
        expect([testo(uno('.gm-round-number')), testo(uno('.gm-combatant-current .gm-combatant-name-line'))]).toEqual([String(numero), nome]);
    };

    it.each(['qui', 'altrove'])('Goblin rimosso %s e subito Orco prima che si aggiorni la tabella', async dove => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', monsters: [mostro, goblin] });
        await apreIlGm();
        for (const nome of ['Orco', 'Goblin']) await premi(uno('.gm-row-toggle', riga(nome)));
        act(() => {
            if (dove === 'qui') pulsante('Rimuovi: Goblin').click();
            else rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), monsters: [mostro] });
            pulsante('Rimuovi: Orco').click();
        });
        await assesta();
        expect(tutti('.gm-combatant-row')).toHaveLength(2);
        await passa('Valeros', 1);
    });

    it('senza GM il rinforzo a 14 entra prima di Valeros', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
        await togli('Orco');
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), 'Lupo');
        await scrivi(uno<HTMLInputElement>('input[placeholder="Iniziativa"]'), '14');
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
        await passa('Lupo', 1);
    });

    it('tolto l’ultimo, Valeros a 25 apre il round nuovo', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', monsters: [{ ...mostro, total: 5 }] });
        await apreIlGm();
        await togli('Orco');
        await iniziativaAMano('Valeros', 25);
        await passa('Valeros', 2);
    });

    it('tolto il primo, vale il nuovo ordine a mano', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', monsters: [{ ...mostro, total: 22 }] });
        await apreIlGm();
        await togli('Orco');
        await premi(uno('[aria-label="Sposta su nell\'iniziativa"]', riga('Valeros')));
        await passa('Valeros', 1);
    });

    it('una seconda rimozione lascia il posto a 17, Valeros salito a 25 apre il round nuovo', async () => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', monsters: [mostro, goblin] });
        await apreIlGm();
        await togli('Orco');
        await iniziativaAMano('Valeros', 25);
        await togli('Goblin');
        await passa('Valeros', 2);
    });

    it('il giocatore non può anticipare a mano il proprio turno durante la pausa', async () => {
        await apreIlGm();
        await togli('Orco');
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io', {
            activeEffects: [{ id: 'ricevuto', effectId: 'Gqy7K6FnbLtwGpud', roundsRemaining: 3, ownTurnEnded: true }],
        });
        const durata = () => salvato('pg-io').activeEffects?.find(e => e.id === 'ricevuto')?.roundsRemaining;
        expect(durata()).toBe(3);
        expect(tutti('.turn-controls button')).toHaveLength(0);
        await act(async () => { rete.scrivi(TAVOLO, { ...rete.leggi(TAVOLO), currentTurn: 'io' }); });
        await assesta();
        expect(durata()).toBe(2);
    });
});

describe('il posto del turno tolto', () => {
    const goblin = { ...mostro, id: 'm2', name: 'Goblin', monsterId: 'goblin', total: 15 };
    beforeEach(() => {
        preparaTavolo({ ...inizio, currentTurn: 'm1', monsters: [mostro, goblin] });
        siede('io', 'Valeros');
        siede('kyra', 'Kyra');
    });
    const togli = async (nome: string) => {
        await premi(uno('.gm-row-toggle', riga(nome)));
        await premi(pulsante(`Rimuovi: ${nome}`));
    };
    const sequenza = async (...attesi: string[]) => {
        const visti = [];
        for (const _ of attesi) {
            await premi('.gm-next-turn-btn');
            visti.push(testo(uno('.gm-combatant-current .gm-combatant-name-line')) + ' ' + testo(uno('.gm-round-number')));
        }
        expect(visti).toEqual(attesi);
    };
    it.each([25, 14, 17])('senza GM, rinforzo a %i dopo la rimozione', async totale => {
        preparaTavolo({ ...rete.leggi(TAVOLO), gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
        await togli('Orco');
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), 'Rinforzo');
        await scrivi(uno<HTMLInputElement>('input[placeholder="Iniziativa"]'), String(totale));
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
        expect(tutti('.gm-combatant-row')).toHaveLength(4);
        if (totale === 25) await sequenza('Goblin 1', 'Valeros 1', 'Rinforzo 2', 'Kyra 2');
        else if (totale === 14) await sequenza('Goblin 1', 'Rinforzo 1', 'Valeros 1');
        else await sequenza('Rinforzo 1', 'Goblin 1');
    });
    it('Valeros sale sopra il turno tolto', async () => {
        await apreIlGm();
        await togli('Orco');
        await iniziativaAMano('Valeros', 25);
        await sequenza('Goblin 1', 'Valeros 2', 'Kyra 2');
    });
    it('Kyra scende sotto Goblin e Valeros', async () => {
        await apreIlGm();
        await togli('Orco');
        await iniziativaAMano('Kyra', 10);
        await sequenza('Goblin 1', 'Valeros 1', 'Kyra 1');
    });
    it('Goblin tolto subito dopo Orco', async () => {
        await apreIlGm();
        await togli('Orco');
        await togli('Goblin');
        await sequenza('Valeros 1');
    });
    it('a parità col mostro il giocatore segue, il posto non espone i dati del GM', async () => {
        await apreIlGm();
        await togli('Orco');
        expect(tavolo()[0]).toEqual({ id: 'm1', total: 17, isMonster: true, dex: 1, order: 1, actedIds: ['kyra'] });
        await iniziativaAMano('Kyra', 17);
        await sequenza('Kyra 1', 'Goblin 1');
    });
    it('la rimozione aspetta il turno in coda, che si vede subito', async () => {
        preparaTavolo(inizio);
        await apreIlGm();
        rete.guasta('update', 'appeso');
        await premi('.gm-next-turn-btn');
        expect(testo(uno('.gm-combatant-current .gm-combatant-name-line'))).toBe('Orco');
        expect(tavolo()).toEqual(['kyra', 1]);
        await togli('Orco');
        rete.sblocca();
        await assesta();
        expect(tutti('.gm-combatant-current')).toHaveLength(0);
        expect(tavolo()[0]).not.toBe('m1');
        await sequenza('Valeros 1');
    });
    it('toglie subito la riga anche se la risposta tarda, senza offrire una seconda rimozione', async () => {
        await apreIlGm();
        rete.guasta('transazione', 'appeso');
        await togli('Orco');
        try {
            expect(tutti('.gm-combatant-row')).toHaveLength(3);
            expect(testoPagina()).not.toContain('Rimuovi: Orco');
        } finally { rete.sblocca(); await assesta(); }
        expect(tutti('.gm-combatant-row')).toHaveLength(3);
    });
    it('senza rete dichiarata la rimozione resta in attesa e si conferma al ritorno', async () => {
        await apreIlGm();
        const offline = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        rete.stacca();
        try {
            await togli('Orco');
            expect(testoPagina()).not.toContain('Operazione fallita');
            expect(tutti('.gm-combatant-row')).toHaveLength(3);
            expect(rete.leggi(TAVOLO)?.monsters).toHaveLength(2);
        } finally { offline.mockRestore(); rete.riattacca(); await assesta(); }
        expect(rete.leggi(TAVOLO)?.monsters).toHaveLength(1);
    });
    it('pubblica la fascia dei PF vecchi quando si toglie un altro mostro', async () => {
        preparaTavolo({ ...inizio, showMonsterHealth: true, monsters: [{ ...mostro, hp: { value: 30, max: 30 } }, { ...goblin, hp: { value: 3, max: 12 } }] });
        await apreIlGm();
        expect(rete.leggi(TAVOLO)?.monsters).toContainEqual({ ...goblin, hp: { value: 3, max: 12 } });
        await togli('Orco');
        await apreIlGiocatore('io', 'Valeros');
        expect.soft(testo(riga('Goblin'))).toContain('Quasi a terra');
        expect(rete.leggi(TAVOLO)?.monsters).toEqual([{ ...goblin, healthBand: 'critical' }]);
    });
    it('mantiene la fascia se l’Orco ha già ricevuto i PF dal bestiario', async () => {
        preparaTavolo({ ...inizio, showMonsterHealth: true, monsters: [mostro, { ...goblin, hp: { value: 3, max: 12 } }] });
        await apreIlGm();
        await togli('Orco');
        expect.soft(rete.leggi(TAVOLO)?.monsters).toEqual([{ ...goblin, healthBand: 'critical' }]);
        await apreIlGiocatore('io', 'Valeros');
        expect(testo(riga('Goblin'))).toContain('Quasi a terra');
    });
    it('senza rete il turno non ferma una correzione in tabella', async () => {
        preparaTavolo(inizio);
        await apreIlGm();
        rete.stacca();
        try {
            await premi('.gm-next-turn-btn');
            await iniziativaAMano('Orco', 16);
            expect(testo(uno('.gm-combatant-current .gm-initiative-score-pill'))).toBe('16');
            expect(tavolo()).toEqual(['kyra', 1]);
        } finally { rete.riattacca(); await assesta(); }
        expect(tavolo()).toEqual(['m1', 1]);
    });

});

describe('fine turno dalla scheda del GM', () => {
    const condizioni = [{ id: 'frightened', value: 2 }, { id: 'persistent-damage', formula: '1d6', damageType: 'fire' }];
    it.each(['.sheet-initiative-next-btn', '.sheet-initiative-pass-turn-btn'])('Orco e poi Valeros, con %s', async pulsante => {
        preparaTavolo({ currentTurn: 'm1', monsters: [{ ...mostro, conditions: condizioni }], playerConditions: { io: condizioni } });
        siede('io', 'Valeros');
        await apreIlGm('/sheet/pg-gm');
        await apreRiquadro();
        for (const nome of ['Orco', 'Valeros']) {
            await premi(pulsante);
            expect.soft(testo(rigaDi(nome))).toMatch(/Spaventato\s*1/);
            expect.soft(testo(document.querySelector('.gm-persistent-reminder'))).toContain(`Danni persistenti: ${nome}`);
        }
        expect(tavolo()).toEqual(['m1', 2]);
    });

    it('il posto vuoto di un vecchio Orco non contiene undefined o liste annidate', async () => {
        preparaTavolo({ currentTurn: 'm1', monsters: [{ id: 'm1', name: 'Orco', isMonster: true, total: 17 }] });
        siede('io', 'Valeros');
        await apreIlGm();
        await premi(uno('.gm-row-toggle', riga('Orco')));
        await premi(pulsante('Rimuovi: Orco'));
        const verifica = (v: unknown) => {
            expect(v).not.toBeUndefined();
            if (Array.isArray(v)) expect(v.some(Array.isArray)).toBe(false);
            if (v && typeof v === 'object') Object.values(v).forEach(verifica);
        };
        for (const tentativo of rete.tentativi) tentativo.dati.forEach(verifica);
        expect(rete.leggi(TAVOLO)?.currentTurn).toMatchObject({ id: 'm1', total: 17 });
        await premi('.gm-next-turn-btn');
        expect(tavolo()).toEqual(['io', 1]);
    });
});

describe('frecce con un turno vuoto', () => {
    beforeEach(async () => {
        const goblin = { ...mostro, id: 'm2', name: 'Goblin', monsterId: 'goblin', total: 15 };
        preparaTavolo({ ...inizio, monsters: [mostro, goblin] });
        siede('io', 'Valeros');
        siede('kyra', 'Kyra');
        await apreIlGm('/gm/session');
        await premi('.gm-next-turn-btn');
        await premi(uno('.gm-row-toggle', riga('Orco')));
        await premi(pulsante('Rimuovi: Orco'));
    });

    it.each(['pagina GM', 'scheda', 'telefono'])('scambio attraverso il posto (%s)', async vista => {
        const su = '[aria-label="Sposta su nell\'iniziativa"]';
        if (vista === 'pagina GM') {
            await premi(uno('[aria-label="Sposta giù nell\'iniziativa"]', riga('Kyra')));
        } else if (vista === 'scheda') {
            await apreIlGm('/sheet/pg-gm');
            await apreRiquadro();
            await premi(uno(su, rigaDi('Goblin')));
        } else {
            vi.stubGlobal('matchMedia', (media: string) => ({
                matches: media.includes('767.98px'), media, addEventListener() {}, removeEventListener() {},
            }));
            await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
            await premi(pulsante('Altro', uno('.phone-dock')));
            await premi(pulsante('Iniziativa'));
            await premi(uno(su, conTesto('.mobile-initiative-row', 'Goblin')));
        }
        await apreIlGm();
        const visti = [];
        for (let i = 0; i < 3; i++) {
            await premi('.gm-next-turn-btn');
            visti.push([testo(uno('.gm-combatant-current .gm-combatant-name-line')), testo(uno('.gm-round-number'))]);
        }
        expect(visti).toEqual([['Valeros', '1'], ['Goblin', '2'], ['Kyra', '2']]);
    });

    it('sotto il posto si scambiano solo Goblin e Valeros', async () => {
        await premi(uno('[aria-label="Sposta su nell\'iniziativa"]', riga('Valeros')));
        await premi('.gm-next-turn-btn');
        expect(tavolo()).toEqual(['io', 1]);
        await premi('.gm-next-turn-btn');
        expect(tavolo()).toEqual(['m2', 1]);
    });
});
