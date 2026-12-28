// @vitest-environment happy-dom
/**
 * Rilievo L2-17: un aumento di abilità può addestrare una Sapienza che il personaggio non ha (Player Core, Skill Increases: «become
 * trained in one skill in which they're untrained»). Ogni prova passa dalla finestra e legge scheda, piano e stampa ricalcolati.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, migrateCharacter, type Character, type CharacterFeat } from '../../types';
import { backgrounds } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getCountedSkillIncrease, applyExtraSkillIncrease, applySkillIncrease } from '../../utils/skillActions';
import { getFeatsByLevel } from '../../utils/printLevels';
import { buildPrintPage1, getSheetContext, makePrintTranslator } from '../../utils/printSheet';
import { layoutLevelTable } from '../../utils/printLayoutPages';
import { getCharacterAbpSkillPotency } from '../../utils/sheetSkillDefinitions';
import { getAbpSkillSlots } from '../../utils/choiceActions';
import { PrintPage2 } from '../print/PrintPage2';
import { buildLevelSections } from './levelSections';
import { RestModal } from './RestModal';
import { calculateSkills } from '../../utils/sheetStats';
import { backgroundHasFreeLoreChoice } from '../../utils/ancestryBackgroundEffects';
import { getLoreIncrease, getNewLoreNames } from '../../utils/loreIncreases';
import { SkillIncreaseModal } from './SkillIncreaseModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

let root: Root | undefined;
const close = async () => { if (root) await act(async () => { root!.unmount(); }); root = undefined; };
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); });
afterEach(async () => {
    await close();
    vi.unstubAllGlobals();
    localStorage.clear();
});

const sheet = (extra: Partial<Character> = {}, className = 'Fighter'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 3, ...extra } as Character);
const entry = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra };
};
const background = (name: string) => backgrounds.find(b => b.name === name)!.id;
const lores = (c: Character) => c.skills.filter(s => /lore/i.test(s.name)).map(s => `${s.name}:${s.proficiency}`);

/** Sapienze della scheda e della stampa, col bonus di competenza */
const shown = (c: Character) => {
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
    return calculateSkills(c, conditionPenalties, armorPenaltyInfo).filter(s => / lore$/i.test(s.name)).map(s => `${s.nameIt}:${s.breakdown?.proficiency}`);
};
const printed = (c: Character) => buildPrintPage1(c, 'it').skills.filter(s => s.isLore).map(s => `${s.name}:${s.proficiency}`);

/** La finestra aperta su un posto; `apply` conferma e dà la scheda ricalcolata */
async function open(start: Character, level: number, { extraIndex, language = 'it' }: { extraIndex?: number; language?: 'it' | 'en' } = {}) {
    await close();
    localStorage.setItem('pf2e-language', language);
    const container = document.createElement('div');
    root = createRoot(container);
    let applied: Character | undefined;
    let character = start;
    /** La scheda che la finestra riceve; di nuovo a finestra aperta: è cambiata da un'altra scheda del browser o da un altro dispositivo */
    const receive = (next: Character) => act(async () => {
        character = next;
        root!.render(<LanguageProvider><SkillIncreaseModal character={character} level={level} extraIndex={extraIndex} onClose={() => undefined}
            onApply={name => { applied = extraIndex === undefined ? applySkillIncrease(character, level, name) : applyExtraSkillIncrease(character, level, extraIndex, name); }} /></LanguageProvider>);
    });
    await receive(start);
    const byId = <T extends HTMLElement = HTMLElement>(id: string) => container.querySelector<T>(`[data-testid="${id}"]`);
    const click = (el: HTMLElement | null) => act(async () => { el!.click(); });
    const applyButton = () => container.querySelector<HTMLButtonElement>('.modal-btn-primary')!;
    const write = async (text: string) => {
        if (!byId('skill-increase-lore-input')) await click(byId('skill-increase-tab-lore'));
        const input = byId<HTMLInputElement>('skill-increase-lore-input')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    };
    return {
        container, byId, click, write, applyButton,
        change: (patch: Partial<Character>) => receive(recalculateCharacter({ ...character, ...patch })),
        rows: () => Array.from(container.querySelectorAll('.skill-increase-option')).map(b => b.textContent),
        choose: async (text: string) => { await write(text); await click(byId('skill-increase-lore-add')); },
        selected: () => Array.from(container.querySelectorAll('.skill-increase-option.selected')).map(b => b.textContent),
        alert: () => container.querySelector('[role="alert"]')?.textContent ?? '',
        apply: async () => { await click(applyButton()); return applied; },
    };
}

/** Scrive un nome, conferma, e dà la scheda; undefined se «Applica» non si può premere */
async function increase(character: Character, level: number, text: string, extraIndex?: number): Promise<Character | undefined> {
    const view = await open(character, level, { extraIndex });
    await view.choose(text);
    return view.applyButton().disabled ? undefined : view.apply();
}

