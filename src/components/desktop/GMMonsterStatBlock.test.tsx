import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { createGMMonster } from '../../data/gmMonsters';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { escapeDcFromSkills, getGlossaryEntry } from '../../data/monsterAbilityGlossary';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeMonsterForDisplay } from '../../utils/summonLocalization';
import { loadSummonTexts, summonTextIt } from '../../utils/summonTexts';
import type { DiceRoll } from '../../types/dice';

let currentLanguage = 'en';
// Chiavi da tradurre con il testo vero (per i test sui segnaposto); le altre tornano come chiave
let realText: Record<string, string> = {};
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => realText[key] ?? key, language: currentLanguage }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => (currentLanguage === 'it' && entity.nameIt ? entity.nameIt : entity.name),
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string; rawDescriptionIt?: string; descriptionIt?: string }) =>
        (currentLanguage === 'it' && (entity.rawDescriptionIt || entity.descriptionIt)) ? (entity.rawDescriptionIt || entity.descriptionIt || '') : (entity.rawDescription || entity.description),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({ rollSessionMonster: vi.fn() }));

import { getSpells } from '../../data';

// Import statico dopo i mock (che vitest solleva in cima): con isolate:false src/testSetup.ts rivaluta componenti, hook e servizi prima
// di ogni file con vi.mock, quindi i mock arrivano anche se un file precedente ha gia' caricato il componente (niente vi.resetModules,
// che ricaricava l'intero dataset: B558).
import { GMMonsterStatBlock, GlossaryChips, MonsterAdjustmentBar, SpellDetail, maneuverControls } from './GMMonsterStatBlock';

describe('capacità senza testo ripetuto', () => {
    const withAction = (name: string, text: string) => ({
        ...createGMMonster(), id: 'test-n254', name: 'Test',
        actions: [{ name, text, cost: 'one' as const }],
    });

    it('un testo che è solo il nome non si disegna', () => {
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={withAction('Constant Spells', 'Constant Spells')} />)).not.toContain('gm-action-text');
    });

    it('Stritolare Superiore: il costo accanto al nome non si ripete nella spiegazione', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={withAction('Greater Constrict', '1d10 bludgeoning')} initialGlossaryOpen="greater-constrict" />);
        const note = html.split('gm-glossary-note')[1];
        expect(note).toBeDefined();        expect(note).not.toContain(`<p>${en['gm.one']}. `);
    });
});

async function statBlockHtml(language: string, id = 'aapoph-granitescale') {
    currentLanguage = language;
    const creature = await loadCreature(id);
    return renderToStaticMarkup(<GMMonsterStatBlock monster={foundryCreatureToGMMonster(creature!, { id: `db:${id}` })} />);
}

