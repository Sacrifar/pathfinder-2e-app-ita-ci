/**
 * Fixture QA dei promemoria che nominano l'incantesimo Heal, «Guarigione» in italiano (docs/report/fix-guarigione-creature-it.md).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getClericFeatReminders } from '../clericReminders';
import { getAvailableDruidSpellshapes } from '../druidGaps';

export const QA_SPECS_I: QaSpec[] = [
    {
        file: 'GC1-chierico-promemoria-guarigione-L16', no: 660, name: 'Chierico Guarigione QA L16', cls: 'Cleric', level: 16, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], specialization: 'doctrine_cloistered',
        note: 'Martire, Recupero eroico, Recupero difensivo, Rimediare: «Promemoria talenti» del modale Chierico nomina l\'incantesimo «Guarigione», mai «Cura»',
        feats: [{ feat: 'Martyr' }, { feat: 'Heroic Recovery' }, { feat: 'Defensive Recovery' }, { feat: 'Remediate' }],
        spells: { prepared: { 1: ['Heal'] } },
        effective: ['Martyr', 'Heroic Recovery', 'Defensive Recovery', 'Remediate'],
        check: c => { expect(getClericFeatReminders(c).map(r => r.id)).toEqual(['martyr', 'heroic-recovery', 'defensive-recovery', 'remediate']); },
    },
    {
        file: 'GC2-druido-purificante-L12', no: 661, name: 'Druido Purificante QA L12', cls: 'Druid', level: 12, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], specialization: 'Untamed Order',
        note: 'Incantesimo Purificante: armato nella barra «Plasmaggio (prossimo incantesimo)» il testo dice «Guarigione su una sola creatura vivente … Guarigione ottiene il tratto acqua»',
        feats: [{ feat: 'Purifying Spell' }],
        spells: { prepared: { 1: ['Heal'] } },
        effective: ['Purifying Spell'],
        check: c => { expect(getAvailableDruidSpellshapes(c).map(s => s.id)).toEqual(['purifying-spell']); },
    },
];
