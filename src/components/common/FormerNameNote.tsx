import { formerNameNote, type FormerNameCategory, type FormerNameFinder } from '../../data/formerItalianNames';
import { useLanguage } from '../../hooks/useLanguage';

/** « (prima «Stocco»)» after a name found by its former Italian name; nothing for the other results. */
export function FormerNameNote({ find, category, item, query }: {
    find: FormerNameFinder | undefined;
    category: FormerNameCategory;
    item: { name: string; nameIt?: string };
    query: string;
}) {
    const former = formerNameNote(find, category, item, query);
    return former ? <Note former={former} /> : null;
}

function Note({ former }: { former: string }) {
    const { t } = useLanguage();
    return <small data-testid="former-name-note"> ({t('search.formerName').replace('{name}', () => former)})</small>;
}
