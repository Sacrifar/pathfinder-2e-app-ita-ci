import type { Character } from '../../types';
import { getFeatById, getFeats, skills } from '../../data';
import { COMPANION_SPECIALIZATIONS } from '../../data/pets';
import { languageSlug } from '../../data/languages';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { getSkillTrainingPicks } from '../../utils/skillTrainingSlots';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { postoExtra } from '../strati/proprieta';
import { nuoviIncantesimi, slotPreparati } from '../strati/scelte';
import { senzaVolatili } from '../strati/volatili';
import { FORMULA_METODOLOGIA, type Azione } from './azioni';
import type { RispostaPiano } from './sessione';

// Il confronto di salva è in sola lettura. Nessun dato viene applicato alla pagina.
type Gesto =
    | { a: 'nuovo'; nome: string }
    | { a: 'stirpe' | 'background' | 'classe' | 'retaggio' | 'abilità'; nome: string; id: string }
    | { a: 'talento retaggio'; nome: string; id: string }
    | { a: 'talento'; posto: string; nome: string; id: string }
    | { a: 'concessione'; nome: string; id: string; copia: number }
    | { a: 'specializzazione' | 'scelta' | 'sostituzioni'; id: string; valore: string }
    | { a: 'aumenti iniziali'; fonti: Record<string, string[]> }
    | { a: 'aumenti' | 'intelligenza'; nomi: string[] }
    | { a: 'addestramento'; ids: string[] }
    | { a: 'lingue'; indice: number; id: string }
    | { a: 'repertorio' | 'livello' }
    | { a: 'salva'; atteso: ReturnType<typeof senzaVolatili> }
    | { a: 'incantesimo' | 'firma'; id: string; nome: string; rango: number }
    | { a: 'ramo'; valore: string }
    | { a: 'maestria'; magie: string[] }
    | { a: 'specialità'; nome: string }
    | { a: 'racket'; id: string; valore: string }
    | { a: 'divinità'; nome: string }
    | { a: 'santità'; valore: string }
    | { a: 'preparato'; id: string; nome: string; rango: number; indice?: number }
    | { a: 'istinto' | 'finestra'; campo: string; valore: string }
    | { a: 'abilità extra'; indice: number; valore: string }
    | { a: 'scelta classe'; id: string; valore: string }
    | { a: 'compagno'; tipo: string; nome: string }
    | { a: 'formula'; id: string; nome: string; indice: number; alchemica: boolean };

export type ComandoBrowser = Gesto & { livello: number };

function idAbilita(nome: string) {
    // getIncreasableSkills usa il nome minuscolo come ID delle Sapienze.
    return skills.find(s => s.name === nome)?.id ?? nome.toLowerCase();
}

function talento(nome: string) {
    const feat = getFeats().find(f => f.name === nome);
    if (!feat) throw new Error('Talento assente ' + nome);
    return { nome, id: feat.id };
}

function magia(id: string) {
    const inc = getSpellByStoredId(id);
    if (!inc) throw new Error('Incantesimo assente ' + id);
    return { nome: inc.name, rango: inc.rank, id: inc.id };
}

