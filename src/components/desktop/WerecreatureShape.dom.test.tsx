// @vitest-environment happy-dom
/**
 * QA E1-8, «Fuori lista» 2 e 3. La forma del Mutaforma ha UN solo stato salvato (la spunta del pannello, `activeToggles`) e un solo
 * lettore: la scheda «Trasformazione» della finestra e le due spunte del pannello scrivono e leggono quello. La Velocità della forma
 * sostituisce quella del personaggio (tabella «Werecreature Types»; in forma animale lo squalo «lose[s its] land Speed»).
 */
import { act, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types';
import { getAncestries, getFeats, getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setFeatPlanChoice } from '../../utils/featPlanChoices';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getRollOptionPicks, listFeatDailyPicks } from '../../utils/featDailyPicks';
import { getCurrentForm } from '../../utils/werecreatureArchetype';
import { getEquippedStrikeItems } from '../../utils/strikeData';
import { formatSpeedLine } from '../../utils/speedLabel';
import { buildPrintPage1 } from '../../utils/printSheet';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { WerecreatureArchetypeModal } from './WerecreatureArchetypeModal';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

vi.mock('./DetailModal', () => ({ DetailModal: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('../../services/gmSession', async importOriginal => ({ ...await importOriginal<object>(), shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const feat = (name: string, level: number) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const };
};
/** Un Umano (Velocità 25) con la Dedizione e il tipo scelto dal suo slot */
const were = (type: string, extra: Partial<Character> = {}, ancestry = 'Human', moreFeats: Array<[string, number]> = []): Character => {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Fighter')!, ancestryId: getAncestries().find(a => a.name === ancestry)!.id,
        feats: [feat('Werecreature Dedication', 2), ...moreFeats.map(([n, l]) => feat(n, l))],
    } as unknown as Character);
    return recalculateCharacter({ ...setFeatPlanChoice(base, 0, 'werecreatureDedication', type), ...extra } as Character);
};
const shapeToggles = (c: Character) => (c.activeToggles ?? []).filter(t => t.startsWith('change-shape:'));
/** I Colpi che la forma dà, come li elenca il pannello delle armi (il Pugno c'è sempre) */
const shapeStrikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()).filter(i => i.weaponData.id !== 'fist' && i.isGranted).map(i => i.weaponData.name).sort();

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

/** Finestra e pannello sulla stessa scheda; tutti e due passano dal ricalcolo, come in ClassModalHost e nella pagina della scheda */
const mount = async (initial: Character) => {
    const sheet = { current: initial };
    const Harness = () => {
        const [character, setCharacter] = useState(initial);
        sheet.current = character;
        const update = (next: Character) => setCharacter(recalculateCharacter(next));
        return (
            <LanguageProvider><DiceRollerProvider>
                <WerecreatureArchetypeModal isOpen character={character} onClose={() => undefined} onCharacterUpdate={update} />
                <SituationalEffectsPanel character={character} onCharacterUpdate={update} />
            </DiceRollerProvider></LanguageProvider>
        );
    };
    await act(async () => { root.render(<Harness />); });
    const click = async (el: Element | null | undefined, what: string) => {
        expect(el, what).toBeTruthy();
        await act(async () => { el!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    };
    await click(container.querySelectorAll('.werecreature-archetype-tab')[2], 'scheda Trasformazione');
    const formButton = (name: string) => Array.from(container.querySelectorAll('.form-btn')).find(b => b.textContent?.trim() === name);
    const tick = (name: string) => Array.from(container.querySelectorAll('label.situational-toggle'))
        .find(l => l.querySelector('strong')?.textContent === name)?.querySelector('input') as HTMLInputElement | undefined;
    return {
        sheet,
        chooseInWindow: (name: 'Umanoide' | 'Animale' | 'Ibrido') => click(formButton(name), `pulsante ${name}`),
        tickInPanel: (name: 'Forma animale' | 'Forma ibrida') => click(tick(name), `spunta ${name}`),
        ticks: () => [tick('Forma animale')?.checked, tick('Forma ibrida')?.checked],
        windowForm: () => Array.from(container.querySelectorAll('.form-btn.active')).map(b => b.textContent?.trim()),
        shapeMenus: () => Array.from(container.querySelectorAll('select')).filter(s => Array.from(s.options).some(o => o.value === 'hybrid')),
    };
};

describe('Mutaforma: finestra e spunte del pannello sono la stessa scelta', () => {
    it('«Ibrido» dalla finestra: spunta accesa, Velocità della forma ibrida, un solo Colpo', async () => {
        const ui = await mount(were('wereshark'));
        await ui.chooseInWindow('Ibrido');
        expect(ui.ticks()).toEqual([false, true]);
        expect(shapeToggles(ui.sheet.current)).toEqual(['change-shape:hybrid']);
        expect([ui.sheet.current.speed.land, ui.sheet.current.speed.swim]).toEqual([15, 25]);
        expect(shapeStrikes(ui.sheet.current)).toEqual(['Jaws']);
    });

    it('spunta «Forma animale»: la finestra mostra la forma; lo squalo non ha Velocità sul terreno', async () => {
        const ui = await mount(were('wereshark'));
        await ui.tickInPanel('Forma animale');
        expect(ui.windowForm()).toEqual(['Animale']);
        expect(getCurrentForm(ui.sheet.current)).toBe('animal');
        expect([ui.sheet.current.speed.land, ui.sheet.current.speed.swim]).toEqual([0, 35]);
        expect(shapeStrikes(ui.sheet.current)).toEqual(['Jaws']);
    });

    it('spenta la spunta o scelto «Umanoide», la forma sparisce dappertutto', async () => {
        const ui = await mount(were('werewolf'));
        await ui.chooseInWindow('Animale');
        await ui.tickInPanel('Forma animale');
        expect(ui.windowForm()).toEqual(['Umanoide']);
        expect([shapeToggles(ui.sheet.current), shapeStrikes(ui.sheet.current), ui.sheet.current.speed.land]).toEqual([[], [], 25]);
        await ui.tickInPanel('Forma ibrida');
        await ui.chooseInWindow('Umanoide');
        expect(ui.ticks()).toEqual([false, false]);
        expect([shapeToggles(ui.sheet.current), shapeStrikes(ui.sheet.current), ui.sheet.current.speed.land]).toEqual([[], [], 25]);
    });

    it('da una forma all’altra, dalla finestra: resta una sola spunta', async () => {
        const ui = await mount(were('werewolf'));
        await ui.tickInPanel('Forma animale');
        await ui.chooseInWindow('Ibrido');
        expect(ui.ticks()).toEqual([false, true]);
        expect(shapeToggles(ui.sheet.current)).toEqual(['change-shape:hybrid']);
    });

    it('Crescita Terribile accesa, «Ibrido» dalla finestra: si spegne (vale solo in forma animale)', async () => {
        const grown = recalculateCharacter(setSituationToggle(were('werewolf', {}, 'Human', [['Dire Growth', 10]]), 'dire-growth', true));
        expect(grown.activeToggles).toEqual(expect.arrayContaining(['dire-growth', 'change-shape:animal']));
        const ui = await mount(grown);
        await ui.chooseInWindow('Ibrido');
        expect(ui.sheet.current.activeToggles).not.toContain('dire-growth');
        expect(shapeToggles(ui.sheet.current)).toEqual(['change-shape:hybrid']);
    });

    it('nel pannello non c’è un menù che ripete le due spunte', async () => {
        const ui = await mount(were('werewolf'));
        expect(ui.ticks()).toEqual([false, false]);
        expect(ui.shapeMenus()).toEqual([]);
        expect(listFeatDailyPicks(ui.sheet.current).filter(p => p.featName === 'Werecreature Dedication')).toEqual([]);
        // le spunte restano anche con una forma accesa (con la vecchia scelta del menù sparivano)
        await ui.chooseInWindow('Animale');
        expect(ui.ticks()).toEqual([true, false]);
    });

    it.each([
        ['werebear', ['Claw', 'Jaws']], ['weretiger', ['Claw', 'Jaws']], ['wererat', ['Claw', 'Jaws']],
        ['werebat', ['Fangs']], ['wereboar', ['Tusk']], ['weremoose', ['Antler']], ['werecrocodile', ['Jaws']], ['werewolf', ['Jaws']],
    ])('%s in forma ibrida: i Colpi del tipo, una carta ciascuno', async (type, strikes) => {
        const ui = await mount(were(type as string));
        await ui.chooseInWindow('Ibrido');
        expect(shapeStrikes(ui.sheet.current)).toEqual(strikes);
    });
});

describe('Mutaforma: schede salvate nei vecchi posti', () => {
    const entry = (c: Character) => c.feats[0];
    // il nome con cui il vecchio menù salvava: quello che l'app ricava dalla RollOption del talento
    const menuFlag = () => {
        const picks = getRollOptionPicks(getFeats().find(x => x.name === 'Werecreature Dedication')!.rules);
        expect(picks.map(p => p.options)).toEqual([['hybrid', 'animal']]);
        return picks[0].flag;
    };
    const withMenu = (c: Character, value: string): Character => ({ ...c, feats: [{ ...entry(c), choiceMap: { ...(entry(c).choiceMap ?? {}), [menuFlag()]: value } }, ...c.feats.slice(1)] });
    const withWindow = (c: Character, form: 'animal' | 'hybrid'): Character => ({ ...c, werecreatureArchetype: { ...c.werecreatureArchetype!, currentForm: form } });
    const migrated = (c: Character) => {
        const out = recalculateCharacter(c);
        expect(out.werecreatureArchetype?.currentForm ?? 'humanoid').toBe('humanoid');
        expect(entry(out).choiceMap?.[menuFlag()]).toBeUndefined();
        return out;
    };

    it('forma salvata dalla finestra: diventa la spunta, con la sua Velocità', () => {
        const out = migrated(withWindow(were('wereshark'), 'hybrid'));
        expect([shapeToggles(out), out.speed.land, getCurrentForm(out)]).toEqual([['change-shape:hybrid'], 15, 'hybrid']);
    });

    it('forma salvata dal vecchio menù: diventa la spunta', () => {
        const out = migrated(withMenu(were('werewolf'), 'animal'));
        expect([shapeToggles(out), out.speed.land]).toEqual([['change-shape:animal'], 30]);
    });

    // la scheda di prima mostrava la scelta del menù anche con la spunta accesa (le regole la leggevano per prima, e la spunta spariva)
    it('in disaccordo vale il menù, poi la spunta, poi la finestra', () => {
        const ticked = recalculateCharacter(setSituationToggle(were('wereshark'), 'change-shape:hybrid', true));
        const fromMenu = withWindow(withMenu(ticked, 'animal'), 'hybrid');
        expect(getCurrentForm(fromMenu)).toBe('animal');
        const out = migrated(fromMenu);
        expect([shapeToggles(out), out.speed.land, out.speed.swim]).toEqual([['change-shape:animal'], 0, 35]);
        expect(shapeToggles(migrated(withWindow(ticked, 'animal')))).toEqual(['change-shape:hybrid']);
    });

    it('dopo il passaggio la spunta spenta resta spenta (il vecchio valore non torna)', () => {
        const out = migrated(withWindow(withMenu(were('werewolf'), 'animal'), 'animal'));
        const off = recalculateCharacter(setSituationToggle(out, 'change-shape:animal', false));
        expect([shapeToggles(off), getCurrentForm(off), off.speed.land]).toEqual([[], 'humanoid', 25]);
    });

    it('Dedizione sopra il livello: niente forma sulla scheda; risalendo torna', () => {
        const wolf = recalculateCharacter(setSituationToggle(were('werewolf'), 'change-shape:animal', true));
        const low = recalculateCharacter({ ...wolf, level: 1 });
        expect([shapeStrikes(low), low.speed.land]).toEqual([[], 25]);
        const back = recalculateCharacter({ ...low, level: 12 });
        expect([shapeStrikes(back), back.speed.land]).toEqual([['Jaws'], 30]);
    });
});

describe('Mutaforma: la Velocità della forma sostituisce quella del personaggio', () => {
    const shaped = (type: string, form: 'animal' | 'hybrid', ancestry = 'Human', feats: Array<[string, number]> = [], extra: Partial<Character> = {}) =>
        recalculateCharacter({ ...setSituationToggle(were(type, extra, ancestry, feats), `change-shape:${form}`, true) });

    it.each([
        ['werebat', 'animal', 'Human', 10], ['werebat', 'hybrid', 'Human', 10], ['wereshark', 'hybrid', 'Human', 15], ['wereshark', 'animal', 'Human', 0],
        // più alta o più bassa di quella della stirpe: vale sempre quella della forma (Elfo 30, Nano 20)
        ['werebear', 'animal', 'Elf', 25], ['wereboar', 'animal', 'Dwarf', 30], ['werewolf', 'hybrid', 'Dwarf', 30],
    ] as const)('%s, forma %s, %s: terreno %i piedi', (type, form, ancestry, land) => {
        expect(shaped(type, form, ancestry).speed.land).toBe(land);
    });

    it('i bonus si sommano alla Velocità della forma, ma non ne creano una che non c’è', () => {
        expect(shaped('wereshark', 'hybrid', 'Human', [['Fleet', 3]]).speed.land).toBe(20);
        expect(shaped('wereshark', 'animal', 'Human', [['Fleet', 3]]).speed.land).toBe(0);
        const slowed = shaped('wereshark', 'animal', 'Human', [], { conditions: [{ id: 'encumbered' }] } as Partial<Character>);
        expect(slowed.speed.land).toBe(0);
    });

    it('lo 0 si legge a schermo e in stampa: la riga della Velocità non salta il terreno', () => {
        const shark = shaped('wereshark', 'animal');
        expect(formatSpeedLine(shark.speed.land, shark.speed, k => k, 'it')).toMatch(/^0 m, .*10,5 m/);
        expect(buildPrintPage1(shark, 'it').speed.land).toBe('0 m');
    });

    it('Animal Fleetness: +10 alle Velocità della forma animale; lo squalo resta senza Velocità sul terreno', () => {
        expect(shaped('werewolf', 'animal', 'Human', [['Animal Fleetness', 4]]).speed.land).toBe(40);
        const shark = shaped('wereshark', 'animal', 'Human', [['Animal Fleetness', 4]]);
        expect([shark.speed.land, shark.speed.swim]).toEqual([0, 45]);
    });
});
