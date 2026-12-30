// @vitest-environment happy-dom
/**
 * UX-L1 «Bersagli di tocco» (S01, S04), DOM reale:
 * - i tre pallini dei Punti Eroe sono `button` con nome accessibile («Punto eroe N di 3») e `aria-pressed`; il clic cambia i punti (a cascata);
 * - la casella «incantesimo distintivo» ha un nome accessibile (en/it) ed e' dentro una `label` (tutta l'area attiva la casella).
 * L'area di tocco in pixel e' CSS: happy-dom non fa il layout. Per i Punti Eroe si controllano qui le misure scritte nei fogli;
 * che l'area riceva davvero il tocco si prova nel browser. In fondo al blocco dei pallini: le caselle delle carte di runa (lotto 3B).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';
import type { LoadedSpell } from '../../data/pf2e-loader';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    HeroPointDots: typeof import('./CombatColumn').HeroPointDots;
    SpellRow: typeof import('./SpellRow').SpellRow;
    RuneCardCheck: typeof import('./RuneCardCheck').RuneCardCheck;
    WeaponOptionsModal: typeof import('./WeaponOptionsModal').WeaponOptionsModal;
    getWeapons: typeof import('../../data/pf2e-loader').getWeapons;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    createEmptyCharacter: () => Character;
    getSpells: () => LoadedSpell[];
    en: Record<string, string>;
    it: Record<string, string>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    // Import in sequenza come EffectLibraryPickerDuration.dom.test.tsx (in parallelo i cicli tra moduli possono non risolversi)
    const types = await import('../../types');
    const combat = await import('./CombatColumn');
    const row = await import('./SpellRow');
    const lang = await import('../../hooks/useLanguage');
    const data = await import('../../data');
    const en = await import('../../i18n/en');
    const it = await import('../../i18n/it');
    const i18n = await import('../../data/i18n');
    const check = await import('./RuneCardCheck');
    const weaponModal = await import('./WeaponOptionsModal');
    const loader = await import('../../data/pf2e-loader');
    await i18n.loadContentTranslations();
    m = {
        RuneCardCheck: check.RuneCardCheck, WeaponOptionsModal: weaponModal.WeaponOptionsModal,
        getWeapons: loader.getWeapons,
        HeroPointDots: combat.HeroPointDots, SpellRow: row.SpellRow, LanguageProvider: lang.LanguageProvider,
        createEmptyCharacter: types.createEmptyCharacter as () => Character, getSpells: data.getSpells as () => LoadedSpell[],
        en: en.en as Record<string, string>, it: it.it as Record<string, string>,
    };
}, 300_000);

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

describe('S01: pallini dei Punti Eroe', () => {
    const render = async (heroPoints: number, onClick: (index: number) => void, interactive = true, dict: 'en' | 'it' = 'it') => {
        await act(async () => {
            root.render(<m.HeroPointDots heroPoints={heroPoints} onClick={onClick} interactive={interactive} t={key => m[dict][key] ?? key} />);
        });
        return [...container.querySelectorAll<HTMLButtonElement>('button.hero-point-icon')];
    };

    it('tre button con nome accessibile localizzato e aria-pressed', async () => {
        const buttons = await render(2, () => undefined);
        expect(buttons).toHaveLength(3);
        expect(buttons.map(b => b.getAttribute('aria-label'))).toEqual(['Punto eroe 1 di 3', 'Punto eroe 2 di 3', 'Punto eroe 3 di 3']);
        expect(buttons.map(b => b.getAttribute('aria-pressed'))).toEqual(['true', 'true', 'false']);
        expect(buttons.every(b => b.type === 'button')).toBe(true);
        const english = await render(0, () => undefined, true, 'en');
        expect(english[0].getAttribute('aria-label')).toBe('Hero Point 1 of 3');
    });

    it('il clic su un pallino invia il suo indice (la cascata e\' di CombatColumn)', async () => {
        const onClick = vi.fn();
        const buttons = await render(1, onClick);
        await act(async () => { buttons[2].click(); });
        await act(async () => { buttons[0].click(); });
        expect(onClick.mock.calls.map(call => call[0])).toEqual([2, 0]);
    });

    it('senza gestore i pallini sono disabilitati (sola lettura)', async () => {
        const onClick = vi.fn();
        const buttons = await render(1, onClick, false);
        expect(buttons.every(b => b.disabled)).toBe(true);
        await act(async () => { buttons[1].click(); });
        expect(onClick).not.toHaveBeenCalled();
    });
});

/**
 * Misure dei pallini scritte nei fogli (happy-dom non fa il layout). Richiesta dell'utente (lotto 3B): pallini piu' grandi anche a
 * vista; area di tocco >= 24 px su desktop e >= 44 px sul telefono, senza che le aree di due pallini vicini si sovrappongano.
 */