export function comandiBrowser(azione: Azione, prima: Character | undefined, pg: Character, caselle: RispostaPiano[]): ComandoBrowser[] {
    const { livello } = azione;
    const gesti: ComandoBrowser[] = [];
    const fai = (gesto: Gesto) => gesti.push({ ...gesto, livello });
    // L'indice è quello della casella nel piano, non il posto nella lista salvata (che tiene anche le lingue oggi automatiche)
    const lingue = () => {
        const caselleDi = (c: Character) => getLanguageChoices(c).languageSlots;
        const vecchie = prima ? caselleDi(prima) : [];
        caselleDi(pg).forEach((nome, indice) => {
            if (nome && vecchie[indice] !== nome) fai({ a: 'lingue', indice, id: languageSlug(nome) });
        });
    };
    function impara() {
        const { selettore, piano } = nuoviIncantesimi(prima!, pg);
        if (selettore.length) fai({ a: 'repertorio' });
        for (const id of selettore) fai({ a: 'incantesimo', ...magia(id) });
        for (const [rango, valore] of piano) fai({ a: 'scelta', id: 'deep-lore-' + rango, valore });
    }
    switch (azione.a) {
        case 'nuovo':
            fai({ a: 'nuovo', nome: azione.nome });
            break;
        case 'stirpe': case 'background': case 'classe': case 'retaggio': {
            const id = { stirpe: pg.ancestryId, background: pg.backgroundId, classe: pg.classId, retaggio: pg.heritageId }[azione.a];
            if (!id) throw new Error('ID assente per ' + azione.a + ': ' + azione.nome);
            fai({ a: azione.a, nome: azione.nome, id });
            break;
        }
        case 'salva':
            fai({ a: 'salva', atteso: senzaVolatili(pg) });
            break;
        case 'livello':
            fai({ a: azione.a });
            break;
        case 'aumenti':
            gesti.push(azione);
            break;
        case 'concessione':
            fai({ a: 'concessione', ...talento(azione.nome), copia: azione.copia });
            break;
        case 'talento retaggio':
            fai({ a: 'talento retaggio', ...talento(azione.nome) });
            break;
        case 'talento':
            // Sessione verifica anche il posto occupato dalla dedizione obbligatoria.
            if (prima === pg) fai({ a: 'concessione', ...talento(azione.nome), copia: 0 });
            else fai({ a: 'talento', ...talento(azione.nome), posto: azione.posto });
            break;
        case 'specializzazione':
            if (typeof pg.classSpecializationId !== 'string') throw new Error('Specializzazione singola attesa');
            fai({ a: 'specializzazione', id: 'classSpecialization', valore: pg.classSpecializationId });
            break;
        case 'aumenti iniziali':
            fai({ a: 'aumenti iniziali', fonti: { ancestry: azione.stirpe, background: azione.background, class: [azione.chiave], free: azione.liberi } });
            break;
        case 'addestramento':
            // Solo le scelte che la finestra mostra: quelle date gratis da un'altra fonte restano salvate ma lì sono fisse
            fai({ a: 'addestramento', ids: getSkillTrainingPicks(pg).map(idAbilita) });
            break;
        case 'abilità': {
            const nome = pg.skillIncreases[livello];
            fai({ a: 'abilità', nome, id: idAbilita(nome) });
            break;
        }
        case 'abilità extra': {
            const indice = postoExtra(livello);
            fai({ a: 'abilità extra', indice, valore: pg.swashbucklerStylishTricks![indice] });
            break;
        }
        case 'intelligenza':
            if (pg.intBonusSkills[livello]?.length) fai({ a: 'intelligenza', nomi: pg.intBonusSkills[livello] });
            break;
        case 'lingue': lingue(); break;
        case 'incantesimo': case 'repertorio': impara(); break;
        case 'divinità': fai({ a: 'divinità', nome: pg.deityId! }); break;
        case 'santità': fai({ a: 'santità', valore: azione.valore }); break;
        case 'privilegio':
            if (azione.valore && ['elementalElement', 'elementalEvolution', 'furyFeat', 'dragonType', 'giantEnergy', 'superstitionTraditions'].includes(azione.casella)) {
                fai({ a: 'istinto', campo: azione.casella, valore: azione.valore });
                break;
            }
            if (azione.casella === 'pistoleroSkill' || azione.casella === FORMULA_METODOLOGIA) {
                fai({ a: 'finestra', campo: azione.casella, valore: azione.valore ?? caselle[0].valore });
                break;
            }
            for (const c of caselle) fai({ a: 'scelta', ...c });
            break;
        case 'scelta classe': fai({ a: 'scelta classe', id: azione.tipo, valore: azione.valore }); break;
        case 'preparati': {
            impara();
            // Gli slot si riempiono in ordine: ogni gesto apre il primo ancora vuoto del suo rango
            for (const { rango, id, indice } of slotPreparati(prima!, pg, 'gesti')) {
                fai({ a: 'preparato', ...magia(id), rango, ...(!rango && { indice }) });
            }
            break;
        }
        case 'firma':
            for (const id of pg.spellcasting?.signatureSpells ?? []) {
                if (!prima?.spellcasting?.signatureSpells?.includes(id)) fai({ a: 'firma', ...magia(id) });
            }
            break;
        case 'origine':
            for (const c of caselle) fai({ a: 'scelta', ...c });
            break;
        case 'sostituzioni':
            for (const c of caselle) fai({ a: 'sostituzioni', ...c });
            break;
        case 'scelta': {
            const { flag, fonte } = azione.scelta;
            if (caselle.length) for (const c of caselle) fai({ a: 'scelta', ...c });
            else if (flag === 'branch' && pg.wizardRootedBranch) fai({ a: 'ramo', valore: pg.wizardRootedBranch });
            else if (fonte === 'Spell Mastery') {
                const magie = pg.feats.find(f => getFeatById(f.featId)?.name === fonte)?.choices;
                if (magie?.length !== 4 || magie.some(x => !getSpellByStoredId(x)?.rank) || new Set(magie.map(x => getSpellByStoredId(x)?.rank)).size !== 4)
                    throw new Error('Spell Mastery senza quattro ranghi distinti');
                fai({ a: 'maestria', magie });
            } else if (fonte === 'Specialized Companion (Ranger)') {
                const id = pg.rangerCompanion?.specializations?.find(x => !prima?.rangerCompanion?.specializations?.includes(x));
                if (!id) throw new Error('Specializzazione del compagno mancante');
                fai({ a: 'specialità', nome: COMPANION_SPECIALIZATIONS[id].ability.name });
            } else if (flag === 'mastermind') fai({ a: 'racket', id: flag, valore: pg.mastermindSkill! });
            else if (flag === 'eldritchTrickster') fai({ a: 'racket', id: flag, valore: pg.eldritchTricksterArchetype! });
            else if (flag === 'deity') fai({ a: 'divinità', nome: pg.deityId! });
            else if (flag === 'companionType') {
                const pet = pg.pets!.find(p => !prima!.pets?.some(x => x.id === p.id));
                if (!pet || !('companionType' in pet.data)) throw new Error('Compagno mancante');
                fai({ a: 'compagno', tipo: pet.data.companionType, nome: pet.name });
            } else if (flag === 'testo:lingua') lingue();
            else if (flag.startsWith('testo:formula')) {
                const formule = pg.formulas!.filter(id => !prima!.formulas?.includes(id));
                const catalogo = getCraftingFormulaItems();
                formule.forEach((id, indice) => fai({ a: 'formula', id, nome: catalogo.find(f => f.id === id)!.name,
                    indice, alchemica: fonte === 'Alchemical Crafting' }));
            } else if (flag === 'testo:incantesimo' && fonte.endsWith(' Dedication')) impara();
            else if (fonte !== 'Assurance' || azione.scelta.stessaDi !== 'Quah Bond|testo:abilita') {
                throw new Error('Scelta senza comando ' + fonte + '/' + flag);
            }
            break;
        }
        // Contratto K5: i copioni del piano non spendono nulla, il browser non ha un gesto corrispondente.
        // Contratto K7: lo stesso vale per l'equipaggiamento.
        case 'spendi':
        case 'equipaggia': throw new Error('Azione senza gesto nel browser ' + azione.a);
        default: throw new Error('Azione sconosciuta ' + JSON.stringify(azione satisfies never));
    }
    return gesti;
}
