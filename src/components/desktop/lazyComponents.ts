/**
 * Lazy-loaded Components
 * Heavy browser and modal components loaded on-demand for better initial performance
 */

import { lazy } from 'react';

// ============ Browsers ============
export const AncestryBrowser = lazy(() => import('./AncestryBrowser').then(m => ({ default: m.AncestryBrowser })));
export const HeritageBrowser = lazy(() => import('./HeritageBrowser').then(m => ({ default: m.HeritageBrowser })));
export const BackgroundBrowser = lazy(() => import('./BackgroundBrowser').then(m => ({ default: m.BackgroundBrowser })));
export const ClassBrowser = lazy(() => import('./ClassBrowser').then(m => ({ default: m.ClassBrowser })));
export const FeatBrowser = lazy(() => import('./FeatBrowser').then(m => ({ default: m.FeatBrowser })));
export const EquipmentBrowser = lazy(() => import('./EquipmentBrowser').then(m => ({ default: m.EquipmentBrowser })));
export const DeityBrowser = lazy(() => import('./DeityBrowser').then(m => ({ default: m.DeityBrowser })));
export const BuffBrowser = lazy(() => import('./BuffBrowser').then(m => ({ default: m.BuffBrowser })));
export const ConditionBrowser = lazy(() => import('./ConditionBrowser').then(m => ({ default: m.ConditionBrowser })));
export const TacticBrowser = lazy(() => import('./TacticBrowser').then(m => ({ default: m.TacticBrowser })));

// ============ Modals ============
export const AbilityBoostModal = lazy(() => import('./AbilityBoostModal').then(m => ({ default: m.AbilityBoostModal })));
export const LevelUpBoostModal = lazy(() => import('./LevelUpBoostModal').then(m => ({ default: m.LevelUpBoostModal })));
export const BackgroundBoostModal = lazy(() => import('./BackgroundBoostModal').then(m => ({ default: m.BackgroundBoostModal })));
export const SkillTrainingModal = lazy(() => import('./SkillTrainingModal').then(m => ({ default: m.SkillTrainingModal })));
export const SkillIncreaseModal = lazy(() => import('./SkillIncreaseModal').then(m => ({ default: m.SkillIncreaseModal })));
export const SkillOverlapBonusModal = lazy(() => import('./SkillOverlapBonusModal').then(m => ({ default: m.SkillOverlapBonusModal })));
export const IntBonusSkillModal = lazy(() => import('./IntBonusSkillModal').then(m => ({ default: m.IntBonusSkillModal })));
export const HeritageSpellModal = lazy(() => import('./HeritageSpellModal').then(m => ({ default: m.HeritageSpellModal })));
export const HeritageFeatModal = lazy(() => import('./HeritageFeatModal').then(m => ({ default: m.HeritageFeatModal })));
export const ZodiacSignModal = lazy(() => import('./ZodiacSignModal'));

