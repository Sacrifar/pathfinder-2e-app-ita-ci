// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import type { Character, CharacterFeat } from '../../types';
import { getFeatById, getSpells, getWeapons } from '../../data';
import { en } from '../../i18n/en';
import { getStrikeRows } from '../../utils/printStrikes';
import { getWeaponOptionalModifiers } from '../../utils/weaponOptionalModifiers';
import { AQUATIC_COMBAT_EFFECT_ID } from '../../utils/rangeToggles';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getSuggestedEffects } from '../../utils/effectSuggestions';
import { withWeaponOptions } from '../../utils/weaponChoiceEffects';
import { equipaggia } from '../contratti/equipaggia';
import { getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { getClassIdByName } from '../../data/classMetadata';
import { getDeities } from '../../data/deities';
import { createEmptyCharacter } from '../../types/character';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import * as comandiTalenti from '../../utils/featActions';
import * as concessioni from '../../utils/grantOwnership';
import * as lettura from '../../utils/__reference__/readSheet';
import * as stampaMagia from '../../utils/printSpells';
import * as paginaMagica from '../../utils/printSpellPage';
import type { SpellPageLine } from '../../utils/printSpellPage';
import { hasSurpriseAttack } from '../../utils/initiativeSkill';
import type { Copione } from '../banco/azioni';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { CLASSI_ATTESE, caricaAtteso, caricaEccezioni, confrontaEccezioni, type ClasseAttesa as Classe, type Eccezione } from '../atteso.schema';
import { copione } from '../banco/azioni';
import { pianifica } from '../banco/piano';
import { personaggiDelBanco, tabellaDelPG } from '../banco/classi';
import { inventario } from '../banco/inventario';
import { NonOfferta, Sessione } from '../banco/sessione';
import { perPersonaggio } from '../parte';
import { catena } from '../contratti/rimozione';
import { progresso } from '../progresso';
import {
    abilitaDivina, bonusEclettico, chiaveMagica, concessioniPerse, conteggioPagina, daScelta, danni, deltaDi,
    gradiAbilita, riservaAbilita, verificaConcesso, verificaConoscenza, verificaDistintivi, verificaPugno,
    richiediLivelli, verificaFormule, slug, applicaDelta, confrontaLivello, confrontaTalenti, parte, Risultato, verificaDelta, voceDi,
    misura, verificaRepertorioStampato,
} from './numeri';
import { righeMagie } from './paginaMagie';
import { attesiDi } from './origine';
import { confrontaSituazioni, spuntePerScheda } from './situazioni';
import * as opzioni from '../../utils/situationalEffects';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(() => pulisci());
afterEach(() => pulisci());
afterAll(async () => {
    await dom.teardown(globalThis);
    vi.resetModules();
});

it('divide il piano concatenato senza perdere né ripetere indici', () => {
    expect(parte([0, 1, 2, 3, 4], 1, 2)).toEqual([1, 3]);
    expect(() => parte([], 2, 2)).toThrow();
    expect(() => parte([], 0, 0)).toThrow();
});

it('distingue uno scarto numerico da una voce senza atteso', () => {
    const r = new Risultato();
    r.verifica('PF', 10, 11);
    r.verifica('CA', 15, 15);
    r.manca('condizione');
    expect(r.confronti).toBe(2);
    expect(r.rossi).toHaveLength(1);
    expect(r.mancanti).toEqual(['condizione']);
});

it('il delta vuoto scopre una variazione e una riga aggiunta o perduta', () => {
    const r = new Risultato();
    verificaDelta('copia', { ac: 10, speed: 25 }, { ac: 11, cantrips: 2 }, new Set(), r);
    expect(r.rossi).toEqual(['copia/ac (10 → 11)', 'copia/speed (25 → 0)', 'copia/cantrips (0 → 2)']);
});

it('distingue tetto, minimo di competenza e rango del singolo slot', () => {
    const r = new Risultato();
    const base = { focusPoints: 3, 'proficiency:light': 2, 'spellSlots:9': 3 };
    const { previsto } = applicaDelta('copia', base, [
        { stat: 'focusPoints', cap: 3, value: '+1' },
        { stat: 'proficiency:light', value: '1' },
        { stat: 'spellSlots', rank: 10, value: '+1' },
    ], r);
    expect(previsto).toEqual({ ...base, 'spellSlots:10': 1 });
    expect(r.mancanti).toEqual([]);
});

it('24 rileva anche una riga di valore zero', () => {
    const r = new Risultato();
    verificaDelta('copia', { 'attack:pugno': 0 }, {}, new Set(), r);
    expect(r.rossi).toHaveLength(1);
});

it('30 rifiuta una parte vuota anche con indici validi', () => {
    expect(() => parte(Array.from({ length: 55 }), 55, 56)).toThrow();
});

function scoperti(atteso: ReturnType<typeof caricaAtteso>, nomi: string[]) {
    const piano = new Set(nomi.map(slug));
    return [...atteso.talenti.values()].filter(v => !piano.has(v.slug) && !piano.has(slug(getFeatById(v.id)?.name ?? v.slug)));
}

it('25 identifica le voci senza copione nel piano completo', () => {
    const atteso = caricaAtteso();
    const nomi = personaggiDelBanco().flatMap(({ pg }) => [...pg.posti.map(x => x.talento), ...pg.concessi.map(x => x.talento), ...pg.alternativeFinali ?? []]);
    const registro = caricaEccezioni().filter(e => e.controllo === 'numeri' && e.voce.startsWith('piano/'));
    expect(scoperti(atteso, nomi).map(x => 'piano/' + x.slug).sort()).toEqual(registro.map(e => e.voce).sort());
    // Chiudere la lacuna appena l'app espone il gesto. Il controllo non accetta una voce scomparsa.
    const archetipi = getClassArchetypeDedications();
    for (const nome of ['Elemental Magic', 'Wellspring Magic']) {
        const voce = archetipi.find(x => x.featureName === nome);
        expect(voce?.selectable, nome).toBe(false);
        expect(registro.map(e => e.voce), nome).toContain('piano/' + voce!.dedicationId);
    }
    const senzaMago = nomi.filter(n => n !== 'Wizard Dedication');
    expect(scoperti(atteso, senzaMago).some(x => x.slug === 'wizard-dedication')).toBe(true);
    for (const [nome, id] of [['Battle Harbinger Dedication', 'battle-harbinger-dedication'], ['Twin Parry', 'twin-parry'],
        ['Toughness', 'toughness'], ['Reactive Strike', 'reactive-strike']]) {
        expect(scoperti(atteso, nomi).some(x => x.slug === id), nome).toBe(false);
        expect(scoperti(atteso, nomi.filter(n => n !== nome)).some(x => x.slug === id), nome).toBe(true);
    }
});

it('32 rileva il cambio di caratteristica a parità di operatori', () => {
    const { comune } = caricaAtteso();
    const r = new Risultato();
    verificaFormule(comune, r);
    expect(r.rossi).toEqual([]);
    comune.formulas.fortitude.formula = comune.formulas.fortitude.formula.replace('conMod', 'wisMod');
    verificaFormule(comune, r);
    expect(r.rossi).toHaveLength(1);
});

function eseguiTutti<T extends { pg: { id: string } }>(scelti: T[], esegui: (x: T) => void, rifiuto: (x: T, e: NonOfferta) => void) {
    return perPersonaggio(scelti, x => x.pg.id, x => {
        try {
            esegui(x);
        } catch (e) {
            if (!(e instanceof NonOfferta)) throw e;
            rifiuto(x, e);
        }
    });
}

function gestisciRifiuto(
    eccezioni: Eccezione[],
    errori: string[],
    finito: Record<'numeri' | 'situazioni', ReturnType<typeof progresso>>,
    stampa: (testo: string) => void = testo => process.stdout.write(testo),
) {
    return ({ classe, pg }: { classe: Classe; pg: { id: string } }, e: NonOfferta) => {
        stampa(e.message + '\n');
        const { nonDichiarati } = confrontaEccezioni(eccezioni, 'sessione', classe, [e.rilievo]);
        errori.push(...nonDichiarati);
        finito.numeri(pg.id, nonDichiarati.length);
        finito.situazioni(pg.id, nonDichiarati.length);
    };
}

// Le prove negative iniettano un risultato difettoso nel confronto di produzione.
function guasto(n: number, prova: (r: Risultato) => void) {
    const r = new Risultato();
    prova(r);
    expect(r.scarti()).toHaveLength(n);
}

it('1 Deep Lore perde il nono e il decimo rango', () => guasto(2, r => {
    const t = caricaAtteso();
    for (const lv of [18, 19]) {
        const stato = t.classi.bard.levels[lv - 1].state;
        const delta = deltaDi(t.talenti.get('deep-lore')!, stato, r);
        const { previsto } = applicaDelta('copia', {}, delta, r);
        expect(Object.values(previsto)).toEqual(Array(lv === 18 ? 9 : 10).fill(1));
        verificaDelta('copia', previsto, { ...previsto, ['repertoire:' + (lv === 18 ? 9 : 10)]: 0 }, new Set(), r);
    }
}));

it('2 Faceless Trickster mette entrambi gli incantesimi al primo rango', () => guasto(2, r => {
    const t = caricaAtteso();
    const delta = deltaDi(t.talenti.get('faceless-trickster')!, t.classi.bard.levels[7].state, r);
    const { previsto } = applicaDelta('copia', { 'repertoire:1': 4, 'repertoire:2': 3 }, delta, r);
    expect(previsto).toEqual({ 'repertoire:1': 5, 'repertoire:2': 4 });
    verificaDelta('copia', previsto, { 'repertoire:1': 6, 'repertoire:2': 3 }, new Set(), r);
}));

it('3 Eclectic Skill non aumenta Atletica senza addestramento', () => guasto(1, r => {
    const voci = [caricaAtteso().talenti.get('eclectic-skill')!];
    expect(bonusEclettico(8, 1, voci)).toBe(0);
    r.verifica('athletics', bonusEclettico(8, 0, voci), 0);
}));

it('4 Maestro perde Lingering Composition senza il suo punto', () => guasto(1, r => {
    const t = caricaAtteso();
    const v = t.talenti.get('multifarious-muse')!;
    const f: CharacterFeat = { featId: 'lingering-composition', level: 2, source: 'bonus', grantedBy: v.id };
    expect(concessioniPerse([f], [f], v)).toEqual([]);
    const delta = concessioniPerse([f], [], v).flatMap(x => voceDi(x, t)!.delta);
    const { previsto } = applicaDelta('copia', { focusPoints: 1 }, delta, r);
    r.verifica('focus', previsto.focusPoints, 1);
}));

it('5 la Dedizione del Mago usa Carisma nel blocco principale', () => guasto(1, r => {
    const t = caricaAtteso();
    chiaveMagica(t.classi.rogue, [t.talenti.get('wizard-dedication')!], 'dex', 'cha', r, 'class');
}));

it('6 aumento di Occultismo salvato ma ignorato', () => guasto(1, r => {
    const g = gradiAbilita({ level: 7, intBonusSkills: {}, skillIncreases: { 7: 'Occultism' } },
        [{ a: 'abilità', nome: 'occultism', livello: 7, grado: 'master', riservate: [] }],
        ['occultism'], caricaAtteso().classi.bard, r);
    r.verifica('occultism', g.occultism, 2);
}));

it('7 Vendicatore senza posto sostitutivo', () => guasto(1, r => {
    riservaAbilita(['stealth'], ['stealth'], 3, ['arcana', 'society', 'crafting'], r);
}));

it('8 Sapienze Bardiche rimangono addestrate', () => guasto(1, r => {
    verificaConoscenza({ occultism: 4, 'bardic-lore': 1 }, 1, r, 'bardic-lore');
}));

it('9 Ultimate Polymath non riconosciuto con dieci scelte normali', () => guasto(2, r => {
    verificaDistintivi(true, { all: false, active: Array(10).fill('id') }, 10, [{}], r, 'incantesimi distintivi');
}));

function esempio(classe: 'Rogue' | 'Bard', sub: string, dati: Partial<Character>) {
    const atteso = caricaAtteso();
    const t = classe === 'Rogue' ? atteso.classi.rogue : atteso.classi.bard;
    const inv = inventario(classe);
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, ...dati });
    const azioni: Copione = [
        { a: 'specializzazione', livello: 1, nome: sub },
        { a: 'aumenti iniziali', livello: 1, chiave: classe === 'Rogue' ? 'dex' : 'cha', stirpe: ['int'], background: ['int'], liberi: [] },
    ];
    const misura = (r: Risultato, pg = c) => confrontaLivello(pg, azioni, t, atteso, r, inv);
    return { c, azioni, t, atteso, inv, misura };
}

