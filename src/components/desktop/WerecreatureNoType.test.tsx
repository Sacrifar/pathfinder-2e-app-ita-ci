import { act, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { collectSituationalEffects, groupsForPanel } from '../../utils/situationalEffects';
import { listFeatDailyPicks } from '../../utils/featDailyPicks';
import { setFeatPlanChoice } from '../../utils/featPlanChoices';
import { removeDedicationAndArchetypeFeats } from '../../utils/archetypeDedication';
import { changeShape, getArchetypeType, getCurrentForm, getUnarmedStrikes, getWerecreatureType } from '../../utils/werecreatureArchetype';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getHeritages } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { WerecreatureArchetypeModal } from './WerecreatureArchetypeModal';

// la cornice della finestra usa `document` (Esc, blocco dello scorrimento): qui serve solo il contenuto
vi.mock('./DetailModal', () => ({ DetailModal: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

/* QA E1-7: con la Dedizione e nessun tipo scelto il pannello situazionale elencava le Velocità di tutti i tipi (anche «Terra 0 m»,
 * quella dello squalo in forma animale); nelle carte dei tipi si leggeva «Animale:Pipistrello» senza spazio. */

const werecreature = (selectedType?: string): Character => {
    const dedication = getFeats().find(f => f.name === 'Werecreature Dedication')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), level: 4,
        feats: [{ featId: dedication.rawId || dedication.id, level: 2, source: 'class' }],
        ...(selectedType ? { werecreatureArchetype: { selectedType, currentForm: 'humanoid' } } : {}),
    } as unknown as Character);
};

const rows = (character: Character) => {
    const effects = collectSituationalEffects(character);
    return [
        ...groupsForPanel(effects.groups).flatMap(g => g.effects.map(e => ({ toggle: g.toggle as string, effect: e }))),
        ...effects.unresolved.map(e => ({ toggle: '', effect: e })),
    ].filter(r => r.effect.source.name === 'Werecreature Dedication');
};
const speeds = (character: Character, toggle: string) =>
    rows(character).filter(r => r.toggle === toggle && r.effect.kind === 'speed').map(r => r.effect.value).sort((a, b) => Number(a) - Number(b));

