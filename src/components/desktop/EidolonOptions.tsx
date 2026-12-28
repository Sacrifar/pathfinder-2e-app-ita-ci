/**
 * Eidolon choices: key attribute, starting attacks, transcendence boost, element, evolution feat choices and
 * toggles (boost / reinforce eidolon, Evolution Surge, Spell-Repelling Form, manifested, Act Together).
 * The panel stores the result in the EidolonData of the pet; petStats recomputes the numbers.
 */

import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character, EidolonData, EidolonAttribute, EidolonEvolutionChoices } from '../../types/character';
import { hasEvolutionFeat, getEnergyHeartTypes } from '../../utils/eidolonFeats';
import { getEidolonSpellSlots, getSummonerTradition } from '../../utils/summonerSpells';
import { getDedicationEidolon } from '../../utils/summonerDedication';
import { getSpells } from '../../data';
import { getEidolonById } from '../../data/pets';

interface EidolonOptionsProps {
    character: Character;
    data: EidolonData;
    templateId: string;
    /** Sizes Shrink Down can reach now, and the attacks Weighty Impact can be applied to (computeEidolonCombat) */
    shrinkSizes: string[];
    weightyEligible: number[];
    onChange: (patch: Partial<EidolonData>) => void;
}

type PrimaryTrait = NonNullable<EidolonData['primaryTrait']>;

const ATTRIBUTES: EidolonAttribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const PHYSICAL = ['bludgeoning', 'piercing', 'slashing'];
const ENERGY = ['acid', 'cold', 'electricity', 'fire'];
const TRAITS: PrimaryTrait[] = ['disarm', 'nonlethal', 'shove', 'trip'];
const ADVANCED_TRAITS = ['backswing', 'forceful', 'sweep', 'grapple', 'trip', 'shove', 'disarm', 'reach', 'deadly-d8', 'fatal-d10'];
const ELEMENTS = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];
const WRATH_TYPES = ['acid', 'cold', 'electricity', 'fire', 'force', 'sonic', 'vitality', 'void', 'spirit', 'mental'];

const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-secondary, #888)' };
const selectStyle: React.CSSProperties = { background: 'var(--bg-secondary, #2a2a2a)', color: 'var(--text-primary, #fff)', border: '1px solid var(--border-primary, #333)', borderRadius: '6px', padding: '4px 8px', fontSize: '12px' };
const headStyle: React.CSSProperties = { margin: '0 0 8px 0', fontSize: '14px', color: 'var(--text-secondary, #888)' };

