import React, { useMemo } from 'react';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { getArmor, getGear, getShields, getWeapons, cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import { checkTypeName, cleanAndParseDescription } from '../../utils/pf2eAnnotationParser';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { localizeSpellDamage } from '../../utils/spellText';
import {
    activationDamageFormula, activationDamageText, checkRoller, collectActiveItemActivations,
    type ActivationCheck, type ActivationDamage, type ActivationSourceData, type ActiveItemActivations, type ItemActivation,
} from '../../utils/itemActivations';
import type { SkillDisplay } from '../../types/skill';
import { applyArmedModifiers } from '../../utils/optionalRollStore';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../../utils/checkRollDegree';
import { getSkillConditionExisting } from '../../utils/conditionModifiers';
import { statContext } from '../../utils/defenseDCs';
import { calculateSkills, getPerceptionMod } from '../../utils/sheetStats';
import { ActionIcon } from '../../utils/actionIcons';
import { localizeTrait } from '../../utils/traitLabel';
import { getRecomposedItemName } from '../../utils/inventoryData';
import { DamageFormula } from '../common/DamageFormula';
import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import { GearSectionHeader } from './gear/GearSectionHeader';
import '../../styles/item-activations.css';

interface Props {
    character: Character;
    open?: boolean;
    onToggle?: () => void;
}

const SAVE_KEYS: Record<string, string> = { reflex: 'saves.reflex', fortitude: 'saves.fortitude', will: 'saves.will' };

/** Componenti di attivazione che la description scrive fra i tratti («Activate <1> Interact»): non sono tratti, quindi non stanno in traitLabel */
const ACTIVATION_COMPONENT_IT: Record<string, string> = { command: 'Comando', interact: 'Interagire' };

/**
 * Attivazioni degli oggetti Foundry in uso (indossati, impugnati, investiti se hanno il tratto investito), lette dalla description
 * («Activate—…»): costo in azioni, tratti, frequenza, innesco, requisiti, effetto, danni tirabili e CD delle prove.
 * Gli oggetti personalizzati hanno le proprie attivazioni strutturate (GearPanel) e qui non compaiono.
 */
export const ItemActivationsSection: React.FC<Props> = ({ character, open, onToggle }) => {
    const [localOpen, setLocalOpen] = React.useState(true);
    const bodyId = React.useId();
    const expanded = open ?? localOpen;
    const lookup = useMemo(() => {
        const byId = new Map<string, ActivationSourceData>();
        for (const list of [getGear(), getArmor(), getShields(), getWeapons()] as ActivationSourceData[][]) {
            for (const item of list as (ActivationSourceData & { id: string })[]) if (!byId.has(item.id)) byId.set(item.id, item);
        }
        return (id: string) => byId.get(id);
    }, []);

    const { language, t } = useLanguage();
    const groups = useMemo(() => collectActiveItemActivations(character, lookup, language === 'it' ? 'it' : 'en'), [character, lookup, language]);
    // Il tiratore di dadi si legge solo quando c'è qualcosa da mostrare (il pannello si usa anche senza DiceRollerProvider)
    if (groups.length === 0) return null;
    return (
        <section className="inventory-section item-activations-section" aria-label={t('itemAct.title')}>
            <GearSectionHeader title={t('itemAct.title')} count={groups.length} open={expanded}
                onToggle={onToggle ?? (() => setLocalOpen(!localOpen))} bodyId={bodyId} />
            <div id={bodyId} hidden={!expanded} className={expanded ? 'item-activation-groups' : undefined}>
                {expanded && <ItemActivationsBody character={character} groups={groups} />}
            </div>
        </section>
    );
};

const ItemActivationsBody: React.FC<{ character: Character; groups: ActiveItemActivations[] }> = ({ character, groups }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();

    const text = (html: string | undefined): string => (html ? cleanAndParseDescription(html, language, character.level) : '');

    /** Un tiro di guarigione («healing», «healing vitality») non è un danno */
    const rollKey = (d: ActivationDamage) =>(d.type.split(' ').includes('healing') ? 'itemAct.healing' : 'itemAct.damage');

    const rollDamage = (itemName: string, a: ItemActivation, d: ActivationDamage, mode: 'normal' | 'crit' | 'half') => {
        const formula = activationDamageFormula(d);
        const base = a.name ? `${itemName} — ${a.name}` : itemName;
        const modeKey = mode === 'crit' ? 'itemAct.critFail' : mode === 'half' ? 'itemAct.successHalf' : rollKey(d);
        // Critical failure: the damage is rolled once with the normal dice and the total doubled
        const plan = mode === 'crit' ? planMultipliedRoll(formula, 2) : undefined;
        const element = d.type ? d.type.split(' ').pop() : undefined;
        rollDice(plan ? plan.formula : formula, `${base} — ${t(modeKey)}`, {
            element, halved: mode === 'half', isCrit: mode === 'crit', ...(plan ? { multiply: plan } : {}),
            labelParts: [{ s: `${base} — ` }, { k: modeKey }],
        });
    };

    const rollFlat = (itemName: string, a: ItemActivation, c: ActivationCheck) => {
        const base = a.name ? `${itemName} — ${a.name}` : itemName;
        const label = `${base} — ${t('itemAct.flatCheck').replace('{dc}', String(c.dc ?? ''))}`;
        rollDice('1d20', label, { labelParts: [{ s: label }] });
    };

    const timeLabel = (a: ItemActivation): string => {
        const m = /^(\d+)\s+(\S+)$/.exec(a.time ?? '');
        if (!m) return a.time ?? '';
        const unit = /^(min|minut)/i.test(m[2]) ? 'minute' : /^(h|or)/i.test(m[2]) ? 'hour' : 'day';
        return `${m[1]} ${t(`itemAct.unit.${unit}${m[1] === '1' ? '' : 's'}`)}`;
    };

    const renderCost = (a: ItemActivation) => {
        if (a.cost === 'time') return <span>{timeLabel(a)}</span>;
        if (a.cost === 'variable') {
            const options = a.costOptions;
            if (!options || options.length < 2) return <span>{t('itemAct.variable')}</span>;
            if (a.costRange) return <span>{t('itemAct.range').replace('{from}', options[0]).replace('{to}', options[options.length - 1])}</span>;
            // «1 or 2», «reazione o 1 azione»: la scelta fra due costi
            return <span className="item-activation-cost-options">{options.map((o, i) => <React.Fragment key={o}>{i > 0 && ` ${t('itemAct.or')} `}<ActionIcon cost={o} /></React.Fragment>)}</span>;
        }
        if (a.cost === 'none') return null;
        return <ActionIcon cost={a.cost} />;
    };

    // Modificatore del personaggio per una prova di abilità/Percezione (gli stessi numeri della scheda)
    const sheetStats = useMemo(() => {
        const ctx = statContext(character);
        return { skills: calculateSkills(character, ctx.penalties, ctx.armor), perception: getPerceptionMod(character, ctx.penalties) };
    }, [character]);

    const findSkill = (type: string): SkillDisplay | null => {
        const key = type.replace(/-/g, ' ');
        return sheetStats.skills.find(s => s.id === key || s.name.toLowerCase() === key) ?? null;
    };
    const isRollable = (c: ActivationCheck): boolean =>
        checkRoller(c) === 'bearer' && (c.type === 'perception' || (c.type !== 'flat' && !!findSkill(c.type)));
    const showsCheck = (c: ActivationCheck): boolean => c.dc != null || isRollable(c);

    const rollOwnCheck = (itemName: string, a: ItemActivation, c: ActivationCheck) => {
        const skill = c.type === 'perception' ? null : findSkill(c.type);
        const selector = skill ? `skill-${skill.name.toLowerCase().replace(/\s+/g, '-')}` : 'perception';
        const existing = skill ? [...(character.buffs ?? []), ...getSkillConditionExisting(character, skill.ability)] : (character.buffs ?? []);
        const armed = applyArmedModifiers(selector, skill ? skill.modifier : sheetStats.perception, existing);
        const name = skill ? (language === 'it' ? (skill.nameIt || skill.name) : skill.name) : checkTypeName('perception', language);
        const title = a.name ? `${itemName} — ${a.name}` : itemName;
        const dc = c.dc != null ? ` ${t('itemAct.dc')} ${c.dc}` : '';
        const label = `${title} — ${name}${dc}${armed.labelSuffix}`;
        rollDice(`1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`, label, {
            labelParts: [{ s: label }],
            degreeRoll: buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, selector)),
        });
    };

    const renderChecks = (a: ItemActivation, itemName: string) => a.checks.filter(showsCheck).map((c, i) => {
        const label = SAVE_KEYS[c.type] ? t(SAVE_KEYS[c.type]) : checkTypeName(c.type, language);
        const basic = c.basic ? ` ${t('itemAct.basic')}` : '';
        if (checkRoller(c) === 'target') {
            // Il tiro salvezza lo fa il bersaglio e il GM ne applica l'esito: informazione, mai un tiro del personaggio
            // (una prova di abilità di un'altra creatura è informativa allo stesso modo, senza «Tiro salvezza»)
            if (!SAVE_KEYS[c.type]) return <span key={i} className="item-activation-chip item-activation-dc">{label} {t('itemAct.dc')} {c.dc}</span>;
            return <span key={i} className="item-activation-chip item-activation-dc">{t('itemAct.savePrefix')} {label}{basic}, {t('itemAct.dc')} {c.dc}</span>;
        }
        if (c.type === 'flat') {
            return <button key={i} className="btn-secondary item-activation-chip" onClick={() => rollFlat(itemName, a, c)}>{t('itemAct.flatCheck').replace('{dc}', String(c.dc))}</button>;
        }
        const dcText = c.dc != null ? ` ${t('itemAct.dc')} ${c.dc}` : '';
        // Prova di abilità (o Percezione) di chi usa l'oggetto: tiro del personaggio con il suo modificatore, CD come obiettivo
        if (isRollable(c)) {
            return <button key={i} className="btn-secondary item-activation-chip" onClick={() => rollOwnCheck(itemName, a, c)}>{label}{dcText}</button>;
        }
        return <span key={i} className="item-activation-chip item-activation-dc">{label}{dcText}</span>;
    });

    const renderDamages = (a: ItemActivation, itemName: string) => {
        if (a.damages.length === 0) return null;
        const basic = a.checks.some(c => c.basic);
        return (
            <div className="item-activation-rolls">
                {a.requiresStrike && <span className="item-activation-onhit">{t('itemAct.onHit')}</span>}
                {a.damages.map((d, i) => {
                    // «persistent fire» → «fuoco persistente» (stessa resa degli altri danni)
                    const shown = localizeSpellDamage(activationDamageText(d), language);
                    // Il tiro salvezza base è del ramo dei danni (Ventaglio Spirituale, Tagliaanime): una guarigione non si raddoppia né si dimezza
                    const halvable = basic && rollKey(d) === 'itemAct.damage';
                    return (
                        <span key={i} className="item-activation-roll">
                            {d.forActions && <ActionIcon cost={d.forActions} />}
                            <button className="btn-secondary" onClick={() => rollDamage(itemName, a, d, 'normal')} title={t(rollKey(d))}>
                                <DamageFormula text={shown} language={language} />
                            </button>
                            {halvable && <button className="btn-secondary" onClick={() => rollDamage(itemName, a, d, 'crit')}>{t('itemAct.critFail')}</button>}
                            {halvable && <button className="btn-secondary" onClick={() => rollDamage(itemName, a, d, 'half')}>{t('itemAct.successHalf')}</button>}
                        </span>
                    );
                })}
            </div>
        );
    };

    return (
        <>
            {groups.map(group => {
                const itemName = language === 'it' && group.source.nameIt ? group.source.nameIt : group.source.name;
                return (
                    <div key={group.key} className="item-activation-group">
                        {/* Il nome ricomposto dalla voce (rune, materiale, nome scelto a mano), non quello salvato, che nelle schede vecchie ha le parole di allora */}
                        <strong>{getRecomposedItemName(group.entry, language === 'it' ? 'it' : 'en')}</strong>
                        {group.activations.map(a => {
                            const effect = cleanDescriptionForDisplay(a.effectHtml, language, character.level);
                            return (
                                <div key={a.index} className="item-activation">
                                    <div className="item-activation-head">
                                        <span className="item-activation-name">{a.name ?? t('itemAct.activate')} {renderCost(a)}</span>
                                    </div>
                                    {a.traits.length > 0 && (
                                        <div className="item-traits">{a.traits.map(trait => <span key={trait} className="trait-badge">{(language === 'it' && ACTIVATION_COMPONENT_IT[trait.toLowerCase()]) || localizeTrait(trait, language, t)}</span>)}</div>
                                    )}
                                    {a.frequency && <div><strong>{t('itemAct.frequency')}</strong> {text(a.frequency)}</div>}
                                    {a.trigger && <div><strong>{t('itemAct.trigger')}</strong> {text(a.trigger)}</div>}
                                    {a.requirements && <div><strong>{t('itemAct.requirements')}</strong> {text(a.requirements)}</div>}
                                    {effect && <p className="item-description"><DegreeOfSuccessText text={effect} targetRolls={a.checks.some(c => checkRoller(c) === 'target')} /></p>}
                                    {renderDamages(a, itemName)}
                                    {a.checks.some(showsCheck) &&<div className="item-activation-rolls">{renderChecks(a, itemName)}</div>}
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </>
    );
};

export default ItemActivationsSection;
