/** Controprove isolate. Il salvataggio del copione non riceve condizioni, date né spese. */
import type { Character } from '../../types';
import { getFeatById, getSpells } from '../../data/pf2e-loader';
import { buildSpellRollData } from '../../components/desktop/spells/buildSpellRollData';
import { getRageDamageType, getRageStrikeDamage, setInstinctEmpowered, startRaging, stopRaging } from '../../utils/barbarianRage';
import { getRagingResistanceEntries, getRagingResistanceValue } from '../../utils/barbarianRagingResistance';
import { applyBloodragerCast, applyHarvestBlood, getDrainedValue, hasBloodragerRageTrait, isHarvestBloodActive } from '../../utils/bloodragerSpellFeatures';
import type { TabellaClasse } from '../atteso.schema';
import type { Risultato } from './numeri';

type Sotto = TabellaClasse['subclasses'][number];

export function elementoIra(c: Character, t: TabellaClasse, acceso: boolean) {
    const scelta = c.barbarianInstinctChoice;
    const tipi = t.choiceLists.elements?.[scelta?.elementalElement ?? ''];
    const evoluzione = c.feats.some(f => f.level <= c.level && getFeatById(f.featId)?.id === 'elemental-evolution');
    return acceso && evoluzione && scelta?.elementalEvolution || scelta?.elementalDamageType || (tipi?.length === 1 ? tipi[0] : undefined);
}

export function verificaIra(c: Character, sub: Sotto, t: TabellaClasse, r: Risultato) {
    const ira = sub.rage!;
    const l = c.level;
    const verifica = (k: string, atteso: unknown, letto: unknown) => r.verifica('ira/' + k, atteso, letto);
    const con = Math.floor((c.abilityScores.con - 10) / 2);
    const temporanei = Math.max(0, l + con);
    const prima = { ...c, hitPoints: { ...c.hitPoints, temporary: 0 } };
    const attiva = startRaging(prima);
    verifica('PF', temporanei, attiva.hitPoints.temporary);
    verifica('penalità CA', 0, attiva.activeRage?.acPenalty);
    verifica('round', 10, attiva.activeRage?.roundsRemaining);
    const fine = stopRaging(attiva);
    verifica('fine', 0, fine.hitPoints.temporary);
    verifica('attesa', l < 17 ? 10 : 2, fine.rageTempHpLock?.roundsRemaining);
    verifica('ripetizione', 0, startRaging(fine).hitPoints.temporary);
    verifica('affaticato', undefined, startRaging({ ...prima, conditions: [{ id: 'fatigued' }] }).activeRage);
    const inarrestabile = c.feats.some(f => f.level <= l && getFeatById(f.featId)?.id === 'unstoppable-juggernaut');
    verifica('resistenza', l < 9 ? 0 : Math.max(0, (inarrestabile ? 8 : 3) + con), getRagingResistanceValue(attiva));
    if (sub.slug === 'bloodrager' && l >= 2) {
        const noto = c.spellcasting?.knownSpells[0];
        verifica('Bloodrager/incantesimo', true, !!noto);
        if (noto) {
            verifica('Bloodrager/tratto fuori Ira', false, hasBloodragerRageTrait(prima, noto));
            verifica('Bloodrager/tratto in Ira', true, hasBloodragerRageTrait(attiva, noto));
            const uno = applyBloodragerCast(attiva, { id: noto });
            const due = applyBloodragerCast(uno, { id: noto });
            const primaDelPrelievo = { ...due, hitPoints: { ...due.hitPoints, temporary: 0 } };
            const dopo = applyHarvestBlood(primaDelPrelievo);
            verifica('Bloodrager/primo lancio', getDrainedValue(attiva) + 1, getDrainedValue(uno));
            verifica('Bloodrager/secondo lancio', getDrainedValue(attiva) + 2, getDrainedValue(due));
            verifica('Harvest Blood/drained', getDrainedValue(uno), getDrainedValue(dopo));
            verifica('Harvest Blood/temporanei', Math.max(0, con), dopo.hitPoints.temporary);
            verifica('Harvest Blood/bersaglio', true, isHarvestBloodActive(dopo));
        }
    }
    const scelta = c.barbarianInstinctChoice;
    const drago = t.choiceLists.dragons?.[scelta?.dragonType ?? ''];
    const soglia = l >= 15 ? 15 : l >= 7 ? 7 : 1;
    const opzionale = ['draconic rage', 'rotting rage', 'larger weapon', 'wooden rage', 'spirit rage'].includes(ira.when);
    const animale = sub.slug === 'animal-instinct';
    const arma = { isRanged: false, isThrown: false, isAgile: false, isAnimalAttack: animale };
    verifica('riposo', 0, getRageStrikeDamage(c, arma));
    for (const acceso of [false, true]) {
        const pg = setInstinctEmpowered(attiva, acceso);
        const danno = !acceso && opzionale ? 2 : (acceso && ira.againstCaster || ira.damage)[soglia];
        const pref = acceso ? 'potenziata/' : 'ordinaria/';
        verifica(pref + 'mischia', danno, getRageStrikeDamage(pg, arma));
        verifica(pref + 'agile', Math.floor(danno / 2), getRageStrikeDamage(pg, { ...arma, isAgile: true }));
        verifica(pref + 'distanza', 0, getRageStrikeDamage(pg, { ...arma, isRanged: true }));
        const elemento = elementoIra(c, t, acceso);
        const tipo = sub.slug === 'elemental-instinct' ? elemento
            : acceso && drago ? drago.damage : acceso && sub.slug === 'spirit-instinct' ? 'spirit'
                : acceso && sub.slug === 'decay-instinct' ? 'poison' : 'slashing';
        verifica(pref + 'tipo', tipo, getRageDamageType(pg, 'slashing'));
    }
}

