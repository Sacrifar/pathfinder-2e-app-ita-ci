// @vitest-environment happy-dom
/**
 * Lotto 2J (audit testo, cause T08 e T09): nomi, etichette e frasi del dettaglio aperto dai modali di classe si leggono nella lingua
 * dell'interfaccia. Le prove guardano il testo che il giocatore vede.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes, getArmor } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getSpells } from '../../data/pf2e-loader';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getBattleFormChoiceOptionLabel } from '../../utils/battleFormTab';
import { getClericFeatReminders } from '../../utils/clericReminders';
import { PSYCHIC_CONSCIOUS_MINDS } from '../../utils/psychicConsciousMind';
import { BarbarianModal } from './BarbarianModal';
import { ChampionModal } from './ChampionModal';
import { ClericModal } from './ClericModal';
import { EsotericPolymathModal } from './EsotericPolymathModal';
import { GuardianModal } from './GuardianModal';
import { addTaunt } from '../../utils/guardianTaunt';
import { ThaumaturgeArchetypeModal } from './ThaumaturgeArchetypeModal';
import { InventorModal } from './InventorModal';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { MagusModal } from './MagusModal';
import { MonkModal } from './MonkModal';
import { PsychicModal } from './PsychicModal';

const stato = vi.hoisted(() => ({ language: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', async importOriginal => {
    const vero = await importOriginal<Record<string, unknown>>();
    const t = (k: string) => ((stato.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k;
    const nome = (x: { name?: string; nameIt?: string }) => (stato.language === 'it' ? x.nameIt || x.name : x.name) ?? '';
    return {
        ...vero,
        useLanguage: () => ({ language: stato.language, t }),
        useLocalizedName: () => nome,
        useLocalizedFeatName: () => nome,
        useLocalizedDescription: () => () => '',
        // come quello vero: in italiano il testo grezzo italiano, se c'è
        useLocalizedRawDescription: () => (x: { description: string; descriptionIt?: string; rawDescription?: string; rawDescriptionIt?: string }) =>
            (stato.language === 'it' && (x.rawDescriptionIt || x.descriptionIt)) || x.rawDescription || x.description,
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    stato.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

// DiceRollerProvider: alcuni modali hanno tasti di tiro (i Colpi del costrutto), come nell'app (che lo mette sopra a tutto)
const render = async (el: ReactElement) => { await act(async () => { root.render(<DiceRollerProvider>{el}</DiceRollerProvider>); }); };
const classe = (nome: string) => classes.find(c => c.name === nome)!.id;
const nuovo = (extra: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), ...extra } as Character);
const nulla = () => undefined;
const schermo = () => document.body.textContent ?? '';
/** Apre la scheda del modale il cui pulsante contiene quel testo. */
const apri = async (testo: string) => {
    const pulsante = Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.includes(testo));
    if (!pulsante) throw new Error(`manca il pulsante «${testo}»`);
    await act(async () => { pulsante.click(); });
};

describe('Psichico', () => {
    const mente = PSYCHIC_CONSCIOUS_MINDS[0];
    const psichico = () => nuovo({ classId: classe('Psychic'), level: 5, psychicConsciousMind: mente.id });
    const mostra = () => render(<PsychicModal isOpen onClose={nulla} character={psichico()} onCharacterUpdate={nulla} />);

    it('la descrizione della mente conscia è in italiano', async () => {
        await mostra();
        expect(schermo()).toContain(mente.descriptionIt);
        expect(schermo()).not.toContain(mente.description);
    });

    it('incantesimi concessi, trucchetti e distintivo di grado sono in italiano', async () => {
        await mostra();
        await apri('Mente Cosciente');
        expect(schermo()).toContain('Ariete Cinetico');
        expect(schermo()).toContain('Grado 1');
        expect(schermo()).not.toContain('Kinetic Ram');
        expect(schermo()).not.toMatch(/(?:Level|Rank|Livello) \d/);
    });

    it('lo stato della psiche non resta «Ready»', async () => {
        await mostra();
        expect(document.body.querySelector('.psyche-duration')?.textContent).toBe('Pronta');
    });

    it('in inglese i nomi restano inglesi', async () => {
        stato.language = 'en';
        await mostra();
        await apri('Conscious Mind');
        expect(schermo()).toContain('Kinetic Ram');
        expect(schermo()).toContain('Rank 1');
        expect(schermo()).not.toContain('Level 1');
    });
});