it('5b Psichico con chiave di classe Des e solo Int sufficiente per qualificarsi', () => guasto(1, r => {
    const t = caricaAtteso();
    chiaveMagica(t.classi.rogue, [t.talenti.get('psychic-dedication')!], 'dex', 'cha', r, 'class', { int: 2, cha: 0 });
    expect(r.rossi).toEqual(['class (int → cha)']);
}));

it('nuovo 1 la sola Dedizione dell’Evocatore non richiede un blocco magico', () => {
    const t = caricaAtteso();
    const r = new Risultato();
    expect(chiaveMagica(t.classi.rogue, [t.talenti.get('summoner-dedication')!], 'dex', undefined, r, 'class')).toBeUndefined();
    expect(r.rossi).toEqual([]);
});

it('togliere la Dedizione dell’Evocatore sposta l’aumento di classe da Carisma a Destrezza', () => {
    const { c, t, atteso, inv } = esempio('Rogue', 'Eldritch Trickster', {
        classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'summoner',
        abilityBoosts: { ancestry: ['cha'], background: [], class: 'cha', free: ['cha'], levelUp: {} },
    });
    const azioni: Copione = [
        { a: 'aumenti iniziali', livello: 1, chiave: 'cha', stirpe: ['cha'], background: [], liberi: ['cha'] },
    ];
    const r = new Risultato();
    confrontaTalenti(c, azioni, t, atteso, r, inv);
    expect(r.talenti).toContain('summoner-dedication');
    expect(lettura.readSheet(c).spell).toMatchObject({ ability: 'cha', attack: 6, dc: 16 });
    expect(r.scarti()).toEqual([]);
});

it('Robustezza vale il livello del PG solo quando si perde l’ultima copia', () => {
    for (const [classe, sub] of [['Rogue', 'Thief'], ['Bard', 'Maestro']] as const) {
        const { c, azioni, t, atteso, inv } = esempio(classe, sub, { level: 3, feats: [
            { featId: 'toughness', level: 3, source: 'general', slotType: 'general' },
        ] });
        const misura = (pg: Character) => {
            const r = new Risultato();
            confrontaTalenti(pg, azioni, t, atteso, r, inv);
            expect(r.talenti).toContain('toughness');
            return r.scarti();
        };
        expect(misura(c)).toEqual([]);
        const altra = prepareCharacterUpdate({ ...c, feats: [...c.feats,
            { featId: getFeatById('toughness')!.rawId!, level: 1, source: 'bonus', grantedBy: 'general-training' }] });
        expect(misura(altra)).toEqual([]);
        atteso.talenti.get('toughness')!.delta[0].value = '+1';
        expect(misura(c).join()).toContain('/maxHP');
    }
});

it('misura Twin Feint anche con Natural Ambition ancora sulla scheda', () => {
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 1, feats: [
        { featId: 'natural-ambition', level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { naturalAmbition: 'twin-feint' } },
        { featId: 'twin-feint', level: 1, source: 'bonus', slotType: 'ancestry', grantedBy: 'natural-ambition' },
    ] });
    const r = new Risultato();
    const confronti = vi.spyOn(r, 'verifica');
    confrontaTalenti(c, azioni, t, atteso, r, inv);
    expect(r.scarti()).toEqual([]);
    expect(r.talenti).toEqual(['twin-feint']);
    expect(confronti).toHaveBeenCalledWith('talento/twin-feint@1/1/maxHP', c.hitPoints.max, c.hitPoints.max);
});

it('misura Twin Feint preso a mano anche se Natural Ambition lo ridà dopo Rimuovi', () => {
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 1, feats: [
        { featId: 'natural-ambition', level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { naturalAmbition: 'twin-feint' } },
        { featId: getFeatById('twin-feint')!.rawId!, level: 1, source: 'class', slotType: 'class' },
    ] });
    const r = new Risultato();
    const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
    const confronti = vi.spyOn(r, 'verifica');
    try {
        confrontaTalenti(c, azioni, t, atteso, r, inv);
        expect(rimuovi).toHaveBeenCalledTimes(1);
        expect(rimuovi.mock.results[0].value?.feats).toContainEqual(expect.objectContaining({ grantedBy: 'natural-ambition' }));
        expect(r.scarti()).toEqual([]);
        expect(r.talenti).toEqual(['twin-feint']);
        expect(confronti).toHaveBeenCalledWith('talento/twin-feint@1/1/maxHP', c.hitPoints.max, c.hitPoints.max);
    } finally { rimuovi.mockRestore(); }
});

it('non nasconde un Rimuovi rifiutato o che toglie una copia di troppo', () => {
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 1, feats: [
        { featId: 'twin-feint', level: 1, source: 'class', slotType: 'class' },
        { featId: 'twin-feint', level: 2, source: 'class', slotType: 'class' },
    ] });
    const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
    try {
        for (const esito of [null, { ...c, feats: [] }]) {
            rimuovi.mockReturnValueOnce(esito);
            const r = new Risultato();
            confrontaTalenti(c, azioni, t, atteso, r, inv);
            expect(r.scarti()).toEqual(['talento/twin-feint@1/0/copie (1 → ' + (esito ? 0 : null) + ')']);
            expect(r.talenti).toEqual([]);
        }
    } finally { rimuovi.mockRestore(); }
});