describe('GMMonsterStatBlock - creatura dell\'archivio', () => {
    beforeEach(() => { currentLanguage = 'en'; });

    it('inglese: distanze in piedi, fonte e nota CA', async () => {
        const html = await statBlockHtml('en');
        expect(html).toContain('25 ft');
        expect(html).toContain('scent 30 ft (imprecise)');
        expect(html).toContain('Pathfinder Monster Core');
        expect(html).toContain('(22 with shed scales)');
    });

    it('italiano: velocita, sensi e lingue tradotti e in metri (25 ft = 7,5 m), nomi e testi delle capacita ancora in inglese', async () => {
        const html = await statBlockHtml('it');
        expect(html).toContain('7,5 m');
        expect(html).toContain('scurovisione, fiuto 9 m (impreciso)');
        expect(html).toContain('Aklo, Comune, Sakvroth (Telepatia 30 m)');
        expect(html).not.toContain('scent');
        expect(html).not.toMatch(/\b25 ft\b/);
        expect(html).toContain('Chipping Scales');
        expect(html).toContain('Serpentfolk');
    });

    it('lupo: «plus knockdown» e sensi in italiano, in inglese invariati', async () => {
        const it = await statBlockHtml('it', 'wolf');
        expect(it).toContain('1d6+2 perforante più Sgambettare');
        expect(it).toContain('visione crepuscolare, fiuto 9 m (impreciso)');
        expect(it).not.toContain('plus knockdown');
        const en = await statBlockHtml('en', 'wolf');
        expect(en).toContain('1d6+2 piercing plus knockdown');
        expect(en).toContain('low light vision, scent 30 ft (imprecise)');
    });

    it('QA n240 FL5 e FL2: note dei PF (soglie della truppa) e della CA («while Dug In») in italiano nello statblock', async () => {
        const throng = await statBlockHtml('it', 'corn-leshy-throng');
        // la riga delle note di CA/PF (i testi delle capacità della truppa qui non sono caricati: li copre troopSegmentsIt.test.ts)
        const notes = /<div class="gm-stat-defense-notes">[\s\S]*?<\/div>/.exec(throng)?.[0] ?? '';
        expect(notes).toContain('(4 segmenti); Soglie 36 (3 segmenti), 18 (2 segmenti)');
        expect(notes).not.toMatch(/segments?\b|Thresholds?/);
        // #573: la nota di CA avvolta tutta tra parentesi si mostra senza
        const beastIt = await statBlockHtml('it', 'carved-beast');
        expect(beastIt).toContain('24 mentre ha Rafforzato la Posizione');
        expect(beastIt).not.toContain('(24 mentre');
        expect(await statBlockHtml('en', 'carved-beast')).toContain('(24 while Dug In)');
    });

    it('lupo in italiano: il chip di Knockdown (Sgambettare) e il pulsante del danno restano', async () => {
        realText = { 'gm.rollDamage': 'Tira danno' };
        try {
            const html = await statBlockHtml('it', 'wolf');
            expect(html).toContain('gm-glossary-chip');
            // solo il nome italiano della manovra, niente inglese tra parentesi (QA n240 FL12)
            expect(html).toContain('>Sgambettare</button>');
            expect(html).not.toContain('(Knockdown)');
            expect(html).toContain('Tira danno');
        } finally {
            realText = {};
        }
    });

    it('SF2 B03: lupo evocato (come lo mostra SummonCard) — testi delle azioni in italiano, in inglese invariati; il title del chip nomina l\'azione in italiano', async () => {
        const render = async (language: string) => {
            currentLanguage = language;
            const creature = await loadCreature('wolf');
            const monster = foundryCreatureToGMMonster(creature!, { id: 'db:wolf' });
            return renderToStaticMarkup(<GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, language)} />);
        };
        realText = { 'gm.glossary.show': 'Spiega {name}' };
        try {
            const it = await render('it');
            expect(it).toContain('I Colpi della creatura infliggono ');
            expect(it).toContain(' danni extra alle creature entro portata');
            expect(it).not.toContain("The wolf's");
            expect(it).not.toMatch(/>Knockdown</);
            expect(it).toContain('Spiega Sgambettare');
            const en = await render('en');
            expect(en).toContain('The wolf&#x27;s Strikes deal ');
            expect(en).not.toContain('I Colpi della creatura');
        } finally {
            realText = {};
        }
    });

    it('riga Velocità: coccodrillo con «nuoto» in italiano (come le altre velocità dell\'app) e «swim» in inglese', async () => {
        const it = await statBlockHtml('it', 'crocodile');
        expect(it).toMatch(/nuoto \d/);
        expect(it).not.toMatch(/swim \d/);
        const en = await statBlockHtml('en', 'crocodile');
        expect(en).toMatch(/swim \d+ ft/);
        expect(en).not.toContain('nuoto');
    });

    it('Skeleton Guard in italiano: immunita tradotte, in inglese invariate', async () => {
        expect(await statBlockHtml('it', 'skeleton-guard')).toContain('effetti di morte, malattia, Paralizzato, veleno, Privo di Sensi, sanguinamento');
        expect(await statBlockHtml('en', 'skeleton-guard')).toContain('death effects, disease, paralyzed, poison, unconscious, bleed');
    });

    it('tratti degli attacchi con unita: Reach 10 ft in inglese, Portata 3 m e gittata in metri in italiano', async () => {
        const en = await statBlockHtml('en', 'augnagar');
        expect(en).toContain('Reach 10 ft');
        const it = await statBlockHtml('it', 'augnagar');
        expect(it).toContain('Portata 3 m');
        expect(it).not.toContain('10 ft');
        const javelin = await statBlockHtml('it', 'aapoph-granitescale');
        expect(javelin).toContain('gm.rangeIncrement 9 m');
    });

    it('tratti di Amalgamite in italiano: Micidiale 2d8 e gittata in metri, mai «Deadly-2d8»', async () => {
        const it = await statBlockHtml('it', 'amalgamite');
        expect(it).toContain('Micidiale 2d8');
        expect(it).not.toContain('Deadly-2d8');
        expect(it).not.toMatch(/Range \d+ m/);
        expect(it).toMatch(/gm\.rangeTrait \d+(,\d+)? m/);
        const en = await statBlockHtml('en', 'amalgamite');
        expect(en).toContain('Deadly 2d8');
        expect(en).not.toContain('Deadly-2d8');
    });

    it('ownerRoll (creatura evocata del giocatore): niente pulsante «tiro segreto GM»; senza la prop il GM lo vede come prima', async () => {
        const creature = await loadCreature('aapoph-granitescale');
        const monster = foundryCreatureToGMMonster(creature!, { id: 'db:aapoph-granitescale' });
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />)).toContain('gm-roll-mode');
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} ownerRoll />)).not.toContain('gm-roll-mode');
    });

    it('Angelic Chorus: la nota dei PF non ripete «Thresholds»', async () => {
        const html = await statBlockHtml('en', 'angelic-chorus');
        expect(html).toContain('(4 segments); Thresholds 140 (3 segments), 70 (2 segments)');
        expect(html).not.toContain('Thresholds 210');
        expect(html).not.toMatch(/Thresholds[^<]*Thresholds/);
    });

    it('incantesimi (Dark Naga): voce per tradizione con CD e attacco, grado, nomi cliccabili solo se nei nostri dati', async () => {
        const html = await statBlockHtml('en', 'dark-naga');
        expect(html).toContain('gm.spellcasting.heading');
        expect(html).toContain('gm.spellcasting.title');
        // anche in inglese il nome Remaster (richiesta utente 2026-12-05: «Blink» è «Flicker»)
        expect(html).toContain('>Flicker</button>');
        expect(html).not.toContain('Blink');
        expect(html).toContain('>Lightning Bolt</button>');
        expect(html).toContain('class="gm-spell-group-label"');
        expect(html).not.toContain('style=""');
    });

    // Incantesimi Legacy delle creature: la versione Remaster quando esiste (docs/report/creature-spell-remaster.md)
    const spellButtons = (html: string) => [...html.matchAll(/class="gm-spell-link"[^>]*>([^<]+)<\/button>/g)].map(match => match[1]);

    it('Drider in inglese: Magic Missile, Ray of Frost, Faerie Fire e Acid Arrow con il nome Remaster', async () => {
        const html = await statBlockHtml('en', 'drider');
        const names = spellButtons(html);
        expect(names).toEqual(expect.arrayContaining(['Force Barrage', 'Frostbite', 'Revealing Light', 'Acid Grip', 'Telekinetic Hand', 'Enfeeble', 'Light']));
        for (const legacy of ['Magic Missile', 'Ray of Frost', 'Faerie Fire', 'Acid Arrow', 'Mage Hand', 'Ray of Enfeeblement', 'Dancing Lights']) expect(html).not.toContain(legacy);
        // Legacy senza versione Remaster: resta
        expect(names).toContain('Ghost Sound');
        // Il rango resta quello della creatura: Acid Grip nello slot di 2°, Force Barrage in quello di 1°
        expect(html).toMatch(/2nd<\/span>[^]*?>Acid Grip<\/button>[^]*?1st<\/span>[^]*?>Force Barrage<\/button>/);
    });

    it('Drider in italiano: i nomi italiani delle versioni Remaster', async () => {
        const names = spellButtons(await statBlockHtml('it', 'drider'));
        expect(names).toEqual(expect.arrayContaining(['Sbarramento di Forza', 'Morso Gelido', 'Luce Rivelatrice', 'Presa Acida', 'Mano Telecinetica', 'Indebolimento', 'Luce']));
    });

    it('Movanic Deva: Remove Curse e Remove Disease diventano una sola Cleanse Affliction ×2 al 5° grado', async () => {
        const en = await statBlockHtml('en', 'movanic-deva');
        expect(spellButtons(en).filter(name => name === 'Cleanse Affliction')).toHaveLength(1);
        expect(en).toMatch(/>Cleanse Affliction<\/button><span class="gm-spell-suffix"> ×2<\/span>/);
        expect(en).not.toContain('Remove Curse');
        expect(en).not.toContain('Remove Disease');
        expect(spellButtons(en)).toContain('Clear Mind');
        const it = await statBlockHtml('it', 'movanic-deva');
        expect(spellButtons(it).filter(name => name === 'Purificare Afflizione')).toHaveLength(1);
    });

    it('Guardian Naga (spontaneo): Neutralize Poison e Remove Disease diventano una Cleanse Affliction senza ×2 (repertorio, non copie)', async () => {
        const en = await statBlockHtml('en', 'guardian-naga');
        // una al 3° (Neutralize Poison + Remove Disease, fuse) e una al 4° (Remove Curse)
        expect(spellButtons(en).filter(name => name === 'Cleanse Affliction')).toHaveLength(2);
        expect(en).not.toMatch(/>Cleanse Affliction<\/button><span class="gm-spell-suffix"> ×/);
        expect(en).not.toContain('Remove Disease');
        expect(en).not.toContain('Neutralize Poison');
    });

    // Rimandi @UUID agli incantesimi Legacy nei testi delle capacità: in inglese l'etichetta Remaster solo alla resa, dopo la chiave dei testi IT
    const abilityRender = async (language: string, id: string) => {
        await loadSummonTexts();
        currentLanguage = language;
        const monster = foundryCreatureToGMMonster((await loadCreature(id))!, { id: `db:${id}` });
        return { monster, html: renderToStaticMarkup(<GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, language)} />) };
    };

    it('Sacuishu, Magic Immunity: in inglese Revealing Light al posto di Faerie Fire, senza doppione; la chiave IT resta quella', async () => {
        const { monster, html } = await abilityRender('en', 'sacuishu');
        const saved = monster.actions.find(action => action.name === 'Magic Immunity')!;
        // il testo salvato (chiave dei testi italiani) resta quello dei dati
        expect(saved.text).toBe('Sacuishu is immune to all spells except Faerie Fire, Revealing Light, Force Barrage, and Quandary.');
        expect(summonTextIt(saved.text)).toBe('Sacuishu è immune a tutti gli incantesimi tranne Luce Rivelatrice, Sbarramento di Forza e Dilemma.');
        expect(html).toContain('immune to all spells except Revealing Light, Force Barrage, and Quandary.');
        expect(html).not.toContain('Faerie Fire');
        const it = (await abilityRender('it', 'sacuishu')).html;
        expect(it).toContain('tranne Luce Rivelatrice, Sbarramento di Forza e Dilemma.');
    });

    it('Winter Hag (Bestiary 3), Coven: in inglese Howling Blizzard al posto di Cone of Cold; in italiano Bufera Ululante', async () => {
        const { monster, html } = await abilityRender('en', 'winter-hag-pathfinder-bestiary-3');
        const coven = monster.actions.find(action => action.name === 'Coven')!;
        expect(coven.text).toContain('adds Cone of Cold, Solid Fog, and Wall of Ice');
        expect(summonTextIt(coven.text)).toBeDefined();
        expect(html).toContain('adds Howling Blizzard, Solid Fog, and Wall of Ice');
        expect(html).not.toContain('Cone of Cold');
        const it = (await abilityRender('it', 'winter-hag-pathfinder-bestiary-3')).html;
        expect(it).toContain('aggiunge Bufera Ululante, Nebbia Solida e Muro di Ghiaccio');
        expect(it).not.toContain('Cono di Freddo');
    });

    it('Blade Magus (Spellstrike): Acid Splash e Ray of Frost restano, nell\'elenco e nel testo; Vampiric Feast c\'è', async () => {
        const { html } = await abilityRender('en', 'blade-magus');
        const names = spellButtons(html);
        expect(names).toEqual(expect.arrayContaining(['Acid Splash', 'Ray of Frost']));
        expect(html).not.toContain('Caustic Blast');
        expect(html).not.toContain('Frostbite');
        expect(html).toContain('casts Acid Splash, Ray of Frost, or Vampiric Feast');
        const it = (await abilityRender('it', 'blade-magus')).html;
        // la legacy Ray of Frost ha il suo nome italiano (Morso Gelido è Frostbite, l'incantesimo a TS)
        expect(spellButtons(it)).toEqual(expect.arrayContaining(['Spruzzo Acido', 'Raggio di Gelo']));
        expect(it).not.toContain('Esplosione Caustica');
        expect(it).not.toContain('Morso Gelido');
        expect(it).toContain('Lancia Spruzzo Acido, Raggio di Gelo o Banchetto Vampirico');
    });

    it('Onyiji (Spellstrike senza «spell attack»): Ray of Frost resta, Ignition sì; in italiano Raggio di Gelo', async () => {
        const { html } = await abilityRender('en', 'onyiji');
        expect(spellButtons(html)).toContain('Ray of Frost');
        expect(html).not.toContain('Frostbite');
        expect(html).toContain('She casts Ignition, Ray of Frost, or Shocking Grasp');
        const it = (await abilityRender('it', 'onyiji')).html;
        expect(spellButtons(it)).toContain('Raggio di Gelo');
        expect(it).toContain('Lancia Accensione, Raggio di Gelo o Presa Folgorante');
        expect(it).not.toContain('Morso Gelido');
    });

    it('Svartalfar Killer (Spell-Imbued Blade): Acid Splash resta nell\'elenco e nel testo; in italiano Spruzzo Acido', async () => {
        const { html } = await abilityRender('en', 'svartalfar-killer');
        expect(spellButtons(html)).toContain('Acid Splash');
        expect(html).not.toContain('Caustic Blast');
        expect(html).toContain('chooses Acid Splash, Ignition, Enfeeble, or Shocking Grasp');
        const it = (await abilityRender('it', 'svartalfar-killer')).html;
        expect(spellButtons(it)).toContain('Spruzzo Acido');
        expect(it).toContain('sceglie Spruzzo Acido, Accensione');
        expect(it).not.toContain('Esplosione Caustica');
    });

    it('voce senza CD: Ray of Frost resta (Frostbite chiederebbe un TS senza numero)', () => {
        const creature = foundryCreatureToGMMonster({
            _id: 'x', name: 'No DC Caster', type: 'npc',
            system: { attributes: { hp: { max: 10, value: 10 }, ac: { value: 12 } }, details: { level: { value: 1 } } },
            items: [
                { _id: 'e', name: 'Arcane Innate Spells', type: 'spellcastingEntry', system: { prepared: { value: 'innate' }, tradition: { value: 'arcane' }, spelldc: { dc: 0, value: 9 }, slots: {} } },
                { _id: 's1', name: 'Ray of Frost', type: 'spell', system: { level: { value: 1 }, traits: { value: ['cantrip'] }, location: { value: 'e' } } },
                { _id: 's2', name: 'Magic Missile', type: 'spell', system: { level: { value: 1 }, traits: { value: [] }, location: { value: 'e' } } },
            ],
        });
        const names = spellButtons(renderToStaticMarkup(<GMMonsterStatBlock monster={creature} />));
        expect(names).toEqual(expect.arrayContaining(['Ray of Frost', 'Force Barrage']));
    });

    it('un incantesimo che non e nei nostri dati resta testo semplice, senza errori', () => {
        currentLanguage = 'it';
        const creature = foundryCreatureToGMMonster({
            _id: 'x', name: 'Custom Caster', type: 'npc',
            system: { attributes: { hp: { max: 10, value: 10 }, ac: { value: 12 } }, details: { level: { value: 1 } } },
            items: [
                { _id: 'e', name: 'Occult Innate Spells', type: 'spellcastingEntry', system: { prepared: { value: 'innate' }, tradition: { value: 'occult' }, spelldc: { dc: 17, value: 9 }, slots: {} } },
                { _id: 's1', name: 'Blink', type: 'spell', system: { level: { value: 4 }, traits: { value: [] }, location: { value: 'e', heightenedLevel: 4 } } },
                { _id: 's2', name: 'Zzz Not A Real Spell', type: 'spell', system: { level: { value: 2 }, traits: { value: [] }, location: { value: 'e', heightenedLevel: 2 } } },
            ],
        });
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={creature} />);
        // lotto I5: in italiano il bottone dell'incantesimo noto porta il nome italiano (Blink → Flicker → «Sfarfallio»)
        expect(html).toContain('>Sfarfallio</button>');
        expect(html).toContain('Zzz Not A Real Spell');
        expect(html).not.toContain('>Zzz Not A Real Spell</button>');
        expect(html).toContain('4°');
        expect(html).toContain('2°');
    });

    it('dettaglio dell\'incantesimo: nome, grado a cui lo lancia la creatura, tempo di lancio e descrizione', () => {
        const spell = getSpells().find(candidate => candidate.name === 'Lightning Bolt')!;
        expect(spell).toBeDefined();
        const html = renderToStaticMarkup(<SpellDetail spell={spell} rank={5} onClose={() => undefined} />);
        expect(html).toContain('Lightning Bolt');
        expect(html).toContain('gm.spellcasting.rankLine');
        expect(html).toContain('browse.castTime');
        expect(html).not.toMatch(/@UUID|@Damage|@Check|undefined|null/);
    });

    it('dettaglio di un trucchetto: il sottotitolo mostra anche il grado al quale la creatura lo lancia', () => {
        const spell = getSpells().find(candidate => candidate.traits.includes('cantrip'))!;
        const html = renderToStaticMarkup(<SpellDetail spell={spell} rank={4} onClose={() => undefined} />);
        expect(html).toContain('label.cantrip');
        expect(html).toContain('gm.spellcasting.rankLine');
    });

    it('un nome Pre-Remaster dei mostri (Blink) trova l\'incantesimo rinominato (Flicker) e ne mostra il nome', async () => {
        const html = await statBlockHtml('en', 'dark-naga');
        // prima mostrava «Blink» col collegamento a Flicker; dal 2026-12-05 il nome Remaster anche in inglese
        expect(html).toContain('>Flicker</button>');
        expect(html).not.toContain('>Blink</button>');
    });

    it('lotto I5, italiano: il nome di un incantesimo che abbiamo nei dati è quello italiano (come nel dettaglio), uno ignoto resta com\'è', async () => {
        const flicker = getSpells().find(candidate => candidate.name === 'Flicker')!;
        expect(flicker?.nameIt, 'Flicker ha il nome italiano nei dati').toBeTruthy();
        const html = await statBlockHtml('it', 'dark-naga');
        expect(html).toContain(`>${flicker.nameIt}</button>`);
        expect(html).not.toContain('>Blink</button>');
    });

    it('senza incantesimi non compare il blocco', async () => {
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        expect(html).not.toContain('gm-spellcasting');
    });

    it('danno persistente: tiro separato, il colpo iniziale non lo include', async () => {
        const html = await statBlockHtml('en', 'augnagar');
        expect(html).toContain('3d12+14 piercing plus 3d6 persistent bleed');
        expect(html).toContain('gm.rollPersistent');
        expect(html).not.toContain('gm.rollSplash');
    });
});

