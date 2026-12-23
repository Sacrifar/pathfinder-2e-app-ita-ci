/**
 * Condividi Cacciatore, parte C2: la carta del compagno animale del Ranger (scheda «Pet») mostra cio' che il compagno ha CONTRO LA PREDA
 * cacciata: i benefici di Hunt Prey e del vantaggio del cacciatore (Animal Companion), e con Masterful Companion quelli maestri.
 * Un blocco a parte accanto alle statistiche e una riga sotto ogni attacco: mai sommati alle statistiche fisse (valgono solo contro la preda).
 * I numeri vengono da `getPetPreyView` (utils/rangerFeatEffects.ts); qui solo la resa.
 */

import React from 'react';
import type { PetAttack } from '../../types/character';
import type { PetPreyView } from '../../utils/rangerFeatEffects';
import type { PetCombatStats } from '../../utils/petStats';

type Translate = (key: string) => string;

const signed = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
const fill = (text: string, values: Record<string, string | number>): string =>
    Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), text);

/** La riga sotto un attacco: PAM di Raffica (con la variante agile se l'attacco e' agile) o dado di Precisione; undefined se il vantaggio non tocca gli attacchi */
export function petPreyAttackNote(view: PetPreyView | undefined, attack: Pick<PetAttack, 'traits'>, t: Translate): string | undefined {
    if (!view) return undefined;
    if (view.flurry) {
        const agile = (attack.traits ?? []).includes('agile');
        const f = view.flurry;
        return fill(t('pets.prey.flurry'), { second: signed(-(agile ? f.secondAgile : f.second)), third: signed(-(agile ? f.thirdAgile : f.third)) });
    }
    if (view.precision) {
        const p = view.precision;
        const extra = [p.second ? fill(t('pets.prey.precision.second'), { dice: p.second }) : '', p.third ? fill(t('pets.prey.precision.third'), { dice: p.third }) : ''].filter(Boolean).join('');
        return fill(t('pets.prey.precision'), { dice: p.first }) + extra;
    }
    return undefined;
}

interface PetPreyBlockProps {
    view: PetPreyView;
    stats: PetCombatStats;
    t: Translate;
    /** Nome localizzato di una prova (`deception` -> «Inganno») */
    skillName: (id: string) => string;
}

/** Il blocco «Contro la preda cacciata»: Individuare / Seguire Tracce, gittata, e per Astuzia Superiore le abilita' e la CA */
export const PetPreyBlock: React.FC<PetPreyBlockProps> = ({ view, stats, t, skillName }) => {
    const survival = stats.skills?.find(s => s.id === 'survival');
    const lines: string[] = [
        fill(t('pets.prey.seek'), { total: signed(stats.perception.modifier + view.seekTrack), bonus: signed(view.seekTrack) }),
        // La carta elenca solo le abilita' addestrate: Seguire Tracce ha un totale solo se il compagno ha Sopravvivenza
        survival
            ? fill(t('pets.prey.track'), { total: signed(survival.modifier + view.seekTrack), bonus: signed(view.seekTrack) })
            : fill(t('pets.prey.trackUntrained'), { bonus: signed(view.seekTrack) }),
        t('pets.prey.range'),
    ];
    if (view.outwit) {
        const skills = view.outwit.skills.map(s => `${skillName(s.id)} ${signed(s.bonus)}`).join(', ');
        // Recall Knowledge is +2 (the master +4 depends on the skill the player uses, which the card does not know): +4 only as a note, only with Masterful Companion
        lines.push(fill(t('pets.prey.outwit.skills'), { skills, rk: signed(2) }) + (view.outwit.masterful ? t('pets.prey.outwit.rkMaster') : ''));
        lines.push(fill(t('pets.prey.outwit.ac'), { total: stats.armorClass + view.outwit.ac, bonus: signed(view.outwit.ac) }));
    }
    // Masterful Companion is in the title only when a Masterful Hunter benefit really applies; with the feat but not the rank, a line says what is missing
    const masterfulApplies = !!(view.flurry?.masterful || view.outwit?.masterful || view.precision?.second);
    if (view.masterful && view.flurry && !view.flurry.masterful) lines.push(t('pets.prey.masterfulNeedsMaster'));
    return (
        <div className="pet-prey-block" style={{ background: 'var(--bg-secondary, #2a2a2a)', border: '1px solid var(--border-primary, #333)', borderRadius: '8px', padding: '12px', marginBottom: '12px', fontSize: '12px' }}>
            <div style={{ fontWeight: 'bold', color: 'var(--text-primary, #fff)', marginBottom: '4px' }}>
                {t('pets.prey.title')}{masterfulApplies ? ` — ${t('pets.prey.masterful')}` : ''}
            </div>
            <div style={{ color: 'var(--text-secondary, #888)', fontSize: '11px', marginBottom: '6px' }}>{t('pets.prey.hint')}</div>
            <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--text-secondary, #888)' }}>
                {lines.map(line => <li key={line}>{line}</li>)}
            </ul>
        </div>
    );
};