describe('scegliere una Sapienza nuova', () => {
    it('all\'apertura la finestra mostra le abilità; un solo pulsante salva', async () => {
        const view = await open(sheet(), 3);
        expect(view.byId('skill-athletics')).not.toBeNull();
        expect(view.byId('skill-increase-lore-input')).toBeNull();
        expect(view.container.querySelectorAll('.modal-btn-primary')).toHaveLength(1);
        await view.click(view.byId('skill-increase-tab-lore'));
        expect(view.container.querySelectorAll('.modal-btn-primary')).toHaveLength(1);
        expect(view.applyButton().disabled).toBe(true);
    });

    it('scritta: «Senza addestramento → Addestrato», poi scheda, piano e stampa la dicono uguale', async () => {
        const view = await open(sheet(), 3);
        await view.choose('Guerra');
        expect(view.selected()).toEqual(['Sapienza (Guerra)Senza addestramento→Addestrato']);
        const c = (await view.apply())!;
        expect(c.skillIncreases[3]).toBe('Warfare Lore');
        expect(lores(c)).toEqual(['Warfare Lore:trained']);
        expect(getCountedSkillIncrease(c, 3)).toBe('Warfare Lore');
        expect(getFeatsByLevel(c, 'it').find(r => r.level === 3)?.skillIncrease).toBe('Sapienza (Guerra)');
        // Addestrato al 3°: +2 e il livello; non c'è sotto il livello dell'aumento, torna risalendo
        expect([shown(c), printed(c)]).toEqual([['Sapienza (Guerra):5'], ['Sapienza (Guerra):5']]);
        const down = recalculateCharacter({ ...c, level: 2 });
        expect(lores(down)).toEqual([]);
        expect(lores(recalculateCharacter({ ...down, level: 3 }))).toEqual(['Warfare Lore:trained']);
    });

    it('dall\'elenco, anche filtrato, e in inglese', async () => {
        const view = await open(sheet(), 3, { language: 'en' });
        await view.write('sail');
        const rows = Array.from(view.container.querySelectorAll('.skill-increase-option')).map(r => r.textContent);
        expect(rows).toEqual(['Sailing LoreUntrained→Trained']);
        await view.click(view.byId('skill-sailing_0020lore'));
        expect(lores((await view.apply())!)).toEqual(['Sailing Lore:trained']);
    });

    it('Invio nella casella sceglie il nome, senza salvare', async () => {
        const view = await open(sheet(), 3);
        await view.write('Gelati Artigianali');
        await act(async () => {
            view.byId('skill-increase-lore-input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        });
        expect(view.selected()).toEqual(['Sapienza (Gelati Artigianali)Senza addestramento→Addestrato']);
        expect(lores((await view.apply())!)).toEqual(['Gelati Artigianali Lore:trained']);
    });

    it('la Sapienza scelta si vede anche fra le abilità, e si può tornare a un\'altra abilità', async () => {
        const view = await open(sheet(), 3);
        await view.choose('Guerra');
        await view.click(view.byId('skill-increase-tab-skills'));
        expect(view.selected()).toEqual(['Sapienza (Guerra)Senza addestramento→Addestrato']);
        await view.click(view.byId('skill-stealth'));
        expect(lores((await view.apply())!)).toEqual([]);
    });

    it('vale per l\'aumento aggiunto a mano', async () => {
        const c = (await increase(sheet({ extraSkillIncreases: { 3: 2 } }), 3, 'Guerra', 0))!;
        expect([c.extraSkillIncreaseChoices?.[3], lores(c)]).toEqual([['Warfare Lore'], ['Warfare Lore:trained']]);
        const again = (await increase(c, 3, 'Warfare', 1))!;
        expect([again.extraSkillIncreaseChoices?.[3], lores(again)]).toEqual([['Warfare Lore', 'Warfare Lore'], ['Warfare Lore:expert']]);
        const view = await open(again, 3, { extraIndex: 0 });
        expect([view.selected(), view.applyButton().disabled]).toEqual([['Sapienza (Guerra)Senza addestramento→Addestrato'], false]);
    });
});

describe('una Sapienza è una sola, comunque sia scritta', () => {
    const spellings = ['Warfare', 'warfare lore', 'WARFARE', '  Warfare   Lore ', 'Lore: Warfare', 'lore : warfare', 'Lore (Warfare)', 'warfare-lore',
        'Guerra', 'conoscenza guerra', 'Sapienza (Guerra)', 'Sapienza: Guerra', 'Guerra Lore'];

    it('si salva sempre col nome inglese', async () => {
        const saved: Record<string, string | undefined> = {};
        for (const text of spellings) saved[text] = (await increase(sheet(), 3, text))?.skillIncreases[3];
        expect(saved).toEqual(Object.fromEntries(spellings.map(text => [text, 'Warfare Lore'])));
    });

    it('una che il personaggio ha già si alza, non se ne crea una seconda', async () => {
        const has = sheet({ backgroundId: background('Warrior') });
        expect(lores(has)).toEqual(['Warfare Lore:trained']);
        for (const text of spellings) expect([text, lores((await increase(has, 3, text))!)]).toEqual([text, ['Warfare Lore:expert']]);
    });

    // «Carnedistorta» e «Carnedeforme» erano i nomi italiani di Fleshwarp: chi li ha già scritti ritrova la stessa Sapienza
    it('Fleshwarp: «Carnedeformato», e i nomi di prima valgono ancora', async () => {
        for (const text of ['Carnedeformato', 'Carnedeforme', 'Sapienza (Carnedeforme)', 'Carnedistorta', 'Sapienza (Carnedistorta)', 'Fleshwarp']) {
            const c = (await increase(sheet(), 3, text))!;
            expect([text, c.skillIncreases[3], shown(c)]).toEqual([text, 'Fleshwarp Lore', ['Sapienza (Carnedeformato):5']]);
        }
        for (const saved of ['Carnedeforme Lore', 'Sapienza (Carnedeforme)', 'Carnedistorta Lore']) {
            const old = sheet({ level: 5, skillIncreases: { 3: 'Fleshwarp Lore', 5: saved } });
            expect([saved, lores(old), inPlan(old, 'skillIncrease5'), inPrint(old, 5).skillIncrease])
                .toEqual([saved, ['Fleshwarp Lore:expert'], 'Sapienza (Carnedeformato)', 'Sapienza (Carnedeformato)']);
        }
    });

    // Fleshwarping, il procedimento: prima «Distorsione della Carne»
    it('Fleshwarping: «Deformazione della Carne», e il nome di prima vale ancora', async () => {
        for (const text of ['Deformazione della Carne', 'Distorsione della Carne', 'Sapienza (Distorsione della Carne)', 'Fleshwarping']) {
            const c = (await increase(sheet(), 3, text))!;
            expect([text, c.skillIncreases[3], shown(c)]).toEqual([text, 'Fleshwarping Lore', ['Sapienza (Deformazione della Carne):5']]);
        }
        expect(lores(sheet({ level: 5, skillIncreases: { 3: 'Fleshwarping Lore', 5: 'Distorsione della Carne Lore' } }))).toEqual(['Fleshwarping Lore:expert']);
    });

    it('due nomi inglesi con lo stesso nome italiano sono la stessa (Cave / Cavern: «Caverne»)', async () => {
        const has = sheet({ level: 5, skillIncreases: { 3: 'Cave Lore' } });
        expect(lores((await increase(has, 5, 'Caverne'))!)).toEqual(['Cave Lore:expert']);
        const view = await open(has, 5);
        await view.write('Caverne');
        // La ricerca trova anche «Sapienza (Verme delle Caverne)» (Cave Worm Lore), che è un'altra Sapienza
        expect(view.rows().map(r => /^Sapienza \([^)]*\)/.exec(r!)?.[0]).sort()).toEqual(['Sapienza (Caverne)', 'Sapienza (Verme delle Caverne)']);
    });

    // In inglese i due nomi si vedono diversi: sono due Sapienze, in elenco e scrivendo
    it('le gemelle italiane (Cave / Cavern): distinte in inglese, una sola in italiano', async () => {
        const pairs = [['Cave', 'Cavern'], ['Alchemy', 'Alchemical'], ['Weather', 'Meteorology'], ['Mountain', 'Mountains']];
        for (const [has, other] of [...pairs, ...pairs.map(([a, b]) => [b, a])]) {
            const c = sheet({ level: 5, skillIncreases: { 3: `${has} Lore` } });
            const view = await open(c, 5, { language: 'en' });
            await view.click(view.byId('skill-increase-tab-lore'));
            expect([other, view.byId(`skill-${other.toLowerCase()}_0020lore`) !== null]).toEqual([other, true]);
            await view.choose(other);
            expect(view.selected()).toEqual([`${other} LoreUntrained→Trained`]);
            expect(lores((await view.apply())!).sort()).toEqual([`${has} Lore:trained`, `${other} Lore:trained`].sort());
            // Quella che ha già si alza ancora
            const own = await open(c, 5, { language: 'en' });
            await own.choose(has);
            expect(lores((await own.apply())!)).toEqual([`${has} Lore:expert`]);
            // In italiano la scritta è una: chi ne ha già una la alza, da tutti e due i nomi
            expect(lores((await increase(c, 5, other))!)).toEqual([`${has} Lore:expert`]);
        }
        // Nella stessa apertura: vale l'ultima scritta
        const view = await open(sheet(), 3, { language: 'en' });
        await view.choose('Cave');
        await view.choose('Cavern');
        expect(view.selected()).toEqual(['Cavern LoreUntrained→Trained']);
        expect(lores((await view.apply())!)).toEqual(['Cavern Lore:trained']);
    });

    it('in inglese ogni nome dell\'elenco, scritto, è quella Sapienza, e averne una toglie solo lei', () => {
        const names = getNewLoreNames([], 'en');
        expect(names.length).toBeGreaterThan(100);
        expect(names.filter(name => JSON.stringify(getLoreIncrease(name, [], 3, 'en')) !== JSON.stringify({ name, isNew: true }))).toEqual([]);
        const own = (name: string) => [{ name, ability: 'int', proficiency: 'trained' }] as Parameters<typeof getNewLoreNames>[0];
        expect(names.filter(name => getNewLoreNames(own(name), 'en').length !== names.length - 1)).toEqual([]);
    });

    // «Fate» era l'etichetta italiana di Fey Lore (oggi «Fatati», lotto 3b) ed è una parola inglese (il destino)
    it('«Fate»: in italiano i fatati, in inglese il destino, anche con Fey Lore già sulla scheda', async () => {
        const saved = async (language: 'it' | 'en', c: Character, level: number) => {
            const view = await open(c, level, { language });
            await view.choose('fate');
            return (await view.apply())!.skillIncreases[level];
        };
        const has = sheet({ level: 5, skillIncreases: { 3: 'Fey Lore' } });
        // La stessa risposta in ogni forma: «Sapienza» davanti dice che il nome è italiano
        for (const text of ['Fate Lore', 'Lore: Fate', 'Lore (Fate)']) {
            const names: string[] = [];
            for (const language of ['it', 'en'] as const) {
                const view = await open(sheet(), 3, { language });
                await view.choose(text);
                names.push((await view.apply())!.skillIncreases[3]);
            }
            expect([text, names]).toEqual([text, ['Fey Lore', 'Fate Lore']]);
        }
        expect([await saved('it', sheet(), 3), await saved('en', sheet(), 3), await saved('it', has, 5), await saved('en', has, 5)])
            .toEqual(['Fey Lore', 'Fate Lore', 'Fey Lore', 'Fate Lore']);
        const today = await open(sheet(), 3, { language: 'it' });
        await today.choose('Fatati');
        expect((await today.apply())!.skillIncreases[3]).toBe('Fey Lore');
    });

    it('apostrofo curvo delle tastiere dei telefoni', async () => {
        const has = sheet({ level: 5, skillIncreases: { 3: 'Hunter\'S Moon Lore' } });
        expect(lores((await increase(has, 5, 'hunter’s moon'))!)).toEqual(['Hunter\'S Moon Lore:expert']);
    });

    it('nell\'elenco italiano nessuna etichetta è doppia', async () => {
        const view = await open(sheet(), 3);
        await view.click(view.byId('skill-increase-tab-lore'));
        const rows = Array.from(view.container.querySelectorAll('.skill-increase-name')).map(r => r.textContent);
        expect(rows.filter((r, i) => rows.indexOf(r) !== i)).toEqual([]);
        expect(rows).toContain('Sapienza (Caverne)');
    });

    it('già al grado massimo del livello: non si applica, e lo dice', async () => {
        const has = sheet({ level: 5, backgroundId: background('Warrior'), skillIncreases: { 3: 'Warfare Lore' } });
        const view = await open(has, 5);
        await view.choose('Guerra');
        expect([view.selected(), view.applyButton().disabled]).toEqual([[], true]);
        expect(view.alert()).toContain('grado massimo');
    });

    // La giunzione salva «Lore: X»: la riga della scheda è la stessa Sapienza, si vede e si alza
    it('la Sapienza di una giunzione del Cineta', async () => {
        const gate = getClassIdByName('Kineticist')!;
        const c = sheet({ level: 7, manualSkillTraining: ['Stealth'],
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice: 'Lore: Elemental Planes' } } as Character['kineticistJunctions'] }, 'Kineticist');
        expect(c.classId).toBe(gate);
        expect(lores(c)).toEqual(['Elemental Planes Lore:trained']);
        expect([shown(c), printed(c)]).toEqual([['Sapienza (Elemental Planes):9'], ['Sapienza (Elemental Planes):9']]);
        expect(lores((await increase(c, 7, 'elemental planes'))!)).toEqual(['Elemental Planes Lore:expert']);
        // Addestrata prima dall'aumento del 3°: una riga sola
        expect(lores((await increase(c, 3, 'Lore: Elemental Planes'))!)).toEqual(['Elemental Planes Lore:trained']);
    });
});