describe('GMMonsterStatBlock - tiri avanzati (L12)', () => {
    beforeEach(() => { currentLanguage = 'en'; });

    const monster = {
        ...createGMMonster(), id: 'test-l12', name: 'Test Fighter',
        attacks: [
            { name: 'Sword', bonus: 12, damage: '2d8+4 slashing plus 1d6 persistent bleed plus 1d4 fire splash', traits: 'reach-10' },
            { name: 'Dagger', bonus: 12, damage: '1d4+2 piercing', traits: 'Agile, finesse' },
        ],
        actions: [{ name: 'Burning Gaze', cost: 'one' as const, text: 'deals 3d6 fire damage and 1d4 persistent fire' }],
    };

    it('tre pulsanti di attacco con la penalita multi-attacco: +12 / +7 / +2, agile +12 / +8 / +4', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('>+12</button>');
        expect(html).toContain('>+7</button>');
        expect(html).toContain('>+2</button>');
        expect(html).toContain('>+8</button>');
        expect(html).toContain('>+4</button>');
        expect(html).toContain('gm.attackNth1');
    });

    it('«Critico» accanto a «Tira danno» e al danno persistente, non allo schizzo', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        // Sword: colpo iniziale + persistente; Dagger: solo colpo iniziale -> 3 pulsanti Critico
        expect(html.match(/gm\.rollCritical<\/button>/g)).toHaveLength(3);
        expect(html).toContain('gm.splashNotDoubled');
    });

    it('«Triplo (×3)» accanto a ogni «Critico» (Colpo e persistente), non allo schizzo', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html.match(/gm\.rollTriple<\/button>/g)).toHaveLength(3);
        expect(html).toContain('gm.rollTripleHint');
    });

    it('Colpo letale: il suggerimento del Triplo dice che il dado si aggiunge dopo la moltiplicazione', () => {
        const lethal = { ...monster, attacks: [{ name: 'Bow', bonus: 10, damage: '2d8+4 piercing', traits: 'deadly-d10, range-increment-100' }] };
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={lethal} />)).toContain('gm.rollTripleTraitHint');
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />)).not.toContain('gm.rollTripleTraitHint');
    });

    it('nota inline del Triplo: dedicata («triplicazione»), con la nota fatale; quella del Critico resta accanto al Critico e dice «raddoppio»', () => {
        const attack = (traits: string) => ({ ...monster, attacks: [{ name: 'Bow', bonus: 10, damage: '2d8+4 piercing', traits }] });
        const fatal = renderToStaticMarkup(<GMMonsterStatBlock monster={attack('fatal-d12')} />);
        expect(fatal).toMatch(/<span class="gm-crit-note gm-triple-note">gm\.rollTripleTraitHint[^<]*gm\.rollCriticalFatalNote/);
        expect(fatal).toMatch(/gm\.rollCritical<\/button><span class="gm-crit-note">gm\.rollCriticalTraitHint/);
        const deadly = renderToStaticMarkup(<GMMonsterStatBlock monster={attack('deadly-d10')} />);
        expect(deadly).toMatch(/<span class="gm-crit-note gm-triple-note">gm\.rollTripleTraitHint/);
        expect(deadly).not.toMatch(/gm-triple-note">[^<]*gm\.rollCriticalTraitHint/);
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />)).not.toContain('gm-triple-note');
    });

    it('Colpo letale: il suggerimento del Critico dice che il dado si aggiunge dopo il raddoppio', () => {
        const lethal = { ...monster, attacks: [{ name: 'Bow', bonus: 10, damage: '2d8+4 piercing', traits: 'deadly-d10, range-increment-100' }] };
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={lethal} />);
        expect(html).toContain('gm.rollCriticalTraitHint');
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />)).not.toContain('gm.rollCriticalTraitHint');
    });

    it('suggerimento del Critico con testo vero: nessun segnaposto {…} rimasto, letale 2d8 e fatale d12', () => {
        realText = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('gm.rollCritical') || key.startsWith('gm.critTrait')));
        try {
            const attack = (traits: string) => ({ ...monster, attacks: [{ name: 'Bow', bonus: 10, damage: '2d8+4 piercing', traits }] });
            const deadly = renderToStaticMarkup(<GMMonsterStatBlock monster={attack('deadly-2d8')} />);
            expect(deadly).toContain('This Strike is deadly 2d8: 2d8 is added after the doubling.');
            expect(deadly).not.toMatch(/\{\w+\}/);
            const fatal = renderToStaticMarkup(<GMMonsterStatBlock monster={attack('fatal-d12')} />);
            expect(fatal).toContain('This Strike is fatal d12: 1d12 is added after the doubling. Fatal also makes the Strike&#x27;s dice d12.');
            expect(fatal).not.toMatch(/\{\w+\}/);
        } finally { realText = {}; }
    });

    it('la nota letale/fatale e anche visibile nella riga, non solo nel title (touch)', () => {
        const attack = (traits: string) => ({ ...monster, attacks: [{ name: 'Bow', bonus: 10, damage: '2d8+4 piercing', traits }] });
        const deadly = renderToStaticMarkup(<GMMonsterStatBlock monster={attack('deadly-2d8')} />);
        expect(deadly).toMatch(/<span class="gm-crit-note">[^<]*gm\.rollCriticalTraitHint/);
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />)).not.toContain('gm-crit-note');
    });

    it('«Tiro Segreto GM» e i dadi nel testo non hanno stili inline: area di tocco e a capo stanno nel CSS', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toMatch(/<button type="button" class="btn btn-secondary gm-roll-mode"[^>]*>/);
        expect(html).not.toMatch(/class="[^"]*gm-roll-mode[^"]*"[^>]*style=/);
        expect(html).not.toMatch(/class="gm-dice-link"[^>]*style=/);
    });

    it('nessuno style inline nato in L12 sui pulsanti di attacco e critico', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).not.toMatch(/class="[^"]*gm-crit-button[^"]*"[^>]*style=/);
        expect(html).not.toMatch(/class="gm-crit-total"[^>]*style=/);
    });

    it('i dadi nel testo di un\'azione sono pulsanti, il resto del testo resta com\'e\'', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('>3d6</button>');
        expect(html).toContain('>1d4</button>');
        expect(html).toContain(' fire damage and ');
    });

    it('prova semplice: CD 5, CD 11 e CD libera', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('gm.flatCheckHeading');
        expect(html).toContain('gm.flatCheckDc');
        expect(html).toContain('gm.flatCheckFreeDc');
        expect(html).toContain('gm.flatCheckRoll');
        expect(html).not.toContain('role="status"');
    });
});

