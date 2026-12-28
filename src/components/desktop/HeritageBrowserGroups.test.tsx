import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries } from '../../data';
import { HeritageBrowser } from './HeritageBrowser';

// S23: due gruppi con intestazione nella scelta del retaggio; niente «(BB)» nei nomi mostrati.
const lang = { value: 'en' as 'en' | 'it' };
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => lang.value, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); lang.value = 'en'; });
const render = () => renderStatic(<LanguageProvider><HeritageBrowser ancestryId={ancestries.find(a => a.name === 'Human')!.id} onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>);

describe('HeritageBrowser: gruppi', () => {
    it('Umano EN: intestazioni «Of the ancestry» e «Versatile», nomi senza «(BB)»', () => {
        const markup = render();
        expect(markup).toContain('>Of the ancestry<');
        expect(markup).toContain('>Versatile<');
        expect(markup).not.toContain('(BB)');
        expect(markup.indexOf('>Of the ancestry<')).toBeLessThan(markup.indexOf('>Versatile<'));
        expect(markup).toContain('>Warden Human<');
    });
    it('Umano IT: «Della stirpe» e «Versatili»', () => {
        lang.value = 'it';
        const markup = render();
        expect(markup).toContain('>Della stirpe<');
        expect(markup).toContain('>Versatili<');
    });
});
