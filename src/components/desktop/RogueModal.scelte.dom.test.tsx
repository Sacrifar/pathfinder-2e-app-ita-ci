// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: le due scelte della finestra del Ladro, sulle fixture QA. Opzioni scritte qui e salvataggio
 * verificato dopo ogni cambio col personaggio aggiornato. Le due fixture del Truffatore hanno
 * Intelligenza e Destrezza almeno +2 al primo livello, Saggezza e Carisma +0.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RogueModal } from './RogueModal';
import { getWeapons } from '../../data';
import { getSpecializationById } from '../../data/classSpecializations';
import { isAvengerFavoredWeapon } from '../../utils/rogueAvenger';
import { getSneakAttackTooltip } from '../../utils/rogueSneakAttack';
import { getWeaponOptionalModifiers } from '../../utils/weaponOptionalModifiers';
import { applyArmedModifiers } from '../../utils/optionalRollStore';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';

const prima = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');

const fixture = (file: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))),
    ...extra,
});

const ABILITA_MENTE = ['arcana', 'nature', 'occultism', 'religion'];
const ARCHETIPI = ['magus', 'necromancer', 'psychic', 'witch', 'wizard'];

type Caso = [string, () => Character, 'mastermindSkill' | 'eldritchTricksterArchetype' | null, string[]];
const CASI: Caso[] = [
    ['QFA-06 Truffatore Mistico', () => fixture('QFA-06-ladro-eldritch-trickster-L10'), 'eldritchTricksterArchetype', ARCHETIPI],
    ['QLV-18 Truffatore Mistico', () => fixture('QLV-18-ladro-magical-trickster-L3'), 'eldritchTricksterArchetype', ARCHETIPI],
    ['Q29 Rissoso', () => fixture('Q29-ladro-rissoso-L5'), null, []],
    ['Q06 reso Mente', () => fixture('Q06-ladro-presa-L16', { classSpecializationId: 'racket_mastermind' }), 'mastermindSkill', ABILITA_MENTE],
];

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    expect(Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT')).toBe(prima);
});

/** Monta la finestra sulla linguetta del racket e restituisce le tendine */
const tendine = async (character: Character, onUpdate: (c: Character) => void) => {
    await act(async () => {
        root.render(<LanguageProvider><RogueModal isOpen onClose={() => { /* nulla */ }} character={character} onCharacterUpdate={onUpdate} /></LanguageProvider>);
    });
    const linguetta = document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[1];
    await act(async () => { linguetta.click(); });
    expect(document.querySelector('.racket-tab')).toBeTruthy();
    return [...document.querySelectorAll<HTMLSelectElement>('.racket-tab select')];
};
const scegli = async (select: HTMLSelectElement, value: string) => {
    select.value = value;
    await act(async () => { select.dispatchEvent(new Event('change', { bubbles: true })); });
};

