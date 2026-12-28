// @vitest-environment happy-dom
/** La description di un'offerta a regole si legge nella riga «Dagli alleati» e sulla carta, chiusa di partenza, nella lingua scelta. */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { it as italiano } from '../../i18n/it';
import { en as inglese } from '../../i18n/en';
import { createEmptyCharacter, type Character } from '../../types/character';
import { buildAllyRulesEffectDef, getAllyBuffEntry } from '../../data/allyBuffCatalog';
import { ALLY_BUFF_DESCRIPTIONS_IT } from '../../data/allyBuffDescriptionsIt';
import { acceptAllyOffer } from '../../utils/allyEffects';
import type { ReceivedOffer } from '../../utils/allyOffers';
import { AllyOffersSection } from './SituationalEffectsPanel';
import { ActiveConditions } from './ActiveConditions';
import { AllyEffectDescription } from './AllyEffectDescription';
import * as effectLibrary from '../../data/effectLibrary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const noop = () => undefined;
let language: 'it' | 'en' = 'it';

beforeAll(() => {
    // Spie e non vi.mock: con isolate:false il componente può essere già in cache
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => (language === 'it' ? italiano : inglese)[key] ?? key, language })) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); language = 'it'; });

async function render(node: React.ReactElement) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(node); });
}

const KEY = 'aura:champion:divine-health';
const offer: ReceivedOffer = { key: KEY, kind: 'aura', fromUid: 'u-luisa', fromName: 'Luisa' };
const hero = (): Character => ({ ...createEmptyCharacter(), level: 5 });
const card = (c: Character) => <ActiveConditions character={c} onRemoveCondition={noop} onUpdateConditionValue={noop} onRemoveBuff={noop} onUpdateBuffDuration={noop} />;

const details = () => container.querySelector<HTMLDetailsElement>('details.ally-description');

describe('description di un\'offerta a regole', () => {
    it('riga «Dagli alleati»: dettaglio chiuso, fuori dalla spunta, col testo italiano', async () => {
        await render(<AllyOffersSection character={hero()} offers={[offer]} onAccept={noop} />);
        expect(details()?.open).toBe(false);
        expect(details()?.closest('label')).toBeNull();
        expect(details()?.querySelector('summary')?.textContent).toBe(italiano['effects.descriptionToggle']);
        expect(details()?.querySelector('p')?.textContent).toBe(ALLY_BUFF_DESCRIPTIONS_IT[KEY]);
    });

    it('riga in inglese: il testo inglese', async () => {
        language = 'en';
        await render(<AllyOffersSection character={hero()} offers={[offer]} onAccept={noop} />);
        expect(details()?.querySelector('p')?.textContent).toBe(getAllyBuffEntry(KEY)!.description);
    });

    it('carta dell\'effetto accettato: dettaglio chiuso col testo italiano; un effetto di libreria non lo ha', async () => {
        await render(card(acceptAllyOffer(hero(), offer)));
        expect(details()?.open).toBe(false);
        expect(details()?.querySelector('p')?.textContent).toBe(ALLY_BUFF_DESCRIPTIONS_IT[KEY]);
        expect(container.textContent).toContain(italiano['effects.note.divineHealthFlat']);
        await act(async () => { root.unmount(); });
        container.remove();
        await render(card(acceptAllyOffer(hero(), { key: 'spell:bless', kind: 'spell', fromUid: 'u-anna', fromName: 'Anna' })));
        expect(container.querySelector('.library-effect-card')).not.toBeNull();
        expect(details()).toBeNull();
    });

    it('senza la traduzione l\'inglese si vede lo stesso; in italiano niente testo inglese', async () => {
        const def = buildAllyRulesEffectDef(getAllyBuffEntry(KEY)!)!;
        const spy = vi.spyOn(effectLibrary, 'getEffectById').mockReturnValue({ ...def, descriptionIt: undefined });
        language = 'en';
        await render(<AllyEffectDescription effectId={def.id} />);
        expect(details()?.querySelector('p')?.textContent).toBe(def.description);
        await act(async () => { root.unmount(); });
        container.remove();
        language = 'it';
        await render(<AllyEffectDescription effectId={def.id} />);
        expect(details()).toBeNull();
        spy.mockRestore();
    });

    it('le note «a mano» sono righe della carta', () => {
        const expected: Record<string, string> = {
            'aura:champion:divine-health': 'effects.note.divineHealthFlat',
            'ability:guardian:blanket-defense': 'effects.note.allyShieldBlock',
            'ability:champion:greater-security': 'effects.note.allyShieldBlock',
            'aura:thaumaturge:shield-paragon': 'effects.note.allyShieldBlock',
            'aura:item:hexwise-banner': 'effects.note.hexwiseFirstInstance',
            'aura:item:hexwise-banner-major': 'effects.note.hexwiseFirstInstance',
            'aura:kineticist:water-aura-junction': 'effects.note.waterJunctionFires',
        };
        for (const [key, note] of Object.entries(expected)) {
            expect(buildAllyRulesEffectDef(getAllyBuffEntry(key)!)!.noteKeys, key).toContain(note);
            expect(italiano[note], note).toBeTruthy();
            expect(inglese[note], note).toBeTruthy();
        }
    });
});
