// @vitest-environment happy-dom
/**
 * Incantesimi distintivi dell'Evocatore (Impossible Magic, «Signature Spells», 3°: uno per rango, si intensificano liberamente).
 * Le evocazioni non hanno `system.heightening` (il testo rimanda al tratto summon, Player Core p. 360: il livello della creatura cresce
 * col rango), quindi un'evocazione distintiva non compariva ai ranghi superiori. Master Summoner (6°): lo slot designato diventa due slot
 * d'evocazione dello stesso rango, da cui si lanciano solo incantesimi summon / incarnate: se era l'unico slot del rango, il rango resta lanciabile.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { buildQaFixture, qaSpellId, type QaSpec } from '../../utils/__fixtures__/qaFixtureBuilder';
import { getSpells } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { getSignatureSpellLimit, getSpontaneousHeightenedSpells, canSpellBeHeightened } from '../../utils/spellHeightening';
import { getSummonSourceRanks, getSummonSpellSources } from '../../utils/summonSources';
import { SUMMON_SPELL_RULES, summonSpellSlug } from '../../utils/summonRules';
import { getSpellPrintData } from '../../utils/printSpells';
import { buildSpellPageLines } from '../../utils/printSpellPage';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const spell = (name: string) => getSpells().find(s => s.name === name)!;

function summoner(level: number, extra: Partial<QaSpec> = {}, signature: string[] = ['Summon Animal']): Character {
    const c = buildQaFixture({
        file: 'test-evocatore-firma', no: 999, name: 'Evocatore firma', cls: 'Summoner', level, classKey: 'cha',
        spells: { known: ['Summon Animal', 'Force Barrage'] },
        ...extra,
    });
    return { ...c, spellcasting: { ...c.spellcasting!, signatureSpells: signature.map(qaSpellId) } };
}

const heightenedNames = (c: Character, rank: number) =>
    getSpontaneousHeightenedSpells(c, c.spellcasting!.knownSpells.map(id => getSpells().find(s => s.id === id)!), rank).map(s => s.name);

/** Evocatore 7: ranghi 1-3 con 2 slot, rango 4 con 1 solo slot, tutto designato come slot d'evocazione */
const masterSummoner = () => summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 } });

describe('regola: l\'Evocatore ha gli incantesimi distintivi normali (uno per rango), non quelli illimitati', () => {
    it('limite = ranghi lanciabili; una firma compare ai ranghi superiori, un incantesimo non distintivo no', () => {
        const c = summoner(5, {}, ['Force Barrage']);
        expect(c.spellcasting!.spellcastingType).toBe('spontaneous');
        expect(getSignatureSpellLimit(c)).toBe(3);
        expect(heightenedNames(c, 2)).toEqual(['Force Barrage']);
        expect(heightenedNames(c, 3)).toEqual(['Force Barrage']);
    });
});

describe('evocazioni distintive ai ranghi superiori', () => {
    it('tutti gli incantesimi della tabella delle evocazioni sono potenziabili', () => {
        const summons = getSpells().filter(s => SUMMON_SPELL_RULES[summonSpellSlug(s.name)]);
        expect(summons.length).toBeGreaterThanOrEqual(13);
        expect(summons.filter(s => !canSpellBeHeightened(s)).map(s => s.name)).toEqual([]);
    });

    it('Summon Instrument (evoca un oggetto, non una creatura) resta com\'era', () => {
        expect(canSpellBeHeightened(spell('Summon Instrument'))).toBe(!!spell('Summon Instrument').heightening);
    });

    it('Summon Animal distintivo ai ranghi 2 e 3, con il rango di lancio giusto', () => {
        const c = summoner(5);
        expect(heightenedNames(c, 2)).toEqual(['Summon Animal']);
        expect(heightenedNames(c, 3)).toEqual(['Summon Animal']);
        expect(getSpontaneousHeightenedSpells(c, [spell('Summon Animal')], 3)[0]).toMatchObject({ rank: 3, baseRank: 1, heightenedLevel: 3 });
    });

    it('livello su e giù: al 2° nessuna riga superiore, la scelta resta e torna al 5°', () => {
        const recalc = (c: Character, level: number) => recalculateCharacter(updateSpellSlotsForLevel({ ...c, level }));
        const low = recalc(summoner(5), 2);
        expect(heightenedNames(low, 2)).toEqual([]);
        expect(heightenedNames(low, 3)).toEqual([]);
        expect(low.spellcasting!.signatureSpells).toEqual([qaSpellId('Summon Animal')]);
        expect(heightenedNames(recalc(low, 5), 3)).toEqual(['Summon Animal']);
    });
});

