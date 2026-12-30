/**
 * Esemplare, scheda Talenti del modale e slot del piano (SF2 ex-testi): nomi localizzati, solo talenti Esemplare attivi.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById } from '../data/pf2e-loader';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { getExemplarFeats } from './exemplarSimpleFeats';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';

beforeAll(async () => { await loadContentTranslations(); });

const feat = (featId: string, level: number, source: CharacterFeat['source'] = 'class'): CharacterFeat => ({ featId, level, source });

function exemplar(level: number, feats: CharacterFeat[], classId = getClassIdByName('Exemplar')!): Character {
    return { ...createEmptyCharacter(), classId, level, feats };
}

// Scagliare verso l'Orizzonte (L2), Ikon Aggiuntivo (presa al 10), Fleet e Shield Block (generali)
const feats = [feat('hurl-at-the-horizon', 2), feat('additional-ikon', 10), feat('fleet', 3, 'general'), feat('shield-block', 3, 'general')];

describe('getExemplarFeats (scheda Talenti del modale Esemplare)', () => {
    it('L9 in italiano: nome italiano, senza il talento preso al 10 e senza i generali', () => {
        const hurl = getFeatById('hurl-at-the-horizon')!;
        expect(hurl.nameIt).toBeTruthy();
        expect(getExemplarFeats(exemplar(9, feats), 'it')).toEqual([hurl.nameIt]);
    });

    it('L10: compare anche Ikon Aggiuntivo (voce di livello 10)', () => {
        const names = getExemplarFeats(exemplar(10, feats), 'it');
        expect(names).toEqual([getFeatById('hurl-at-the-horizon')!.nameIt, getFeatById('additional-ikon')!.nameIt]);
        expect(names).toContain('Ikon Aggiuntivo');
    });

    it('in inglese i nomi dei dati, non gli slug formattati', () => {
        expect(getExemplarFeats(exemplar(10, feats), 'en')).toEqual(['Hurl at the Horizon', 'Additional Ikon']);
    });

    it('slug e _id Foundry sono lo stesso talento (nessun doppione)', () => {
        const rawId = getFeatById('hurl-at-the-horizon')!.rawId!;
        expect(getExemplarFeats(exemplar(5, [feat(rawId, 2), feat('hurl-at-the-horizon', 2)]), 'en')).toEqual(['Hurl at the Horizon']);
    });

    it('presa ripetuta a livelli diversi: due righe (talento ripetibile); stessa voce slug+_id allo stesso livello: una', () => {
        const spark = getFeatById('energized-spark')!;
        expect(spark.traits).toContain('exemplar');
        const twice = getExemplarFeats(exemplar(10, [feat('energized-spark', 1), feat('energized-spark', 8)]), 'en');
        expect(twice).toEqual([spark.name, spark.name]);
        const same = getExemplarFeats(exemplar(10, [feat('energized-spark', 8), feat(spark.rawId!, 8)]), 'en');
        expect(same).toEqual([spark.name]);
        // a livello 5 conta solo la presa del livello 1
        expect(getExemplarFeats(exemplar(5, [feat('energized-spark', 1), feat('energized-spark', 8)]), 'en')).toEqual([spark.name]);
    });

    it('stesso livello, slot diverso (di classe + concessa da Ambizione Naturale): due righe; due copie identiche: una', () => {
        const spark = getFeatById('energized-spark')!;
        const classSlot: CharacterFeat = { featId: 'energized-spark', level: 1, source: 'class', slotType: 'class' };
        const bonusSlot: CharacterFeat = { featId: 'energized-spark', level: 1, source: 'bonus', grantedBy: 'natural-ambition' };
        expect(getExemplarFeats(exemplar(5, [classSlot, bonusSlot]), 'en')).toEqual([spark.name, spark.name]);
        // stessa voce salvata due volte (slug e _id, stesso slot): una sola riga
        expect(getExemplarFeats(exemplar(5, [classSlot, { ...classSlot, featId: spark.rawId! }]), 'en')).toEqual([spark.name]);
        expect(getExemplarFeats(exemplar(5, [classSlot, { ...classSlot }]), 'en')).toEqual([spark.name]);
    });

    it('un talento ignoto ai dati o senza tratto Esemplare non compare', () => {
        expect(getExemplarFeats(exemplar(20, [feat('non-esiste', 1), feat('fleet', 1, 'general')]), 'en')).toEqual([]);
    });

    it('una classe diversa (anche con la Dedizione Esemplare) non ha l\'elenco', () => {
        const fighter = exemplar(10, [feat('exemplar-dedication', 2, 'bonus'), ...feats], getClassIdByName('Fighter')!);
        expect(getExemplarFeats(fighter, 'it')).toEqual([]);
    });

    it('builder: scendere di livello non cancella la voce, risalire la restituisce', () => {
        const c = exemplar(10, feats);
        expect(getExemplarFeats({ ...c, level: 9 }, 'en')).toHaveLength(1);
        expect(c.feats).toHaveLength(4);
        expect(getExemplarFeats({ ...c, level: 10 }, 'en')).toHaveLength(2);
    });
});

describe('slot del piano di Scagliare verso l\'Orizzonte', () => {
    it('in italiano elenca i nomi italiani degli ikon, mai quelli inglesi', () => {
        const c = recalculateCharacter(exemplar(9, [feat('hurl-at-the-horizon', 2)]));
        const labels = {
            t: (k: string) => (itDict as Record<string, string>)[k] ?? (enDict as Record<string, string>)[k] ?? k,
            language: 'it' as const,
            getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name,
        };
        const slot = getFeatPlanChoices(c, labels).find(s => s.id.endsWith('-ikon'))!;
        const options = slot.options.map(o => o.label);
        expect(options).toContain('Arco Infallibile');
        expect(options).toContain('Lama Scintillante');
        expect(options).not.toContain('Unfailing Bow');
        expect(options).not.toContain('Gleaming Blade');
    });
});
