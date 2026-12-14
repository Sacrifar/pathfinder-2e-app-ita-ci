// @vitest-environment happy-dom
/**
 * QA n264: la riga fra le abilità data dal Mutageno Cognitivo con «Conoscenza». L'app non chiede l'argomento, quindi il glossario vuole
 * «Conoscenza (Mutageno)» (EN «Lore (Mutagen)»), non «Conoscenza (mutageno)» / «Mutagen Lore».
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types/character';
import { ancestries, classes } from '../../data';
import { getEffectByName } from '../../data/effectLibrary';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { splitRollSecret } from '../../services/gmRollSecrets';
import type { SessionRoll } from '../../services/gmSessionLogic';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { activateLibraryEffect } from '../../utils/compositionDuration';
import { createActiveEffect, defaultEffectChoices } from '../../utils/effectInstances';
import { getInitiativeSkillName } from '../../utils/initiativeSkill';
import { buildPrintPage1, getSheetContext } from '../../utils/printSheet';
import { calculateSkills } from '../../utils/sheetStats';
import { CombatColumn } from './CombatColumn';
import { SkillActionsModal } from './SkillActionsModal';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const drunk = (): Character => {
    const def = getEffectByName('Cognitive Mutagen (Major)')!;
    const choices = { ...defaultEffectChoices(def) };
    for (const key of Object.keys(choices)) choices[key] = 'mutagen-lore';
    const base = recalculateCharacter({
        ...createEmptyCharacter(), level: 17,
        classId: classes.find(c => c.name === 'Alchemist')!.id,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    } as Character);
    return recalculateCharacter(activateLibraryEffect(base, createActiveEffect(def, 'm', { choices })));
};
const skillsOf = (c: Character) => {
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
    return calculateSkills(c, conditionPenalties, armorPenaltyInfo);
};

describe.each([
    { lang: 'it' as const, nome: 'Conoscenza (Mutageno)', prova: 'Prova di Conoscenza (Mutageno)' },
    { lang: 'en' as const, nome: 'Lore (Mutagen)', prova: 'Lore (Mutagen) Check' },
])('la Conoscenza del Mutageno Cognitivo ($lang)', ({ lang, nome, prova }) => {
    it('nella colonna delle abilità e nel nome del tiro', async () => {
        localStorage.setItem('pf2e-language', lang);
        const character = drunk();
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><Probe />
                <CombatColumn heroPoints={1} perception={0} character={character} onCharacterUpdate={() => undefined} skills={skillsOf(character)} />
            </DiceRollerProvider></LanguageProvider>);
        });
        const row = [...container.querySelectorAll('.skill-item-wrapper')].find(r => /Mutagen/.test(r.querySelector('.skill-name')!.textContent ?? ''))!;
        expect(row.querySelector('.skill-name')!.textContent).toBe(nome);
        await act(async () => { (row.querySelector('.skill-dice-btn') as HTMLButtonElement).click(); });
        expect(api.rolls[api.rolls.length - 1].label).toContain(prova);
    });

    it('nel titolo della finestra dell\'abilità', async () => {
        localStorage.setItem('pf2e-language', lang);
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider>
                <SkillActionsModal isOpen onClose={() => undefined} skillName="Mutagen Lore" characterProficiency="trained" character={drunk()} />
            </DiceRollerProvider></LanguageProvider>);
        });
        expect(document.body.querySelector('.modal-title')!.textContent).toContain(nome);
    });

    it('nella stampa e nell\'iniziativa', () => {
        expect(buildPrintPage1(drunk(), lang).skills.map(s => s.name)).toContain(nome);
        expect(getInitiativeSkillName('mutagen-lore', lang)).toBe(nome);
    });

    it('un tiro di iniziativa pubblico non dice l\'abilità ai giocatori', () => {
        const roll = { id: 'r', uid: 'u', kind: 'initiative', visibility: 'public', initiativeSkill: 'mutagen-lore', label: `Iniziativa (${nome})` } as unknown as SessionRoll;
        expect(splitRollSecret(roll).publicRoll.label).toBe('Iniziativa');
    });
});
