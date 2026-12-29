// @vitest-environment happy-dom
/** Avviso agli alleati: il tasto sulle tattiche preparate che danno una reazione (solo in sessione), e l'avviso di chi lo riceve */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { getTactics } from '../../data/tactics';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createEmptyCharacter, type Character } from '../../types/character';
import { _resetActionNoticeForTests } from '../../utils/actionNotice';
import { TacticsPanel } from './TacticsPanel';
import { TacticSignalNotices } from './TacticSignalNotices';

const session = vi.hoisted(() => ({
    role: 'self' as 'self' | 'none',
    send: vi.fn(),
    notices: [] as { id: string; fromUid: string; fromName: string; tactic: string }[],
    dismiss: vi.fn(),
    turn: undefined as undefined | ((s: { currentTurn: string; round?: number }) => void),
    stopTurn: vi.fn(),
}));
vi.mock('../../hooks/useSessionCharacterRole', () => ({ useSessionCharacterRole: () => session.role }));
vi.mock('../../services/gmSession', () => ({
    sendTacticSignal: session.send,
    activeSession: () => ({ code: 'ABCD1234', uid: 'ally', gm: false }),
    watchSession: (_code: string, next: (s: { currentTurn: string; round?: number }) => void) => { session.turn = next; return session.stopTurn; },
}));
vi.mock('../../services/allyOffersStore', () => ({
    subscribeAllyOffers: () => () => {},
    getTacticSignalNotices: () => session.notices,
    dismissTacticSignal: session.dismiss,
}));
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;
beforeEach(async () => {
    await loadContentTranslations();
    session.role = 'self'; session.send.mockReset(); session.dismiss.mockReset(); session.notices = [];
    container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); _resetActionNoticeForTests(); });

const tactic = (name: string) => getTactics().find(x => x.name === name)!;
const commander = (prepared: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'signal', level: 15, classId: getClassIdByName('Commander')!,
    tactics: { known: prepared.map(n => tactic(n).id), prepared: prepared.map(n => tactic(n).id) },
});

function Host({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    sheet = character;
    return <TacticsPanel character={character} onCharacterUpdate={setCharacter} />;
}
const mount = async (language: 'en' | 'it', node: React.ReactNode) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>); });
};
const signalButton = (label: string) => Array.from(container.querySelectorAll('button')).find(b => b.textContent === label);

describe('Avvisa gli alleati', () => {
    it('invia l’id della tattica e, se ha una frequenza, la segna usata', async () => {
        await mount('it', <Host initial={commander(['Roaring Charge'])} />);
        await act(async () => { signalButton('Avvisa gli alleati')!.click(); });
        expect(session.send).toHaveBeenCalledWith(tactic('Roaring Charge').id);
        expect(sheet.usedTactics).toEqual([tactic('Roaring Charge').id]);
        expect(signalButton('Avvisa gli alleati')!.disabled).toBe(true);
    });

    it('senza frequenza si può inviare di nuovo', async () => {
        await mount('en', <Host initial={commander(['Strike Hard!'])} />);
        await act(async () => { signalButton('Signal allies')!.click(); });
        await act(async () => { signalButton('Signal allies')!.click(); });
        expect(session.send).toHaveBeenCalledTimes(2);
        expect(sheet.usedTactics).toBeUndefined();
    });

    it('fuori sessione non c’è il tasto', async () => {
        session.role = 'none';
        await mount('en', <Host initial={commander(['Strike Hard!'])} />);
        expect(signalButton('Signal allies')).toBeUndefined();
    });
});

describe('avviso ricevuto', () => {
    it('italiano: chi segnala, la tattica in italiano col suo testo, e «Ho capito» lo chiude', async () => {
        session.notices = [{ id: 'com:2', fromUid: 'com', fromName: 'Mara', tactic: tactic('Strike Hard!').id }];
        await mount('it', <TacticSignalNotices />);
        const card = container.querySelector('.tactic-signal')!;
        expect(card.querySelector('p')!.textContent).toBe(`Mara segnala ${tactic('Strike Hard!').nameIt} Se sei tra i compagni segnalati, puoi agire.`);
        expect(card.querySelector('.tactic-signal-text')!.textContent!.length).toBeGreaterThan(20);
        await act(async () => { signalButton('Ho capito')!.click(); });
        expect(session.dismiss).toHaveBeenCalledWith('com:2');
    });

    const notice = (turn?: string) => [{ id: 'com:4', fromUid: 'com', fromName: 'Mara', tactic: tactic('Strike Hard!').id, ...(turn ? { turn } : {}) }];
    const feed = async (...turns: [number, string][]) => {
        for (const [round, currentTurn] of turns) await act(async () => { session.turn!({ round, currentTurn }); });
    };

    it('si chiude quando la sessione lascia il turno in cui è partito; un primo dato vecchio (dalla cache) non lo chiude', async () => {
        session.notices = notice('3|com');
        await mount('en', <TacticSignalNotices />);
        await feed([2, 'goblin'], [3, 'com'], [3, 'com']);
        expect(session.dismiss).not.toHaveBeenCalled();
        await feed([3, 'goblin']);
        expect(session.dismiss).toHaveBeenCalledWith('com:4');
    });

    it('si chiude anche se il primo dato è già di un round successivo', async () => {
        session.notices = notice('3|com');
        await mount('en', <TacticSignalNotices />);
        await feed([4, 'com']);
        expect(session.dismiss).toHaveBeenCalledWith('com:4');
    });

    it('senza il turno di invio si chiude al turno successivo a quello in cui lo si vede; i dati dei primi secondi (cache, poi server) sono la partenza', async () => {
        const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
        try {
            session.notices = notice();
            await mount('en', <TacticSignalNotices />);
            await feed([2, 'goblin'], [3, 'com']);
            expect(session.dismiss).not.toHaveBeenCalled();
            clock.mockReturnValue(1_000_000 + 10_000);
            await feed([3, 'com']);
            expect(session.dismiss).not.toHaveBeenCalled();
            await feed([3, 'goblin']);
            expect(session.dismiss).toHaveBeenCalledWith('com:4');
        } finally { clock.mockRestore(); }
    });

    it('inglese, da una scheda senza nome', async () => {
        session.notices = [{ id: 'com:3', fromUid: 'com', fromName: '', tactic: tactic('Strike Hard!').id }];
        await mount('en', <TacticSignalNotices />);
        expect(container.querySelector('.tactic-signal p')!.textContent).toBe('Unknown Adventurer signals Strike Hard! If you are one of the signaled squadmates, you can act.');
    });

    // Il punto della frase non segue un nome che ha gia' la sua punteggiatura («Forte!.», «Aspetta....»); altrove resta
    it.each([
        ['en', 'Strike Hard!', 'Mara signals Strike Hard! If'],
        ['it', 'Strike Hard!', 'Mara segnala Colpire Forte! Se'],
        ['en', 'Wait For It...', 'Mara signals Wait For It... If'],
        ['it', 'Wait For It...', 'Mara segnala Aspetta... Se'],
        ['en', 'Roaring Charge', 'Mara signals Roaring Charge. If'],
        ['it', 'Roaring Charge', 'Mara segnala Carica Ruggente. Se'],
    ] as const)('punteggiatura dopo il nome, %s %s', async (language, name, start) => {
        session.notices = [{ id: 'com:5', fromUid: 'com', fromName: 'Mara', tactic: tactic(name).id }];
        await mount(language, <TacticSignalNotices />);
        expect(container.querySelector('.tactic-signal p')!.textContent!.startsWith(start)).toBe(true);
    });
});
