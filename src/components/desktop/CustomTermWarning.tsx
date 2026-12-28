import { resolveExternalLanguage } from '../../data/languages';
import { useLanguage } from '../../hooks/useLanguage';
import { unknownPackTraits } from '../../utils/customPack';
import { customSenseId, customTraitId } from '../../utils/customTerms';

interface Props {
    traits?: string[];
    featTraits?: string[];
    declared?: string[];
    senses?: string[];
    languages?: string[];
}

/** Free text is valid. Keep this feedback independent of the errors that disable Save. */
export function CustomTermWarning({ traits = [], featTraits = [], declared, senses = [], languages = [] }: Props) {
    const { t } = useLanguage();
    const names = new Set([
        ...traits.filter(name => !customTraitId(name)),
        ...unknownPackTraits(featTraits, declared),
        ...senses.filter(name => !customSenseId(name)),
        ...languages.filter(name => !resolveExternalLanguage(name)),
    ].map(name => name.trim()).filter(Boolean));
    if (!names.size) return null;
    return <span className="form-hint" role="status">
        {t('customPackUi.unknownTerms')} {Array.from(names, name => `«${name}»`).join(', ')}. {t('customPackUi.freeTextHint')}
    </span>;
}
