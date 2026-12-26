// @vitest-environment happy-dom
/** Riposo lungo e durate: ciò che ha un contatore o dura fino alle preparazioni giornaliere finisce, anche se messo in pausa dal telefono. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Buff, type Character } from '../../types/character';
import { RestModal } from './RestModal';
import { ancestries, classes } from '../../data';
import { getEffectByName } from '../../data/effectLibrary';
import { acceptAllyOffer } from '../../utils/allyEffects';
import type { ReceivedOffer } from '../../utils/allyOffers';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { innateRowKey, spendInnateUse } from '../../utils/innateRows';
import { getSpellPrintData } from '../../utils/printSpells';
import { activateLibraryEffect } from '../../utils/compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const longRest = async (c: Character, weekPassed = false) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    if (weekPassed) {
        const week = container.querySelector<HTMLInputElement>('.rest-week-passed input');
        expect(week).toBeTruthy();
        await act(async () => { week!.click(); });
    }
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls[0][0];
};

const buff = (id: string, extra: Partial<Buff> = {}): Buff => ({ id, name: id, bonus: 1, type: 'status', selector: 'ac', ...extra });

describe('RestModal: risorse sopra il livello attuale', () => {
    const captivator = () => recalculateCharacter({ ...createEmptyCharacter(), level: 20, classId: classes.find(x => x.name === 'Fighter')!.id,
        feats: [
            // I trucchetti della Dedizione restano da scegliere: le righe innate sono solo quelle dei due talenti
            { featId: 'captivator-dedication', level: 2, source: 'class' },
            { featId: 'basic-captivator-spellcasting', level: 4, source: 'class', choices: ['fear'] },
            { featId: 'K9SpdinLWc7YRVHP', level: 8, source: 'class' },
        ] });
    const at = (c: Character, level: number) => prepareStoredCharacter(JSON.parse(JSON.stringify(recalculateCharacter({ ...c, level }))));
    const shown = (c: Character) => getSpellPrintData(c).innate.rows.map(r => [r.displayUses, r.displayMax]);
    const cast = (c: Character) => {
        const sc = c.spellcasting!;
        return { ...c, spellcasting: { ...sc, innateSpells: spendInnateUse(sc.innateSpells!, innateRowKey(sc.innateSpells![0])) } };
    };

    it('Captivating Intensity: dopo il riposo 2/2 resta pieno passando per il 1°', async () => {
        const full = await longRest(captivator());
        expect(shown(full)).toEqual([[2, 2]]);
        const low = at(full, 1);
        expect(shown(low)).toEqual([]);
        expect(shown(at(low, 20))).toEqual([[2, 2]]);
    });

    it('Captivating Intensity: ricorda uno o due usi spesi anche al 4° e azzera la spesa nascosta al riposo', async () => {
        const full = captivator();
        expect(shown(full)).toEqual([[2, 2]]);
        const one = cast(full);
        expect(shown(at(one, 4))).toEqual([[0, 1]]);
        expect(shown(at(at(one, 1), 20))).toEqual([[1, 2]]);
        const down = at(cast(one), 4);
        expect(shown(at(down, 20))).toEqual([[0, 2]]);
        const low = at(down, 1);
        expect(shown(at(await longRest(low), 20))).toEqual([[2, 2]]);
    });

    for (const week of [false, true]) it(`ripristina gli usi giornalieri e rispetta la settimana (${week})`, async () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 20, classId: classes.find(x => x.name === 'Bard')!.id,
            feats: ['axial-recall', 'shory-aeromancer', 'studious-capacity'].map(featId => ({ featId, level: 16, source: 'class' as const })) });
        const sc = c.spellcasting!;
        expect(sc.innateSpells).toHaveLength(2);
        const low = recalculateCharacter({ ...c, level: 1,
            spellcasting: { ...sc, innateSpells: sc.innateSpells!.map(s => ({ ...s, uses: 0 })) },
            customResources: c.customResources.map(r => ({ ...r, current: 0 })) });
        const up = recalculateCharacter({ ...await longRest(low, week), level: 20 });
        expect(up.spellcasting!.innateSpells!.find(s => s.period === 'week')?.uses).toBe(week ? 1 : 0);
        expect(up.spellcasting!.innateSpells!.find(s => !s.period)?.uses).toBe(1);
        expect(up.customResources.find(r => r.id === 'bard-studious-capacity')?.current).toBe(1);
    });
});

describe('RestModal: bonus messi in pausa dal telefono (pausedBuffs)', () => {
    it('quelli a tempo o fino alle preparazioni giornaliere scadono come gli accesi; i permanenti restano', async () => {
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-pausa',
            pausedBuffs: [buff('a-round', { duration: 10 }), buff('giornaliero', { expiry: 'daily' }), buff('permanente')],
        });
        expect(after.pausedBuffs?.map(b => b.id)).toEqual(['permanente']);
    });

    it('senza bonus in pausa il campo non compare', async () => {
        const after = await longRest({ ...createEmptyCharacter(), id: 'pg-senza-pausa' });
        expect(after.pausedBuffs ?? []).toEqual([]);
    });
});

describe('RestModal: effetti a tempo e offerte', () => {
    it('quelli che il riposo supera finiscono, con o senza contatore, e le offerte a round; quelli ricevuti restano', async () => {
        const bless = 'Gqy7K6FnbLtwGpud';
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-effetti',
            activeEffects: [
                { id: 'minuti', effectId: bless, roundsRemaining: 10 },
                { id: 'fine-turno', effectId: bless, roundsRemaining: 1, expiry: 'turn-end' },
                { id: 'scritto', effectId: bless },
                { id: 'ricevuto', effectId: bless, roundsRemaining: 3, fromAlly: { uid: 'u', name: 'M', key: 'spell:bless' } },
                { id: 'giorni', effectId: getEffectByName('Temper Armament')!.id },
                { id: 'permanente', effectId: getEffectByName('Throne Card')!.id },
            ],
            manualAllyOffers: [{ key: 'spell:bless', rounds: 10 }],
        });
        expect(after.activeEffects?.map(e => e.id)).toEqual(['ricevuto', 'giorni', 'permanente']);
        expect(after.manualAllyOffers ?? []).toEqual([]);
    });
});

/** Ciò che la scheda salva dopo il riposo, senza altri ricalcoli */
describe('RestModal: i PF temporanei finiscono con gli effetti che il riposo supera', () => {
    const hero = () => recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-pf', level: 8,
        classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    } as Character);
    const on = (name: string) => {
        const def = getEffectByName(name)!;
        return recalculateCharacter(activateLibraryEffect(hero(), createActiveEffect(def, 'card', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })));
    };

    it.each(['Cat Nap', 'False Vitality', 'Heroes\' Call', 'Stalwart\'s Ring', 'Immortal Bastion'])('%s', async name => {
        const before = on(name);
        expect(before.hitPoints.temporary).toBeGreaterThan(0);
        const after = await longRest(before);
        expect(after.activeEffects ?? []).toEqual([]);
        expect(after.hitPoints.temporary).toBe(0);
    });

    it('si spengono anche le spunte che durano fino al turno successivo (Intensificare la Vulnerabilità)', async () => {
        const after = await longRest({ ...hero(), activeToggles: ['implement-held', 'self:effect:intensify-weapon'] });
        expect(after.activeToggles).toEqual(['implement-held']);
    });

    it('i PF temporanei scritti a mano restano', async () => {
        const after = await longRest({ ...hero(), hitPoints: { ...hero().hitPoints, temporary: 7 } });
        expect(after.hitPoints.temporary).toBe(7);
    });

    it('quelli dell\'aura del Legno se ne vanno anche se l\'aura resta accesa', async () => {
        const offer = { key: 'aura:kineticist:wood-aura-junction', kind: 'aura', rank: 3, fromUid: 'u-kin', fromName: 'Kin' } as ReceivedOffer;
        const before = recalculateCharacter(acceptAllyOffer(hero(), offer));
        expect(before.hitPoints.temporary).toBe(3);
        const after = await longRest(before);
        expect(after.activeEffects).toHaveLength(1);
        expect(after.hitPoints.temporary).toBe(0);
    });
});