describe('nomi che non si possono applicare', () => {
    it('vuoto, generico o di un\'altra abilità (nelle due lingue)', async () => {
        const applied: string[] = [];
        for (const text of ['', '   ', '...', 'Lore', 'Lore:', 'Sapienza', 'Sapienze', 'Sapienza ()', 'Lore Lore', 'Athletics', 'atletica', ' STEALTH ', 'Furtività', 'Società', 'Perception', 'Percezione',
            // Nemmeno con «Lore» o «Sapienza» davanti o dietro
            'Lore: Athletics', 'Athletics Lore', 'Lore (Athletics)', 'athletics-lore', 'Lore: Athletics Lore', 'Lore of Athletics', 'Sapienza (Atletica)', 'Sapienza: Atletica', 'Sapienza Atletica',
            'Atletica Lore', 'Lore: Atletica', 'Sapienza (Athletics)', 'Sapienza (Società)', 'Lore: Societa\u0300', 'Perception Lore',
            'Atletica Sapienza', 'Athletics Sapienza', 'furtività  conoscenza', 'Percezione Sapienza', 'Atletica Lore Lore', 'Atletica Sapienza Lore', 'Lore: Atletica Sapienza',
            'Sapienza Atletica Sapienza', 'Sapienza Lore']) {
            if (await increase(sheet(), 3, text)) applied.push(text);
        }
        expect(applied).toEqual([]);
        // Un soggetto libero che finisce con quella parola resta com'è
        expect((await increase(sheet(), 3, 'Dei della Sapienza'))!.skillIncreases[3]).toBe('Dei Della Sapienza Lore');
        const view = await open(sheet(), 3);
        await view.choose('Atletica');
        expect(view.alert()).not.toBe('');
        await view.write('Guerra');
        expect(view.alert()).toBe('');
    });

    // fixedRankLores: «you can't increase your proficiency rank in … by any other means»
    it('le cinque dal grado fisso non sono nuove, né dall\'elenco né scritte', async () => {
        const applied: string[] = [];
        for (const text of ['Bardic', 'Tradizione Bardica', 'Sapienza Bardica', 'Sapienza dei Bardi', 'Gossip Lore', 'Lore: Gossip', 'Pettegolezzi', 'Folktales', 'Loremaster Lore', 'wild-mimic-lore']) {
            if (await increase(sheet(), 3, text)) applied.push(text);
        }
        expect(applied).toEqual([]);
        const view = await open(sheet(), 3, { language: 'en' });
        await view.click(view.byId('skill-increase-tab-lore'));
        const rows = Array.from(view.container.querySelectorAll('.skill-increase-name')).map(r => r.textContent);
        expect(rows.length).toBeGreaterThan(200);
        expect(rows.filter(r => /bardic|gossip|folktales|loremaster|wild mimic|any one|one terrain/i.test(r!))).toEqual([]);
    });

    it('Leggende Popolari di un background senza il talento è una Sapienza normale: si alza', async () => {
        const free = backgrounds.find(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions))!;
        const has = sheet({ backgroundId: free.id, backgroundLoreChoice: 'Folktales Lore' });
        expect(lores((await increase(has, 3, 'Folktales'))!)).toEqual(['Folktales Lore:expert']);
        // Dal 2° il talento (con la sua Dedizione) ne fissa il grado: non si sceglie più. La Dedizione da sola no
        const folklorist = entry('Folklorist Dedication', 2);
        expect(lores((await increase({ ...has, feats: [folklorist] }, 3, 'Folktales'))!)).toEqual(['Folktales Lore:expert']);
        expect(await increase({ ...has, feats: [folklorist, entry('Folktales Lore', 2)] }, 3, 'Folktales')).toBeUndefined();
    });
});

