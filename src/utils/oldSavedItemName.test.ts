import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { generateStatBlock } from './statBlock';
import { getRecomposedItemName } from './inventoryData';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';

/* Revisione di #329: le schede salvate prima tengono nella voce dello zaino il nome composto con le parole di allora
 * («+2 Colpitore Maggiore Spada Lunga» per una Greater). Dove si mostrava il nome salvato ora si ricompone dalle rune. */

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const chain = () => getArmor().find(a => a.name === 'Chain Mail')!;
const shield = () => getShields().find(s => s.name === 'Steel Shield')!;
const entry = (id: string, name: string, extra: object): EquippedItem =>
    ({ id, instanceId: name, name, bulk: 1, invested: false, worn: false, ...extra }) as unknown as EquippedItem;

const oldSheet = (): Character => ({
    ...createEmptyCharacter(),
    equipment: [
        entry(sword().id, '+2 Colpitore Maggiore Spada Lunga', { runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }),
        entry(chain().id, '+2 Grande Resiliente Chain Mail', { runes: { potencyRune: 2, resilientRune: 2 } }),
        entry(shield().id, '+3 Steel Shield', { runes: { reinforcingRune: 3 } }),
    ],
}) as Character;

describe('nomi salvati dalle schede vecchie', () => {
    it('il nome ricomposto ha il grado giusto nella lingua chiesta', () => {
        const [weapon, armor, targe] = oldSheet().equipment!;
        expect(getRecomposedItemName(weapon, 'it')).toBe(`${sword().nameIt} Poderosa Superiore +2`);
        expect(getRecomposedItemName(weapon, 'en')).toBe('+2 Greater Striking Longsword');
        expect(getRecomposedItemName(armor, 'it')).toBe(`${chain().nameIt} Resiliente Superiore +2`);
        expect(getRecomposedItemName(targe, 'it')).toBe(`${shield().nameIt} (Rinforzante Moderata)`);
    });

    /* Seconda e terza generazione di nomi vecchi: quelle salvate fino a C12/C13 («Colpitore (Superiore)», «Colpitore Mitico», «Resiliente Mitica») */
    it.each([
        ['+2 Colpitore (Superiore) Spada Lunga', { potencyRune: 2, strikingRune: 'greaterStriking' }, 'Poderosa Superiore +2'],
        ['Spada Lunga +2 (Colpo Potente Superiore)', { potencyRune: 2, strikingRune: 'greaterStriking' }, 'Poderosa Superiore +2'], // fino al lotto 5
        ["Spada d'Arme +2 (Poderosa Superiore)", { potencyRune: 2, strikingRune: 'greaterStriking' }, 'Poderosa Superiore +2'], // fino a «+N» in fondo
        ['+4 Colpitore Mitico Spada Lunga', { potencyRune: 4, strikingRune: 'mythicStriking' }, 'Poderosa Mitica +4'],
    ])('il nome salvato «%s» si mostra col nome nuovo', (saved, runes, shown) => {
        expect(getRecomposedItemName(entry(sword().id, saved, { runes }), 'it')).toBe(`${sword().nameIt} ${shown}`);
    });

    /* Gli oggetti «runa» comprati dal negozio restano nello zaino con il nome salvato di allora: si riconoscono dall'id del catalogo */
    it.each([
        ['Mythic Striking', 'Colpo Potente Mitico', 'Poderosa (Mitica)'],
        ['Striking', 'Colpo Potente', 'Poderosa'],
        ['Reinforcing Rune (Moderate)', 'Runa di Rinforzo (Moderata)', 'Runa Rinforzante (Moderata)'],
        ['Mythic Resilient', 'Resiliente Mitico', 'Resiliente (Mitico)'],
        ['Mythic Weapon Potency', "Potenziamento dell'Arma Mitico", "Potenziamento dell'Arma (+4)"],
        ['Mythic Armor Potency', "Potenziamento dell'Armatura Mitico", "Potenziamento dell'Armatura (+4)"],
    ])('l’oggetto %s salvato come «%s» si mostra col nome nuovo', async (name, saved, shown) => {
        await loadContentTranslations();
        const item = getGear().find(g => g.name === name)!;
        expect(item, name).toBeDefined();
        expect(getRecomposedItemName(entry(item.id, saved, {}), 'it')).toBe(shown);
        expect(getRecomposedItemName(entry(item.id, saved, {}), 'en')).toBe(name);
    });

    it('il nome salvato con «Resiliente Mitica» si mostra col nome nuovo', () => {
        const old = entry(chain().id, `+4 Resiliente Mitica ${chain().nameIt}`, { runes: { potencyRune: 4, resilientRune: 4 } });
        expect(getRecomposedItemName(old, 'it')).toBe(`${chain().nameIt} Resiliente Mitica +4`);
    });

    it('il nome scelto a mano resta, anche per le armi; un oggetto fuori catalogo tiene il suo', () => {
        const named = entry(sword().id, 'Vecchio nome', { customization: { customName: 'Zanna' }, runes: { potencyRune: 1 } });
        expect(getRecomposedItemName(named, 'it')).toBe('Zanna');
        expect(getRecomposedItemName(entry('custom-x', 'Anello di casa', {}), 'it')).toBe('Anello di casa');
        // un oggetto personalizzato come lo crea l'app (quello della finestra di GearPanel)
        const homebrew = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Lama di famiglia' });
        expect(homebrew.custom).toBeDefined();
        expect(getRecomposedItemName(homebrew, 'it')).toBe('Lama di famiglia');
        expect(getRecomposedItemName(homebrew, 'en')).toBe('Lama di famiglia');
    });

    it('l’esportazione di testo (in inglese) mostra i gradi giusti, non il nome salvato', () => {
        const text = generateStatBlock(oldSheet());
        expect(text).toContain('• +2 Greater Striking Longsword (Bulk 1)');
        expect(text).toContain('• +2 Greater Resilient Chain Mail (Bulk 2)'); // non indossata: 1 in più (QA n260)
        expect(text).toContain('• Steel Shield (Moderate Reinforcing) (Bulk 1)');
        expect(text).not.toMatch(/Colpitore|Colpo Potente|Poderosa|Resiliente|\+3 Steel Shield/);
    });
});
