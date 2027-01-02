// @vitest-environment happy-dom
/**
 * QA n241, fuori lista 5, 6, 10, 11: lo statblock in italiano (archivio GM, anteprima delle evocazioni) con i dati veri.
 * Erinni: niente tratti di allineamento, «True Seeing» costante = Visione del Vero; Kanker: Colpi-oggetto con il grado;
 * Folla di Leshy del Mais: danni dell'anteprima Élite in italiano.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeMonsterForDisplay } from '../../utils/summonLocalization';
import { loadSummonTexts } from '../../utils/summonTexts';
import { it as itDict } from '../../i18n/it';
import { adjustAttackDamage } from '../../utils/monsterAdjustments';
import { monsterDamageTextIt } from '../../utils/monsterTextIt';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (itDict as Record<string, string>)[key] ?? key, language: 'it' }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({ rollSessionMonster: vi.fn() }));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

async function renderArchive(id: string) {
    await loadSummonTexts();
    const original = foundryCreatureToGMMonster((await loadCreature(id))!, { id: `db:${id}` });
    await act(async () => { root.render(<GMMonsterStatBlock monster={localizeMonsterForDisplay(original, 'it')} adjustSource={original} onSaveAdjusted={() => undefined} />); });
    return original;
}

describe('QA n241: statblock in italiano', () => {
    it('Erinni (FL5): niente Malvagio/Legale tra i tratti e nei Colpi; Visione del Vero al posto di True Seeing', async () => {
        const original = await renderArchive('erinys');
        // I dati restano quelli: l'allineamento c'è nella creatura salvata
        expect(original.traits).toMatch(/evil/);
        const badges = Array.from(container.querySelectorAll('.gm-trait-badge')).map(b => b.textContent ?? '');
        expect(badges.length).toBeGreaterThan(0);
        expect(badges.join(' | ')).not.toMatch(/Malvagio|Legale|evil|lawful/i);
        const strikeTraits = Array.from(container.querySelectorAll('.gm-attack-traits')).map(s => s.textContent ?? '').join(' ');
        expect(strikeTraits).not.toMatch(/Malvagio|Legale|evil|lawful/i);
        const spells = container.querySelector('.gm-spellcasting')!.textContent ?? '';
        expect(spells).toContain('Visione del Vero');
        // Il rituale Infernal Pact è il Patto Diabolico del Remaster (stesso testo)
        expect(spells).toContain('Patto Diabolico');
        expect(spells).not.toMatch(/True Seeing|Infernal Pact/);
    });

    it('Kanker (FL6): i Colpi-oggetto con il grado in italiano', async () => {
        // Il Kanker di #200 (livello 12), non quello della Pathfinder Society
        await renderArchive('kanker-seven-dooms-for-sandpoint');
        const text = container.textContent ?? '';
        expect(text).toContain('Pietra Tonante (Superiore)');
        expect(text).toContain('Ampolla d\'Acido (Superiore)');
        expect(text).toContain("Fuoco dell'Alchimista (Superiore)");
        expect(text).not.toMatch(/Greater (Thunderstone|Acid Flask|Alchemist's Fire)/);
    });

    it('Folla di Leshy del Mais (FL10): anteprima Élite con i danni in italiano', async () => {
        await renderArchive('corn-leshy-throng');
        const elite = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === itDict['gm.adjust.elite']) as HTMLButtonElement;
        await act(async () => { elite.click(); });
        const preview = container.querySelector('.gm-adjust-preview')!.textContent ?? '';
        expect(preview).toContain('1d6 danni contundenti → 1d6+4 danni contundenti');
        expect(preview).not.toMatch(/bludgeoning|damage/);
    });

    it('Bestia Intagliata (QA n242 FL8): a destra della freccia restano il tipo e l\'effetto del Colpo', async () => {
        await renderArchive('carved-beast');
        const elite = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === itDict['gm.adjust.elite']) as HTMLButtonElement;
        await act(async () => { elite.click(); });
        const rows = Array.from(container.querySelectorAll('.gm-adjust-changes tr')).map(r => (r.textContent ?? '').replace(/\s+/g, ' ').trim());
        const statue = rows.find(r => /Statua/.test(r) && /2d8/.test(r));
        expect(statue, rows.join(' | ')).toMatch(/2d8\+5 contundente più Sgambettare → 2d8\+7 contundente più Sgambettare$/);
    });

    it('QA n242 FL8, tutte le forme: il valore dopo la freccia ha gli stessi pezzi di quello prima', () => {
        for (const damage of [
            '2d8+5 bludgeoning plus knockdown',
            '1d6+2 piercing plus 3d6 persistent bleed plus push 10 feet',
            '2d6 fire plus grab',
            '1d10+4 slashing plus improved grab',
            '3d6 cold plus 1d6 splash cold',
            '1d4 piercing plus fleas',
        ]) {
            for (const delta of [2, -2]) {
                const from = monsterDamageTextIt(damage);
                const to = monsterDamageTextIt(adjustAttackDamage(damage, delta));
                expect(to.split(' più ').length, `${damage} → ${to}`).toBe(from.split(' più ').length);
                // solo il primo numero cambia: il resto del testo è identico
                expect(to.replace(/^\d+d\d+(?:[+-]\d+)?/, ''), damage).toBe(from.replace(/^\d+d\d+(?:[+-]\d+)?/, ''));
            }
        }
    });
});
