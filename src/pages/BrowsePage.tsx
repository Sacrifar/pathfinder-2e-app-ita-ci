import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ancestries, classes, backgrounds, skills as allSkills } from '../data';
import { localizeTrait } from '../utils/traitLabel';
import { formatDistance } from '../utils/formatDistance';
import { getLoreNameIt } from '../data/translations';
import { ContentBrowser } from '../components/browse/ContentBrowser';
import { CONTENT_CATEGORIES, type ContentCategory } from '../components/browse/browseData';
import { useLanguage, useLocalizedName } from '../hooks/useLanguage';
import { RichDescription } from '../components/common/RichDescription';
import { browseHtml } from './browseHtml';
import { abilityLabel } from '../utils/uiLabels';
import { specialBackgroundBoostLabel } from '../utils/backgroundBoosts';
import { Icon } from '../components/common/Icon';
import '../styles/browse-page.css';

type BrowseCategory = 'ancestries' | 'classes' | 'backgrounds' | ContentCategory;

export function BrowsePage() {
    const { category } = useParams<{ category?: string }>();
    const { t } = useLanguage();
    const getName = useLocalizedName();

    const CATEGORIES: { id: BrowseCategory; labelKey: string }[] = [
        { id: 'ancestries', labelKey: 'browse.ancestries' },
        { id: 'classes', labelKey: 'browse.classes' },
        { id: 'backgrounds', labelKey: 'browse.backgrounds' },
        ...CONTENT_CATEGORIES.map(id => ({ id: id as BrowseCategory, labelKey: `browse.${id}` })),
    ];

    const [activeCategory, setActiveCategory] = useState<BrowseCategory>(
        CATEGORIES.some(c => c.id === category) ? (category as BrowseCategory) : 'ancestries'
    );
    const [search, setSearch] = useState('');
    const [selectedItem, setSelectedItem] = useState<string | null>(null);
    const tabsRef = useRef<HTMLDivElement>(null);

    // The category strip scrolls sideways on a phone: keep the open category in view
    useEffect(() => {
        const active = tabsRef.current?.querySelector<HTMLElement>('.btn-primary');
        const strip = tabsRef.current;
        if (!active || !strip) return;
        strip.scrollTo?.({ left: active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2 });
    }, [activeCategory]);

    // Unknown category in the URL (e.g. /browse/traits): go to the first category instead of loading forever
    if (category && !CATEGORIES.some(c => c.id === category)) {
        return <Navigate to="/browse/ancestries" replace />;
    }

    const renderContent = () => {
        switch (activeCategory) {
            case 'ancestries':
                return <AncestriesBrowser search={search} selectedId={selectedItem} onSelect={setSelectedItem} t={t} getName={getName} />;
            case 'classes':
                return <ClassesBrowser search={search} selectedId={selectedItem} onSelect={setSelectedItem} t={t} getName={getName} />;
            case 'backgrounds':
                return <BackgroundsBrowser search={search} selectedId={selectedItem} onSelect={setSelectedItem} t={t} getName={getName} />;
            default:
                return <ContentBrowser key={activeCategory} category={activeCategory as ContentCategory} />;
        }
    };

    return (
        <div className="browse-page">
            <header className="page-header">
                <h1 className="page-title">{t('browse.title')}</h1>
                <p className="page-subtitle">{t('browse.subtitle')}</p>
            </header>

            {/* Category Tabs */}
            <div className="category-tabs" ref={tabsRef} style={{
                display: 'flex',
                gap: 'var(--space-2)',
                marginBottom: 'var(--space-4)',
                paddingBottom: 'var(--space-2)'
            }}>
                {CATEGORIES.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => {
                            setActiveCategory(cat.id);
                            setSelectedItem(null);
                        }}
                        className={`btn ${activeCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ whiteSpace: 'nowrap' }}
                    >
                        {t(cat.labelKey)}
                    </button>
                ))}
            </div>

            {/* Search */}
            {!CONTENT_CATEGORIES.includes(activeCategory as ContentCategory) && <div className="search-input mb-4">
                <Icon name="search" size={18} className="search-icon" />
                <input
                    type="text"
                    placeholder={t('builder.search')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ width: '100%' }}
                />
            </div>}

            {/* Content */}
            {renderContent()}
        </div>
    );
}

type LocalizationProps = {
    t: (key: string) => string;
    getName: (entity: { name: string; nameIt?: string }) => string;
};

// Detail shown as a modal overlay (click outside or x to close)
function DetailOverlay({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
    const { t } = useLanguage();
    return (
        <div
            className="modal-overlay"
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
        >
            <div
                className="browser-detail card"
                onClick={(e) => e.stopPropagation()}
                style={{ position: 'relative', maxWidth: 720, width: '92%', maxHeight: '85vh', overflowY: 'auto' }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('ui.close')}
                    style={{ position: 'absolute', top: 8, right: 12, background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: 'inherit' }}
                >
                    <Icon name="close" size={24} />
                </button>
                {children}
            </div>
        </div>
    );
}

// Ancestries Browser
function AncestriesBrowser({ search, selectedId, onSelect, t, getName }: {
    search: string;
    selectedId: string | null;
    onSelect: (id: string | null) => void;
} & LocalizationProps) {
    const { language } = useLanguage();
    const filtered = ancestries.filter(a =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.nameIt?.toLowerCase().includes(search.toLowerCase())
    );

    const selectedAncestry = ancestries.find(a => a.id === selectedId);

    return (
        <div className="browser-layout" style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: 'var(--space-4)'
        }}>
            {/* List */}
            <div className="browser-list">
                {filtered.map(ancestry => (
                    <button
                        key={ancestry.id}
                        onClick={() => onSelect(ancestry.id === selectedId ? null : ancestry.id)}
                        className={`card card-interactive mb-2 ${selectedId === ancestry.id ? 'selected' : ''}`}
                        style={{
                            width: '100%',
                            textAlign: 'left',
                            border: selectedId === ancestry.id ? '2px solid var(--accent)' : undefined
                        }}
                    >
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="card-title" style={{ fontSize: 'var(--font-size-base)' }}>
                                    {getName(ancestry)}
                                </h3>
                                <span className="text-sm text-muted">{getName(ancestry) !== ancestry.name ? ancestry.name : null}</span>
                            </div>
                            <span className="tag tag-primary">{t('stats.hpShort')} {ancestry.hitPoints}</span>
                        </div>
                    </button>
                ))}
            </div>

            {/* Detail Panel */}
            {selectedAncestry && (
                <DetailOverlay onClose={() => onSelect(null)}>
                    <>
                    <h2 className="card-title" style={{ fontSize: 'var(--font-size-2xl)' }}>
                        {getName(selectedAncestry)}
                    </h2>
                    <p className="text-muted mb-4">{getName(selectedAncestry) !== selectedAncestry.name ? selectedAncestry.name : null}</p>

                    <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                        <span className="tag tag-primary">{t('stats.hpShort')} {selectedAncestry.hitPoints}</span>
                        <span className="tag">{t('pets.size.' + String(selectedAncestry.size).toLowerCase())}</span>
                        <span className="tag">{t('stats.speed')} {formatDistance(selectedAncestry.speed, language)}</span>
                        {selectedAncestry.traits.map(trait => (
                            <span key={trait} className="trait trait-common">{localizeTrait(trait, language, t)}</span>
                        ))}
                    </div>

                    <RichDescription className="mb-4" language={language === 'it' ? 'it' : 'en'} html={browseHtml(selectedAncestry, language)} />

                    <h3 className="font-semibold mb-2">{t('builder.abilityBoosts')}</h3>
                    <div className="flex gap-2 mb-4">
                        {selectedAncestry.abilityBoosts.map((boost, i) => (
                            <span key={i} className="tag tag-success">+{abilityLabel(t, boost)}</span>
                        ))}
                    </div>

                    {selectedAncestry.abilityFlaws.length > 0 && (
                        <>
                            <h3 className="font-semibold mb-2">{t('builder.abilityFlaws')}</h3>
                            <div className="flex gap-2 mb-4">
                                {selectedAncestry.abilityFlaws.map((flaw, i) => (
                                    <span key={i} className="tag tag-error">-{abilityLabel(t, flaw)}</span>
                                ))}
                            </div>
                        </>
                    )}

                    <h3 className="font-semibold mb-2">{t('browse.features')}</h3>
                    {selectedAncestry.features.map((feature, i) => (
                        <div key={i} className="card mb-2" style={{ background: 'var(--bg-tertiary)' }}>
                            <h4 className="font-medium">{getName(feature)}</h4>
                            <RichDescription className="text-sm text-secondary" language={language === 'it' ? 'it' : 'en'} html={browseHtml(feature, language)} />
                        </div>
                    ))}
                    </>
                </DetailOverlay>
            )}
        </div>
    );
}

// Classes Browser
function ClassesBrowser({ search, selectedId, onSelect, t, getName }: {
    search: string;
    selectedId: string | null;
    onSelect: (id: string | null) => void;
} & LocalizationProps) {
    const { language } = useLanguage();
    const filtered = classes.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.nameIt?.toLowerCase().includes(search.toLowerCase())
    );

    const selectedClass = classes.find(c => c.id === selectedId);

    return (
        <div className="browser-layout" style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: 'var(--space-4)'
        }}>
            {/* List */}
            <div className="browser-list">
                {filtered.map(cls => (
                    <button
                        key={cls.id}
                        onClick={() => onSelect(cls.id === selectedId ? null : cls.id)}
                        className={`card card-interactive mb-2 ${selectedId === cls.id ? 'selected' : ''}`}
                        style={{
                            width: '100%',
                            textAlign: 'left',
                            border: selectedId === cls.id ? '2px solid var(--accent)' : undefined
                        }}
                    >
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="card-title" style={{ fontSize: 'var(--font-size-base)' }}>
                                    {getName(cls)}
                                </h3>
                                <span className="text-sm text-muted">{getName(cls) !== cls.name ? cls.name : null}</span>
                            </div>
                            <div className="flex gap-2">
                                <span className="tag tag-primary">{t('stats.hpShort')} {cls.hitPoints}</span>
                                {cls.spellcasting && (
                                    <span className="tag tag-info">{localizeTrait(cls.spellcasting.tradition, language, t)}</span>
                                )}
                            </div>
                        </div>
                    </button>
                ))}
            </div>

            {/* Detail Panel */}
            {selectedClass && (
                <DetailOverlay onClose={() => onSelect(null)}>
                    <>
                    <h2 className="card-title" style={{ fontSize: 'var(--font-size-2xl)' }}>
                        {getName(selectedClass)}
                    </h2>
                    <p className="text-muted mb-4">{getName(selectedClass) !== selectedClass.name ? selectedClass.name : null}</p>

                    <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                        <span className="tag tag-primary">{t('stats.hpShort')} {selectedClass.hitPoints}</span>
                        <span className="tag">
                            {(Array.isArray(selectedClass.keyAbility) ? selectedClass.keyAbility : [String(selectedClass.keyAbility)]).map(k => abilityLabel(t, k)).join('/')}
                        </span>
                        {selectedClass.spellcasting && (
                            <span className="trait trait-uncommon">{localizeTrait(selectedClass.spellcasting.tradition, language, t)}</span>
                        )}
                    </div>

                    <RichDescription className="mb-4" language={language === 'it' ? 'it' : 'en'} html={browseHtml(selectedClass, language)} />

                    <h3 className="font-semibold mb-2">{t('browse.proficiencies')}</h3>
                    <div className="grid grid-2 mb-4" style={{ gap: 'var(--space-2)' }}>
                        <div className="stat-card">
                            <span className="stat-label">{t('browse.perception')}</span>
                            <span className="text-sm">{selectedClass.perception}</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-label">{t('browse.fortitude')}</span>
                            <span className="text-sm">{selectedClass.fortitude}</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-label">{t('browse.reflex')}</span>
                            <span className="text-sm">{selectedClass.reflex}</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-label">{t('browse.will')}</span>
                            <span className="text-sm">{selectedClass.will}</span>
                        </div>
                    </div>

                    <h3 className="font-semibold mb-2">{t('browse.classFeatures')}</h3>
                    {selectedClass.features.map((feature, i) => (
                        <div key={i} className="card mb-2" style={{ background: 'var(--bg-tertiary)' }}>
                            <div className="flex justify-between items-center mb-1">
                                <h4 className="font-medium">{getName(feature)}</h4>
                                <span className="tag tag-level">{t('ui.levelAbbr')} {feature.level}</span>
                            </div>
                            <RichDescription className="text-sm text-secondary" language={language === 'it' ? 'it' : 'en'} html={browseHtml(feature, language)} />
                        </div>
                    ))}
                    </>
                </DetailOverlay>
            )}
        </div>
    );
}

// Backgrounds Browser
function BackgroundsBrowser({ search, selectedId, onSelect, t, getName }: {
    search: string;
    selectedId: string | null;
    onSelect: (id: string | null) => void;
} & LocalizationProps) {
    const { language } = useLanguage();
    const skillLabel = (raw: string) => {
        const key = raw.toLowerCase();
        const sk = allSkills.find(x => x.id === key || x.name.toLowerCase() === key);
        return sk ? getName(sk) : (language === 'it' && getLoreNameIt(raw)) || raw;
    };
    const filtered = backgrounds.filter(b =>
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.nameIt?.toLowerCase().includes(search.toLowerCase())
    );

    const selectedBackground = backgrounds.find(b => b.id === selectedId);

    return (
        <div className="browser-layout" style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: 'var(--space-4)'
        }}>
            {/* List */}
            <div className="browser-list">
                {filtered.map(bg => (
                    <button
                        key={bg.id}
                        onClick={() => onSelect(bg.id === selectedId ? null : bg.id)}
                        className={`card card-interactive mb-2 ${selectedId === bg.id ? 'selected' : ''}`}
                        style={{
                            width: '100%',
                            textAlign: 'left',
                            border: selectedId === bg.id ? '2px solid var(--accent)' : undefined
                        }}
                    >
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="card-title" style={{ fontSize: 'var(--font-size-base)' }}>
                                    {getName(bg)}
                                </h3>
                                <span className="text-sm text-muted">{getName(bg) !== bg.name ? bg.name : null}</span>
                            </div>
                            <div className="flex gap-1">
                                {bg.trainedSkills.slice(0, 1).map(skill => (
                                    <span key={skill} className="tag">{skillLabel(skill)}</span>
                                ))}
                            </div>
                        </div>
                    </button>
                ))}
            </div>

            {/* Detail Panel */}
            {selectedBackground && (
                <DetailOverlay onClose={() => onSelect(null)}>
                    <h2 className="card-title" style={{ fontSize: 'var(--font-size-2xl)' }}>
                        {getName(selectedBackground)}
                    </h2>
                    <p className="text-muted mb-4">{getName(selectedBackground) !== selectedBackground.name ? selectedBackground.name : null}</p>

                    <RichDescription className="mb-4" language={language === 'it' ? 'it' : 'en'}
                        html={browseHtml(selectedBackground, language)} />

                    <h3 className="font-semibold mb-2">{t('builder.abilityBoosts')}</h3>
                    <div className="flex gap-2 mb-4">
                        {specialBackgroundBoostLabel(selectedBackground, t) ?? selectedBackground.abilityBoosts.map((boost, i) => (
                            <span key={i} className="tag tag-success">+{abilityLabel(t, boost)}</span>
                        ))}
                    </div>

                    <h3 className="font-semibold mb-2">{t('browse.skillTraining')}</h3>
                    <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                        {selectedBackground.trainedSkills.map(skill => (
                            <span key={skill} className="tag">{skillLabel(skill)}</span>
                        ))}
                        <span className="tag tag-info">{language === 'it' && getLoreNameIt(selectedBackground.trainedLore) || selectedBackground.trainedLore}</span>
                    </div>
                </DetailOverlay>
            )}
        </div>
    );
}