describe('MonsterAdjustmentBar - Élite / Debole (L9)', () => {
    beforeEach(() => { currentLanguage = 'en'; realText = {}; });

    async function aapoph() {
        const creature = await loadCreature('aapoph-granitescale');
        return foundryCreatureToGMMonster(creature!, { id: 'db:aapoph-granitescale' });
    }

    it('lo statblock mostra i pulsanti solo se la pagina passa onSaveAdjusted', async () => {
        const monster = await aapoph();
        const without = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(without).not.toContain('gm-adjust');
        const withButtons = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} onSaveAdjusted={() => undefined} />);
        expect(withButtons).toContain('>gm.adjust.elite</button>');
        expect(withButtons).toContain('>gm.adjust.weak</button>');
        expect(withButtons).not.toContain('gm-adjust-preview');
    });

    it('anteprima elite: valori prima e dopo (PF 120 -> 140, CA 24 -> 26, livello 6 -> 7) e pulsante di conferma', async () => {
        const html = renderToStaticMarkup(<MonsterAdjustmentBar monster={await aapoph()} onSave={() => undefined} initialKind="elite" />);
        expect(html).toContain('gm-adjust-preview');
        expect(html).toMatch(/gm\.hp<\/th><td><span class="gm-adjust-from">120<\/span> → <strong class="gm-adjust-to">140<\/strong>/);
        expect(html).toMatch(/gm\.ac<\/th><td><span class="gm-adjust-from">24<\/span> → <strong class="gm-adjust-to">26<\/strong>/);
        expect(html).toMatch(/gm\.level<\/th><td><span class="gm-adjust-from">6<\/span> → <strong class="gm-adjust-to">7<\/strong>/);
        expect(html).toContain('gm.adjust.confirm');
        expect(html).toContain('gm.adjust.cancel');
    });

    it('FL-A2: in italiano l\'anteprima Élite dell\'Anguilla Elettrica mostra abilità, Colpi, danni, capacità e CD tradotti', async () => {
        currentLanguage = 'it';
        realText = itDict as Record<string, string>;
        const creature = await loadCreature('electric-eel');
        const eel = foundryCreatureToGMMonster(creature!, { id: 'db:electric-eel' });
        // copia di sola resa con i nomi italiani (stesso ordine di Colpi e capacità), come quella che lo statblock riceve dall'Archivio
        const shownCopy = { ...eel, attacks: eel.attacks.map(a => ({ ...a, name: a.name === 'Jaws' ? 'Fauci' : a.name === 'Tail' ? 'Coda' : a.name })),
            actions: eel.actions.map(a => ({ ...a, name: a.name === 'Stunning Shock' ? 'Scossa Stordente' : a.name })) };
        const html = renderToStaticMarkup(<MonsterAdjustmentBar monster={eel} shownMonster={shownCopy} onSave={() => undefined} initialKind="elite" />);
        expect(html).toContain('Atletica +6');
        expect(html).not.toContain('Athletics');
        expect(html).toContain('Fauci');
        expect(html).not.toContain('Jaws');
        expect(html).toContain('perforante');
        expect(html).not.toContain('piercing');
        expect(html).toContain('Scossa Stordente');
        expect(html).toContain('CD 19');
        // il mostro salvato resta in inglese
        const plain = renderToStaticMarkup(<MonsterAdjustmentBar monster={eel} onSave={() => undefined} initialKind="elite" />);
        expect(plain).toContain('Atletica +6');
    });

    it('QA n240 FL5 e FL2: in italiano la nota dei PF (soglie della truppa) e la nota della CA dell\'anteprima Élite sono tradotte', async () => {
        currentLanguage = 'it';
        realText = itDict as Record<string, string>;
        const throng = foundryCreatureToGMMonster((await loadCreature('corn-leshy-throng'))!, { id: 'db:corn-leshy-throng' });
        const html = renderToStaticMarkup(<MonsterAdjustmentBar monster={throng} onSave={() => undefined} initialKind="elite" />);
        expect(html).toContain('(4 segmenti); Soglie 36 (3 segmenti), 18 (2 segmenti)');
        expect(html).not.toMatch(/segments?\b|Thresholds?/);
        const beast = foundryCreatureToGMMonster((await loadCreature('carved-beast'))!, { id: 'db:carved-beast' });
        const beastHtml = renderToStaticMarkup(<MonsterAdjustmentBar monster={beast} onSave={() => undefined} initialKind="elite" />);
        expect(beastHtml).toContain('24 mentre ha Rafforzato la Posizione');
        expect(beastHtml).toContain('26 mentre ha Rafforzato la Posizione');
        expect(beastHtml).not.toContain('while');
    });

    it('una creatura gia elite: pulsanti disattivati con il motivo, nessuna anteprima possibile', async () => {
        const elite = { ...(await aapoph()), adjustment: 'elite' as const };
        const html = renderToStaticMarkup(<MonsterAdjustmentBar monster={elite} onSave={() => undefined} initialKind="elite" />);
        expect(html.match(/disabled=""/g)).toHaveLength(2);
        expect(html).toContain('gm.adjust.refused.already');
        expect(html).not.toContain('gm-adjust-preview');
    });
});

