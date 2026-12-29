import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { GM_MOBILE_VIEWS, type GMMobileView } from '../../utils/gmMobileView';

const VIEW_ICON = { initiative: 'swords', monster: 'monster', search: 'search', session: 'group' } as const;

export interface GMMobileBarProps {
    /** Vista scelta dal GM (quella con il pulsante premuto). */
    view: GMMobileView;
    onChange: (view: GMMobileView) => void;
}

/**
 * F6 L16-9. Barra in basso del pannello GM su telefono: una sola vista a schermo alla volta (Iniziativa / Mostro / Cerca / Sessione).
 * Non monta nessun blocco: la pagina tiene montati tracker, statblock, ricerca e sessione e il CSS (`gm-mobile.css`, attributo
 * `data-gm-view` su `.gm-page`) mostra solo quello della vista scelta, così note, tiri e ricerca non perdono lo stato cambiando vista.
 */
export function GMMobileBar({ view, onChange }: GMMobileBarProps) {
    const { t } = useLanguage();
    return (
        <nav className="gm-mobile-bar" aria-label={t('gm.mobile.label')}>
            {GM_MOBILE_VIEWS.map(id => {
                const active = id === view;
                return (
                    <button
                        key={id}
                        type="button"
                        className={`gm-mobile-bar-btn${active ? ' active' : ''}`}
                        aria-pressed={active}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => onChange(id)}
                    >
                        <Icon name={VIEW_ICON[id]} size="1.25rem" />
                        <span>{t(`gm.mobile.${id}`)}</span>
                    </button>
                );
            })}
        </nav>
    );
}
