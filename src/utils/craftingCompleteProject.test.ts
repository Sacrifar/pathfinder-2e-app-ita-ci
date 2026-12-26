/**
 * FL-3 (QA ondata 2): ritirare un progetto di artigianato finito lo toglieva dall'elenco ma non metteva l'oggetto nell'inventario
 * («TODO: Add item to inventory»). L'oggetto finito va nello zaino come un acquisto: una voce nuova con id, istanza, nome e ingombro del catalogo
 * (e le rune di base che l'oggetto ha già). Il progetto salva solo il nome: niente quantità, materiale o runa da riportare.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { completeCraftingProject } from './sheetCharacterActions';

beforeAll(async () => { await loadContentTranslations(); });

const project = (name: string, over: Partial<{ isFinished: boolean; id: string }> = {}) =>
    ({ id: over.id ?? 'p1', name, targetValue: 10, progress: 10, daysSpent: 4, isFinished: over.isFinished ?? true });
const withProjects = (projects: ReturnType<typeof project>[], equipment: Character['equipment'] = []): Character =>
    ({ ...createEmptyCharacter(), equipment, crafting: { dailyItems: [{ id: 'x', quantity: 1 }], projects } }) as Character;

describe('completeCraftingProject', () => {
    it('un oggetto del catalogo finito va nell\'inventario e il progetto sparisce', () => {
        const gear = getGear().find(g => g.name === 'Rope')!;
        const next = completeCraftingProject(withProjects([project('Rope')]), 'p1', [...getGear(), ...getWeapons()])!;
        expect(next.crafting?.projects).toEqual([]);
        expect(next.crafting?.dailyItems).toEqual([{ id: 'x', quantity: 1 }]);
        expect(next.equipment).toHaveLength(1);
        expect(next.equipment[0]).toMatchObject({ id: gear.id, name: gear.name, bulk: gear.bulk, invested: false, worn: false });
        expect(next.equipment[0].instanceId).toBeTruthy();
    });
    it('un contenitore finito (zaino) tiene capacità e `isContainer`, come un acquisto; un oggetto di equipaggiamento non ha `hands`', () => {
        const pack = getGear().find(g => g.isContainer && g.capacity)!;
        expect('hands' in pack).toBe(false);
        const next = completeCraftingProject(withProjects([project(pack.name)]), 'p1', [...getGear(), ...getWeapons()])!;
        expect(next.equipment[0]).toMatchObject({ id: pack.id, isContainer: true, capacity: pack.capacity });
    });
    it('il progetto salvato col nome italiano si ritrova e dà l\'oggetto', () => {
        const gear = getGear().find(g => g.nameIt && g.name !== g.nameIt)!;
        const next = completeCraftingProject(withProjects([project(gear.nameIt!)]), 'p1', getGear())!;
        expect(next.equipment.map(e => e.id)).toEqual([gear.id]);
    });
    it('un\'arma alchemica (bomba) finita va nell\'inventario, non in mano', () => {
        const bomb = getWeapons().find(w => w.name === "Alchemist's Fire (Lesser)")!;
        const next = completeCraftingProject(withProjects([project(bomb.name)]), 'p1', [...getGear(), ...getWeapons()])!;
        expect(next.equipment).toHaveLength(1);
        expect(next.equipment[0]).toMatchObject({ id: bomb.id, name: bomb.name, bulk: bomb.bulk });
        expect(next.equipment[0].wielded).toBeUndefined();
    });
    it('due progetti dello stesso oggetto: ogni ritiro aggiunge una voce nuova, con istanze diverse, e lascia le altre', () => {
        const start = withProjects([project('Rope', { id: 'a' }), project('Rope', { id: 'b' })]);
        const once = completeCraftingProject(start, 'a', getGear())!;
        const twice = completeCraftingProject(once, 'b', getGear())!;
        expect(twice.equipment).toHaveLength(2);
        expect(twice.equipment[0].instanceId).not.toBe(twice.equipment[1].instanceId);
        expect(twice.crafting?.projects).toEqual([]);
        expect(once.crafting?.projects.map(p => p.id)).toEqual(['b']);
    });
    it('progetto non finito, sconosciuto o oggetto fuori catalogo: nessuna modifica (null)', () => {
        expect(completeCraftingProject(withProjects([project('Rope', { isFinished: false })]), 'p1', getGear())).toBeNull();
        expect(completeCraftingProject(withProjects([project('Rope')]), 'nope', getGear())).toBeNull();
        expect(completeCraftingProject(withProjects([project('Oggetto Che Non Esiste')]), 'p1', getGear())).toBeNull();
    });
});
