// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { ancestries, getFeats, getShields, getWeapons } from '../data';
import { calculateWeaponDamage, getAbilityModifier } from '../utils/pf2e-math';
import { buildPrintPage1 } from '../utils/printSheet';
import { applyGiftToCharacter } from '../utils/sessionGift';
import { applySale } from '../utils/sellItems';
import { keepEquippedDefenseItem, equipShieldFromInventory } from '../utils/defenseEquip';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { getClassFeatureStrikeDamage } from '../utils/classFeatureStrikes';
import { getKineticistElementFromGateId, getSpecializationsForClass } from '../data/classSpecializations';
import { createAnimalCompanion, createEidolon, createFamiliar } from '../data/pets';
import { getEffectiveToggles } from '../utils/situationalToggles';
import { FEATHERLIGHT_FLETCHING_ID } from '../utils/rangeToggles';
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
    for (const ali of ['Gremlin Aviator', "Hero's Wings"]) {
        it(`conserva il volo di ${ali} con Winged Warrior dopo la riapertura`, async () => {
            const ancestryId = ancestries.find(a => a.name === (ali === 'Gremlin Aviator' ? 'Gremlin' : 'Sprite'))!.id;
            const pg = personaggio('Fighter', { level: 17, ancestryId, feats: [
                talento(ali, 9, 'ancestry'), talento('Winged Warrior Dedication', 2),
            ], activeToggles: ['winged-warrior-dedication-fly-bonus'] });
            await apriScheda(pg);
            expect(salvato().speed.fly).toBe(30);
            await riposa();
            await riapri();
            expect(salvato().speed.fly).toBe(30);
        });
    }

    it('spegne i bonus del prossimo tiro e le caselle esterne, conserva scelte, forme e contesto', async () => {
        const keep = ['demon-hunter', 'held-object', 'change-shape:hybrid', 'off:commanders-banner', 'unstable-malfunction'];
        const brief = ['self:effect:monster-warden-ac', 'self:effect:monster-warden-save', 'self:effect:esoteric-warden',
            'self:effect:esoteric-warden-critical-success', 'self:effect:tome-adept', 'self:effect:champions-resistance',
            'self:effect:inhale-exhale', 'perfected-form', 'alchemist:expanded-splash', 'raise-haft',
            'self:effect:mimic-protections', 'ghoul-satiated', 'ghoul-fully-satiated', 'lit-torch', 'lit-fire-poi',
            'innate-state:curse-maelstrom', 'finisher:dual', 'spell-trickster:agile-hand', 'entity-is-aiding',
            'lieutenants-sash', 'one-with-the-spirits-damage', 'sanguine-mastery', 'self:effect:channel-draconic-essence'];
        await apriScheda(personaggio('Guardian', { level: 20, feats: [talento('Raise Haft', 2)], activeToggles: [...keep, ...brief] }));
        expect(salvato().activeToggles).toEqual([...keep, ...brief]);
        await riposa();
        await riapri();
        expect(salvato().activeToggles).toEqual(keep);
    });

    for (const [classe, nome, atom, bonus] of [
        ['Fighter', 'Dueling Parry', 'dueling-parry', 2],
        ['Animist', 'Channeled Protection', 'channeled-protection', 1],
        ['Animist', 'Channeled Protection', 'channeled-protection-7th', 2],
    ] as const) {
        it(`toglie il bonus alla CA di ${atom}`, async () => {
            const base = personaggio(classe, { level: 16, feats: [talento(nome, 10)] });
            const ca = buildPrintPage1(base, 'it').ac.total;
            // Come per una spunta in scheda, il bonus va calcolato prima di salvare il PG di partenza.
            await apriScheda(prepareCharacterUpdate({ ...base, activeToggles: ['self:effect:' + atom] }));
            expect(Number(uno('.survival-ac .ac-value').textContent)).toBe(ca + bonus);
            expect(buildPrintPage1(salvato(), 'it').ac.total).toBe(ca + bonus);
            await riposa();
            expect(Number(uno('.survival-ac .ac-value').textContent)).toBe(ca);
            expect(buildPrintPage1(salvato(), 'it').ac.total).toBe(ca);
        });
    }
    for (const [classe, atom] of [['Inventor', 'overdrive-critical-success'], ['Champion', 'smite']]) {
        it(`toglie il danno di ${atom}`, async () => {
            const base = personaggio(classe, { level: 12, feats: classe === 'Champion' ? [talento('Smite', 6)] : [] });
            const spada = getWeapons().find(w => w.name === 'Longsword')!;
            const danno = calculateWeaponDamage(base, spada);
            await apriScheda(prepareCharacterUpdate({ ...base, activeToggles: ['self:effect:' + atom] }));
            expect(calculateWeaponDamage(salvato(), spada)).not.toEqual(danno);
            await riposa();
            expect(calculateWeaponDamage(salvato(), spada)).toEqual(danno);
        });
    }
    it('spegne Unexpected Shift e le due spunte di Relinquish Control, conserva il contesto', async () => {
        const mondo = ['held-object', 'lighting:darkness', 'self:effect:hunt-prey'];
        await apriScheda(personaggio('Animist', { level: 10, feats: [talento('Unexpected Shift', 1), talento('Relinquish Control', 2)],
            activeToggles: [...mondo, 'unexpected-shift', 'self:effect:relinquish-control', 'self:effect:relinquish-control-save'] }));
        expect(salvato().resistances).toMatchObject([{ type: 'all-damage', value: 10 }]);
        await riposa();
        expect(salvato().resistances).toEqual([]);
        expect(salvato().activeToggles).toEqual(mondo);
    });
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

