// @vitest-environment happy-dom
/**
 * ExemplarModal (SF2 ex-testi): in italiano la scheda Talenti e la scheda Scintilla non mostrano slug o nomi inglesi,
 * né i refusi «icon»/«ikons»; la scheda Talenti elenca solo talenti Esemplare attivi al livello.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { loadContentTranslations } from '../../data/i18n';
import { IKON } from '../../utils/exemplarImmanence';
import { ExemplarModal } from './ExemplarModal';
const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: lang.value,
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
    }),
}));
vi.mock('./PlanChoiceSummary', () => ({ PlanChoiceSummary: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(async () => { await loadContentTranslations(); });

function character(level: number): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    c.exemplarIkons = { selectedIkons: [IKON.bands, IKON.scar, IKON.blade], activeIkon: IKON.bands };
    c.feats = [
        { featId: 'hurl-at-the-horizon', level: 2, source: 'class' },
        { featId: 'additional-ikon', level: 10, source: 'class' },
        { featId: 'fleet', level: 3, source: 'general' },
        { featId: 'shield-block', level: 3, source: 'general' },
    ];
    return c;
}

let container: HTMLDivElement;
let root: Root;

async function open(level: number, tab: 'overview' | 'ikons' | 'spark' | 'feats'): Promise<string> {
    await act(async () => {
        root.render(<ExemplarModal isOpen onClose={() => undefined} character={character(level)} onCharacterUpdate={() => undefined} />);
    });
    const index = ['overview', 'ikons', 'spark', 'feats'].indexOf(tab);
    const tabButton = Array.from(document.body.querySelectorAll('button.exemplar-tab'))[index] as HTMLButtonElement;
    await act(async () => { tabButton.click(); });
    return document.body.textContent ?? '';
}

describe('ExemplarModal: testi localizzati', () => {
    beforeEach(() => {
        lang.value = 'it';
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
    });

    it('scheda Talenti a L9 in italiano: «Scagliare verso l\'Orizzonte», non Ikon Aggiuntivo (preso al 10), né Fleet né Scudo', async () => {
        const text = await open(9, 'feats');
        expect(text).toContain('Scagliare verso l\'Orizzonte');
        expect(text).not.toMatch(/Hurl At The Horizon|Hurl at the Horizon|Additional Ikon|Ikon Aggiuntivo|Fleet|Shield Block/);
        expect(document.body.querySelectorAll('.feat-item')).toHaveLength(1);
    });

    it('scheda Talenti a L10: compare «Ikon Aggiuntivo»', async () => {
        const text = await open(10, 'feats');
        expect(text).toContain('Ikon Aggiuntivo');
        expect(document.body.querySelectorAll('.feat-item')).toHaveLength(2);
    });

    it('scheda Talenti in inglese: nomi dei dati', async () => {
        lang.value = 'en';
        const text = await open(10, 'feats');
        expect(text).toContain('Hurl at the Horizon');
        expect(text).toContain('Additional Ikon');
        expect(text).not.toMatch(/Hurl At The Horizon|Fleet|Shield Block/);
    });

    it('scheda Scintilla in italiano: niente «Spark Transcendence», «Shift Immanence», «icon», «Ikons»', async () => {
        const text = await open(10, 'spark');
        expect(text).toContain('Scintilla della Trascendenza');
        expect(text).toContain('Spostare l\'Immanenza');
        expect(text).toContain('Scagliare verso l\'Orizzonte');
        expect(text).not.toMatch(/Spark Transcendence|Shift Immanence|Hurl At The Horizon|\bicon\b|Ikons/);
    });

    describe('scheda Scintilla: Scintilla Energizzata, Anima Santificata, epiteto di dominio', () => {
        const withSpark = (level: number): Character => ({
            ...character(level),
            exemplarEpithets: { dominion: 'dancer-in-the-seasons' },
            feats: [
                ...character(level).feats,
                { featId: 'energized-spark', level: 4, source: 'class', choices: ['fire', 'cold'] },
                { featId: 'sanctified-soul', level: 4, source: 'class', choices: ['holy'] },
            ],
        });
        const openSpark = async (): Promise<{ text: string; options: string[] }> => {
            await act(async () => {
                root.render(<ExemplarModal isOpen onClose={() => undefined} character={withSpark(10)} onCharacterUpdate={() => undefined} />);
            });
            const tabButton = Array.from(document.body.querySelectorAll('button.exemplar-tab'))[2] as HTMLButtonElement;
            await act(async () => { tabButton.click(); });
            return {
                text: document.body.textContent ?? '',
                options: Array.from(document.body.querySelectorAll('.spark-epithet-energized option, .spark-energized option')).map(o => o.textContent ?? ''),
            };
        };

        it('in italiano: nomi di talenti, Colpo Spirituale e tratti in italiano, option dei select comprese', async () => {
            const { text, options } = await openSpark();
            expect(text).toContain('Scintilla Energizzata dall\'epiteto di dominio');
            expect(text).toContain('Scintilla Energizzata attiva');
            expect(text).toContain('Anima Santificata: il personaggio ha il tratto sacro');
            expect(text).toContain('Colpo Spirituale');
            expect(text).toContain('«santificati»');
            expect(text).not.toMatch(/Energized Spark|Sanctified Soul|Spirit Striking|sanctified|\(holy\)|danno spirito[^s]/i);
            expect(options).toEqual(expect.arrayContaining(['fuoco', 'freddo', 'vuoto', 'legno']));
            expect(options.join('|')).not.toMatch(/\b(fire|cold|void|wood)\b/);
        });

        it('in inglese invariato: nomi dei talenti e tratti grezzi', async () => {
            lang.value = 'en';
            const { text, options } = await openSpark();
            expect(text).toContain('Energized Spark from the dominion epithet');
            expect(text).toContain('Active Energized Spark (spirit damage)');
            expect(text).toContain('Sanctified Soul: your character has the holy trait');
            expect(options).toEqual(expect.arrayContaining(['fire', 'cold']));
        });
    });

    it('panoramica e scheda Ikon in italiano: niente «icon», «Ikons», «icona»', async () => {
        for (const tab of ['overview', 'ikons'] as const) {
            const text = await open(10, tab);
            expect(text, tab).not.toMatch(/\bicon\b|Ikons|[Ii]cona\b(?! Aggiuntiva)/);
        }
    });
});