/** Cineta con la giunzione che addestra la Sapienza scritta */
const withJunction = (written: string, extra: Partial<Character> = {}) => sheet({ level: 7, manualSkillTraining: ['Stealth'],
    kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice: `Lore: ${written}` } } as Character['kineticistJunctions'], ...extra }, 'Kineticist');
const inPlan = (character: Character, id: string, language: 'it' | 'en' = 'it') => buildLevelSections({
    character, t: (k: string) => k, language, getName: (e: { name: string; nameIt?: string }) => (language === 'it' && e.nameIt) || e.name,
    choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
    selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined, onOpenSelection: () => undefined, openChoiceModal: () => undefined,
} as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices).find(r => r.id === id)?.value;
const inPrint = (c: Character, level: number, language: 'it' | 'en' = 'it') => getFeatsByLevel(c, language).find(r => r.level === level)!;

describe('«Applica» salva solo la scelta che si vede', () => {
    it('spento mentre nella casella c\'è un testo non scelto, qualunque sia la scelta di prima', async () => {
        for (const saved of ['Stealth', 'Warfare Lore', undefined]) {
            const view = await open(sheet(saved ? { skillIncreases: { 3: saved } } : {}), 3);
            // «gue» filtra e lascia in vista Guerra: resta comunque un testo da scegliere
            for (const text of ['Navigazione', 'gue', 'zzz']) {
                await view.write(text);
                expect([saved, text, view.applyButton().disabled]).toEqual([saved, text, true]);
            }
            expect(await view.apply()).toBeUndefined();
            await view.choose('Navigazione');
            expect(view.applyButton().disabled).toBe(false);
            expect((await view.apply())!.skillIncreases[3]).toBe('Sailing Lore');
        }
    });

    it('un nome rifiutato resta da scegliere', async () => {
        const view = await open(sheet({ skillIncreases: { 3: 'Stealth' } }), 3);
        await view.choose('Atletica');
        expect([view.alert() !== '', view.applyButton().disabled]).toEqual([true, true]);
    });

    it('svuotata la casella, la scelta di prima si rivede e si può salvare', async () => {
        const view = await open(sheet({ skillIncreases: { 3: 'Stealth' } }), 3);
        await view.write('Guerra');
        await view.write('');
        expect([view.selected(), view.applyButton().disabled]).toEqual([['FurtivitàSenza addestramento→Addestrato'], false]);
    });

    it('la riga cliccata nell\'elenco filtrato è la scelta: la casella si svuota', async () => {
        const view = await open(sheet({ skillIncreases: { 3: 'Stealth' } }), 3);
        await view.write('navigaz');
        await view.click(view.container.querySelector<HTMLElement>('.skill-increase-option'));
        expect([view.byId<HTMLInputElement>('skill-increase-lore-input')!.value, view.selected(), view.applyButton().disabled])
            .toEqual(['', ['Sapienza (Navigazione)Senza addestramento→Addestrato'], false]);
    });

    it('cambiando scheda il testo non scelto si toglie', async () => {
        const view = await open(sheet({ skillIncreases: { 3: 'Stealth' } }), 3);
        await view.write('Guerra');
        await view.click(view.byId('skill-increase-tab-skills'));
        expect([view.selected(), view.applyButton().disabled]).toEqual([['FurtivitàSenza addestramento→Addestrato'], false]);
        await view.click(view.byId('skill-increase-tab-lore'));
        expect(view.byId<HTMLInputElement>('skill-increase-lore-input')!.value).toBe('');
    });
});

describe('un nome solo su scheda, finestra, piano e stampa', () => {
    // «Lore: Warfare Lore»: la finestra di prima salvava così la Sapienza di una giunzione scritta per intero
    it('aumento salvato «Lore: X Lore» o «Lore: X»', async () => {
        for (const [written, saved] of [['Warfare Lore', 'Lore: Warfare Lore'], ['Guerra Lore', 'Lore: Guerra Lore'], ['Warfare', 'Lore: Warfare']]) {
            const c = withJunction(written, { skillIncreases: { 7: saved } });
            expect([saved, lores(c), shown(c), printed(c)]).toEqual([saved, ['Warfare Lore:expert'], ['Sapienza (Guerra):11'], ['Sapienza (Guerra):11']]);
            expect([saved, inPlan(c, 'skillIncrease7'), inPrint(c, 7).skillIncrease]).toEqual([saved, 'Sapienza (Guerra)', 'Sapienza (Guerra)']);
            expect([saved, inPlan(c, 'skillIncrease7', 'en'), inPrint(c, 7, 'en').skillIncrease]).toEqual([saved, 'Warfare Lore', 'Warfare Lore']);
            expect([saved, (await open(c, 7)).selected()]).toEqual([saved, ['Sapienza (Guerra)Addestrato→Esperto']]);
        }
    });

    it('una delle cinque dal grado fisso, senza il suo talento: vale come prima', async () => {
        for (const saved of ['Lore: Gossip Lore', 'Lore: Gossip']) {
            const c = withJunction(saved.slice(6), { skillIncreases: { 7: saved } });
            expect([saved, lores(c), getCountedSkillIncrease(c, 7)]).toEqual([saved, ['Gossip Lore:expert'], saved]);
            expect([inPlan(c, 'skillIncrease7'), inPrint(c, 7).skillIncrease]).toEqual([shown(c)[0].split(':')[0], shown(c)[0].split(':')[0]]);
        }
        // Senza la giunzione è quel che resta di una scelta tolta: non addestra nulla e la casella è da riempire
        const alone = sheet({ level: 7, skillIncreases: { 7: 'Lore: Gossip Lore' } });
        expect([lores(alone), getCountedSkillIncrease(alone, 7)]).toEqual([[], '']);
    });

    it('la stessa Sapienza da un background, comunque scritta', async () => {
        const free = backgrounds.find(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions))!;
        for (const written of ['Lore: Guerra', 'Lore (Warfare)', 'Sapienza: Guerra', 'Sapienza (Guerra)', 'lore: warfare lore', 'WARFARE']) {
            const c = sheet({ backgroundId: free.id, backgroundLoreChoice: written, skillIncreases: { 3: 'Warfare Lore' } });
            // Le maiuscole restano come scritte, la riga è una
            expect([written, lores(c).map(l => l.toLowerCase())]).toEqual([written, ['warfare lore:expert']]);
        }
        // Apostrofo curvo, accento composto
        for (const [a, b] of [['Hunter’s Moon', 'Hunter\'s Moon'], ['Citta\u0300 Vecchia', 'Citt\u00e0 Vecchia']]) {
            const c = sheet({ backgroundId: free.id, backgroundLoreChoice: a });
            const up = (await increase(c, 3, b))!;
            expect([a, lores(up).map(l => l.split(':')[1])]).toEqual([a, ['expert']]);
        }
    });

    // Il background «Lore: Warfare» dava la riga «Lore: Warfare Lore»: il tomo e Assurance salvati con quel nome valgono ancora
    it('tomo e Assurance già salvati su «Lore: X Lore»', () => {
        const free = backgrounds.find(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions))!;
        const c = sheet({ level: 5, backgroundId: free.id, backgroundLoreChoice: 'Lore: Warfare', feats: [entry('Assurance', 2, { source: 'skill', slotType: 'skill', choices: ['Lore: Warfare Lore'] })],
            thaumaturgeImplements: { implements: ['tome'], tomeSkills: ['Lore: Warfare Lore', 'Stealth'] } as Character['thaumaturgeImplements'] }, 'Thaumaturge');
        expect(c.skills.filter(s => /warfare/i.test(s.name)).map(s => [s.name, s.proficiency, s.assuranceRanks])).toEqual([['Warfare Lore', 'expert', 1]]);
        const rest = renderToStaticMarkup(<LanguageProvider><RestModal character={c} onClose={() => undefined} onCharacterUpdate={() => undefined} initialTab="long" /></LanguageProvider>);
        expect(rest).toContain('<option value="Warfare Lore" selected="">');
        expect(rest).not.toContain('Lore: Warfare');
    });

    // Il potenziamento ABP è salvato col nome della riga: la riga cambia nome, il bonus resta
    it('il potenziamento ABP già salvato su «Lore: X Lore»', () => {
        const c = withJunction('Warfare Lore', { variantRules: { automaticBonusProgression: true } as Character['variantRules'], abpSkillChoices: { 3: ['lore: warfare lore'] } });
        expect(getCharacterAbpSkillPotency(c)).toEqual({ 'warfare lore': 1 });
        expect(getAbpSkillSlots(c, 3).map(s => s.value)).toEqual(['warfare lore']);
    });
});