describe('Fine incontro', () => {
    for (const breve of [false, true]) {
        it(`toglie la Panache ${breve ? 'breve' : 'di incontro'} anche alla riapertura`, async () => {
            await apriScheda(personaggio('Swashbuckler', { activeToggles: ['held-object'] }));
            const apri = async () => {
                await premi('[data-testid="open-class"]');
                await premi(conTesto('.swashbuckler-tab', 'Panache'));
            };
            await apri();
            if (breve) await premi('.panache-actions input');
            await premi('.panache-actions .btn-primary');
            expect(uno('.panache-title').textContent).toContain('Hai Panache');
            expect(getEffectiveToggles(salvato()).has('self:effect:panache')).toBe(true);
            await riapri();
            await premi(pulsante('Fine incontro'));
            await premi('.turn-controls-confirm');
            await riapri();
            await apri();
            expect(uno('.panache-title').textContent).toContain('Non hai Panache');
            expect(salvato().swashbucklerPanache?.hasPanache).toBe(false);
            expect(getEffectiveToggles(salvato()).has('self:effect:panache')).toBe(false);
            expect(salvato().activeToggles).toEqual(['held-object']);
        });
    }

    for (const [classe, nome, slug] of [
        ['Fighter', 'Point Blank Stance', 'point-blank-stance'],
        ['Monk', 'Mountain Stance', 'mountain-stance'],
    ]) {
        it(`termina ${nome} e le posizioni di archetipo anche dopo riapertura`, async () => {
            const pg = personaggio(classe, { level: 10, feats: [talento(nome, 1)],
                activeToggles: ['held-object', 'stance:claw-stance', 'self:effect:mimic-protections', 'self:effect:jotuns-battle-stance'],
                ...(classe === 'Fighter' ? { activeFighterStance: slug } : { activeMonkStance: { stanceId: slug, stanceName: nome } }),
            });
            await apriScheda(pg);
            expect(getEffectiveToggles(salvato()).has('stance:' + slug)).toBe(true);
            await premi(pulsante('Fine incontro'));
            await premi('.turn-controls-confirm');
            await riapri();
            expect.soft(getEffectiveToggles(salvato()).has('stance:' + slug)).toBe(false);
            expect(salvato().activeToggles).toEqual(['held-object']);
        });
    }
});