describe('Master Summoner sull\'unico slot di un rango', () => {
    it('preparazione: rango 4 senza slot normali e con due slot d\'evocazione', () => {
        const c = masterSummoner();
        expect(c.spellcasting!.spellSlots[4].max).toBe(0);
        expect(c.spellcasting!.restrictedSlots).toMatchObject([{ source: 'master-summoner', rank: 4, max: 2 }]);
    });

    it('il rango 4 resta lanciabile: firma, limite delle firme e selettore delle evocazioni', () => {
        const c = masterSummoner();
        expect(heightenedNames(c, 4)).toEqual(['Summon Animal']);
        expect(getSignatureSpellLimit(c)).toBe(4);
        expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-animal')).toEqual([1, 2, 3, 4]);
    });

    it('negli slot d\'evocazione solo summon / incarnate: una firma d\'altro tipo non compare al rango 4', () => {
        const saved = summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 } }, ['Summon Animal', 'Force Barrage']);
        // Two signatures need two learned ranks. Force Barrage occupies the second one.
        const c = { ...saved, spellcasting: { ...saved.spellcasting!, heightenedSpells: [{ spellId: qaSpellId('Force Barrage'), heightenedLevel: 2 }] } };
        expect(heightenedNames(c, 3)).toEqual(['Summon Animal', 'Force Barrage']);
        expect(heightenedNames(c, 4)).toEqual(['Summon Animal']);
    });

    it('Legendary Summoner: quegli slot lanciano le evocazioni intensificate al 10° anche senza firma', () => {
        // «you can use those slots to cast summon or incarnate spells heightened to 10th rank»
        const c = summoner(20, { feats: [{ feat: 'Master Summoner', level: 6 }, { feat: 'Legendary Summoner', level: 20 }], patch: { masterSummonerRank: 9 } }, []);
        expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-animal')).toEqual([1, 10]);
    });

    it('Legendary Summoner con l\'evocazione distintiva: tutti i ranghi fino al 10°, il limite delle firme resta 9', () => {
        const c = summoner(20, { feats: [{ feat: 'Master Summoner', level: 6 }, { feat: 'Legendary Summoner', level: 20 }], patch: { masterSummonerRank: 9 } });
        expect(c.spellcasting!.restrictedSlots).toMatchObject([{ source: 'master-summoner', rank: 10, max: 2 }]);
        expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-animal')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        expect(getSignatureSpellLimit(c)).toBe(9);
    });
});

describe('stampa e altri incantatori spontanei', () => {
    it('stampa: il blocco di rango 4 (solo slot d\'evocazione) ha l\'evocazione distintiva intensificata', () => {
        const block = getSpellPrintData(masterSummoner()).entries[0].ranks.find(r => r.rank === 4)!;
        expect(block.slotsMax).toBe(0);
        expect(block.spells.map(s => [s.spell.name, s.heightened, s.signature])).toEqual([['Summon Animal', true, true]]);
    });

    it('anche il Bardo e lo Stregone vedono l\'evocazione distintiva ai ranghi superiori', () => {
        for (const cls of ['Bard', 'Sorcerer']) {
            const c = summoner(5, { cls });
            expect(heightenedNames(c, 3), cls).toEqual(['Summon Animal']);
        }
    });
});