describe('aumento aggiunto a mano: piano e tabella di stampa', () => {
    it('ogni abilità, Sapienze comprese; il posto vuoto resta da scrivere', () => {
        const c = sheet({ level: 5, skillIncreases: { 3: 'Stealth' }, extraSkillIncreases: { 2: 1, 3: 3 }, extraSkillIncreaseChoices: { 2: ['athletics'], 3: ['Warfare Lore', '', 'Lore: Devil Lore'] } });
        for (const [level, names] of [[2, ['Atletica']], [3, ['Sapienza (Guerra)', '', 'Sapienza (Diavoli)']]] as Array<[number, string[]]>) {
            expect(inPrint(c, level).extraSkillIncreases).toEqual(names);
            expect(names.map((_, i) => inPlan(c, `extraSkillIncrease${level}-${i}`))).toEqual(names);
        }
        expect([inPrint(c, 2).skillIncrease, inPrint(c, 3).skillIncrease]).toEqual([undefined, 'Furtività']);
        expect(inPrint(c, 4)).not.toHaveProperty('extraSkillIncreases');
        const page = renderToStaticMarkup(<PrintPage2 data={{ name: '', levels: [], inventory: { groups: [], bulk: {}, invested: {}, wealth: {} } } as never}
            layout={{ levels: layoutLevelTable(getFeatsByLevel(c, 'it'), 280), inventory: { columns: [[], []], hidden: 0 }, usedMm: 0 }} subtitle="" t={makePrintTranslator('it')} />);
        expect(page.match(/Aumento abilità[^<]*/g)?.slice(0, 5)).toEqual(['Aumento abilità (Custom): Atletica', 'Aumento abilità: Furtività',
            'Aumento abilità (Custom): Sapienza (Guerra)', 'Aumento abilità (Custom): ________', 'Aumento abilità (Custom): Sapienza (Diavoli)']);
    });

    it('la scelta che non vale è vuota in tutti e due', () => {
        const c = sheet({ extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: ['Gossip Lore', 'Stealth'] } });
        expect([inPrint(c, 3).extraSkillIncreases, inPlan(c, 'extraSkillIncrease3-0')]).toEqual([[''], '']);
    });
});

describe('critica del correttivo', () => {
    const FREE = () => backgrounds.find(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions))!.id;

    it('a ogni livello scheda, piano e stampa hanno lo stesso nome, con la Sapienza che arriva da tre fonti', () => {
        const c = withJunction('Sapienza (Guerra)', { level: 20, backgroundId: FREE(), backgroundLoreChoice: 'Lore (Warfare)', extraSkillIncreases: { 9: 1 }, extraSkillIncreaseChoices: { 9: ['Sapienza (Guerra)'] },
            skillIncreases: { 3: 'Warfare Lore', 7: 'Lore: Warfare Lore', 11: 'Guerra Lore', 15: 'warfare-lore', 17: 'Warfare Lore' } });
        const ranks: Record<number, string> = {};
        for (let level = 1; level <= 20; level++) {
            const at = recalculateCharacter({ ...c, level });
            expect([level, lores(at).length, shown(at).length]).toEqual([level, 1, 1]);
            ranks[level] = lores(at)[0];
        }
        // Gli aumenti in eccesso (9°, 11°, 17°) non alzano nulla ma restano scelti
        expect([1, 3, 7, 9, 11, 14, 15, 20].map(l => ranks[l].split(':')[1])).toEqual(['trained', 'expert', 'master', 'master', 'master', 'master', 'legendary', 'legendary']);
        for (const level of [3, 7, 11, 15, 17]) expect([inPlan(c, `skillIncrease${level}`), inPrint(c, level).skillIncrease]).toEqual(['Sapienza (Guerra)', 'Sapienza (Guerra)']);
        expect([inPlan(c, 'extraSkillIncrease9-0'), inPrint(c, 9).extraSkillIncreases]).toEqual(['Sapienza (Guerra)', ['Sapienza (Guerra)']]);
        expect(c.kineticistJunctions?.[5]).toMatchObject({ skillChoice: 'Lore: Sapienza (Guerra)' });
    });

    it('«Lore: X» che non ha mai addestrato nulla resta com\'era: nessuna riga, casella piena', () => {
        const c = sheet({ skillIncreases: { 3: 'Lore: Warfare' } });
        expect([lores(c), inPlan(c, 'skillIncrease3'), inPrint(c, 3).skillIncrease]).toEqual([[], 'Sapienza (Guerra)', 'Sapienza (Guerra)']);
    });

    it('scelte, testi e schede in sequenza: si salva sempre l\'ultima riga in vista', async () => {
        const view = await open(sheet(), 3);
        await view.choose('Guerra');
        await view.write('Navigazione');
        expect(await view.apply()).toBeUndefined();
        await view.write('   ');
        expect([view.selected(), view.applyButton().disabled]).toEqual([['Sapienza (Guerra)Senza addestramento→Addestrato'], false]);
        await view.choose('atletica');
        await view.click(view.byId('skill-increase-tab-lore'));
        expect([view.alert() !== '', view.applyButton().disabled]).toEqual([true, true]);
        await view.click(view.byId('skill-increase-tab-skills'));
        await view.click(view.byId('skill-stealth'));
        await view.click(view.byId('skill-increase-tab-lore'));
        expect([view.alert(), view.selected()]).toEqual(['', ['FurtivitàSenza addestramento→Addestrato']]);
        expect((await view.apply())!.skillIncreases[3]).toBe('Stealth');
    });

    it('molti aumenti a mano in un livello: la tabella resta nella pagina e dice quanti ne mancano', () => {
        const c = sheet({ level: 20, extraSkillIncreases: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i + 1, 5])) });
        const { rows, usedMm } = layoutLevelTable(getFeatsByLevel(c, 'it'), 170);
        expect(usedMm).toBeLessThanOrEqual(170);
        for (const row of rows) {
            const wanted = getFeatsByLevel(c, 'it')[row.level - 1];
            const lines = wanted.slots.filter(s => !['class', 'archetype', 'secondClass'].includes(s.type)).length + (wanted.abilityBoost || wanted.skillIncrease !== undefined ? 1 : 0) + 5;
            expect([row.level, row.left.reduce((n, l) => n + (l.kind === 'more' ? l.hidden : l.items), 0)]).toEqual([row.level, lines]);
        }
    });
});

