// @vitest-environment happy-dom
/** Gestione Chierico, linguetta Domini: il riepilogo elenca anche i domini scelti sui talenti che concedono Iniziato al Dominio. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en } from '../../i18n/en';
import { loadContentTranslations } from '../../data/i18n';
import { classes } from '../../data';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ClericModal } from './ClericModal';

let language: 'it' | 'en' = 'it';
vi.mock('../../hooks/useLanguage', async importOriginal => {
    const vero = await importOriginal<Record<string, unknown>>();
    const t = (k: string) => ((language === 'it' ? itDict : en) as Record<string, string>)[k] ?? k;
    const nome = (x: { name?: string; nameIt?: string }) => ((language === 'it' && x.nameIt) || x.name) ?? '';
    return { ...vero, useLanguage: () => ({ language, t }), useLocalizedName: () => nome, useLocalizedFeatName: () => nome };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
afterEach(() => {
    act(() => root?.unmount());
    document.body.innerHTML = '';
    language = 'it';
});

it.each(['it', 'en'] as const)('Sorgente: slot aggiuntivi e aure della dottrina (%s)', async lang => {
    language = lang;
    await loadContentTranslations();
    const it = lang === 'it';
    const auras = it ? ['Anatema', 'Benedizione', 'Benedizione Protettiva', 'Maledizione'] : ['Bane', 'Bless', 'Benediction', 'Malediction'];
    const host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    for (const [spec, level, count] of [['doctrine_battle_creed', 3, 2], ['doctrine_battle_creed', 5, 4], ['doctrine_warpriest', 5, 0]] as const) {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), level, classId: classes.find(c => c.name === 'Cleric')!.id,
            classSpecializationId: spec, deityId: 'deity-iomedae',
            feats: count ? [{ featId: 'aura-enhancement', level: 4, source: 'class' }] : [],
        } as Character);
        await act(async () => { root!.render(<ClericModal key={spec + level} isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />); });
        const tab = document.body.querySelectorAll<HTMLButtonElement>('.cleric-tab')[2];
        const reminder = document.body.querySelector('.cleric-dc-reminder')?.textContent ?? '';
        if (count) expect.soft(tab.textContent).not.toMatch(/Guarigione|Healing/);
        await act(async () => { tab.click(); });
        const body = document.body.querySelector('.font-tab')!.textContent!;
        expect.soft(body).toContain(it ? 'slot incantesimo aggiuntivi' : 'additional spell slots');
        expect.soft(body).toContain(String(level === 3 ? 4 : 5) + (it ? ' slot' : ' additional'));
        expect.soft(body).not.toMatch(/focalizzazione|focus spell/i);
        if (!count) expect.soft(body).toContain(it ? 'Guarire' : 'Heal');
        else expect.soft(body).not.toMatch(/Guarire|Healing|\bHeal\b/);
        for (const text of [body, reminder]) {
            for (const name of auras.slice(0, count)) expect.soft(text).toContain(name);
            for (const name of auras.slice(count)) expect.soft(text).not.toContain(name);
        }
    }
});

describe('riepilogo dei domini del Chierico', () => {
    it.each([
        ['diabolic-usurpation', 'diabolicDomain', 'tyranny', 'Tirannia'],
        ["liberty's-promise", 'libertyDomain', 'zeal', 'Zelo'],
        ["listener's-boon", 'listenersBoonDomain', 'travel', 'Viaggio'],
        ['unholy-pact', 'unholyPactDomain', 'trickery', 'Inganno'],
        ['dedication-to-the-five', 'dedicationFiveDomain', 'might', 'Potenza'],
    ])('%s: il dominio scelto sul talento compare', async (featId, flag, domain, label) => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), level: 12, classId: classes.find(c => c.name === 'Cleric')!.id,
            feats: [{ featId, level: 6, source: 'class', slotType: 'class', choices: [domain], choiceMap: { [flag]: domain } }],
        } as Character);
        const container = document.body.appendChild(document.createElement('div'));
        root = createRoot(container);
        await act(async () => { root!.render(<ClericModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />); });
        const tab = Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.includes('Domini'))!;
        await act(async () => { tab.click(); });
        expect(document.body.querySelector('.plan-choice-summary')?.textContent).toContain(label);
    });
});
