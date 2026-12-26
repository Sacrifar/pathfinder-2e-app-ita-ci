import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { getFeatById } from '../../data';
import { useLanguage } from '../../hooks/useLanguage';
import { getFeatModifiers, saveModifierLabel } from '../../utils/activeFeatBonuses';
import { hasBattleFormTab } from '../../utils/battleFormTab';
import { isBlankCharacter } from '../../utils/blankCharacter';
import { readRememberedTab, rememberTab } from '../../utils/mobileSheetTab';
import type { SaveType } from '../../utils/saveDegreeUpgrades';
import { hasCompanionSource } from '../../utils/sheetTabs';
import { showSpellsTab } from '../../utils/spellsTabVisibility';
import { ChunkBoundary } from '../common/ChunkBoundary';
import { FreeDiceRoller } from '../common/FreeDiceRoller';
import { Icon } from '../common/Icon';
import { InitiativeRollControls } from '../common/InitiativeRollControls';
import { SheetDetailContext, type SheetDetail } from '../common/SheetDetailContext';
import { CombatColumn } from '../desktop/CombatColumn';
import { MobileBuild, MobileDetail, type MobileCharacterSheet } from '../mobile/MobileCharacterSheet';
import { MobileBuffCards, MobilePendingChoices, MobileProfileStats } from '../mobile/MobileSheetControls';
import { renderRestoreSlots } from '../mobile/renderRestoreSlots';
import { MobileInitiativePanel } from '../mobile/MobileInitiativePanel';
import { useSessionConnection } from '../mobile/useSessionConnection';
import { PhoneVitals, type VitalsProps } from './PhoneVitals';
import './phone-sheet.css';

type Props = ComponentProps<typeof MobileCharacterSheet> & VitalsProps & {
    classDC: ComponentProps<typeof CombatColumn>['classDC'];
    saveNotes: Record<SaveType, string[]>;
    activeConditions: ReactNode;
    impulses?: ReactNode;
};

const dock = [
    ['offense', 'swords', 'print.strikes'],
    ['actions', 'lightning', 'mobileSheet.tab.actions'],
    ['spells', 'spellbook', 'phone.magic'],
    ['defense', 'shield', 'phone.status'],
    ['more', 'more', 'phone.more'],
] as const;
const extras = [
    ['build', 'settings'],
    ['skills', 'dice-d20'], ['initiative', 'hourglass'],
    ['gear', 'backpack'], ['feats', 'scroll'],
    ['pets', 'paw'], ['form', 'mutagen'], ['about', 'book'],
] as const;
type Page = typeof dock[number][0] | typeof extras[number][0];
const pagesKey = 'pf2e-phone-sheet-pages';
const strikesKey = `${pagesKey}-strikes`;
const strikeTabs = ['impulses', 'weapons'] as const;

function PhoneStrikes({ character, panels, impulses }: Props) {
    const { t } = useLanguage();
    const [active, setActive] = useState(() => readRememberedTab(character.id, strikeTabs, strikesKey) ?? 'impulses');
    const select = (tab: typeof strikeTabs[number]) => {
        setActive(tab);
        rememberTab(character.id, tab, strikesKey);
    };

    return <>
        <div className="phone-tools phone-strike-tabs" role="tablist" aria-label={t('print.strikes')}>
            {strikeTabs.map(tab => <button key={tab} type="button" role="tab" id={`strike-tab-${tab}`}
                aria-selected={active === tab} aria-controls={`strike-panel-${tab}`} tabIndex={active === tab ? 0 : -1}
                onClick={() => select(tab)}
                onKeyDown={event => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === 'Home' ? 'impulses' : event.key === 'End' ? 'weapons'
                        : tab === 'impulses' ? 'weapons' : 'impulses';
                    select(next);
                    document.getElementById(`strike-tab-${next}`)?.focus();
                }}>{t(`tabs.${tab}`)}</button>)}
        </div>
        {strikeTabs.map(tab => <div key={tab} role="tabpanel" id={`strike-panel-${tab}`}
            aria-labelledby={`strike-tab-${tab}`} hidden={active !== tab}>
            {active === tab && <ChunkBoundary resetKey={active}>
                <Suspense fallback={<p className="sheet-loading" role="status">{t('sheet.loadingPanel')}</p>}>
                    {tab === 'impulses' ? impulses : panels.offense}
                </Suspense>
            </ChunkBoundary>}
        </div>)}
    </>;
}

