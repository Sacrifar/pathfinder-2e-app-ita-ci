// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getFeats, getShields, getWeapons } from '../data';
import { calculateWeaponDamage } from '../utils/pf2e-math';
import { getClassFeatureStrikeDamage } from '../utils/classFeatureStrikes';
import { getKineticistElementFromGateId, getSpecializationsForClass } from '../data/classSpecializations';
import { createAnimalCompanion, createEidolon, createFamiliar } from '../data/pets';
import { getEffectiveToggles } from '../utils/situationalToggles';
import { deviseStratagem, hasActiveStratagem } from '../utils/investigatorDeviseStratagem';
import { classe, personaggio, talento } from './personaggioTestUtils';
import { getCustomPack, setCustomPack } from '../utils/customPack';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

async function riposa() {
    await premi('.survival-actions .survival-action-btn');
    await premi(tutti('.rest-modal-container .modal-tab')[1]);
    await premi('.rest-action-btn.success');
}

describe('Riposo lungo', () => {
    it('termina la posizione e abbassa lo scudo', async () => {
        await apriScheda(personaggio('Fighter', {
            level: 4, feats: [talento('Everstand Stance', 1)], activeFighterStance: 'everstand-stance',
            equippedShield: getShields().find(s => s.name === 'Steel Shield')!.id,
            shieldState: { raised: true, currentHp: 14 },
        }));
        expect(getEffectiveToggles(salvato()).has('stance:everstand-stance')).toBe(true);
        const boss = getWeapons().find(w => w.name === 'Shield Boss')!;
        expect(calculateWeaponDamage(salvato(), boss)).toMatch(/^1d8/);
        await riposa();
        expect(calculateWeaponDamage(salvato(), boss)).toMatch(/^1d6/);
        expect(getEffectiveToggles(salvato()).has('stance:everstand-stance')).toBe(false);
        expect(salvato().shieldState).toMatchObject({ raised: false, currentHp: 14 });
    });
    it('termina la Cascata arcana e conserva lo studio', async () => {
        await apriScheda(personaggio('Magus', {
            level: 5, magusHybridStudy: { studyId: 'laughing-shadow', studyName: 'Laughing Shadow', studyNameIt: 'Ombra Ridente', cascadeActive: true },
        }));
        expect(getEffectiveToggles(salvato()).has('self:effect:arcane-cascade')).toBe(true);
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        expect(getClassFeatureStrikeDamage(salvato(), rapier).flat.map(d => d.value)).toEqual([1]);
        await riposa();
        expect(getClassFeatureStrikeDamage(salvato(), rapier).flat).toEqual([]);
        expect(getEffectiveToggles(salvato()).has('self:effect:arcane-cascade')).toBe(false);
        expect(salvato().magusHybridStudy?.studyId).toBe('laughing-shadow');
    });
    it('consuma lo Stratagemma', async () => {
        await apriScheda(deviseStratagem(personaggio('Investigator'), 'orco'));
        expect(hasActiveStratagem(salvato())).toBe(true);
        await riposa();
        expect(hasActiveStratagem(salvato())).toBe(false);
    });
    it('chiude la finestra degli epiteti', async () => {
        await apriScheda(personaggio('Exemplar', { level: 7, exemplarIkons: { selectedIkons: ['scar-of-the-survivor'], epithetReady: true } }));
        await riposa();
        expect(salvato().exemplarIkons?.epithetReady).toBeFalsy();
        expect(salvato().exemplarIkons?.selectedIkons).toContain('scar-of-the-survivor');
    });
    it('termina la posizione del Monaco anche nella barra dei Colpi', async () => {
        await apriScheda(personaggio('Monk', { feats: [talento('Wolf Stance', 1)], activeToggles: ['stance:wolf-stance', 'held-object'],
            activeMonkStance: { stanceId: 'wolf-stance', stanceName: 'Wolf Stance' } }));
        await riposa();
        expect(salvato().activeMonkStance).toBeFalsy();
        expect(salvato().activeToggles).toEqual(['held-object']);
    });
    it('toglie Ferito solo ai servitori a PF pieni, eidolon compreso dopo la cura condivisa', async () => {
        const lupo = createAnimalCompanion('Lupo', 'wolf', 4);
        const corvo = createFamiliar('Corvo');
        const gufo = createFamiliar('Gufo');
        const angelo = createEidolon('Angelo', 'angel', 4);
        const pets = [lupo, corvo, gufo, angelo];
        await apriScheda(personaggio('Summoner', {
            level: 4, pets: pets.map(p => p === gufo ? { ...p, data: { ...p.data, hitPoints: { current: 1, max: 20 } } } : p),
            minionStates: Object.fromEntries(pets.map(p => [p.id, { conditions: [{ id: 'Yl48xTdMh3aeQYL2', value: 2 }] }])),
        }, c => ({ ...c, hitPoints: { ...c.hitPoints, current: c.hitPoints.max - 1 } })));
        await riposa();
        const c = salvato();
        expect(c.hitPoints.current).toBe(c.hitPoints.max);
        expect(Object.keys(c.minionStates ?? {})).toEqual([gufo.id]);
    });
});

