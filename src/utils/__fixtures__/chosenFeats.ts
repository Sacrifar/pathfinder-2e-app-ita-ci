/**
 * Per i test: le voci dei talenti senza quelle che la classe concede da sola (Blocco con lo Scudo del Guerriero, Tenace del
 * Custode...). Serve ai test che vogliono controllare le voci scelte dal giocatore o concesse da un talento.
 */
import type { CharacterFeat } from '../../types/character';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from '../classFeatureGrantedFeats';

export const chosenFeats = <T extends CharacterFeat>(feats: readonly T[]): T[] =>
    feats.filter(f => !f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX));
