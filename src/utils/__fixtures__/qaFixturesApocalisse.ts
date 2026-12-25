/**
 * Schede QA della cavalcatura del Cavaliere dell'Apocalisse (docs/report/fix-apocalypse-rider.md). I numeri sono calcolati dalle regole del
 * compagno animale (Player Core), non copiati dall'uscita dell'app. Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { createAnimalCompanion } from '../../data/pets';
import { chooseCompanionType, chooseIncredibleAdvancement, resolveCompanion, updateClassCompanion } from '../animalCompanion';
import { calculateCompanionStats, type AnimalCompanionPet } from '../petStats';

const pet = (id: string, name: string, type: string, level = 16) => ({ ...createAnimalCompanion(name, type, level), id });

export const QA_SPECS_APOCALISSE: QaSpec[] = [
    {
        file: 'AR1-guerriero-cavalcatura-apocalisse-L16', no: 801, name: 'QA Cavalcatura Apocalisse L16', cls: 'Fighter', level: 16, freeArchetype: true,
        feats: [{ feat: 'Apocalypse Rider Dedication', level: 12 }, { feat: 'Behold, a Pale Horse', level: 14 }, { feat: 'Night Terror', level: 16 }],
        patch: { pets: [pet('qa-ar1-cavallo', 'Pallido', 'horse'), pet('qa-ar1-lupo', 'Fenrir', 'wolf')] },
        effective: ['Apocalypse Rider Dedication', 'Behold, a Pale Horse', 'Night Terror'],
        note: 'Cavallo (cavalcatura: agile, 1 specializzazione, vola) e lupo (senza la capacità Cavalcatura: resta giovane)',
        check: c => {
            const [horse, wolf] = c.pets as AnimalCompanionPet[];
            const stats = calculateCompanionStats(horse, c)!;
            expect([stats.stage, stats.size, stats.armorClass, stats.hitPoints.current, stats.hitPoints.max]).toEqual(['nimble', 'large', 33, 168, 168]);
            expect([stats.attacks[0].attackBonus, stats.attacks[0].damage]).toEqual([23, '2d6+7']);
            expect(stats.speed).toEqual({ land: 40, fly: 40 });
            expect([calculateCompanionStats(wolf, c)!.stage, calculateCompanionStats(wolf, c)!.armorClass]).toEqual(['young', 31]);
        },
    },
    {
        file: 'AR2-campione-destriero-apocalisse-L12', no: 802, name: 'QA Destriero Apocalisse L12', cls: 'Champion', level: 12, freeArchetype: true,
        feats: [{ feat: 'Faithful Steed', level: 1 }, { feat: 'Apocalypse Rider Dedication', level: 12 }],
        patch: c => chooseCompanionType(c, 'champion', 'horse'),
        effective: ['Faithful Steed', 'Apocalypse Rider Dedication'],
        note: 'Destriero del Campione con la sola dedizione: maturo finché non si sceglie agile o selvaggio',
        check: c => {
            const steed = resolveCompanion(c, 'champion')!;
            expect([steed.combat.stage, steed.combat.armorClass, steed.hitPoints.max, steed.needsIncredibleChoice]).toEqual(['mature', 27, 116, true]);
        },
    },
    {
        file: 'AR3-guerriero-terrore-notturno-L18', no: 803, name: 'QA Terrore Notturno L18', cls: 'Fighter', level: 18, freeArchetype: true,
        feats: [{ feat: 'Apocalypse Rider Dedication', level: 12 }, { feat: 'Night Terror', level: 16 }, { feat: 'Soul Vessel Mount', level: 18 }],
        patch: { pets: [pet('qa-ar3-cavallo', 'Pallido', 'horse', 18), pet('qa-ar3-lupo', 'Fenrir', 'wolf', 18)] },
        effective: ['Apocalypse Rider Dedication', 'Night Terror', 'Soul Vessel Mount'],
        note: 'Cavallo con volo di Terrore Notturno (interruttore del buio, «Consuma l’anima»); il lupo non è la cavalcatura: niente di tutto questo',
        check: c => {
            const [horse] = c.pets as AnimalCompanionPet[];
            expect(calculateCompanionStats(horse, c)!.speed).toEqual({ land: 40, fly: 40 });
            expect(calculateCompanionStats(horse, c)!.nightTerrorManeuver).toBeFalsy();
        },
    },
    {
        file: 'AR4-campione-destriero-auspicale-L18', no: 804, name: 'QA Destriero Auspicale L18', cls: 'Champion', level: 18, freeArchetype: true,
        feats: [
            { feat: 'Faithful Steed', level: 1 }, { feat: 'Imposing Destrier', level: 10 }, { feat: 'Apocalypse Rider Dedication', level: 12 },
            { feat: 'Night Terror', level: 16 }, { feat: 'Auspicious Mount', level: 18 },
        ],
        patch: c => {
            const typed = { ...c, ...chooseCompanionType(c, 'champion', 'horse') };
            const nimble = { ...typed, ...chooseIncredibleAdvancement(typed, 'champion', 'nimble') };
            return updateClassCompanion(nimble, 'champion', { specializations: ['auspice'] });
        },
        effective: ['Faithful Steed', 'Apocalypse Rider Dedication', 'Auspicious Mount', 'Night Terror'],
        note: 'Destriero che vola già (auspicale): i due interruttori di Terrore Notturno, buio e Manovrare in Volo',
        check: c => {
            const steed = resolveCompanion(c, 'champion')!;
            expect(steed.combat.speed.fly).toBe(steed.combat.speed.land);
            expect(steed.combat.nightTerrorManeuver).toBe(true);
        },
    },
    classMount('AR5-ranger-rovina-immortale-L20', 805, 'QA Rovina Immortale L20', 'Ranger', 'ranger', 'Animal Companion (Ranger)'),
    classMount('AR6-druido-rovina-immortale-L20', 806, 'QA Druido Cavalcatura L20', 'Druid', 'druid', 'Animal Companion'),
];

/** Cavallo del compagno di classe, agile, con Rubare la Morte, Terrore Notturno e Rovina Immortale: le finestre di classe */
function classMount(file: string, no: number, name: string, cls: string, source: 'ranger' | 'druid', companionFeat: string): QaSpec {
    const feats = ['Apocalypse Rider Dedication', 'Steal Death', 'Night Terror', 'Immortal Ruin'];
    return {
        file, no, name, cls, level: 20, freeArchetype: true,
        feats: [{ feat: companionFeat, level: 1 }, { feat: feats[0], level: 12 }, { feat: feats[1], level: 16 }, { feat: feats[2], level: 18 }, { feat: feats[3], level: 20 }],
        patch: c => {
            const typed = { ...c, ...chooseCompanionType(c, source, 'horse') };
            return chooseIncredibleAdvancement(typed, source, 'nimble');
        },
        effective: [companionFeat, ...feats],
        note: 'Cavalcatura di classe: menu «Energie daimoniche», interruttore del buio, Rubare la Morte e tratti di Rovina Immortale nella finestra di classe e sulla carta',
        check: c => {
            const mount = resolveCompanion(c, source)!;
            // Livello 20, agile: PF 8 + (6 + Cos 4) x 20; Zoccolo 2d6+7
            expect([mount.combat.stage, mount.hitPoints.current, mount.hitPoints.max, mount.combat.attacks[0].damage]).toEqual(['nimble', 208, 208, '2d6+7']);
            expect(mount.combat.speed).toEqual({ land: 40, fly: 40 });
        },
    };
}
