import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { formatAmount, getCurrencyUnits } from '../../utils/currency';
import type { MaterialGrade } from '../../types/character';
import { CUSTOM_MATERIAL_GRADES } from '../../types/customMaterials';
import { officialMaterialGrades, officialMaterialPrice, resolveOfficialGrade } from '../../data/materialPrices';
import { getCustomMaterialById, getCustomMaterialDurability, getCustomMaterialPrice, resolveCustomMaterialGrade } from '../../utils/customMaterials';
import { getMaterialItemPrice } from '../../utils/materialCost';

interface Props {
    material: string | undefined;
    grade: MaterialGrade | undefined;
    /** Bulk of the item (per-Bulk prices) */
    bulk?: number;
    kind: 'weapon' | 'armor' | 'shield';
    /** English name of the base item (shield type) */
    itemName?: string;
    /** 2 for a Large item: the Price of an official material doubles (the surcharge of a homebrew one does not) */
    multiplier?: number;
    onChange: (grade: MaterialGrade) => void;
}

/** Grade selector for homebrew materials and official precious materials; renders nothing for the others */
export const CustomMaterialGradePicker: React.FC<Props> = ({ material, grade, bulk, kind, itemName, multiplier = 1, onChange }) => {
    const { t, language } = useLanguage();
    const def = getCustomMaterialById(material);
    const officialGrades = def ? [] : officialMaterialGrades(material, kind, itemName);
    if (!def && !officialGrades.length) return null;
    const current = def ? resolveCustomMaterialGrade(def, grade) : resolveOfficialGrade(material, grade, kind, itemName)!;
    const grades = def ? CUSTOM_MATERIAL_GRADES.filter(g => def.grades[g]) : officialGrades;
    const info = (g: MaterialGrade) => def
        ? { level: def.grades[g]!.minLevel, price: getCustomMaterialPrice(def, g, bulk) }
        : { level: officialMaterialPrice(material, g, kind, bulk, itemName)!.level, price: getMaterialItemPrice(material, g, { kind, bulk, itemName }, multiplier) };
    const durability = !def || kind === 'weapon' ? undefined : getCustomMaterialDurability(def.id, current, kind);
    const gradeData = def?.grades[current];
    const block = gradeData?.[kind];
    const note = block ? ((language === 'it' ? block.textIt : undefined) || block.text) : undefined;
    const crafting = gradeData ? ((language === 'it' ? gradeData.craftingRequirementIt : undefined) || gradeData.craftingRequirement) : undefined;
    return (
        <>
            <div className="option-row">
                <label>{t('customMaterialUi.gradeLabel')}</label>
                <select className="option-select" value={current} onChange={e => onChange(e.target.value as MaterialGrade)} aria-label={t('customMaterialUi.gradeLabel')}>
                    {grades.map(g => (
                        <option key={g} value={g}>
                            {t(`customMaterialUi.grade.${g}`)} ({t('weaponOptions.levelAbbr')} {info(g).level}, {formatAmount(info(g).price, language)} {getCurrencyUnits(t).gp})
                        </option>
                    ))}
                </select>
            </div>
            {(durability || note || crafting || block?.activations.length) && (
                <p className="cmat-grade-info">
                    {durability && `${t('customMaterialUi.hardness')} ${durability.hardness} · ${t('customMaterialUi.hp')} ${durability.hp} · ${t('customMaterialUi.bt')} ${durability.bt}`}
                    {note && <span className="cmat-note"> {note}</span>}
                    {block?.activations.map(a => <span key={a.id} className="cmat-note"> [{a.name}{a.frequency ? ` ${a.frequency.max}/${t(`customItem.per.${a.frequency.per}`)}` : ''}]</span>)}
                    {crafting && <span className="cmat-note"> {t('customMaterialUi.crafting')}: {crafting}</span>}
                </p>
            )}
        </>
    );
};

export default CustomMaterialGradePicker;
