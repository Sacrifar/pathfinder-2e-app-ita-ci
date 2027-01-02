import { Icon } from '../common/Icon';
import React, { useMemo, useState } from 'react';
import { ChunkSuspense } from '../common/ChunkBoundary';
import { useBackToClose } from '../../hooks/useBackToClose';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { getClassNameById } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { hasInspiredStratagem, hasPoisonSupply } from '../../utils/rogueDailyResources';
import { hasDedicationTactics } from '../../utils/commanderTactics';
import { getOracleCurseKey } from '../../utils/oracleCurseEffects';
import { hasRageControls } from '../../utils/barbarianRage';
import { getActiveSecondaryClassId, secondaryClassModalView } from '../../utils/secondaryClassView';
import { applySecondaryClassModalChange } from '../../utils/secondaryClassModalChange';
import * as Lazy from './lazyComponents';

type ModalComp = React.ComponentType<{
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (c: Character) => void;
    onOpenFormTab?: () => void;
}>;

/** `secondClass`: the modal of the Dual Class second class, opened on its view (secondaryClassModalView) */
interface Entry { key: string; label: string; labelIt: string; Component: ModalComp; secondClass?: boolean }

const CLASS_MODALS: Record<string, Entry> = {
    alchemist: { key: 'alchemist', label: 'Alchemist', labelIt: 'Alchimista', Component: Lazy.AlchemistModal },
    animist: { key: 'animist', label: 'Animist', labelIt: 'Animista', Component: Lazy.AnimistModal },
    barbarian: { key: 'barbarian', label: 'Barbarian', labelIt: 'Barbaro', Component: Lazy.BarbarianModal },
    champion: { key: 'champion', label: 'Champion', labelIt: 'Campione', Component: Lazy.ChampionModal },
    cleric: { key: 'cleric', label: 'Cleric', labelIt: 'Chierico', Component: Lazy.ClericModal },
    commander: { key: 'commander', label: 'Commander', labelIt: 'Comandante', Component: Lazy.CommanderModal },
    druid: { key: 'druid', label: 'Druid', labelIt: 'Druido', Component: Lazy.DruidModal },
    exemplar: { key: 'exemplar', label: 'Exemplar', labelIt: 'Esemplare', Component: Lazy.ExemplarModal },
    fighter: { key: 'fighter', label: 'Fighter', labelIt: 'Guerriero', Component: Lazy.FighterModal },
    guardian: { key: 'guardian', label: 'Guardian', labelIt: 'Guardiano', Component: Lazy.GuardianModal },
    gunslinger: { key: 'gunslinger', label: 'Gunslinger', labelIt: 'Tiratore', Component: Lazy.GunslingerModal },
    inventor: { key: 'inventor', label: 'Inventor', labelIt: 'Inventore', Component: Lazy.InventorModal },
    investigator: { key: 'investigator', label: 'Investigator', labelIt: 'Investigatore', Component: Lazy.InvestigatorModal },
    kineticist: { key: 'kineticist', label: 'Kineticist', labelIt: 'Cineticista', Component: Lazy.KineticistModal },
    magus: { key: 'magus', label: 'Magus', labelIt: 'Magus', Component: Lazy.MagusModal },
    monk: { key: 'monk', label: 'Monk', labelIt: 'Monaco', Component: Lazy.MonkModal },
    necromancer: { key: 'necromancer', label: 'Necromancer', labelIt: 'Necromante', Component: Lazy.NecromancerModal },
    oracle: { key: 'oracle', label: 'Oracle', labelIt: 'Oracolo', Component: Lazy.OracleModal },
    psychic: { key: 'psychic', label: 'Psychic', labelIt: 'Psichico', Component: Lazy.PsychicModal },
    ranger: { key: 'ranger', label: 'Ranger', labelIt: 'Ranger', Component: Lazy.RangerModal },
    rogue: { key: 'rogue', label: 'Rogue', labelIt: 'Canaglia', Component: Lazy.RogueModal },
    runesmith: { key: 'runesmith', label: 'Runesmith', labelIt: 'Fabbro delle Rune', Component: Lazy.RunesmithModal },
    sorcerer: { key: 'sorcerer', label: 'Sorcerer', labelIt: 'Stregone', Component: Lazy.SorcererModal },
    summoner: { key: 'summoner', label: 'Summoner', labelIt: 'Convocatore', Component: Lazy.SummonerModal },
    swashbuckler: { key: 'swashbuckler', label: 'Swashbuckler', labelIt: 'Spadaccino', Component: Lazy.SwashbucklerModal },
    thaumaturge: { key: 'thaumaturge', label: 'Thaumaturge', labelIt: 'Taumaturgo', Component: Lazy.ThaumaturgeModal },
    witch: { key: 'witch', label: 'Witch', labelIt: 'Fattucchiere', Component: Lazy.WitchModal },
    wizard: { key: 'wizard', label: 'Wizard', labelIt: 'Mago', Component: Lazy.WizardModal },
};