describe.each(['it', 'en'])('Regole nella finestra del Ladro (%s)', language => {
    const italiano = language === 'it';
    beforeEach(() => {
        vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'pf2e-language' ? language : null, setItem: vi.fn() });
    });

    const casi = [
        ['scoundrel', italiano
            ? /Fintare.*contro i tuoi attacchi in mischia fino alla fine del tuo prossimo turno.*successo critico.*contro tutti gli attacchi in mischia fino alla fine del tuo prossimo turno.*Passo.*subito dopo Fintare/
            : /successfully Feint.*against your melee attacks until the end of your next turn.*critically succeed.*against all melee attacks until the end of your next turn.*Step.*immediately after the Feint/],
        ['mastermind', italiano
            ? /Arcano, Natura.*identifichi.*Ricordare Conoscenze.*tuoi attacchi fino all'inizio.*tuoi attacchi per 1 minuto/
            : /identify.*Recall Knowledge.*your attacks until the start.*your attacks for 1 minute/],
        ['ruffian', italiano
            ? /d8.*d6.*specializzazione critica.*Impreparato.*esperto.*maestro.*armatura media/
            : /d8.*d6.*critical specialization.*off-guard.*expert.*master.*medium armor/],
        ['thief', italiano
            ? /in mischia.*arma accurata.*senz'armi accurato.*puoi aggiungere.*Destrezza/
            : /melee.*finesse weapon.*finesse unarmed attack.*you can add.*Dexterity/],
        ['avenger', italiano
            ? /privilegio di classe.*preda.*oltre alle armi.*Cacciare la Preda.*talento di classe di 2° livello/
            : /class feature.*prey.*in addition to the weapons.*2nd-level class feat/],
        ['eldritch_trickster', italiano
            ? /altri prerequisiti.*Imbroglione Magico.*2/
            : /other prerequisites.*Magical Trickster.*2nd/],
    ] as const;
    it.each(casi)('%s in panoramica e nel dettaglio', async (id, regola) => {
        const c = fixture('Q29-ladro-rissoso-L5', { classSpecializationId: 'racket_' + id, deityId: 'deity-sarenrae' });
        await act(async () => {
            root.render(<LanguageProvider><RogueModal isOpen onClose={vi.fn()} character={c} onCharacterUpdate={vi.fn()} /></LanguageProvider>);
        });
        const testo = document.querySelector('.racket-description')!.textContent;
        await act(async () => { document.querySelector<HTMLButtonElement>('[data-testid="racket"]')!.click(); });
        expect(document.querySelector('.racket-detail > p')!.textContent).toBe(testo);
        expect(testo).toMatch(regola);
        if (id === 'avenger') {
            const scelta = getSpecializationById('racket_avenger')!;
            expect(italiano ? scelta.descriptionIt : scelta.description).toContain(italiano
                ? 'addestrato in Intimidazione, Religione, Furtività,'
                : 'trained in Intimidation, Religion, Stealth,');
            const dettaglio = document.querySelector('.racket-detail')!.textContent;
            expect(dettaglio).not.toMatch(/talento bonus|bonus feat/);
            expect(dettaglio).toMatch(italiano ? /durante l'esplorazione/ : /during exploration/);
        }
        if (id === 'eldritch_trickster') {
            const scelta = getSpecializationById('racket_eldritch_trickster')!;
            expect(italiano ? scelta.descriptionIt : scelta.description).toMatch(italiano
                ? /talento bonus.*livello.*altri prerequisiti/ : /bonus feat.*level.*other prerequisites/);
        }
    });

    it('il Vendicatore mantiene il Furtivo ordinario con Pugnale e Arco Lungo', async () => {
        for (const [deityId, weapon] of [['deity-pharasma', 'Dagger'], ['deity-erastil', 'Longbow']]) {
            const c = fixture('Q29-ladro-rissoso-L5', { classSpecializationId: 'racket_avenger', deityId });
            await tendine(c, vi.fn());
            const favored = getWeapons().find(w => w.name === weapon)!;
            expect(isAvengerFavoredWeapon(c, favored)).toBe(true);
            const mods = getWeaponOptionalModifiers(c, favored, undefined, undefined, weapon);
            expect(mods.find(m => m.id.endsWith('rogue:sneak-attack:damage'))?.conditions).toEqual(['sneak-attack']);
            expect.soft(document.querySelector('.racket-detail')!.textContent).toMatch(italiano
                ? /solo se l'arma preferita non è già ammessa.*agile.*accurata.*a distanza/
                : /only if the weapon wouldn't normally qualify.*Agile.*finesse.*ranged/);
        }
    });

    it('attacchi senz’armi e rimozione doppia solo dal 15° anche cambiando livello', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { level: 14 });
        await tendine(c, vi.fn());
        await act(async () => { document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[2].click(); });
        expect.soft(document.body.textContent).toContain(italiano ? "Attacchi senz'armi agili o accurati" : 'Agile or finesse unarmed attacks');
        expect.soft(getSneakAttackTooltip(c)).toContain('Agile or finesse unarmed attacks');
        for (const level of [14, 15, 9]) {
            await act(async () => {
                root.render(<LanguageProvider><RogueModal isOpen onClose={vi.fn()} character={{ ...c, level }} onCharacterUpdate={vi.fn()} /></LanguageProvider>);
            });
            const hint = document.querySelector('.debilitations p')!.textContent!;
            expect.soft(hint.includes(italiano ? 'Se ne applichi due insieme' : 'If you apply two together')).toBe(level === 15);
        }
    });

    it('Colpo Debilitante, copertura e gradi del TS della debilitazione critica', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { level: 15, classSpecializationId: 'racket_mastermind', feats: [
            { featId: 'methodical-debilitations', level: 10, source: 'class', slotType: 'class' },
            { featId: 'critical-debilitation', level: 12, source: 'class', slotType: 'class' },
        ] });
        await tendine(c, vi.fn());
        await act(async () => { document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[2].click(); });
        const testo = document.querySelector('.debilitations')!.textContent;
        if (italiano) expect.soft(testo).toContain('copertura minore/standard');
        expect.soft(testo).toMatch(italiano ? /max 2.*fine del tuo prossimo turno.*entrambe/ : /max 2.*end of your next turn.*both/);
        expect.soft(testo).toMatch(italiano ? /\+2.*copertura maggiore.*Andare in Copertura/ : /\+2.*greater cover.*Take Cover/);
        expect(testo).toMatch(italiano ? /nessun effetto.*Rallentato 1.*Rallentato 2.*Paralizzato/i : /unaffected.*Slowed 1.*Slowed 2.*Paralyzed/i);
    });

    it('Colpo Magistrale dal 19°, quattro esiti e immunità dopo il TS', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { level: 18 });
        await tendine(c, vi.fn());
        await act(async () => { document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[2].click(); });
        expect(document.querySelector('.master-strike')).toBeNull();
        await act(async () => {
            root.render(<LanguageProvider><RogueModal isOpen onClose={vi.fn()} character={recalculateCharacter({ ...c, level: 19 })} onCharacterUpdate={vi.fn()} /></LanguageProvider>);
        });
        if (italiano) expect(document.querySelector('.master-strike')!.textContent?.match(/Colpo Magistrale/g)).toHaveLength(2);
        expect(document.querySelector('.master-strike')!.textContent).toMatch(italiano
            ? /Impreparato.*danni.*Tempra.*CD di classe \d+.*nessun effetto.*Indebolito 2 fino alla fine del tuo prossimo turno.*Paralizzato per 4 round.*Privo di Sensi per 2 ore.*ucciso.*immune.*1 giorno/i
            : /off-guard.*damage.*Fortitude.*class DC \d+.*unaffected.*Enfeebled 2 until the end of your next turn.*Paralyzed for 4 rounds.*Unconscious for 2 hours.*killed.*immune.*1 day/i);
    });

    it('il Vendicatore richiede la preda solo per il Furtivo con un’arma altrimenti esclusa', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { classSpecializationId: 'racket_avenger', deityId: 'deity-sarenrae' });
        const spunte = (name: string) => getWeaponOptionalModifiers(c, getWeapons().find(w => w.name === name)!, undefined, undefined, name)
            .filter(m => m.id.endsWith('rogue:sneak-attack:damage'));
        expect(spunte('Rapier')[0].conditions).not.toContain('target:mark:hunted-prey');
        await act(async () => { root.render(<LanguageProvider><OptionalModifierTicks mods={spunte('Scimitar')} /></LanguageProvider>); });
        expect(container.textContent).toMatch(italiano ? /Impreparato.*Preda cacciata/ : /Off-guard.*Hunted prey/i);
    });

    it('il promemoria dei 2d6 segue Debilitazioni Precise anche cambiando scelta e livello', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { level: 10, classSpecializationId: 'racket_thief',
            feats: [{ featId: 'precise-debilitations', level: 10, source: 'class', slotType: 'class' }] });
        const frase = italiano
            ? "Per un bersaglio già debilitato, trovi sempre i 2d6 tra le spunte dell'arma."
            : 'The 2d6 checkbox for an already debilitated target is always available on your weapon.';
        const casi: [Character, boolean][] = [
            [c, true], [{ ...c, rogueDebilitations: ['precision-damage'] }, true],
            [{ ...c, level: 9 }, false], [{ ...c, level: 15, rogueDebilitations: ['enfeebled'] }, true],
            [{ ...c, feats: [], rogueDebilitations: ['precision-damage'] }, false],
        ];
        for (const [pg, visibile] of casi) {
            await tendine(pg, vi.fn());
            await act(async () => { document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[2].click(); });
            expect.soft(document.querySelector('.debilitations p')!.textContent!.includes(frase)).toBe(visibile);
        }
    });

    it('una sola spunta da 2d6 contro chi ha già subito la debilitazione precisa', async () => {
        const c = fixture('Q29-ladro-rissoso-L5', { level: 10, classSpecializationId: 'racket_thief',
            feats: [{ featId: 'precise-debilitations', level: 10, source: 'class', slotType: 'class' }],
            rogueDebilitations: ['precision-damage'] });
        const spunte = (pg: Character) => getWeaponOptionalModifiers(pg, getWeapons().find(w => w.name === 'Rapier')!, undefined, undefined, 'arma')
            .filter(m => m.source === 'Precise Debilitations' || m.id.endsWith('rogue:debilitating-strike:precision-damage'));
        const mods = spunte(c);
        expect.soft(spunte({ ...c, rogueDebilitations: [] })).toEqual(mods);
        expect.soft(mods.map(m => [m.source, m.dice])).toEqual([['Precise Debilitations', '2d6']]);
        await act(async () => { root.render(<LanguageProvider><OptionalModifierTicks mods={mods} /></LanguageProvider>); });
        expect.soft(container.textContent).toContain(italiano
            ? '+2d6 Precisione Debilitazioni Precise (solo se: Bersaglio marcato: Debilitazioni Precise)'
            : '+2d6 Precision Precise Debilitations (only if: Marked target: Precise Debilitations)');
        expect(container.textContent).not.toMatch(/Impreparato|off-guard/i);
        const tiro = applyArmedModifiers('damage', 0, [], 'arma', undefined, false, mods);
        expect(tiro.used.map(m => m.dice)).toEqual(['2d6']);
        expect(tiro.labelSuffix).toBe(italiano ? ' (+2d6 precisione Debilitazioni Precise)' : ' (+2d6 precision Precise Debilitations)');
    });
});

