/**
 * Vishkanya venom debilitations (Lost Omens: Impossible Lands). The Envenom action (granted by the ancestry feature Innate Venom)
 * applies minor vishkanyan venom; Debilitating Venom and Stronger Debilitating Venom let the player add ONE debilitation to it each
 * time ("You can apply only one debilitation to your venom"). Each feat copy stores its debilitation as a ChoiceSet pick
 * (featSupplementRules.ts); this module reads the picks and writes the stage table into the Envenom card.
 * Which debilitation to use is a choice made at the table, so the card lists the available ones and applies nothing by itself.
 */
import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getConditionNameIt, venomDebilitationNamesIt } from '../data/translations';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { formatDistance } from './formatDistance';

type Language = 'en' | 'it';

interface StageEffect {
    /** Penalty to Speed, in feet */
    speed?: number;
    /** Bonus type of the Speed penalty: 'status' for Hampering; Stumbling stage 3 states no type in the feat */
    speedType?: 'status';
    /** Conditions applied, slug + value (off-guard has none) */
    conditions?: Array<[slug: string, value?: number]>;
}

export interface VenomDebilitation {
    id: string;
    /** English name; the Italian one is `venomDebilitationNamesIt` (translations.ts) */
    name: string;
    /** Level of the feat that adds it (5 Debilitating Venom, 13 Stronger Debilitating Venom) */
    level: number;
    /** Damage dice removed from every stage */
    dice: number;
    /** Stage 1, 2 and 3 */
    stages: [StageEffect, StageEffect, StageEffect];
}

/** Feat slug + the flag of its ChoiceSet */
const SOURCES: Array<{ slug: string; flag: string }> = [
    { slug: 'debilitating-venom', flag: 'debilitatingVenom' },
    { slug: 'stronger-debilitating-venom', flag: 'strongerDebilitatingVenom' },
];

// Stages exactly as the feat descriptions list them. Hampering/Stumbling reduce no dice (level 5); the level 13 ones do.
const DEBILITATIONS: Record<string, VenomDebilitation> = {
    hampering: { id: 'hampering', name: 'Hampering', level: 5, dice: 0, stages: [{ speed: 5, speedType: 'status' }, { speed: 5, speedType: 'status' }, { speed: 10, speedType: 'status' }] },
    stumbling: { id: 'stumbling', name: 'Stumbling', level: 5, dice: 0, stages: [{}, { conditions: [['off-guard']] }, { conditions: [['off-guard']], speed: 5 }] },
    bungling: { id: 'bungling', name: 'Bungling', level: 13, dice: 1, stages: [{}, { conditions: [['clumsy', 1]] }, { conditions: [['clumsy', 2]] }] },
    devitalizing: { id: 'devitalizing', name: 'Devitalizing', level: 13, dice: 3, stages: [{}, { conditions: [['drained', 1]] }, { conditions: [['drained', 2]] }] },
    nauseating: { id: 'nauseating', name: 'Nauseating', level: 13, dice: 2, stages: [{}, { conditions: [['sickened', 1]] }, { conditions: [['sickened', 2]] }] },
    weakening: { id: 'weakening', name: 'Weakening', level: 13, dice: 1, stages: [{ conditions: [['enfeebled', 1]] }, { conditions: [['enfeebled', 1]] }, { conditions: [['enfeebled', 2]] }] },
};

/** Debilitations the character picked with its Debilitating Venom / Stronger Debilitating Venom feats (feats above its level are ignored). */
export function getEnvenomDebilitations(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): VenomDebilitation[] {
    const out: VenomDebilitation[] = [];
    const seen = new Set<string>();
    for (const owned of getEffectiveFeats(character)) {
        if (owned.level > (character.level || 1)) continue;
        const loaded = getFeatById(owned.featId);
        const source = loaded && SOURCES.find(s => s.slug === loaded.id);
        if (!loaded || !source) continue;
        const pick = getFeatChoiceValue(owned, loaded, source.flag);
        const debilitation = pick ? DEBILITATIONS[pick.toLowerCase()] : undefined;
        if (!debilitation || seen.has(debilitation.id)) continue;
        seen.add(debilitation.id);
        out.push(debilitation);
    }
    return out;
}

const EN_UI = { title: 'Debilitations (apply only one to your venom)', reduce: (n: number) => `Reduce damage by ${n} ${n === 1 ? 'die' : 'dice'}`, stage: 'Stage', none: 'no effect', and: ' and ', level: 'level' };
const IT_UI = { title: 'Debilitazioni (se ne applica una sola al veleno)', reduce: (n: number) => `Riduci il danno di ${n} ${n === 1 ? 'dado' : 'dadi'}`, stage: 'Fase', none: 'nessun effetto', and: ' e ', level: 'livello' };

function conditionText(slug: string, value: number | undefined, language: Language): string {
    const name = language === 'it'
        ? getConditionNameIt(slug) ?? slug
        : slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-');
    return value === undefined ? name : `${name} ${value}`;
}

function stageText(effect: StageEffect, language: Language): string {
    const ui = language === 'it' ? IT_UI : EN_UI;
    const parts = (effect.conditions ?? []).map(([slug, value]) => conditionText(slug, value, language));
    if (effect.speed) {
        // The distance carries the minus sign (en dash, as in the feat text): it is a penalty
        const d = `–${formatDistance(effect.speed, language)}`;
        const status = effect.speedType === 'status';
        parts.push(language === 'it'
            ? `penalità ${status ? 'di status ' : ''}di ${d} alla Velocità`
            : `${d} ${status ? 'status ' : ''}penalty to Speed`);
    }
    return parts.length ? parts.join(ui.and) : ui.none;
}

/**
 * HTML appended to the Envenom action description: one block per debilitation the character can choose (empty without any).
 * Same markup as the Foundry descriptions (`<p><strong>` lines) so the card renders it like the rest of the text.
 */
export function getEnvenomDebilitationsHtml(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, language: Language): string {
    const list = getEnvenomDebilitations(character);
    if (!list.length) return '';
    const ui = language === 'it' ? IT_UI : EN_UI;
    const blocks = list.map(d => {
        const header = `<p><strong>${language === 'it' ? venomDebilitationNamesIt[d.id] ?? d.name : d.name}</strong> (${ui.level} ${d.level})${d.dice ? ` ${ui.reduce(d.dice)}` : ''}</p>`;
        const stages = d.stages.map((s, i) => `<p><strong>${ui.stage} ${i + 1}</strong> ${stageText(s, language)}</p>`).join('');
        return header + stages;
    });
    return `<hr /><p><strong>${ui.title}</strong></p>${blocks.join('')}`;
}