const ARCHETYPE_MODALS: Array<Entry & { dedication: string }> = [
    { key: 'oracle-arch', dedication: 'Oracle Dedication', label: 'Oracle Archetype', labelIt: 'Archetipo Oracolo', Component: Lazy.OracleModal },
    { key: 'gunslinger-arch', dedication: 'Gunslinger Dedication', label: 'Gunslinger Archetype', labelIt: 'Archetipo Tiratore', Component: Lazy.GunslingerArchetypeModal },
    { key: 'psychic-arch', dedication: 'Psychic Dedication', label: 'Psychic Archetype', labelIt: 'Archetipo Psichico', Component: Lazy.PsychicArchetypeModal },
    { key: 'swashbuckler-arch', dedication: 'Swashbuckler Dedication', label: 'Swashbuckler Archetype', labelIt: 'Archetipo Spadaccino', Component: Lazy.SwashbucklerArchetypeModal },
    { key: 'thaumaturge-arch', dedication: 'Thaumaturge Dedication', label: 'Thaumaturge Archetype', labelIt: 'Archetipo Taumaturgo', Component: Lazy.ThaumaturgeArchetypeModal },
    { key: 'werecreature-arch', dedication: 'Werecreature Dedication', label: 'Werecreature', labelIt: 'Mannaro', Component: Lazy.WerecreatureArchetypeModal },
    { key: 'dragon-disciple', dedication: 'Dragon Disciple Dedication', label: 'Dragon Disciple', labelIt: 'Discepolo del Drago', Component: Lazy.DragonDiscipleModal },
    { key: 'beast-lord', dedication: 'Beast Lord Dedication', label: 'Beast Lord', labelIt: 'Sovrano delle Bestie', Component: Lazy.BeastLordModal },
    { key: 'ghost', dedication: 'Ghost Dedication', label: 'Ghost', labelIt: 'Fantasma', Component: Lazy.GhostModal },
    // The Commander's own modal, in its archetype form (tactics and banner of the Dedication)
    { key: 'commander-arch', dedication: 'Commander Dedication', label: 'Commander Archetype', labelIt: 'Archetipo Comandante', Component: Lazy.CommanderModal },
];