describe('Magus', () => {
    it('incantesimi studiosi e del confluire con il nome italiano', async () => {
        const c = nuovo({ classId: classe('Magus'), level: 7, classSpecializationId: 'study_laughing_shadow' });
        await render(<MagusModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(schermo()).toContain('Assalto Dimensionale');
        expect(schermo()).toContain('Sfocatura, Arma Spettrale, Traslocazione');
        expect(schermo()).toContain('Incantesimo del Confluire');
        expect(schermo()).not.toContain('Dimensional Assault');
    });
});

describe('Chierico', () => {
    it('la sorgente si chiama Sorgente Divina', async () => {
        const c = nuovo({ classId: classe('Cleric'), level: 5 });
        await render(<ClericModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(schermo()).not.toMatch(/\bFont\b/);
        await apri('Sorgente');
        expect(schermo()).toContain('Sorgente Divina');
        expect(schermo()).toContain('Con la Sorgente Curativa puoi preparare in questi slot solo Guarire.');
        expect(schermo()).not.toMatch(/\bFont\b|\(Heal\)/);
    });

    it('l’epiteto della divinità è in italiano', async () => {
        const c = nuovo({ classId: classe('Cleric'), level: 5, deityId: 'deity-sarenrae' });
        await render(<ClericModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(schermo()).toContain('Il Fiore dell\'Alba');
        expect(schermo()).not.toContain('Dawnflower');
    });

    it('i promemoria dei talenti usano «Magimorfico» e «di status»', () => {
        const talenti = ['cast-down', 'martyr', 'heroic-recovery', 'defensive-recovery'].map(slug => ({ featId: slug, level: 1, source: 'class' }));
        const testi = getClericFeatReminders(nuovo({ classId: classe('Cleric'), level: 20, feats: talenti as Character['feats'] })).map(r => r.textIt);
        expect(testi).toHaveLength(4);
        expect(testi.join(' ')).not.toMatch(/Spellshape|\(status\)/);
        expect(testi.every(x => x.startsWith('Magimorfico'))).toBe(true);
    });
});

describe('Barbaro', () => {
    it('le resistenze furiose «da creature» sono in italiano', async () => {
        const c = nuovo({ classId: classe('Barbarian'), level: 9, classSpecializationId: 'instinct_spirit' });
        await render(<BarbarianModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(schermo()).toContain('Tutti i danni dalle creature non morte');
        expect(schermo()).not.toContain('all damage from');
        expect(schermo()).toContain('PF temporanei');
    });
});

describe('Monaco', () => {
    it('i danni delle armi da monaco hanno il tipo in italiano', async () => {
        const c = nuovo({ classId: classe('Monk'), level: 5, feats: [{ featId: 'monastic-weaponry', level: 1, source: 'class' }] as Character['feats'] });
        await render(<MonkModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await act(async () => { (document.body.querySelectorAll('.monk-tab')[3] as HTMLButtonElement).click(); });
        const danni = Array.from(document.body.querySelectorAll('.weapon-damage')).map(e => e.textContent!);
        expect(danni.length).toBeGreaterThan(3);
        expect(danni.filter(x => /bludgeoning|piercing|slashing/.test(x))).toEqual([]);
    });
});

describe('Inventore', () => {
    it('il compagno costrutto ha tratti, abilità e sensi in italiano', async () => {
        const c = nuovo({ classId: classe('Inventor'), level: 9, classSpecializationId: getClassFeatureByName('Construct Innovation')!.id });
        await render(<InventorModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} initialTab="innovation" />);
        const carta = document.body.querySelector('.inventor-construct')!.textContent!;
        expect(carta).toContain('vista precisa, udito impreciso, tatto vago');
        expect(carta).toContain('Acrobazia');
        expect(carta).toContain('Accurata');
        expect(carta).not.toMatch(/Acrobatics|finesse|\(magic\)/);
        expect(carta).toMatch(/Lama [+-]\d/);
        expect(carta).toMatch(/Schianto [+-]\d/);
        expect(carta).not.toMatch(/Blade|Slam/);
    });
});

describe('Altri modali', () => {
    const scheda = async (selettore: string, indice: number) => {
        await act(async () => { (document.body.querySelectorAll(selettore)[indice] as HTMLButtonElement).click(); });
    };

    it('Chierico con la sorgente di danno: «Dannosa»', async () => {
        const c = nuovo({ classId: classe('Cleric'), level: 5, feats: [{ featId: 'harming-hands', level: 1, source: 'class' }] as Character['feats'] });
        await render(<ClericModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await apri('Sorgente');
        expect(schermo()).toContain('la Sorgente Dannosa');
        expect(schermo()).not.toMatch(/Dannoso\b/);
    });

    it('Monaco: la gittata dell’arco monastico è in metri', async () => {
        // l'arco è un'arma da monaco avanzata
        const feats = [{ featId: 'monastic-weaponry', level: 1, source: 'class' }, { featId: 'advanced-monastic-weaponry', level: 6, source: 'class' }];
        const c = nuovo({ classId: classe('Monk'), level: 8, feats: feats as Character['feats'] });
        await render(<MonkModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await scheda('.monk-tab', 3);
        const tratti = Array.from(document.body.querySelectorAll('.weapon-card .trait-badge')).map(e => e.textContent!);
        expect(tratti).toContain('Gittata 30 m / 90 m');
        expect(tratti.filter(x => /^Range /.test(x))).toEqual([]);
    });

    it('Guardiano: avvisa quale bersaglio uscirà, solo con Group Taunt piena e senza rinnovo', async () => {
        const update = vi.fn();
        const guardian = nuovo({ classId: classe('Guardian'), level: 8, feats: [{ featId: 'i991vEx2T7y5L6Ke', level: 8, source: 'class' }] });
        const full = addTaunt(addTaunt(addTaunt(guardian, 'a'), 'b', 'Orco'), 'c');
        full.guardianTaunt!.activeTaunts![1].startedAt = '2020-01-01T00:00:00Z';
        const show = (character: Character) => render(<GuardianModal isOpen onClose={nulla} character={character} onCharacterUpdate={update} />);
        await show(full);
        await apri('Provocazione');
        const warning = () => document.querySelector('.add-taunt-section [role="status"]')?.textContent;
        const type = async (id: string) => act(async () => {
            const field = document.querySelectorAll('.add-taunt-section input')[1];
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, id);
            field.dispatchEvent(new Event('input', { bubbles: true }));
        });
        expect.soft(warning()).toContain('Orco');
        await type(' b ');
        expect(warning()).toBeUndefined();
        await type('d');
        expect.soft(warning()).toContain('rimuovilo prima');
        await apri('Provoca Bersaglio');
        expect(update.mock.calls[0][0].guardianTaunt.activeTaunts.map((e: { targetId: string }) => e.targetId)).toEqual(['a', 'c', 'd']);
        stato.language = 'en';
        await show({ ...full });
        expect.soft(warning()).toContain('Orco');
        expect.soft(warning()).toContain('remove it first');
        await show({ ...full, level: 7 });
        expect(warning()).toBeUndefined();
        await show(addTaunt(guardian, 'a'));
        expect(warning()).toBeUndefined();
    });

    it('Guardiano: Provoca Bersaglio resta disponibile al limite e il contatore segue il livello', async () => {
        const guardian = nuovo({ classId: classe('Guardian'), level: 8, feats: [{ featId: 'group-taunt', level: 8, source: 'class' }] });
        const full = ['a', 'b', 'c'].reduce((c, id) => addTaunt(c, id), guardian);
        const update = vi.fn();
        const show = (character: Character) => render(<GuardianModal isOpen onClose={nulla} character={character} onCharacterUpdate={update} />);
        await show(full);
        expect(schermo()).toContain('3/3');
        await show({ ...full, level: 7 });
        expect.soft(schermo()).toContain('3/1');
        await apri('Provocazione');
        const input = document.body.querySelector('input[placeholder="ID bersaglio..."]')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'b');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await apri('Provoca Bersaglio');
        expect(update).toHaveBeenCalledWith(expect.objectContaining({
            guardianTaunt: expect.objectContaining({ activeTaunts: [expect.objectContaining({ targetId: 'b' })] }),
        }));
    });

    it('L4.11 Guardiano: nove talenti condivisi, per slug e id, senza duplicati', async () => {
        const { getFeats } = await import('../../data');
        const names = ['Reactive Shield', 'Reactive Strike', 'Defensive Advance', 'Aggressive Block', "Paragon's Guard",
            'Opening Stance', 'Reflexive Shield', 'Improved Reflexive Shield', 'Boundless Reprisals'];
        const data = names.map(name => getFeats().find(f => f.name === name && f.traits.includes('guardian'))!);
        for (const raw of [false, true]) {
            const feats = data.map(f => ({ featId: raw ? f.rawId! : f.id, level: f.level, source: 'class' as const }));
            const c = nuovo({ classId: classe('Guardian'), level: 20, feats });
            await render(<GuardianModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
            await scheda('button.guardian-tab', 3);
            const rows = Array.from(document.body.querySelectorAll('.feats-tab .feat-name'), el => el.textContent);
            expect(rows).toHaveLength(9);
            expect(rows.sort()).toEqual(data.map(f => f.nameIt || f.name).sort());
        }
    });

    it('L4.12 la scheda Pratica non duplica il pannello situazionale', async () => {
        const { AnimistModal } = await import('./AnimistModal');
        const c = nuovo({ classId: classe('Animist'), level: 8, feats: [{ featId: 'relinquish-control', level: 1, source: 'class' }] });
        await render(<AnimistModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await scheda('button.animist-tab', 2);
        expect(document.body.querySelector('.relinquish-section button')).toBeNull();
    });

    it.each(['it', 'en'] as const)('Guardiano: Intercettare in Egida (%s) distingue danni fisici ed energia', async lingua => {
        stato.language = lingua;
        const c = nuovo({ classId: classe('Guardian'), level: 4 });
        const mostra = async (character: Character) => {
            await render(<GuardianModal isOpen onClose={nulla} character={character} onCharacterUpdate={nulla} />);
            await scheda('button.guardian-tab', 2);
            return document.querySelector('.aegis-tab .resistance-description')!.textContent;
        };
        const testo = await mostra(c);
        for (const parte of lingua === 'it' ? ['3 m', 'danni fisici', 'Passo', '4,5 m', 'Avanzare'] : ['10 feet', 'physical damage', 'Step', '15 feet', 'Stride']) {
            expect(testo).toContain(parte);
        }
        const fuoco = lingua === 'it' ? 'fuoco' : 'fire';
        expect(testo).not.toContain(fuoco);
        expect(await mostra({ ...c, feats: [{ featId: 'energy-interceptor', source: 'class', level: 4 }] })).toContain(fuoco);
    });

    it.each(['it', 'en'] as const)('Guardiano: lingua della resistenza in Egida (%s)', async lingua => {
        stato.language = lingua;
        const c = nuovo({ classId: classe('Guardian'), level: 10, equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id });
        await render(<GuardianModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await scheda('button.guardian-tab', 2);
        expect(schermo()).toContain(lingua === 'it' ? 'Resistenza 6 ai danni fisici' : 'Resistance 6 to physical damage');
    });

    it('Guardiano: da Egida rompe la corazza e registra la riparazione', async () => {
        const c = nuovo({ classId: classe('Guardian'), level: 12, equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id,
            feats: [{ featId: 'armor-break', level: 12, source: 'class' }] });
        const update = vi.fn();
        const show = (character: Character) => render(<GuardianModal isOpen onClose={nulla} character={character} onCharacterUpdate={update} />);
        await show({ ...c, hitPoints: { ...c.hitPoints, current: 30 } });
        await apri('Egida');
        await apri('Spezzare');
        await show(update.mock.calls[0][0]);
        expect(schermo()).toContain('11d6');
        await apri('Riparata');
        expect(update.mock.calls[1][0].guardianTaunt.armorBreakActive).toBe(false);
    });

    it('Guardiano: i titoli dei talenti sono in italiano', async () => {
        const feats = ['great-shield-mastery', 'raise-haft'].map(featId => ({ featId, level: 1, source: 'class' }));
        const c = nuovo({ classId: classe('Guardian'), level: 20, feats: feats as Character['feats'] });
        await render(<GuardianModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        const numero = document.body.querySelectorAll('[class*="guardian-tab"]').length;
        const titoli: string[] = [];
        for (let i = 0; i < numero; i++) {
            const pulsanti = document.body.querySelectorAll('button[class*="guardian-tab"]');
            if (!pulsanti[i]) break;
            await scheda('button[class*="guardian-tab"]', i);
            titoli.push(...Array.from(document.body.querySelectorAll('.aegis-section .section-title')).map(e => e.textContent!));
        }
        expect(titoli).toContain('Alzare l\'Impugnatura');
        expect(titoli).not.toContain('Raise Haft');
        expect(titoli).not.toContain('Great Shield Mastery');
    });

    it('Campione: i tratti dell’attore sono tradotti', async () => {
        const c = nuovo({ classId: classe('Champion'), level: 18, feats: [{ featId: 'celestial-form', level: 18, source: 'class' }] as Character['feats'] });
        await render(<ChampionModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(document.body.querySelector('.champion-actor-traits')?.textContent).not.toMatch(/celestial|fiend/);
    });

    it('Dedizione del Taumaturgo: il tipo di implemento è tradotto', async () => {
        const c = nuovo({ classId: '', level: 8, feats: [{ featId: 'thaumaturge-dedication', level: 2, source: 'class' }] as Character['feats'] });
        await render(<ThaumaturgeArchetypeModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        const numero = document.body.querySelectorAll('button[class*="tab"]').length;
        const tipi: string[] = [];
        for (let i = 0; i < numero; i++) {
            await scheda('button[class*="tab"]', i);
            tipi.push(...Array.from(document.body.querySelectorAll('.implement-type')).map(e => e.textContent!.trim()));
        }
        expect(tipi.length).toBeGreaterThan(5);
        expect(tipi.filter(x => /(lantern|shield|tome|wand|weapon)$/.test(x))).toEqual([]);
    });

    it('Dedizione del Taumaturgo: testo dell’esoterica con i nomi italiani', async () => {
        const c = nuovo({ classId: '', level: 8, feats: [{ featId: 'thaumaturge-dedication', level: 2, source: 'class' }] as Character['feats'] });
        await render(<ThaumaturgeArchetypeModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await scheda('.thaumaturge-archetype-tab', 2);
        expect(schermo()).toContain('Intravedere la Vulnerabilità, richiedono che tu li abbia con te');
        expect(schermo()).not.toMatch(/Pool|Glimpse|Ghiacci/);
    });

    it('L4.3 un libro con solo un trucchetto già noto lo mostra, senza offrirlo per il giorno', async () => {
        const daze = getSpells().find(s => s.name === 'Daze')!;
        const base = nuovo({ classId: classe('Bard'), level: 10, feats: [{ featId: 'esoteric-polymath', level: 2, source: 'class' }] });
        const c = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [daze.id] },
            spellbook: { ...base.spellbook, esotericPolymath: { occultSpells: [daze.id], dailyPreparation: null } } };
        await render(<EsotericPolymathModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        expect(document.querySelectorAll('.esoteric-spell-item')).toHaveLength(1);
        await scheda('.esoteric-tab', 1);
        expect(document.querySelectorAll('.esoteric-spell-item')).toHaveLength(0);
    });

    it('L4.2 la riga di preparazione riceve il focus e attiva una sola volta con Invio, Spazio o clic', async () => {
        const soothe = getSpells().find(s => s.name === 'Soothe')!;
        const c = nuovo({ classId: classe('Bard'), level: 10, feats: [{ featId: 'esoteric-polymath', level: 2, source: 'class' }],
            spellbook: { esotericPolymath: { occultSpells: [soothe.id], dailyPreparation: null } } });
        const update = vi.fn();
        await render(<EsotericPolymathModal isOpen onClose={nulla} character={c} onCharacterUpdate={update} />);
        await scheda('.esoteric-tab', 1);
        const row = document.querySelector<HTMLElement>('.esoteric-spell-item')!;
        expect(row.tabIndex).toBe(0);
        row.focus();
        expect(document.activeElement).toBe(row);
        for (const key of ['Enter', ' ', 'click']) {
            update.mockClear();
            if (key === 'click') row.click();
            else {
                const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
                row.dispatchEvent(event);
                expect(event.defaultPrevented).toBe(true);
                row.dispatchEvent(new KeyboardEvent('keydown', { key, repeat: true, bubbles: true }));
            }
            expect(update).toHaveBeenCalledTimes(1);
            expect(update.mock.calls[0][0].spellbook.esotericPolymath.dailyPreparation).toBe(soothe.id);
        }
    });

    it('Polimata esoterico: le descrizioni degli incantesimi sono in italiano', async () => {
        const soothe = getSpells().find(s => s.name === 'Soothe')!;
        const base = nuovo({ classId: classe('Bard'), level: 10, feats: [{ featId: 'esoteric-polymath', level: 2, source: 'class' }] as Character['feats'] });
        const c: Character = { ...base, spellbook: { ...base.spellbook, esotericPolymath: { occultSpells: [soothe.id], manualSpells: [], dailyPreparation: null } } as Character['spellbook'] };
        await render(<EsotericPolymathModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await scheda('.esoteric-tab', 1);
        const descrizioni = Array.from(document.body.querySelectorAll('.esoteric-spell-preview')).map(e => e.textContent!);
        expect(descrizioni.length).toBeGreaterThan(0);
        expect(descrizioni.filter(x => /\b(You|The|your)\b/.test(x))).toEqual([]);
    });

    it('Inventore: lo stadio del costrutto non è lo slug inglese', async () => {
        const c = nuovo({ classId: classe('Inventor'), level: 3, classSpecializationId: getClassFeatureByName('Construct Innovation')!.id });
        await render(<InventorModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} initialTab="innovation" />);
        expect(document.body.querySelector('.inventor-construct h5')?.textContent).toBe('Compagno costrutto (prototipo)');
    });
});

describe('Forme di battaglia', () => {
    it('i tipi di drago e il verme delle caverne hanno il nome italiano', () => {
        expect(getBattleFormChoiceOptionLabel('adamantine', 'PF2E.Dragon.Adamantine', 'it')).toBe('Adamantino');
        expect(getBattleFormChoiceOptionLabel('cave-worm', 'PF2E.BattleForm.MonstrosityForm.ChoiceSet.CaveWorm', 'it')).toBe('Verme delle Caverne');
        expect(getBattleFormChoiceOptionLabel('adamantine', 'PF2E.Dragon.Adamantine', 'en')).toBe('Adamantine');
    });
});
