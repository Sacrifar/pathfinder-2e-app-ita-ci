/**
 * Catalogo delle abilità del famiglio e del padrone: una voce per ogni file del pacchetto Foundry `pf2e/familiar-abilities` (nome e testo
 * inglese da lì, italiano da familiarAbilitiesIt.ts). Id: `fam-<nome del file>`.
 * Legge il blob dei dati di gioco: chiamare solo DENTRO le funzioni, mai a livello di modulo.
 */
import type { PetAbility } from '../types/character';
import { cleanAndParseDescription } from '../utils/pf2eAnnotationParser';
import { getGameData, type GameData } from './gameDataStore';
import { FAMILIAR_ABILITIES_IT } from './familiarAbilitiesIt';

interface RawFamiliarAbility {
    name: string;
    system: { description: { value: string }; actionType?: { value?: string }; actions?: { value?: number | null } };
}

/** I collegamenti agli oggetti «Effect: …» in coda al testo servono a Foundry per trascinare l'effetto: non sono testo della regola */
const EFFECT_LINKS = /@UUID\[Compendium\.pf2e\.[a-z-]*effects\.Item\.[^\]]*\](?:\{[^}]*\})?/g;

function toAbility(slug: string, raw: RawFamiliarAbility): PetAbility {
    const description = cleanAndParseDescription(raw.system.description.value.replace(EFFECT_LINKS, ''))
        .replace(/\s+/g, ' ').trim();
    const [nameIt, descriptionIt] = FAMILIAR_ABILITIES_IT[slug] ?? [undefined, undefined];
    const actionType = raw.system.actionType?.value;
    const cost = raw.system.actions?.value;
    const type: PetAbility['type'] = actionType === 'reaction' ? 'reaction'
        : actionType === 'free' ? 'free' : actionType === 'action' ? 'action' : 'passive';
    return {
        id: `fam-${slug}`,
        name: raw.name,
        ...(nameIt ? { nameIt } : {}),
        description,
        ...(descriptionIt ? { descriptionIt } : {}),
        type,
        ...(type === 'action' && (cost === 1 || cost === 2 || cost === 3) ? { actionCost: cost } : {}),
    };
}

let cache: { data: GameData; abilities: PetAbility[] } | undefined;

/** Il catalogo, in ordine alfabetico del nome inglese */
export function getFamiliarCatalog(): PetAbility[] {
    const data = getGameData('getFamiliarCatalog');
    if (cache?.data !== data) {
        const abilities = Object.entries(data['familiar-abilities'])
            .map(([file, module]) => toAbility(file.slice(file.lastIndexOf('/') + 1).replace(/\.json$/, ''), module.default as RawFamiliarAbility))
            .sort((a, b) => a.name.localeCompare(b.name, 'en'));
        cache = { data, abilities };
    }
    return cache.abilities;
}