describe('GMMonsterStatBlock - condizioni del combattente sui tiri (L5)', () => {
    beforeEach(() => { currentLanguage = 'en'; realText = { 'gm.conditionsApplyTitle': en['gm.conditionsApplyTitle'] }; });
    afterEach(() => { realText = {}; });

    const monster = {
        ...createGMMonster(), id: 'test-l5', name: 'Test Ogre', perception: 14, fortitude: 8, reflex: 10, will: 6, ac: 20,
        skills: 'Acrobatics +9, Athletics +10',
        attacks: [{ name: 'Club', bonus: 12, damage: '2d8+4 bludgeoning', traits: 'reach-10' }, { name: 'Dagger', bonus: 12, damage: '1d4 piercing', traits: 'agile' }],
    };
    const frightened = [{ id: 'frightened', value: 2 }];

    it('senza condizioni (o senza la prop) non compare l\'interruttore e i numeri sono quelli stampati', () => {
        const plain = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(plain).not.toContain('gm-condition-apply');
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={[]} />)).not.toContain('gm-condition-apply');
        expect(plain).toContain('+8');
    });

    it('con Spaventato 2 e nessuna scelta le penalità sono già applicate e la spunta è selezionata', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} />);
        expect(html).toContain('gm-condition-apply');
        expect(html).toMatch(/checked=""/);
        expect(html).toMatch(/title="Printed \+8 · Frightened 2: -2"/);
        expect(html).toContain('>+6</div>');
    });

    it('con la spunta tolta (ignora) i tiri restano +8 (TS), +14 (Percezione), CA 20', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} initialIgnoreConditions />);
        expect(html).toContain('gm-condition-apply');
        expect(html).toContain('Frightened 2');
        expect(html).not.toMatch(/checked=""/);
        expect(html).toContain('+8');
        expect(html).toContain('+14');
        expect(html).not.toContain('Printed');
    });

    it('condizioni applicate: TS +8 -> +6, Riflessi +10 -> +8, Volontà +6 -> +4, Percezione +14 -> +12, abilità, CA 20 -> 18, e il pulsante dice il numero stampato', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} />);
        expect(html).toMatch(/checked=""/);
        expect(html).toMatch(/title="Printed \+8 · Frightened 2: -2"/);
        expect(html).toContain('>+6</div>');
        expect(html).toContain('>+8</div>');
        expect(html).toContain('>+4</div>');
        expect(html).toContain('+12</button>');
        expect(html).toContain('Acrobatics +7');
        expect(html).toContain('Athletics +8');
        expect(html).toMatch(/title="Printed 20 · Frightened 2: -2"[^>]*>18</);
    });

    it('attacchi: la penalità si toglie al bonus e poi si applica il multi-attacco (+12 spaventato 2 -> +10 / +5 / +0; agile +10 / +6 / +2)', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} />);
        expect(html).toContain('>+10</button>');
        expect(html).toContain('>+5</button>');
        expect(html).toContain('>+0</button>');
        expect(html).toContain('>+6</button>');
        expect(html).toContain('>+2</button>');
        expect(html).not.toContain('>+12</button>');
    });

    it('Goffo 2 colpisce Riflessi e CA ma non la Tempra né l\'attacco in mischia', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={[{ id: 'clumsy', value: 2 }]} />);
        expect(html).toContain('>+8</div>'); // Riflessi 10 -> 8
        expect(html).toMatch(/title="Printed 20 · Clumsy 2: -2"[^>]*>18</);
        expect(html).toContain('>+12</button>'); // attacco in mischia (Forza): invariato
        expect(html).toContain('Athletics +10');
        expect(html).toContain('Acrobatics +7');
    });
});

describe('GMMonsterStatBlock - Indebolito, iniziativa e incantesimi con le condizioni (L5, correzioni)', () => {
    beforeEach(() => {
        currentLanguage = 'en';
        realText = Object.fromEntries(Object.entries(en).filter(([key]) => key === 'gm.conditionsApplyTitle' || key.startsWith('gm.spellcasting.dc') || key.startsWith('gm.spellcasting.attack')));
    });
    afterEach(() => { realText = {}; });

    const monster = {
        ...createGMMonster(), id: 'test-l5b', name: 'Test Archer', perception: 14, ac: 20, skills: 'Athletics +10',
        attacks: [
            { name: 'Club', bonus: 12, damage: '2d8+4 bludgeoning', traits: 'reach-10' },
            { name: 'Bow', bonus: 12, damage: '1d8+2 piercing', traits: 'ranged, range-increment-60' },
            { name: 'Javelin', bonus: 12, damage: '1d6+3 piercing', traits: 'thrown-30' },
        ],
        spellcasting: [{ tradition: 'arcane', kind: 'prepared' as const, dc: 25, attack: 15, groups: [] }],
    };
    const enfeebled = [{ id: 'enfeebled', value: 2 }];
    const frightened = [{ id: 'frightened', value: 2 }];

    it('Indebolito 2 acceso: il danno del Colpo in mischia e di quello da lancio scende di 2, quello dell\'arco no', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={enfeebled} />);
        expect(html).toContain('title="Printed 2d8+4 · Enfeebled 2: -2"');
        expect(html).toContain('title="Printed 1d6+3 · Enfeebled 2: -2"');
        expect(html).not.toContain('Printed 1d8+2');
        // spento: nessun valore ridotto
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={enfeebled} initialIgnoreConditions />)).not.toContain('Printed');
    });

    it('Spaventato non cambia il danno', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} />);
        expect(html).not.toContain('Printed 2d8+4');
    });

    it('iniziativa dallo statblock: Percezione +14 → +12 e Atletica +10 → +8 nel menu con Spaventato 2 acceso, +14 / +10 spento', () => {
        const on = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} onRollInit={() => undefined} />);
        expect(on).toMatch(/<option[^>]*>gm\.perception \+12<\/option>/);
        expect(on).toMatch(/<option[^>]*>Athletics \+8<\/option>/);
        const off = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} initialIgnoreConditions onRollInit={() => undefined} />);
        expect(off).toMatch(/<option[^>]*>gm\.perception \+14<\/option>/);
        expect(off).toMatch(/<option[^>]*>Athletics \+10<\/option>/);
    });

    it('CD e attacco degli incantesimi: Spaventato 2 → CD 23 e +13; spento CD 25 e +15', () => {
        const on = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} />);
        expect(on).toMatch(/gm-spellcasting-stats"[^>]*> [^<]*23/);
        expect(on).toMatch(/gm-spellcasting-stats"[^>]*> [^<]*\+13/);
        const off = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} conditions={frightened} initialIgnoreConditions />);
        expect(off).toMatch(/gm-spellcasting-stats">[^<]*25/);
        expect(off).toMatch(/gm-spellcasting-stats">[^<]*\+15/);
    });
});

