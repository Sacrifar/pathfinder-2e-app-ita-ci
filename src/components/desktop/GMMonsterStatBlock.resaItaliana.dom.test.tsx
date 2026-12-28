// @vitest-environment happy-dom
/**
 * Creature L0a: una sola strada di resa. A schermo la scheda è in italiano (nomi, Colpi, effetti dei Colpi, incantesimi, descrizione);
 * ciò che si SALVA (copie Élite/Debole) e ciò che va in SESSIONE (iniziativa, tiri) resta identico a quello del mostro originale.
 */
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import type { GMMonster } from '../../data/gmMonsters';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { applyAdjustment } from '../../utils/monsterAdjustments';
import { setCreatureDescriptions } from '../../utils/creatureDescriptions';
import { abilityNameIt, localizeArchiveAbilities, localizeMonsterForDisplay, localizeSavedMonster, shownMonsterName } from '../../utils/summonLocalization';
import { monsterDamageTextIt } from '../../utils/monsterTextIt';
import { loadSummonTexts } from '../../utils/summonTexts';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = vi.hoisted(() => ({ language: 'it' }));
const session = vi.hoisted(() => ({ calls: [] as unknown[] }));

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        t: (key: string) => ((ui.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key,
        language: ui.language,
    }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({
    // Tutto tranne il primo argomento (il lanciatore dei dadi): è ciò che la sessione riceve
    rollSessionMonster: vi.fn((_dice: unknown, ...payload: unknown[]) => {
        session.calls.push(payload);
        return { id: `r${session.calls.length}`, total: 10, rolls: [], timestamp: 0 };
    }),
}));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;

// La resa in italiano avvia in sottofondo il caricamento dei testi veri: senza aspettarlo qui l'esito dipende dall'ordine dei test
// (testi ancora in inglese, o tabella di prova delle descrizioni sostituita a metà test)
beforeAll(() => loadSummonTexts());
beforeEach(() => {
    ui.language = 'it';
    session.calls.length = 0;
    localStorage.clear();
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    setCreatureDescriptions([]);
});

const monsterOf = async (id: string): Promise<GMMonster> => foundryCreatureToGMMonster((await loadCreature(id))!, { id: `db:${id}` });
/** Come `appendMonsterCopy`: la copia nel bestiario ha un id suo, il resto è la creatura dell'archivio in inglese. */
const savedCopy = (monster: GMMonster): GMMonster => ({ ...monster, id: 'copia-1' });
const render = async (props: ComponentProps<typeof GMMonsterStatBlock>) => {
    await act(async () => { root.render(<GMMonsterStatBlock {...props} />); });
    return container.textContent ?? '';
};
const press = async (button: Element) => { await act(async () => { (button as HTMLButtonElement).click(); }); };
const buttonByText = (text: string) => Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === text)!;

describe('resa italiana delle copie del bestiario', () => {
    it('una copia dall\'archivio ha nome, Colpi e capacità italiani; il mostro salvato non cambia', async () => {
        const saved = savedCopy(await monsterOf('electric-eel'));
        const before = JSON.stringify(saved);
        const shown = localizeSavedMonster(saved, 'it');
        expect(shown.nameIt).toBe('Anguilla Elettrica');
        expect(shown.attacks.find(a => a.name === 'Jaws')?.nameIt).toBe('Fauci');
        expect(shown.actions.find(a => a.name === 'Stunning Shock')?.nameIt).toBe(abilityNameIt('Stunning Shock'));
        expect(shownMonsterName(saved, 'it')).toBe('Anguilla Elettrica');
        expect(shownMonsterName(saved, 'en')).toBe('Electric Eel');
        expect(localizeSavedMonster(saved, 'en')).toBe(saved);
        expect(JSON.stringify(saved)).toBe(before);
    });

    it('un mostro creato a mano (senza fonte) non si ribattezza, anche se il nome coincide', async () => {
        const handMade = savedCopy(await monsterOf('electric-eel'));
        delete handMade.source;
        expect(localizeSavedMonster(handMade, 'it')).toBe(handMade);
        expect(shownMonsterName(handMade, 'it')).toBe('Electric Eel');
    });

    it('i testi scritti dal GM hanno la precedenza', async () => {
        const base = savedCopy(await monsterOf('electric-eel'));
        const edited: GMMonster = {
            ...base, nameIt: 'Sparky',
            attacks: base.attacks.map(a => (a.name === 'Jaws' ? { ...a, nameIt: 'Morso di Sparky' } : a)),
            actions: base.actions.map(a => (a.name === 'Stunning Shock' ? { ...a, nameIt: 'Zap', text: 'Testo del GM.' } : a)),
        };
        const shown = localizeSavedMonster(edited, 'it');
        expect(shown.nameIt).toBe('Sparky');
        expect(shown.attacks.find(a => a.name === 'Jaws')?.nameIt).toBe('Morso di Sparky');
        const action = shown.actions.find(a => a.name === 'Stunning Shock')!;
        expect(action.nameIt).toBe('Zap');
        expect(action.textIt).toBeUndefined();
        expect(shownMonsterName(edited, 'it')).toBe('Sparky');
    });

    it('una copia Élite o Debole mostra il nome italiano anche con il nameIt composto dall\'aggiustamento', async () => {
        const result = applyAdjustment(await monsterOf('electric-eel'), 'elite');
        if (!result.ok) throw new Error('aggiustamento rifiutato');
        const saved = savedCopy(result.monster);
        // QA n243b FL2: il nome italiano salvato è già quello tradotto (il campo dell'editor dice lo stesso nome del bestiario)
        expect(saved.nameIt).toBe('Anguilla Elettrica (Élite)');
        expect(shownMonsterName(saved, 'it')).toBe('Anguilla Elettrica (Élite)');
        expect(localizeSavedMonster(saved, 'it').nameIt).toBe('Anguilla Elettrica (Élite)');
        // Il nome scritto dal GM nell'editor (che toglie il segno nameItAuto, rev. #521 M1) vince
        expect(shownMonsterName({ ...saved, nameIt: 'Il capo', nameItAuto: undefined }, 'it')).toBe('Il capo');
        // Senza nome italiano nella tabella resta quello salvato
        expect(shownMonsterName({ ...saved, name: 'Zzz Beast (Weak)', nameIt: 'Zzz Beast (Debole)' }, 'it')).toBe('Zzz Beast (Debole)');
    });
});

