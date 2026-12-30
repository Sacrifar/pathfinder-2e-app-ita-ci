import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { animalisticBrutality, BRUTALITY_TRAITS, chooseAnimalisticBrutality } from '../../utils/barbarianAnimalInstinct';
import { localizeTrait } from '../../utils/traitLabel';

export function AnimalisticBrutalityChoice({ character, onCharacterUpdate }: {
    character: Character;
    onCharacterUpdate: (c: Character) => void;
}) {
    const { language, t } = useLanguage();
    const trait = animalisticBrutality(character);
    if (trait === undefined) return null;
    return (
        <div className="rage-hp-lock">
            <label>
                {t('barbarian.brutality')}{' '}
                <select value={trait} disabled={!!trait}
                    onChange={event => onCharacterUpdate(chooseAnimalisticBrutality(character, event.target.value))}>
                    <option value="" disabled>{t('barbarian.brutalityPick')}</option>
                    {BRUTALITY_TRAITS.map(key => <option key={key} value={key}>{localizeTrait(key, language, t)}</option>)}
                </select>
            </label>
        </div>
    );
}
