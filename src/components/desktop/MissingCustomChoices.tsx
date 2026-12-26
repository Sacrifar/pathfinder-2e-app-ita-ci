import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { getCustomPack, isCustomId } from '../../utils/customPack';
import { applyAncestrySelection, applyClassSelection, applySecondaryClassSelection } from '../../utils/characterSelections';
import { selectHeritage } from '../../utils/featActions';
import { withoutFeatEntries } from '../../utils/featSelection';
import { recalculateCharacter } from '../../utils/characterRecalculator';

/** Only the sheet can explicitly remove an unresolved choice. Editing the
 * library alone leaves the original references and their answers intact. */
export function MissingCustomChoices({ character: c, onChange }: { character: Character; onChange: (next: Character) => void }) {
    const { t } = useLanguage();
    const pack = getCustomPack();
    const missing: { label: string; id: string; remove: () => Character }[] = [];
    function check(id: string | undefined, definitions: { id: string }[] | undefined, label: string, remove: () => Character) {
        if (isCustomId(id) && !definitions?.some(d => d.id === id)) missing.push({ label, id, remove });
    }
    check(c.ancestryId, pack.ancestries, 'customPackUi.tab.ancestries', () => applyAncestrySelection(c, ''));
    check(c.heritageId, pack.heritages, 'customPackUi.tab.heritages', () => selectHeritage(c, ''));
    check(c.classId, pack.classes, 'customPackUi.tab.classes', () => applyClassSelection(c, ''));
    check(c.secondaryClassId, pack.classes, 'customPackUi.tab.classes', () => applySecondaryClassSelection(c, ''));
    // feats-grezzo: anche le concessioni sospese appartengono al background rimosso.
    const feats = c.feats ?? [];
    check(c.backgroundId, pack.backgrounds, 'customPackUi.tab.backgrounds', () => recalculateCharacter({
        ...withoutFeatEntries(c, feats.filter(f => f.customBackgroundGrant?.id === c.backgroundId)),
        backgroundId: '', backgroundChoice: undefined, backgroundChoices: undefined,
        backgroundSkillChoice: undefined, backgroundLoreChoice: undefined,
        abilityBoosts: { ...c.abilityBoosts, background: [] },
    }));
    // feats-grezzo: catalogo del pacchetto, non talenti posseduti dal personaggio.
    const definitions = [...pack.feats, ...pack.specials];
    for (const f of feats) {
        if (!isCustomId(f.featId) || f.customBackgroundGrant) continue;
        check(f.featId, definitions, 'customPackUi.tab.feats',
            () => recalculateCharacter(withoutFeatEntries(c, [f])));
    }
    const specs = [c.classSpecializationId ?? []].flat();
    for (const id of specs) check(id, pack.specials, 'customPackUi.tab.specials', () =>
        recalculateCharacter({ ...c, classSpecializationId: Array.isArray(c.classSpecializationId) ? specs.filter(s => s !== id) : undefined }));
    if (!missing.length) return null;
    return <ul className="cpm-list">{missing.map(({ label, id, remove }, i) => (
        <li key={`${label}-${id}-${i}`} data-testid="missing-choice">
            <span className="cpm-row-name">{t('customPackUi.missing')} · {t(label)} · {id}</span>
            <button type="button" className="danger" onClick={() => onChange(remove())}>{t('actions.remove')}</button>
        </li>
    ))}</ul>;
}