describe('Creatura Mutaforma: le righe del pannello situazionale seguono il tipo scelto', () => {
    it('senza tipo: nessuna Velocità (né taglia) di nessun tipo', () => {
        expect(rows(werecreature()).map(r => `${r.toggle} ${r.effect.kind} ${r.effect.value ?? ''} ${r.effect.rollAtoms.join(',')}`)).toEqual([]);
    });

    // la forma si sceglie con le due spunte (e dalla finestra): il menù tra le opzioni dei talenti le ripeteva (QA E1-8)
    it('il menù della forma tra le opzioni dei talenti non c’è, né senza tipo né col tipo scelto', () => {
        const picks = (character: Character) => listFeatDailyPicks(character).filter(p => p.featName === 'Werecreature Dedication').map(p => p.flag);
        expect(picks(werecreature())).toEqual([]);
        expect(picks(werecreature('werebat'))).toEqual([]);
    });

    it('il tipo scelto dallo slot vero (setFeatPlanChoice) fa comparire le righe delle due forme', () => {
        const before = werecreature();
        const picked = setFeatPlanChoice(before, 0, 'werecreatureDedication', 'wereshark');
        expect(speeds(picked, 'change-shape:animal')).toEqual([0, 35]);
        expect(speeds(picked, 'change-shape:hybrid')).toEqual([15, 25]);
    });

    it('con la sola scelta del talento (nessun werecreatureArchetype): righe, tipo e Colpi', () => {
        const { werecreatureArchetype: _saved, ...only } = setFeatPlanChoice(werecreature(), 0, 'werecreatureDedication', 'wereshark');
        void _saved;
        const character = only as Character;
        expect(speeds(character, 'change-shape:animal')).toEqual([0, 35]);
        expect(getArchetypeType(character)?.id).toBe('wereshark');
        expect(getUnarmedStrikes(changeShape(character, 'animal')).map(s => s.name)).not.toEqual([]);
    });

    it('il lettore unico del tipo: vale la scelta del talento, selectedType è la riserva delle schede vecchie', () => {
        const dedication = getFeats().find(f => f.name === 'Werecreature Dedication')!;
        // schede come sono salvate, senza ricalcolo: la sola riserva, tutte e due in disaccordo, nessuna delle due
        const raw = (extra: object) => ({
            ...createEmptyCharacter(), level: 4, feats: [{ featId: dedication.rawId || dedication.id, level: 2, source: 'class' }], ...extra,
        }) as unknown as Character;
        const old = raw({ werecreatureArchetype: { selectedType: 'werebat', currentForm: 'humanoid' } });
        expect(getWerecreatureType(old)).toBe('werebat');
        expect(speeds(old, 'change-shape:animal')).toEqual([10, 15]);

        const picked = setFeatPlanChoice(werecreature(), 0, 'werecreatureDedication', 'wereshark');
        const disagreeing = { ...picked, werecreatureArchetype: { ...picked.werecreatureArchetype!, selectedType: 'werebat' as const } };
        expect(getWerecreatureType(disagreeing)).toBe('wereshark');
        expect(speeds(disagreeing, 'change-shape:animal')).toEqual([0, 35]);
        expect(getArchetypeType(disagreeing)?.id).toBe('wereshark');

        expect(getWerecreatureType(raw({}))).toBeUndefined();
        expect(rows(raw({}))).toEqual([]);
    });

    it('Lupo, Dedizione tolta, Dedizione ripresa: nessun tipo', () => {
        const wolf = setFeatPlanChoice(werecreature(), 0, 'werecreatureDedication', 'werewolf');
        expect(getWerecreatureType(wolf)).toBe('werewolf');
        expect(wolf.werecreatureArchetype?.selectedType).toBe('werewolf');
        // la strada del pulsante «Rimuovi» della scheda
        const removed = recalculateCharacter(removeDedicationAndArchetypeFeats(wolf, 'werecreature-dedication').character);
        expect(removed.werecreatureArchetype?.selectedType).toBeUndefined();

        const again = recalculateCharacter({ ...removed, feats: werecreature().feats });
        expect(getWerecreatureType(again)).toBeUndefined();
        expect(again.werecreatureArchetype?.selectedType).toBeUndefined();
        expect((again.feats[0].choices ?? []).filter(Boolean)).toEqual([]);
        expect(Object.values(again.feats[0].choiceMap ?? {}).filter(Boolean)).toEqual([]);
        expect(rows(again)).toEqual([]);
    });

    it.each(['animal', 'hybrid'] as const)('stessa sequenza con la forma %s accesa: la Dedizione ripresa è in forma umanoide', form => {
        const pick = (c: Character) => setFeatPlanChoice(c, 0, 'werecreatureDedication', 'werewolf');
        // la forma si accende nei due modi: dalla finestra (currentForm) e con la spunta del pannello (activeToggles)
        const shaped = recalculateCharacter(setSituationToggle(changeShape(pick(werecreature()), form), `change-shape:${form}`, true));
        expect(getCurrentForm(shaped)).toBe(form);
        expect(shaped.activeToggles).toContain(`change-shape:${form}`);

        const removed = recalculateCharacter(removeDedicationAndArchetypeFeats(shaped, 'werecreature-dedication').character);
        expect(removed.werecreatureArchetype?.selectedType).toBeUndefined();
        expect(getCurrentForm(removed)).toBe('humanoid');
        expect((removed.activeToggles ?? []).filter(t => t.startsWith('change-shape:'))).toEqual([]);

        const again = pick(recalculateCharacter({ ...removed, feats: werecreature().feats }));
        expect(getCurrentForm(again)).toBe('humanoid');
        expect(getUnarmedStrikes(again)).toEqual([]);
        expect((again.activeToggles ?? []).filter(t => t.startsWith('change-shape:'))).toEqual([]);
        expect(again.speed.land).toBe(pick(werecreature()).speed.land);
    });

    it('senza Dedizione anche la sola spunta di Crescita Terribile rimasta si cancella', () => {
        const only = recalculateCharacter({ ...createEmptyCharacter(), level: 12, activeToggles: ['dire-growth'] } as unknown as Character);
        expect(only.activeToggles ?? []).not.toContain('dire-growth');
    });

    // Lotto 1K: la forma naturale del Beastkin ha la sua spunta (`change-shape:natural-hybrid`); tolta la Dedizione, chi era in una forma ibrida resta nella propria
    it.each(['change-shape:hybrid', 'change-shape:natural-hybrid'])('le forme di altre fonti restano: un Beastkin con %s resta in forma ibrida (la sua) togliendo la Dedizione', atom => {
        const beastkin = getHeritages().find(h => h.name === 'Beastkin')!;
        const both = recalculateCharacter(setSituationToggle(
            { ...setFeatPlanChoice(werecreature(), 0, 'werecreatureDedication', 'werewolf'), heritageId: beastkin.id }, atom, true));
        const removed = recalculateCharacter(removeDedicationAndArchetypeFeats(both, 'werecreature-dedication').character);
        expect(removed.activeToggles).toContain('change-shape:natural-hybrid');
        expect(removed.activeToggles).not.toContain('change-shape:hybrid');
    });

    it('la Dedizione sopra il livello non si cancella: scendendo e risalendo il tipo resta', () => {
        const wolf = setFeatPlanChoice(werecreature(), 0, 'werecreatureDedication', 'werewolf');
        const low = recalculateCharacter({ ...wolf, level: 1 });
        expect(low.werecreatureArchetype?.selectedType).toBe('werewolf');
        expect(getWerecreatureType(recalculateCharacter({ ...low, level: 4 }))).toBe('werewolf');
    });

    it('pipistrello: solo le sue, in forma animale e ibrida', () => {
        const bat = werecreature('werebat');
        expect(speeds(bat, 'change-shape:animal')).toEqual([10, 15]);
        expect(speeds(bat, 'change-shape:hybrid')).toEqual([10, 15]);
    });

    it('squalo: in forma animale resta la Velocità sul terreno 0 (è la sua regola)', () => {
        const shark = werecreature('wereshark');
        expect(speeds(shark, 'change-shape:animal')).toEqual([0, 35]);
        expect(speeds(shark, 'change-shape:hybrid')).toEqual([15, 25]);
    });
});

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    vi.unstubAllGlobals();
});

const textOf = (n: FakeNode): string => (n.childNodes.length === 0 ? n.textContent ?? '' : n.childNodes.map(textOf).join(''));

describe('Creatura Mutaforma: carte dei tipi', () => {
    it('«Animale: …» e «Forma Animale: …» con lo spazio dopo i due punti', () => {
        const r = mountFake();
        root = r;
        r.render(
            <LanguageProvider>
                <WerecreatureArchetypeModal isOpen character={werecreature('werebat')} onClose={() => undefined} onCharacterUpdate={() => undefined} />
            </LanguageProvider>,
        );
        const tab = r.find('button').filter(b => String(r.props(b).className ?? '').includes('werecreature-archetype-tab'))[1];
        act(() => { (r.props(tab).onClick as () => void)(); });
        const labels = r.find('small').map(textOf).filter(t => t.includes('Animale'));
        expect(labels.length).toBeGreaterThan(5);
        expect(labels.filter(t => !/Animale: \S/.test(t))).toEqual([]);
        expect(labels).toContain('Forma Animale: Pipistrello');
    });
});
