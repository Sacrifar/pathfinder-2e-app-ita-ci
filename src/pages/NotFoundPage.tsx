import { Link } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';

export function NotFoundPage({ messageKey = 'sheet.pageNotFound' }: { messageKey?: string }) {
    const { t } = useLanguage();
    return (
        <div
            role="alert"
            style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}
        >
            <h1>404</h1>
            <p>{t(messageKey) || 'Page not found'}</p>
            <Link to="/characters" className="btn btn-primary">{t('sheet.backToCharacters') || 'Back to characters'}</Link>
        </div>
    );
}

export default NotFoundPage;