it('non nasconde un Rimuovi che lascia sulla scheda la copia scelta o che la rimpiazza con un’altra a mano', () => {
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 1, feats: [
        { featId: 'natural-ambition', level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { naturalAmbition: 'twin-feint' } },
        { featId: 'twin-feint', level: 1, source: 'class', slotType: 'class' },
        { featId: 'twin-feint', level: 2, source: 'class', slotType: 'class' },
    ] });
    const [fonte, scelta, altra] = c.feats;
    const ridata: CharacterFeat = { featId: 'twin-feint', level: 1, source: 'bonus', slotType: 'ancestry', grantedBy: 'natural-ambition' };
    const aMano: CharacterFeat = { ...scelta, level: 3 };
    const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
    try {
        for (const [caso, esito, copie] of [
            ['la stessa scheda', c, '1 → 2'],
            ['una scheda nuova con le stesse voci', { ...c, feats: c.feats.map(f => ({ ...f })) }, '1 → 2'],
            ['tolta la copia sbagliata, che la fonte ridà', { ...c, feats: [fonte, scelta, ridata] }, '1 → 2'],
            ['la copia scelta resta e la fonte ne dà un’altra', { ...c, feats: [...c.feats, ridata] }, '1 → 3'],
            ['la copia scelta torna a mano', { ...c, feats: [fonte, altra, aMano] }, '1 → 2'],
            ['la fonte ne ridà due', { ...c, feats: [fonte, altra, ridata, { ...ridata }] }, '1 → 3'],
        ] as const) {
            rimuovi.mockReturnValueOnce(esito as Character);
            const r = new Risultato();
            confrontaTalenti(c, azioni, t, atteso, r, inv);
            expect.soft(r.scarti(), caso).toEqual(['talento/twin-feint@1/1/copie (' + copie + ')']);
            expect.soft(r.talenti, caso).toEqual([]);
        }
        // La copia scelta è sparita e la sola rimasta in più è della fonte: qui si isola
        rimuovi.mockReturnValueOnce({ ...c, feats: [fonte, altra, ridata] });
        const r = new Risultato();
        confrontaTalenti(c, azioni, t, atteso, r, inv);
        expect(r.scarti()).toEqual([]);
        expect(r.talenti).toEqual(['twin-feint']);
    } finally { rimuovi.mockRestore(); }
});

it('non scusa un Rimuovi che ridà la voce senza la sua fonte, nel posto sbagliato o con un altro danno alla scheda', () => {
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 1, feats: [
        { featId: 'natural-ambition', level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { naturalAmbition: 'twin-feint' } },
        { featId: 'twin-feint', level: 1, source: 'class', slotType: 'class' },
        { featId: 'toughness', level: 1, source: 'general', slotType: 'general' },
    ] });
    const [fonte, , altro] = c.feats;
    const ridata: CharacterFeat = { featId: 'twin-feint', level: 1, source: 'bonus', slotType: 'ancestry', grantedBy: 'natural-ambition' };
    const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
    const misurato = (esito: Partial<Character>) => {
        rimuovi.mockReturnValueOnce({ ...c, ...esito });
        const r = new Risultato();
        confrontaTalenti(c, azioni, t, atteso, r, inv);
        return { scarti: r.scarti().filter(x => x.startsWith('talento/twin-feint@')), talenti: r.talenti.filter(x => x === 'twin-feint') };
    };
    try {
        for (const [caso, esito] of [
            ['la fonte sparisce e la voce resta orfana', { feats: [ridata, altro] }],
            ['la fonte non esiste', { feats: [fonte, altro, { ...ridata, grantedBy: 'non-esiste' }] }],
            ['un bonus senza fonte', { feats: [fonte, altro, { ...ridata, grantedBy: undefined }] }],
            ['ridata al 20°', { feats: [fonte, altro, { ...ridata, level: 20 }] }],
            ['sparisce anche Robustezza', { feats: [fonte, ridata] }],
            ['il PG passa al 3°', { feats: [fonte, altro, ridata], level: 3 }],
            ['la fonte è sulla scheda ma non dà quella voce', { feats: [fonte, altro, { ...ridata, slotType: 'general', grantedBy: 'toughness' }] }],
            ['ridata in un posto di classe', { feats: [fonte, altro, { ...ridata, slotType: 'class' }] }],
            ['cambia la risposta della fonte', { feats: [{ ...fonte, choiceMap: { naturalAmbition: 'nimble-dodge' } }, altro, ridata] }],
            ['ridata con una risposta mai data', { feats: [fonte, altro, { ...ridata, choices: ['x'] }] }],
            ['compare un figlio mai avuto', { feats: [fonte, altro, ridata, { ...ridata, featId: 'nimble-dodge', grantedBy: 'twin-feint' }] }],
            ['cambiano i punti ferita correnti', { feats: [fonte, altro, ridata], hitPoints: { ...c.hitPoints, current: c.hitPoints.current - 1 } }],
            ['cambia il nome del PG', { feats: [fonte, altro, ridata], name: 'un altro' }],
        ] as Array<[string, Partial<Character>]>) {
            expect.soft(misurato(esito), caso).toEqual({ scarti: ['talento/twin-feint@1/1/copie (0 → 1)'], talenti: [] });
        }
        // Senza la voce ridata il ramo non serve: il danno si vede nei numeri
        expect(misurato({ feats: [fonte] }).scarti).toEqual([expect.stringMatching(/^talento\/twin-feint@1\/1\/maxHP /)]);
        // L'ordine delle voci non conta
        expect(misurato({ feats: [ridata, altro, fonte] })).toEqual({ scarti: [], talenti: ['twin-feint'] });
    } finally { rimuovi.mockRestore(); }
});

it('tolta la copia a mano, non scusa un Rimuovi che perde, sposta o cambia la figlia della copia concessa accanto', () => {
    const fonte = "advanced-muse's-whispers";
    const voce = "enigma's-knowledge";
    const vero = comandiTalenti.removeFeat;
    const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
    const figlia = (f: CharacterFeat) => f.featId === 'automatic-knowledge' && !!f.grantedBy;
    const cambia = (dati: Partial<CharacterFeat>) => (f: CharacterFeat) => figlia(f) ? { ...f, ...dati } : f;
    // Oggi l'app non chiede l'abilità di Automatic Knowledge: la risposta è finta, e in `choices` varrebbe come addestramento
    const risposta = { choiceMap: { skill: 'arcana' } };
    const altra: CharacterFeat = { featId: 'automatic-knowledge', level: 6, source: 'class', slotType: 'skill', choiceMap: { skill: 'nature' } };
    const rosso = ['altra copia intatta (true → false)'];
    try {
        for (const [caso, data, guasta, scarti, altre = []] of [
            ['senza risposta', {}, f => f, []],
            ['intatta', risposta, f => f, []],
            ['intatta, con un’altra copia a mano', risposta, f => f, [], [altra]],
            ['persa', risposta, f => figlia(f) ? [] : f, rosso],
            ['persa, con un’altra copia a mano', risposta, f => figlia(f) ? [] : f, rosso, [altra]],
            ['spostata', risposta, cambia({ level: 1 }), rosso],
            ['senza più la risposta', risposta, cambia({ choiceMap: {} }), rosso],
            ['nel posto della copia tolta', risposta, cambia({ slotType: 'general' }), rosso],
            ['col segno Custom', risposta, cambia({ customSlot: true }), rosso],
            ['con una casella inventata', risposta, cambia({ planChoiceId: 'x' }), rosso],
            ['passata a un’altra fonte', risposta, cambia({ grantedBy: 'bard-dedication' }), rosso],
        ] as Array<[string, Partial<CharacterFeat>, (f: CharacterFeat) => CharacterFeat | CharacterFeat[], string[], CharacterFeat[]?]>) {
            const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 12, feats: [
                { featId: 'bard-dedication', level: 2, source: 'class', slotType: 'class', choiceMap: { dedicationMuse: 'enigma' } },
                { featId: fonte, level: 12, source: 'class', slotType: 'class', choiceMap: { advancedMusesWhispers: voce } },
                { featId: voce, level: 12, source: 'general', slotType: 'general' },
                { featId: 'automatic-knowledge', level: 12, source: 'bonus', slotType: 'general', grantedBy: voce, ...data },
                ...altre,
            ] });
            // La voce che concede talenti sta sulla scheda due volte: presa a mano e data dalla fonte, ciascuna con la sua figlia
            expect(c.feats.filter(f => f.featId === voce).map(f => f.grantedBy), caso).toEqual([undefined, fonte]);
            rimuovi.mockImplementation((...x) => {
                const esito = vero(...x)!;
                expect(esito.feats.filter(f => f.featId === voce || figlia(f)).map(f => f.grantedBy), caso).toEqual([fonte, voce]);
                return { ...esito, feats: esito.feats.flatMap(guasta) };
            });
            const r = new Risultato();
            confrontaTalenti(c, azioni, t, atteso, r, inv);
            expect.soft(r.scarti().map(x => x.split('/').pop()), caso).toEqual(scarti);
            expect.soft(r.talenti.filter(x => atteso.talenti.get(x)?.id === getFeatById(voce)!.rawId), caso).toHaveLength(2);
        }
    } finally { rimuovi.mockRestore(); }
});