function StatusTools({ character, activeConditions, onCharacterUpdate, saveNotes, onAddCondition, onAddBuff }: Props) {
    const { t, language } = useLanguage();
    const notes = (Object.keys(saveNotes) as SaveType[]).flatMap(save => {
        const modifiers = getFeatModifiers(character, save).map(mod =>
            `${mod.value > 0 ? '+' : ''}${mod.value} ${saveModifierLabel(mod.source, language, t)}`);
        return [...saveNotes[save], ...modifiers].map(note => `${t(`saves.${save}`)} · ${note}`);
    });
    return <>
        {activeConditions}
        <MobileBuffCards character={character} onCharacterUpdate={onCharacterUpdate} />
        <div className="phone-tools">
            <button type="button" aria-haspopup="dialog" onClick={onAddCondition}>{t('actions.addCondition')}</button>
            <button type="button" aria-haspopup="dialog" onClick={onAddBuff}>{t('mobileSheet.addBuff')}</button>
        </div>
        {notes.length > 0 && <details className="mobile-save-features">
            <summary>{t('mobileSheet.saveFeatures')}</summary>
            {notes.map((note, i) => <p key={i}>{note}</p>)}
        </details>}
    </>;
}

function Skills({ character, onCharacterUpdate, classDC, skills, perception, onSkillClick }: Props) {
    return <CombatColumn character={character} onCharacterUpdate={onCharacterUpdate}
        heroPoints={character.heroPoints ?? 1} classDC={classDC} perception={perception}
        skills={skills} buffs={character.buffs} phoneSkills
        onHeroPointChange={heroPoints => onCharacterUpdate({ ...character, heroPoints })}
        onSkillClick={name => {
            const skill = skills.find(s => s.name === name);
            if (skill) onSkillClick(skill);
        }} />;
}

