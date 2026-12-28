/**
 * Magus hybrid studies and Arcane Cascade state (pure functions).
 *
 * The ten studies (Secrets of Magic / Rage of Elements / Impossible Magic) come from the Foundry class features
 * (src/data/pf2e/class-features/magus). Conflux and studious spells are in magusSpellcasting.MAGUS_STUDIES;
 * the numeric effects of the studies (Cascade extra damage, speed, ...) live in the rule pipeline
 * (classFeatureChoices.getClassFeatureSupplementRules). The texts below are short summaries of the Foundry
 * descriptions, not an independent rule source.
 */

import { lookupBySpecialization } from './specializationKeys';
import { clearStances } from './stanceState';
import { getWeapons } from '../data/pf2e-loader';
import { MAGUS_STUDIES, getMagusStudyData } from './magusSpellcasting';
import type { Character } from '@/types/character';
import { activeEquipment } from './grantedItemsActive';
import { getEffectiveWieldedHands } from './weaponGrip';
import type { IconName } from '../icons/names';

export interface HybridStudy {
    /** Slug of the study (same as MAGUS_STUDIES.slug and the `study_` specialization ids) */
    id: string;
    name: string;
    nameIt: string;
    /** Short summary of the study (Foundry description, paraphrased) */
    description: string;
    descriptionIt: string;
    /** Conflux spell of the study */
    conflux: string;
    level: number;
}

const STUDY_TEXTS: Record<string, { nameIt: string; description: string; descriptionIt: string }> = {
    'aloof-firmament': {
        nameIt: 'Firmamento Distaccato',
        description: 'Light swordplay: Cat Fall (no shield, light or no armor); in the stance you gain Quick Jump and flying or jumping does not trigger reactions. After such a move, your next one-handed sword Strike with a free hand deals Cascade extra damage 4 (6 / 8 with weapon specialization / greater).',
        descriptionIt: 'Scherma leggera: Caduta Felina (senza scudo, armatura leggera o nulla); nella posizione ottieni Salto Rapido e volare o saltare non provoca reazioni. Dopo tale movimento, il tuo prossimo Colpo con spada a una mano e mano libera infligge danno extra della Cascata 4 (6 / 8 con Specializzazione con le Armi / Specializzazione con le Armi Superiore).',
    },
    'inexorable-iron': {
        nameIt: 'Ferro Inesorabile',
        description: 'Enormous weapons: entering the stance and at the start of each turn in it, wielding a melee weapon in two hands, you gain temporary Hit Points equal to half your level (minimum 1).',
        descriptionIt: 'Armi enormi: entrando nella posizione e all\'inizio di ogni tuo turno in essa, impugnando un\'arma da mischia a due mani, ottieni Punti Ferita temporanei pari a metà del livello (minimo 1).',
    },
    'laughing-shadow': {
        nameIt: 'Ombra Ridente',
        description: 'In the stance you gain a +5 ft status bonus to Speed (+10 ft if unarmored). Striking an off-guard creature with a completely free other hand raises the Cascade extra damage to 3 (5 / 7 with weapon specialization / greater).',
        descriptionIt: 'Nella posizione ottieni un bonus di status di +1,5 m alla Velocità (+3 m se senza armatura). Colpire una creatura Impreparata con l\'altra mano completamente libera porta il danno extra della Cascata a 3 (5 / 7 con Specializzazione con le Armi / Specializzazione con le Armi Superiore).',
    },
    'resurgent-maelstrom': {
        nameIt: 'Maelstrom Resurgente',
        description: 'Improvised weapons: no -2 item penalty, water trait, minimum damage die d6 (d4 if agile), runes of your unarmed attacks apply, one-handed gain backstabber, two-handed gain forceful; in the stance they gain the versatile traits for the other damage types.',
        descriptionIt: 'Armi improvvisate: niente penalità di -2 all\'oggetto, tratto acqua, dado di danno minimo d6 (d4 se agile), si applicano le rune dei tuoi attacchi senz\'armi, a una mano ottengono il tratto vile, a due mani impeto; nella posizione ottengono i tratti versatile per gli altri tipi di danno.',
    },
    'sparkling-targe': {
        nameIt: 'Rinforziatore Scintillante',
        description: 'Shield defense: you gain Shield Block; in the stance with the shield raised, its circumstance bonus to AC also applies to saves against spells and magical effects, and Shield Block works on magical damage (Hardness increased by your Cascade resistance).',
        descriptionIt: 'Difesa con lo scudo: ottieni Parare con lo Scudo; nella posizione con lo scudo alzato il suo bonus di circostanza alla CA si applica anche ai tiri salvezza contro incantesimi ed effetti magici, e Parare con lo Scudo funziona anche sul danno magico (Durezza aumentata della resistenza della Cascata).',
    },
    'starlit-span': {
        nameIt: 'Campitura Stellata',
        description: 'Spellstrike can be a ranged Strike (target within the first range increment); in the stance your ranged attacks ignore the lesser cover granted by allies.',
        descriptionIt: 'Il Colpo Magico può essere un Colpo a distanza (bersaglio entro il primo incremento di gittata); nella posizione i tuoi attacchi a distanza ignorano la copertura minore data dagli alleati.',
    },
    'twisting-tree': {
        nameIt: 'Albero Tortuoso',
        description: 'Staff: one-handed it gains agile and a d6 damage die; two-handed it gains parry, reach and trip. In the stance, once per round you can change your grip as a free action.',
        descriptionIt: 'Bastone: a una mano ottiene agile e dado di danno d6; a due mani ottiene parata, portata e sbilanciare. Nella posizione, una volta per round puoi cambiare impugnatura come azione gratuita.',
    },
    'twofold-tine': {
        nameIt: 'Doppia Punta',
        description: 'Two weapons: in the stance, after a melee Strike you can raise the Cascade extra damage of another melee weapon in your other hand to 2 until the end of the turn (4 / 6 with weapon specialization / greater).',
        descriptionIt: 'Due armi: nella posizione, dopo un Colpo in mischia puoi portare a 2 il danno extra della Cascata di un\'altra arma da mischia nell\'altra mano fino a fine turno (4 / 6 con Specializzazione con le Armi / Specializzazione con le Armi Superiore).',
    },
    'unfurling-brocade': {
        nameIt: 'Vestito Srotolante',
        description: 'Qi-infused fabric (up to 1 Bulk) used as a bladed scarf, one-handed with a d4 die; in the stance it gains grapple and improves Disarm, Grapple and Trip.',
        descriptionIt: 'Tessuto intriso di qi (fino a 1 Volume) usato come sciarpa-lama, a una mano con dado d4; nella posizione ottiene lotta e migliora Disarmare, Lottare e Sbilanciare.',
    },
    'volatile-spark': {
        nameIt: 'Scintilla Volatile',
        description: 'Spellstrike can be a ranged firearm Strike within the first range increment; with a concussive firearm the spell damage uses the target\'s weakest resistance among the spell\'s type, piercing and bludgeoning. You gain Reloading Cascade.',
        descriptionIt: 'Il Colpo Magico può essere un Colpo a distanza con arma da fuoco entro il primo incremento di gittata; con un\'arma da fuoco concussiva il danno dell\'incantesimo usa la resistenza più bassa del bersaglio tra tipo dell\'incantesimo, perforante e contundente. Ottieni Cascata di Ricarica.',
    },
};