it('tolta la copia a mano, vede l’errore dell’app nel raccogliere le figlie di una copia', () => {
    const fonte = "advanced-muse's-whispers";
    const voce = "enigma's-knowledge";
    const { c: nata, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 12, feats: [
        { featId: 'bard-dedication', level: 2, source: 'class', slotType: 'class', choiceMap: { dedicationMuse: 'enigma' } },
        { featId: fonte, level: 12, source: 'class', slotType: 'class', choiceMap: { advancedMusesWhispers: voce } },
        { featId: voce, level: 12, source: 'general', slotType: 'general' },
        { featId: 'automatic-knowledge', level: 12, source: 'bonus', slotType: 'general', grantedBy: voce },
    ] });
    // Ogni copia ha la sua Automatic Knowledge, con una risposta diversa
    const suaFiglia = (c: Character, f: CharacterFeat) => f.featId === 'automatic-knowledge' && (catena(c, f)[1].grantedBy ? 'nature' : 'arcana');
    const c = prepareCharacterUpdate({ ...nata, feats: nata.feats.map(f => {
        const skill = suaFiglia(nata, f);
        return skill ? { ...f, choiceMap: { skill } } : f;
    }) });
    expect(c.feats.filter(f => f.featId === 'automatic-knowledge').map(f => [suaFiglia(c, f), f.choiceMap?.skill]).sort())
        .toEqual([['arcana', 'arcana'], ['nature', 'nature']]);

    const { collectGrantedFeats } = concessioni;
    type Raccolta = (feats: CharacterFeat[], radici: CharacterFeat[]) => CharacterFeat[];
    const figlie = (feats: CharacterFeat[]) => feats.filter(f => f.featId === 'automatic-knowledge');
    for (const [caso, raccolta, scarti] of [
        ['sana', collectGrantedFeats, []],
        ['nessuna figlia', () => [], ['altra copia intatta (true → false)']],
        ['le figlie di tutte le copie', figlie, ['altra copia intatta (true → false)']],
        ['la figlia dell’altra copia', (feats, radici) => figlie(feats).filter(f => !collectGrantedFeats(feats, radici).includes(f)),
            ['altra copia intatta (true → false)']],
    ] as Array<[string, Raccolta, string[]]>) {
        // Dentro il modulo dell'app una spia non arriva: si rifà il piano di Rimuovi con la raccolta guasta, la stessa che vedono gli altri.
        // Qui nessuna voce ha un'altra fonte da cui tornare; il caso «sana» dice che il piano rifatto è quello vero.
        const raccogli = vi.spyOn(concessioni, 'collectGrantedFeats').mockImplementation(raccolta);
        const piano = vi.spyOn(concessioni, 'planGrantedFeatRemoval').mockImplementation((pg, radici) => {
            const removed = raccolta(pg.feats, radici);
            return { feats: pg.feats.filter(f => !radici.includes(f) && !removed.includes(f)), removed, restored: new Map() };
        });
        try {
            const r = new Risultato();
            confrontaTalenti(c, azioni, t, atteso, r, inv);
            expect(piano, caso).toHaveBeenCalled();
            expect.soft(r.scarti().map(x => x.split('/').pop()), caso).toEqual(scarti);
            expect.soft(r.talenti.filter(x => atteso.talenti.get(x)?.id === getFeatById(voce)!.rawId), caso).toHaveLength(2);
        } finally {
            piano.mockRestore();
            raccogli.mockRestore();
        }
    }
});

it('misura la copia a mano ridata da una fonte in tutti i casi leciti', () => {
    const naturale: CharacterFeat = { featId: 'natural-ambition', level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { naturalAmbition: 'twin-feint' } };
    const base = (level: number, risposta = 'twin-feint'): CharacterFeat =>
        ({ featId: 'basic-trickery', level, source: 'class', slotType: 'class', choiceMap: { basicTrickery: risposta } });
    const aMano = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
        ({ featId, level, source: 'class', slotType: 'class', ...extra });
    const concessa = (featId: string, level: number, grantedBy: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
        ({ featId, level, source: 'bonus', slotType: 'class', grantedBy, ...extra });
    // Quante volte Rimuovi ridà la voce: nei ripetibili e con una concessa già scritta il conto scende da sé
    for (const [caso, level, nome, ridate, feats, dati] of [
        ['due fonti', 4, 'twin-feint', 1, [naturale, base(2), aMano('twin-feint', 4)]],
        ['fonte sopra il livello', 1, 'twin-feint', 1, [aMano('twin-feint', 1), base(4)]],
        ['posto Custom', 1, 'twin-feint', 1, [naturale, aMano('twin-feint', 1, { customSlot: true })],
            { extraFeatSlots: [{ id: 'x', type: 'class', level: 1 }] }],
        ['Dedizione con Multitalented', 9, 'cleric-dedication', 1, [
            { featId: 'multitalented', level: 9, source: 'ancestry', slotType: 'ancestry', choiceMap: { multitalented: 'cleric-dedication' } },
            aMano('cleric-dedication', 9)]],
        // Chi concede talenti ha già accanto la copia della fonte, con le sue figlie
        ['con le sue figlie', 12, "enigma's-knowledge", 0, [
            aMano('bard-dedication', 2, { choiceMap: { dedicationMuse: 'enigma' } }),
            aMano("advanced-muse's-whispers", 12, { choiceMap: { advancedMusesWhispers: "enigma's-knowledge" } }),
            aMano("enigma's-knowledge", 12, { slotType: 'general' }),
            concessa('automatic-knowledge', 12, "enigma's-knowledge", { slotType: 'general' })]],
        ['con una concessa sotto', 4, 'twin-feint', 0, [naturale, concessa('twin-feint', 1, 'natural-ambition', { slotType: 'ancestry' }), aMano('twin-feint', 4)]],
        ['ripetibile', 4, 'multifarious-muse', 0, [
            aMano('bard-dedication', 2, { choiceMap: { dedicationMuse: 'enigma' } }),
            aMano("basic-muse's-whispers", 4, { choiceMap: { basicMusesWhispers: 'multifarious-muse' } }),
            concessa('multifarious-muse', 4, "basic-muse's-whispers", { choiceMap: { muse: 'maestro', feat: 'lingering-composition' } }),
            concessa('lingering-composition', 4, 'multifarious-muse'),
            aMano('multifarious-muse', 4, { slotType: 'general', choiceMap: { muse: 'warrior', feat: 'martial-performance' } }),
            concessa('martial-performance', 4, 'multifarious-muse', { slotType: 'general' })]],
    ] as Array<[string, number, string, number, CharacterFeat[], Partial<Character>?]>) {
        const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level, feats, ...dati });
        const id = getFeatById(nome)!.id;
        const copie = (pg: Character) => pg.feats.filter(f => getFeatById(f.featId)?.id === id);
        const rimuovi = vi.spyOn(comandiTalenti, 'removeFeat');
        try {
            const r = new Risultato();
            confrontaTalenti(c, azioni, t, atteso, r, inv);
            const esiti = rimuovi.mock.calls.flatMap(([, posto, featId], i) => getFeatById(featId)?.id === id && !c.feats[posto.entryIndex!].grantedBy
                ? copie(rimuovi.mock.results[i].value).length === copie(c).length : []);
            expect.soft(esiti, caso).toEqual([ridate === 1]);
            expect.soft(r.scarti(), caso).toEqual([]);
            expect.soft(r.talenti.filter(x => atteso.talenti.get(x)?.id === getFeatById(nome)!.rawId), caso)
                .toHaveLength(copie(c).filter(f => f.level === level).length);
        } finally { rimuovi.mockRestore(); }
    }
});