describe('Prerequisiti nel piano', () => {
    it('il Guerriero vede la scelta salvata non valida e non può riprenderla', async () => {
        const focus = talento('Furious Focus', 6);
        await apriScheda(personaggio('Fighter', { level: 9, feats: [talento('Vicious Swing', 12)],
            fighterFlexibility: { temporaryFeats: [{ featId: focus.featId, level: 6, sourceDate: '2026-12-25' }], lastUpdateDate: '2026-12-25' },
        }));
        const riga = uno('[data-testid*="fighter-flexibility-0"]');
        expect.soft(riga.textContent).toContain('non valido');
        await premi(riga);
        expect(uno('.plan-choice-list').textContent).not.toContain('Rabbia Focalizzata');
        expect(salvato().fighterFlexibility?.temporaryFeats[0].featId).toBe(focus.featId);
        await riapri();
        await premi('[data-testid="open-class"]');
        await premi(conTesto('.fighter-tab', 'Versatilità'));
        const selezione = uno<HTMLSelectElement>('.temp-feat-select').selectedOptions[0];
        expect(selezione.textContent).toContain('non valido');
        expect(selezione.disabled).toBe(true);
    });
    it('Espandi il Portale al 9° non usa la Cinesi Base del 20°', async () => {
        const aria = getSpecializationsForClass(classe('Kineticist'))[0].options.find(g => getKineticistElementFromGateId(g.id) === 'air')!.id;
        const impulsi = getFeats().filter(f => f.level <= 9 && f.category === 'class' && f.traits.includes('impulse') && f.traits.includes('air') && !f.traits.includes('composite'));
        // Impulsi concede già l'azione Base Kinesis al 1°. Per isolare il talento serve un requisito di talento esplicito.
        const pack = getCustomPack();
        try {
            setCustomPack({ ...pack, feats: [{ id: 'custom:prova-cinesi', name: 'Prova Cinesi', category: 'class', level: 1,
                traits: ['kineticist'], actionType: 'passive', timesTakable: 1, effects: [], description: '',
                requirements: [{ type: 'feat', featName: 'Base Kinesis' }] }] });
            await apriScheda(personaggio('Kineticist', { level: 9, kineticistGateMode: 'single', classSpecializationId: aria,
                kineticistJunctions: { 9: { choice: 'expand_the_portal', newElementImpulseId: 'custom:prova-cinesi' } },
                feats: [...impulsi.map(f => talento(f.name, 1, 'bonus')), talento('Base Kinesis', 20, 'bonus')],
            }));
            const riga = uno('[data-testid*="kinetic-threshold-9-impulse"]');
            expect.soft(riga.textContent).toContain('non valido');
            await premi(riga);
            expect(uno('.plan-choice-list').textContent).toContain('Cinesi Estesa');
            expect(uno('.plan-choice-list').textContent).not.toContain('Prova Cinesi');
            expect(salvato().kineticistJunctions?.[9]?.newElementImpulseId).toBe('custom:prova-cinesi');
        } finally {
            setCustomPack(pack);
        }
    });
});