// Class-specific modals
export const AlchemistModal = lazy(() => import('./AlchemistModal').then(m => ({ default: m.AlchemistModal })));
export const BarbarianModal = lazy(() => import('./BarbarianModal').then(m => ({ default: m.BarbarianModal })));
export const ChampionModal = lazy(() => import('./ChampionModal').then(m => ({ default: m.ChampionModal })));
export const ClericModal = lazy(() => import('./ClericModal').then(m => ({ default: m.ClericModal })));
export const FighterModal = lazy(() => import('./FighterModal').then(m => ({ default: m.FighterModal })));
export const OracleModal = lazy(() => import('./OracleModal').then(m => ({ default: m.OracleModal })));
export const RogueModal = lazy(() => import('./RogueModal').then(m => ({ default: m.RogueModal })));
export const RogueDailyModal = lazy(() => import('./RogueDailyModal').then(m => ({ default: m.RogueDailyModal })));
export const SorcererModal = lazy(() => import('./SorcererModal').then(m => ({ default: m.SorcererModal })));
export const DruidModal = lazy(() => import('./DruidModal').then(m => ({ default: m.DruidModal })));
export const KineticistModal = lazy(() => import('./KineticistModal').then(m => ({ default: m.KineticistModal })));
export const MonkModal = lazy(() => import('./MonkModal').then(m => ({ default: m.MonkModal })));
export const RangerModal = lazy(() => import('./RangerModal').then(m => ({ default: m.RangerModal })));
export const WizardModal = lazy(() => import('./WizardModal').then(m => ({ default: m.WizardModal })));
export const MagusModal = lazy(() => import('./MagusModal').then(m => ({ default: m.MagusModal })));
export const InvestigatorModal = lazy(() => import('./InvestigatorModal').then(m => ({ default: m.InvestigatorModal })));
export const SwashbucklerModal = lazy(() => import('./SwashbucklerModal').then(m => ({ default: m.SwashbucklerModal })));
export const GunslingerModal = lazy(() => import('./GunslingerModal').then(m => ({ default: m.GunslingerModal })));
export const InventorModal = lazy(() => import('./InventorModal').then(m => ({ default: m.InventorModal })));
export const PsychicModal = lazy(() => import('./PsychicModal').then(m => ({ default: m.PsychicModal })));
export const SummonerModal = lazy(() => import('./SummonerModal').then(m => ({ default: m.SummonerModal })));
export const ThaumaturgeModal = lazy(() => import('./ThaumaturgeModal').then(m => ({ default: m.ThaumaturgeModal })));
export const WitchModal = lazy(() => import('./WitchModal').then(m => ({ default: m.WitchModal })));
export const NecromancerModal = lazy(() => import('./NecromancerModal').then(m => ({ default: m.NecromancerModal })));
export const AnimistModal = lazy(() => import('./AnimistModal').then(m => ({ default: m.AnimistModal })));
export const CommanderModal = lazy(() => import('./CommanderModal').then(m => ({ default: m.CommanderModal })));
export const RunesmithModal = lazy(() => import('./RunesmithModal').then(m => ({ default: m.RunesmithModal })));
export const ExemplarModal = lazy(() => import('./ExemplarModal').then(m => ({ default: m.ExemplarModal })));
export const GuardianModal = lazy(() => import('./GuardianModal').then(m => ({ default: m.GuardianModal })));

// Archetype modals
export const DragonDiscipleModal = lazy(() => import('./DragonDiscipleModal').then(m => ({ default: m.DragonDiscipleModal })));
export const GhostModal = lazy(() => import('./GhostModal').then(m => ({ default: m.GhostModal })));
export const BeastLordModal = lazy(() => import('./BeastLordModal').then(m => ({ default: m.BeastLordModal })));
export const GunslingerArchetypeModal = lazy(() => import('./GunslingerArchetypeModal').then(m => ({ default: m.GunslingerArchetypeModal })));
export const SwashbucklerArchetypeModal = lazy(() => import('./SwashbucklerArchetypeModal').then(m => ({ default: m.SwashbucklerArchetypeModal })));
export const PsychicArchetypeModal = lazy(() => import('./PsychicArchetypeModal').then(m => ({ default: m.PsychicArchetypeModal })));
export const ThaumaturgeArchetypeModal = lazy(() => import('./ThaumaturgeArchetypeModal').then(m => ({ default: m.ThaumaturgeArchetypeModal })));
export const WerecreatureArchetypeModal = lazy(() => import('./WerecreatureArchetypeModal').then(m => ({ default: m.WerecreatureArchetypeModal })));

// Item customization modals
export const ArmorOptionsModal = lazy(() => import('./ArmorOptionsModal').then(m => ({ default: m.ArmorOptionsModal })));
export const WeaponOptionsModal = lazy(() => import('./WeaponOptionsModal').then(m => ({ default: m.WeaponOptionsModal })));
export const ShieldOptionsModal = lazy(() => import('./ShieldOptionsModal').then(m => ({ default: m.ShieldOptionsModal })));

// Utility modals
export const RestModal = lazy(() => import('./RestModal').then(m => ({ default: m.RestModal })));
export const EsotericPolymathModal = lazy(() => import('./EsotericPolymathModal').then(m => ({ default: m.EsotericPolymathModal })));
export const DeepLoreModal = lazy(() => import('./DeepLoreModal').then(m => ({ default: m.DeepLoreModal })));
export const SkillActionsModal = lazy(() => import('./SkillActionsModal').then(m => ({ default: m.SkillActionsModal })));