describe('effetti dei Colpi, incantesimi e descrizione a schermo', () => {
    it('l\'effetto di un Colpo che è una capacità della creatura usa il suo nome italiano', async () => {
        const monster = localizeMonsterForDisplay(await monsterOf('electric-eel'), 'it');
        const nameIt = monster.actions.find(a => a.name === 'Stunning Shock')!.nameIt!;
        expect(nameIt).not.toBe('Stunning Shock');
        expect(monsterDamageTextIt('1d8+3 piercing plus stunning shock', monster.actions)).toBe(`1d8+3 perforante più ${nameIt}`);
        // Creature N4: senza le capacità della creatura vale il nome già tradotto altrove; senza nome italiano la voce resta com'è
        expect(monsterDamageTextIt('1d8+3 piercing plus stunning shock')).toBe(`1d8+3 perforante più ${nameIt}`);
        expect(monsterDamageTextIt('1d6 fire plus zzz venom', [{ name: 'Zzz Venom' }])).toBe('1d6 fuoco più zzz venom');
        const text = await render({ monster });
        expect(text).toContain(`più ${nameIt}`);
        expect(text).not.toContain('stunning shock');
    });

    it('il titolo del collegamento a un incantesimo usa il nome italiano mostrato', async () => {
        const monster = localizeMonsterForDisplay(await monsterOf('adept'), 'it');
        await render({ monster });
        const links = Array.from(container.querySelectorAll<HTMLButtonElement>('button.gm-spell-link'));
        expect(links.length).toBeGreaterThan(0);
        expect(links.map(l => l.title)).toEqual(links.map(l => itDict['gm.spellcasting.openDetail'].replace('{name}', l.textContent ?? '')));
        expect(links.some(l => l.textContent !== '' && !l.title.includes('Daze'))).toBe(true);
    });

    it('la descrizione tradotta si cerca alla resa; in inglese e sul mostro non cambia nulla; quella del GM vince', async () => {
        const original = await monsterOf('electric-eel');
        setCreatureDescriptions([{ en: original.description, it: 'Descrizione di prova.' }]);
        const before = JSON.stringify(original);
        expect(await render({ monster: original })).toContain('Descrizione di prova.');
        expect(await render({ monster: { ...original, descriptionIt: 'Testo del GM.' } })).toContain('Testo del GM.');
        expect(await render({ monster: { ...original, description: `${original.description} Aggiunta del GM.` } })).toContain('Aggiunta del GM.');
        expect(container.textContent).not.toContain('Descrizione di prova.');
        ui.language = 'en';
        expect(await render({ monster: { ...original } })).not.toContain('Descrizione di prova.');
        expect(JSON.stringify(original)).toBe(before);
    });
});