// F6 L16-8: ordine dello statblock e fisarmoniche
describe('GMMonsterStatBlock - ordine e fisarmoniche', () => {
    beforeEach(() => { currentLanguage = 'en'; vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    const sectionOf = (html: string, id: string) => {
        const match = html.match(new RegExp(`<div class="gm-stat-section" data-section="${id}">(.*?aria-expanded="(true|false)".*?)<div id="[^"]*" class="gm-stat-section-body"( hidden="")?>`));
        return match ? { expanded: match[2] === 'true', hidden: Boolean(match[3]) } : null;
    };

    it('striscia con nome, livello, CA, PF e tiri salvezza prima di Attacchi e Azioni; fisarmoniche dopo', async () => {
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        const at = (text: string) => html.indexOf(text);
        expect(at('class="gm-stat-strip"')).toBeGreaterThan(-1);
        for (const marker of ['gm.level', 'gm.ac', 'gm.hp', 'gm.fortitude', 'gm.reflex', 'gm.will']) {
            expect(at(marker), marker).toBeGreaterThan(at('class="gm-stat-strip"'));
            expect(at(marker), marker).toBeLessThan(at('gm.attacks'));
        }
        expect(at('gm.attacks')).toBeLessThan(at('gm.actions'));
        expect(at('gm.actions')).toBeLessThan(at('data-section="tools"'));
        expect(at('data-section="tools"')).toBeLessThan(at('data-section="skills"'));
        expect(at('data-section="skills"')).toBeLessThan(at('data-section="description"'));
    });

    it('le tre fisarmoniche partono chiuse (aria-expanded=false, contenuto nascosto ma ancora nella pagina)', async () => {
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        for (const id of ['tools', 'skills', 'description']) expect(sectionOf(html, id), id).toEqual({ expanded: false, hidden: true });
        expect(html).toContain('gm.stat.section.tools');
        expect(html).toContain('gm.flatCheckHeading');
        expect(html).toContain('gm.languages');
    });

    it('lo stato ricordato in localStorage riapre solo le sezioni salvate', async () => {
        vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ tools: true, description: true }), setItem: vi.fn() });
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        expect(sectionOf(html, 'tools')).toEqual({ expanded: true, hidden: false });
        expect(sectionOf(html, 'skills')).toEqual({ expanded: false, hidden: true });
        expect(sectionOf(html, 'description')).toEqual({ expanded: true, hidden: false });
    });

    it('un localStorage che lancia eccezioni non rompe lo statblock: tutto chiuso', async () => {
        vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        expect(sectionOf(html, 'tools')).toEqual({ expanded: false, hidden: true });
    });

    it('i tiri restano: multi-attacco, critico e danno ci sono ancora dentro Attacchi', async () => {
        const html = await statBlockHtml('en', 'aapoph-granitescale');
        expect(html).toContain('gm.attackNth2');
        expect(html).toContain('gm-crit-button');
        expect(html).toContain('gm-damage-button');
        expect(html).toContain('class="gm-dice-link"');
    });
});

describe('GMMonsterStatBlock - glossario delle abilità (L17-3)', () => {
    beforeEach(() => { currentLanguage = 'en'; realText = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('gm.glossary.'))); });
    afterEach(() => { realText = {}; currentLanguage = 'en'; });

    const monster = {
        ...createGMMonster(), id: 'test-l17-3', name: 'Test Constrictor', skills: 'Acrobatics +8, Athletics +14',
        attacks: [
            { name: 'Jaws', bonus: 20, damage: '2d8+9 piercing plus improved grab', traits: '' },
            { name: 'Tail', bonus: 18, damage: '1d6+2 bludgeoning', traits: '' },
        ],
        actions: [
            { name: 'Constrict', cost: 'one' as const, text: '2d6+2 bludgeoning, DC 29' },
            { name: 'Breath Weapon', cost: 'two' as const, text: 'fire' },
        ],
    };

    it('«plus improved grab» mostra il chip, chiuso: niente riquadro, niente CD per Sfuggire', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('class="gm-glossary-chip"');
        expect(html).toContain('>Improved Grab</button>');
        expect(html).toContain('aria-expanded="false"');
        expect(html).not.toContain('gm-glossary-note');
        expect(html).not.toContain('Escape DC');
    });

    it('un Colpo senza effetti e un\'azione fuori dal glossario non hanno chip', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={{ ...monster, attacks: [monster.attacks[1]], actions: [monster.actions[1]] }} />);
        expect(html).not.toContain('gm-glossary-chip');
    });

    it('le azioni del glossario (Constrict) diventano un chip con il nome e il costo accanto', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('>Constrict</button>');
        expect(html).not.toContain('>Breath Weapon</button>');
    });

    it('aperto: testo, azione gratuita, Atletica contro Tempra, nessuna penalità multi-attacco e CD per Sfuggire = 10 + Atletica', () => {
        const html = renderToStaticMarkup(<GlossaryChips escapeDc={24}
            items={[{ entry: getGlossaryEntry('improved-grab')!, label: 'Improved Grab' }]} initialOpen="improved-grab" />);
        expect(html).toContain('aria-expanded="true"');
        expect(html).toContain('gm-glossary-note');
        expect(html).toContain('Free action (right after the hit) · Athletics against the target&#x27;s Fortitude DC · isn&#x27;t affected by and doesn&#x27;t add to the multiple attack penalty');
        expect(html).toContain('Escape DC 24 (the monster&#x27;s Athletics DC)');
    });

    it('CD per Sfuggire con le condizioni: spaventato 2 con l\'interruttore acceso abbassa Atletica +9 a +7 (CD 17), spento resta 19', () => {
        const grabber = { ...monster, skills: 'Acrobatics +8, Athletics +9' };
        const frightened = [{ id: 'frightened', value: 2 }];
        const on = renderToStaticMarkup(<GMMonsterStatBlock monster={grabber} conditions={frightened} initialGlossaryOpen="improved-grab" />);
        expect(on).toContain('Escape DC 17 ');
        const off = renderToStaticMarkup(<GMMonsterStatBlock monster={grabber} conditions={frightened} initialIgnoreConditions initialGlossaryOpen="improved-grab" />);
        expect(off).toContain('Escape DC 19 ');
        const none = renderToStaticMarkup(<GMMonsterStatBlock monster={grabber} initialGlossaryOpen="improved-grab" />);
        expect(none).toContain('Escape DC 19 ');
    });

    it('aperto senza Atletica: «CD per Sfuggire: non indicata»', () => {
        const html = renderToStaticMarkup(<GlossaryChips escapeDc={escapeDcFromSkills('Stealth +7')}
            items={[{ entry: getGlossaryEntry('grab')!, label: 'Grab' }]} initialOpen="grab" />);
        expect(html).toContain('Escape DC: not listed');
        expect(html).toContain('1 action · Athletics against the target&#x27;s Fortitude DC');
    });

    it('Knockdown: prova di Atletica contro Riflessi, nessuna CD per Sfuggire', () => {
        const html = renderToStaticMarkup(<GlossaryChips escapeDc={24}
            items={[{ entry: getGlossaryEntry('knockdown')!, label: 'Knockdown' }]} initialOpen="knockdown" />);
        expect(html).toContain('Athletics against the target&#x27;s Reflex DC');
        expect(html).not.toContain('Escape DC');
    });

    it('italiano: etichetta con il solo termine dell\'app («Afferrare Migliorato», niente inglese tra parentesi: QA n240 FL12) e testo italiano; senza testo italiano ripiega sull\'inglese', () => {
        currentLanguage = 'it';
        realText = Object.fromEntries(Object.entries(itDict).filter(([key]) => key.startsWith('gm.glossary.') && key !== 'gm.glossary.knockdown'));
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('>Afferrare Migliorato</button>');
        expect(html).not.toMatch(/\((?:Improved )?Grab\)/);
        const open = renderToStaticMarkup(<GlossaryChips escapeDc={24} items={[{ entry: getGlossaryEntry('grab')!, label: 'Afferrare' }]} initialOpen="grab" />);
        expect(open).toContain('1 azione · Atletica contro la CD su Tempra del bersaglio · non subisce né aumenta la penalità per attacchi multipli');
        expect(open).toContain('CD per Sfuggire 24');
        const fallback = renderToStaticMarkup(<GlossaryChips escapeDc={null}
            items={[{ entry: getGlossaryEntry('knockdown')!, label: 'Sgambettare' }]} initialOpen="knockdown" />);
        expect(fallback).toContain('attempts to Trip');
    });
});

