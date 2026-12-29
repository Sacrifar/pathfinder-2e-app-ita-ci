import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { getGlossaryEntry } from '../../data/monsterAbilityGlossary';
import type { DiceRoll } from '../../types/dice';

let currentLanguage = 'en';
let realText: Record<string, string> = {};
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => realText[key] ?? key, language: currentLanguage }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => (currentLanguage === 'it' && entity.nameIt ? entity.nameIt : entity.name),
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({ rollSessionMonster: vi.fn() }));

import type { StrikeApplyTargets } from '../../utils/strikeEffectApply';
// Import statico dopo i vi.mock: il setup (src/testSetup.ts) rivaluta da solo i moduli UI prima di un file con mock.
import { GlossaryChips } from './GMMonsterStatBlock';
import { StrikeEffectApply } from './StrikeEffectApply';

const targets = (extra: Partial<StrikeApplyTargets> = {}): StrikeApplyTargets => ({
    monsters: [{ id: 'm1', label: 'Lupo (1)' }, { id: 'm2', label: 'Lupo (2)' }],
    players: [{ id: 'u1', label: 'Aldo' }],
    onMonsterCondition: vi.fn(),
    onPlayerCondition: vi.fn(),
    ...extra,
});

beforeEach(() => {
    currentLanguage = 'en';
    realText = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('gm.strikeApply.') || key.startsWith('gm.glossary.') || key.startsWith('gm.maneuver.') || key.startsWith('gmCheat.combat.degree.')));
});
afterEach(() => { realText = {}; currentLanguage = 'en'; });

describe('StrikeEffectApply (L17-9)', () => {
    it('con la condizione dell\'esito: pulsante «Apply Grabbed to…», chiuso di default', () => {
        const html = renderToStaticMarkup(<StrikeEffectApply conditionIds={['grabbed']} targets={targets()} />);
        expect(html).toContain('Apply Grabbed to…');
        expect(html).toContain('aria-expanded="false"');
        expect(html).not.toContain('Lupo (1)');
    });

    it('menu aperto: righe-mostro e giocatori in due gruppi', () => {
        const html = renderToStaticMarkup(<StrikeEffectApply conditionIds={['grabbed']} targets={targets()} initialOpen />);
        expect(html).toContain('Lupo (1)');
        expect(html).toContain('Lupo (2)');
        expect(html).toContain('Aldo');
        expect(html).toContain('>Creatures<');
        expect(html).toContain('>Players<');
    });

    it('esito senza condizioni (fallimento): nessun pulsante', () => {
        expect(renderToStaticMarkup(<StrikeEffectApply conditionIds={[]} targets={targets()} />)).toBe('');
    });

    it('nessun altro nel tracker: pulsante aria-disabled con la spiegazione visibile', () => {
        const html = renderToStaticMarkup(<StrikeEffectApply conditionIds={['prone']} targets={targets({ monsters: [], players: [] })} initialOpen />);
        expect(html).toContain('aria-disabled="true"');
        expect(html).not.toContain('disabled=""');
        expect(html).toContain('<small class="gm-apply-empty">There is no one else in the tracker');
        expect(html).not.toContain('gm-apply-menu');
    });

    it('in italiano il nome della condizione è quello dell\'app', () => {
        currentLanguage = 'it';
        realText = Object.fromEntries(Object.entries(itDict).filter(([key]) => key.startsWith('gm.strikeApply.')));
        const html = renderToStaticMarkup(<StrikeEffectApply conditionIds={['grabbed']} targets={targets()} />);
        expect(html).toContain('Applica Afferrato a…');
    });
});

describe('«Applica a…» nel riquadro della manovra (statblock)', () => {
    const fakeRoll = (total: number, natural: number) =>
        ({ id: 'r1', formula: '1d20+10', total, rolls: [{ sides: 20, results: [natural], total: natural }], landed: true } as unknown as DiceRoll);
    const chips = (effect: 'grab' | 'knockdown' | 'push', roll: DiceRoll | undefined, dc: string, applyTargets: StrikeApplyTargets | undefined) =>
        renderToStaticMarkup(<GlossaryChips escapeDc={24} initialOpen={effect}
            items={[{ entry: getGlossaryEntry(effect)!, label: effect }]}
            maneuver={{ bonus: 10, rollFor: () => roll, onRoll: () => undefined, initialDc: dc, applyTargets }} />);

    it('successo di Afferrare: compare «Apply Grabbed to…»; successo critico: Restrained', () => {
        expect(chips('grab', fakeRoll(22, 12), '18', targets())).toContain('Apply Grabbed to…');
        expect(chips('grab', fakeRoll(30, 16), '18', targets())).toContain('Apply Restrained to…');
        expect(chips('knockdown', fakeRoll(22, 12), '18', targets())).toContain('Apply Prone to…');
    });

    it('senza sessione col GM (nessun bersaglio passato) il pulsante non c\'è', () => {
        const html = chips('grab', fakeRoll(22, 12), '18', undefined);
        expect(html).toContain('Success: Grabbed');
        expect(html).not.toContain('gm-apply');
        expect(html).not.toContain('to…');
    });

    it('esito senza condizioni (fallimento, Spingere, nessun tiro, tiro ancora in corso): nessun pulsante', () => {
        expect(chips('grab', fakeRoll(10, 5), '18', targets())).not.toContain('gm-apply');
        expect(chips('push', fakeRoll(22, 12), '18', targets())).not.toContain('gm-apply');
        expect(chips('grab', undefined, '18', targets())).not.toContain('gm-apply');
        expect(chips('grab', fakeRoll(22, 12), '', targets())).not.toContain('gm-apply');
        const pending = { ...fakeRoll(22, 12), landed: false } as DiceRoll;
        expect(chips('grab', pending, '18', targets())).not.toContain('gm-apply');
    });
});