describe('creature N4: righe composte a schermo in italiano', () => {
    const shownText = async (id: string) => render({ monster: localizeMonsterForDisplay(await monsterOf(id), 'it') });

    it('note di CA e PF: armatura animata e branco di lupi', async () => {
        const armor = await shownText('animated-armor');
        expect(armor).toContain('quando è Rotto');
        expect(armor).toContain('armatura del costrutto');
        expect(armor).not.toMatch(/when broken|construct armor/);
        const pack = await shownText('wolf-pack');
        expect(pack).toContain('Soglie');
        expect(pack).toContain('segmenti');
        expect(pack).not.toMatch(/Thresholds|segments/);
    });

    it('nota dell\'incantesimo, sensi, linguaggi e abilità', async () => {
        const balisse = await shownText('balisse');
        expect(balisse).toContain('solo su sé stesso');
        expect(balisse).not.toMatch(/Self Only/i);
        const swarm = await shownText('spider-swarm');
        expect(swarm).toContain('percezione della ragnatela');
        expect(swarm).not.toContain('web sense');
        const hand = await shownText('crawling-hand');
        expect(hand).toContain('non può parlare alcuna lingua');
        expect(hand).not.toMatch(/can't speak/i);
        const crocodile = await shownText('crocodile');
        expect(crocodile).toMatch(/\+\d+ in acqua/);
        expect(crocodile).not.toContain('in water');
    });

    it('in inglese le stesse righe restano quelle dei dati', async () => {
        ui.language = 'en';
        const armor = await render({ monster: await monsterOf('animated-armor') });
        expect(armor).toContain('when broken');
    });
});

describe('ciò che esce dalla scheda resta quello del mostro originale', () => {
    /** Preme ogni pulsante di tiro dello statblock e restituisce ciò che la sessione ha ricevuto. */
    const sessionPayloads = async (props: ComponentProps<typeof GMMonsterStatBlock>) => {
        session.calls.length = 0;
        await act(async () => { root.render(<div key={Math.random()}><GMMonsterStatBlock {...props} /></div>); });
        const rolls = Array.from(container.querySelectorAll(
            '.gm-save-button, .gm-perception-btn, .gm-attack-roll button, .gm-damage-button, .gm-crit-button, .gm-dice-link, .gm-flat-check button',
        ));
        for (const button of rolls) await press(button);
        for (const chip of Array.from(container.querySelectorAll('.gm-glossary-strike .gm-glossary-chip'))) {
            await press(chip);
            const maneuver = container.querySelector('.gm-maneuver-roll');
            if (maneuver) await press(maneuver);
        }
        return JSON.parse(JSON.stringify(session.calls)) as unknown[];
    };

    it('i tiri mandati alla sessione sono identici con o senza la copia di resa', async () => {
        const saved = savedCopy(await monsterOf('electric-eel'));
        const today = await sessionPayloads({ monster: saved });
        expect(today.length).toBeGreaterThan(8);
        const translated = await sessionPayloads({ monster: localizeSavedMonster(saved, 'it'), adjustSource: saved, logMonster: saved });
        expect(translated).toEqual(today);
        expect(container.textContent).toContain('Anguilla Elettrica');
    });

    it('nell\'Archivio il registro resta come prima: capacità italiane, nome e Colpi inglesi', async () => {
        const original = await monsterOf('electric-eel');
        const previous = localizeArchiveAbilities(original, 'it');
        const today = await sessionPayloads({ monster: previous });
        const translated = await sessionPayloads({ monster: localizeMonsterForDisplay(original, 'it'), adjustSource: original, logMonster: previous });
        expect(translated).toEqual(today);
    });

    it('una copia Élite scrive in sessione il nome inglese: il «(Élite)» composto dall\'app non entra nel registro', async () => {
        const result = applyAdjustment(await monsterOf('electric-eel'), 'elite');
        if (!result.ok) throw new Error('aggiustamento rifiutato');
        const adjusted = savedCopy(result.monster);
        expect(adjusted.nameIt).toBe('Anguilla Elettrica (Élite)');
        const payloads = await sessionPayloads({ monster: localizeSavedMonster(adjusted, 'it'), adjustSource: adjusted, logMonster: adjusted });
        expect(payloads.length).toBeGreaterThan(8);
        for (const payload of payloads as Array<[{ id: string }, string, string, string, boolean, unknown, Array<Record<string, string>>]>) {
            expect(payload[1]).toBe('Electric Eel (Elite)');
            expect(payload[3]).toMatch(/^Electric Eel \(Elite\): /);
            expect(JSON.stringify(payload[6])).not.toContain('Élite');
            expect(payload[6][0]).toEqual({ s: 'Electric Eel (Elite)' });
        }
    });

    it('l\'iniziativa riceve il mostro originale e la copia Debole parte dall\'originale', async () => {
        const saved = savedCopy(await monsterOf('electric-eel'));
        const initiative: GMMonster[] = [];
        const copies: GMMonster[] = [];
        await render({
            monster: localizeSavedMonster(saved, 'it'), adjustSource: saved, logMonster: saved,
            onRollInit: m => initiative.push(m), onSaveAdjusted: m => copies.push(m),
        });
        await press(container.querySelector('.gm-init-btn')!);
        expect(initiative).toHaveLength(1);
        expect(initiative[0]).toBe(saved);
        await press(buttonByText(itDict['gm.adjust.weak']));
        await press(container.querySelector('.gm-adjust-actions button.btn-primary')!);
        const expected = applyAdjustment(saved, 'weak');
        if (!expected.ok) throw new Error('aggiustamento rifiutato');
        expect(copies).toEqual([expected.monster]);
        expect(copies[0].attacks.every(a => a.nameIt === undefined)).toBe(true);
        expect(copies[0].actions.every(a => a.nameIt === undefined && a.textIt === undefined)).toBe(true);
    });
});