describe('GMMonsterStatBlock - tiro di Atletica della manovra (L17-8)', () => {
    beforeEach(() => {
        currentLanguage = 'en';
        realText = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('gm.glossary.') || key.startsWith('gm.maneuver.') || key.startsWith('gmCheat.combat.degree.')));
    });
    afterEach(() => { realText = {}; currentLanguage = 'en'; });

    const fakeRoll = (total: number, natural: number, landed = true) =>
        ({ id: 'r1', formula: '1d20+10', total, rolls: [{ sides: 20, results: [natural], total: natural }], landed } as unknown as DiceRoll);
    const chips = (effect: 'grab' | 'knockdown' | 'push' | 'pull', roll: DiceRoll | undefined, initialDc: string | undefined, bonus: number | null = 10) =>
        renderToStaticMarkup(<GlossaryChips escapeDc={24} initialOpen={effect}
            items={[{ entry: getGlossaryEntry(effect)!, label: effect }]}
            maneuver={{ bonus, rollFor: () => roll, onRoll: () => undefined, initialDc }} />);

    it('riquadro aperto: pulsante «Roll Athletics +10» e campo «Target\'s DC», nessun esito prima del tiro', () => {
        const html = chips('grab', undefined, undefined);
        expect(html).toContain('Roll Athletics +10');
        expect(html).toContain('Target&#x27;s DC');
        expect(html).toContain('type="number"');
        expect(html).not.toContain('gm-maneuver-result');
    });

    it('totale 22 contro CD 18: «Success: Grabbed»', () => {
        const html = chips('grab', fakeRoll(22, 12), '18');
        expect(html).toContain('Total 22 · Success: Grabbed');
        expect(html).toContain('is-success');
    });

    it('totale 30 contro CD 18: «Critical success: Restrained»', () => {
        const html = chips('grab', fakeRoll(30, 16), '18');
        expect(html).toContain('Total 30 · Critical success: Restrained');
    });

    it('fallimento: nessuna condizione, con la frase sulla presa; Sgambettare riuscito = Prono', () => {
        expect(chips('grab', fakeRoll(15, 8), '18')).toContain('Failure: no grab');
        expect(chips('knockdown', fakeRoll(20, 10), '18')).toContain('Success: Prone');
        expect(chips('knockdown', fakeRoll(31, 17), '18')).toContain('Critical success: Prone · plus 1d6 bludgeoning damage');
        expect(chips('push', fakeRoll(22, 12), '18')).toContain('Success: pushed 5 feet');
    });

    it('un 20 naturale alza il grado: totale 22 contro CD 18 con 20 naturale = successo critico', () => {
        expect(chips('grab', fakeRoll(22, 20), '18')).toContain('Critical success: Restrained');
    });

    it('senza CD inserita: solo tiro e totale, nessun esito', () => {
        const html = chips('grab', fakeRoll(22, 12), '');
        expect(html).toContain('Total 22');
        expect(html).not.toContain('Success');
        expect(html).not.toContain('Grabbed');
    });

    it('dadi 3D ancora in volo: «…» al posto di totale ed esito', () => {
        const html = chips('grab', fakeRoll(22, 12, false), '18');
        expect(html).toContain('gm-maneuver-result');
        expect(html).toContain('>…<');
        expect(html).not.toContain('Grabbed');
    });

    it('senza Atletica nello statblock il pulsante è spento', () => {
        const html = chips('grab', undefined, undefined, null);
        expect(html).toContain('disabled=""');
        expect(html).toContain('Athletics isn&#x27;t listed');
    });

    it('italiano: «Successo: Afferrato», «Tira Atletica» e «CD del bersaglio»', () => {
        currentLanguage = 'it';
        realText = Object.fromEntries(Object.entries(itDict).filter(([key]) => key.startsWith('gm.glossary.') || key.startsWith('gm.maneuver.') || key.startsWith('gmCheat.combat.degree.')));
        const html = chips('grab', fakeRoll(22, 12), '18');
        expect(html).toContain('Tira Atletica +10');
        expect(html).toContain('CD del bersaglio');
        expect(html).toContain('Totale 22 · Successo: Afferrato');
    });

    it('il bonus del pulsante è l\'Atletica aggiustata: spaventato 2 con l\'interruttore acceso, +9 diventa +7; spento resta +9', () => {
        const grabber = { ...createGMMonster(), id: 'test-l17-8', name: 'Test Grabber', skills: 'Athletics +9',
            attacks: [{ name: 'Jaws', bonus: 20, damage: '2d8+9 piercing plus improved grab', traits: '' }] };
        const frightened = [{ id: 'frightened', value: 2 }];
        const on = renderToStaticMarkup(<GMMonsterStatBlock monster={grabber} conditions={frightened} initialGlossaryOpen="improved-grab" />);
        expect(on).toContain('Roll Athletics +7');
        const off = renderToStaticMarkup(<GMMonsterStatBlock monster={grabber} conditions={frightened} initialIgnoreConditions initialGlossaryOpen="improved-grab" />);
        expect(off).toContain('Roll Athletics +9');
    });
});

