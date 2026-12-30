// @vitest-environment happy-dom
/** Rilievi L2 19, 27 e 29: la finestra dell'aumento di abilità riaperta su un aumento salvato */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types';
import { backgrounds } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { SkillIncreaseModal } from './SkillIncreaseModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

async function open(character: Character, level: number, onApply = vi.fn()) {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><SkillIncreaseModal character={character} level={level} onClose={() => undefined} onApply={onApply} /></LanguageProvider>);
    });
    return {
        container,
        apply: () => container.querySelector<HTMLButtonElement>('.modal-btn-primary')!,
        selected: () => Array.from(container.querySelectorAll('.skill-increase-option.selected')).map(b => b.getAttribute('data-testid')),
        unmount: () => act(async () => { root.unmount(); }),
    };
}

it('rilievo L2-27: un aumento salvato in minuscolo (scheda importata) si ritrova selezionato', async () => {
    const base = fixture('Q19b-investigatore-L9');
    const sheet = recalculateCharacter({ ...base, skillIncreases: { ...base.skillIncreases, 3: 'medicine' } });
    const view = await open(sheet, 3);
    try {
        expect(view.selected()).toEqual(['skill-medicine']);
        expect(view.apply().disabled).toBe(false);
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-19: un aumento salvato che il livello non può più dare non è confermabile', async () => {
    const base = fixture('Q19b-investigatore-L9');
    // Società (di classe) è già Esperta al 2°: al 3° il tetto è Esperto, quindi l'aumento salvato al 3° non vale più
    const sheet = recalculateCharacter({ ...base, skillIncreases: { ...base.skillIncreases, 2: 'Society', 3: 'Society' } });
    const onApply = vi.fn();
    const view = await open(sheet, 3, onApply);
    try {
        expect(view.container.querySelector('[data-testid="skill-society"]')).toBeNull();
        expect(view.apply().disabled).toBe(true);
        await act(async () => { view.apply().click(); });
        expect(onApply).not.toHaveBeenCalled();
    } finally {
        await view.unmount();
    }
});

it('correttivo R7: aperto dal piano un livello sopra quello del personaggio, conta l\'aumento dei livelli in mezzo', async () => {
    // Guerriero al 1° con Atletica di classe, aumento del 3° già su Atletica: al 5° Atletica è Esperta, il tetto del 5° è Esperto
    const sheet = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, classSkillChoice: 'athletics', skillIncreases: { 3: 'Athletics' },
    } as Character);
    const view = await open(sheet, 5);
    try {
        expect(view.container.querySelector('[data-testid="skill-athletics"]')).toBeNull();
        expect(view.container.querySelector('[data-testid="skill-acrobatics"]')).not.toBeNull();
    } finally {
        await view.unmount();
    }
});

it('correttivo R10: una Sapienza salvata in minuscolo si ritrova selezionata e si conferma col nome della riga', async () => {
    const base = fixture('Q19b-investigatore-L9');
    const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
    const sheet = recalculateCharacter({ ...base, backgroundId: acolyte.id, skillIncreases: { ...base.skillIncreases, 3: 'scribing lore' } });
    const onApply = vi.fn();
    const view = await open(sheet, 3, onApply);
    try {
        expect(view.selected()).toHaveLength(1);
        expect(view.apply().disabled).toBe(false);
        await act(async () => { view.apply().click(); });
        expect(onApply).toHaveBeenCalledWith('Scribing Lore', 'expert');
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-16: Sapienza Bardica salvata su un aumento non si offre né si conferma; si sceglie altro', async () => {
    const sheet = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 5, skillIncreases: { 5: 'Bardic Lore' },
        feats: [{ featId: 'bardic-lore', level: 1, source: 'class', slotType: 'class' }],
    } as Character);
    const onApply = vi.fn();
    const view = await open(sheet, 5, onApply);
    try {
        expect(view.container.querySelector('[data-testid^="skill-bardic"]')).toBeNull();
        expect([view.selected(), view.apply().disabled]).toEqual([[], true]);
        await act(async () => { view.container.querySelector<HTMLButtonElement>('[data-testid="skill-stealth"]')!.click(); });
        await act(async () => { view.apply().click(); });
        expect(onApply).toHaveBeenCalledWith('Stealth', 'trained');
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-29: il tetto si dice «grado», non «livello»', async () => {
    const view = await open(recalculateCharacter(fixture('Q19b-investigatore-L9')), 7);
    try {
        const text = view.container.querySelector('.skill-increase-info')?.textContent ?? '';
        expect(text).toContain('Grado massimo al livello 7: Maestro');
        expect(text).not.toContain('Max livello');
    } finally {
        await view.unmount();
    }
});
