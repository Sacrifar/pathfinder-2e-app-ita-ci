// @vitest-environment happy-dom
/**
 * Carapace Litico del Mantello Monolito (fix-investiti-2): una forma da battaglia che l'oggetto dà con un'attivazione sua, non con un
 * incantesimo. Dati dalla description di monolith-mantle(-greater).json: CA 20 + livello, 30/50 PF temporanei, Grande, Velocità 30 piedi,
 * percezione tellurica 60 piedi, costrutto; artiglio (portata 10 piedi) 4d10/5d10 taglienti, scheggia di cristallo (incremento 100 piedi)
 * 3d8/4d8 perforanti, attacco +27/+29, danno +17; volo 40/50 piedi solo col rotore attivo; una volta al giorno.
 */
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types/character';
import { getArmor, getGear } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { getBattleForms, getItemBattleForms, getBattleFormNameIt } from '../../data/battleForms';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getBattleFormFamilyOptions, getBattleFormFrequency, getBattleFormRankOptions, hasBattleFormTab } from '../../utils/battleFormTab';
import { computeBattleFormView } from '../../utils/battleFormView';
import { it as dictionary } from '../../i18n/it';
import { BattleFormTab } from './BattleFormTab';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const mantle = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = getGear().find(i => i.name === name)!;
    return { id: found.id, instanceId: `i-${name}`, name, bulk: 1, quantity: 1, worn: true, invested: true, ...extra } as EquippedItem;
};
const fighter = (level: number, ...equipment: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, equipment, hitPoints: { current: 200, max: 200, temporary: 0 } } as Character);
const families = (c: Character) => getBattleFormFamilyOptions(c).families.map(f => f.family);

describe('Carapace Litico: chi lo ha e cosa dà', () => {
    it('Mantello Monolito investito: la famiglia «Lithic Carapace» con la fonte «oggetto», rango 9; non investito: niente linguetta', () => {
        const c = fighter(17, mantle('Monolith Mantle'));
        const option = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Lithic Carapace')!;
        expect(option.sources).toEqual(['item']);
        expect(getBattleFormRankOptions(c, option.forms[0], 'item')).toEqual([9]);
        expect(families(c)).not.toContain('Greater Lithic Carapace');
        expect(hasBattleFormTab(fighter(17, mantle('Monolith Mantle', { invested: false })))).toBe(false);
        expect(families(fighter(20, mantle('Monolith Mantle (Greater)')))).toEqual(['Greater Lithic Carapace']);
    });

    it('le forme del mantello non sono nel catalogo Foundry né nell\'elenco di ripiego di chi non ha fonti', () => {
        expect(getBattleForms().some(f => f.family.includes('Lithic'))).toBe(false);
        const nobody = getBattleFormFamilyOptions(fighter(17));
        expect(nobody.fallbackAll).toBe(true);
        expect(nobody.families.map(f => f.family)).not.toContain('Lithic Carapace');
    });

    it('statistiche: CA 20 + livello, PF temporanei, Grande, Velocità, percezione tellurica, costrutto, i due Colpi', () => {
        const c = fighter(17, mantle('Monolith Mantle'));
        const def = getItemBattleForms().find(f => f.family === 'Lithic Carapace')!;
        const v = computeBattleFormView(c, { formId: def.id, rank: 9, source: 'item' })!;
        expect(v.ac?.base).toBe(37);
        expect(v.tempHp?.granted).toBe(30);
        expect(v.size).toBe('large');
        expect(v.speeds).toEqual({ land: 30 });
        expect(Object.keys(v.senses)).toEqual(['tremorsense']);
        expect(v.traits).toContain('construct');
        expect(v.flags).toMatchObject({ hasHands: true, canCast: true });
        expect(v.strikes.map(s => [s.slug, s.formBonus, s.damage.formula, s.damage.damageType, s.range?.incrementFt])).toEqual([
            ['claw', 27, '4d10+17', 'slashing', undefined],
            ['crystal-shard', 27, '3d8+17', 'piercing', 100],
        ]);
        const greater = getItemBattleForms().find(f => f.family === 'Greater Lithic Carapace')!;
        const g = computeBattleFormView(fighter(20, mantle('Monolith Mantle (Greater)')), { formId: greater.id, rank: 10, source: 'item' })!;
        expect([g.ac?.base, g.tempHp?.granted]).toEqual([40, 50]);
        expect(g.strikes.map(s => [s.formBonus, s.damage.formula])).toEqual([[29, '5d10+17'], [29, '4d8+17']]);
    });

    it('una volta al giorno; nome italiano «Carapace Litico»', () => {
        const c = fighter(17, mantle('Monolith Mantle'));
        const def = getItemBattleForms().find(f => f.family === 'Lithic Carapace')!;
        expect(getBattleFormFrequency(c, def, { source: 'item' }, k => dictionary[k as keyof typeof dictionary] ?? k)).toBe(dictionary['feats.frequencyInterval.day']);
        expect([getBattleFormNameIt(def), getBattleFormNameIt(getItemBattleForms()[1])]).toEqual(['Carapace Litico', 'Carapace Litico Superiore']);
    });
});

