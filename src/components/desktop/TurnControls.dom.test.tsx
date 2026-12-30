// @vitest-environment happy-dom
// Senza sessione da giocatore nessuno conta i turni: la scheda ha i suoi comandi, con gli stessi passi dell'iniziativa di sessione
import { readFileSync } from 'node:fs';
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { getConditions } from '../../data/pf2e-loader';
import { getEffectByName } from '../../data/effectLibrary';
import * as gmSession from '../../services/gmSession';
import { LanguageProvider } from '../../hooks/useLanguage';
import { _resetActionNoticeForTests, getActionNotice } from '../../utils/actionNotice';
import { createActiveEffect } from '../../utils/effectInstances';
import { activateDrunkEffect } from '../../utils/mutagenDrink';
import { sessionMemberSlot } from '../../utils/sessionMemberStorage';
import { TurnControls } from './TurnControls';

type Active = ReturnType<typeof gmSession.activeSession>;
const player = { code: 'ABC', uid: 'me', gm: false } as unknown as Active;

let cleanups: (() => void)[] = [];
// `vi.spyOn` e non `vi.mock`: con `isolate: false` il componente può essere già in cache con i moduli veri (docs/lezioni)
beforeEach(() => { vi.spyOn(gmSession, 'activeSession').mockReturnValue(null); });
afterEach(() => {
    cleanups.forEach(fn => fn());
    cleanups = [];
    vi.restoreAllMocks();
    sessionMemberSlot().remove();
    localStorage.clear();
});

let current: Character;
function Host({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    current = character;
    return <TurnControls character={character} onCharacterUpdate={setCharacter} />;
}

function mount(initial: Character, language: 'it' | 'en' = 'it'): HTMLElement {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><Host initial={initial} /></LanguageProvider>));
    cleanups.push(() => { act(() => root.unmount()); host.remove(); });
    return host;
}

const press = (host: HTMLElement, label: string) => {
    const button = [...host.querySelectorAll('button')].find(b => b.textContent === label);
    expect(button, label).toBeTruthy();
    act(() => { button!.click(); });
};

const sheet = (): Character => {
    const frightened = getConditions().find(c => c.name === 'Frightened')!;
    return {
        ...createEmptyCharacter(), level: 5,
        conditions: [{ id: frightened.id, value: 2 }],
        buffs: [{ id: 'b', name: 'Test', duration: 2 }, { id: 'c', name: 'Short', duration: 1 }],
        minionStates: { wolf: { conditions: [{ id: frightened.id, value: 1 }] } },
    } as unknown as Character;
};
const durations = () => current.buffs.map(b => b.duration);

describe('comandi di turno fuori sessione', () => {
    it('«Fine turno» fa scendere Spaventato (anche sul servitore), «Inizio turno» le durate in round', () => {
        const host = mount(sheet());
        press(host, 'Fine turno');
        expect(current.conditions[0].value).toBe(1);
        expect(current.minionStates?.wolf?.conditions ?? []).toEqual([]);
        expect(durations()).toEqual([2, 1]);
        press(host, 'Inizio turno');
        expect(durations()).toEqual([1]);
    });

    it('«Fine incontro» chiede conferma, poi chiude quello che aveva un solo round', () => {
        const host = mount(sheet());
        press(host, 'Fine incontro');
        expect(durations()).toEqual([2, 1]);
        press(host, 'Annulla');
        press(host, 'Fine incontro');
        press(host, 'Conferma fine incontro');
        expect(durations()).toEqual([2]);
    });

    // Acceso a mano nel proprio turno: conta il round solo all'inizio del turno DOPO
    it('un effetto di 1 round acceso a mano regge «Fine turno» e cade al turno dopo', () => {
        const anthem = getEffectByName('Courageous Anthem')!;
        // Acceso come dalla finestra dei potenziamenti
        const host = mount(activateDrunkEffect({ ...createEmptyCharacter(), level: 5 }, createActiveEffect(anthem, 'anthem')));
        expect(current.activeEffects?.[0]?.roundsRemaining).toBe(1);
        press(host, 'Inizio turno');
        expect(current.activeEffects).toHaveLength(1);
        press(host, 'Fine turno');
        expect(current.activeEffects).toHaveLength(1);
        press(host, 'Inizio turno');
        expect(current.activeEffects ?? []).toHaveLength(0);
    });

    // Il turno di chi l'ha messa è passato: in sessione la carta cade al cambio di turno, qui col primo tasto del turno
    it.each(['Inizio turno', 'Fine turno'])('«%s» toglie una carta che dura fino al turno di un altro', label => {
        const chatterer = getEffectByName('Chatterer of Follies')!;
        const host = mount(activateDrunkEffect({ ...createEmptyCharacter(), level: 5 }, createActiveEffect(chatterer, 'follie')));
        expect(current.activeEffects).toHaveLength(1);
        press(host, label);
        expect(current.activeEffects ?? []).toHaveLength(0);
    });

    it.each([
        ['vuota', () => createEmptyCharacter()],
        ['di prova del QA', () => migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/DC2-guerriero-mago-L5.json', 'utf8')))],
    ])('scheda %s senza niente da contare: non cambia, e il tasto lo dice', (_name, build) => {
        const initial = build();
        const host = mount(initial);
        for (const label of ['Inizio turno', 'Fine turno']) {
            _resetActionNoticeForTests();
            press(host, label);
            expect(current, label).toBe(initial);
            expect(getActionNotice()?.message, label).toBe('Niente da aggiornare');
        }
        _resetActionNoticeForTests();
        press(host, 'Fine incontro');
        press(host, 'Conferma fine incontro');
        expect(current).toBe(initial);
        expect(getActionNotice()?.message).toBe('Niente da aggiornare');
    });

    it('in inglese', () => {
        const host = mount(sheet(), 'en');
        expect([...host.querySelectorAll('button')].map(b => b.textContent)).toEqual(['Start turn', 'End turn', 'End encounter']);
    });

    // Il caso con l'iniziativa è in TurnControls.session.dom.test.tsx
    it('col personaggio della sessione, finché la sessione non è letta: niente comandi', () => {
        vi.mocked(gmSession.activeSession).mockReturnValue(player);
        sessionMemberSlot().write(JSON.stringify({ uid: 'me', characterId: 'pg' }));
        expect(mount({ ...sheet(), id: 'pg' }).querySelectorAll('button')).toHaveLength(0);
    });

    it('con un altro personaggio della sessione questa scheda non riceve turni: i comandi ci sono', () => {
        vi.mocked(gmSession.activeSession).mockReturnValue(player);
        sessionMemberSlot().write(JSON.stringify({ uid: 'me', characterId: 'altro-pg' }));
        expect(mount({ ...sheet(), id: 'pg' }).querySelectorAll('button')).toHaveLength(3);
    });
});