describe('Prerequisiti nel piano', () => {
    it('Versatilità mantiene la resistenza mentale 4 di Pain Tolerance alla riapertura', async () => {
        await apriScheda(personaggio('Fighter', { level: 9 }));
        await premi('[data-testid="open-class"]');
        await premi(conTesto('.fighter-tab', 'Versatilità'));
        const id = talento('Pain Tolerance', 6).featId;
        await scrivi(uno<HTMLSelectElement>('.temp-feat-select'), id);
        const verifica = () => {
            expect(salvato().resistances).toContainEqual(expect.objectContaining({ type: 'mental', value: 4 }));
            expect(salvato().feats.filter(f => f.grantedBy === 'combat-flexibility').map(f => f.featId)).toEqual([id]);
        };
        verifica();
        await riapri();
        verifica();
        await giu();
        expect(salvato().resistances).toEqual([]);
        await su();
        verifica();
    });

    it('Versatilità sospende e ripristina la seconda scelta quando cambia la prima', async () => {
        const first = talento('Lunge', 2);
        const second = talento('Lunging Stance', 12);
        await apriScheda(personaggio('Fighter', { level: 15, activeFighterStance: 'lunging-stance',
            fighterFlexibility: { temporaryFeats: [first, second].map(({ featId, level }) =>
                ({ featId, level, sourceDate: '2026-12-25' })), lastUpdateDate: '2026-12-25' },
        }));
        const attiva = () => getEffectiveToggles(salvato()).has('stance:lunging-stance');
        const apri = async () => {
            await premi('[data-testid="open-class"]');
            await premi(conTesto('.fighter-tab', 'Versatilità'));
        };
        const cambia = (id: string) => scrivi(uno<HTMLSelectElement>('.temp-feat-select'), id);
        expect(attiva()).toBe(true);
        await apri();
        await cambia(talento('Vicious Swing', 1).featId);
        expect(tutti<HTMLSelectElement>('.temp-feat-select')[1].selectedOptions[0].disabled).toBe(true);
        expect.soft(attiva()).toBe(false);
        await riapri();
        expect(uno('[data-testid*="fighter-flexibility-1"]').textContent).toContain('non valido');
        expect(salvato().fighterFlexibility?.temporaryFeats[1].featId).toBe(second.featId);
        expect.soft(attiva()).toBe(false);
        await apri();
        await cambia(first.featId);
        expect(attiva()).toBe(true);
        await riapri();
        await giu();
        expect(attiva()).toBe(false);
        await su();
        expect(attiva()).toBe(true);
    });

    for (const [level, position, taken] of [[12, 0, 10], [16, 1, 16], [20, 1, 18]]) {
        it(`Versatilità al ${level}° usa anche il requisito del ${taken}° nella casella ${position + 1}`, async () => {
            const focus = talento('Furious Focus', 6);
            await apriScheda(personaggio('Fighter', { level, feats: [talento('Vicious Swing', taken)],
                fighterFlexibility: { temporaryFeats: Array.from({ length: position + 1 }, (_, i) =>
                    ({ featId: i === position ? focus.featId : '', level: i === position ? 6 : 0, sourceDate: '2026-12-25' })),
                lastUpdateDate: '2026-12-25' },
            }));
            const riga = uno(`[data-testid*="fighter-flexibility-${position}"]`);
            expect.soft(riga.textContent).not.toContain('non valido');
            await premi(riga);
            expect(uno('.plan-choice-list').textContent).toContain('Rabbia Focalizzata');
            await riapri();
            await premi('[data-testid="open-class"]');
            await premi(conTesto('.fighter-tab', 'Versatilità'));
            const scelta = (tutti('.temp-feat-select')[position] as HTMLSelectElement).selectedOptions[0];
            expect(scelta.textContent).toContain('Rabbia Focalizzata');
            expect(scelta.disabled).toBe(false);
        });
    }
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
            await riapri();
            for (let i = 9; i < 20; i++) await su();
            await premi('[data-testid*="kinetic-threshold-9-impulse"]');
            expect(uno('.plan-choice-list').textContent).not.toContain('Prova Cinesi');
        } finally {
            setCustomPack(pack);
        }
    });
});

for (const [classe, nome, label, level, scelta, altra] of [
    ['Kineticist', 'Consume Power', 'Consumare Potere', 6, 'fire', 'sonic'],
    ['Fighter', 'Withstand the Storm', 'Resistere alla Tempesta', 5, 'cold', 'poison'],
    ['Monk', 'Dodging Roll', 'Capriola Schivante', 12, 'in', 'out'],
] as const) {
    it(`${nome} richiede scelta e spunta, al riposo resta solo la scelta`, async () => {
        await apriScheda(personaggio(classe, { level, feats: [talento(nome, level)] }));
        const tipo = () => uno<HTMLSelectElement>('select', conTesto('.situational-roll label', label));
        const spunta = () => uno('input', conTesto('.situational-group:not(.situational-roll)', label));
        const res = () => salvato().resistances.map(r => [r.type, r.value, !!r.conditional]);
        expect(res()).toEqual([]);
        await scrivi(tipo(), scelta);
        expect(res()).toEqual([]);
        await premi(spunta());
        expect(res()).toEqual([[classe === 'Monk' ? 'all-damage' : scelta, level, false]]);
        await scrivi(tipo(), altra);
        expect(res()).toEqual([classe === 'Monk' ? ['all-damage', level + getAbilityModifier(salvato().abilityScores.dex), false] : [altra, level, false]]);
        await riposa();
        expect(res()).toEqual([]);
        await riapri();
        expect(tipo().value).toBe(altra);
        expect(res()).toEqual([]);
    });
}

