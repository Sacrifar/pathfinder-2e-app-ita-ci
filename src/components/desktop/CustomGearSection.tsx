import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives } from '../../hooks/useCustomArchives';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { CustomGearDef, CustomGearKind } from '../../types/customGear';
import { CUSTOM_GEAR_KINDS, getCustomGear, makeCustomGearId, removeCustomGear, upsertCustomGear } from '../../utils/customGear';
import { CustomGearModal } from './CustomGearModal';
import '../../styles/custom-gear.css';

const TAB_KEY: Record<CustomGearKind, string> = {
    weapons: 'customItemUi.tab.weapons', armors: 'customItemUi.tab.armors', shields: 'customItemUi.tab.shields',
};
const CREATE_KEY: Record<CustomGearKind, string> = {
    weapons: 'customItemUi.createWeapon', armors: 'customItemUi.createArmor', shields: 'customItemUi.createShield',
};

/** Library of homebrew weapons / armor / shields inside the Custom Pack modal (create, edit, copy, delete). */
export const CustomGearSection: React.FC<{ onChanged?: () => void }> = ({ onChanged }) => {
    const { t, language } = useLanguage();
    useCustomArchives();
    const [editing, setEditing] = useState<{ kind: CustomGearKind; def?: CustomGearDef } | null>(null);
    const library = getCustomGear();

    const changed = () => onChanged?.();
    const display = (def: CustomGearDef) => (language === 'it' && def.nameIt ? def.nameIt : def.name);

    const copy = (kind: CustomGearKind, def: CustomGearDef) => {
        const name = `${def.name} (${t('customPackUi.copy')})`;
        upsertCustomGear(kind, { ...def, name, nameIt: def.nameIt ? `${def.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomGearId(name) });
        changed();
    };
    const remove = (kind: CustomGearKind, def: CustomGearDef) => {
        if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: display(def) }))) return;
        removeCustomGear(kind, def.id);
        changed();
    };

    return (
        <section className="cpm-gear-section" aria-label={t('customItemUi.tab.weapons')}>
            {CUSTOM_GEAR_KINDS.map(kind => (
                <div key={kind} className="cpm-gear-group">
                    <h4>{t(TAB_KEY[kind])} ({library[kind].length})</h4>
                    <ul className="cpm-list">
                        {(library[kind] as CustomGearDef[]).map(def => (
                            <li key={def.id} className="cpm-row">
                                <span className="cpm-row-name"><strong>{display(def)}</strong><small> {t('customPackUi.level')} {def.level}</small></span>
                                <span className="cpm-row-actions">
                                    <button type="button" onClick={() => copy(kind, def)}>{t('customPackUi.copy')}</button>
                                    <button type="button" onClick={() => setEditing({ kind, def })}>{t('customPackUi.edit')}</button>
                                    <button type="button" className="danger" onClick={() => remove(kind, def)}>{t('customPackUi.delete')}</button>
                                </span>
                            </li>
                        ))}
                    </ul>
                    <button type="button" onClick={() => setEditing({ kind })}>{t(CREATE_KEY[kind])}</button>
                </div>
            ))}
            {editing && (
                <CustomGearModal
                    kind={editing.kind}
                    initial={editing.def}
                    onClose={() => setEditing(null)}
                    onSaved={() => { setEditing(null); changed(); }}
                />
            )}
        </section>
    );
};

export default CustomGearSection;
