// @vitest-environment happy-dom
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type Pet } from '../../types';
import { ActiveConditions } from '../../components/desktop/ActiveConditions';
import { RestModal } from '../../components/desktop/RestModal';
import { HPManageModal } from '../../components/desktop/HPManageModal';
import { applyHpChange, removeConditionFromCharacter, setConditionValueOnCharacter } from '../../utils/sheetCharacterActions';
import { restoreHitPoints } from '../../utils/conditionModifiers';
import { consumeSoul } from '../../utils/soulVesselMount';
import { applyGeneralFeatEffects, getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { applyTreatWounds } from '../../utils/treatWounds';
import { addThralls, applyReclaimPower } from '../../utils/necromancerThralls';
import { applyHolyHealing } from '../../utils/holyHealing';
import { healMountFromStealDeath, healRiderFromStealDeath, triggerStealDeath } from '../../utils/stealDeath';
import { resolveSpellDamage } from '../../utils/spellRollModifiers';
import * as calcolo from '../../utils/characterRecalculator';
import { getGear, getSpells } from '../../data/pf2e-loader';
import { grezzi } from '../dati/grezzi';
import { verifica } from './noti';

// Manteniamo il comando del riposo, incluso l'ordine tra le condizioni e la cura.
// Solo il ricalcolo completo, estraneo alla prova, lascia intatti i massimi fissati.
afterEach(() => { vi.restoreAllMocks(); });

function monta(ui: ReactElement, leggi: (n: HTMLElement) => void) {
    const nodo = document.createElement('div');
    const root = createRoot(nodo);
    try {
        act(() => root.render(<LanguageProvider>{ui}</LanguageProvider>));
        leggi(nodo);
    } finally { act(() => root.unmount()); }
}
const niente = () => undefined;
function riposo(c: Character) {
    let dopo = c;
    monta(<RestModal character={c} initialTab="long" onClose={niente} onCharacterUpdate={a => { dopo = a; }} />,
        n => act(() => n.querySelector<HTMLButtonElement>('.rest-action-btn.success')!.click()));
    return dopo;
}

// Oggetti e incantesimi con bersaglio scelto al tavolo danno un tiro.
// Il giocatore trasferisce il totale nel campo, anche quando il bersaglio è lui.
function campo(c: Character, punti: number, via: 'magica' | 'mobile' | 'rapida' | 'cursore' | 'campo' = 'campo') {
    let dopo = c;
    monta(<HPManageModal showLiveSummary={via === 'mobile'} hp={c.hitPoints} temporaryHP={0} magicalHealingPenalty={via === 'magica' ? 1 : 0}
        onHPChange={(hp, event) => {
            dopo = via === 'mobile' ? { ...c, hitPoints: { ...c.hitPoints, ...hp },
                conditions: restoreHitPoints(c.conditions, c.hitPoints.current, hp.current, getGeneralFeatStats(c).dyingMax, { event }),
            } : applyHpChange(c, hp, event);
        }} onClose={niente} />, n => {
        if (via === 'rapida') return act(() => n.querySelector<HTMLButtonElement>('.hp-quick-buttons .heal')!.click());
        if (via === 'cursore') {
            act(() => { n.querySelector('.hp-ruler')!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' })); });
            return act(() => n.querySelector<HTMLButtonElement>('.slider .apply')!.click());
        }
        const spunta = n.querySelector<HTMLInputElement>('.hp-magical-healing input');
        if (spunta && !spunta.checked) act(() => spunta.click());
        const input = n.querySelector<HTMLInputElement>('.hp-custom-input')!;
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(punti));
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        act(() => n.querySelector<HTMLButtonElement>('.custom .apply')!.click());
    });
    return dopo;
}

// La creatura ha le proprie condizioni, distinte da quelle del cavaliere.
function creatura(c: Character, via: 'anima' | 'cavalcatura' | 'famiglio') {
    const hp = { current: 0, max: 200 };
    const pet = { id: 'p1', name: 'Pip', ...(via === 'famiglio'
        ? { type: 'familiar', data: { selectedAbilities: [], hitPoints: hp } }
        : { type: 'animal-companion', data: { companionType: 'horse', level: 18, stage: 'young', hitPoints: hp } }) } as Pet;
    const pg = { ...c, level: via === 'famiglio' ? 8 : 18, conditions: [], pets: [pet], minionStates: { p1: { conditions: c.conditions } } };
    const dopo = via === 'famiglio' ? riposo(pg) : via === 'anima' ? consumeSoul(pg, pet)
        : healMountFromStealDeath(triggerStealDeath(pg), pet);
    const dati = dopo.pets![0].data as { hitPoints: { current: number } };
    return { ...c, conditions: dopo.minionStates?.p1.conditions ?? [],
        hitPoints: { ...c.hitPoints, max: hp.max, current: dati.hitPoints.current } };
}

function valore(c: Character, slug: string) {
    const raw = grezzi('conditions').find(v => v.file === slug)!;
    const voci = c.conditions.filter(v => v.id === slug || v.id === raw._id);
    return voci.length > 1 ? -1 : voci.length ? voci[0].value ?? 1 : 0;
}

function esito(c: Character) {
    return [c.hitPoints.current, ...['dying', 'unconscious', 'wounded', 'doomed', 'prone'].map(s => valore(c, s))].join('/');
}

it('da zero risveglia, perde Morente una volta e ferma il + alla soglia ridotta', () => {
    vi.spyOn(calcolo, 'recalculateCharacter').mockImplementation(c => c);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('localStorage', { getItem: (k: string) => k === 'pf2e-language' ? 'en' : null, setItem: niente });
    const base = createEmptyCharacter();
    const c: Character = { ...base, level: 8, hitPoints: { current: 0, max: 10, temporary: 0 },
        skills: [{ name: 'Medicine', ability: 'wis', proficiency: 'trained' }] };
    const guasti: string[] = [];
    const spell = getSpells().find(s => s.name === 'Heal')!;
    const pozione = getGear().find(g => g.name === 'Healing Potion (Minor)')!;
    expect(pozione.rawDescription ?? pozione.description).toContain('1d8');
    const vie: [string, number, (a: Character) => Character][] = [
        ['campo', 1, a => campo(a, 1)],
        ['mobile', 3, a => campo(a, 3, 'mobile')],
        ['Consuma Anima', 36, a => creatura(a, 'anima')],
        ['Steal Death (cavalcatura)', 5, a => creatura(a, 'cavalcatura')],
        ['riposo famiglio', 8, a => creatura(a, 'famiglio')],
        ['+5', 5, a => campo(a, 5, 'rapida')],
        ['cursore', 1, a => campo(a, 1, 'cursore')],
        [pozione.name, 7, a => campo(a, 8, 'magica')],
        ['Guarire', 4, a => {
            expect(resolveSpellDamage(a, spell, spell.damage, 1).healing).toBe('1d8 vitality');
            return campo(a, 5, 'magica');
        }],
        ['runa sacra', 6, a => applyHolyHealing({ ...a, equipment: [{ id: 'arma', name: 'Arma', bulk: 1 }] }, 'arma', 3)],
        ['Steal Death', 5, a => healRiderFromStealDeath(triggerStealDeath(a))],
        ['Curare Ferite', 6, a => applyTreatWounds(a, 15, 'success', 6)],
        ['riposo', 8, riposo],
    ];
    const potere = grezzi('feats').find(v => v.file === 'reclaim-power')!;
    for (const featId of [potere.file, potere._id]) vie.push([featId, 8, a =>
        applyReclaimPower(addThralls({ ...a, feats: [{ featId, source: 'class', level: 6 }] }, 1), 1)]);

    for (const [via, pf, cura] of vie) for (const condannato of [0, 1, 2]) for (const ferito of [0, 1]) {
        for (const stato of ['morente', 'stabile', 'manuale', 'entrambi', 'stabile+manuale']) {
            const morente = stato === 'morente' || stato === 'entrambi';
            const stabile = stato.startsWith('stabile');
            let a = { ...c, conditions: [
                ...condannato ? [{ id: 'doomed', value: condannato }] : [],
                ...ferito ? [{ id: 'wounded', value: ferito }] : [],
                ...morente || stabile ? [{ id: 'dying', value: 1 }] : [],
            ] } as Character;
            if (stabile) a = removeConditionFromCharacter(a, 'dying');
            if (stato !== 'morente' && stato !== 'stabile') a.conditions = [...a.conditions, { id: 'unconscious' }];
            const atteso = [pf, 0, 0, via === 'Curare Ferite' ? 0 : ferito + Number(morente || stabile),
                Math.max(0, condannato - Number(via.startsWith('riposo'))), 1].join('/');
            const letto = esito(cura(a));
            if (letto !== atteso) guasti.push([via, stato, condannato, ferito, atteso, letto].join(' '));
        }
    }

    for (const max of [4, 5]) for (let d = 0; d < max; d++) {
        const limite = max - d;
        for (const grado of new Set([limite, Math.max(1, limite - 1)])) {
            const a = applyGeneralFeatEffects({ ...c, feats: max === 5 ? [{ featId: 'diehard', level: 1, source: 'general' }] : [],
                conditions: [{ id: 'dying', value: grado }, { id: 'wounded', value: 1 }, ...d ? [{ id: 'doomed', value: d }] : []] });
            let dopo = a;
            const premi = (pg: Character, bloccato: boolean) => {
                const richieste: [string, number][] = [];
                monta(<ActiveConditions character={pg} onRemoveCondition={niente}
                    onUpdateConditionValue={(id, valore) => {
                        richieste.push([id, valore]);
                        dopo = setConditionValueOnCharacter(pg, id, valore);
                    }}
                    onRemoveBuff={niente} onUpdateBuffDuration={niente} />, n => {
                    const info = n.querySelector('.dying-info')!;
                    const piu = info.parentElement!.querySelector<HTMLButtonElement>('.condition-value-control button:last-child')!;
                    expect(info.textContent).toContain('die at dying ' + limite);
                    expect(piu.disabled).toBe(bloccato);
                    piu.click();
                });
                expect(richieste, 'Morente ' + grado + ', Condannato ' + d).toEqual(bloccato ? [] : [['dying', grado + 1]]);
                expect(valore(dopo, 'dying')).toBe(limite);
                expect(valore(dopo, 'wounded')).toBe(1);
                expect(valore(dopo, 'doomed')).toBe(d);
            };
            premi(a, grado === limite);
            if (grado < limite) premi(dopo, true);
            expect(valore(setConditionValueOnCharacter(a, 'dying', max + 1), 'dying')).toBe(limite);
        }
    }
    const guarito = campo({ ...c, conditions: [{ id: 'unconscious' }] }, 1);
    const rotto = { ...guarito, conditions: [...guarito.conditions, { id: 'unconscious' }] };
    const scarto = esito(rotto) === '1/0/0/0/0/1' ? [] : ['manuale ' + esito(rotto)];
    expect(() => verifica('guarigione', scarto)).toThrow('manuale 1/0/1');
    verifica('guarigione', guasti);
}, 60_000);