let studiesCache: HybridStudy[] | null = null;

/** The ten hybrid studies */
export function getAllHybridStudies(): HybridStudy[] {
    if (!studiesCache) {
        studiesCache = MAGUS_STUDIES.map(s => {
            const text = STUDY_TEXTS[s.slug];
            const name = s.slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
            return {
                id: s.slug,
                name,
                nameIt: text.nameIt,
                description: text.description,
                descriptionIt: text.descriptionIt,
                conflux: s.conflux,
                level: 1,
            };
        });
    }
    return studiesCache;
}

export function getHybridStudyById(studyId: string): HybridStudy | null {
    return getAllHybridStudies().find(s => s.id === studyId) || null;
}

// ============================================
// CHARACTER STATE
// ============================================

/** Character's hybrid study: the modal's own selection, else the builder's classSpecializationId */
export function getMagusHybridStudy(character: Character): HybridStudy | null {
    if (character.magusHybridStudy) return getHybridStudyById(character.magusHybridStudy.studyId);
    // Builder stores `study_sparkling_targe`; resolve it to the study slug
    const table: Record<string, HybridStudy> = {};
    for (const s of getAllHybridStudies()) table[s.id] = s;
    return lookupBySpecialization(character, table) || null;
}

export function setMagusHybridStudy(character: Character, studyId: string): Character {
    const study = getHybridStudyById(studyId);
    if (!study) return character;
    return {
        ...character,
        magusHybridStudy: {
            studyId: study.id,
            studyName: study.name,
            studyNameIt: study.nameIt,
            cascadeActive: false,
            cascadeStartedAt: undefined,
        },
    };
}

