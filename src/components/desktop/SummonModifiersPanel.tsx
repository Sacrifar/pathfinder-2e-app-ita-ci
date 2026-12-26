import { getContentNameIt } from '../../data/translations';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import {
    getAvailableSummonModifiers, getSummonModifiers, SUMMON_ELEMENTS, SUMMON_TEMP_HP_SOURCE_NAMES, setSummonPrimalElement,
    thoughtformPhysicalResistance, toggleSummonRemains, toggleSummonTempHpSource, toggleSummonThoughtform, type SummonElement,
} from '../../utils/summonModifiers';
import type { SummonPet } from '../../utils/summonedCreatures';
import { getEffectiveFeats } from '../../utils/featSlotUsage';

export interface SummonModifiersPanelProps {
    pet: SummonPet;
    /** Il personaggio che possiede la fonte: senza oggetto o talento l'interruttore non compare. */
    character: Pick<Character, 'equipment' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>;
    onChange: (update: (pet: SummonPet) => SummonPet) => void;
}

/** Interruttori manuali degli effetti che potenziano la creatura (Staff of Summoning, Handscroll, Primal Summons, Thoughtform): ognuno scrive il suo effetto e lo applica davvero. */
export function SummonModifiersPanel({ pet, character, onChange }: SummonModifiersPanelProps) {
    const { t, language } = useLanguage();
    // Talenti ATTIVI: un talento in slot archetipo con Archetipo Gratuito spento non da' l'interruttore (summonModifiers non importa featSlotUsage: ciclo)
    const available = getAvailableSummonModifiers({ ...character, feats: getEffectiveFeats(character) }, pet);
    if (!available.tempHp.length && !available.primalSummons && !available.thoughtform && !available.remains) return null;
    const state = getSummonModifiers(pet);
    const active = new Set(state.tempHpSources ?? []);
    const itName = (category: 'equipment' | 'feat', name: string) => (language === 'it' ? getContentNameIt(category, name) : undefined) ?? name;
    const primalLabel = t('summon.mod.primal.label');
    const thoughtformName = t('summon.mod.thoughtform.label');
    const element = state.primalElement ?? '';
    const resistance = thoughtformPhysicalResistance((state.baseStatblock ?? pet.data.statblock).level);

    return (
        <section className="summon-card-modifiers" aria-label={t('summon.mod.title')}>
            <h5 className="summon-card-modifiers-title">{t('summon.mod.title')}</h5>
            <p className="summon-card-rules">{t('summon.mod.hint')}</p>

            {available.tempHp.map(({ source, amount }) => {
                const id = `summon-mod-${pet.id}-${source}`;
                return (
                    <div className="summon-card-modifier" key={source}>
                        <label className="summon-card-toggle" htmlFor={id}>
                            <input id={id} type="checkbox" checked={active.has(source)} onChange={() => onChange(p => toggleSummonTempHpSource(p, source))} />
                            <span className="summon-card-toggle-name">{itName('equipment', SUMMON_TEMP_HP_SOURCE_NAMES[source])}</span>
                        </label>
                        <p className="summon-card-rules">
                            {source === 'summoning-handscroll' ? t('summon.mod.tempHp.handscroll') : t('summon.mod.tempHp.rank').replace('{n}', String(amount))}
                        </p>
                    </div>
                );
            })}

            {available.primalSummons && (
                <div className="summon-card-modifier">
                    <label className="summon-card-toggle" htmlFor={`summon-mod-${pet.id}-primal`}>
                        <span className="summon-card-toggle-name">{primalLabel}</span>
                        <select
                            id={`summon-mod-${pet.id}-primal`} className="summon-card-select" aria-label={`${primalLabel}: ${t('summon.mod.primal.element')}`}
                            value={element}
                            onChange={e => onChange(p => setSummonPrimalElement(p, (e.target.value || null) as SummonElement | null))}
                        >
                            <option value="">{t('summon.mod.primal.none')}</option>
                            {SUMMON_ELEMENTS.map(key => <option key={key} value={key}>{t(`summon.mod.primal.${key}`)}</option>)}
                        </select>
                    </label>
                    <p className="summon-card-rules">{state.primalElement ? t(`summon.mod.primal.effect.${state.primalElement}`) : t('summon.mod.primal.note')}</p>
                </div>
            )}

            {available.remains && (
                <div className="summon-card-modifier">
                    <label className="summon-card-toggle" htmlFor={`summon-mod-${pet.id}-remains`}>
                        <input id={`summon-mod-${pet.id}-remains`} type="checkbox" checked={!!state.remains} onChange={() => onChange(toggleSummonRemains)} />
                        <span className="summon-card-toggle-name">{t('summon.mod.remains.label')}</span>
                    </label>
                    <p className="summon-card-rules">{t('summon.mod.remains.effect')}</p>
                </div>
            )}

            {available.thoughtform && (
                <div className="summon-card-modifier">
                    <label className="summon-card-toggle" htmlFor={`summon-mod-${pet.id}-thoughtform`}>
                        <input
                            id={`summon-mod-${pet.id}-thoughtform`} type="checkbox" checked={!!state.thoughtform}
                            onChange={() => onChange(toggleSummonThoughtform)}
                        />
                        <span className="summon-card-toggle-name">{thoughtformName}</span>
                    </label>
                    <p className="summon-card-rules">
                        {resistance > 0
                            ? t('summon.mod.thoughtform.effect').replace('{n}', String(resistance))
                            : t('summon.mod.thoughtform.effectNoResist')}
                    </p>
                </div>
            )}
        </section>
    );
}
