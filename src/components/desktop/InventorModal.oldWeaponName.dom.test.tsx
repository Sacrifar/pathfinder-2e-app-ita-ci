// @vitest-environment happy-dom
/**
 * InventorModal, arma scelta per il Potenziamento Offensivo dell'innovazione d'armatura: il nome mostrato (tendina e riga
 * dell'Esplosione distraente) è quello ricomposto, perché le schede salvate prima tengono sulla voce le parole di allora.
 * Il valore della scelta è la VOCE dello zaino (instanceId), non più il nome (QA E1-8).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes, getWeapons } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getInventorInnovation } from '../../utils/inventorInnovation';
import { InventorModal } from './InventorModal';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

describe('Inventore: arma del Potenziamento Offensivo con un nome salvato vecchio', () => {
    it('l’etichetta è il nome ricomposto, il valore è la voce dello zaino', async () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const old = '+2 Colpitore Maggiore Spada Lunga';
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Inventor')!.id, level: 12,
            classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            equipment: [{ id: sword.id, instanceId: 'sw', name: old, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }],
        } as unknown as Character);
        expect(getInventorInnovation(c)?.id).toBe('armor');
        await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
        const option = Array.from(document.body.querySelectorAll('option')).find(o => o.getAttribute('value') === 'sw');
        expect(option, 'voce dell’arma impugnata').toBeTruthy();
        expect(option!.textContent).toBe(`${sword.nameIt} +2 (Colpo Potente Superiore)`);
    });

    const sheet = (equipment: Array<{ instanceId: string; name: string; wielded?: boolean }>, saved?: string): Character => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        return recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Inventor')!.id, level: 12,
            classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            ...(saved ? { inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: saved } } : {}),
            equipment: equipment.map(e => ({ id: sword.id, instanceId: e.instanceId, name: e.name, bulk: 1, invested: false, worn: false, ...(e.wielded === false ? {} : { wielded: { hands: 1 } }) })),
        } as unknown as Character);
    };
    /** La tendina dell'arma potenziata: valore mostrato, voci (valore → testo) e scelte salvate quando si cambia */
    const dropdown = async (c: Character) => {
        const saved: Character[] = [];
        await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={next => saved.push(next)} initialTab="innovation" />); });
        const select = document.body.querySelector('select.inventor-armor-boost-weapon') as HTMLSelectElement;
        return { select, saved, options: Array.from(select.options).map(o => [o.value, o.textContent]) };
    };

    it('scheda col nome salvato: la voce scelta resta selezionata anche se riposta', async () => {
        const c = sheet([{ instanceId: 'a', name: 'Longsword', wielded: false }, { instanceId: 'b', name: 'Longsword' }], 'Longsword');
        // la migrazione prende quella in mano; qui si sceglie quella riposta
        const { select } = await dropdown({ ...c, inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'a' } });
        expect(select.value).toBe('a');
        expect(select.selectedOptions[0].textContent).not.toBe('—');
    });

    it('due copie con lo stesso nome si distinguono, e scegliendo si salva la voce', async () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const { select, saved, options } = await dropdown(sheet([{ instanceId: 'a', name: 'Longsword' }, { instanceId: 'b', name: 'Longsword' }]));
        expect(options).toEqual([['', '—'], ['a', `${sword.nameIt} · 1`], ['b', `${sword.nameIt} · 2`]]);
        await act(async () => { select.value = 'b'; select.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(saved.at(-1)?.inventorWeaponChoices?.armorBoostWeapon).toBe('b');
    });

    it('scelta di un’arma che non c’è più: «Nessuna arma designata», non «—», e il valore resta', async () => {
        const { select } = await dropdown(sheet([{ instanceId: 'a', name: 'Longsword' }], 'inst-venduta'));
        expect(select.value).toBe('inst-venduta');
        expect(select.selectedOptions[0].textContent).toBe((itDict as Record<string, string>)['designated.none']);
    });

    it('anche la riga dell’Esplosione distraente mostra il nome ricomposto dell’arma scelta', async () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const old = '+2 Colpitore Maggiore Spada Lunga';
        const feat = getFeats().find(f => f.name === 'Distracting Explosion')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Inventor')!.id, level: 12,
            classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            feats: [{ featId: feat.rawId || feat.id, level: 8, source: 'class' }],
            inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: old },
            equipment: [{ id: sword.id, instanceId: 'sw', name: old, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }],
        } as unknown as Character);
        await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="feats" />); });
        const notes =Array.from(document.body.querySelectorAll('.inventor-mod-slot-note')).map(n => n.textContent ?? '');
        const line = notes.find(text => text.includes((itDict as Record<string, string>)['invDistract.boosted']));
        expect(line, notes.join(' | ')).toBeTruthy();
        expect(line).toContain(`${sword.nameIt} +2 (Colpo Potente Superiore)`);
        expect(line).not.toContain('Colpitore');
    });
});