export function activateArcaneCascade(character: Character): Character {
    const study = getMagusHybridStudy(character);
    if (!study) return character;
    return {
        ...clearStances(character),
        magusHybridStudy: {
            studyId: study.id,
            studyName: study.name,
            studyNameIt: study.nameIt,
            ...character.magusHybridStudy,
            cascadeActive: true,
            cascadeStartedAt: new Date().toISOString(),
        },
    };
}

export function deactivateArcaneCascade(character: Character): Character {
    if (!character.magusHybridStudy) return character;
    return {
        ...character,
        magusHybridStudy: {
            ...character.magusHybridStudy,
            cascadeActive: false,
            cascadeStartedAt: undefined,
        },
    };
}

export function toggleArcaneCascade(character: Character): Character {
    return character.magusHybridStudy?.cascadeActive ? deactivateArcaneCascade(character) : activateArcaneCascade(character);
}

/** Arcane Cascade damage type: chosen by the player (the last spell cast), default force */
export function getArcaneCascadeDamageType(character: Character): string {
    return character.arcaneCascadeDamageType || 'force';
}

/**
 * Inexorable Iron: entering Arcane Cascade and at the start of each turn in it, wielding a melee weapon in two hands,
 * you gain temporary Hit Points equal to half your level (minimum 1). 0 for any other study.
 */
export function getInexorableIronTempHp(character: Character): number {
    if (getMagusHybridStudy(character)?.id !== 'inexorable-iron') return 0;
    return Math.max(1, Math.floor((character.level || 1) / 2));
}

/** Gain the Inexorable Iron temporary HP (they do not stack: the higher value is kept). */
export function gainInexorableIronTempHp(character: Character): Character {
    const amount = getInexorableIronTempHp(character);
    if (amount <= 0) return character;
    const hp = character.hitPoints;
    return { ...character, hitPoints: { ...hp, temporary: Math.max(hp.temporary || 0, amount) } };
}

// ============================================
// UI HELPERS
// ============================================

export function getHybridStudyInfo(character: Character): {
    currentStudy: HybridStudy | null;
    cascadeActive: boolean;
    cascadeDamageType: string;
    studiousSpells: string[];
} {
    const study = getMagusHybridStudy(character);
    return {
        currentStudy: study,
        cascadeActive: character.magusHybridStudy?.cascadeActive || false,
        cascadeDamageType: getArcaneCascadeDamageType(character),
        studiousSpells: getMagusStudyData(character)?.studious ?? [],
    };
}

export function formatHybridStudyName(study: HybridStudy, language: 'en' | 'it'): string {
    return language === 'it' ? study.nameIt : study.name;
}

/** Catalog icon of a hybrid study (the catalog uses the study id as icon name). */
export function getStudyIcon(studyId: string): IconName {
    const icons: Record<string, IconName> = {
        'sparkling-targe': 'sparkling-targe',
        'starlit-span': 'starlit-span',
        'twisting-tree': 'twisting-tree',
        'aloof-firmament': 'aloof-firmament',
        'inexorable-iron': 'inexorable-iron',
        'laughing-shadow': 'laughing-shadow',
        'unfurling-brocade': 'unfurling-brocade',
        'resurgent-maelstrom': 'resurgent-maelstrom',
        'twofold-tine': 'twofold-tine',
        'volatile-spark': 'volatile-spark',
    };
    return icons[studyId] || 'hybrid-study';
}

export function getDamageTypeIcon(damageType: string): IconName {
    const icons: Record<string, IconName> = {
        'bludgeoning': 'bludgeoning',
        'piercing': 'piercing',
        'slashing': 'slashing',
        'force': 'force',
    };
    return icons[damageType] || 'explosion';
}

/** Is a melee weapon wielded in two hands (the 1H/2H grip is stored on the equipment entry as `wielded.hands`)? */
export function isWieldingTwoHandedMelee(character: Character): boolean {
    const weapons = getWeapons();
    return activeEquipment(character.equipment).some(e => {
        const def = weapons.find(w => w.id === e.id);
        // The grip really held (a two-handed weapon with no jousting trait is in two hands whatever grip was saved: weaponGrip.ts)
        if (getEffectiveWieldedHands(character, e, def) !== 2) return false;
        return !!def && !def.range;
    });
}