describe('pannello incantesimi', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('pf2e-language', 'it');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
    });

    async function rowsAt(character: Character, rank: number, onUpdate: (c: Character) => void = vi.fn()): Promise<HTMLElement[]> {
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onUpdate} /></DiceRollerProvider></LanguageProvider>);
        });
        const toggle = container.querySelector<HTMLElement>(`[data-testid="rank-${rank}"]`)!;
        if (toggle.getAttribute('aria-expanded') !== 'true') await act(async () => { toggle.click(); });
        return [...container.querySelectorAll<HTMLElement>(`#spell-rank-rows-${rank} .spell-row`)]
            .filter(row => row.querySelector('.spell-row-name.clickable'));
    }

    it('nel gruppo di rango 3 c\'è la riga dell\'evocazione distintiva con «Evoca…»', async () => {
        const rows = await rowsAt(summoner(5), 3);
        expect(rows).toHaveLength(1);
        expect(rows[0].querySelector('.signature-icon')).not.toBeNull();
        expect(rows[0].querySelector('.spell-summon-btn')).not.toBeNull();
        expect(rows[0].querySelector<HTMLButtonElement>('.spell-cast-btn:not(.spell-summon-btn)')!.disabled).toBe(false);
    });

    it('dalla riga di rango 3: «Lancia» spende lo slot di rango 3, «Evoca…» apre il selettore al rango 3', async () => {
        const onUpdate = vi.fn();
        const rows = await rowsAt(summoner(5), 3, onUpdate);
        await act(async () => { rows[0].querySelector<HTMLButtonElement>('.spell-cast-btn:not(.spell-summon-btn)')!.click(); });
        expect(onUpdate.mock.calls[0][0].spellcasting.spellSlots[3].used).toBe(1);
        expect(onUpdate.mock.calls[0][0].spellcasting.spellSlots[1].used).toBe(0);
        await act(async () => { rows[0].querySelector<HTMLButtonElement>('.spell-summon-btn')!.click(); });
        const selects = [...document.querySelectorAll<HTMLSelectElement>('.summon-picker-modal select')];
        expect(selects.map(s => s.value)).toContain('3');
    });

    it('Master Summoner: nel rango 4 (0 slot normali) c\'è la riga distintiva, si evoca e si spende dagli slot d\'evocazione', async () => {
        const rows = await rowsAt(masterSummoner(), 4);
        expect(rows).toHaveLength(1);
        expect(rows[0].querySelector('.spell-summon-btn')).not.toBeNull();
        expect(rows[0].querySelector<HTMLButtonElement>('.spell-cast-btn:not(.spell-summon-btn)')!.disabled).toBe(true);
        expect(container.querySelectorAll('.restricted-slot-group .slot-icon')).toHaveLength(2);
        expect(container.querySelector('.restricted-slot-group h5')!.textContent).toBe('Convocatore Maestro - Grado incantesimo 4');
    });

    // Impossible Magic, «Heightening Spells»: l'incantesimo va conosciuto al rango a cui lo si lancia (firma = tutti i ranghi)
    describe('slot d\'evocazione: solo quello che si può davvero lanciare a quel rango', () => {
        const noSignature = (patch: Partial<NonNullable<Character['spellcasting']>> = {}): Character => {
            const c = summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 } }, []);
            return { ...c, spellcasting: { ...c.spellcasting!, ...patch } };
        };
        const groupRows = async (c: Character) => {
            await rowsAt(c, 4);
            return [...container.querySelectorAll<HTMLElement>('.restricted-slot-group .spell-row')]
                .filter(row => row.querySelector('.spell-row-name.clickable'));
        };

        it('evocazione imparata al rango 1, non distintiva: né riga nel gruppo né rango 4 in «Evoca…»', async () => {
            const c = noSignature();
            expect(await groupRows(c)).toHaveLength(0);
            expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-animal')).toEqual([1]);
            expect(container.querySelectorAll('.restricted-slot-group .slot-icon')).toHaveLength(2);
        });

        it('evocazione distintiva: la riga c\'è e «Evoca…» arriva al rango 4', async () => {
            const c = noSignature({ signatureSpells: [qaSpellId('Summon Animal')] });
            expect(await groupRows(c)).toHaveLength(1);
            expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-animal')).toContain(4);
        });

        it('imparata al rango dello slot come rango base (slot di 1°): la riga c\'è senza firma', async () => {
            const c = summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 1 } }, []);
            await rowsAt(c, 1);
            expect(container.querySelectorAll('.restricted-slot-group .spell-row .spell-row-name.clickable')).toHaveLength(1);
        });

        it('versione imparata al rango 4: la riga c\'è; una imparata al rango 3 non basta', async () => {
            const learned = (heightenedLevel: number) => noSignature({ heightenedSpells: [{ spellId: qaSpellId('Summon Animal'), heightenedLevel }] });
            expect(await groupRows(learned(4))).toHaveLength(1);
            expect(getSummonSourceRanks(getSummonSpellSources(learned(4)), 'summon-animal')).toEqual([1, 4]);
            expect(await groupRows(learned(3))).toHaveLength(0);
            expect(getSummonSourceRanks(getSummonSpellSources(learned(3)), 'summon-animal')).toEqual([1, 3]);
        });
    });

    describe('gruppo d\'evocazione: ammessi in breve e promemoria quando non c\'è nulla da lanciare', () => {
        const NOT_CASTABLE = 'Nessuna evocazione lanciabile: rendine una distintiva o imparane la versione di questo grado.';
        const NO_SUMMON = 'Nel repertorio non hai evocazioni di questo grado o inferiore.';
        const master = (signature: string[], known = ['Summon Animal', 'Force Barrage']) =>
            summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 }, spells: { known } }, signature);
        const groupText = async (c: Character) => {
            await rowsAt(c, 4);
            return container.querySelector('.restricted-slot-group p')!.textContent!;
        };

        it('evocazione non distintiva: tratti ammessi invece dell\'elenco di tutte le evocazioni, e cosa fare', async () => {
            expect(await groupText(master([]))).toBe(`Questi slot possono contenere solo: incantesimi con il tratto Convocazione o Incarnazione${NOT_CASTABLE}`);
        });

        it('con un\'evocazione lanciabile non c\'è nessun promemoria', async () => {
            expect(await groupText(master(['Summon Animal']))).toBe('Questi slot possono contenere solo: incantesimi con il tratto Convocazione o Incarnazione');
        });

        it('repertorio senza evocazioni: il promemoria dice quello', async () => {
            expect(await groupText(master([], ['Force Barrage']))).toContain(NO_SUMMON);
        });

        it('in inglese', async () => {
            localStorage.setItem('pf2e-language', 'en');
            expect(await groupText(master([]))).toBe('These slots can only hold: spells with the summon or incarnate traitNo summon you can cast here: make one a signature spell or learn its version of this rank.');
        });

        it('stampa: la riga degli slot d\'evocazione ha i tratti, non tutte le evocazioni del gioco', () => {
            for (const [language, label] of [['it', 'incantesimi con il tratto Convocazione o Incarnazione'], ['en', 'spells with the summon or incarnate trait']] as const) {
                const line = buildSpellPageLines(getSpellPrintData(master([])), language, 7).find(l => l.kind === 'restricted');
                expect(line).toMatchObject({ source: 'master-summoner', allowed: [label] });
            }
        });
    });

    it('evocazione non distintiva: si può imparare la versione di ogni rango lanciabile, anche quello solo d\'evocazione', async () => {
        const c = summoner(7, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 } }, []);
        const rows = await rowsAt(c, 1);
        const options = (name: string) => [...rows.find(r => r.querySelector('.spell-row-name')!.getAttribute('title')!.startsWith(name))!
            .querySelectorAll<HTMLOptionElement>('.heightened-add-select option')].map(o => o.value).filter(Boolean);
        expect(options('Evoca Animale')).toEqual(['2', '3', '4']);
        // Raffica di Forza non è un'evocazione: si ferma al rango degli slot normali
        expect(options('Raffica di Forza')).toEqual(['2', '3']);
    });

    it('Bardo 11: Eroismo e Lenire distintivi dal loro grado al 6°, lancio e stampa senza posti aggiuntivi', async () => {
        const known = ['Soothe', 'Heroism'];
        const bard = (signature: string[]) => summoner(11, { cls: 'Bard', spells: { known } }, signature);
        const c = bard(known);
        const onUpdate = vi.fn();
        await rowsAt(bard([]), 6);
        const empty = () => container.querySelectorAll('#spell-rank-rows-6 .placeholder').length;
        const before = empty();
        expect(before).toBeGreaterThan(0);
        const rows = await rowsAt(c, 6, onUpdate);
        expect(rows).toHaveLength(2);
        expect(empty()).toBe(before);
        expect(rows.find(r => r.textContent?.includes('Lenire'))?.textContent).toContain('6d10+24');
        const heroism = rows.find(r => r.textContent?.includes('Eroismo'))!;
        await act(async () => { heroism.querySelector<HTMLButtonElement>('.spell-cast-btn')!.click(); });
        const sc = onUpdate.mock.calls[0][0].spellcasting;
        expect(sc.spellSlots[6].used).toBe(1);
        expect(sc.spellSlots[3].used).toBe(0);
        const printed = getSpellPrintData(c).entries[0].ranks.flatMap(r =>
            r.spells.filter(s => s.spell.name === 'Heroism').map(s => s.spell));
        expect(printed.map(s => s.rank)).toEqual([3, 4, 5, 6]);
        expect(printed[3]).toMatchObject({ description: spell('Heroism').description, damage: null });
    });

    it('Eroismo appreso al 5° occupa un solo posto e resta una sola riga quando diventa distintivo', async () => {
        let c = summoner(11, { cls: 'Bard', spells: { known: ['Heroism'] } }, []);
        const onUpdate = (updated: Character) => { c = updated; };
        expect(await rowsAt(c, 5)).toHaveLength(0);
        const empty = () => container.querySelectorAll('#spell-rank-rows-5 .placeholder').length;
        const before = empty();
        const [row] = await rowsAt(c, 3, onUpdate);
        const select = row.querySelector<HTMLSelectElement>('.heightened-add-select');
        expect(select).not.toBeNull();
        expect([...select!.options].map(o => o.value)).toEqual(['', '4', '5', '6']);
        await act(async () => {
            select!.value = '5';
            select!.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(await rowsAt(c, 5)).toHaveLength(1);
        expect(empty()).toBe(before - 1);
        expect(await rowsAt(c, 6)).toHaveLength(0);
        const signed = { ...c, spellcasting: { ...c.spellcasting!, signatureSpells: [qaSpellId('Heroism')] } };
        expect(await rowsAt(signed, 5)).toHaveLength(1);
        expect(empty()).toBe(before - 1);
        expect(await rowsAt(signed, 6)).toHaveLength(1);
    });

    it('anche senza alcuna voce Heightened un distintivo segue gli slot e conserva il testo', () => {
        const c = summoner(7, { cls: 'Sorcerer', spells: { known: ['Bless'] } }, ['Bless']);
        const original = spell('Bless');
        expect(original.description).not.toContain('Heightened');
        expect(heightenedNames(c, 2)).toEqual(['Bless']);
        expect(heightenedNames(c, 5)).toEqual([]);
        expect(getSpontaneousHeightenedSpells(c, [original], 4)[0]).toMatchObject({
            rank: 4, baseRank: 1, description: original.description, area: original.area, damage: original.damage,
        });
    });

    it('un grado intermedio riservato alle evocazioni non offre Eroismo nella tendina', async () => {
        const c = summoner(9, { feats: [{ feat: 'Master Summoner', level: 6 }], patch: { masterSummonerRank: 4 },
            spells: { known: ['Heroism'] } }, []);
        const sc = c.spellcasting!;
        const [row] = await rowsAt({ ...c, spellcasting: { ...sc, spellSlots: { ...sc.spellSlots, 4: { max: 0, used: 0 } } } }, 3);
        expect([...row.querySelectorAll<HTMLOptionElement>('.heightened-add-select option')].map(o => o.value)).toEqual(['', '5']);
    });
});
