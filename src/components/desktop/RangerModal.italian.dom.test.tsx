/** Forza Animale: il menu delle armi da cui prendere le rune scrive il nome italiano dell'oggetto, non quello salvato nello zaino. */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getWeapons } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { classes } from '../../data';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types/character';
import { RangerModal } from './RangerModal';

beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => undefined;

describe('RangerModal in italiano', () => {
    it('mostra il nome della prima preda anche senza designazioni precedenti', () => {
        const character = { ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Ranger')!.id };
        const html = renderToStaticMarkup(<LanguageProvider><RangerModal isOpen onClose={noop} character={character} onCharacterUpdate={noop} /></LanguageProvider>);
        expect(html).toContain('placeholder="Nome della preda"');
        expect(html).toContain('0/1');
        expect(character.rangerHuntPrey).toBeUndefined();
    });

    it('le fonti delle rune di Forza Animale', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const character = {
            ...createEmptyCharacter(), level: 6, classId: classes.find(c => c.name === 'Ranger')!.id,
            feats: [{ featId: 'animal-strength', level: 6, source: 'class', slotType: 'class' }],
            equipment: ['sw1', 'sw2'].map(instanceId => ({ id: sword.id, name: 'Longsword', instanceId, quantity: 1, invested: false, runes: { potencyRune: 1 } })),
        } as unknown as Character;
        const html = renderToStaticMarkup(<LanguageProvider><RangerModal isOpen onClose={noop} character={character} onCharacterUpdate={noop} initialTab="feats" /></LanguageProvider>).replace(/<!-- -->/g, '');
        expect(html).toContain('<option value="sw1">Spada d&#x27;Arme +1</option>');
        expect(html).toContain('<option value="sw2">Spada d&#x27;Arme +1 · 2</option>');
    });
});
