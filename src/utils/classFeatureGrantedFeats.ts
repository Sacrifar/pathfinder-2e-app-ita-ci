/**
 * Talenti che il testo di un privilegio di classe concede (GrantItem di Foundry) e che nessun modulo dedicato scrive.
 * Elenco dichiarato, non un lettore generico delle regole: un lettore darebbe anche le concessioni che dipendono dalla divinita'
 * (Deadly Simplicity) o che l'app mostra altrove (il talento Pet del famiglio), e riscriverebbe le voci dei moduli che gia' ci
 * sono (Parare con lo Scudo di Comandante, Druido, Esemplare, Inventore, Forgiarune, Taumaturgo e Chierico Warpriest).
 * Le voci sono 'bonus' con la loro fonte, ricostruite a ogni ricalcolo con ensureGrantedFeats. Ci sono anche sopra il livello
 * del personaggio (come per il Forgiarune): non valgono finche' non ci si arriva, e abbassando il livello non si perde niente.
 * Puro: restituisce lo stesso oggetto se non cambia niente.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { getReachedClassFeatures } from './activeRules';
import { classViews } from './classFeatureOf';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from './redundantFeatCopies';

export { CLASS_FEATURE_FEAT_GRANT_PREFIX };

interface ClassFeatureFeat {
    /** nome inglese della classe */
    className: string;
    /** slug del privilegio di classe (quello di getReachedClassFeatures) */
    feature: string;
    featId: string;
    /** livello della concessione: quello del privilegio, o quello scritto nel suo testo se piu' alto */
    level: number;
    slotType: CharacterFeat['slotType'];
}

const grant = (className: string, feature: string, featId: string, slotType: CharacterFeat['slotType'], level = 1): ClassFeatureFeat =>
    ({ className, feature, featId, slotType, level });

export const CLASS_FEATURE_FEATS: readonly ClassFeatureFeat[] = [
    grant('Champion', 'shield-block', 'shield-block', 'general'),
    grant('Fighter', 'shield-block', 'shield-block', 'general'),
    grant('Guardian', 'shield-block', 'shield-block', 'general'),
    grant('Magus', 'sparkling-targe', 'shield-block', 'general'),
    grant('Magus', 'aloof-firmament', 'cat-fall', 'skill'),
    grant('Alchemist', 'alchemy', 'alchemical-crafting', 'skill'),
    grant('Thaumaturge', 'esoteric-lore', 'dubious-knowledge', 'skill'),
    grant('Guardian', 'tough-to-kill', 'diehard', 'general', 3),
    grant('Animist', 'liturgist', 'circle-of-spirits', 'class'),
    grant('Animist', 'medium', 'relinquish-control', 'class'),
    grant('Animist', 'seer', 'apparition-sense', 'class'),
    grant('Animist', 'shaman', 'spirit-familiar-animist', 'class'),
    grant('Animist', 'shaman', 'enhanced-familiar', 'class', 2),
    grant('Animist', 'shaman', 'incredible-familiar-animist', 'class', 9),
];

const MAX_LEVEL = 20;
const tagOf = (feature: string) => `${CLASS_FEATURE_FEAT_GRANT_PREFIX}${feature}`;
const TAGS = [...new Set(CLASS_FEATURE_FEATS.map(g => tagOf(g.feature)))];

/** I talenti che la classe di questo personaggio concede, a qualsiasi livello, ci sia o no la voce (la copre una copia del giocatore) */
export function getClassFeatureFeatGrants(character: Character): ClassFeatureFeat[] {
    // Dual Class: the features of both classes (getReachedClassFeatures already reaches both)
    const classNames = new Set(classViews(character).map(view => view.classId ? getClassNameById(view.classId) : undefined));
    const ofClass = CLASS_FEATURE_FEATS.filter(g => classNames.has(g.className));
    // Tutti i privilegi della classe e delle sue scelte, a qualsiasi livello (senza quelli che un archetipo di classe toglie)
    const reached = new Set(ofClass.length ? getReachedClassFeatures({ ...character, level: MAX_LEVEL }).map(f => f.slug) : []);
    return ofClass.filter(g => reached.has(g.feature));
}

export function ensureClassFeatureFeats(character: Character): Character {
    const grants = getClassFeatureFeatGrants(character);
    const feats = character.feats || []; // feats-grezzo: ensureGrantedFeats riscrive la lista completa
    let next = feats;
    for (const tag of TAGS) {
        // one entry per feat: two classes granting the same feat by the same feature (Fighter + Guardian: Shield Block) give it once
        const wanted = grants.filter((g, i) => tagOf(g.feature) === tag && grants.findIndex(o => tagOf(o.feature) === tag && o.featId === g.featId) === i).map(g => {
            const rawId = getFeatById(g.featId)?.rawId;
            return { slug: g.featId, rawIds: rawId ? [rawId] : [], level: g.level, slotType: g.slotType };
        });
        next = ensureGrantedFeats(next, tag, wanted, { variantRules: character.variantRules, feats: next });
    }
    return next === feats ? character : { ...character, feats: next };
}