it('Onda Deviante solo per la reazione, una resistenza alla volta', async () => {
    await apriScheda(personaggio('Kineticist', { level: 6, feats: [talento('Deflecting Wave', 1)] }));
    expect(uno('.situational-header').getAttribute('aria-expanded')).toBe('true');
    const tipo = () => uno<HTMLSelectElement>('select', conTesto('.situational-roll label', 'Onda Deviante'));
    const spunta = () => uno('input', conTesto('.situational-group:not(.situational-roll)', 'Onda Deviante'));
    const resistenze = () => salvato().resistances.filter(r => ['fire', 'bludgeoning', 'acid', 'slashing'].includes(r.type)).map(r => [r.type, r.value]);
    await scrivi(tipo(), 'fire');
    expect(resistenze()).toEqual([]);
    await premi(spunta());
    expect(resistenze()).toEqual([['fire', 12]]);
    await scrivi(tipo(), 'bludgeoning');
    expect(resistenze()).toEqual([['bludgeoning', 6]]);
    await premi(spunta());
    expect(resistenze()).toEqual([]);
    await scrivi(tipo(), 'acid');
    await premi(spunta());
    expect(resistenze()).toEqual([['acid', 12]]);
    await scrivi(tipo(), 'slashing');
    expect(resistenze()).toEqual([['slashing', 6]]);
    await riposa();
    expect(resistenze()).toEqual([]);
    expect(tipo().value).toBe('slashing');
});

it('Prevenire la Maledizione conserva entrambe le descrizioni dopo il riposo', async () => {
    await apriScheda(personaggio('Oracle', { level: 14, feats: [talento('Forestall Curse', 14)] }));
    await riposa();
    await scheda('resources');
    const risorsa = salvato().customResources.find(r => r.id === 'forestall-curse');
    expect(risorsa?.description).toContain('Once per day');
    expect(risorsa?.description).toContain('Una volta al giorno');
});

const su = () => premi('[data-testid="level-up"]');
const giu = () => premi('.level-controls .level-btn');

describe('Scudo Benedetto', () => {
    // Vecchia scheda, senza storico dei PF della benedizione.
    const campione = (level: number, currentHp: number) => ({
        ...personaggio('Champion', { level, championData: { blessingSelections: ['blessed-shield'] } }),
        equippedShield: getShields().find(s => s.name === 'Steel Shield')!.id,
        shieldState: { raised: false, currentHp },
    });
    const leggi = (hp: string) => expect(uno('.shield-hp-header').textContent).toContain(hp);

    it('al 7° scegliere e rimuovere Scudo Benedetto porta lo scudo intero da 20 a 72 e ritorno', async () => {
        await apriScheda({ ...campione(7, 20), championData: undefined });
        await premi('[data-testid="open-class"]');
        await premi(conTesto('.champion-tab', 'Benedizioni'));
        const cambia = () => premi(uno('button', conTesto('.blessing-card', 'Scudo Benedetto')));
        await cambia();
        expect(salvato().shieldState?.currentHp).toBe(72);
        await cambia();
        expect(salvato().shieldState?.currentHp).toBe(20);
    });

    it('lo scudo intero segue la benedizione e i danni restano dopo ricarica e cambio di livello', async () => {
        await apriScheda(campione(2, 20));
        await scheda('defense');
        leggi('20/20');
        await su();
        leggi('64/64');
        await premi(tutti('.shield-hp-controls .damage')[1]);
        leggi('59/64');
        await giu();
        leggi('15/20');
        await riapri();
        await scheda('defense');
        await su();
        leggi('59/64');
    });

    it('al 10° 84/84, sotto il 10° mai sopra il massimo', async () => {
        await apriScheda(campione(9, 72));
        await scheda('defense');
        await su();
        leggi('84/84');
        await giu();
        leggi('72/72');
    });

    it('danni maggiori del massimo ridotto e vecchi PF salvati', async () => {
        await apriScheda(campione(7, 5));
        await scheda('defense');
        leggi('5/72');
        await giu();
        leggi('0/64');
        await su();
        leggi('5/72');
    });

    it('il bracciale mostra gli stessi PF della barriera appena attivata', async () => {
        await apriScheda(personaggio('Champion', {
            level: 7, championData: { blessingSelections: ['blessed-shield'] },
            equipment: [{ id: 'PXFOaYTT9Bus9uKC', instanceId: 'br', name: 'Hardlight Buckler', bulk: 0, worn: true, invested: true }],
        }));
        await scheda('gear');
        await premi('.gear-item');
        await premi(pulsante('Attiva', uno('.hardlight-barrier')));
        expect(salvato().shieldState?.currentHp).toBe(76);
        expect(uno('.hardlight-barrier').textContent).toContain('76/76');
        await premi(pulsante('Termina la barriera', uno('.hardlight-barrier')));
        await riapri();
        await giu();
        await su();
        await su();
        await su();
        await su();
        await scheda('gear');
        await premi('.gear-item');
        await premi(pulsante('Attiva', uno('.hardlight-barrier')));
        expect(uno('.hardlight-barrier').textContent).toContain('88/88');
    });
});
