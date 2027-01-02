// @vitest-environment happy-dom
/**
 * Le creature evocate hanno già il tiro dei danni dal loro statblock (`GMMonsterStatBlock` con `ownerRoll`): danno, critico ×2 e triplo ×3,
 * tirati come tiri del giocatore. Il lotto «danni dei compagni» (docs/report/fix-danni-compagni.md) non le tocca: questo test lo prova.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { createSummonedPet, type SummonPet } from '../../utils/summonedCreatures';
import { SummonCard } from './SummonCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
let container: HTMLDivElement;
let root: Root;
let rat: SummonPet;

beforeAll(async () => {
    await loadContentTranslations();
    const creature = await loadCreature('giant-rat');
    rat = createSummonedPet(foundryCreatureToGMMonster(creature!, { id: 'db:giant-rat' }), {
        creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: 1, now: 1, id: 's1',
    });
}, 60_000);

afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

describe('evocazioni: tiro dei danni dallo statblock', () => {
    it('Ratto Gigante, Fauci: danno, critico ×2 e triplo ×3 si tirano come tiri del giocatore', async () => {
        localStorage.setItem('pf2e-language', 'it');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><Probe /><SummonCard pet={rat} onChange={() => undefined} onDismiss={() => undefined} /></DiceRollerProvider></LanguageProvider>);
        });
        const damage = container.querySelector('.gm-damage-button') as HTMLButtonElement;
        const crit = container.querySelector('.gm-crit-button:not(.gm-triple-button)') as HTMLButtonElement;
        const triple = container.querySelector('.gm-triple-button') as HTMLButtonElement;
        expect([damage, crit, triple].map(button => button?.disabled)).toEqual([false, false, false]);

        await act(async () => { damage.click(); });
        const normal = api.rolls.at(-1)!;
        expect(normal.formula).toMatch(/^\d+d\d+/);
        expect(normal.doubled).toBeUndefined();
        expect(normal.damage).toBe(true);
        // a player's roll, not tied to a GM monster
        expect('monsterId' in normal).toBe(false);

        await act(async () => { crit.click(); });
        expect(api.rolls.at(-1)!.doubled).toBe(true);
        await act(async () => { triple.click(); });
        expect(api.rolls.at(-1)!.damageFactor).toBe(3);
    });
});
