/**
 * Incantesimi innati presi da un elenco che dipende da una risposta del talento: il peccato dell'Avenging Runelord, il tipo di
 * drago del benefattore (Dracomancer). La risposta sta nel choiceMap del talento che la chiede (`key`); il talento che ne segue un
 * altro (Expanded Runelord Magic, Elite Dracomancer) usa la sua. Senza risposta vale l'elenco che il talento ha già di suo, così
 * le scelte salvate prima della domanda restano valide.
 */
import type { InnateTradition } from './innateSpellSources';
import { DRAGON_SPELLCASTERS, dragonSpellSlugs } from './dragonSpellcasterSpells';

export interface InnateSpellPool {
    /** Chiave della risposta nel choiceMap */
    key: 'sin' | 'dragon';
    promptKey: string;
    /** `_id` del talento da cui si segue la risposta: qui la domanda compare solo se quel talento manca */
    fromFeat?: string;
    options: { value: string; name: string; nameIt: string }[];
    /** Slug degli incantesimi che la risposta permette per quella scelta */
    spells: (answer: string, selectionKey: string) => string[];
    /** `_id` degli incantesimi permessi con qualunque risposta (quelli nominati dal talento) */
    base?: string[];
    /** Tradizione decisa dalla risposta */
    tradition?: (answer: string) => InnateTradition | undefined;
}

/** I peccati di Thassilon: per ognuno gli incantesimi dal 1° al 9° rango (trucchetti esclusi: non sono «di 6° rango o inferiore») */
export const INNATE_SINS: Record<string, { name: string; nameIt: string; ranks: string[] }> = {
    envy: { name: 'Envy', nameIt: 'Invidia', ranks: ['schadenfreude enfeeble', 'dispel-magic stupefy', 'earthbind thief-of-fortune', 'containment outcasts-curse', 'banishment grisly-growths', 'cursed-metamorphosis spellwrack', 'duplicate-foe planar-seal', 'quandary', 'detonate-magic'] },
    gluttony: { name: 'Gluttony', nameIt: 'Gola', ranks: ['grim-tendrils summon-undead', 'create-food ghoulish-cravings', 'rouse-skeletons vampiric-feast', 'seal-fate vampiric-maiden', 'corrosive-muck slither', 'disintegrate vampiric-exsanguination', 'devouring-void eclipse-burst', 'desiccate', 'massacre'] },
    greed: { name: 'Greed', nameIt: 'Avidità', ranks: ['ant-haul leaden-steps', 'enlarge phantasmal-treasure', 'one-with-stone shrink-item', 'aerial-form shape-stone', 'elemental-form impaling-spike', 'dragon-form petrify', 'chrysopoetic-curse lifewood-cage', 'monstrosity-form', 'metamorphosis'] },
    sloth: { name: 'Sloth', nameIt: 'Accidia', ranks: ['sleep enfeeble', 'ghostly-carrier summon-elemental', 'cozy-cabin slow', 'dull-ambition translocate', 'summon-dragon telekinetic-haul', 'collective-transposition teleport', 'indolent-haze planar-palace', 'quandary', 'resplendent-mansion'] }, // teleport: nel manuale, non nei dati (la descrizione del privilegio la corregge errataSystem)
    wrath: { name: 'Wrath', nameIt: 'Ira', ranks: ['force-barrage thunderstrike', 'blistering-invective floating-flame', 'fireball lightning-bolt', 'ice-storm wall-of-fire', 'howling-blizzard wall-of-ice', 'blinding-fury disintegrate', 'eclipse-burst fiery-body', 'earthquake', 'falling-stars'] },
};

/** `base` = gli incantesimi nominati dal talento; `maxRank` = fin dove arrivano quelli del peccato */
export const sinPool = (base: string[], maxRank: number, fromFeat?: string): InnateSpellPool => ({
    key: 'sin', promptKey: 'featChoice.sin', base, fromFeat,
    options: Object.entries(INNATE_SINS).map(([value, { name, nameIt }]) => ({ value, name, nameIt })),
    spells: sin => INNATE_SINS[sin]?.ranks.slice(0, maxRank).join(' ').split(' ') ?? [],
});

/** Le scelte del Dracomancer si chiamano `rank1`…`rank4` */
export const dragonPool = (fromFeat?: string): InnateSpellPool => ({
    key: 'dragon', promptKey: 'featChoice.benefactorDragon', fromFeat,
    options: Object.entries(DRAGON_SPELLCASTERS).map(([value, [, nameIt]]) =>
        ({ value, name: `${value[0].toUpperCase()}${value.slice(1)} Dragon`, nameIt: `Drago ${nameIt}` })),
    spells: (dragon, selectionKey) => dragonSpellSlugs(dragon, Number(selectionKey.replace('rank', ''))),
    tradition: dragon => DRAGON_SPELLCASTERS[dragon]?.[0],
});
