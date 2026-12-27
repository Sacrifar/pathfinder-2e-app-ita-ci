import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { LanguagePickerModal } from './LanguagePickerModal';

// Real provider (the suite runs with isolate:false: a module mock of useLanguage is not reliable across files);
// the language is read from localStorage when the provider mounts
let language: 'en' | 'it' = 'en';
beforeEach(() => { language = 'en'; vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const render = (patch: Partial<Parameters<typeof LanguagePickerModal>[0]> = {}) => renderToStaticMarkup(
    <LanguageProvider>
        <LanguagePickerModal title="Languages 1" fixed={['Common']} takenElsewhere={['Draconic']} current="" onApply={vi.fn()} onClose={vi.fn()} {...patch} />
    </LanguageProvider>);

describe('language picker modal', () => {
    it('is a dialog with search, rarity chips, the hide-known switch on and a Confirm button disabled until a pick', () => {
        const markup = render();
        expect(markup).toContain('role="dialog"');
        expect(markup).toContain('type="search"');
        expect(markup).toContain('aria-pressed="true">All</button>');
        for (const label of ['Common', 'Uncommon', 'Rare', 'Secret']) expect(markup).toContain(`>${label}</button>`);
        expect(markup).toMatch(/<input type="checkbox" checked=""/);
        expect(markup).toContain('disabled="">Confirm</button>');
        expect(markup).not.toContain('<select');
        expect(markup).not.toContain('language-picker-remove');
    });

    it('hides automatic and other-slot languages by default and lists the rest alphabetically', () => {
        const markup = render();
        expect(markup).not.toContain('<span class="item-name">Common</span>');
        expect(markup).not.toContain('<span class="item-name">Draconic</span>');
        const names = [...markup.matchAll(/<span class="item-name">([^<]+)<\/span>/g)].map(m => m[1]);
        expect(names.length).toBeGreaterThan(80);
        expect(names).toEqual([...names].sort(new Intl.Collator('en', { sensitivity: 'base' }).compare));
    });

    it('preselects the slot value, marks it as current and offers to remove it', () => {
        const markup = render({ current: 'Elven' });
        expect(markup).toMatch(/aria-pressed="true"[^>]*><span class="item-header"><span class="item-name">Elven<\/span>/);
        expect(markup).toContain('>Current</span>');
        expect(markup).toContain('>Remove language</button>');
        expect(markup).not.toContain('disabled="">Confirm</button>');
    });

    it('shows Italian names, rarities and buttons in Italian, sorted in Italian', () => {
        language = 'it';
        const markup = render({ current: 'Shadowtongue' });
        expect(markup).toContain("Lingua d&#x27;Ombra");
        expect(markup).toContain('>Non comuni</button>');
        expect(markup).toContain('>Rimuovi lingua</button>');
        expect(markup).toContain('>Annulla</button>');
        expect(markup).toContain('>Conferma</button>');
        const names = [...markup.matchAll(/<span class="item-name">([^<]+)<\/span>/g)].map(m => m[1].replace('&#x27;', "'"));
        expect(names).toEqual([...names].sort(new Intl.Collator('it', { sensitivity: 'base' }).compare));
    });

    it('shows the known / capacity counter with Common included and previews the pending pick', () => {
        const none = render({ totalSlots: 3, takenElsewhere: ['Draconic'] });
        expect(none).toContain('Languages known:');
        expect(none).toContain('>2/4</span>'); // Common + Draconic, 2 slots still free
        expect(none).toContain('Automatic (Common included): 1 · chosen: 1/3');
        const picked = render({ totalSlots: 3, takenElsewhere: ['Draconic'], current: 'Elven' });
        expect(picked).toContain('>3/4</span>');
        expect(picked).toContain('chosen: 2/3');
    });

    it('has no counter when the slot total is unknown, and the counter is localized', () => {
        expect(render()).not.toContain('language-picker-count"');
        language = 'it';
        const markup = render({ totalSlots: 1, takenElsewhere: [], current: 'Elven' });
        expect(markup).toContain('Lingue conosciute:');
        expect(markup).toContain('Automatiche (Comune inclusa): 1 · scelte: 1/1');
        expect(markup).toContain('>2/2</span>');
    });
});
