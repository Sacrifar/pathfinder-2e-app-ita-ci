// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { emptyCustomPack, exportCustomPackJson, importCustomPackJson, resetCustomPackCache, setCustomPack } from '../utils/customPack';
import { getCraftingFormulaItems } from '../utils/alchemicalCraftingFormulas';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { ancestries, getConditions, getSpells } from '../data';
import { getCustomExtraDamageDice, getCustomMaxDexCapBonus } from '../utils/customEffects';
import { getCharacterSize } from '../utils/recalcMovementSenses';
import { createAnimalCompanion, createFamiliar } from '../data/pets';
import { getClassIdByName } from '../data/classMetadata';
import { getSessionMinions } from '../utils/sessionMinions';
import { getConditionSlug } from '../utils/conditionModifiers';
import { buildCustomBuffDef, upsertCustomBuffDef } from '../utils/customBuffLibrary';
import { apriScheda, chiudiPagina, conTesto, guerriero, monete, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    resetCustomPackCache();
    vi.stubGlobal('alert', vi.fn());
    vi.stubGlobal('confirm', vi.fn(() => true));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(async () => { await chiudiPagina(); resetCustomPackCache(); });

const ca = () => Number(uno('.survival-ac .ac-value').textContent);

function telefono() {
    const match = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
}

for (const mobile of [false, true]) describe(mobile ? 'Telefono' : 'Computer', () => {
    it('l’ultima carta visibile sospende tutti gli effetti e il tempo del modello, anche cambiando livello', async () => {
        if (mobile) telefono();
        const spellId = getSpells().find(s => s.name === 'Shield')!.id;
        upsertCustomBuffDef(buildCustomBuffDef({ name: 'Riparo', duration: 3, effects: [
            { kind: 'bonus', target: 'save', save: 'will', value: 1, bonusType: 'status', minLevel: 2 },
            { kind: 'bonus', target: 'ac', value: 2, bonusType: 'status' },
            { kind: 'resistance', damageType: 'fire', value: 5 },
            { kind: 'weakness', damageType: 'cold', value: 3 },
            { kind: 'immunity', immunityType: 'poison' },
            { kind: 'speed', move: 'fly', value: 15 },
            { kind: 'sense', sense: 'tremorsense' },
            { kind: 'temp-hp', value: 7 },
            { kind: 'bonus', target: 'max-hp', value: 4, bonusType: 'untyped' },
            { kind: 'trained-skill', skill: 'Occultism' },
            { kind: 'set-proficiency', category: 'perception', rank: 'master' },
            { kind: 'language', language: 'Sylvan' },
            { kind: 'size', size: 'large' },
            { kind: 'ability-modifier', ability: 'int', value: 1 },
            { kind: 'max-dex-cap', value: 2 },
            { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire' },
            { kind: 'innate-spell', spellId, tradition: 'arcane' },
            { kind: 'focus-spell', spellId },
            { kind: 'focus-point', value: 1 },
        ] })!);
        const base = guerriero({ ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        const controlla = (attivo: boolean) => {
            const c = salvato();
            const effetti = {
                fuoco: c.resistances?.some(r => r.type === 'Fire' && r.value === 5),
                freddo: c.weaknesses?.some(r => r.type === 'Cold' && r.value === 3),
                veleno: c.immunities?.some(r => r.type === 'Poison'),
                volo: c.speed.fly === 15, senso: c.senses?.includes('tremorsense'),
                temporanei: c.hitPoints.temporary === 7, massimi: c.hitPoints.max === base.hitPoints.max + 4,
                occultismo: c.skills.some(s => s.name === 'Occultism' && s.proficiency === 'trained'),
                percezione: c.perception === 'master', lingua: c.languages?.includes('Sylvan'),
                taglia: getCharacterSize(c) === 'large', int: c.abilityScores.int === base.abilityScores.int + 2,
                destrezza: getCustomMaxDexCapBonus(c) === 2, danni: getCustomExtraDamageDice(c).length === 1,
                innato: c.spellcasting?.innateSpells?.some(s => s.spellId === spellId),
                focalizzato: c.spellcasting?.focusSpells?.includes(spellId), punti: c.spellcasting?.focusPool?.max === 1,
            };
            for (const [tipo, valore] of Object.entries(effetti)) expect.soft(valore ?? false, tipo).toBe(attivo);
        };
        const stato = async () => { if (mobile) await premi(pulsante('Stato')); };
        const turno = async (azione: string) => {
            if (mobile) await premi(pulsante('Azioni'));
            await premi(pulsante(azione));
            await stato();
        };
        const livello = async (su: boolean) => {
            if (mobile) await premi(pulsante('Altro'));
            await premi(tutti(mobile ? '.phone-level button' : '.topbar-right .level-btn')[Number(su)]);
            await stato();
        };
        const carte = () => tutti(mobile ? '.mobile-buff' : '.active-effect-card.buff');
        const spunta = () => premi(uno('input[type=checkbox]', carte()[0]));
        await apriScheda(base);
        await stato();
        await premi(pulsante(mobile ? 'Aggiungi bonus personalizzato' : '+Bonus'));
        await premi(pulsante(/Libreria \(1\)/));
        await premi(pulsante('Applica', uno('.custom-buff-library')));
        controlla(true);
        await turno('Fine turno');
        await spunta();
        await riapri();
        await stato();
        expect(carte()).toHaveLength(1);
        controlla(false);
        await turno('Inizio turno');
        expect(salvato().customBuffs?.[0].duration).toBe(3);
        await livello(true);
        expect(carte()).toHaveLength(2);
        expect(salvato().speed.fly).toBe(15);
        await livello(false);
        controlla(false);
        await spunta();
        controlla(true);
        await turno('Inizio turno');
        expect(salvato().customBuffs?.[0].duration).toBe(2);
    });

    it('mantiene le spunte distinte del modello alla riapertura', async () => {
        if (mobile) telefono();
        upsertCustomBuffDef(buildCustomBuffDef({ name: 'Doppio', duration: 1, effects: [
            { kind: 'bonus', target: 'ac', value: 2, bonusType: 'status' },
            { kind: 'bonus', target: 'save', save: 'will', value: 1, bonusType: 'status' },
        ] })!);
        await apriScheda(guerriero());
        if (mobile) await premi(pulsante('Stato'));
        const carte = () => tutti(mobile ? '.mobile-buff' : '.active-effect-card.buff');
        const spunta = (n: number) => uno<HTMLInputElement>('input[type=checkbox]', carte().find(c => c.textContent?.includes('+' + n))!);
        await premi(pulsante(mobile ? 'Aggiungi bonus personalizzato' : '+Bonus'));
        await premi(pulsante(/Libreria \(1\)/));
        await premi(pulsante('Applica', uno('.custom-buff-library')));
        await premi(spunta(2));
        await riapri();
        if (mobile) await premi(pulsante('Stato'));
        expect(carte()).toHaveLength(2);
        expect(spunta(2).checked).toBe(false);
        expect(spunta(1).checked).toBe(true);
        expect(salvato().buffs.filter(b => b.name === 'Doppio').map(b => b.selector)).toEqual(['will']);
        await premi(spunta(2));
        await premi(spunta(1));
        await premi(uno(mobile ? '.mobile-number-controls button' : '.duration-control button', carte()[0]));
        expect(salvato().customBuffs?.[0].duration).toBe(0);
        expect(salvato().buffs.filter(b => b.name === 'Doppio').map(b => b.selector)).toEqual(['ac']);
    });

    it('il riposo toglie Spaventato e Stordito con valore e conserva le condizioni senza termine', async () => {
        if (mobile) telefono();
        const conditions = [{ id: 'sickened', value: 1 }, { id: 'slowed', value: 1 }, { id: 'prone' }];
        await apriScheda(guerriero({ conditions: [...conditions, { id: getConditions().find(c => c.name === 'Frightened')!.id, value: 3 },
            { id: 'stunned', value: 4 }, { id: 'clumsy', value: 1, duration: 4800 },
            { id: getConditions().find(c => c.name === 'Persistent Damage')!.id }] }));
        if (mobile) await premi(pulsante('Altro'));
        await premi(pulsante('Riposo'));
        await premi(pulsante('Riposo lungo'));
        await premi(pulsante(/Esegui Riposo Lungo/));
        await riapri();
        expect(salvato().conditions).toEqual(conditions);
        if (mobile) await premi(pulsante('Stato'));
        expect(tutti('.active-effect-card.condition:not(.granted-condition) .effect-name').map(c => c.textContent))
            .toEqual(['Nauseato', 'Rallentato', 'Prono']);
        expect(uno('.granted-condition').textContent).toContain('Impreparato');
    });

    it('il riposo risveglia solo i compagni a zero e toglie Ferito a PF pieni', async () => {
        if (mobile) telefono();
        const pets = [createAnimalCompanion('Bruno', 'bear', 3), createFamiliar('Pip'), createFamiliar('Sonno'), createFamiliar('Sano')]
            .map((pet, i) => ({ ...pet, data: { ...pet.data, hitPoints: { current: [0, 0, 14, 15][i], max: i ? 15 : 32 } } }));
        const senzaPFRegistrati = createFamiliar('Vecchia scheda');
        const dying = { id: getConditions().find(c => c.name === 'Dying')!.id, value: 1 };
        const asleep = { id: 'unconscious' };
        const wounded = { id: 'wounded', value: 1 };
        await apriScheda(guerriero({ level: 3, classId: getClassIdByName('Ranger')!, pets: [...pets, senzaPFRegistrati],
            feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class' }],
            rangerCompanion: { companionTypeId: 'wolf', separateFromPets: true, hitPoints: { current: 0, max: 30 } },
            minionStates: {
                'class-companion-ranger': { conditions: [dying, asleep] },
                [pets[0].id]: { conditions: [dying, { id: 'dying' }, asleep, wounded, { id: 'prone' }] },
                [pets[1].id]: { conditions: [asleep], ticks: ['scelta'] },
                [pets[2].id]: { conditions: [asleep, wounded] },
                [pets[3].id]: { conditions: [wounded] },
                [senzaPFRegistrati.id]: { conditions: [wounded] },
            },
        }));
        if (mobile) await premi(pulsante('Altro'));
        await premi(pulsante('Riposo'));
        await premi(pulsante('Riposo lungo'));
        await premi(pulsante(/Esegui Riposo Lungo/));
        await riapri();
        const c = salvato();
        expect(getSessionMinions(c).map(p => p.hp)).toEqual([6, 6, 3, 15, 15, 15]);
        const condizioni = (id: string) => c.minionStates?.[id]?.conditions?.map(x => [getConditionSlug(x.id), x.value]);
        expect.soft(condizioni('class-companion-ranger')).toEqual([['wounded', 1], ['prone', undefined]]);
        expect.soft(condizioni(pets[0].id)).toEqual([['wounded', 2], ['prone', undefined]]);
        expect.soft(condizioni(pets[1].id)).toEqual([['prone', undefined]]);
        expect.soft(c.minionStates?.[pets[1].id]?.ticks).toEqual(['scelta']);
        expect.soft(condizioni(pets[2].id)).toEqual([['unconscious', undefined]]);
        expect.soft(c.minionStates?.[pets[3].id]).toBeUndefined();
        expect.soft(c.minionStates?.[senzaPFRegistrati.id]).toBeUndefined();
    });

    it('L7 una cura a PF positivi sveglia solo la carta curata e conserva le altre condizioni', async () => {
        if (mobile) telefono();
        const pets = [createAnimalCompanion('Bruno', 'bear', 3), createFamiliar('Pip'), createFamiliar('Pieno')]
            .map((pet, i) => ({ ...pet, data: { ...pet.data, hitPoints: { current: i === 2 ? 15 : 4, max: i ? 15 : 32 } } }));
        const ids = ['class-companion-ranger', ...pets.map(p => p.id)];
        const raw = getConditions().find(c => c.name === 'Unconscious')!.id;
        await apriScheda(guerriero({ level: 3, classId: getClassIdByName('Ranger')!, pets,
            feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class' }],
            rangerCompanion: { companionTypeId: 'wolf', name: 'Zanna', separateFromPets: true, hitPoints: { current: 4, max: 30 } },
            minionStates: Object.fromEntries(ids.map(id => [id, {
                conditions: [{ id: 'unconscious' }, { id: raw }, { id: 'wounded', value: 1 }, { id: 'sleep', duration: 3 }],
                ticks: ['scelta'],
            }])),
        }));
        if (mobile) {
            await premi(pulsante('Altro'));
            await premi(pulsante('Compagni'));
        } else await scheda('pets');
        const stati = (id: string) => salvato().minionStates?.[id]?.conditions?.map(c => getConditionSlug(c.id));
        for (const [i, nome] of ['Zanna', 'Bruno', 'Pip', 'Pieno'].entries()) {
            const carta = i === 0 ? uno('.pet-card:has(.pet-class-name)') : conTesto('.pet-card', nome);
            expect(stati(ids[i])).toContain('unconscious');
            await premi(pulsante('+1 PF', carta));
            expect.soft(tutti('.minion-effects-name', carta).map(el => el.textContent)).toContain('Prono');
            expect.soft(stati(ids[i])).toEqual(['wounded', 'sleep', 'prone']);
        }
        await riapri();
        expect(getSessionMinions(salvato()).map(p => p.hp)).toEqual([5, 5, 5, 15]);
        for (const id of ids) {
            expect.soft(stati(id)).toEqual(['wounded', 'sleep', 'prone']);
            expect(salvato().minionStates?.[id]?.ticks).toEqual(['scelta']);
        }
    });

    it('le carte di animale manuale e famiglio curano da zero una volta sola anche a PF pieni', async () => {
        if (mobile) telefono();
        const pets = [createAnimalCompanion('Bruno', 'bear', 1), createFamiliar('Pip')]
            .map((pet, i) => ({ ...pet, data: { ...pet.data, hitPoints: { current: 0, max: i ? 5 : 16 } } }));
        const condizione = (name: string) => getConditions().find(c => c.name === name)!.id;
        const dying = condizione('Dying');
        await apriScheda(guerriero({ pets, minionStates: {
            [pets[0].id]: { conditions: [{ id: dying, value: 1 }, { id: condizione('Unconscious') }, { id: condizione('Wounded'), value: 1 }] },
            [pets[1].id]: { conditions: [{ id: dying, value: 2 }, { id: 'unconscious' }], ticks: ['scelta'] },
        } }));
        if (mobile) {
            await premi(pulsante('Altro'));
            await premi(pulsante('Compagni'));
        } else await scheda('pets');
        const carta = (nome: string) => conTesto('.pet-card', nome);
        const cura = (nome: string, comando: string) => premi(pulsante(comando, carta(nome)));
        const condizioni = (nome: string) => tutti('.minion-effects-name', carta(nome)).map(n => n.textContent);
        await cura('Bruno', '−1 PF');
        expect(condizioni('Bruno')).toContain('Morente 1');
        await cura('Bruno', '+1 PF');
        await cura('Bruno', '+1 PF');
        expect.soft(condizioni('Bruno')).toEqual(['Ferito 2', 'Prono']);
        expect(condizioni('Pip')).toContain('Morente 2');
        await cura('Pip', '+5 PF');
        expect.soft(condizioni('Pip')).toEqual(['Ferito 1', 'Prono']);
        await riapri();
        const c = salvato();
        expect(getSessionMinions(c).map(p => p.hp)).toEqual([2, 5]);
        expect(c.minionStates?.[pets[1].id]?.ticks).toEqual(['scelta']);
        expect(pets.map(p => c.minionStates?.[p.id]?.conditions?.map(x => getConditionSlug(x.id))))
            .toEqual([['wounded', 'prone'], ['wounded', 'prone']]);
    });

    it('mostra e salva il recupero dei compagni e del famiglio senza il raddoppio del padrone', async () => {
        if (mobile) telefono();
        else localStorage.setItem('pf2e-language', 'en');
        const pets = [createAnimalCompanion('Bruno', 'bear', 3), createFamiliar('Pip'), createFamiliar('Zero'), createFamiliar('Quasi')]
            .map((pet, i) => ({ ...pet, data: { ...pet.data, hitPoints: { current: [4, 5, 0, 14][i], max: i ? 15 : 32 } } }));
        await apriScheda(guerriero({ level: 3, classId: getClassIdByName('Ranger')!, pets,
            feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class' }, { featId: 'fast-recovery', level: 1, source: 'general' }],
            rangerCompanion: { companionTypeId: 'wolf', separateFromPets: true, hitPoints: { current: 0, max: 30 } },
        }));
        if (mobile) await premi(pulsante('Altro'));
        await premi(pulsante(mobile ? 'Riposo' : 'Rest'));
        await premi(pulsante(/^(Long Rest|Riposo lungo)$/));
        const preview = uno('.rest-restore-preview').textContent!;
        await premi(pulsante(/Take Long Rest|Esegui Riposo Lungo/));
        await riapri();
        expect(getSessionMinions(salvato()).map(p => p.hp)).toEqual([6, 10, 8, 3, 15]);
        for (const text of [mobile ? 'Lupo' : 'Wolf', '0 → 6 / 30', 'Bruno', '4 → 10 / 32', 'Pip', '5 → 8 / 15', '14 → 15 / 15']) expect(preview).toContain(text);
        expect(preview).toContain('Zero');
        expect(preview).toContain('0 → 3 / 15');
    });
});

it('il +1 PF sulla carta del compagno di classe lo risveglia da zero una volta sola', async () => {
    const id = 'class-companion-ranger';
    await apriScheda(guerriero({ level: 3, classId: getClassIdByName('Ranger')!,
        feats: [{ featId: 'animal-companion-ranger', level: 1, source: 'class' }],
        rangerCompanion: { companionTypeId: 'bear', hitPoints: { current: 0, max: 32 } },
        minionStates: { [id]: { conditions: [{ id: 'dying', value: 1 }, { id: 'unconscious' }, { id: 'wounded', value: 1 }] } },
    }));
    await scheda('pets');
    await premi(pulsante('+1 PF'));
    await premi(pulsante('+1 PF'));
    await riapri();
    expect(salvato().rangerCompanion?.hitPoints.current).toBe(2);
    expect(salvato().minionStates?.[id]?.conditions?.map(x => [getConditionSlug(x.id), x.value]))
        .toEqual([['wounded', 2], ['prone', undefined]]);
});

it('Fine incontro ricarica solo Per incontro e termina Benedizione dopo il turno', async () => {
    await apriScheda(guerriero({ customResources: [
        { id: 'incontro', name: 'Uno', current: 0, max: 3, frequency: 'per-encounter' },
        { id: 'giorno', name: 'Due', current: 0, max: 1, frequency: 'daily' },
    ] }));
    await premi(pulsante('+Bonus'));
    await premi(conTesto('.buff-preset-card', 'Benedizione'));
    await premi(pulsante('Fine turno'));
    await riapri();
    expect(tutti('.active-effect-card.buff')).toHaveLength(1);
    await premi(pulsante('Fine incontro'));
    await premi(pulsante('Conferma fine incontro'));
    await riapri();
    expect(tutti('.active-effect-card.buff')).toHaveLength(0);
    expect(salvato().customResources.map(r => r.current)).toEqual([3, 0]);
});

describe('Libreria dei bonus', () => {
    async function modello(destinazione: string, condizione = '', durataSalvata = '3') {
        const apri = () => premi(pulsante(/^(\+Bonus|Aggiungi bonus personalizzato)$/));
        await apri();
        await premi(pulsante('Bonus personalizzato'));
        const [nome, valore, durata, fonte, quando] = tutti<HTMLInputElement>('.custom-buff-form input');
        const [tipo, bersaglio] = tutti<HTMLSelectElement>('.custom-buff-form select');
        await scrivi(nome, 'Riparo');
        await scrivi(valore, '2');
        await scrivi(tipo, 'circumstance');
        await scrivi(bersaglio, destinazione);
        await scrivi(durata, durataSalvata);
        await scrivi(fonte, 'Scudo di prova');
        if (condizione) await scrivi(quando, condizione);
        if (destinazione === 'resistance') await scrivi(tutti<HTMLSelectElement>('.custom-buff-form select')[1], 'cold');
        await premi(pulsante('Salva come modello'));
        const json = exportCustomPackJson();
        await premi('.buff-browser-modal .modal-close');
        setCustomPack(emptyCustomPack());
        expect(importCustomPackJson(json)).toMatchObject({ ok: true, added: 1 });
        await apri();
        await premi(pulsante(/Libreria \(1\)/));
        await premi(pulsante('Applica', uno('.custom-buff-library')));
    }

    it('Salva come modello, esporta, importa e applica con durata, fonte e CA', async () => {
        await apriScheda(guerriero());
        const base = ca();
        await modello('ac');
        expect(ca()).toBe(base + 2);
        expect(uno('.effect-duration').textContent).toBe('3r');
        expect(uno('.effect-source').textContent).toContain('Scudo di prova');
        await premi(tutti('.duration-control button')[0]);
        await riapri();
        expect(uno('.effect-duration').textContent).toBe('2r');
        expect(salvato().buffs.find(b => b.name === 'Riparo')).toMatchObject({ type: 'circumstance', selector: 'ac', bonus: 2 });
        await premi('.remove-effect-btn');
        expect(ca()).toBe(base);
    });

    it('sul telefono la pausa congela il modello e la rimozione non lo rigenera', async () => {
        localStorage.setItem('pf2e-mobile-ui', 'attuale');
        const match = window.matchMedia.bind(window);
        vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
        await apriScheda(guerriero());
        await premi(conTesto('[role=tab]', 'Difesa'));
        await modello('ac');
        const durata = () => uno<HTMLInputElement>('.mobile-buff input[type=number]');
        expect(durata().value).toBe('3');
        await premi('.mobile-buff input[type=checkbox]');
        await scrivi(durata(), '2');
        await premi(pulsante('Fine turno'));
        await premi(pulsante('Inizio turno'));
        expect(durata().value).toBe('2');
        await premi('.mobile-buff input[type=checkbox]');
        expect(durata().value).toBe('2');
        await premi('.mobile-buff > button');
        expect(tutti('.mobile-buff')).toHaveLength(0);
        expect(salvato().customBuffs).toEqual([]);
    });

    it('il riposo termina solo i modelli con durata', async () => {
        await apriScheda(guerriero());
        const base = ca();
        await modello('ac');
        setCustomPack(emptyCustomPack());
        await modello('ac', '', '');
        expect(tutti('.effect-duration')).toHaveLength(1);
        expect(ca()).toBe(base + 2);
        await premi(pulsante('Riposo'));
        await premi(pulsante('Riposo lungo'));
        await premi(pulsante(/Esegui Riposo Lungo/));
        expect(ca()).toBe(base + 2);
        expect(tutti('.effect-duration')).toHaveLength(0);
        expect(salvato().customBuffs).toHaveLength(1);
    });

    it('conserva la condizione del bonus senza applicarlo sempre', async () => {
        await apriScheda(guerriero());
        const base = ca();
        await modello('ac', 'Contro frecce');
        expect(ca()).toBe(base);
        expect(salvato().buffs.find(b => b.name === 'Riparo')).toMatchObject({ condition: 'Contro frecce', duration: 3 });
    });

    it('conserva tipo, valore e durata della resistenza', async () => {
        await apriScheda(guerriero());
        await modello('resistance');
        await scheda('defense');
        expect(uno('.resistance-item').textContent).toMatch(/Freddo\s*2/i);
        await premi(pulsante('+Bonus'));
        await premi(pulsante(/Libreria \(1\)/));
        expect(uno('.cbl-applied').textContent).toContain('3');
        await premi('.buff-browser-modal .modal-close');
        await premi(pulsante('Inizio turno'));
        for (const durata of [3, 2, 1]) {
            expect(salvato().customBuffs?.[0].duration).toBe(durata);
            expect(uno('.resistance-item').textContent).toMatch(/Freddo\s*2/i);
            await premi(pulsante('Fine turno'));
            await premi(pulsante('Inizio turno'));
        }
        expect(salvato().customBuffs).toEqual([]);
        expect(tutti('.resistance-item')).toHaveLength(0);
    });
});

it('Difesa rifiuta valori non interi, nulli e negativi e accetta 1 o più', async () => {
    await apriScheda(guerriero());
    await scheda('defense');
    for (const valido of [1, 21]) {
        await premi(uno('button', conTesto('.defense-section', 'Resistenze e immunità')));
        await scrivi(uno('#resistance-type'), valido === 1 ? 'Fire' : 'Cold');
        const aggiungi = pulsante('Aggiungi resistenza');
        for (const invalido of ['0', '-2', '1.5', '', 'abc', '2abc']) {
            await scrivi(uno('#resistance-value'), invalido);
            expect(aggiungi.disabled, invalido).toBe(true);
            expect(pulsante('Aggiungi immunità').disabled).toBe(false);
        }
        await scrivi(uno('#resistance-value'), String(valido));
        await premi(aggiungi);
    }
    await riapri();
    await scheda('defense');
    expect(tutti('.resistance-value').map(r => r.textContent)).toEqual(['1', '21']);
});

describe('Progetti di creazione', () => {
    const torcia = () => getCraftingFormulaItems().find(item => item.name === 'Torch')!;
    const artigiano = (pp = 1) => guerriero({
        manualSkillTraining: ['Crafting'], formulas: [torcia().id], currency: { pp, gp: 0, sp: 0, cp: 0 },
    });
    const progetti = async () => { await scheda('crafting'); await premi('#crafting-projects-tab'); };
    const pannello = () => uno('.crafting-panel');
    const avvia = () => premi(pulsante('Inizia creazione'));
    const saldo = async () => { await scheda('gear'); return monete(); };
    async function nuovo(costo: string) {
        await progetti();
        await premi(pulsante(/Nuovo progetto/));
        await scrivi(uno('select', pannello()), torcia().id);
        await scrivi(uno('input[type=number]', pannello()), costo);
    }

    it('mostra i materiali, cambia il platino, lavora, paga il resto e ritira una volta', async () => {
        await apriScheda(artigiano());
        await nuovo('4.01');
        expect(pannello().textContent).toContain('Materiali iniziali: 2 mo, 1 mr');
        await avvia();
        expect(pannello().textContent).toContain('20,1 / 40,1 ma');
        expect(await saldo()).toBe(799);
        await riapri();
        await progetti();
        await premi(pulsante(/Aggiungi giorno di lavoro/));
        expect(pannello().textContent).toContain('22,1 / 40,1 ma');
        await premi(pulsante(/Paga 1 mo, 8 ma/));
        expect(await saldo()).toBe(619);
        expect(tutti('.gear-name')).toHaveLength(0);
        await riapri();
        await progetti();
        await premi(pulsante('Raccogli oggetto'));
        expect(pannello().textContent).toContain('Nessun progetto');
        expect(await saldo()).toBe(619);
        expect(tutti('.gear-name').map(el => el.textContent?.trim())).toEqual(['Torcia']);
    });

    it('in inglese indica le monete di materiali, saldo e rimborso', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await apriScheda(artigiano());
        await progetti();
        await premi(pulsante(/New Project/));
        await scrivi(uno('select', pannello()), torcia().id);
        await scrivi(uno('input[type=number]', pannello()), '1.50');
        expect(pannello().textContent).toContain('Starting materials: 7 sp, 5 cp');
        await premi(pulsante('Start Crafting'));
        expect(pannello().textContent).toContain('Pay 7 sp, 5 cp and finish');
        await premi(pulsante('Cancel project and recover 7 sp, 5 cp'));
        expect(await saldo()).toBe(1000);
    });

    it('senza fondi non parte e non consuma il progetto se manca il saldo', async () => {
        await apriScheda(artigiano());
        await nuovo('21');
        await avvia();
        expect(alert).toHaveBeenCalledWith('Fondi insufficienti');
        expect(salvato().crafting?.projects ?? []).toHaveLength(0);
        await scrivi(uno('input[type=number]', pannello()), '12');
        await avvia();
        await premi(pulsante(/Paga 6 mo/));
        expect(alert).toHaveBeenCalledTimes(2);
        expect(pannello().textContent).toContain('60 / 120 ma');
        expect(await saldo()).toBe(400);
    });

    it('annulla dopo livello su e giù e ricarica, rimborsa una volta e solo prima del lavoro', async () => {
        await apriScheda(artigiano());
        await nuovo('3.50');
        await avvia();
        await premi(tutti('.topbar-right .level-btn')[1]);
        await premi(tutti('.topbar-right .level-btn')[0]);
        expect(await saldo()).toBe(825);
        await riapri();
        await progetti();
        await premi(pulsante(/Annulla progetto/));
        expect(await saldo()).toBe(1000);
        await nuovo('3.50');
        await avvia();
        await premi(pulsante(/Aggiungi giorno di lavoro/));
        await premi(pulsante(/Annulla progetto/));
        expect(pannello().textContent).toContain('Nessun progetto');
        expect(await saldo()).toBe(825);
    });

    it('finisce col solo lavoro e raccoglie senza pagare altro', async () => {
        await apriScheda(artigiano());
        await nuovo('0.4');
        await avvia();
        await premi(pulsante(/Aggiungi giorno di lavoro/));
        await premi(pulsante('Raccogli oggetto'));
        expect(await saldo()).toBe(980);
        expect(uno('.gear-name').textContent).toContain('Torcia');
    });

    it('non arrotonda prezzi sotto il rame e rimborsa anche un saldo pagato senza lavorare', async () => {
        await apriScheda(artigiano());
        await nuovo('0.001');
        expect(pulsante('Inizia creazione').disabled).toBe(true);
        await scrivi(uno('input[type=number]', pannello()), '0.03');
        await avvia();
        await premi(pulsante(/Paga 1 mr/));
        expect(await saldo()).toBe(997);
        await progetti();
        await premi(pulsante(/Annulla progetto e recupera 3 mr/));
        expect(await saldo()).toBe(1000);
        expect(tutti('.gear-name')).toHaveLength(0);
    });

    it('un progetto precedente senza materiali versati continua gratis', async () => {
        const vecchio = { id: 'storico', name: 'Torch', targetValue: 4, progress: 2, daysSpent: 1, isFinished: false };
        await apriScheda({ ...artigiano(0), crafting: { projects: [vecchio], dailyItems: [] } });
        await progetti();
        expect(pannello().textContent).not.toMatch(/Paga|rimborso/);
        await premi(pulsante(/Aggiungi giorno di lavoro/));
        await premi(pulsante('Raccogli oggetto'));
        expect(await saldo()).toBe(0);
        expect(uno('.gear-name').textContent).toContain('Torcia');
    });
});

describe('Aggiungi condizione', () => {
    it('sulla vecchia scheda con id e slug conta la più alta, anche se seconda', async () => {
        const id = getConditions().find(c => c.name === 'Frightened')!.id;
        await apriScheda(guerriero({ conditions: [{ id, value: 1 }, { id: 'frightened', value: 3 }] }));
        const prima = ca();
        await scegli('Spaventato', 2);
        expect(aggiungi().disabled).toBe(true);
        await scrivi(uno('.condition-browser-modal input[type=number]'), '4');
        await premi(aggiungi());
        await riapri();
        expect(ca()).toBe(prima - 1);
        expect(salvato().conditions.map(c => c.value)).toEqual([1, 4]);
    });
    const aggiungi = () => uno<HTMLButtonElement>('.condition-browser-modal .add-btn');
    async function scegli(nome: string, valore?: number) {
        await premi(pulsante('+Condiz.'));
        await premi(conTesto('.condition-browser-modal [role=option]', nome));
        if (valore) await scrivi(uno('.condition-browser-modal input[type=number]'), String(valore));
    }

    it('Spaventato 1 poi 3 cambia la CA una volta sola, 1 e 3 non la rialzano', async () => {
        await apriScheda(guerriero());
        const base = ca();
        await scegli('Spaventato', 1);
        await premi(aggiungi());
        expect(ca()).toBe(base - 1);
        await scegli('Spaventato', 3);
        await premi(aggiungi());
        expect(ca()).toBe(base - 3);
        await riapri();
        expect(ca()).toBe(base - 3);
        expect(salvato().conditions).toHaveLength(1);
        await scegli('Spaventato', 1);
        expect(aggiungi().disabled).toBe(true);
        expect(aggiungi().textContent).toContain('Già nel personaggio');
        await scrivi(uno('.condition-browser-modal input[type=number]'), '3');
        expect(aggiungi().disabled).toBe(true);
        await scrivi(uno('.condition-browser-modal input[type=number]'), '4');
        await premi(aggiungi());
        expect(ca()).toBe(base - 4);
        await premi(pulsante('Fine turno'));
        expect(ca()).toBe(base - 3);
    });

    it('riconosce anche lo slug e non duplica una condizione senza valore', async () => {
        await apriScheda(guerriero({ conditions: [{ id: 'fatigued' }, { id: 'frightened', value: 1 }] }));
        await scegli('Affaticato');
        expect(aggiungi().disabled).toBe(true);
        await premi(conTesto('.condition-browser-modal [role=option]', 'Spaventato'));
        await scrivi(uno('.condition-browser-modal input[type=number]'), '2');
        await premi(aggiungi());
        expect(salvato().conditions).toEqual([{ id: 'fatigued' }, { id: 'frightened', value: 2 }]);
    });

    it('Ferito si conta solo quando si ottiene Morente, con i rispettivi massimi', async () => {
        await apriScheda(guerriero());
        await scegli('Ferito', 1);
        await premi(aggiungi());
        await scegli('Morente', 1);
        await premi(aggiungi());
        expect(salvato().conditions.map(c => c.value)).toEqual([1, 2]);
        await scegli('Morente', 3);
        await premi(aggiungi());
        expect(salvato().conditions.map(c => c.value)).toEqual([1, 3]);
        for (const nome of ['Morente', 'Ferito']) {
            await scegli(nome, 9);
            await premi(aggiungi());
        }
        expect(salvato().conditions.map(c => c.value)).toEqual([3, 4]);
        await scegli('Ferito', 9);
        expect(aggiungi().disabled).toBe(true);
    });
});