describe('GMMonsterStatBlock - revisione L17-8', () => {
    beforeEach(() => {
        currentLanguage = 'en';
        realText = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('gm.glossary.') || key.startsWith('gm.maneuver.') || key.startsWith('gmCheat.combat.degree.')));
    });
    afterEach(() => { realText = {}; currentLanguage = 'en'; });

    const fakeRoll = (total: number, natural: number) =>
        ({ id: 'r1', formula: '1d20+10', total, rolls: [{ sides: 20, results: [natural], total: natural }], landed: true } as unknown as DiceRoll);
    const chipsFor = (effect: 'grab' | 'knockdown' | 'push' | 'pull', roll: DiceRoll | undefined, initialDc: string, token?: string) =>
        renderToStaticMarkup(<GlossaryChips escapeDc={24} initialOpen={effect}
            items={[{ entry: getGlossaryEntry(effect)!, label: effect, token }]}
            maneuver={{ bonus: 10, rollFor: () => roll, onRoll: () => undefined, initialDc }} />);

    it('Pull: il fallimento critico dice che il bersaglio può spostare il mostro', () => {
        expect(chipsFor('pull', fakeRoll(5, 3), '18')).toContain('Critical failure: the target can move the monster up to 5 feet, as if it had Repositioned it');
    });

    it('«push 10 feet»: la distanza del Colpo con un successo, in piedi in inglese e in metri in italiano; il critico resta il generico', () => {
        expect(chipsFor('push', fakeRoll(22, 12), '18', 'push 10 feet')).toContain('Success: pushed 10 feet, the distance listed on the Strike');
        expect(chipsFor('push', fakeRoll(22, 12), '18', 'push')).toContain('Success: pushed 5 feet');
        expect(chipsFor('push', fakeRoll(30, 16), '18', 'push 10 feet')).toContain('pushed up to 10 feet');
        currentLanguage = 'it';
        realText = Object.fromEntries(Object.entries(itDict).filter(([key]) => key.startsWith('gm.glossary.') || key.startsWith('gm.maneuver.') || key.startsWith('gmCheat.combat.degree.')));
        const it = chipsFor('push', fakeRoll(22, 12), '18', 'push 10 feet');
        expect(it).toContain('spinto di 3 m, la distanza scritta sul Colpo');
        expect(it).not.toMatch(/\bfeet\b/);
        expect(it).toContain('Avanzare dietro di lui');
        expect(it).not.toContain('con un Passo');
    });

    it('1 naturale abbassa il grado: totale 22 contro CD 18 con 1 naturale = fallimento', () => {
        const html = chipsFor('grab', fakeRoll(22, 1), '18');
        expect(html).toContain('Failure: no grab');
        expect(html).not.toContain('Grabbed');
    });

    it('CD scritta ma non valida: campo aria-invalid, avviso e nessun esito, solo il totale', () => {
        for (const bad of ['0', '100', '-3', '1.5']) {
            const html = chipsFor('grab', fakeRoll(22, 12), bad);
            expect(html, bad).toContain('aria-invalid="true"');
            expect(html, bad).toContain('Invalid DC: enter a number from 1 to 99');
            expect(html, bad).toContain('Total 22');
            expect(html, bad).not.toContain('Success');
        }
        const ok = chipsFor('grab', fakeRoll(22, 12), '18');
        expect(ok).not.toContain('aria-invalid');
        expect(ok).not.toContain('Invalid DC');
        expect(chipsFor('grab', fakeRoll(22, 12), '')).not.toContain('Invalid DC');
    });

    it('la CD è una per effetto: quella di Afferrare non compare su Sgambettare', () => {
        const html = renderToStaticMarkup(<GlossaryChips escapeDc={24} initialOpen="knockdown"
            items={[{ entry: getGlossaryEntry('grab')!, label: 'grab' }, { entry: getGlossaryEntry('knockdown')!, label: 'knockdown' }]}
            maneuver={{ bonus: 10, rollFor: () => fakeRoll(22, 12), onRoll: () => undefined, initialDc: '18' }} />);
        // initialDc vale per il riquadro aperto (knockdown); quella di grab sarebbe vuota
        expect(html).toContain('Success: Prone');
        const other = renderToStaticMarkup(<GlossaryChips escapeDc={24} initialOpen="grab"
            items={[{ entry: getGlossaryEntry('grab')!, label: 'grab' }, { entry: getGlossaryEntry('knockdown')!, label: 'knockdown' }]}
            maneuver={{ bonus: 10, rollFor: () => fakeRoll(22, 12), onRoll: () => undefined }} />);
        expect(other).toContain('Total 22');
        expect(other).not.toContain('Success');
    });
});

describe('maneuverControls (percorso del clic su «Tira Atletica»)', () => {
    const base = { attackIndex: 2, attackName: 'Jaws', rolls: {} as Record<string, DiceRoll>, athleticsLabel: 'Athletics' };
    const athletics = { bonus: 7, title: 'Frightened 2: -2', noteText: ' (Frightened 2: -2)', note: [{ s: ' (Frightened 2: -2)' }] };

    it('tira 1d20 + Atletica aggiustata, senza penalità per attacchi multipli, con chiave per Colpo e manovra', () => {
        const roll = vi.fn();
        const controls = maneuverControls({ ...base, athletics, roll, language: 'en' });
        expect(controls.bonus).toBe(7);
        controls.onRoll(getGlossaryEntry('improved-grab')!);
        expect(roll).toHaveBeenCalledTimes(1);
        const [key, formula, label, parts] = roll.mock.calls[0];
        expect(key).toBe('maneuver-2-improved-grab');
        expect(formula).toBe('1d20+7');
        expect(label).toBe('Jaws - Athletics (Improved Grab) (Frightened 2: -2)');
        // Il nome della manovra è bilingue nel registro: chi legge in italiano vede il termine dell'app
        expect(parts).toContainEqual({ en: 'Improved Grab', it: 'Afferrare Migliorato' });
        expect(parts).toContainEqual({ k: 'gm.maneuver.athletics' });
    });

    it('bonus negativo scritto con il segno meno; etichetta nella lingua dello statblock', () => {
        const roll = vi.fn();
        maneuverControls({ ...base, athletics: { ...athletics, bonus: -1, noteText: '', note: [] }, roll, language: 'it', athleticsLabel: 'Atletica' }).onRoll(getGlossaryEntry('knockdown')!);
        expect(roll.mock.calls[0][1]).toBe('1d20-1');
        expect(roll.mock.calls[0][2]).toBe('Jaws - Atletica (Sgambettare)');
    });

    it('senza Atletica nello statblock: bonus null e nessun tiro', () => {
        const roll = vi.fn();
        const controls = maneuverControls({ ...base, athletics: null, roll, language: 'en' });
        expect(controls.bonus).toBeNull();
        controls.onRoll(getGlossaryEntry('grab')!);
        expect(roll).not.toHaveBeenCalled();
    });

    it('l\'ultimo tiro è quello della stessa manovra dello stesso Colpo', () => {
        const mine = { id: 'x' } as DiceRoll;
        const controls = maneuverControls({ ...base, athletics, rolls: { 'maneuver-2-grab': mine, 'maneuver-1-grab': { id: 'y' } as DiceRoll }, roll: vi.fn(), language: 'en' });
        expect(controls.rollFor('grab')).toBe(mine);
        expect(controls.rollFor('knockdown')).toBeUndefined();
    });
});

describe('GMMonsterStatBlock - nomi italiani di Colpi e capacità (evocazioni)', () => {
    beforeEach(() => { currentLanguage = 'it'; realText = Object.fromEntries(Object.entries(itDict).filter(([key]) => key.startsWith('gm.glossary.'))); });
    afterEach(() => { realText = {}; currentLanguage = 'en'; });

    const monster = {
        ...createGMMonster(), id: 'test-evoc-it', name: 'Test Wolf', skills: 'Athletics +9',
        attacks: [{ name: 'Jaws', nameIt: 'Fauci', bonus: 9, damage: '1d8+3 piercing plus Grab', traits: '' }],
        actions: [
            { name: 'Pack Attack', nameIt: 'Attacco in Branco', cost: 'free' as const, text: 'extra damage' },
            { name: 'Grab', nameIt: 'Afferrare', cost: 'free' as const, text: 'grab text' },
        ],
    };

    it('in italiano mostra «Attacco in Branco» e non «Pack Attack»; il Colpo si chiama «Fauci»', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('Attacco in Branco');
        expect(html).not.toContain('Pack Attack');
        expect(html).toContain('Fauci');
        expect(html).not.toContain('>Jaws<');
    });

    it('in inglese i nomi restano quelli inglesi anche con nameIt presente', () => {
        currentLanguage = 'en';
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('Pack Attack');
        expect(html).not.toContain('Attacco in Branco');
        expect(html).toContain('Jaws');
    });

    it('un\'azione con nameIt (Grab → Afferrare) è ancora riconosciuta dal glossario: chip con il nome italiano', () => {
        const html = renderToStaticMarkup(<GMMonsterStatBlock monster={monster} />);
        expect(html).toContain('class="gm-glossary-chip"');
        expect(html).toContain('>Afferrare</button>');
    });

    it('maneuverControls con attackNameParts: il registro porta {en:"Jaws", it:"Fauci"}', () => {
        const roll = vi.fn();
        const athletics = { bonus: 7, title: '', noteText: '', note: [] };
        maneuverControls({
            attackIndex: 0, attackName: 'Fauci', attackNameParts: [{ en: 'Jaws', it: 'Fauci' }], athletics, rolls: {}, roll, language: 'it', athleticsLabel: 'Atletica',
        }).onRoll(getGlossaryEntry('grab')!);
        const [, , label, parts] = roll.mock.calls[0];
        expect(label).toBe('Fauci - Atletica (Afferrare)');
        expect(parts[0]).toEqual({ en: 'Jaws', it: 'Fauci' });
    });
});