const Harness: React.FC<{ initial: Character }> = ({ initial }) => {
    const [c, setC] = useState(initial);
    latest = c;
    return <DiceRollerProvider><BattleFormTab character={c} onCharacterUpdate={next => { latest = next; setC(next); }} /></DiceRollerProvider>;
};

describe('linguetta Forma col Mantello Monolito', () => {
    it('mostra Ingombrante una volta e riduce anche il volo del rotore', async () => {
        localStorage.setItem('pf2e-language', 'it');
        const initial = { ...fighter(17, mantle('Monolith Mantle')), equippedArmor: getArmor().find(a => a.name === 'Lamellar Breastplate')!.id };
        await act(async () => { root.render(<LanguageProvider><Harness initial={initial} /></LanguageProvider>); });
        await act(async () => { (container.querySelector('.battle-form-picker .btn-primary') as HTMLElement).click(); });
        const details = () => container.querySelector('[data-stat="speeds"]')!.textContent!;
        expect(details()).toContain('7,5 m');
        expect(details()).toContain('volo 10,5 m');
        await act(async () => { (container.querySelector('[data-form-toggle="rotor"] input') as HTMLInputElement).click(); });
        expect(details()).toContain('Volo 10,5 m');
        expect(details().match(/Ingombrante -1,5 m/g)).toHaveLength(1);
    });

    it('attivando: forma dall\'oggetto, niente volo; acceso il rotore, volo 12 m; avviso sul lancio con la prova semplice', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => { root.render(<LanguageProvider><Harness initial={fighter(17, mantle('Monolith Mantle'))} /></LanguageProvider>); });
        expect(container.textContent).toContain('Carapace Litico');
        // nessun incantesimo da segnare con «Lancia»: l'attivazione è dell'oggetto
        expect(container.textContent).not.toContain(dictionary['battleForm.itemCastHint']);
        await act(async () => { (container.querySelector('.battle-form-picker .btn-primary') as HTMLElement).click(); });
        expect(latest.battleForm).toMatchObject({ rank: 9, source: 'item' });
        // i PF temporanei della forma arrivano al personaggio
        expect(latest.hitPoints.temporary).toBe(30);
        const speeds = () => container.querySelector('[data-stat="speeds"] .battle-form-stat-text')!.textContent;
        expect(speeds()).not.toContain('Volo');
        expect(container.querySelector('[data-form-note="battleForm.warn.lithicCarapaceCasting"]')!.textContent).toBe(dictionary['battleForm.warn.lithicCarapaceCasting']);
        const rotor = container.querySelector('[data-form-toggle="rotor"] input') as HTMLInputElement;
        expect(container.querySelector('[data-form-toggle="rotor"]')!.textContent).toContain('volo 12 m');
        await act(async () => { rotor.click(); });
        expect(speeds()).toContain('Volo 12 m');
        await act(async () => { rotor.click(); });
        expect(speeds()).not.toContain('Volo');
    });
});