/** Modals available for a character: class modal(s) plus archetype modals whose dedication is taken. */
export function getAvailableClassModals(character: Character): Entry[] {
    const result: Entry[] = [];
    // The second class only with Dual Class on (getActiveSecondaryClassId): its modal sees the character with the second class as its class
    const classModal = (id: string | undefined) => (id ? CLASS_MODALS[getClassNameById(id)?.toLowerCase() ?? ''] : undefined);
    const first = classModal(character.classId);
    if (first) result.push(first);
    const second = classModal(getActiveSecondaryClassId(character));
    if (second && second !== first) result.push({ ...second, secondClass: true });
    if (!result.some(m => m.key === 'barbarian') && hasRageControls(character)) result.push(CLASS_MODALS.barbarian);
    // Daily poisons (Poison Weapon, Poisoned Sticks and Stones) / Inspired Stratagem without the Rogue class: their counters live only in the Rogue modal otherwise
    if (first?.key !== 'rogue' && second?.key !== 'rogue' && (hasPoisonSupply(character) || hasInspiredStratagem(character))) {
        result.push({ key: 'rogue-daily', label: 'Daily resources', labelIt: 'Risorse giornaliere', Component: Lazy.RogueDailyModal });
    }
    // Dedizione presa in uno slot d'archetipo con Archetipo Gratuito spento, o presa sopra il livello attuale: senza effetto, quindi niente modale dell'archetipo
    const owned = new Set(getEffectiveFeats(character).map(f => f.featId));
    if (owned.size > 0) {
        const all = getFeats();
        for (const a of ARCHETYPE_MODALS) {
            if (a.key === 'oracle-arch' && (first?.key === 'oracle' || second?.key === 'oracle' || !getOracleCurseKey(character))) continue;
            // A Commander (first or second class) has the class modal
            if (a.key === 'commander-arch' && !hasDedicationTactics(character)) continue;
            const feat = all.find(f => f.name === a.dedication);
            if (feat && (owned.has(feat.id) || (feat.rawId && owned.has(feat.rawId)))) result.push(a);
        }
    }
    return result;
}

interface Props {
    character: Character;
    isOpen: boolean;
    onClose: () => void;
    onCharacterUpdate: (c: Character) => void;
    /** Takes the sheet to the Form tab (the Druid modal's «Open the Form tab» button) */
    onOpenFormTab?: () => void;
}

export const ClassModalHost: React.FC<Props> = ({ character, isOpen, onClose, onCharacterUpdate, onOpenFormTab }) => {
    const { language } = useLanguage();
    const available = useMemo(() => getAvailableClassModals(character), [character]);
    const [chosen, setChosen] = useState<string | null>(null);

    const close = () => { setChosen(null); onClose(); };
    const active = available.length === 1 ? available[0] : available.find(e => e.key === chosen);
    useBackToClose(isOpen && !active, close);

    if (!isOpen) return null;
    const label = (e: Entry) => (language === 'it' ? e.labelIt : e.label);

    if (!active) {
        return (
            <div className="modal-overlay" onClick={close}>
                <div className="selection-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
                    <div className="modal-header">
                        <h2>{language === 'it' ? 'Meccaniche di classe' : 'Class mechanics'}</h2>
                        <button className="modal-close" onClick={close} aria-label={language === 'it' ? 'Chiudi' : 'Close'}><Icon name="close" /></button>
                    </div>
                    <div className="modal-content">
                        {available.length === 0 ? (
                            <p>{language === 'it' ? 'Nessuna meccanica speciale per questa classe.' : 'No special mechanics for this class.'}</p>
                        ) : available.map(e => (
                            <button key={e.key} className="btn-primary" style={{ display: 'block', width: '100%', marginBottom: 8 }} onClick={() => setChosen(e.key)}>
                                {label(e)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    const Modal = active.Component;
    // Dual Class: the second class's modal works on the character seen with the second class as its class; its changes come back
    const secondView = active.secondClass ?secondaryClassModalView(character) : undefined;
    return (
        // A class modal whose lazy chunk is gone (old build after a deploy): the global notice says it, the sheet stays (lotto H9c)
        <ChunkSuspense fallback={null} resetKey={active.key}>
            <div className={CLASS_MODALS[active.key] ? 'class-modal-host' : undefined}>
                <Modal
                    isOpen
                    onClose={close}
                    character={secondView ?? character}
                    onCharacterUpdate={c => onCharacterUpdate(recalculateCharacter(secondView ? applySecondaryClassModalChange(character, c) : c))}
                    onOpenFormTab={onOpenFormTab}
                />
            </div>
        </ChunkSuspense>
    );
};

export default ClassModalHost;
