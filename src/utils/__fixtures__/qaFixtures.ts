/** Registro delle specifiche delle fixture QA (una lista per sessione della lista QA). */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaFeat } from './qaFixtureBuilder';
import { chooseCompanionType } from '../animalCompanion';
import { QA_SPECS_A } from './qaFixturesA';
import { QA_SPECS_B } from './qaFixturesB';
import { QA_SPECS_C } from './qaFixturesC';
import { QA_SPECS_D } from './qaFixturesD';
import { QA_SPECS_E } from './qaFixturesE';
import { QA_SPECS_F } from './qaFixturesF';
import { QA_SPECS_G } from './qaFixturesG';
import { QA_SPECS_H } from './qaFixturesH';
import { QA_SPECS_I } from './qaFixturesI';
import { QA_SPECS_J } from './qaFixturesJ';
import { QA_SPECS_O3S1 } from './qaFixturesO3S1';
import { QA_SPECS_O3S2 } from './qaFixturesO3S2';
import { QA_SPECS_O3S3 } from './qaFixturesO3S3';
import { QA_SPECS_O3S4 } from './qaFixturesO3S4';
import { QA_SPECS_O3S5 } from './qaFixturesO3S5';
import { QA_SPECS_O3S6 } from './qaFixturesO3S6';
import { QA_SPECS_DC } from './qaFixturesDC';
import { QA_SPECS_SACRED } from './qaFixturesSacred';
import { QA_SPECS_SACRED_FORM } from './qaFixturesSacredForm';
import { QA_SPECS_EVOCATORE } from './qaFixturesEvocatore';
import { QA_SPECS_RIANIMATORE } from './qaFixturesRianimatore';
import { QA_SPECS_STREGA } from './qaFixturesStrega';
import { QA_SPECS_ARCHETIPI_FOCUS } from './qaFixturesArchetipiFocus';
import { QA_SPECS_FL } from './qaFixturesFL';
import { QA_SPECS_TOMO } from './qaFixturesTomo';
import { QA_SPECS_OGGETTI_FORME } from './qaFixturesOggettiForme';
import { QA_SPECS_OGGETTI_ALTRI } from './qaFixturesOggettiAltri';
import { QA_SPECS_OGGETTI_CONSUMABILI } from './qaFixturesOggettiConsumabili';
import { QA_SPECS_FORME_TALENTI } from './qaFixturesFormeTalenti';
import { QA_SPECS_INNATI3 } from './qaFixturesInnati3';
import { QA_SPECS_INNATI4 } from './qaFixturesInnati4';
import { QA_SPECS_INNATI5 } from './qaFixturesInnati5';
import { QA_SPECS_INNATI6 } from './qaFixturesInnati6';
import { QA_SPECS_INNATI7 } from './qaFixturesInnati7';
import { QA_SPECS_INNATI8 } from './qaFixturesInnati8';
import { QA_SPECS_SCUDI } from './qaFixturesScudi';
import { QA_SPECS_APOCALISSE } from './qaFixturesApocalisse';
import { QA_SPECS_DURATE } from './qaFixturesDurate';
import { QA_SPECS_DEDIZIONI } from './qaFixturesDedizioni';

/** Le sei liste O3S* sono le fixture delle ricette QA dell'ondata 3 (docs/report/ricette-qa-ondata3.md) */
const O3_SPECS: QaSpec[] = [...QA_SPECS_O3S1, ...QA_SPECS_O3S2, ...QA_SPECS_O3S3, ...QA_SPECS_O3S4, ...QA_SPECS_O3S5, ...QA_SPECS_O3S6];

