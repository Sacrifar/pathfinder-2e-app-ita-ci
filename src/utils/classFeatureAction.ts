import { getActions, type LoadedAction } from '../data/pf2e-loader';

export interface ClassFeatureAction {
    actionType: 'action' | 'reaction' | 'free';
    actionCost: number | null;
}

type ActionLike = Pick<LoadedAction, 'name' | 'cost' | 'filePath' | 'passive'>;

/**
 * Class features that have a same-named class action (Confident Finisher, Opportune Riposte, Rage...)
 * are Foundry "passive" features, but they are used as actions: look the action up by name so the
 * sheet can show its cost. Prefers the action from the feature's own class folder, ignores passive ones.
 */
export function findClassFeatureAction(name: string, actions: ActionLike[], className?: string): ClassFeatureAction | undefined {
    const wanted = name.trim().toLowerCase();
    const matches = actions.filter(a => !a.passive && a.filePath.includes('/actions/class/') && a.name.trim().toLowerCase() === wanted);
    if (matches.length === 0) return undefined;
    const folder = className ? `/actions/class/${className.toLowerCase().replace(/\s+/g, '-')}/` : '';
    const action = (folder ? matches.find(a => a.filePath.includes(folder)) : undefined) ?? matches[0];
    if (action.cost === 'reaction') return { actionType: 'reaction', actionCost: null };
    if (action.cost === 'free') return { actionType: 'free', actionCost: null };
    return { actionType: 'action', actionCost: Number(action.cost) };
}

export function getClassFeatureAction(name: string, className?: string): ClassFeatureAction | undefined {
    return findClassFeatureAction(name, getActions(), className);
}
