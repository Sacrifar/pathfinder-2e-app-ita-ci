// @vitest-environment happy-dom
/**
 * Divine Castigation (Chierico) nel pannello incantesimi: lo stesso selettore «Normale / Modifica» del Spell Trickster, sulle righe di Harm e di Heal, solo con il
 * talento e un tratto sacro/sacrilego. Con la scelta accesa la colonna danni mostra il ramo danno in spirito (la cura non cambia), compare il tratto aggiunto e la
 * riga «danneggia anche le creature con il tratto opposto»; la scelta resta finché la si cambia. Senza tratto il selettore non c'è.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setSpellModification } from '../../utils/spellModifications';
import { SpellsPanel } from './SpellsPanel';
import { damageElementText } from '../common/damageFormulaText'; // i tipi di danno sono icone (DamageFormula): valgono la loro parola

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };

const rank1 = (name: string) => getSpells().find(s => s.name === name && s.rank === 1)!;
function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
const pick = async (select: HTMLSelectElement, value: string) => {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
};
const selects = () => Array.from(container.querySelectorAll('select.spell-modification-select')) as HTMLSelectElement[];

const cleric = (over: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    const f = getFeatById('divine-castigation')!;
    return recalculateCharacter({
        ...base, id: 'pg-castigation', level: 5, classId: getClassIdByName('Cleric')!, deityId: 'deity-abraxas',
        feats: [{ featId: f.rawId || f.id, level: 1, source: 'class', slotType: 'class' }],
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', spellcastingType: 'prepared', keyAbility: 'wis', tradition: 'divine', knownSpells: [rank1('Harm').id, rank1('Heal').id] },
        ...over,
    } as Character);
};

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('Divine Castigation nel pannello incantesimi', () => {
    it('Chierico con il talento e un tratto: un selettore per Harm, uno per Heal e uno sulla riga della Fonte divina, con la sola voce Castigazione oltre a «Normale»', async () => {
        await mount(cleric());
        const sel = selects();
        expect(sel).toHaveLength(3);
        expect(container.querySelectorAll('.restricted-slot-group select.spell-modification-select')).toHaveLength(1);
        for (const s of sel) {
            expect(s.getAttribute('aria-label')).toBe('Spell modification (Divine Castigation)');
            expect(Array.from(s.options).map(o => o.textContent)).toEqual(['Normal', 'Divine Castigation']);
        }
        expect(container.querySelector('[data-testid="spell-modification-trait-note"]'), 'nessuna scelta, nessuna nota').toBeNull();
    });
    it('scegliere la Castigazione su Harm: salva la scelta per Harm, mostra il tratto aggiunto e il danno spirito; Heal resta com\'era', async () => {
        await mount(cleric());
        const damageText = () => Array.from(container.querySelectorAll('.spell-row-damage')).map(e => damageElementText(e));
        expect(damageText().join('|')).not.toMatch(/spirit/);
        await pick(selects()[0], 'divine-castigation');
        expect(latest.spellModification).toEqual({ harm: 'divine-castigation' });
        const note = container.querySelector('[data-testid="spell-modification-trait-note"]') as HTMLElement;
        expect(note.textContent).toMatch(/Added trait: unholy\./);
        expect(note.textContent).toMatch(/opposing trait/);
        const rows = damageText();
        // le due righe di Harm: quella del rango 1 e quella della Fonte divina (Abraxas: Danno, rango 3)
        expect(rows.filter(t => /spirit/.test(t))).toHaveLength(2);
        expect(rows.some(t => /3d8 spirit/.test(t))).toBe(true);
        expect(rows.some(t => /vitality/.test(t) && !/spirit/.test(t)), 'Heal resta vitality').toBe(true);
        // torna «Normale»: la scelta sparisce e il danno torna void
        await pick(selects()[0], '');
        expect(latest.spellModification).toBeUndefined();
        expect(damageText().join('|')).not.toMatch(/spirit/);
    });
    it('in italiano: etichetta, nota con il tratto «sacrilego» e «il danno diventa spirituale»; la colonna danni dice «spirituale»', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(cleric());
        expect(selects()[0].getAttribute('aria-label')).toBe("Modifica dell'incantesimo (Castigo Divino)");
        await pick(selects()[0], 'divine-castigation');
        const note = (container.querySelector('[data-testid="spell-modification-trait-note"]') as HTMLElement).textContent ?? '';
        expect(note).toMatch(/Tratto aggiunto: sacrilego\./);
        expect(note).toMatch(/il danno diventa spirituale/);
        // la colonna danni usa la tabella dei tipi di danno (spellText.ts): «spirituale»
        expect(Array.from(container.querySelectorAll('.spell-row-damage')).map(e => damageElementText(e)).join('|')).toMatch(/1d8 spirituale/);
    });
    const rowOf = (name: string) => Array.from(container.querySelectorAll<HTMLElement>('.spell-row')).find(r => (r.querySelector('.spell-row-name')?.textContent ?? '').includes(name))!;
    it('la finestra dei dadi: danno spirito, cura invariata, titolo col tratto aggiunto (le parti del titolo sono chiavi di lingua)', async () => {
        await mount(setSpellModification(cleric(), rank1('Harm'), 'divine-castigation'));
        await click(rowOf('Harm').querySelector('.spell-row-actions.clickable')!);
        const data = api.pendingSpellData!;
        expect(data.damage).toBe('1d8 spirit');
        expect(data.healing).toBe('1d8 void');
        expect(data.spellName).toContain('Divine Castigation');
        expect(data.spellName).toContain('unholy');
        expect(JSON.stringify(data.nameParts)).toContain('deity.sanct.unholy');
        // senza la scelta il tiro è quello normale
        act(() => root.unmount());
        root = createRoot(container);
        await mount(cleric());
        await click(rowOf('Harm').querySelector('.spell-row-actions.clickable')!);
        expect(api.pendingSpellData!.damage).toBe('1d8 void');
        expect(api.pendingSpellData!.spellName).toBe('Harm');
    });
    it('il dettaglio dell\'incantesimo: sezione «Modifica attiva» col tratto aggiunto; senza scelta non c\'è', async () => {
        await mount(setSpellModification(cleric(), rank1('Heal'), 'divine-castigation'));
        await click(rowOf('Heal').querySelector('.spell-row-name.clickable')!);
        const detail = container.querySelector('.spell-detail-modal [data-testid="spell-modification-detail"]') as HTMLElement;
        expect(detail).toBeTruthy();
        expect(detail.querySelector('[data-testid="spell-modification-detail-trait"]')!.textContent).toMatch(/Added trait: unholy\./);
        act(() => root.unmount());
        root = createRoot(container);
        await mount(cleric());
        await click(rowOf('Heal').querySelector('.spell-row-name.clickable')!);
        expect(container.querySelector('[data-testid="spell-modification-detail"]')).toBeNull();
    });
    it('il dettaglio di Guarigione e di Danno con la Castigazione: il campo dice già «Healing» / «Damage», il valore non ripete l\'etichetta del suo ramo', async () => {
        const statBox = (label: string) => Array.from(container.querySelectorAll<HTMLElement>('.spell-detail-modal .detail-stat-box')).find(b => b.querySelector('.stat-label')?.textContent === label);
        await mount(setSpellModification(setSpellModification(cleric(), rank1('Heal'), 'divine-castigation'), rank1('Harm'), 'divine-castigation'));
        await click(rowOf('Heal').querySelector('.spell-row-name.clickable')!);
        const heal = statBox('Healing')!.querySelector('.stat-value')!.textContent ?? '';
        expect(heal).toBe('1d8 vitality · Damage: 1d8 spirit');
        act(() => root.unmount());
        root = createRoot(container);
        await mount(setSpellModification(setSpellModification(cleric(), rank1('Heal'), 'divine-castigation'), rank1('Harm'), 'divine-castigation'));
        await click(rowOf('Harm').querySelector('.spell-row-name.clickable')!);
        const harm = statBox('Damage')!.querySelector('.stat-value')!.textContent ?? '';
        expect(harm).toBe('Healing: 1d8 void · 1d8 spirit');
    });
    it('una Guarigione preparata in uno slot di rango 3 (riga di slot): il selettore c\'è e il danno è 3d8 spirito', async () => {
        const base = cleric();
        const slotted = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [], preparedSlots: { 3: [{ spellId: rank1('Heal').id }] } } } as Character;
        await mount(setSpellModification(slotted, rank1('Heal'), 'divine-castigation'));
        expect(selects().length).toBeGreaterThanOrEqual(1);
        const dmg = Array.from(container.querySelectorAll('.spell-row-damage')).map(e => damageElementText(e));
        expect(dmg.some(t => /3d8 spirit/.test(t)), dmg.join('|')).toBe(true);
    });
    it('senza tratto sacro/sacrilego (divinità con scelta «nessuno») niente selettore, e la scelta già salvata non cambia il danno', async () => {
        await mount(cleric({ deityId: 'deity-abadar', sanctification: 'none', spellModification: { harm: 'divine-castigation' } }));
        expect(selects()).toHaveLength(0);
        expect(Array.from(container.querySelectorAll('.spell-row-damage')).map(e => damageElementText(e)).join('|')).not.toMatch(/spirit/);
    });
});