const BASE_SPECS: QaSpec[] = [...QA_SPECS_A, ...QA_SPECS_B, ...QA_SPECS_C, ...QA_SPECS_D, ...QA_SPECS_E, ...QA_SPECS_F, ...O3_SPECS, ...QA_SPECS_G, ...QA_SPECS_H, ...QA_SPECS_I, ...QA_SPECS_J, ...QA_SPECS_DC, ...QA_SPECS_SACRED, ...QA_SPECS_SACRED_FORM, ...QA_SPECS_EVOCATORE, ...QA_SPECS_RIANIMATORE, ...QA_SPECS_STREGA, ...QA_SPECS_ARCHETIPI_FOCUS, ...QA_SPECS_FL, ...QA_SPECS_TOMO, ...QA_SPECS_OGGETTI_FORME, ...QA_SPECS_OGGETTI_ALTRI, ...QA_SPECS_FORME_TALENTI, ...QA_SPECS_INNATI3, ...QA_SPECS_INNATI4, ...QA_SPECS_INNATI5, ...QA_SPECS_INNATI6, ...QA_SPECS_INNATI7, ...QA_SPECS_INNATI8, ...QA_SPECS_SCUDI, ...QA_SPECS_APOCALISSE, ...QA_SPECS_OGGETTI_CONSUMABILI, ...QA_SPECS_DURATE, ...QA_SPECS_DEDIZIONI];

/**
 * N-09: per ogni `QID-xx` (talenti salvati con l'`_id` Foundry) la copia con lo SLUG: stessa scheda, stessi talenti, cosi' la sessione QA puo'
 * confrontare le due schede aperte fianco a fianco (ID-01…ID-04, 05-08, 07-05). Id numerico = originale + 100, nome del file con suffisso `-slug`.
 */
const QID_SLUG_PAIRS: QaSpec[] = BASE_SPECS.filter(s => s.file.startsWith('QID-')).map(s => ({
    ...s,
    file: `${s.file}-slug`,
    no: s.no + 100,
    name: s.name.replace('_id', 'slug'),
    note: `${s.note ?? ''} COPIA CON SLUG di ${s.file}: stessa scheda con featId = slug, per il confronto (N-09)`.trim(),
    feats: (s.feats ?? []).map(f => ({ ...f, idForm: 'slug' as const })),
    check: c => {
        for (const f of s.feats ?? []) expect(c.feats.map(x => x.featId), `${f.feat} come slug`).toContain(qaFeat(f.feat).id);
        // il controllo ORIGINALE resta: lo si esegue sulla stessa scheda con gli slug dei talenti dichiarati riscritti come `_id`
        const declared = new Map((s.feats ?? []).map(f => [qaFeat(f.feat).id, qaFeat(f.feat).rawId]));
        s.check?.({ ...c, feats: c.feats.map(x => (declared.has(x.featId) ? { ...x, featId: declared.get(x.featId) || x.featId } : x)) } as typeof c);
    },
}));

export const QA_SPECS: QaSpec[] = [...BASE_SPECS, ...QID_SLUG_PAIRS,
    {
        file: 'commander-thaumaturge/B2090-arma-L20', no: 987, name: 'Arma e pergamene QA', cls: 'Thaumaturge', level: 20, classKey: 'cha',
        specialization: 'Weapon',
        feats: ['Scroll Thaumaturgy', 'Scroll Esoterica', 'Elaborate Scroll Esoterica', 'Grand Scroll Esoterica'].map(feat => ({ feat })),
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Dagger', kind: 'weapon' },
            { name: 'Bastard Sword', kind: 'weapon' }, { name: 'Greatsword', kind: 'weapon' }],
        patch: { activeToggles: ['implement-held'], thaumaturgeImplements: { implements: ['amulet', 'bell'], adeptImplements: ['weapon', 'bell'] } },
    },
    {
        file: 'commander-thaumaturge/B2092-aure-L20', no: 988, name: 'Regalia e Lanterna QA', cls: 'Thaumaturge', level: 20, classKey: 'cha',
        specialization: 'Regalia',
        patch: { activeToggles: ['implement-held'], thaumaturgeImplements: { implements: ['lantern', 'wand'], adeptImplements: ['lantern', 'regalia'] } },
    },
    {
        file: 'commander-thaumaturge/B2093-stendardo-L20', no: 989, name: 'Stendardo e Inganno QA', cls: 'Commander', level: 20, classKey: 'int',
        feats: ["Commander's Companion", 'Deceptive Tactics', 'Plant Banner', 'Battle-Tested Companion', 'Rallying Banner', 'Glorious Banner'].map(feat => ({ feat })),
        patch: c => chooseCompanionType(c, 'commander', 'horse'),
    },
];
