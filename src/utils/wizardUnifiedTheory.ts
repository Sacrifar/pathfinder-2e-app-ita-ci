/**
 * Scuola della Teoria Magica Unificata (School of Unified Magical Theory): oltre a Drain Bonded Item per rango
 * (wizardBond) concede, a livello 1, un talento di mago di 1o livello extra e un incantesimo di 1o rango extra
 * nello spellbook. Entrambi sono scelte libere del giocatore, esposte nel piano (featurePlanChoices).
 */
import type { Character, CharacterFeat } from '../types/character';
import type { LoadedFeat, LoadedSpell } from '../data/pf2e-loader';
import { getFeatById, getFeats, getSpells } from '../data/pf2e-loader';
import { planGrantedFeatRemoval } from './grantOwnership';
import { isWizardClass } from './wizardBond';
import { getCharacterArcaneSchool } from './wizardArcaneSchool';
import { addSpellToSpellbook } from './wizardSpellbook';

/** Foundry _id della scuola: marca i talenti concessi (CharacterFeat.grantedBy). */
export const UMT_SCHOOL_ID = 'xYYhJtGhFSWNifcO';
const UMT_SCHOOL_NAME = 'School of Unified Magical Theory';

export function hasUnifiedMagicalTheory(character: Character): boolean {
    return isWizardClass(character) && getCharacterArcaneSchool(character)?.name === UMT_SCHOOL_NAME;
}

const featKey = (f: LoadedFeat) => f.rawId || f.id;

/** Talenti di mago di 1o livello (non rari) tra cui scegliere. */
export function getUmtFeatOptions(): LoadedFeat[] {
    return getFeats().filter(f => f.category === 'class' && f.level <= 1 && f.rarity === 'common' && f.traits.includes('wizard'));
}

/** Incantesimi arcani di 1o rango (non focus, non rituali, non rari) tra cui scegliere. */
export function getUmtSpellOptions(): LoadedSpell[] {
    return getSpells().filter(s => s.rank === 1 && !s.isRitual && s.rarity === 'common' && s.traditions.includes('arcane')
        && !s.traits.includes('focus') && !s.traits.includes('cantrip'));
}

export function getUmtFeatEntry(character: Character): CharacterFeat | undefined {
    // feats-grezzo: scelta salvata dalla scuola (voce concessa, grantedBy non e' un talento: mai inattiva); il modale la legge per mostrarla
    return (character.feats || []).find(f => f.grantedBy === UMT_SCHOOL_ID);
}

/** Sostituisce (o con undefined rimuove) il talento extra della scuola. */
export function setUmtFeat(character: Character, featId: string | undefined): Character {
    const previous = getUmtFeatEntry(character);
    if (previous && featId && (getFeatById(previous.featId)?.id ?? previous.featId) === (getFeatById(featId)?.id ?? featId)) return character;
    // feats-grezzo: il piano di rimozione conserva le concessioni condivise (Familiar → Pet).
    const rest = previous ? planGrantedFeatRemoval(character, [previous]).feats : character.feats || [];
    if (!featId) return { ...character, feats: rest };
    const entry: CharacterFeat = { featId, level: 1, source: 'bonus', slotType: 'class', grantedBy: UMT_SCHOOL_ID, planChoiceId: 'wizard-umt-feat' };
    return { ...character, feats: [...rest, entry] };
}

/** Sostituisce (o con undefined rimuove) l'incantesimo extra, tenendo lo spellbook allineato. */
export function setUmtSpell(character: Character, spellId: string | undefined): Character {
    let c = character;
    const previous = c.wizardUmtSpell;
    // A previous choice can coincide with a learned spell. Remove only the school's own entry.
    const book = character.wizardSpellbook;
    if (book && previous && previous !== spellId) {
        c = { ...c, wizardSpellbook: { ...book, spells: book.spells.filter(e => e.schoolGrantId !== UMT_SCHOOL_ID) } };
    }
    if (!spellId) { const { wizardUmtSpell: _s, ...rest } = c; return rest as Character; }
    return { ...addSpellToSpellbook(c, spellId, 1, 'feat', UMT_SCHOOL_ID), wizardUmtSpell: spellId };
}

/** Cambio scuola: le scelte della Teoria Magica Unificata non valgono piu'. */
export function clearUmtExtras(character: Character): Character {
    return setUmtSpell(setUmtFeat(character, undefined), undefined);
}

export { featKey as umtFeatKey };