it('isolando Multifarious Muse concesso da Basic Muse’s Whispers esclude anche Lingering Composition', () => {
    const fonte = "basic-muse's-whispers";
    const { c, azioni, t, atteso, inv } = esempio('Rogue', 'Thief', { level: 4, feats: [
        { featId: 'bard-dedication', level: 2, source: 'class', slotType: 'class', choiceMap: { dedicationMuse: 'enigma' } },
        { featId: fonte, level: 4, source: 'class', slotType: 'class', choiceMap: { basicMusesWhispers: 'multifarious-muse' } },
        { featId: getFeatById('multifarious-muse')!.rawId!, level: 4, source: 'bonus', grantedBy: fonte, choiceMap: { muse: 'maestro', feat: 'lingering-composition' } },
        { featId: 'lingering-composition', level: 4, source: 'bonus', grantedBy: 'multifarious-muse' },
    ] });
    const r = new Risultato();
    const leggi = vi.spyOn(lettura, 'readSheet');
    try {
        confrontaTalenti(c, azioni, t, atteso, r, inv);
        expect(r.talenti).toContain('multifarious-muse');
        expect(leggi.mock.calls.map(([pg]) => pg.feats.map(f => f.featId))).toContainEqual(['bard-dedication', fonte]);
        expect(c.feats).toHaveLength(4);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        expect(r.scarti()).toEqual([]);
    } finally { leggi.mockRestore(); }
});

it('nuovo 2 togliere Eclectic Skill lascia il bonus di Untrained Improvisation', () => {
    const { c, azioni, t, atteso, inv } = esempio('Bard', 'Polymath', { level: 8, feats: [
        { featId: 'eclectic-skill', level: 8, source: 'class', slotType: 'class' },
        { featId: 'untrained-improvisation', level: 3, source: 'general' },
    ] });
    const r = new Risultato();
    confrontaTalenti(c, azioni, t, atteso, r, inv);
    expect(r.talenti).toContain('eclectic-skill');
    expect(r.scarti()).toEqual([]);
});

it('10 Canny Acumen dà maestro al terzo livello', () => {
    const { c, misura } = esempio('Rogue', 'Thief', { level: 3, feats: [
        { featId: 'canny-acumen', level: 3, source: 'general', choiceMap: { 'canny-acumen_cannyAcumen_0': 'system.saves.fortitude.rank' } },
    ] });
    const r = new Risultato();
    misura(r, { ...c, saves: { ...c.saves, fortitude: 'master' } });
    expect(r.rossi).toContain('L3/scheda/grado/fortitude (2 → 3)');
});

it('18b il cricchetto richiede danno e singola concessione anche senza confronti', () => {
    const { misura } = esempio('Bard', 'Maestro', { level: 1, feats: [
        { featId: 'lingering-composition', level: 1, source: 'class' },
    ] });
    const r = new class extends Risultato {
        override verifica(k: string, n: unknown, letto: unknown) {
            if (!/danno\/fist|concesso\/lingering-composition/.test(k)) super.verifica(k, n, letto);
        }
    }();
    misura(r);
    expect(r.scarti()).toEqual(expect.arrayContaining([
        expect.stringMatching(/^copertura\/L1\/danno\/fist/),
        'copertura/L1/focus/concesso/lingering-composition (1 → 0)',
        'copertura/L1/pagina4/concesso/lingering-composition (1 → 0)',
    ]));
});

it('11 una stirpe addestra la seconda abilità sbagliata', () => guasto(1, r => {
    const inv = inventario('Rogue');
    const fonte = inv.dedizioni.find(x => x.nome === 'Sorcerer Dedication')!;
    const { flag, opzioni } = fonte.daScelta!;
    const [valore, nomi] = Object.entries(opzioni).find(([, elenco]) => elenco.length === 2)!;
    const attese = daScelta(inv, [{ a: 'scelta', livello: 1, copia: 0, riservati: [],
        scelta: { fonte: fonte.nome, flag, valore, variante: 0 } }], 'sorcerer-dedication');
    expect(attese).toEqual(nomi.map(slug));
    r.verifica('stirpe', attese[1], attese[0]);
}));

it('19 Pugno con dado maggiore e penalità non agile', () => guasto(2, r => {
    verificaPugno(r, 'pugno', '1d6+3 bludgeoning', '+9/+4/-1', 9);
}));

it('20 il danno acquisisce una seconda componente', () => guasto(1, r => {
    verificaDelta('copia', danni('pugno', '1d4+3 bludgeoning'), danni('pugno', '1d4+3 bludgeoning +2 precision'), new Set(), r);
}));

it('21 Shelyn concede Artigianato invece di Esibizione', () => guasto(1, r => {
    const scelta = abilitaDivina(['crafting', 'performance'], ['performance'], {});
    expect(scelta).toBe('performance');
    r.verifica('Shelyn', scelta, 'crafting');
}));

it('21b Artigianato sostituisce Religione e non consuma la scelta divina', () => {
    expect(abilitaDivina(['crafting', 'performance'], ['crafting', 'performance'], { 'training:religion': 1 })).toBe('performance');
});

it('nuovo 3 il Vendicatore di Shelyn ha Artigianato fra le fisse', () => {
    const deityId = getDeities().find(x => x.name === 'Shelyn')!.id;
    const { azioni, misura, inv } = esempio('Rogue', 'Avenger', { level: 1, classSpecializationId: 'racket_avenger', deityId });
    const flag = inv.sottoclassi.find(x => x.nome === 'Avenger')!.daScelta!.flag;
    azioni.push({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte: 'Avenger', flag, valore: 'Shelyn', variante: 0 } });
    const r = new Risultato();
    misura(r);
    expect(r.rossi.filter(x => /grado\/abilità\/crafting|addestramento\/divinità/.test(x))).toEqual([]);
    expect(r.mancanti).not.toContain('L1/addestramento/abilità divina');
});

it('23b distingue trucchetti noti e preparati di Dedizione e verifica il grado di focalizzazione', () => {
    const r = new class extends Risultato {
        override verifica(k: string, n: unknown, letto: unknown) {
            super.verifica(k, n, /pagina4\/(libro\/conosciuti|trucchetti\/class|grado\/0)$/.test(k) ? 'errato' : letto);
        }
    }();
    esempio('Rogue', 'Thief', { level: 2, feats: [{ featId: 'wizard-dedication', level: 2, source: 'class' }] }).misura(r);
    esempio('Bard', 'Maestro', { level: 7 }).misura(r);
    expect(r.rossi).toContain('L2/pagina4/libro/conosciuti (' + en['stats.knownSpells'] + ' 0/4 → errato)');
    expect(r.rossi).toContain('L2/pagina4/trucchetti/class (' + en['spells.preparedCantrips'] + ' 0/2 → errato)');
    expect(r.rossi).toContain('L7/pagina4/grado/0 (expert → errato)');
});

// Questo file è una prova positiva di eccezioni.json. Con it.each il controllo §2.4 di eccezioni.test.ts scarta l'intero file.
function libroRispettoAlCopione(caso: 'perdita' | 'sostituzione' | 'espansione') {
    const inv = inventario('Rogue');
    const p = pianifica(inv, 1).personaggi.find(x => x.id === 'rogue-17')!;
    const espansione = caso === 'espansione';
    const azioni = copione('Rogue', p).filter(a => a.livello <= (espansione ? 2 : 1));
    const s = new Sessione();
    for (const a of azioni) s.esegui(a);
    const atteso = caricaAtteso();
    const r = new Risultato();
    const c = s.personaggio;
    const sc = c.spellcasting!;
    const knownSpells = sc.knownSpells.slice(1);
    if (caso === 'sostituzione') knownSpells.push(getSpells().find(x => x.rank === 0 && !x.isRitual
        && x.traditions.includes('occult') && x.rarity === 'common' && !sc.knownSpells.includes(x.id))!.id);
    const pg: Character = espansione
        ? { ...c, feats: [...c.feats, { featId: 'cantrip-expansion', level: 2, source: 'class' }] }
        : { ...c, spellcasting: { ...sc, knownSpells } };
    const dati = stampaMagia.getSpellPrintData(pg).entries.find(e => e.cantrips.book)!.cantrips;
    expect(dati.book!.spells).toHaveLength(caso === 'perdita' ? 3 : 4);
    confrontaLivello(pg, azioni, atteso.classi.rogue, atteso, r, inv, s.libroDedizione);
    if (espansione) {
        expect(dati.limit).toBe(4);
        expect(r.scarti().filter(x => x.includes('trucchetti/class'))).toEqual([]);
    } else {
        expect(r.rossi).toContainEqual(expect.stringContaining('L1/pagina4/libro/nomi'));
    }
}

it('N1 rogue-17 verifica il libro salvato rispetto al copione, perdita', () => libroRispettoAlCopione('perdita'));
it('N1 rogue-17 verifica il libro salvato rispetto al copione, sostituzione', () => libroRispettoAlCopione('sostituzione'));
it('N1 rogue-17 verifica il libro salvato rispetto al copione, espansione', () => libroRispettoAlCopione('espansione'));