describe('riaprire e cambiare', () => {
    it('riaperta: la Sapienza che solo quell\'aumento addestra è selezionata e si conferma', async () => {
        for (const saved of ['Warfare Lore', 'warfare lore', 'Guerra Lore', 'Gelati Lore']) {
            const c = sheet({ skillIncreases: { 3: saved } });
            const view = await open(c, 3);
            expect([saved, view.selected().length, view.applyButton().disabled]).toEqual([saved, 1, false]);
            // provata un'altra abilità, quella salvata è ancora lì
            await view.click(view.byId('skill-stealth'));
            await view.click(Array.from(view.container.querySelectorAll<HTMLElement>('.skill-increase-option')).at(-1)!);
            expect(lores((await view.apply())!).map(l => l.toLowerCase())).toEqual(lores(c).map(l => l.toLowerCase()));
        }
    });

    it('Accolito, aumento sulla sua Sapienza (Scrittura), poi Bracciante: la finestra la riconferma, anche nell\'aumento aggiunto a mano', async () => {
        for (const extraIndex of [undefined, 0]) {
            const slot = extraIndex === undefined ? { skillIncreases: { 3: 'Scribing Lore' } }
                : { extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: ['Scribing Lore'] } };
            const acolyte = sheet({ backgroundId: background('Acolyte'), ...slot });
            expect(lores(acolyte)).toEqual(['Scribing Lore:expert']);
            const farmhand = recalculateCharacter({ ...acolyte, backgroundId: background('Farmhand') });
            expect(lores(farmhand)).toContain('Scribing Lore:trained');
            for (const language of ['it', 'en'] as const) {
                const view = await open(farmhand, 3, { extraIndex, language });
                expect([view.selected().length, view.applyButton().disabled]).toEqual([1, false]);
                const again = (await view.apply())!;
                expect(lores(again)).toEqual(lores(farmhand));
                expect([again.skillIncreases, again.extraSkillIncreaseChoices]).toEqual([farmhand.skillIncreases, farmhand.extraSkillIncreaseChoices]);
                expect(lores(recalculateCharacter({ ...again, backgroundId: background('Acolyte') }))).toEqual(['Scribing Lore:expert']);
            }
        }
    });

    describe('la fonte di una Sapienza cambia mentre la finestra è aperta: è come riaprirla', () => {
        const FREE = () => backgrounds.find(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions))!.id;
        const acolyte = () => ({ backgroundId: background('Acolyte'), backgroundLoreChoice: undefined });
        const farmhand = () => ({ backgroundId: background('Farmhand'), backgroundLoreChoice: undefined });
        const free = (lore: string) => ({ backgroundId: FREE(), backgroundLoreChoice: lore });
        const TRAINS = 'Untrained→Trained';
        const RAISES = 'Trained→Expert';
        const slot = (lore: string, extraIndex?: number): Partial<Character> => extraIndex === undefined ? { skillIncreases: { 3: lore } }
            : { extraSkillIncreases: { 3: 1 }, extraSkillIncreaseChoices: { 3: [lore] } };
        const only = (rows: Array<string | null>, name: string) => rows.filter(r => r!.toLowerCase().startsWith(name.toLowerCase()));

        for (const extraIndex of [undefined, 0]) {
            const kind = extraIndex === undefined ? 'aumento normale' : 'aumento aggiunto a mano';

            it(`${kind} salvato: la fonte arriva, una riga sola, scelta; se ne va, resta scelta (nota o inventata)`, async () => {
                for (const [lore, source] of [['Scribing Lore', acolyte()], ['Gelati Lore', free('Gelati Lore')], ['Gelati Lore', free('gelati')]] as const) {
                    const view = await open(sheet({ ...farmhand(), ...slot(lore, extraIndex) }), 3, { extraIndex, language: 'en' });
                    for (const [patch, rank] of [[source, RAISES], [farmhand(), TRAINS], [source, RAISES]] as const) {
                        await view.change(patch);
                        for (const tab of ['skills', 'lore']) {
                            await view.click(view.byId(`skill-increase-tab-${tab}`));
                            expect([lore, tab, only(view.rows(), lore).map(r => r!.toLowerCase())]).toEqual([lore, tab, [(lore + rank).toLowerCase()]]);
                            expect([lore, tab, view.selected().length, view.applyButton().disabled]).toEqual([lore, tab, 1, false]);
                        }
                    }
                    expect(lores((await view.apply())!).filter(l => l.toLowerCase().startsWith(lore.toLowerCase())).map(l => l.split(':')[1])).toEqual(['expert']);
                }
            });

            it(`${kind} aperto con la fonte, che se ne va: la Sapienza salvata resta scelta e si conferma`, async () => {
                for (const [lore, source] of [['Scribing Lore', acolyte()], ['Gelati Lore', free('Gelati Lore')]] as const) {
                    const view = await open(sheet({ ...source, ...slot(lore, extraIndex) }), 3, { extraIndex, language: 'en' });
                    expect(view.selected()).toEqual([lore + RAISES]);
                    await view.change(farmhand());
                    expect([view.selected(), view.applyButton().disabled]).toEqual([[lore + TRAINS], false]);
                    // Provata un'altra abilità, è ancora lì
                    await view.click(view.byId('skill-stealth'));
                    expect(only(view.rows(), lore)).toEqual([lore + TRAINS]);
                    await view.click(view.byId(`skill-${lore.toLowerCase().replace(' ', '_0020')}`));
                    expect(lores((await view.apply())!)).toContain(`${lore}:trained`);
                }
            });
        }

        it('scelta nella finestra e non ancora salvata: scritta, dall\'elenco o fra quelle della scheda', async () => {
            // Scritta, poi la fonte la dà
            const written = await open(sheet(farmhand()), 3, { language: 'en' });
            await written.choose('Gelati');
            await written.change(free('Gelati Lore'));
            expect([only(written.rows(), 'Gelati'), written.selected()]).toEqual([['Gelati Lore' + RAISES], ['Gelati Lore' + RAISES]]);
            await written.change(farmhand());
            expect([only(written.rows(), 'Gelati'), written.selected()]).toEqual([['Gelati Lore' + TRAINS], ['Gelati Lore' + TRAINS]]);
            // Cliccata nell'elenco delle note
            const listed = await open(sheet(farmhand()), 3, { language: 'en' });
            await listed.click(listed.byId('skill-increase-tab-lore'));
            await listed.click(listed.byId('skill-scribing_0020lore'));
            await listed.change(acolyte());
            expect([only(listed.rows(), 'Scribing'), listed.selected()]).toEqual([['Scribing Lore' + RAISES], ['Scribing Lore' + RAISES]]);
            // Cliccata fra quelle della scheda, poi la fonte se ne va
            const owned = await open(sheet(free('Gelati Lore')), 3, { language: 'en' });
            await owned.click(owned.byId('skill-gelati_0020lore'));
            await owned.change(farmhand());
            expect([owned.selected(), owned.applyButton().disabled]).toEqual([['Gelati Lore' + TRAINS], false]);
            expect(lores((await owned.apply())!)).toContain('Gelati Lore:trained');
        });

        it('le gemelle italiane: la scelta scritta diventa la riga che la scheda ha già, come scrivendola ora', async () => {
            const view = await open(sheet(farmhand()), 3);
            await view.choose('Caverne');
            const [name] = (await view.apply())!.skillIncreases[3] === 'Cave Lore' ? ['Cavern Lore'] : ['Cave Lore'];
            await view.change(free(name));
            expect([only(view.rows(), 'Sapienza (Caverne)'), view.selected()])
                .toEqual([['Sapienza (Caverne)Addestrato→Esperto'], ['Sapienza (Caverne)Addestrato→Esperto']]);
            expect((await view.apply())!.skillIncreases[3]).toBe(name);
        });

        it('cliccata la riga della fonte, scritta con altre maiuscole, poi la fonte se ne va: una riga sola, scelta', async () => {
            const cases: Array<[string, Partial<Character>, string?]> = [
                ['gelati', slot('Gelati Lore')], ['GELATI', {}, 'Gelati'], ['scribing', {}], ['gelati', {}],
            ];
            for (const [source, saved, text] of cases) {
                const view = await open(sheet({ ...farmhand(), ...saved }), 3, { language: 'en' });
                if (text) await view.choose(text);
                await view.change(free(source));
                await view.click(view.byId('skill-increase-tab-skills'));
                const row = () => Array.from(view.container.querySelectorAll<HTMLElement>('.skill-increase-option')).find(r => only([r.textContent], source).length)!;
                await view.click(row());
                await view.change(farmhand());
                for (const tab of ['skills', 'lore']) {
                    await view.click(view.byId(`skill-increase-tab-${tab}`));
                    expect([source, text, tab, only(view.rows(), source).length, view.selected().map(s => s!.toLowerCase())])
                        .toEqual([source, text, tab, 1, [`${source} Lore${TRAINS}`.toLowerCase()]]);
                }
                expect(lores((await view.apply())!).filter(l => l.toLowerCase().startsWith(source.toLowerCase())).map(l => l.split(':')[1])).toEqual(['trained']);
            }
        });

        it('le gemelle italiane: scritta una, cliccata quella della fonte, che poi se ne va: una riga sola', async () => {
            for (const name of ['Cave Lore', 'Cavern Lore']) {
                const view = await open(sheet(farmhand()), 3);
                await view.choose('Caverne');
                await view.change(free(name));
                await view.click(view.byId('skill-increase-tab-lore'));
                await view.click(Array.from(view.container.querySelectorAll<HTMLElement>('.skill-increase-option')).find(r => only([r.textContent], 'Sapienza (Caverne)').length)!);
                await view.change(farmhand());
                expect([name, only(view.rows(), 'Sapienza (Caverne)'), view.selected()])
                    .toEqual([name, ['Sapienza (Caverne)Senza addestramento→Addestrato'], ['Sapienza (Caverne)Senza addestramento→Addestrato']]);
            }
        });

        it('salvata una forma che non ha mai addestrato nulla («Lore: Devil»): la Sapienza cliccata si sceglie lo stesso', async () => {
            const view = await open(sheet({ skillIncreases: { 3: 'Lore: Devil' } }), 3, { language: 'en' });
            await view.click(view.byId('skill-increase-tab-lore'));
            await view.click(view.byId('skill-devil_0020lore'));
            expect(view.selected()).toEqual(['Devil Lore' + TRAINS]);
        });

        it('sequenze casuali di fonti, clic e scritte: mai due righe uguali né due scelte, e «Applica» salva la riga scelta', async () => {
            let seed = 7;
            const pick = <T,>(list: readonly T[]): T => {
                seed = (seed * 1103515245 + 12345) % 2147483648;
                return list[Math.floor((seed / 2147483648) * list.length)];
            };
            const sources = [acolyte(), farmhand(), free('Gelati Lore'), free('GELATI'), free('scribing'), free('Cave Lore'), free('Cavern Lore')];
            for (const language of ['en', 'it'] as const) {
                for (let run = 0; run < 3; run++) {
                    const saved = pick(['Scribing Lore', 'Gelati Lore', 'Stealth', undefined]);
                    const view = await open(sheet({ ...pick(sources), ...(saved ? slot(saved) : {}) }), 3, { language });
                    const log: string[] = [language, String(saved)];
                    let clicked = !!saved;
                    for (let step = 0; step < 10; step++) {
                        const kind = pick(['fonte', 'fonte', 'scritta', 'clic']);
                        if (kind === 'fonte') { const patch = pick(sources); log.push(JSON.stringify(patch)); await view.change(patch); }
                        else if (kind === 'scritta') { const text = pick(['Gelati', 'Scribing', 'Cave', 'Cavern']); log.push(text); await view.choose(text); clicked = true; }
                        else {
                            const mine = Array.from(view.container.querySelectorAll<HTMLElement>('.skill-increase-option')).filter(r => /lore|sapienza|conoscenza|stealth|furtivit/i.test(r.textContent!));
                            if (!mine.length) continue;
                            const row = pick(mine.slice(0, 5));
                            log.push(`clic ${row.textContent}`);
                            await view.click(row);
                            clicked = true;
                        }
                        const names = view.rows().map(r => r!.toLowerCase());
                        expect(names.filter((n, i) => names.indexOf(n) !== i), log.join(' > ')).toEqual([]);
                        expect([view.selected().length, view.applyButton().disabled], log.join(' > ')).toEqual(clicked ? [1, false] : [0, true]);
                    }
                    if (!clicked) continue;
                    const [row] = view.selected();
                    const promised = /Untrained→|Senza addestramento→/.test(row!) ? 'trained' : 'expert';
                    const after = (await view.apply())!;
                    const name = after.skillIncreases[3];
                    expect([log.join(' > '), after.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency]).toEqual([log.join(' > '), promised]);
                }
            }
        });

        it('portata al grado massimo da un altro aumento: nessuna riga e «Applica» spento', async () => {
            const view = await open(sheet({ level: 5 }), 5, { language: 'en' });
            await view.choose('Gelati');
            await view.change({ ...free('Gelati Lore'), skillIncreases: { 3: 'Gelati Lore' } });
            expect([only(view.rows(), 'Gelati'), view.selected(), view.applyButton().disabled]).toEqual([[], [], true]);
        });

        it('il posto salvato cambia da fuori: senza scelte nella finestra vale quello nuovo, con una scelta resta quella', async () => {
            const view = await open(sheet({ skillIncreases: { 3: 'Stealth' } }), 3, { language: 'en' });
            await view.change({ skillIncreases: { 3: 'Gelati Lore' } });
            expect(view.selected()).toEqual(['Gelati Lore' + TRAINS]);
            await view.click(view.byId('skill-athletics'));
            await view.change({ skillIncreases: { 3: 'Stealth' } });
            expect(view.selected()).toEqual(['Athletics' + TRAINS]);
        });
    });

    it('aumenti successivi la alzano; cambiato il primo, restano salvati e valgono da senza addestramento', async () => {
        let c = sheet({ level: 7 });
        for (const level of [3, 5, 7]) c = (await increase(c, level, 'Guerra'))!;
        expect(lores(c)).toEqual(['Warfare Lore:master']);
        const view = await open(c, 3);
        await view.click(view.byId('skill-stealth'));
        const changed = (await view.apply())!;
        expect([lores(changed), changed.skillIncreases]).toEqual([['Warfare Lore:expert'], { 3: 'Stealth', 5: 'Warfare Lore', 7: 'Warfare Lore' }]);
        const fifth = await open(changed, 5);
        expect([fifth.selected(), fifth.applyButton().disabled]).toEqual([['Sapienza (Guerra)Senza addestramento→Addestrato'], false]);
        expect(lores((await increase(changed, 3, 'Guerra'))!)).toEqual(['Warfare Lore:master']);
    });

    it('salvata in altro modo: la finestra seleziona la riga che il ricalcolo alza', async () => {
        const cases: Array<[string, Partial<Character>, string]> = [
            // «Lore: Devil Lore»: così la salvano le caselle dove si scrive «Lore: Devil»
            ['Lore: Devil Lore', {}, 'Sapienza (Diavoli)Senza addestramento→Addestrato'],
            // Già addestrata dal background, scritta diversamente
            ['Lore: Warfare Lore', { backgroundId: background('Warrior') }, 'Sapienza (Guerra)Addestrato→Esperto'],
            // Salvate tutte e due le gemelle (Cave e Cavern): restano due, come oggi
            ['Cavern Lore', { level: 5, skillIncreases: { 3: 'Cave Lore' } }, 'Sapienza (Caverne)Senza addestramento→Addestrato'],
        ];
        for (const [saved, extra, row] of cases) {
            const level = extra.level ?? 3;
            const c = sheet({ ...extra, skillIncreases: { ...extra.skillIncreases, [level]: saved } });
            const view = await open(c, level);
            expect([saved, view.selected(), view.applyButton().disabled]).toEqual([saved, [row], false]);
            const ranks = (x: Character) => lores(x).map(l => l.split(':').at(-1));
            expect([saved, ranks((await view.apply())!)]).toEqual([saved, ranks(c)]);
        }
        // «Lore: X» senza una riga della scheda non ha mai addestrato nulla: non risulta scelta
        const old = await open(sheet({ skillIncreases: { 3: 'Lore: Warfare' } }), 3);
        expect([old.selected(), old.applyButton().disabled]).toEqual([[], true]);
    });

    it('un aumento salvato su una Sapienza dal grado fisso non si riapre come nuova', async () => {
        const view = await open(sheet({ skillIncreases: { 3: 'Gossip Lore' } }), 3);
        expect([view.selected(), view.applyButton().disabled]).toEqual([[], true]);
    });

    it('a ogni livello, anche dopo salvataggio e importazione, la scheda ha il grado che la finestra ha promesso', async () => {
        const steps: Array<[number, string]> = [[3, 'trained'], [5, 'expert'], [7, 'master'], [15, 'legendary']];
        let c = sheet({ level: 20, extraSkillIncreases: { 9: 1 } });
        for (const [level] of steps) c = (await increase(c, level, 'Gelati Artigianali'))!;
        c = (await increase(c, 9, 'Navigazione', 0))!;
        c = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
        for (let level = 1; level <= 20; level++) {
            const at = recalculateCharacter({ ...c, level });
            const rank = steps.filter(([l]) => l <= level).at(-1)?.[1];
            expect([level, lores(at)]).toEqual([level, [...(rank ? [`Gelati Artigianali Lore:${rank}`] : []), ...(level >= 9 ? ['Sailing Lore:trained'] : [])]]);
            expect(shown(at)).toHaveLength(lores(at).length);
        }
    });

    it('Sapienza Aggiuntiva sulla stessa Sapienza, dopo l\'aumento: una riga, al grado del talento', async () => {
        const c = (await increase(sheet({ level: 7, feats: [entry('Additional Lore', 4, { source: 'skill', slotType: 'skill', choices: ['Guerra'] })] }), 3, 'Warfare'))!;
        const at = (level: number) => lores(recalculateCharacter({ ...c, level }));
        // Additional Lore: esperto al 3°, maestro al 7°
        expect([at(3), at(4), at(7)]).toEqual([['Warfare Lore:trained'], ['Warfare Lore:expert'], ['Warfare Lore:master']]);
    });

    it('giunzione del Cineta scritta in italiano: la stessa riga dell\'aumento', async () => {
        const c = sheet({ level: 7, manualSkillTraining: ['Stealth'], skillIncreases: { 3: 'Warfare Lore', 7: 'Warfare Lore' },
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice: 'Lore: Guerra' } } as Character['kineticistJunctions'] }, 'Kineticist');
        expect(lores(c)).toEqual(['Warfare Lore:expert']);
        expect((await open(c, 7)).selected()).toEqual(['Sapienza (Guerra)Addestrato→Esperto']);
    });

    it('un talento dà la stessa Sapienza prima o dopo l\'aumento: una riga sola, e la finestra dice il grado di quel livello', async () => {
        // Commander Dedication: «trained in Warfare Lore»
        const before = sheet({ level: 5, feats: [entry('Commander Dedication', 2)] });
        expect(lores((await increase(before, 3, 'Guerra'))!)).toEqual(['Warfare Lore:expert']);
        const after = sheet({ level: 5, feats: [entry('Commander Dedication', 4)] });
        const c = (await increase(after, 3, 'Guerra'))!;
        expect(lores(c)).toEqual(['Warfare Lore:trained']);
        expect((await open(c, 3)).selected()).toEqual(['Sapienza (Guerra)Senza addestramento→Addestrato']);
    });
});
