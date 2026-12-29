import { describe, expect, it } from 'vitest';
import { pwaManifest } from '../../vite.config';

describe('PWA manifest', () => {
    it('keeps the whole origin in scope so share links open in the installed app', () => {
        expect(pwaManifest.id).toBe('/');
        expect(pwaManifest.start_url).toBe('/');
        expect(pwaManifest.scope).toBe('/');
        expect(pwaManifest.display).toBe('standalone');
    });

    it('asks the browser to capture links and reuse the open window', () => {
        expect(pwaManifest.handle_links).toBe('preferred');
        expect(pwaManifest.launch_handler).toEqual({ client_mode: ['navigate-existing', 'auto'] });
    });

    it('keeps installable icons', () => {
        const sizes = (pwaManifest.icons ?? []).map(icon => icon.sizes);
        expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    });
});