function libroInPagina4(guasto: 'integro' | 'assente' | 'limite' | 'nome') {
    const inv = inventario('Rogue');
    const p = pianifica(inv, 1).personaggi.find(x => x.id === 'rogue-17')!;
    const azioni = copione('Rogue', p).filter(a => a.livello === 1);
    const s = new Sessione();
    for (const a of azioni) s.esegui(a);
    const atteso = caricaAtteso();
    const r = new Risultato();
    const modello = stampaMagia.getSpellPrintData(s.personaggio);
    const trucchetti = modello.entries.find(e => e.cantrips.book)!.cantrips;
    if (guasto === 'assente') delete trucchetti.book;
    if (guasto === 'limite') trucchetti.book!.limit = 5;
    if (guasto === 'nome') {
        const primo = trucchetti.book!.spells[0];
        trucchetti.book!.spells[0] = { ...primo, spell: { ...primo.spell, name: 'Wrong Spell' } };
    }
    // Anche la pagina riceve lo stesso modello guasto. Il confronto deve restare indipendente.
    const dati = vi.spyOn(stampaMagia, 'getSpellPrintData').mockReturnValue(modello);
    const pagina = vi.spyOn(stampaMagia, 'getSpellPrintDataOrNull').mockReturnValue(modello);
    try {
        confrontaLivello(s.personaggio, azioni, atteso.classi.rogue, atteso, r, inv, s.libroDedizione);
        if (guasto === 'integro') expect(r.scarti()).toEqual([]);
        else {
            const voce = guasto === 'nome' ? 'nomi' : guasto === 'limite' ? 'conosciuti' : 'intestazioni';
            expect(r.rossi).toContainEqual(expect.stringContaining('L1/pagina4/libro/' + voce));
        }
    } finally {
        dati.mockRestore();
        pagina.mockRestore();
    }
}

it('R34 rogue-17 confronta libro e preparazione del Necromante in pagina 4, libro integro', () => libroInPagina4('integro'));
it('R34 rogue-17 confronta libro e preparazione del Necromante in pagina 4, libro assente', () => libroInPagina4('assente'));
it('R34 rogue-17 confronta libro e preparazione del Necromante in pagina 4, libro limite', () => libroInPagina4('limite'));
it('R34 rogue-17 confronta libro e preparazione del Necromante in pagina 4, libro nome', () => libroInPagina4('nome'));

it('22 Lingering Composition manca malgrado i punti', () => guasto(2, r => {
    verificaConcesso(r, 'L1/', 'lingering-composition', ['counter-performance'], []);
}));

it('23 conteggi errati sulla quarta pagina', () => guasto(2, r => {
    conteggioPagina(r, 'trucchetti', 5, '4/5');
    conteggioPagina(r, 'repertorio', 3, '3/4');
}));

it('con tutto il repertorio distintivo ogni incantesimo è stampato, per esteso o una volta sola con la nota', () => {
    const repertorio = [{ nome: 'Fear', rango: 1 }, { nome: 'Heroism', rango: 3 }];
    const gradi = [1, 2, 3];
    const magia = (name: string) => ({ kind: 'spell', name, signature: true }) as SpellPageLine;
    const grado = (rank: number, ...nomi: string[]) => [{ kind: 'rank', rank } as SpellPageLine, ...nomi.map(magia)];
    const voce = { kind: 'entry', entryKind: 'class' } as SpellPageLine;
    const nota: SpellPageLine = { kind: 'all-signature' };
    const focus: SpellPageLine[] = [{ kind: 'heading', id: 'focus' }, magia('Counter Performance')];
    const estesa = [voce, ...grado(1, 'Fear'), ...grado(2, 'Fear'), ...grado(3, 'Fear', 'Heroism'), ...focus];
    const compatta = [voce, nota, ...grado(1, 'Fear'), ...grado(2), ...grado(3, 'Heroism'), ...focus];
    const prova = (righe: SpellPageLine[], tutto = true) => (r: Risultato) => verificaRepertorioStampato(tutto, repertorio, gradi, righe, r, 'repertorio');
    guasto(0, prova(estesa));
    guasto(0, prova(compatta));
    guasto(0, prova(estesa, false));
    // Tolto dal suo grado, spostato, ripetuto malgrado la nota, nota persa, nota senza Supremo Eclettismo
    guasto(1, prova([voce, nota, ...grado(1), ...grado(3, 'Heroism')]));
    guasto(2, prova([voce, nota, ...grado(2, 'Fear'), ...grado(3, 'Heroism')]));
    guasto(1, prova([voce, nota, ...estesa.slice(1)]));
    guasto(1, prova(compatta.filter(x => x !== nota)));
    guasto(1, prova(compatta, false));
});

it('i numeri della quarta pagina si leggono da tutte le facciate', () => {
    const { misura } = esempio('Bard', 'Polymath', {
        classSpecializationId: 'muse_polymath', level: 20, feats: [{ featId: 'ultimate-polymath', source: 'class', level: 20 }],
    });
    const rossi = () => { const r = new Risultato(); misura(r); return r.rossi; };
    const intera = rossi();
    const vera = paginaMagica.buildPrintPage4;
    const una = (righe: SpellPageLine[]) => ({ columns: [righe, []], hidden: 0 }) as paginaMagica.SpellColumns;
    let persa = false;
    const spia = vi.spyOn(paginaMagica, 'buildPrintPage4').mockImplementation((c, lingua) => {
        const p = vera(c, lingua)!;
        const righe = righeMagie(p);
        const decimo = righe.findIndex(x => x.kind === 'rank' && x.rank === 10);
        expect(decimo).toBeGreaterThan(0);
        return { ...p, columns: una(righe.slice(0, decimo)), additionalPages: persa ? [] : [una(righe.slice(decimo))] };
    });
    try {
        expect(rossi()).toEqual(intera);
        persa = true;
        const nuovi = rossi().filter(x => !intera.includes(x)).join('\n');
        for (const voce of ['pagina4/slot/10', 'pagina4/focus', 'pagina4/statistiche']) expect.soft(nuovi).toContain('L20/' + voce + ' (');
    } finally { spia.mockRestore(); }
});

it('il libro completo non nasconde un trucchetto preparato scambiato con un altro noto', () => {
    const inv = inventario('Rogue');
    const p = pianifica(inv, 1).personaggi.find(x => x.id === 'rogue-15')!;
    const azioni = copione('Rogue', p).filter(a => a.livello === 1);
    const s = new Sessione();
    for (const a of azioni) s.esegui(a);
    const atteso = caricaAtteso();
    const modello = stampaMagia.getSpellPrintData(s.personaggio);
    const { spells, book } = modello.entries.find(e => e.id === 'class')!.cantrips;
    expect(book!.spells).toHaveLength(4);
    expect(spells).toHaveLength(2);
    const misura = () => {
        const r = new Risultato();
        confrontaLivello(s.personaggio, azioni, atteso.classi.rogue, atteso, r, inv, s.libroDedizione);
        return r.scarti().filter(x => x.includes('pagina4/'));
    };
    const dati = vi.spyOn(stampaMagia, 'getSpellPrintData').mockReturnValue(modello);
    const pagina = vi.spyOn(stampaMagia, 'getSpellPrintDataOrNull').mockReturnValue(modello);
    try {
        expect(misura()).toEqual([]);
        spells[0] = book!.spells.find(b => !spells.some(p => p.spell.id === b.spell.id))!;
        expect(misura()).toEqual([expect.stringContaining('pagina4/libro/pronti')]);
    } finally {
        dati.mockRestore();
        pagina.mockRestore();
    }
});

