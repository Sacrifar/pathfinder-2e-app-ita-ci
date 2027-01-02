import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classes } from '../../data';
import { createEmptyCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { BarbarianBlastCards } from './BarbarianBlastCards';
import { PsychicBlastsPanel } from './PsychicBlastsPanel';

// Il tipo di danno è un'icona (DamageTypeIcon) con title e aria-label = parola: Barbaro (Dragon's Rage Breath) e Psichico (blast).
// Render statico, senza jsdom (stesso schema di ImpulsePanel.test.tsx).
let lang: 'en' | 'it' = 'en';
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { lang = 'en'; vi.unstubAllGlobals(); });

const barbarian = classes.find(c => c.name === 'Barbarian')!.id;
const psychic = classes.find(c => c.name === 'Psychic')!.id;

describe('Barbaro: Dragon\'s Rage Breath', () => {
    const build = (): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: barbarian, level: 12, classSpecializationId: 'instinct_dragon',
        barbarianInstinctChoice: { dragonType: 'red' },
        abilityScores: { str: 18, dex: 12, con: 16, int: 10, wis: 10, cha: 10 },
        feats: [{ featId: 'dragon\'s-rage-breath', level: 6, source: 'class', slotType: 'class' }],
    } as Character);

    it('EN e IT: 12d6 con l\'icona del fuoco; title e aria-label = parola', () => {
        for (const [l, word] of [['en', 'fire'], ['it', 'fuoco']] as const) {
            lang = l;
            const html = render(<BarbarianBlastCards character={build()} onCharacterUpdate={() => undefined} />);
            expect(html, l).toContain('12d6');
            expect(html, l).toMatch(new RegExp(`class="damage-type-icon" title="${word}"><svg[^>]*aria-label="${word}"[^>]*data-icon="fire"`));
        }
    });
});

for (const [instinct, featId, area, metric] of [
    ['dragon', "dragon's-rage-breath", '30-ft cone', 'cono di 9 m'],
    ['elemental', 'elemental-explosion', '15-ft emanation', 'emanazione di 4,5 m'],
    ['spirit', "spirit's-wrath", '120 ft', '36 m'],
]) {
    it('B2017 area o distanza di ' + featId, () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: barbarian, level: 12, classSpecializationId: 'instinct_' + instinct,
            feats: [{ featId, level: 6, source: 'class', slotType: 'class' }],
        } as Character);
        const cards = () => render(<BarbarianBlastCards character={c} onCharacterUpdate={() => undefined} />);
        expect(cards()).toContain(area);
        lang = 'it';
        expect(cards()).toContain(metric);
        expect(cards()).not.toMatch(/\bft\b/);
    });
}

describe('Psichico: blast', () => {
    it('Violent Unleash: formula con l\'icona della forza; title e aria-label = parola', () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: psychic, level: 12,
            feats: [{ featId: 'violent-unleash', level: 10, source: 'class', slotType: 'class' }],
        } as Character);
        // la parola è quella del dizionario `psychic.blast.force` della lingua corrente: «force» in EN, quella italiana in IT
        for (const l of ['en', 'it'] as const) {
            lang = l;
            const word = (l === 'en' ? en : itDict)['psychic.blast.force' as keyof typeof en] as string;
            expect(word, l).toBeTruthy();
            const html = render(<PsychicBlastsPanel character={c} />);
            expect(html, l).toContain(`class="damage-type-icon" title="${word}"><svg`);
            expect(html, l).toMatch(new RegExp(`aria-label="${word}"[^>]*data-icon="damage-force"`));
        }
    });
});
