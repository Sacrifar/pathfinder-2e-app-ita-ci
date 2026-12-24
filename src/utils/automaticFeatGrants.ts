/**
 * Che cosa l'eredita', il background e la classe danno da soli a questo personaggio, e a che livello. Si chiede alle regole,
 * non alle voci salvate: quando il giocatore ha preso lui lo stesso talento al livello della concessione, la sua copia la copre
 * e la voce dell'origine non c'e'. Serve all'avviso del piano; non scrive niente.
 */
import type { Character } from '../types/character';
import { getBackgrounds, getFeatById } from '../data/pf2e-loader';
import { backgroundItemFeatIds } from './backgroundItemFeats';
import { getBackgroundSkillFeatSlug } from './backgroundSkillFeat';
import { getClassFeatureFeatGrants } from './classFeatureGrantedFeats';
import { getBackgroundGrantedFeatIds, getHeritageGrantedFeatIds } from './originGrants';

export interface AutomaticFeatGrant {
    /** slug del talento */
    featId: string;
    level: number;
    from: 'heritage' | 'background' | 'class';
}

export function getAutomaticFeatGrants(character: Character): AutomaticFeatGrant[] {
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    const skillFeat = getBackgroundSkillFeatSlug(background, character.backgroundSkillChoice);
    // Il background da' i suoi talenti per tre strade: quelli fissi, quello dell'abilita' scelta e quelli delle sue regole
    const ofBackground = background
        ? [...backgroundItemFeatIds(background), ...(skillFeat ? [skillFeat] : []), ...getBackgroundGrantedFeatIds(character)]
        : [];
    const at = (from: AutomaticFeatGrant['from'], featId: string, level = 1) =>
        ({ featId: getFeatById(featId)?.id ?? featId, level, from });
    return [
        ...getHeritageGrantedFeatIds(character).map(id => at('heritage', id)),
        ...ofBackground.map(id => at('background', id)),
        ...getClassFeatureFeatGrants(character).map(g => at('class', g.featId, g.level)),
    ];
}
