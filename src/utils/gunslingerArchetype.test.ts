import { expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { migrateFeatIds } from './archetypeDedication';
import { getArchetypeDeedDisplay, initializeGunslingerArchetype, updateGunslingerArchetypeState } from './gunslingerArchetype';

it("la fonte dell'impresa iniziale resta risolvibile dopo la migrazione di Slinger's Readiness", () => {
    const c = initializeGunslingerArchetype({
        ...createEmptyCharacter(), level: 6, feats: [
            { featId: 'gunslinger-dedication', source: 'class', level: 2 },
            { featId: 'JxSxCTJOOayIdO4B', source: 'class', level: 6 },
        ],
    }, 'sniper');
    for (const sheet of [c, migrateFeatIds(c)]) {
        const [deed] = getArchetypeDeedDisplay(updateGunslingerArchetypeState(sheet));
        expect(getFeatById(deed.sourceFeat)?.name).toBe("Slinger's Readiness");
    }
});