describe('Punti Eroe: misure a vista e area di tocco', () => {
    const rules = (file: string) => [...readFileSync(`src/styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .map(match => ({ selectors: match[1].split(',').map(s => s.trim()), body: match[2] }));
    /** L'ultimo valore di `prop` fra le regole che hanno esattamente quel selettore. */
    const value = (file: string, selector: string, prop: string) => {
        const found = rules(file).filter(r => r.selectors.includes(selector))
            .flatMap(r => [...r.body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'g'))].map(m_ => m_[1].trim()));
        expect(found.length, `${file}: ${selector} { ${prop} }`).toBeGreaterThan(0);
        return found[found.length - 1];
    };
    const px = (text: string) => Number.parseFloat(text);
    /** `inset: -6px -2px` -> sporgenza verticale e orizzontale dell'area di tocco */
    const inset = (text: string) => {
        const [v, h = v] = text.split(/\s+/);
        return { v: -px(v), h: -px(h) };
    };

    it.each([
        { dove: 'desktop', file: 'desktop.css', prefisso: '', vista: 20, tocco: 24 },
        { dove: 'telefono', file: 'mobile-character-sheet.css', prefisso: '.mobile-sheet-content ', vista: 26, tocco: 44 },
    ])('$dove: pallino >= $vista px a vista, area di tocco >= $tocco px, aree non sovrapposte', ({ file, prefisso, vista, tocco }) => {
        const width = px(value(file, `${prefisso}.hero-point-icon`, 'width'));
        const height = px(value(file, `${prefisso}.hero-point-icon`, 'height'));
        const out = inset(value(file, `${prefisso}.hero-point-icon::after`, 'inset'));
        const gap = px(value(file, `${prefisso}.hero-points-icons`, 'gap'));
        expect(width).toBeGreaterThanOrEqual(vista);
        expect(height).toBe(width);
        expect(width + 2 * out.h).toBeGreaterThanOrEqual(tocco);
        expect(height + 2 * out.v).toBeGreaterThanOrEqual(tocco);
        expect(gap).toBeGreaterThanOrEqual(2 * out.h);
    });
});

/**
 * Caselle con area di tocco di 44 px (lotto 3B): l'area in piu' e' una `label`, quindi attiva davvero la casella. Nelle carte di
 * runa la carta intera ha gia' un suo clic: un tocco deve cambiare la runa una volta sola.
 */
describe('carte di runa: un tocco sulla casella o sulla sua area cambia la runa una volta sola', () => {
    async function renderCheck(disabled: boolean) {
        const onChange = vi.fn();
        const onCard = vi.fn();
        await act(async () => {
            root.render(<div onClick={onCard}><m.RuneCardCheck checked={false} disabled={disabled} onChange={onChange} /></div>);
        });
        return {
            onChange, onCard,
            area: container.querySelector<HTMLLabelElement>('label.rune-card-check')!,
            box: container.querySelector<HTMLInputElement>('label.rune-card-check input[type="checkbox"]')!,
        };
    }

    it('area intorno alla casella e casella stessa: un solo cambio, il clic non arriva alla carta', async () => {
        const { onChange, onCard, area, box } = await renderCheck(false);
        await act(async () => { area.click(); });
        expect(onChange).toHaveBeenCalledTimes(1);
        await act(async () => { box.click(); });
        expect(onChange).toHaveBeenCalledTimes(2);
        expect(onCard).not.toHaveBeenCalled();
    });

    it('casella disabilitata (posti runa finiti): nessun cambio', async () => {
        const { onChange, onCard, area } = await renderCheck(true);
        await act(async () => { area.click(); });
        expect(onChange).not.toHaveBeenCalled();
        expect(onCard).not.toHaveBeenCalled();
    });

    it('nella finestra delle opzioni arma: area, casella e nome scelgono e tolgono la runa', async () => {
        const weapon = m.getWeapons().find(w => w.name === 'Longsword')!;
        await act(async () => {
            root.render(
                <m.LanguageProvider>
                    <m.WeaponOptionsModal character={m.createEmptyCharacter()} weapon={weapon}
                        equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1, runes: { potencyRune: 1 } }} onClose={() => undefined} onSave={() => undefined} />
                </m.LanguageProvider>,
            );
        });
        const card = () => container.querySelector<HTMLElement>('.property-rune-card')!;
        const selected = () => card().classList.contains('selected');
        expect(card(), 'elenco delle rune di proprieta\'').not.toBeNull();
        expect(selected()).toBe(false);
        for (const selector of ['label.rune-card-check', 'label.rune-card-check input', '.rune-name']) {
            await act(async () => { card().querySelector<HTMLElement>(selector)!.click(); });
            expect(selected(), `${selector}: scelta`).toBe(true);
            await act(async () => { card().querySelector<HTMLElement>(selector)!.click(); });
            expect(selected(), `${selector}: tolta`).toBe(false);
        }
    });
});

describe('S04: casella «incantesimo distintivo»', () => {
    async function renderRow(language: 'en' | 'it') {
        try { localStorage.setItem('pf2e-language', language); } catch { /* ignorato */ }
        const spell = m.getSpells().find(s => s.rank === 1 && !s.traits?.includes('cantrip'))!;
        expect(spell, 'un incantesimo di rango 1').toBeDefined();
        const character = m.createEmptyCharacter();
        const spellcasting = { spellcastingType: 'spontaneous', tradition: 'arcane', ability: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } } } as unknown as NonNullable<Character['spellcasting']>;
        const noop = () => undefined;
        const handlers = {
            handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop,
            handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop,
            getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop,
        };
        await act(async () => {
            root.render(
                <m.LanguageProvider>
                    <m.SpellRow spell={spell} slotRank={1} character={character} spellcasting={spellcasting} focusSpells={[]} variantActions={{}}
                        canMakeSignature={() => true} handlers={handlers} />
                </m.LanguageProvider>,
            );
        });
        return spell;
    }

    it('la casella ha un nome accessibile con il nome dell\'incantesimo (it e en) ed e\' dentro una label', async () => {
        const spell = await renderRow('it');
        const box = container.querySelector<HTMLInputElement>('.spell-row-signature input[type="checkbox"]')!;
        expect(box, 'casella distintivo').not.toBeNull();
        const label = box.getAttribute('aria-label') ?? '';
        expect(label.startsWith('Incantesimo distintivo: ')).toBe(true);
        expect(label.length).toBeGreaterThan('Incantesimo distintivo: '.length);
        expect(box.closest('label.spell-row-signature')).not.toBeNull();
        act(() => { root.unmount(); });
        root = createRoot(container);
        await renderRow('en');
        const boxEn = container.querySelector<HTMLInputElement>('.spell-row-signature input[type="checkbox"]')!;
        expect(boxEn.getAttribute('aria-label')).toBe(`Signature Spell: ${spell.name}`);
    });
});
