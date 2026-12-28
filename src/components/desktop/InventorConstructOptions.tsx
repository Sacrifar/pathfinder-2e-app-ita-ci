/**
 * Choices of the construct's Breakthrough and Revolutionary modifications (utils/inventorConstruct.ts applies them), and the short text of
 * every modification chosen (data/inventorConstructMods.ts).
 */
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { getConstructRune, RUNE_ENERGY_TYPES, type ConstructStats, type ConstructAttackKey, type InventorConstructState } from '../../utils/inventorConstruct';
import { CONSTRUCT_ATTACK_IT, constructRuneSituationText, constructSkillName } from '../../utils/inventorConstructLabels';
import { CONSTRUCT_MODIFICATION_LIST } from '../../data/inventorConstructMods';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { PROPERTY_RUNES } from '../../data/weaponRunes';
import { ARMOR_PROPERTY_RUNES } from '../../data/armorRunes';
import { selectableEquipmentEntries } from '../../utils/equipmentSelection';
import { languageLabel } from '../../data/languages';
import { runeDamageTypeLabel } from '../../utils/runeLabels';

interface Props {
    character: Character;
    stats: ConstructStats;
    onChange: (patch: Partial<InventorConstructState>) => void;
}

export const InventorConstructOptions: React.FC<Props> = ({ character, stats, onChange }) => {
    const { t, language } = useLanguage();
    const it = language === 'it';
    const state = character.inventorConstruct || {};
    const modName = (name: string) => (it ? getClassFeatureNameIt(name) : undefined) || name;
    const attackName = (key: ConstructAttackKey) => {
        const name = stats.attacks.find(a => a.key === key)?.name ?? key;
        return (it && CONSTRUCT_ATTACK_IT[name]) || name;
    };
    const advanced = stats.advancedWeaponry;
    const held = getConstructRune(state.runicRune);
    const chosenMods = CONSTRUCT_MODIFICATION_LIST.filter(m => stats.modifications.includes(m.name));
    const runeGroups = [
        { prefix: 'weapon', label: t('invConstruct.runeWeapon'), runes: selectableEquipmentEntries(Object.values(PROPERTY_RUNES)) },
        { prefix: 'armor', label: t('invConstruct.runeArmor'), runes: selectableEquipmentEntries(Object.values(ARMOR_PROPERTY_RUNES)).filter(rune => !!getConstructRune(`armor:${rune.id}`)) },
    ];

    return (
        <>
            {stats.wall && (
                <label className="inventor-mod-slot">
                    <input type="checkbox" data-construct-choice="wall" checked={stats.wall.active}
                        onChange={e => onChange({ wallMode: e.target.checked, ...(e.target.checked ? { turretMode: false } : {}) })} />
                    <span className="inventor-mod-slot-label">{t('invConstruct.wallMode')}</span>
                </label>
            )}
            {stats.antimagic && (
                <label className="inventor-mod-slot">
                    <input type="checkbox" data-construct-choice="antimagic" checked={stats.antimagic.active}
                        onChange={e => onChange({ antimagicActive: e.target.checked })} />
                    <span className="inventor-mod-slot-label">{t('invConstruct.antimagic')}</span>
                </label>
            )}
            {advanced && (
                <div className="inventor-mod-slot">
                    <label>
                        <span className="inventor-mod-slot-label">{t('invConstruct.advancedAttack')}</span>
                        <select data-construct-choice="advanced-attack" value={advanced.attack ?? ''}
                            onChange={e => onChange({ advancedWeaponry: { attack: (e.target.value || undefined) as ConstructAttackKey | undefined } })}>
                            <option value="">—</option>
                            {advanced.targets.map(target => <option key={target.key} value={target.key}>{attackName(target.key)}</option>)}
                        </select>
                    </label>
                    {advanced.attack && (
                        <label>
                            <span className="inventor-mod-slot-label">{t('invConstruct.advancedMod')}</span>
                            <select data-construct-choice="advanced-mod" value={advanced.modification ?? ''}
                                onChange={e => onChange({ advancedWeaponry: { attack: advanced.attack, modification: e.target.value || undefined } })}>
                                <option value="">—</option>
                                {advanced.targets.find(target => target.key === advanced.attack)?.modifications.map(name => <option key={name} value={name}>{modName(name)}</option>)}
                            </select>
                        </label>
                    )}
                    {advanced.nonlethal !== undefined && (
                        <label>
                            <input type="checkbox" data-construct-choice="advanced-nonlethal" checked={advanced.nonlethal}
                                onChange={e => onChange({ advancedWeaponry: { attack: advanced.attack, modification: advanced.modification, nonlethal: e.target.checked } })} />
                            <span className="inventor-mod-slot-label">{t('invConstruct.nonlethal')}</span>
                        </label>
                    )}
                </div>
            )}
            {stats.miracle && (
                <div className="inventor-mod-slot">
                    {[0, 1].map(i => (
                        <label key={i}>
                            <span className="inventor-mod-slot-label">{t('invConstruct.miracleSkill').replace('{n}', String(i + 1))}</span>
                            <select data-construct-choice={`miracle-skill-${i}`} value={stats.miracle!.skills[i] ?? ''}
                                onChange={e => {
                                    const next = [stats.miracle!.skills[0] ?? '', stats.miracle!.skills[1] ?? ''];
                                    next[i] = e.target.value;
                                    onChange({ miracleSkills: next.filter(Boolean) });
                                }}>
                                <option value="">—</option>
                                {stats.miracle!.options.map(name => <option key={name} value={name} disabled={name === stats.miracle!.skills[1 - i]}>{constructSkillName(name, language)}</option>)}
                            </select>
                        </label>
                    ))}
                    <label>
                        <span className="inventor-mod-slot-label">{t('invConstruct.miracleLanguage')}</span>
                        <select data-construct-choice="miracle-language" value={stats.miracle.language ?? ''}
                            onChange={e => onChange({ miracleLanguage: e.target.value || undefined })}>
                            <option value="">—</option>
                            {(character.languages || []).map(name => <option key={name} value={name}>{languageLabel(name, language)}</option>)}
                        </select>
                    </label>
                </div>
            )}
            {stats.runic && (
                <div className="inventor-mod-slot">
                    <label>
                        <span className="inventor-mod-slot-label">{t('invConstruct.rune')}</span>
                        <select data-construct-choice="rune" value={stats.runic.rune ?? ''}
                            onChange={e => onChange({ runicRune: e.target.value || undefined, runicDamage: false, runicSituational: false, runicEnergy: undefined })}>
                            <option value="">—</option>
                            {runeGroups.map(group => (
                                <optgroup key={group.prefix} label={group.label}>
                                    {group.runes.map(rune => <option key={rune.id} value={`${group.prefix}:${rune.id}`}>{(it && rune.nameIt) || rune.name}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </label>
                    {held?.damage && (
                        <label>
                            <input type="checkbox" data-construct-choice="rune-damage" checked={stats.runic.active}
                                onChange={e => onChange({ runicDamage: e.target.checked })} />
                            <span className="inventor-mod-slot-label">{t('invConstruct.runeDamage').replace('{dice}', held.damage.dice).replace('{type}', runeDamageTypeLabel(t, held.damage.type))}</span>
                        </label>
                    )}
                    {/* the DC against forced movement is a number of its own: a box would change nothing on screen */}
                    {held && stats.runeSituation?.kind === 'forcedMove' && (
                        <span className="inventor-mod-slot-label" data-construct-rune-dc>{constructRuneSituationText(stats.runeSituation, (it && held.rune.nameIt) || held.rune.name, t)}</span>
                    )}
                    {held && stats.runeSituation && stats.runeSituation.kind !== 'forcedMove' && (
                        <label>
                            <input type="checkbox" data-construct-choice="rune-situation" checked={stats.runeSituation.active}
                                onChange={e => onChange({ runicSituational: e.target.checked })} />
                            <span className="inventor-mod-slot-label">{constructRuneSituationText(stats.runeSituation, (it && held.rune.nameIt) || held.rune.name, t)}</span>
                        </label>
                    )}
                    {stats.runeEnergy && (
                        <label>
                            <span className="inventor-mod-slot-label">{t('invConstruct.runeEnergy')}</span>
                            <select data-construct-choice="rune-energy" value={stats.runeEnergy.type ?? ''}
                                onChange={e => onChange({ runicEnergy: e.target.value || undefined })}>
                                <option value="">—</option>
                                {RUNE_ENERGY_TYPES.map(type => <option key={type} value={type}>{runeDamageTypeLabel(t, type)}</option>)}
                            </select>
                        </label>
                    )}
                    {held && <span className="inventor-mod-slot-note">{(it && held.rune.descriptionIt) || held.rune.description}</span>}
                </div>
            )}
            {chosenMods.length > 0 && (
                <div className="inventor-construct-mods">
                    <h6>{t('invConstruct.modifications')}</h6>
                    <ul>
                        {chosenMods.map(m => (
                            <li key={m.name} data-construct-mod={m.name}><strong>{modName(m.name)}</strong>: {it ? m.summaryIt : m.summary}</li>
                        ))}
                    </ul>
                </div>
            )}
        </>
    );
};
