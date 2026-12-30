/**
 * Le schede su cui si confronta l'offerta di tutto il catalogo: una per ogni sottoclasse di ogni classe, non solo Ladro e Bardo. Stirpe,
 * retaggio, abilità e Dedizioni girano a rotazione, così insieme le schede toccano ogni stirpe, ogni retaggio e ogni Dedizione dei dati.
 * Metà delle abilità resta senza addestramento e metà delle caratteristiche è bassa: servono anche i casi in cui un requisito manca.
 */
import { ancestries, classes, getFeats, getHeritagesForAncestry, getVersatileHeritages, skills } from '../../data';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { AbilityName, Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { applyAncestrySelection, applyClassSelection, applyClassSpecializationSelection } from '../../utils/characterSelections';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { selectHeritage } from '../../utils/featActions';
import { isCustomId } from '../../utils/customPack';
import type { TipoPosto } from '../banco/piano';
import { aggiungi, aumenti } from './offerta';

const ATTRIBUTI: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const gira = <T>(x: readonly T[], n: number) => x.length ? [...x.slice(n % x.length), ...x.slice(0, n % x.length)] : [];
/** Il segno distintivo di una sottoclasse nei dati di prova: classe e nome */
export interface Seme { classe: (typeof classes)[number]; sottoclasse?: { id: string; name: string } }

export function semi(): Seme[] {
    return classes.filter(k => !isCustomId(k.id)).flatMap((classe): Seme[] => {
        const opzioni = getSpecializationsForClass(classe.id)[0]?.options ?? [];
        return opzioni.length ? opzioni.map(sottoclasse => ({ classe, sottoclasse })) : [{ classe }];
    });
}

function scheda({ classe, sottoclasse }: Seme, i: number, dedizioni: LoadedFeat[], talenti: LoadedFeat[]): Character {
    const stirpi = ancestries.filter(a => !isCustomId(a.id));
    const stirpe = stirpi[i % stirpi.length];
    const retaggi = [...getHeritagesForAncestry(stirpe.id), ...i % 3 ? [] : getVersatileHeritages()].filter(h => !isCustomId(h.id));
    const nomi = gira(skills.map(s => s.name.toLowerCase()), i * 5);
    let c: Character = { ...createEmptyCharacter(), name: classe.name + (sottoclasse ? ' ' + sottoclasse.name : ''), level: 20 };
    c = salva(applyAncestrySelection(c, stirpe.id));
    c = salva(applyClassSelection(c, classe.id));
    c = salva(selectHeritage(c, retaggi[Math.floor(i / 2) % retaggi.length].id));
    if (sottoclasse) c = salva(applyClassSpecializationSelection(c, sottoclasse.id));
    c = salva({ ...c, manualSkillTraining: nomi.slice(0, 8), skillIncreases: aumenti(nomi.slice(0, 8)),
        abilityBaseScores: Object.fromEntries(gira(ATTRIBUTI, i).map((a, k) => [a, k < 3 ? 14 : 10])) });
    // Due Dedizioni a scheda e, dopo ognuna, un talento del suo archetipo
    for (const [k, l] of [2, 8].entries()) {
        const d = dedizioni[(i * 2 + k) % dedizioni.length];
        if (d.name.toLowerCase() === classe.name.toLowerCase() + ' dedication') continue;
        c = aggiungi(c, d, Math.max(l, d.level)) ?? c;
        const seguito = talenti.find(f => f.level > d.level && f.level <= l + 2 && f.prerequisites.includes(d.name));
        if (seguito) c = aggiungi(c, seguito, l + 2) ?? c;
    }
    return c;
}

export function* pannello(quali: (s: Seme, i: number) => boolean = () => true): Generator<Character> {
    const talenti = getFeats().filter(f => !isCustomId(f.id) && f.category === 'class' && !f.traits.includes('mythic'));
    const dedizioni = talenti.filter(f => f.traits.includes('dedication') && !f.traits.includes('class'));
    for (const [i, seme] of semi().entries()) if (quali(seme, i)) yield scheda(seme, i, dedizioni, talenti);
}

/** I posti della progressione della classe: i livelli vengono dai dati della classe. */
export function postiDelPannello(c: Character): [TipoPosto, number][] {
    const k = classes.find(x => x.id === c.classId)!;
    return [
        ...k.classFeatLevels.map((l): [TipoPosto, number] => ['class', l]), ...k.skillFeatLevels.map((l): [TipoPosto, number] => ['skill', l]),
        ...k.generalFeatLevels.map((l): [TipoPosto, number] => ['general', l]), ...k.ancestryFeatLevels.map((l): [TipoPosto, number] => ['ancestry', l]),
    ];
}

/** La scheda quando si apre il posto di livello `l`: alzata fin lì, con quello che ha già preso più in basso o allo stesso livello */
export const primaDelPosto = (c: Character, l: number) => c.level === l ? c : salva({ ...c, level: l });
