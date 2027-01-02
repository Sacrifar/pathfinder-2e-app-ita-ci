import React, { useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { getActions, type LoadedAction } from '../../data/pf2e-loader';
import { skills as skillDefs } from '../../data/skills';
import { actionNameTranslations, getLoreNameIt, getSkillNameEn } from '../../data/translations';
import { Proficiency, Character } from '../../types';
import { ActionIcon } from '../../utils/actionIcons';
import { skillActivityKey } from '../../utils/skillActivity';
import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import { Icon } from '../common/Icon';
import { hasVersatilePerformance } from '../../utils/prereqValidator';
import { versatilePerformanceActionsFor } from '../../utils/versatilePerformance';
import { hasAssuredKnowledge, getAssuredKnowledgeResult } from '../../utils/assuredKnowledge';
import { canUseDeceptiveTactics, hasDeceptiveTactics } from '../../utils/commanderSimpleFeats';
import { getLoreInPlace, getWarfareLoreModifier } from '../../utils/tacticRolls';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { getLoreLabel } from '../../utils/knownLore';
import { applyArmedModifiers } from '../../utils/optionalRollStore';
import { getSkillConditionExisting } from '../../utils/conditionModifiers';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../../utils/checkRollDegree';
import { formatMessage } from '../../utils/formatMessage';
import { getContentNameIt } from '../../data/translations';
import { hasEnigmasKnowledge } from '../../utils/bardFeatEffects';
import { getEclecticSkillEffectiveProficiency } from '../../utils/bardSkills';

// Skills that use Recall Knowledge
const RECALL_KNOWLEDGE_SKILLS = [
    'arcana', 'occultism', 'religion', 'society', 'nature', 'crafting', 'medicine',
    'geography', 'history', 'nobility', 'planes'
];

// Skill actions mapped to their required skill and minimum proficiency
const SKILL_ACTION_REQUIREMENTS: Record<string, { skill: string; minProficiency: Proficiency }> = {
    // Acrobatics
    'Balance': { skill: 'acrobatics', minProficiency: 'untrained' },
    'Tumble Through': { skill: 'acrobatics', minProficiency: 'untrained' },
    'Maneuver in Flight': { skill: 'acrobatics', minProficiency: 'trained' },
    'Squeeze': { skill: 'acrobatics', minProficiency: 'trained' },
    // Athletics
    'Climb': { skill: 'athletics', minProficiency: 'untrained' },
    'Force Open': { skill: 'athletics', minProficiency: 'untrained' },
    'Grapple': { skill: 'athletics', minProficiency: 'untrained' },
    'High Jump': { skill: 'athletics', minProficiency: 'untrained' },
    'Long Jump': { skill: 'athletics', minProficiency: 'untrained' },
    'Shove': { skill: 'athletics', minProficiency: 'untrained' },
    'Swim': { skill: 'athletics', minProficiency: 'untrained' },
    'Trip': { skill: 'athletics', minProficiency: 'untrained' },
    'Disarm': { skill: 'athletics', minProficiency: 'trained' },
    // Stealth
    'Hide': { skill: 'stealth', minProficiency: 'untrained' },
    'Sneak': { skill: 'stealth', minProficiency: 'untrained' },
    'Conceal an Object': { skill: 'stealth', minProficiency: 'untrained' },
    // Thievery
    'Palm an Object': { skill: 'thievery', minProficiency: 'untrained' },
    'Steal': { skill: 'thievery', minProficiency: 'untrained' },
    'Disable a Device': { skill: 'thievery', minProficiency: 'trained' },
    'Pick a Lock': { skill: 'thievery', minProficiency: 'trained' },
    // Deception
    'Create a Diversion': { skill: 'deception', minProficiency: 'untrained' },
    'Feint': { skill: 'deception', minProficiency: 'trained' },
    'Lie': { skill: 'deception', minProficiency: 'untrained' },
    'Impersonate': { skill: 'deception', minProficiency: 'untrained' },
    // Diplomacy
    'Gather Information': { skill: 'diplomacy', minProficiency: 'untrained' },
    'Make an Impression': { skill: 'diplomacy', minProficiency: 'untrained' },
    'Request': { skill: 'diplomacy', minProficiency: 'untrained' },
    // Intimidation
    'Coerce': { skill: 'intimidation', minProficiency: 'untrained' },
    'Demoralize': { skill: 'intimidation', minProficiency: 'untrained' },
    // Medicine
    'Administer First Aid': { skill: 'medicine', minProficiency: 'untrained' },
    'Treat Disease': { skill: 'medicine', minProficiency: 'trained' },
    'Treat Poison': { skill: 'medicine', minProficiency: 'trained' },
    'Treat Wounds': { skill: 'medicine', minProficiency: 'trained' },
    // Nature
    'Command an Animal': { skill: 'nature', minProficiency: 'untrained' },
    // Performance
    'Perform': { skill: 'performance', minProficiency: 'untrained' },
    // Crafting
    'Repair': { skill: 'crafting', minProficiency: 'untrained' },
    'Craft': { skill: 'crafting', minProficiency: 'trained' },
    // Survival
    'Sense Direction': { skill: 'survival', minProficiency: 'untrained' },
    'Track': { skill: 'survival', minProficiency: 'trained' },
    'Cover Tracks': { skill: 'survival', minProficiency: 'trained' },
    'Subsist': { skill: 'survival', minProficiency: 'untrained' },
};

const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

type DisplayAction = (LoadedAction | VirtualAction) & {
    minProficiency?: Proficiency;
    _versatilePerformance?: boolean;
    _originalSkill?: string;
};

interface VirtualAction {
    id: string;
    name: string;
    cost: '1' | '2' | '3' | 'free' | 'reaction';
    description: string;
    traits: string[];
    minProficiency: Proficiency;
    activityName?: string;
}

interface SkillActionsModalProps {
    isOpen: boolean;
    onClose: () => void;
    skillName: string;
    characterProficiency: Proficiency;
    character?: Character; // Optional: for Versatile Performance check
    /** Modificatori totali della scheda per abilità (nome in minuscolo): la variante «tramite Esibizione» li mette a confronto */
    skillModifiers?: Readonly<Record<string, number>>;
}

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`;

function WarfareCheck({ character, action }: { character: Character; action: string }) {
    const { language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const modifier = getWarfareLoreModifier(character);
    if (modifier === undefined) return null;
    const label = getLoreLabel('Warfare Lore', language);
    const name = language === 'it' ? actionNameTranslations[action] || action : action;
    return <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
        // Still a Deception check. Only the base modifier comes from Warfare Lore.
        const selector = 'skill-deception';
        const armed = applyArmedModifiers(selector, modifier, [...(character.buffs ?? []), ...getSkillConditionExisting(character, 'int')]);
        rollDice('1d20' + signed(armed.modifier), name + ' · ' + label + armed.labelSuffix, {
            degreeRoll: buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, selector)),
        });
    }}>{label} {signed(modifier)}</button>;
}

// Modal state to track expanded action
const useExpandedAction = (initialState: string | null = null) => {
    const [expandedActionId, setExpandedActionId] = React.useState<string | null>(initialState);

    const toggleExpanded = (id: string) => {
        setExpandedActionId(prev => prev === id ? null : id);
    };

    return { expandedActionId, toggleExpanded };
};

// Create Recall Knowledge action for knowledge skills
const createRecallKnowledgeAction = (
    skillName: string,
    skillDisplayName: string,
    t: (key: string) => string
): VirtualAction => {
    const skillLower = skillName.toLowerCase();
    const dcKeys: Record<string, string> = {
        arcana: 'creatures', crafting: 'items', occultism: 'entities',
        religion: 'deities', society: 'info', nature: 'creatures',
    };
    const topicKey = skillLower in dcKeys ? skillLower : 'default';
    const dcExamples = t(`skillAct.rk.dc.${dcKeys[skillLower] || 'default'}`);
    const topicExamples = t(`skillAct.rk.topics.${topicKey}`);

    return {
        id: `recall-knowledge-${skillLower}`,
        name: t('skillAct.rk.name'),
        cost: '1' as const,
        description: formatMessage(t('skillAct.rk.desc'), { skill: skillDisplayName, dc: dcExamples, topics: topicExamples }),
        traits: ['secret'],
        minProficiency: 'untrained' as Proficiency,
    };
};

// Create skill-specific actions for trained+ skills
const createSkillSpecificActions = (skillName: string, t: (key: string) => string): VirtualAction[] => {
    const skillLower = skillName.toLowerCase();
    const actions: VirtualAction[] = [];

    if (skillLower === 'arcana') {
        actions.push(
            {
                id: 'borrow-arcane-spell',
                name: t('skillAct.borrow.name'),
                activityName: 'Borrow an Arcane Spell',
                cost: '1' as const,
                description: t('skillAct.borrow.desc'),
                traits: ['manipulate'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'decipher-writing-arcana',
                name: t('skillAct.decipher.name'),
                activityName: 'Decipher Writing',
                cost: '1' as const,
                description: t('skillAct.decipher.desc'),
                traits: ['secret', 'exploration'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'identify-magic-arcana',
                name: t('skillAct.identifyMagic.name'),
                activityName: 'Identify Magic',
                cost: '1' as const,
                description: t('skillAct.identifyMagic.desc'),
                traits: ['concentrate', 'secret'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'learn-spell-arcana',
                name: t('skillAct.learnSpell.name'),
                activityName: 'Learn a Spell',
                cost: '1' as const,
                description: t('skillAct.learnSpell.desc'),
                traits: ['exploration'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    } else if (skillLower === 'crafting') {
        actions.push(
            {
                id: 'craft-item',
                name: t('skillAct.craft.name'),
                activityName: 'Craft',
                cost: '1' as const,
                description: t('skillAct.craft.desc'),
                traits: ['downtime', 'manipulate'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'craft-goods',
                name: t('skillAct.craftGoods.name'),
                activityName: 'Earn Income',
                cost: '1' as const,
                description: t('skillAct.craftGoods.desc'),
                traits: ['downtime', 'manipulate'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'earn-income-crafting',
                name: t('skillAct.earnIncome.name'),
                activityName: 'Earn Income',
                cost: '1' as const,
                description: t('skillAct.earnIncome.desc'),
                traits: ['downtime'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'identify-alchemy',
                name: t('skillAct.identifyAlchemy.name'),
                activityName: 'Identify Alchemy',
                cost: '1' as const,
                description: t('skillAct.identifyAlchemy.desc'),
                traits: ['exploration', 'secret'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    } else if (skillLower === 'nature') {
        actions.push(
            {
                id: 'decipher-writing-nature',
                name: t('skillAct.decipher.name'),
                activityName: 'Decipher Writing',
                cost: '1' as const,
                description: t('skillAct.decipher.desc'),
                traits: ['secret', 'exploration'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'impersonate-nature',
                name: t('skillAct.impersonate.name'),
                activityName: 'Impersonate',
                cost: '1' as const,
                description: t('skillAct.impersonate.desc'),
                traits: ['manipulate', 'secret'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    } else if (skillLower === 'religion') {
        actions.push(
            {
                id: 'decipher-writing-religion',
                name: t('skillAct.decipher.name'),
                activityName: 'Decipher Writing',
                cost: '1' as const,
                description: t('skillAct.decipher.desc'),
                traits: ['secret', 'exploration'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'identify-magic-religion',
                name: t('skillAct.identifyMagic.name'),
                activityName: 'Identify Magic',
                cost: '1' as const,
                description: t('skillAct.identifyMagic.desc'),
                traits: ['concentrate', 'secret'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'learn-spell-religion',
                name: t('skillAct.learnSpell.name'),
                activityName: 'Learn a Spell',
                cost: '1' as const,
                description: t('skillAct.learnSpellReligion.desc'),
                traits: ['exploration'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    } else if (skillLower === 'occultism') {
        actions.push(
            {
                id: 'decipher-writing-occultism',
                name: t('skillAct.decipher.name'),
                activityName: 'Decipher Writing',
                cost: '1' as const,
                description: t('skillAct.decipher.desc'),
                traits: ['secret', 'exploration'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'identify-magic-occultism',
                name: t('skillAct.identifyMagic.name'),
                activityName: 'Identify Magic',
                cost: '1' as const,
                description: t('skillAct.identifyMagic.desc'),
                traits: ['concentrate', 'secret'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    } else if (skillLower === 'society') {
        actions.push(
            {
                id: 'decipher-writing-society',
                name: t('skillAct.decipher.name'),
                activityName: 'Decipher Writing',
                cost: '1' as const,
                description: t('skillAct.decipher.desc'),
                traits: ['secret', 'exploration'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'impersonate-society',
                name: t('skillAct.impersonate.name'),
                activityName: 'Impersonate',
                cost: '1' as const,
                description: t('skillAct.impersonate.desc'),
                traits: ['manipulate', 'secret'],
                minProficiency: 'trained' as Proficiency,
            },
            {
                id: 'create-forgery-society',
                name: t('skillAct.forgery.name'),
                activityName: 'Create Forgery',
                cost: '1' as const,
                description: t('skillAct.forgery.desc'),
                traits: ['downtime', 'secret'],
                minProficiency: 'trained' as Proficiency,
            }
        );
    }

    return actions;
};

export const SkillActionsModal: React.FC<SkillActionsModalProps> = ({
    isOpen,
    onClose,
    skillName,
    characterProficiency: sheetProficiency,
    character,
    skillModifiers,
}) => {
    const { t, language } = useLanguage();
    /** «Usando Esibizione (+12) al posto di Diplomazia (+5)», o senza numeri se la scheda non li passa */
    const usingPerformanceText = (originalSkill: string) => {
        const perf = skillModifiers?.performance;
        const orig = skillModifiers?.[originalSkill.toLowerCase()];
        if (perf === undefined || orig === undefined) return t('skillAct.usingPerformance').replace('{skill}', localizeSkill(originalSkill));
        return t('skillAct.usingPerformanceMods')
            .replace('{perf}', signed(perf))
            .replace('{skill}', localizeSkill(originalSkill))
            .replace('{orig}', signed(orig));
    };
    // Bardo - Eclectic Skill: le prove che richiedono addestramento (o esperto con Occultismo leggendario) si possono tentare comunque
    const characterProficiency = (character ? getEclecticSkillEffectiveProficiency(character, skillName, sheetProficiency) : null) ?? sheetProficiency;
    useBackToClose(isOpen, onClose);
    const skillDisplayName = (() => {
        const def = skillDefs.find(s => s.name.toLowerCase() === skillName.toLowerCase());
        if (language !== 'it') return getSkillNameEn(skillName);
        if (def?.nameIt) return def.nameIt;
        const lore = getLoreNameIt(skillName);
        if (lore) return lore;
        return skillName;
    })();
    const localizeSkill = (name: string) => {
        const d = skillDefs.find(x => x.name.toLowerCase() === String(name).toLowerCase());
        return language === 'it' && d?.nameIt ? d.nameIt : name;
    };
    const { expandedActionId, toggleExpanded } = useExpandedAction();

    // Get all actions for this skill that the character can use
    const skillActions = useMemo(() => {
        const allActions = getActions();
        const skillNameLower = skillName.toLowerCase();

        // Find actions that require this skill
        const actions = allActions.filter(action => {
            const req = SKILL_ACTION_REQUIREMENTS[action.name];
            if (!req) return false;
            if (req.skill.toLowerCase() !== skillNameLower) return false;

            // Check if character meets proficiency requirement
            const charProfLevel = PROFICIENCY_ORDER.indexOf(characterProficiency);
            const requiredLevel = PROFICIENCY_ORDER.indexOf(req.minProficiency);
            return charProfLevel >= requiredLevel || !!character && canUseDeceptiveTactics(character, action.name);
        });

        // Versatile Performance: Impressionare / Demoralizzare / Impersonare anche con Esibizione. Le azioni base sono
        // senza addestramento e ci sono sempre: la variante «tramite Esibizione» è una voce in più subito dopo l'azione base
        // (aprendo Diplomazia, Intimidazione o Inganno) o in coda (aprendo Esibizione). Prima si aggiungeva solo se l'azione base
        // mancava, cioè mai (QA n242 FL1).
        if (character && hasVersatilePerformance(character)) {
            const performanceSkill = character.skills.find(s => s.name.toLowerCase() === 'performance');
            const performanceProfLevel = PROFICIENCY_ORDER.indexOf(performanceSkill?.proficiency ?? 'untrained');
            for (const { action: actionName, originalSkill } of versatilePerformanceActionsFor(skillNameLower)) {
                const req = SKILL_ACTION_REQUIREMENTS[actionName];
                const action = allActions.find(a => a.name === actionName);
                if (!req || !action || performanceProfLevel < PROFICIENCY_ORDER.indexOf(req.minProficiency)) continue;
                const variant = {
                    ...action,
                    id: `${action.id}-via-performance`,
                    _versatilePerformance: true,
                    _originalSkill: originalSkill,
                } as DisplayAction as LoadedAction;
                const at = actions.findIndex(a => a.id === action.id);
                if (at >= 0) actions.splice(at + 1, 0, variant);
                else actions.push(variant);
            }
        }

        // Commander - Deceptive Tactics: Warfare Lore al posto di Inganno per Creare Diversivo / Fintare
        if (character && skillNameLower === 'deception' && hasDeceptiveTactics(character)) {
            const lore = character.skills.find(s => s.name.toLowerCase() === 'warfare lore');
            const note = t('skillAct.deceptiveTactics').replace('{rank}', lore ? t(`proficiency.${lore.proficiency}`) : t('proficiency.untrained'));
            return actions.map(a => (a.name === 'Create a Diversion' || a.name === 'Feint')
                ? { ...a, description: `${a.description} ${note}`, descriptionIt: `${('descriptionIt' in a && a.descriptionIt) || a.description} ${note}` } as LoadedAction
                : a);
        }

        // Commander - tattiche preparate che lasciano usare Sapienza (Guerra) per Scalare, Nuotare, Nascondersi, Muoversi Furtivamente
        if (!character) return actions;
        return actions.map(a => {
            const lore = getLoreInPlace(character, a.name);
            if (!lore) return a;
            const note = formatMessage(t('tactics.use.lorePlace'), {
                mod: lore.modifier, skill: skillDisplayName,
                tactic: language === 'it' ? getContentNameIt('action', lore.tactic.name) ?? lore.tactic.name : lore.tactic.name,
            });
            return { ...a, description: `${a.description} ${note}`, descriptionIt: `${('descriptionIt' in a && a.descriptionIt) || a.description} ${note}` } as LoadedAction;
        });
    }, [skillName, characterProficiency, character, t, language, skillDisplayName]);

    // Add Recall Knowledge for skills that use it
    const recallKnowledgeAction = useMemo(() => {
        const skillNameLower = skillName.toLowerCase();
        if (RECALL_KNOWLEDGE_SKILLS.includes(skillNameLower) || /(?:^|\s)lore$/.test(skillNameLower.trim())) {
            const baseAction = createRecallKnowledgeAction(skillName, skillDisplayName, t);
            // Bardo - Assured Knowledge: puo' rinunciare al tiro (10 + bonus di competenza, nessun altro modificatore)
            const assured = character && hasAssuredKnowledge(character) ? getAssuredKnowledgeResult(character, skillName) : null;
            const notes: string[] = [];
            if (assured !== null) notes.push(t('skillAct.rk.assuredKnowledge').replace('{result}', String(assured)));
            // Bardo - Enigma's Knowledge: Automatic Knowledge con qualsiasi abilita' di Ricordare Conoscenze
            if (character && hasEnigmasKnowledge(character)) notes.push(t('skillAct.rk.enigmasKnowledge'));
            const action = notes.length === 0 ? baseAction : {
                ...baseAction,
                description: [baseAction.description, ...notes].join(' '),
            };
            // Check proficiency
            const charProfLevel = PROFICIENCY_ORDER.indexOf(characterProficiency);
            const requiredLevel = PROFICIENCY_ORDER.indexOf(action.minProficiency);
            if (charProfLevel >= requiredLevel) {
                return action;
            }
        }
        return null;
    }, [skillName, skillDisplayName, characterProficiency, t, character]);

    // Add skill-specific actions (trained only)
    const skillSpecificActions = useMemo(() => {
        const actions = createSkillSpecificActions(skillName, t);
        const charProfLevel = PROFICIENCY_ORDER.indexOf(characterProficiency);

        return actions.filter(action => {
            const requiredLevel = PROFICIENCY_ORDER.indexOf(action.minProficiency);
            return charProfLevel >= requiredLevel;
        });
    }, [skillName, characterProficiency, t]);

    // Combine database actions with Recall Knowledge and skill-specific actions
    const allDisplayActions = useMemo(() => {
        const combined: DisplayAction[] = [...skillActions];
        if (recallKnowledgeAction) {
            combined.push(recallKnowledgeAction);
        }
        combined.push(...skillSpecificActions);
        return combined;
    }, [skillActions, recallKnowledgeAction, skillSpecificActions]);

    // Check if this skill type typically has actions
    const skillHasActions = useMemo(() => {
        const skillNameLower = skillName.toLowerCase();
        // Skills that typically have actions in PF2e
        const skillsWithActions = [
            'acrobatics', 'athletics', 'stealth', 'thievery',
            'deception', 'diplomacy', 'intimidation', 'medicine',
            'nature', 'performance', 'crafting', 'survival'
        ];
        return skillsWithActions.includes(skillNameLower);
    }, [skillName]);

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="detail-modal skill-actions-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">
                            {skillDisplayName}
                        </h2>
                        <span className="modal-subtitle">
                            {t('actions.skillActions')} ({allDisplayActions.length})
                        </span>
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}>
                        <Icon name="close" />
                    </button>
                </div>
                <div className="modal-content">
                    {allDisplayActions.length === 0 ? (
                        <div className="no-actions-message">
                            {skillHasActions ? (
                                <>
                                    {t('actions.noSkillActionsProficiency')}
                                </>
                            ) : (
                                <>
                                    {t('actions.noSkillActionsForSkill')}
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="skill-actions-list">
                            {allDisplayActions.map(action => {
                                const isExpanded = expandedActionId === action.id;
                                const activity = skillActivityKey(action);
                                const minProf = action.minProficiency || SKILL_ACTION_REQUIREMENTS[action.name]?.minProficiency;
                                const isVersatilePerformance = action._versatilePerformance;

                                // Create short description (first sentence only)
                                const localizedDescription = (language === 'it' && 'descriptionIt' in action && action.descriptionIt) || action.description;
                                const shortDesc = localizedDescription.split('.')[0] + '.';

                                return (
                                    <div key={action.id} className="skill-action-card">
                                        <div
                                            className="action-header"
                                            onClick={() => toggleExpanded(action.id)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            {!activity && <div className="action-cost-badge">
                                                <ActionIcon cost={action.cost} />
                                            </div>}
                                            <div style={{ flex: 1 }}>
                                                <h3 className="action-title">
                                                    {language === 'it' ? (actionNameTranslations[action.name] || action.name) : action.name}
                                                    {isVersatilePerformance && (
                                                        <span style={{
                                                            fontSize: '0.75em',
                                                            color: 'var(--desktop-accent-blue)',
                                                            marginLeft: '8px',
                                                            fontWeight: 'normal'
                                                        }}>
                                                            ({t('skillAct.viaPerformance')})
                                                        </span>
                                                    )}
                                                </h3>
                                                {activity && <small>{t(activity)}</small>}
                                                {isVersatilePerformance && (
                                                    <div style={{
                                                        fontSize: '0.7em',
                                                        color: 'var(--desktop-text-secondary)',
                                                        marginTop: '2px'
                                                    }}>
                                                        {usingPerformanceText(action._originalSkill ?? '')}
                                                    </div>
                                                )}
                                            </div>
                                            <span className="action-proficiency-badge">
                                                {minProf ? t(`proficiency.${minProf}`) : ''}
                                            </span>
                                            <span className="expand-icon">{isExpanded ? '−' : '+'}</span>
                                        </div>
                                        <div className="action-body">
                                            <p className="action-description">
                                                {isExpanded ? <DegreeOfSuccessText text={localizedDescription} bareLabels /> : shortDesc}
                                            </p>
                                            {character && canUseDeceptiveTactics(character, action.name) && (
                                                <WarfareCheck character={character} action={action.name} />
                                            )}
                                            {isExpanded && action.traits && action.traits.length > 0 && (
                                                <div className="action-traits">
                                                    {action.traits.map((trait: string) => (
                                                        <span key={trait} className="trait-tag">
                                                            {t(`traits.${trait}`)}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SkillActionsModal;
