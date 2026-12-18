import { describe, it, expect } from 'vitest';
import { findClassFeatureAction, getClassFeatureAction } from './classFeatureAction';

const mk = (name: string, cost: '1' | '2' | '3' | 'free' | 'reaction', dir: string, passive = false) =>
    ({ name, cost, filePath: `./pf2e/actions/class/${dir}/${name}.json`, passive });

describe('findClassFeatureAction', () => {
    const actions = [mk('Confident Finisher', '1', 'swashbuckler'), mk('Opportune Riposte', 'reaction', 'swashbuckler'),
        mk('Quick-Tempered', 'free', 'barbarian'), mk('Pursue a Lead', '1', 'inventor', true), mk('Taunt', '1', 'guardian')];
    it('maps cost to the action icon data', () => {
        expect(findClassFeatureAction('Confident Finisher', actions)).toEqual({ actionType: 'action', actionCost: 1 });
        expect(findClassFeatureAction('opportune riposte', actions)).toEqual({ actionType: 'reaction', actionCost: null });
        expect(findClassFeatureAction('Quick-Tempered', actions)).toEqual({ actionType: 'free', actionCost: null });
    });
    it('ignores passive and unknown names', () => {
        expect(findClassFeatureAction('Pursue a Lead', actions)).toBeUndefined();
        expect(findClassFeatureAction('Sneak Attack', actions)).toBeUndefined();
    });
    it('prefers the action of the given class', () => {
        const dup = [mk('Strike', '2', 'fighter'), mk('Strike', '1', 'rogue')];
        expect(findClassFeatureAction('Strike', dup, 'Rogue')).toEqual({ actionType: 'action', actionCost: 1 });
    });
});

describe('getClassFeatureAction (real data)', () => {
    it('Confident Finisher costs 1 action, Opportune Riposte is a reaction', () => {
        expect(getClassFeatureAction('Confident Finisher', 'Swashbuckler')).toEqual({ actionType: 'action', actionCost: 1 });
        expect(getClassFeatureAction('Opportune Riposte', 'Swashbuckler')?.actionType).toBe('reaction');
    });
});
