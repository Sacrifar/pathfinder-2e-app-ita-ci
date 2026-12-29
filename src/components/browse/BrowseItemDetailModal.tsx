import { RichDescription } from '../common/RichDescription';
import { strikeTraitText } from '../../utils/traitLabel';
import { DetailModal } from '../desktop/DetailModal';
import { useLanguage } from '../../hooks/useLanguage';
import { getDeityText } from '../../data/deityTranslations';
import { browseLabel, localizeMeta, type BrowseItem, type ContentCategory } from './browseData';

interface DetailProps { item: BrowseItem; category: ContentCategory }

/** Nome e sottotitolo (livello · rarità) di una voce di /browse. */
function useDetailHead({ item, category }: DetailProps) {
    const { t, language } = useLanguage();
    const lab = (s: string) => browseLabel(s, category, t, language);
    return {
        title: language === 'it' && item.nameIt ? item.nameIt : item.name,
        subtitle: [item.level !== undefined ? `${t('browse.level')} ${item.level}` : '', item.rarity && item.rarity !== 'common' ? lab(item.rarity) : ''].filter(Boolean).join(' · '),
    };
}

/** Corpo del dettaglio (tag, tratti, dati, descrizione): nel modale di /browse e in linea nella ricerca rapida GM. */
export function BrowseItemDetailBody({ item, category }: DetailProps) {
    const { t, language } = useLanguage();
    const lab = (s: string) => browseLabel(s, category, t, language);
    // Deities: only their Italian text (no description of their own)
    const deityText = language === 'it' && item.descriptionIt ? item.descriptionIt : '';
    // Every other entry renders like the other details (RichDescription): paragraphs, icons of the action symbols («Attivazione ◆◆»),
    // DC of the saves, and the dice of a spell computed at its base rank. The flattened text lost all three (QA n240, FL-6/FL-7)
    const html = language === 'it' ? (item.descriptionItRaw || item.descriptionIt || item.description) : item.description;

    return (
        <>
            <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                {item.tags.map(tag => <span key={tag} className="tag">{lab(tag)}</span>)}
                {item.traits.map(tr => <span key={tr} className="trait trait-common">{strikeTraitText(tr, language, t)}</span>)}
            </div>
            {item.meta.map(([k, v]) => (
                <p key={k} className="text-sm mb-1"><strong>{t(k)}:</strong> {category === 'actions' && k === 'browse.category' ? lab(v) : category === 'deities' && (k === 'browse.edicts' || k === 'browse.anathema') ? (getDeityText({ id: item.id, edicts: v, anathema: v }, k === 'browse.edicts' ? 'edicts' : 'anathema', language) ?? v) : localizeMeta(k, v, language, t)}</p>
            ))}
            {category === 'deities'
                ? deityText && <p className="mt-4" style={{ whiteSpace: 'pre-wrap' }}>{deityText}</p>
                : <RichDescription className="mt-4 browse-item-description" html={html} language={language === 'it' ? 'it' : 'en'}
                    targetRolls={item.targetRolls} itemRank={category === 'spells' ? item.level : undefined} />}
        </>
    );
}

/** Titolo e sottotitolo della voce, per l'intestazione del dettaglio in linea. */
export function BrowseItemHeading({ item, category }: DetailProps) {
    const { title, subtitle } = useDetailHead({ item, category });
    return (
        <div className="browse-item-heading">
            <h3 className="browse-item-heading-title">{title}</h3>
            {subtitle && <span className="browse-item-heading-sub">{subtitle}</span>}
        </div>
    );
}

/** Dettaglio di una voce di /browse (usato da ContentBrowser). */
export function BrowseItemDetailModal({ item, category, onClose }: DetailProps & { onClose: () => void }) {
    const { title, subtitle } = useDetailHead({ item, category });
    return (
        <DetailModal isOpen onClose={onClose} title={title} subtitle={subtitle}>
            <BrowseItemDetailBody item={item} category={category} />
        </DetailModal>
    );
}