export const EidolonOptions: React.FC<EidolonOptionsProps> = ({ character, data, templateId, shrinkSizes, weightyEligible, onChange }) => {
    const { t, language } = useLanguage();
    const level = character.level || 1;
    const has = (slug: string) => hasEvolutionFeat(character, slug);
    const evo: EidolonEvolutionChoices = data.evolution ?? {};
    const setEvo = (patch: Partial<EidolonEvolutionChoices>) => onChange({ evolution: { ...evo, ...patch } });
    const dmg = (type: string) => t(`damage.${type}`) || type;

    const select = (label: string, value: string, options: string[], onPick: (v: string) => void, render: (v: string) => string = v => v) => (
        <label style={rowStyle}>
            <span>{label}</span>
            <select style={selectStyle} value={value} onChange={e => onPick(e.target.value)}>
                {options.map(o => <option key={o} value={o}>{render(o)}</option>)}
            </select>
        </label>
    );
    const attackPick = (label: string, value: 0 | 1 | undefined, onPick: (v: 0 | 1) => void) =>
        select(label, String(value ?? 0), ['0', '1'], v => onPick(v === '1' ? 1 : 0), v => (v === '1' ? t('eidolon.secondaryAttack') : t('eidolon.primaryAttack')));
    const toggle = (label: string, checked: boolean, onPick: (v: boolean) => void) => (
        <label style={{ ...rowStyle, cursor: 'pointer', color: 'var(--text-primary, #fff)' }}>
            <input type="checkbox" checked={checked} onChange={e => onPick(e.target.checked)} />
            <span>{label}</span>
        </label>
    );

    const archetype = !!getDedicationEidolon(character);
    const linkCantrips = archetype ? (has('reinforce-eidolon') ? ['reinforce'] : []) : ['boost', 'reinforce'];

    // Innate spells of the eidolon (Magical Understudy / Adept / Master): spells of its tradition
    const spellSlots = getEidolonSpellSlots(character);
    const tradition = getSummonerTradition(character) ?? 'arcane';
    const spellsOf = (rank: number) => getSpells()
        .filter(sp => !sp.isRitual && sp.traditions.includes(tradition)
            && (rank === 0 ? sp.traits.includes('cantrip') : sp.rank === rank && !sp.traits.includes('cantrip')))
        .sort((a, b) => a.name.localeCompare(b.name));

    const sizes: string[] = getEidolonById(templateId)?.sizes ?? [];
    const [energyOne, energyTwo] = getEnergyHeartTypes(data);
    const damageOptions = (current: string | undefined) => (current && !PHYSICAL.includes(current) ? [current, ...PHYSICAL] : PHYSICAL);

    return (
        <div className="eidolon-options" style={{ marginTop: '12px' }}>
            <h4 style={headStyle}>{t('eidolon.options')}</h4>

            {/* Only the types whose entry says «Medium or Small» have a choice */}
            {sizes.length > 1 && select(t('eidolon.size'), sizes.find(s => s === data.size) ?? sizes[0], sizes, v => onChange({ size: v as EidolonData['size'] }), v => t(`pets.size.${v}`))}

            {select(t('eidolon.keyAttribute'), data.keyAttribute ?? 'str', ['str', 'dex'], v => onChange({ keyAttribute: v as 'str' | 'dex' }), v => t(`stats.${v}`))}
            {select(t('eidolon.primaryTrait'), data.primaryTrait ?? 'shove', TRAITS, v => onChange({ primaryTrait: v as PrimaryTrait }), v => t(`eidolon.trait.${v}`))}
            {select(t('eidolon.primaryDamageType'), data.primaryDamageType ?? '', ['', ...damageOptions(data.primaryDamageType)], v => onChange({ primaryDamageType: v || undefined }), v => (v ? dmg(v) : t('eidolon.typeDefault')))}
            {select(t('eidolon.secondaryDamageType'), data.secondaryDamageType ?? '', ['', ...damageOptions(data.secondaryDamageType)], v => onChange({ secondaryDamageType: v || undefined }), v => (v ? dmg(v) : t('eidolon.typeDefault')))}

            {level >= 17 && !archetype && select(t('eidolon.transcendenceBoost'), data.transcendenceBoost ?? '', ['', ...ATTRIBUTES], v => onChange({ transcendenceBoost: (v || undefined) as EidolonAttribute | undefined }), v => (v ? t(`stats.${v}`) : '—'))}

            {templateId === 'elemental' && select(t('eidolon.element'), evo.element ?? '', ['', ...ELEMENTS], v => setEvo({ element: v || undefined }), v => (v ? t(`eidolon.element.${v}`) : '—'))}

            {has('energy-heart') && (
                <>
                    {select(t('eidolon.energyHeart'), energyOne, ENERGY, v => setEvo({ energyTypes: [v, energyTwo === v ? energyOne : energyTwo] }), dmg)}
                    {has('dual-energy-heart') && select(t('eidolon.dualEnergyHeart'), energyTwo, ENERGY.filter(e => e !== energyOne), v => setEvo({ energyTypes: [energyOne, v] }), dmg)}
                    {attackPick(t('eidolon.energyAttack'), evo.energyAttack, v => setEvo({ energyAttack: v }))}
                </>
            )}
            {has('advanced-weaponry') && (
                <>
                    {select(t('eidolon.advancedTrait'), evo.advancedTrait ?? '', ['', ...ADVANCED_TRAITS], v => setEvo({ advancedTrait: v || undefined }), v => v || '—')}
                    {attackPick(t('eidolon.advancedAttack'), evo.advancedAttack, v => setEvo({ advancedAttack: v }))}
                </>
            )}
            {weightyEligible.length > 1 && (
                <div data-testid="eidolon-weighty-attack">
                    {attackPick(t('eidolon.weightyAttack'), evo.weightyAttack, v => setEvo({ weightyAttack: v }))}
                </div>
            )}
            {has('ranged-combatant') &&select(t('eidolon.rangedDamageType'), evo.rangedDamageType ?? 'piercing', PHYSICAL, v => setEvo({ rangedDamageType: v }), dmg)}
            {has("eidolon's-wrath") && select(t('eidolon.wrathDamageType'), evo.wrathDamageType ?? 'force', WRATH_TYPES, v => setEvo({ wrathDamageType: v }), dmg)}

            {spellSlots.length > 0 && (
                <>
                    <h4 style={{ ...headStyle, marginTop: '12px' }}>{t('eidolon.innateSpells')}</h4>
                    {spellSlots.map(slot => {
                        const options = spellsOf(slot.rank);
                        const value = data.innateSpells?.[slot.key] ?? '';
                        return select(
                            slot.rank === 0 ? t('eidolon.innateCantrip') : `${t('eidolon.innateRank')} ${slot.rank}`,
                            value,
                            ['', ...options.map(o => o.id)],
                            v => {
                                const next = { ...(data.innateSpells ?? {}) };
                                if (v) next[slot.key] = v; else delete next[slot.key];
                                onChange({ innateSpells: next });
                            },
                            v => (v ? (language === 'it' && options.find(o => o.id === v)?.nameIt) || options.find(o => o.id === v)?.name || v : '—'),
                        );
                    })}
                </>
            )}

            <h4 style={{ ...headStyle, marginTop: '12px' }}>{t('eidolon.toggles')}</h4>
            {/* Summoner Dedication: no class link spells; Reinforce Eidolon only with its feat */}
            {linkCantrips.length > 0 && select(t('eidolon.linkCantrip'), linkCantrips.find(v => v === data.spellEffect) ?? '', ['', ...linkCantrips], v => onChange({ spellEffect: (v || undefined) as EidolonData['spellEffect'] }), v => (v ? t(`eidolon.spell.${v}`) : t('eidolon.spell.none')))}
            {!archetype && toggle(t('eidolon.surgeSpeed'), !!data.surgeSpeed, v => onChange({ surgeSpeed: v }))}
            {shrinkSizes.length > 0 && (
                <div data-testid="eidolon-shrink">
                    {select(t('eidolon.shrink'), shrinkSizes.find(s => s === data.shrunkTo) ?? '', ['', ...shrinkSizes],
                        v => onChange({ shrunkTo: (v || undefined) as EidolonData['shrunkTo'] }), v => (v ? t(`pets.size.${v}`) : t('eidolon.shrink.none')))}
                </div>
            )}
            {has('phase-out') && <div data-testid="eidolon-phase-out">{toggle(t('eidolon.phaseOut'), !!data.phaseOut, v => onChange({ phaseOut: v }))}</div>}
            {has('spell-repelling-form') && toggle(t('eidolon.saveVsMagic'), !!data.saveVsMagic, v => onChange({ saveVsMagic: v }))}
            {toggle(t('eidolon.manifested'), !!data.manifested, v => onChange({ manifested: v }))}
            {!archetype && toggle(t('eidolon.actTogetherUsed'), !!data.actTogetherUsed, v => onChange({ actTogetherUsed: v }))}
        </div>
    );
};