describe('RogueModal: opzioni e salvataggi successivi', () => {
    it('senza più attributi a +2 il Truffatore può ancora togliere il Mago salvato', async () => {
        const c = fixture('QLV-18-ladro-magical-trickster-L3');
        let current = recalculateCharacter({ ...c,
            abilityBoosts: { ...c.abilityBoosts, free: ['dex', 'str', 'con', 'wis'] } });
        expect(Math.max(current.abilityScores.int, current.abilityScores.wis, current.abilityScores.cha)).toBeLessThan(14);
        expect(current.feats.some(f => f.grantedBy === 'eldritch-trickster' && f.featId === 'wizard-dedication')).toBe(true);
        const [select] = await tendine(current, next => { current = next; });
        expect(select).toBeDefined();
        expect(select.value).toBe('wizard');
        expect([...select.options].map(o => o.value)).toEqual(['', 'wizard']);
        await scegli(select, '');
        expect(current.eldritchTricksterArchetype).toBeUndefined();
        expect(current.feats.some(f => f.grantedBy === 'eldritch-trickster')).toBe(false);
        expect(await tendine(current, vi.fn())).toHaveLength(0);
    });

    it('da Bardo a Mago poi nessuno rimane solo la Dedizione concessa dalla scelta corrente', async () => {
        const c = fixture('QLV-18-ladro-magical-trickster-L3');
        let current = recalculateCharacter({ ...c, eldritchTricksterArchetype: undefined,
            abilityBoosts: { ...c.abilityBoosts, ancestry: ['dex', 'cha'], free: ['dex', 'cha', 'con', 'int'] } });
        for (const id of ['bard', 'wizard', '']) {
            const [select] = await tendine(current, next => { current = next; });
            expect(select.value).toBe(current.eldritchTricksterArchetype ?? '');
            await scegli(select, id);
            expect(current.feats.filter(f => f.grantedBy === 'eldritch-trickster').map(f => f.featId))
                .toEqual(id ? [id + '-dedication'] : []);
        }
    });
    it.each(CASI)('%s', async (_nome, crea, campo, attese) => {
        let character = crea();
        let salvato: Character | undefined;
        let selects = await tendine(character, c => { salvato = c; });
        // la prima voce di ogni tendina è «nessuna», col valore vuoto
        expect(selects.map(s => [...s.options].map(o => o.value))).toEqual(campo ? [['', ...attese]] : []);
        if (!campo) return;
        for (const value of [...attese, '']) {
            await scegli(selects[0], value);
            expect(salvato![campo]).toBe(value || undefined);
            expect(salvato).toEqual(recalculateCharacter({ ...character, [campo]: value || undefined }));
            character = salvato!;
            selects = await tendine(character, c => { salvato = c; });
            expect(selects[0].value).toBe(value);
        }
    });
});
