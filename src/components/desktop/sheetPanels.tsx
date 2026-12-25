import React, { lazy } from 'react';
import { useLanguage } from '../../hooks/useLanguage';

// Lazy load panels - caricate solo quando necessarie (shared by DesktopCharacterLayout and SheetTabContent)
export const WeaponsPanel = lazy(() => import('./WeaponsPanel').then(m => ({ default: m.WeaponsPanel })));
export const ImpulsePanel = lazy(() => import('./ImpulsePanel').then(m => ({ default: m.ImpulsePanel })));
export const DefensePanel = lazy(() => import('./DefensePanel').then(m => ({ default: m.DefensePanel })));
export const GearPanel = lazy(() => import('./GearPanel').then(m => ({ default: m.GearPanel })));
export const ResourcesPanel = lazy(() => import('./ResourcesPanel').then(m => ({ default: m.ResourcesPanel })));
export const SpellsPanel = lazy(() => import('./SpellsPanel').then(m => ({ default: m.SpellsPanel })));
export const PetsPanel = lazy(() => import('./PetsPanel').then(m => ({ default: m.PetsPanel })));
export const BattleFormTab = lazy(() => import('./BattleFormTab').then(m => ({ default: m.BattleFormTab })));
export const BiographyPanel = lazy(() => import('./BiographyPanel').then(m => ({ default: m.BiographyPanel })));
export const CraftingPanel = lazy(() => import('./CraftingPanel').then(m => ({ default: m.CraftingPanel })));
export const FeatsPanel = lazy(() => import('./FeatsPanel').then(m => ({ default: m.FeatsPanel })));
export const ActionsPanel = lazy(() => import('./ActionsPanel').then(m => ({ default: m.ActionsPanel })));
export const TacticsPanel = lazy(() => import('./TacticsPanel').then(m => ({ default: m.TacticsPanel })));

// Componente di loading per Suspense
export const LoadingFallback: React.FC = () => {
    const { t } = useLanguage();
    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '40px',
            color: 'var(--desktop-text-secondary)'
        }}>
            {t('sheet.loadingPanel') || 'Loading...'}
        </div>
    );
};