it('ogni voce magica ha una riga sola in quarta pagina: quella di classe per tipo, quella d’archetipo col suo nome', () => {
    const dedizione = { featId: 'wizard-dedication', level: 2, source: 'class' as const };
    const ladro = esempio('Rogue', 'Thief', { level: 2, feats: [dedizione] });
    const bardo = esempio('Bard', 'Maestro', { level: 2, feats: [dedizione] });
    const rossi = ({ misura }: typeof ladro) => { const r = new Risultato(); misura(r); return r.rossi; };
    const vera = paginaMagica.buildPrintPage4;
    // Il difetto: cambia le righe della pagina e restituisce solo i rossi in più
    const nuovi = (pg: typeof ladro, cambia: (x: SpellPageLine) => SpellPageLine[]) => {
        const intera = rossi(pg);
        const spia = vi.spyOn(paginaMagica, 'buildPrintPage4').mockImplementation((c, lingua) => {
            const p = vera(c, lingua)!;
            return { ...p, columns: { columns: [righeMagie(p).flatMap(cambia), []], hidden: 0 }, additionalPages: [] };
        });
        try { return rossi(pg).filter(x => !intera.includes(x)); } finally { spia.mockRestore(); }
    };
    const voce = (tipo: string, f: (x: SpellPageLine) => SpellPageLine[]) => (x: SpellPageLine) =>
        x.kind === 'entry' && x.entryKind === tipo ? f(x) : [x];

    // Il Ladro con la Dedizione del Mago: la fonte magica è la voce di classe, che il foglio stampa senza nome d'archetipo
    expect(rossi(ladro).filter(x => /pagina4|stampa\//.test(x))).toEqual([]);
    const persa = nuovi(ladro, voce('class', () => []));
    for (const k of ['pagina4/voce', 'stampa/attacco', 'stampa/CD', 'stampa/chiave', 'stampa/grado', 'pagina4/trucchetti']) {
        expect.soft(persa.join('\n')).toContain('L2/' + k + '/class (');
    }
    expect(nuovi(ladro, voce('class', x => [x, x]))).toContain('L2/pagina4/voce/class (1 → 2)');

    // Il Bardo con la stessa Dedizione ha anche una voce d'archetipo, che il nome distingue
    expect(rossi(bardo).filter(x => /pagina4\/voce/.test(x))).toEqual([]);
    const altroNome = nuovi(bardo, voce('archetype', x => [{ ...x, archetype: 'Cleric' } as SpellPageLine]));
    expect(altroNome).toContainEqual(expect.stringMatching(/^L2\/pagina4\/voce\/.+ \(1 → 0\)$/));
    expect(altroNome.some(x => x.includes('/class ('))).toBe(false);
});

async function provaRifiuto(dichiarata: boolean) {
    const voce = 'primo L1 [abilità] non offerta: Occultism';
    const classe = 'rogue' as const;
    const eccezioni: Eccezione[] = dichiarata ? [{
        id: 'rifiuto-di-prova', classe, controllo: 'sessione', voce, motivo: 'Rifiuto simulato',
        prova: { file: 'src/certificazione/strati/numeri.cert.test.ts', test: '31 esegue il secondo copione anche dopo NonOfferta' },
    }] : [];
    const errori: string[] = [];
    const finito = { numeri: vi.fn(), situazioni: vi.fn() };
    const stampa = vi.fn();
    const scelti = ['primo', 'secondo'].map(id => ({ classe, pg: { id } }));
    const interrotti = await eseguiTutti(scelti, ({ pg: { id } }) => {
        if (id === 'primo') throw new NonOfferta({ name: id, level: 1 } as Character, 'abilità', 'Occultism');
        finito.numeri(id, 0);
        finito.situazioni(id, 0);
    }, gestisciRifiuto(eccezioni, errori, finito, stampa));
    expect(interrotti).toEqual([]);
    expect(stampa.mock.calls).toEqual([[voce + '\n']]);
    expect(errori).toEqual(dichiarata ? [] : [voce]);
    for (const contatore of Object.values(finito)) {
        expect(contatore.mock.calls).toEqual([['primo', dichiarata ? 0 : 1], ['secondo', 0]]);
    }
}

it('31 esegue il secondo copione anche dopo NonOfferta', () => provaRifiuto(false));
it('31b NonOfferta dichiarata conclude il PG senza scarti in entrambi gli strati', () => provaRifiuto(true));
it('31c un errore di misura lascia incompleto solo il PG guasto', async () => {
    const finiti: string[] = [];
    const rifiuto = vi.fn();
    const interrotti = await eseguiTutti(['prima', 'guasto', 'dopo'].map(id => ({ pg: { id } })), ({ pg }) => {
        if (pg.id === 'guasto') throw new Error('origine senza attesi');
        finiti.push(pg.id);
    }, rifiuto);
    expect(finiti).toEqual(['prima', 'dopo']);
    expect(interrotti).toEqual([expect.stringContaining('guasto · Error: origine senza attesi')]);
    expect(rifiuto).not.toHaveBeenCalled();
});

// Fotografia delle sole manifestazioni già verificate sul piano a seme 1.
// Una causa occupa una voce, ma deve riprodursi per intero in ogni copione
// interessato: anche una correzione parziale o un singolo valore nuovo è rosso.
function manifestazioni(id: string, ac: number): Record<string, string[]> {
    const note: Record<string, string[]> = { 'comune/pietrificato': ['condizione/petrified/penalità/ac (' + (9 - ac) + ' → 0)'] };
    if (['rogue-05', 'rogue-06', 'rogue-35'].includes(id)) {
        note['causa/vendicatore'] = Array.from({ length: 20 }, (_, i) => 'L' + (i + 1) + '/privilegio/surprise-attack (false → true)');
    }
    if (id === 'rogue-19') {
        const righe = [];
        for (let l = 10; l <= 20; l++) {
            const p = 'L' + l + '/magia/';
            righe.push(p + 'chiave/psychic (cha → int)');
            if (l < 15) continue;
            for (const [k, n] of [['attacco', l + 4], ['CD', l + 14]] as const) {
                righe.push(p + k + '/psychic (' + n + ' → ' + (n + (l === 20 ? 2 : 1)) + ')');
            }
        }
        note['causa/chiave-psichico'] = righe;
    }
    if (id === 'bard-01') {
        const righe = [];
        for (let l = 18; l <= 20; l++) for (let rango = 1; rango <= Math.ceil(l / 2); rango++) {
            const n = rango === 1 ? 5 : rango === 10 ? 3 : 4;
            const p = 'L' + l + '/';
            righe.push(p + 'pagina4/repertorio/' + rango + ' (' + n + '/' + n + ' → ' + (n - 1) + '/' + (n - 1) + ')');
            for (const k of ['repertorio/', 'repertorio/scelti/']) righe.push(p + k + rango + ' (' + n + ' → ' + (n - 1) + ')');
            if (l === 18) righe.push('talento/deep-lore@18/31/repertoire:' + rango + ' (' + n + ' → ' + (n - 1) + ')');
        }
        note['causa/deep-lore'] = righe;
    }
    if (id === 'bard-06') note['causa/ultimate-polymath'] = ['L20/incantesimi distintivi/righe (78 → 77)'];
    return note;
}

function raggruppaCause(rilievi: string[], cause: Record<string, string[]>) {
    const restanti = [...rilievi];
    for (const [voce, righe] of Object.entries(cause)) {
        if (!righe.length || !righe.every(k => restanti.includes(k))) continue;
        for (const k of righe) restanti.splice(restanti.indexOf(k), 1);
        restanti.push(voce);
    }
    return restanti;
}

it('le cause note richiedono tutti gli scarti esatti e conservano quelli nuovi', () => {
    const cause = manifestazioni('rogue-05', 41);
    const righe = Object.values(cause).flat();
    expect(raggruppaCause([...righe, 'nuovo'], cause)).toEqual(['nuovo', ...Object.keys(cause)]);
    expect(raggruppaCause(righe.slice(0, -1), cause)).not.toContain('causa/vendicatore');
    expect(raggruppaCause([...righe, righe[0]], cause)).toContain(righe[0]);
});

it('il Vendicatore non usa Attacco a Sorpresa per iniziativa anche se compare tra i privilegi', () => {
    const { c } = esempio('Rogue', 'Avenger', { classSpecializationId: 'racket_avenger' });
    expect(hasSurpriseAttack(c)).toBe(false);
    expect(hasSurpriseAttack({ ...c, classSpecializationId: 'racket_thief' })).toBe(true);
});

// L'unico giro dei copioni serve entrambi i controlli, anche in CI a parti.
// Campioni indipendenti del ripasso. Una riga mancante non può sfuggire perché assente fra le misure.
function ripasso(id: string, c: Character, r: Risultato) {
    const l = c.level;
    const voce = 'L' + l + '/ripasso/';
    if (id === 'bard-04' && [6, 7, 13, 20].includes(l)) {
        // Android Lore dal 7° tramite Ancestral Paragon. Int +2, +3, +4.
        const int = l < 10 ? 2 : l < 15 ? 3 : 4;
        r.verifica(voce + 'Android Lore', l < 7 ? undefined : int + l + 2, misura(c)['skill:android-lore']);
    }
    if (id === 'bard-16' && [9, 10, 11, 13, 20].includes(l)) {
        const acqua = prepareCharacterUpdate({ ...c, activeEffects: [{ id: 'acqua', effectId: AQUATIC_COMBAT_EFFECT_ID }] });
        const des = l < 10 ? 2 : l < 20 ? 3 : 4;
        r.verifica(voce + 'CA in acqua', 10 + des + l + (l < 13 ? 2 : 4) - (l < 10 ? 2 : 0), misura(acqua).ac);
        const spada = getWeapons().find(w => w.name === 'Longsword')!;
        const penalita = getWeaponOptionalModifiers(acqua, spada, undefined, undefined, 'spada').filter(m => m.name === 'Aquatic Combat');
        r.verifica(voce + 'penalità in mischia', l < 10 ? '-2' : '', penalita.map(m => m.bonus).join());
    }
    if (id === 'rogue-41' && [9, 13, 17, 20].includes(l)) {
        const ibrido = prepareCharacterUpdate(setSituationToggle(equipaggia(c, 'arma', 'Shortsword'), 'change-shape:natural-hybrid', true));
        const colpo = getStrikeRows(ibrido, { language: 'en' }).find(x => x.name === 'Shortsword')!;
        // Des +4/+5/+6, Maldestro 1 dal 13°, For +0. Specializzazione +2/+3/+6, Ingrandire +2.
        r.verifica(voce + 'attacco ibrido', l + (l < 13 ? 4 : 6) + (l < 20 ? 4 : 5), colpo.attackBonus);
        r.verifica(voce + 'danni ibrido', l < 13 ? 2 : l < 15 ? 5 : 8, danni('spada', colpo.damage)['damage:spada']);
    }
}

it('misura tutti i livelli, le copie dei talenti e le situazioni della parte', async () => {
    const atteso = caricaAtteso();
    const eccezioni = caricaEccezioni();
    const tutti = personaggiDelBanco().map(d => ({ ...d, azioni: copione(d.inv.classe, d.pg) }));
    const scelti = parte(tutti);
    const errori: string[] = [];
    const talenti = new Set<string>();
    const senzaCopione = scoperti(atteso, tutti.flatMap(({ pg }) => [...pg.posti.map(x => x.talento), ...pg.concessi.map(x => x.talento), ...pg.alternativeFinali ?? []]));
    process.stdout.write('senza copione ' + senzaCopione.map(v => v.slug).join(' ') + '\n');
    const senza = new Set(senzaCopione.map(v => v.slug));
    for (const classe of CLASSI_ATTESE) {
        const t = atteso.classi[classe];
        for (const id of Object.keys(t.situationDeltasByCharacter ?? {})) {
            if (!tutti.some(x => x.classe === classe && x.pg.id === id)) errori.push('delta senza copione ' + id);
        }
        const ambito = [
            ...t.choiceLists.eldritchDedications ?? [],
            ...t.subclasses.flatMap(x => [...x.archetypeFeats ?? [], ...x.additionalClassFeats ?? []]),
            ...t.classArchetypes.flatMap(x => [...x.forcedFeats, ...x.archetypeFeats ?? [], ...x.additionalClassFeats ?? []]),
        ];
        const voci = ambito.filter(x => senza.delete(x.slug)).map(x => 'piano/' + x.slug);
        const registro = eccezioni.filter(e => e.voce.startsWith('piano/'));
        const esito = confrontaEccezioni(registro, 'numeri', classe, voci);
        errori.push(...esito.nonDichiarati, ...esito.superate.map(e => 'superata ' + e.voce));
    }
    errori.push(...[...senza].map(x => 'talento senza copione ' + x));
    const finito = {
        numeri: progresso('numeri', scelti.length),
        situazioni: progresso('situazioni', scelti.length),
    };
    const interrotti = await eseguiTutti(scelti, ({ classe, inv, pg, azioni }) => {
        pulisci();
        const t = tabellaDelPG(atteso, classe, pg);
        const sessione = new Sessione();
        const numeri = new Risultato();
        richiediLivelli(t, numeri);
        const situazioni = new Risultato();
        const inizio = performance.now();
        const livelli: number[] = [];
        const salvati = [];
        for (const a of azioni) {
            const c = sessione.esegui(a);
            if ((a.a === 'abilità' || a.a === 'abilità extra') && a.nome && a.grado) {
                const nome = a.nome;
                const letta = c.skills.find(x => slug(x.name) === slug(nome));
                numeri.verifica('L' + a.livello + '/subito dopo aumento/' + nome, a.grado, letta?.proficiency);
            }
            if (a.a === 'salva') {
                livelli.push(c.level);
                salvati.push(c);
                confrontaLivello(c, azioni, t, atteso, numeri, inv, sessione.libroDedizione);
                ripasso(pg.id, c, numeri);
            }
        }
        expect(livelli).toEqual(t.levels.map(l => l.level));
        // Controprova sull'ingresso reale, senza modificare il salvataggio della sessione.
        const primo = salvati[0];
        const alterato = { ...primo, hitPoints: { ...primo.hitPoints, max: primo.hitPoints.max + 1 } };
        const prova = new Risultato();
        confrontaLivello(alterato, azioni, t, atteso, prova, inv, sessione.libroDedizione);
        expect(prova.rossi.some(x => x.startsWith('L1/PF ('))).toBe(true);
        const fineLivelli = performance.now();
        for (const pg of salvati) confrontaTalenti(pg, azioni, t, atteso, numeri, inv);
        errori.push(...numeri.nonGiudicate.map(x => pg.id + '/' + x));
        const previste = [...pg.posti, ...pg.concessi].flatMap(x => {
            const v = atteso.talenti.get(slug(x.talento))
                ?? [...atteso.talenti.values()].find(v => getFeatById(v.id)?.name === x.talento);
            return v?.slug ?? [];
        });
        for (const nome of new Set(previste)) {
            numeri.verifica('copione/' + nome, previste.filter(x => x === nome).length, numeri.talenti.filter(x => x === nome).length);
        }
        const finali = sessione.personaggio.feats.flatMap(f => voceDi(f, atteso)?.slug ?? []);
        for (const slug of new Set([...finali, ...numeri.talenti])) {
            numeri.verifica('copie misurate/' + slug, finali.filter(x => x === slug).length, numeri.talenti.filter(x => x === slug).length);
            const voce = atteso.talenti.get(slug)!;
            const feat = getFeatById(voce.id)!;
            for (const featId of [feat.id, voce.id]) {
                expect(voceDi({ featId, level: voce.level, source: 'class' }, atteso)?.slug).toBe(slug);
            }
        }
        const fineTalenti = performance.now();
        situazioni.richiedi('condizioni/copertura');
        situazioni.richiedi('composizione/disponibile');
        const leggi = spuntePerScheda(opzioni.listOptionalRollModifiers);
        const spia = vi.spyOn(opzioni, 'listOptionalRollModifiers').mockImplementation(leggi);
        try {
            // Una scelta fra le armi impugnate richiede un'arma anche nel confronto di base.
            const c = sessione.personaggio;
            const serveArma = getSuggestedEffects(c).some(({ def }) =>
                withWeaponOptions(def, c, 'en', 'Missing weapon').choices.some(o => o.weapon && !o.options.length));
            const base = serveArma ? equipaggia(c, 'arma', 'Shortsword') : c;
            confrontaSituazioni(base, t, atteso, situazioni, pg.sottoclasse, pg.id, attesiDi(base, azioni, true));
        } finally {
            spia.mockRestore();
        }
        const fine = performance.now();
        numeri.talenti.forEach(v => talenti.add(v));
        const ms = [fineLivelli - inizio, fineTalenti - fineLivelli, fine - fineTalenti].map(Math.round);
        process.stdout.write(`\n${pg.id} ms=${ms} T=${numeri.talenti.length} S=${situazioni.situazioni}\n`);
        for (const controllo of ['numeri', 'situazioni'] as const) {
            const r = controllo === 'numeri' ? numeri : situazioni;
            const prefisso = pg.id + '/';
            const rilievi = r.scarti();
            const note = Object.fromEntries(Object.entries(manifestazioni(pg.id, lettura.readSheet(sessione.personaggio).ac))
                .filter(([k]) => k.startsWith('comune/') === (controllo === 'situazioni')));
            const scarti = raggruppaCause(rilievi, note).map(x => Object.hasOwn(note, x) ? x : prefisso + x);
            // Lo schema accetta una sola classe per voce. Una causa comune
            // è registrata una volta e verificata su ambedue le classi.
            const pertinenti = eccezioni.filter(e => e.voce.startsWith(prefisso) || Object.hasOwn(note, e.voce))
                .map(e => e.voce.startsWith('comune/') ? { ...e, classe } : e);
            const { nonDichiarati, superate } = confrontaEccezioni(pertinenti, controllo, classe, scarti);
            errori.push(...nonDichiarati, ...superate.map(e => 'superata ' + e.voce));
            finito[controllo](pg.id, nonDichiarati.length + superate.length);
            const raggruppa = (lista: string[]) => [...new Set(lista.map(x => x.replace(/^L\d+\//, '')))];
            process.stdout.write(`${controllo} N=${r.confronti} R=${rilievi.length} M=${r.mancanti.length}\n`);
            if (rilievi.length) process.stdout.write('scarti ' + raggruppa(rilievi).join(' | ') + '\n');
            if (r.mancanti.length) process.stdout.write('atteso mancante ' + raggruppa(r.mancanti).join(' | ') + '\n');
        }
    }, gestisciRifiuto(eccezioni, errori, finito));
    errori.push(...interrotti);
    for (const e of eccezioni.filter(e => e.controllo === 'numeri' || e.controllo === 'situazioni')) {
        if (e.voce.startsWith('causa/') || e.voce.startsWith('comune/')) {
            if (!tutti.some(x => e.classe === x.classe && Object.hasOwn(manifestazioni(x.pg.id, 0), e.voce))) errori.push('causa senza copione ' + e.id);
            continue;
        }
        if (!e.voce.startsWith('piano/') && !tutti.some(x => e.classe === x.classe && e.voce.startsWith(x.pg.id + '/'))) errori.push('eccezione senza copione ' + e.id);
    }
    process.stdout.write(`personaggi=${scelti.length} talenti distinti=${talenti.size} ${[...talenti].sort().join(' ')}\n`);
    expect(errori).toEqual([]);
});
