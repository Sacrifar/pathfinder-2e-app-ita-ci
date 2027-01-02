/** Le selezioni che vivono solo in BarbarianModal. Stesse liste e condizioni di apertura della finestra. */
import type { Character } from '../../types';
import { DRAGON_INSTINCT_DAMAGE, ELEMENTAL_INSTINCT_DAMAGE_TYPES, getRageInstinct, getElementalEvolutionOptions, hasElementalEvolution } from '../../utils/barbarianRage';
import { GIANT_ENERGY_TYPES, RAGING_RESISTANCE_LEVEL, SUPERSTITION_TRADITION_PAIRS } from '../../utils/barbarianRagingResistance';
import { getFuryBonusFeatOptions } from '../../utils/barbarianFuryFeat';
import { addInvestigatorFormula } from '../../utils/investigatorVials';
import { FORMULA_METODOLOGIA } from './azioni';

/**
 * Le altre scelte che vivono solo nella finestra della classe: l'abilità del Pistolero (GunslingerModal) e le formule delle
 * Scienze Alchemiche (InvestigatorModal, un menu e «Aggiungi formula»). Le formule si danno con l'id dell'oggetto.
 */
export function sceltaFinestra(c: Character, campo: string, valore?: string): Character | undefined {
    if (campo === 'pistoleroSkill') {
        if (c.classSpecializationId !== 'way_pistolero' || (valore !== 'deception' && valore !== 'intimidation'))
            throw new Error('Pistolero, scelta non offerta ' + valore);
        return { ...c, pistoleroSkill: valore };
    }
    if (campo === FORMULA_METODOLOGIA) {
        const dopo = valore ? addInvestigatorFormula(c, valore) : c;
        if (dopo === c) throw new Error('Scienze Alchemiche, formula non offerta ' + valore);
        return dopo;
    }
    return sceltaIstinto(c, campo, valore);
}

export function sceltaIstinto(c: Character, campo: string, valore?: string): Character | undefined {
    const istinto = getRageInstinct(c);
    const resiste = c.level >= RAGING_RESISTANCE_LEVEL;
    const [scelta, danno] = (valore ?? '').split('/');
    const contiene = (opzioni: readonly string[]) => !!scelta && opzioni.includes(scelta);
    let valida: boolean;
    switch (campo) {
        case 'dragonType': valida = istinto === 'dragon' && contiene(Object.keys(DRAGON_INSTINCT_DAMAGE)); break;
        case 'furyFeat': valida = istinto === 'fury' && contiene(getFuryBonusFeatOptions().map(f => f.id)); break;
        case 'elementalElement': valida = istinto === 'elemental' && (ELEMENTAL_INSTINCT_DAMAGE_TYPES[scelta] ?? []).includes(danno); break;
        case 'elementalEvolution': valida = istinto === 'elemental' && hasElementalEvolution(c) && contiene(getElementalEvolutionOptions(c)); break;
        case 'giantEnergy': valida = resiste && istinto === 'giant' && contiene(GIANT_ENERGY_TYPES); break;
        case 'superstitionTraditions': valida = resiste && istinto === 'superstition' && contiene(Object.keys(SUPERSTITION_TRADITION_PAIRS)); break;
        default: return undefined;
    }
    if (!valida) throw new Error('Istinto ' + istinto + ', scelta non offerta ' + campo + ' ' + valore);
    // La modale cancella il vecchio tipo quando cambia elemento. Con un solo
    // tipo compatibile non compare il secondo menu e il tipo resta implicito.
    const tipo = danno && ELEMENTAL_INSTINCT_DAMAGE_TYPES[scelta].length > 1 ? danno : undefined;
    return { ...c, barbarianInstinctChoice: {
        ...c.barbarianInstinctChoice, [campo]: scelta, ...(danno ? { elementalDamageType: tipo } : {}),
    } };
}
