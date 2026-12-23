// Desktop Components Index
export { TopBar } from './TopBar';
export { LevelSidebar } from './LevelSidebar';
export { MainMenu } from './MainMenu';
export { CharacterTabs } from './CharacterTabs';
export type { TabId } from './CharacterTabs';
export { DesktopCharacterLayout } from './DesktopCharacterLayout';
export { ActiveConditions } from './ActiveConditions';
export { SurvivalHeader } from './SurvivalHeader';
export { CombatColumn } from './CombatColumn';

// Lazy-loaded components for better performance
// Use these instead of direct imports for browsers and modals
export * from './lazyComponents';

// Tab Panels
export { WeaponsPanel } from './WeaponsPanel';
export { ImpulsePanel } from './ImpulsePanel';
export { DefensePanel } from './DefensePanel';
export { GearPanel } from './GearPanel';
export { ResourcesPanel } from './ResourcesPanel';
export { SpellsPanel } from './SpellsPanel';
export { FeatsPanel } from './FeatsPanel';
export { ActionsPanel } from './ActionsPanel';
export { BiographyPanel } from './BiographyPanel';
export { PetsPanel } from './PetsPanel';
export { TacticsPanel } from './TacticsPanel';
export { TacticBrowser } from './TacticBrowser';

// Modals
export { DetailModal, ActionDetailContent, WeaponDetailContent, SkillDetailContent } from './DetailModal';
export { RestModal } from './RestModal';
export { ConditionBrowser } from './ConditionBrowser';
export { EquipmentBrowser } from './EquipmentBrowser';
export { DeityBrowser } from './DeityBrowser';
export { VariantRulesPanel } from './VariantRulesPanel';

// Selection Browsers
export { AncestryBrowser } from './AncestryBrowser';
export { HeritageBrowser } from './HeritageBrowser';
export { BackgroundBrowser } from './BackgroundBrowser';
export { BackgroundBoostModal } from './BackgroundBoostModal';
export { ClassBrowser } from './ClassBrowser';
export { AbilityBoostModal } from './AbilityBoostModal';
export { FeatBrowser } from './FeatBrowser';
export { SkillTrainingModal } from './SkillTrainingModal';
export { LevelUpBoostModal } from './LevelUpBoostModal';
export { SkillIncreaseModal } from './SkillIncreaseModal';
export { CustomSlotsModal } from './CustomSlotsModal';
export { BuffBrowser } from './BuffBrowser';
export { SkillOverlapBonusModal } from './SkillOverlapBonusModal';
export { IntBonusSkillModal } from './IntBonusSkillModal';
export { HeritageSpellModal } from './HeritageSpellModal';

// Archetype Management Modals
export { DragonDiscipleModal } from './DragonDiscipleModal';
export { GhostModal } from './GhostModal';
export { BeastLordModal } from './BeastLordModal';
export { GunslingerArchetypeModal } from './GunslingerArchetypeModal';
export { SwashbucklerArchetypeModal } from './SwashbucklerArchetypeModal';
export { PsychicArchetypeModal } from './PsychicArchetypeModal';
export { ThaumaturgeArchetypeModal } from './ThaumaturgeArchetypeModal';
export { WerecreatureArchetypeModal } from './WerecreatureArchetypeModal';