it('l’impennaggio mostra lo stesso nome nel titolo e nella gittata, anche dopo la riapertura', async () => {
    const weapons = [
        ["Alchemist's Fire (Lesser)", "Fuoco dell'Alchimista (Inferiore)"],
        ['Double-Barreled Pistol', 'Pistola a Doppia Canna'],
        ["Filcher's Fork", 'Forca del Borsaiolo'],
    ];
    const items = [{ id: FEATHERLIGHT_FLETCHING_ID, name: 'Featherlight Fletching' },
        ...weapons.map(([name]) => getWeapons().find(w => w.name === name)!)];
    await apriScheda(personaggio('Fighter', { equipment: items.map(({ id, name }) =>
        ({ id, name, bulk: 0, instanceId: id, worn: false, invested: false })) }));
    const row = (name: string) => conTesto('.situational-group:not(.situational-roll)', name);
    for (const [, name] of weapons) {
        expect(uno('.situational-toggle strong', row(name)).textContent).toBe(name);
        expect(uno('li', row(name)).textContent).toContain(name);
    }
    await premi(uno('input', row(weapons[0][1])));
    await riapri();
    expect(uno<HTMLInputElement>('input', row(weapons[0][1])).checked).toBe(true);
    expect(uno('.situational-toggle strong', row(weapons[0][1])).textContent).toBe(weapons[0][1]);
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

    it('dopo la vendita dell’ultimo scudo lo storico sparisce anche a parità di livello', async () => {
        const pg = campione(7, 67);
        const conScudo = prepareCharacterUpdate({ ...pg, equippedShieldInstanceId: 'scudo',
            equipment: [{ id: pg.equippedShield, name: 'Steel Shield', bulk: 1, instanceId: 'scudo', worn: false, invested: false }] });
        expect(conScudo.shieldHpBlessing).toBeTruthy();
        const venduto = prepareCharacterUpdate(applySale(conScudo, [{ key: 'scudo', quantity: 1 }]));
        expect(venduto.equippedShield).toBeUndefined();
        expect.soft(venduto.shieldHpBlessing).toBeUndefined();
        await apriScheda(venduto);
        await giu();
        await su();
        await riposa();
        await riapri();
        expect(salvato().shieldHpBlessing).toBeUndefined();
    });

    it('mantiene il riferimento dei PF riposti fino alla rimozione dell’ultima copia', async () => {
        const pg = prepareCharacterUpdate({ ...campione(7, 67), shieldHpBlessing: 2 });
        const acciaio = getShields().find(s => s.id === pg.equippedShield)!;
        const riposto = prepareCharacterUpdate({ ...keepEquippedDefenseItem(pg, 'shield'), equippedShield: undefined, shieldState: undefined });
        expect(riposto.shieldHpBlessing).toBe(2);
        const sotto = prepareCharacterUpdate({ ...riposto, level: 6 });
        expect(equipShieldFromInventory(sotto, acciaio).shieldState?.currentHp).toBe(59);
        const rimosso = prepareCharacterUpdate({ ...sotto, equipment: [] });
        expect(rimosso).not.toHaveProperty('shieldHpBlessing');
        await apriScheda(rimosso);
        await su();
        await giu();
        await riapri();
        expect(salvato()).not.toHaveProperty('shieldHpBlessing');
    });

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

    for (const altro of [false, true]) {
        it(`i 5 danni dello scudo ricevuto restano 5, altro scudo: ${altro}`, async () => {
            const acciaio = getShields().find(s => s.name === 'Steel Shield')!;
            const base = altro ? prepareCharacterUpdate(campione(7, 72)) : personaggio('Champion', { level: 7, championData: { blessingSelections: ['blessed-shield'] } });
            const ricevuto = applyGiftToCharacter(base, { id: 'dono', fromName: 'GM', item: {
                id: acciaio.id, name: acciaio.name, bulk: acciaio.bulk, customization: { currentHP: 15 },
            } }, 'nuovo', '2026-12-26');
            await apriScheda(prepareCharacterUpdate(ricevuto));
            await scheda('gear');
            await premi(tutti('.gear-item').at(-1)!);
            await premi(altro ? 'button.swap-btn' : 'button.restore-btn');
            expect(salvato().equippedShieldInstanceId).toBe('nuovo');
            await riapri();
            await scheda('defense');
            leggi('67/72');
        });
    }

    it('il bracciale mostra gli stessi PF della barriera appena attivata', async () => {
        await apriScheda(personaggio('Champion', {
            level: 7, championData: { blessingSelections: ['blessed-shield'] },
            equipment: [{ id: 'PXFOaYTT9Bus9uKC', instanceId: 'br', name: 'Hardlight Buckler', bulk: 0, worn: true, invested: true }],
        }));
        await scheda('gear');
        await premi('.gear-item');
        await premi(pulsante('Attiva', uno('.hardlight-barrier')));
        expect(salvato().shieldState?.currentHp).toBe(24);
        expect(uno('.hardlight-barrier').textContent).toContain('24/24');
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
        expect(uno('.hardlight-barrier').textContent).toContain('24/24');
        await riapri();
        await premi('[data-testid="open-class"]');
        await premi(conTesto('.champion-tab', 'Benedizioni'));
        expect(conTesto('.blessing-card', 'Scudo Benedetto').querySelector('.blessing-note')).toBeNull();
    });
});
