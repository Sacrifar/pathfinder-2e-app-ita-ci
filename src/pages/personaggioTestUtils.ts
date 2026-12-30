/** Personaggi di prova costruiti con le stesse funzioni della scheda: prima la classe, poi i talenti, ogni volta con il ricalcolo. */
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { applyClassSelection } from '../utils/characterSelections';
import { prepareCharacterUpdate } from '../utils/characterUpdate';

/** Id della classe, dal nome inglese. */
export const classe = (nome: string) => {
    const id = getClassIdByName(nome);
    if (!id) throw new Error(`Classe assente: ${nome}`);
    return id;
};

/** Id dell'incantesimo, dal nome inglese. */
export const incantesimo = (nome: string) => {
    const trovato = getSpells().find(s => s.name === nome);
    if (!trovato) throw new Error(`Incantesimo assente: ${nome}`);
    return trovato.id;
};

/** Un talento scelto dal giocatore: come nell'app, `featId` e' l'id di Foundry. */
export function talento(nome: string, level: number, source: CharacterFeat['source'] = 'class'): CharacterFeat {
    const trovato = getFeats().find(f => f.name === nome);
    if (!trovato) throw new Error(`Talento assente: ${nome}`);
    return { featId: trovato.rawId || trovato.id, level, source, slotType: source } as CharacterFeat;
}

/** Un personaggio della classe data; `poi` mette gli incantesimi scelti dal giocatore. */
export function personaggio(nomeClasse: string, extra: Partial<Character> = {}, poi: (c: Character) => Character = c => c): Character {
    const nudo = {
        ...createEmptyCharacter(), id: 'pg-prova', name: 'Prova',
        abilityBaseScores: { str: 14, dex: 12, con: 12, int: 18, wis: 16, cha: 16 },
        ...extra, feats: [],
    } as Character;
    const conClasse = prepareCharacterUpdate(applyClassSelection(prepareCharacterUpdate(nudo), classe(nomeClasse)));
    // feats-grezzo: aiuto di prova, aggiunge i talenti scelti a quelli dati dalla classe
    return prepareCharacterUpdate(poi(prepareCharacterUpdate({ ...conClasse, ...extra, feats: [...conClasse.feats, ...(extra.feats ?? [])] })));
}