export function PhoneSheet(props: Props) {
    const { character, panels, requestedTab, onMenuClick, onLevelChange, onClassClick, onRest } = props;
    const { t, toggleLanguage } = useLanguage();
    const { active: session, status } = useSessionConnection();
    const header = useRef<HTMLElement>(null);
    const content = useRef<HTMLElement>(null);
    const [detail, setDetail] = useState<SheetDetail | null>(null);
    const request = useRef(requestedTab?.nonce);
    const hasSpells = showSpellsTab(character, 'mobile');
    const hasForm = hasBattleFormTab(character);
    const hasPets = hasCompanionSource(character, id => getFeatById(id)?.name);
    const links = extras.filter(([key]) => (key !== 'form' || hasForm) && (key !== 'pets' || hasPets));
    const main = dock.filter(([key]) => key !== 'spells' || hasSpells);
    const [page, selectPage] = useState<Page>(() =>
        readRememberedTab<Page>(character.id, [...main, ...links].map(([key]) => key), pagesKey)
        ?? (isBlankCharacter(character) ? 'build' : 'offense'));
    const setPage = useCallback((next: Page) => {
        selectPage(next);
        rememberTab(character.id, next, pagesKey);
    }, [character.id]);
    const secondary = links.find(([key]) => key === page);
    const primary = main.find(([key]) => key === page) ?? dock[0];
    const current = secondary?.[0] ?? primary[0];
    const [compact, setCompact] = useState(false);
    useLayoutEffect(() => {
        const panel = content.current!;
        setCompact(false);
        let last = 0;
        const onScroll = () => {
            const top = Math.max(0, panel.scrollTop);
            // Ignore small reversals and the browser clamping scrollTop as the panel grows.
            if (top > 0 && Math.abs(top - last) < 12) return;
            const down = top > last;
            last = top;
            if (!down && top > 0 && top >= panel.scrollHeight - panel.clientHeight - 1) return;
            if (down && header.current?.querySelector('.free-dice-roller__panel, .phone-fold :focus-visible')) return;
            setCompact(down);
        };
        panel.addEventListener('scroll', onScroll);
        return () => panel.removeEventListener('scroll', onScroll);
    }, [current]);
    const title = (key: typeof extras[number][0]) => key === 'about'
        ? `${t('mobileSheet.tab.about')} · ${t('tabs.notes')}` : key === 'build' ? t('phone.build') : t(`mobileSheet.tab.${key}`);

    useEffect(() => {
        if (requestedTab?.tab === 'form' && requestedTab.nonce !== request.current) {
            request.current = requestedTab.nonce;
            if (hasForm) setPage('form');
        }
    }, [requestedTab, hasForm, setPage]);

    const initiative = <InitiativeRollControls character={character} perception={props.perception}
        skills={props.skills} onCharacterUpdate={props.onCharacterUpdate} />;

    return <main className="mobile-character-sheet phone-sheet">
        <header ref={header} className={compact ? 'phone-header is-compact' : 'phone-header'}
            onFocus={event => {
                if (event.target.closest('.phone-fold')) setCompact(false);
            }}>
            <div className="phone-fold">
                <div className="phone-identity">
                    <button type="button" aria-label={t('menu.title')} aria-haspopup="dialog" onClick={onMenuClick}>
                        <Icon name="menu" size={22} />
                    </button>
                    <h1>{character.name || t('character.unnamed')} <small>{t('ui.levelShort')} {character.level}</small></h1>
                    <span className={`mobile-session-dot ${status}`} role="img" aria-label={t(`mobileSheet.session.${status}`)} />
                    <FreeDiceRoller />
                </div>
            </div>
            <PhoneVitals {...props} onArmorClass={() => {
                if (current === 'defense') content.current?.scrollTo(0, 0);
                else setPage('defense');
            }} />
        </header>

        <section ref={content} key={current} className={`mobile-sheet-content mobile-tab-${current}`} tabIndex={0}
            aria-label={secondary ? title(secondary[0]) : t(primary[2])}>
            {secondary && <button className="phone-back" type="button" onClick={() => setPage('more')}>
                <Icon name="arrow-left" /> {t('phone.more')} · {title(secondary[0])}
            </button>}
            <ChunkBoundary resetKey={current}>
                <Suspense fallback={<p className="sheet-loading" role="status">{t('sheet.loadingPanel')}</p>}>
                    {current === 'build' && <MobileBuild {...props} content={content} setDetail={setDetail} />}
                    {current === 'about' && <MobileProfileStats {...props} />}
                    {current === 'defense' && <StatusTools {...props} />}
                    {current === 'skills' && <Skills {...props} />}
                    {current === 'initiative' && (session
                        ? <MobileInitiativePanel active={session} controls={initiative} /> : initiative)}
                    {current === 'more' ? <>
                        <MobilePendingChoices {...props} hint={t('phone.pendingHint')} onClick={() => setPage('build')} />
                        <div className="phone-links">
                            {links.map(([key, icon]) => <button key={key} type="button" onClick={() => setPage(key)}>
                                <Icon name={icon} size={22} /> {title(key)}
                            </button>)}
                            <button type="button" aria-haspopup="dialog" onClick={onRest}>
                                <Icon name="moon" size={22} /> {t('actions.rest')}
                            </button>
                        </div>
                        <div className="phone-level">
                            <button type="button" disabled={character.level <= 1} aria-label={`${t('mobileSheet.decrease')} ${t('character.level')}`}
                                onClick={() => onLevelChange?.(character.level - 1)}><Icon name="minus" /></button>
                            <strong>{t('character.level')} {character.level}</strong>
                            <button type="button" disabled={character.level >= 20} aria-label={`${t('mobileSheet.increase')} ${t('character.level')}`}
                                onClick={() => onLevelChange?.(character.level + 1)}><Icon name="plus" /></button>
                        </div>
                        <button className="mobile-wide-button" type="button" aria-haspopup="dialog" onClick={onClassClick}>{t('mobileSheet.classFeatures')}</button>
                        <button className="mobile-wide-button" type="button" onClick={toggleLanguage}>{t('mobileSheet.language')}</button>
                    </> : <SheetDetailContext.Provider value={setDetail}>
                        {current === 'offense' && props.impulses
                            ? <PhoneStrikes key={character.id} {...props} />
                            : panels[current]}
                    </SheetDetailContext.Provider>}
                    {current === 'spells' && renderRestoreSlots(props, t)}
                </Suspense>
            </ChunkBoundary>
        </section>

        <nav className="phone-dock" aria-label={t('mobileSheet.sections')}>
            {main.map(([key, icon, label]) => <button key={key} type="button"
                aria-current={(secondary ? 'more' : current) === key ? 'page' : undefined}
                onClick={() => setPage(key)}>
                <Icon name={icon} size={22} />{t(label)}
            </button>)}
        </nav>
        <MobileDetail detail={detail} setDetail={setDetail} />
    </main>;
}