export function verificaResistenze(c: Character, sub: Sotto, t: TabellaClasse, r: Risultato) {
    const scelta = c.barbarianInstinctChoice;
    const drago = t.choiceLists.dragons?.[scelta?.dragonType ?? ''];
    const verifica = (k: string, atteso: unknown, letto: unknown) => r.verifica('ira/' + k, atteso, letto);
    if (c.level >= 9 && (drago || sub.slug === 'elemental-instinct')) {
        const attiva = startRaging(c);
        const tipi = getRagingResistanceEntries(attiva).resistances.map(x => x.type);
        if (drago) verifica('resistenze drago', [...new Set(['piercing', drago.damage])].sort().join(), tipi.sort().join());
        else {
            const elemento = scelta?.elementalElement;
            verifica('resistenza alla fonte', true, tipi.some(t => elemento && t.includes(elemento)));
            verifica('nessuna resistenza generica per tipo', '', tipi.filter(t => !t.includes(' ')).sort().join());
        }
    }
}

/** Il costruttore di tiro riceve tre formule campione a parità di PG e di rango.
 * Si isola il tipo di lancio, indipendentemente da quali incantesimi sono nel repertorio. */
export function verificaPotenza(c: Character, base: Record<string, number>, r: Risultato) {
    const rango = Math.ceil(c.level / 2);
    const prova = (nome: string, focus = false) => {
        const spell = getSpells().find(s => s.name === nome)!;
        const { spellData } = buildSpellRollData({
            character: c, spell, castSource: 'slot', heightenedLevel: rango, variantActions: {},
            focusSpellIdSet: new Set(focus ? [spell.id] : []), language: 'en', t: k => k, getName: s => s.name,
            mainStats: { keyAbility: 'cha', keyMod: Math.floor((c.abilityScores.cha - 10) / 2), spellAttack: base.spellAttack, spellDC: base.spellDC },
            spellRequiresAttackRoll: s => s.traits.includes('attack'), bloodragerCastDrained: () => undefined,
        });
        const spunte = spellData.optionalModifiers ?? [];
        const potenza = spunte.filter(x => x.id === 'class:sorcerous-potency');
        const attesa = !focus && spell.rank > 0;
        r.verifica('potenza/' + nome, attesa ? rango + ':status' : '', potenza.map(x => x.bonus + ':' + x.bonusType).join());
        if (!spell.rank) r.verifica('sangue/trucchetto', false, spunte.some(x => /blood-magic|elemental-fury/.test(x.id)));
    };
    prova('Breathe Fire');
    prova('Heal');
    prova('Electric Arc');
    prova('Fire Ray', true);
}
