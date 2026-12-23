import { describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import {
    abilityNameIt, actionTextIt, creatureNameIt, creatureNameMatches, localizedCreatureName, localizeMonsterForDisplay, localizeArchiveFastHealing, strikeNameIt,
} from './summonLocalization';
// B25 superata (creature L0a): a schermo l'Archivio usa `localizeMonsterForDisplay`; questa resta la forma dei nomi del registro dei tiri
import { localizeArchiveAbilities } from './summonLocalization';
import { reloadSummonTexts, setSummonTextBatches } from './summonTexts';

async function monsterOf(id: string) {
    const creature = await loadCreature(id);
    return foundryCreatureToGMMonster(creature!, { id: `db:${id}` });
}

describe('nomi italiani delle creature evocate', () => {
    it('Giant Rat e Wolf hanno il nome italiano', () => {
        expect(creatureNameIt('Giant Rat')).toBe('Ratto Gigante');
        expect(creatureNameIt('Wolf')).toBe('Lupo');
    });

    it('i draghi si compongono da tipo e qualificatori, i tag di fonte restano', () => {
        expect(creatureNameIt('Black Dragon (Adult)')).toBe('Drago Nero (Adulto)');
        expect(creatureNameIt('Copper Dragon (Young, Spellcaster)')).toBe('Drago di Rame (Giovane, Incantatore)');
        expect(creatureNameIt('Giant Rat (BB)')).toBe('Ratto Gigante (BB)');
        expect(creatureNameIt('Wolf (BB)')).toBe('Lupo (BB)');
    });

    it('senza traduzione resta il nome inglese (nomi propri di Golarion compresi)', () => {
        expect(creatureNameIt('Abrikandilu')).toBe('Abrikandilu');
        expect(creatureNameIt('Unknown Dragon (Adult)')).toBe('Unknown Dragon (Adult)');
    });

    it('Alce (grifone senz\'ali), vampiri e Zrukbat: nome italiano non ambiguo, in inglese nessun nome italiano', () => {
        expect(creatureNameIt('Alce')).toBe('Grifone Senz\'Ali (Alce)');
        expect(creatureNameIt('Moose')).toBe('Alce');
        expect(creatureNameIt('Vampire Servant')).toBe('Servitore Vampiro');
        expect(creatureNameIt('Vampire Servitor')).toBe('Servo Vampiro');
        expect(creatureNameIt('Evasive Vampire Count')).toBe('Conte Vampiro Evasivo');
        expect(creatureNameIt('Zrukbat')).toBe('Zrukbat');
        expect(localizedCreatureName('Alce', 'it')).toBe('Grifone Senz\'Ali (Alce)');
        for (const name of ['Alce', 'Vampire Servant', 'Vampire Servitor', 'Evasive Vampire Count', 'Zrukbat']) {
            expect(localizedCreatureName(name, 'en')).toBe(name);
        }
    });

    it('la lingua en lascia il nome invariato, it lo traduce', () => {
        expect(localizedCreatureName('Giant Rat', 'en')).toBe('Giant Rat');
        expect(localizedCreatureName('Giant Rat', 'it')).toBe('Ratto Gigante');
    });

    it('la ricerca trova il nome inglese e quello italiano', () => {
        expect(creatureNameMatches('Giant Rat', 'rat')).toBe(true);
        expect(creatureNameMatches('Giant Rat', 'ratto')).toBe(true);
        expect(creatureNameMatches('Giant Rat', 'lupo')).toBe(false);
        expect(creatureNameMatches('Giant Rat', '  ')).toBe(true);
    });
});

describe('nomi italiani dei Colpi', () => {
    it('le parti del corpo usano la tabella, le armi il nome di equipment.it.json', () => {
        expect(strikeNameIt('Jaws')).toBe('Fauci');
        expect(strikeNameIt('Claw')).toBe('Artiglio');
        expect(strikeNameIt('Shortsword')).toBe('Spada Corta');
        expect(strikeNameIt('Dagger')).toBe('Pugnale');
    });

    it('un Colpo sconosciuto resta in inglese', () => {
        expect(strikeNameIt('Hurled Debris Nonexistent')).toBe('Hurled Debris Nonexistent');
    });
});

describe('statblock di visualizzazione', () => {
    it('in italiano ha il nome e i Colpi tradotti; la creatura salvata non cambia', async () => {
        const rat = await monsterOf('giant-rat');
        const view = localizeMonsterForDisplay(rat, 'it');
        expect(view.nameIt).toBe('Ratto Gigante');
        expect(rat.attacks.map(a => a.name)).toContain('Jaws');
        // il nome inglese resta la chiave (glossario, ricariche, manovre); quello italiano e' in nameIt
        expect(view.attacks.map(a => a.name)).toContain('Jaws');
        expect(view.attacks.map(a => a.nameIt)).toContain('Fauci');
        // l'originale non e' stato modificato
        expect(rat.nameIt).toBe('');
        expect(rat.attacks.map(a => a.name)).toContain('Jaws');
    });

    // QA n244: i due attacchi di Zovi restavano «Battle-Grapple Innovation» mentre la capacità omonima era tradotta
    it('un Colpo che nessuna tabella conosce prende il nome italiano della capacità omonima della stessa creatura', async () => {
        await reloadSummonTexts();
        const zovi = await monsterOf('zovi');
        const view = localizeMonsterForDisplay(zovi, 'it');
        const strikes = view.attacks.filter(a => a.name === 'Battle-Grapple Innovation');
        expect(strikes).toHaveLength(2);
        const ability = view.actions.find(a => a.name === 'Battle-Grapple Innovation')!;
        expect(ability.nameIt).toBe('Innovazione del Rampino da Battaglia');
        expect(strikes.map(a => a.nameIt)).toEqual([ability.nameIt, ability.nameIt]);
        // da sola la tabella dei Colpi non lo conosce: il nome viene dalla capacità della creatura, non da una regola per tutti
        expect(strikeNameIt('Battle-Grapple Innovation')).toBe('Battle-Grapple Innovation');
        // senza la capacità omonima il Colpo resta com'è; un nome scritto dal GM vince
        const alone = { ...zovi, actions: zovi.actions.filter(a => a.name !== 'Battle-Grapple Innovation') };
        expect(localizeMonsterForDisplay(alone, 'it').attacks.find(a => a.name === 'Battle-Grapple Innovation')!.nameIt).toBe('Battle-Grapple Innovation');
        const named = { ...zovi, actions: zovi.actions.map(a => (a.name === 'Battle-Grapple Innovation' ? { ...a, nameIt: 'Rampino di Zovi' } : a)) };
        expect(localizeMonsterForDisplay(named, 'it').attacks.find(a => a.name === 'Battle-Grapple Innovation')!.nameIt).toBe('Rampino di Zovi');
        // i Colpi che le tabelle conoscono non cambiano (Fauci del Ratto Gigante sopra)
    });

    // QA n245: la fonte inglese di Battle-Grapple Innovation nomina «Whirling Flurry», ma la capacità di Zovi è Shrieking Flurry
    it('il testo italiano di Battle-Grapple Innovation nomina la capacità vera, Raffica Stridente', async () => {
        await reloadSummonTexts();
        const zovi = await monsterOf('zovi');
        const action = zovi.actions.find(a => a.name === 'Battle-Grapple Innovation')!;
        expect(action.text).toContain('Whirling Flurry');
        expect(zovi.actions.map(a => a.name)).toContain('Shrieking Flurry');
        const textIt = actionTextIt({ name: action.name, text: action.text });
        expect(textIt).toContain('Raffica Stridente');
        expect(textIt).not.toContain('Vorticante');
    });

    // QA n245: il Colpo «Plated Fist» del Titano restava in inglese; la voce è nella tabella dei Colpi, per ogni creatura
    it('Plated Fist è «Pugno Corazzato» nella tabella dei Colpi e nello statblock del Titano', async () => {
        expect(strikeNameIt('Plated Fist')).toBe('Pugno Corazzato');
        const juggernaut = await monsterOf('juggernaut');
        expect(creatureNameIt(juggernaut.name)).toBe('Titano');
        const view = localizeMonsterForDisplay(juggernaut, 'it');
        expect(view.attacks.find(a => a.name === 'Plated Fist')!.nameIt).toBe('Pugno Corazzato');
    });

    // QA n246: il Colpo «Harpoon Hook» del Pescatore di Nebbia restava in inglese; la voce è nella tabella dei Colpi, come Plated Fist
    it('Harpoon Hook è «Gancio ad Arpione» nella tabella dei Colpi e nello statblock del Pescatore di Nebbia', async () => {
        expect(strikeNameIt('Harpoon Hook')).toBe('Gancio ad Arpione');
        const fogfisher = await monsterOf('fogfisher');
        expect(creatureNameIt(fogfisher.name)).toBe('Pescatore di Nebbia');
        const view = localizeMonsterForDisplay(fogfisher, 'it');
        expect(view.attacks.find(a => a.name === 'Harpoon Hook')!.nameIt).toBe('Gancio ad Arpione');
    });

    it('in inglese e\' lo stesso oggetto', async () => {
        const wolf = await monsterOf('wolf');
        expect(localizeMonsterForDisplay(wolf, 'en')).toBe(wolf);
        expect(localizeMonsterForDisplay(wolf, 'it').nameIt).toBe('Lupo');
    });
});

describe('testi delle azioni degli animali evocati (SF2 B03)', () => {
    it('Lupo: Pack Attack e Knockdown hanno il testo in italiano, l\'originale resta inglese', async () => {
        const wolf = await monsterOf('wolf');
        const view = localizeMonsterForDisplay(wolf, 'it');
        const pack = view.actions.find(a => a.name === 'Pack Attack')!;
        expect(pack.textIt).toBe('I Colpi della creatura infliggono 1d4 danni extra alle creature entro portata di almeno due suoi alleati.');
        expect(pack.textIt).not.toMatch(/wolf|Strikes|extra damage/i);
        const knock = view.actions.find(a => a.name === 'Knockdown')!;
        expect(knock.textIt).toBe('Sgambettare');
        // la creatura salvata e la vista inglese non cambiano
        expect(wolf.actions.find(a => a.name === 'Pack Attack')!.text).toMatch(/^The wolf's Strikes/);
        expect(wolf.actions.every(a => a.textIt === undefined)).toBe(true);
        expect(localizeMonsterForDisplay(wolf, 'en')).toBe(wolf);
    });

    it('famiglie degli altri animali: Pack Attack di precisione, Constrict, nome-solo', () => {
        expect(actionTextIt({ name: 'Pack Attack', text: "The dire cinder wolf's Strikes deal 1d4 extra precision damage to creatures within reach of at least two of the wolf's allies." }))
            .toBe('I Colpi della creatura infliggono 1d4 danni extra di precisione alle creature entro portata di almeno due suoi alleati.');
        expect(actionTextIt({ name: 'Pack Attack', text: "The floolf's attack deals 1d8 extra damage to creatures within the reach of at least two of floolf's allies." }))
            .toBe('I Colpi della creatura infliggono 1d8 danni extra alle creature entro portata di almeno due suoi alleati.');
        expect(actionTextIt({ name: 'Constrict', text: '1d6 bludgeoning damage, basic fortitude save DC 18 Constrict' })).toBe('1d6 contundente, tiro salvezza base su Tempra CD 18');
        expect(actionTextIt({ name: 'Constrict', text: '2d8 piercing, basic fortitude save DC 21 Constrict' })).toBe('2d8 perforante, tiro salvezza base su Tempra CD 21');
        expect(actionTextIt({ name: 'Grab', text: 'Grab' })).toBe(abilityNameIt('Grab'));
        // fuori dalle famiglie: nessuna frase inventata
        expect(actionTextIt({ name: 'Trample', text: 'Large or smaller, hoof, DC 20' })).toBeUndefined();
        expect(actionTextIt({ name: 'X', text: '' })).toBeUndefined();
    });
});

/**
 * Nomi pre-Remaster tenuti in tabella solo per i veleni che li portano nel nome («Azure Worm Venom», regola D3 di N2, report creature-n3.md):
 * non sono creature dell'archivio e possono avere lo stesso nome italiano del nome Remaster (Azure Worm = Benthic Worm = Verme Bentonico).
 */
const PRE_REMASTER_VENOM_NAMES: Readonly<Record<string, string>> = { 'Azure Worm': 'Benthic Worm', 'Pit Fiend': 'Nessari', 'Mix Couatl': 'Mix Coatl' };

describe('tabella dei nomi: coerenza con l\'archivio', () => {
    it('ogni nome della tabella e ogni tipo di drago corrispondono a creature dell\'archivio (niente refusi)', async () => {
        const { getCreatureIndex } = await import('../data/creatureIndex');
        const { default: data } = await import('../data/i18n/creatures-summon.json');
        const entries = await getCreatureIndex();
        const bases = new Set(entries.map(e => e.name.replace(/(\s*\([^()]*\))+$/, '').trim()));
        const missingNames = Object.keys(data.names).filter(name => !bases.has(name) && !(name in PRE_REMASTER_VENOM_NAMES));
        // la lista delle eccezioni resta chiusa: ogni voce e' davvero fuori dall'archivio e il nome Remaster a cui rimanda c'e'
        expect(Object.keys(PRE_REMASTER_VENOM_NAMES).filter(name => bases.has(name))).toEqual([]);
        expect(Object.values(PRE_REMASTER_VENOM_NAMES).filter(name => !bases.has(name))).toEqual([]);
        const missingDragons = Object.keys(data.dragonKinds).filter(kind => !bases.has(`${kind} Dragon`));
        expect(missingNames).toEqual([]);
        // «Horned Dragon» esiste solo come Juvenile: non e' nella tabella dei tipi
        expect(missingDragons).toEqual([]);
    }, 60_000);
});

describe('tabella dei nomi: nomi che non si confondono', () => {
    it('due creature diverse non hanno lo stesso nome italiano', async () => {
        const { default: data } = await import('../data/i18n/creatures-summon.json');
        const byIt = new Map<string, string[]>();
        for (const [en, it] of Object.entries(data.names)) {
            if (en in PRE_REMASTER_VENOM_NAMES) {
                const remaster = PRE_REMASTER_VENOM_NAMES[en];
                if ((data.names as Record<string, string>)[remaster] !== undefined) expect(it, `${en} = ${remaster}`).toBe((data.names as Record<string, string>)[remaster]);
                continue;
            }
            byIt.set(it, [...(byIt.get(it) ?? []), en]);
        }
        const duplicates = [...byIt.entries()].filter(([, en]) => en.length > 1);
        expect(duplicates).toEqual([]);
    });
});

describe('nomi italiani delle capacità', () => {
    it('tabella, regole per famiglie e nomi già tradotti', () => {
        expect(abilityNameIt('Pack Attack')).toBe('Attacco in Branco');
        expect(abilityNameIt('Draconic Momentum')).toBe('Slancio Draconico');
        expect(abilityNameIt('+2 Status to All Saves vs. Primal')).toBe('+2 di status a tutti i tiri salvezza contro la magia primeva');
        expect(abilityNameIt('Telepathy 100 feet')).toBe('Telepatia 30 m');
        expect(abilityNameIt('Tremorsense (Imprecise) 30 feet')).toBe('Percezione Tellurica (impreciso) 9 m');
        expect(abilityNameIt('Giant Viper Venom')).toBe('Veleno di Vipera Gigante');
        expect(abilityNameIt('Construct Armor (Hardness 5)')).toBe('Armatura del Costrutto (Durezza 5)');
        expect(abilityNameIt('Regeneration 2 (Deactivated by Acid or Fire)')).toBe('Rigenerazione 2 (Disattivata da acido o fuoco)');
        expect(abilityNameIt('Nome Inesistente Di Golarion')).toBe('Nome Inesistente Di Golarion');
    });

    it('Guarigione Rapida con condizione, Telepatia a distanza e sensi nuovi', () => {
        expect(abilityNameIt('Fast Healing 2 (While Touching Metal)')).toBe('Guarigione Rapida 2 (mentre tocca il metallo)');
        expect(abilityNameIt('Fast Healing 5')).toBe('Guarigione Rapida 5');
        // L12 lotto 3a: «In Shadow» (anche per regola, non solo per voce esatta) e Oltretomba con articolo
        expect(abilityNameIt('Fast Healing 2 (In Shadow)')).toBe("Guarigione Rapida 2 (all'ombra)");
        expect(abilityNameIt('Fast Healing 3 (In Shadow)')).toBe("Guarigione Rapida 3 (all'ombra)");
        expect(abilityNameIt('Fast Healing 3 (in Shadow)')).toBe("Guarigione Rapida 3 (all'ombra)");
        expect(creatureNameIt('Netherworld Vampire Bat Swarm')).toBe("Sciame di Pipistrelli Vampiri dell'Oltretomba");
        expect(creatureNameIt('Netherworld Sprigjack')).toBe("Sprigjack dell'Oltretomba");
        expect(abilityNameIt('Fast Healing 2 (Condizione Ignota)')).toBe('Fast Healing 2 (Condizione Ignota)');
        expect(abilityNameIt('Telepathy (100 feet)')).toBe('Telepatia (30 m)');
        expect(abilityNameIt('Metal Sense (Imprecise) 60 feet')).toBe('Percezione dei Metalli (impreciso) 18 m');
        expect(abilityNameIt('Blood Scent')).toBe('Fiuto del Sangue');
    });

    it('Rigenerazione: elenchi con virgole, breaker sconosciuto resta inglese', () => {
        expect(abilityNameIt('Regeneration 15 (Deactivated by Acid, Cold, or Fire)')).toBe('Rigenerazione 15 (Disattivata da acido, freddo o fuoco)');
        expect(abilityNameIt('Regeneration 10 (Deactivated by Cold or Unholy)')).toBe('Rigenerazione 10 (Disattivata da freddo o sacrilego)');
        expect(abilityNameIt('Regeneration 10 (Deactivated by Fire or Gelato)')).toBe('Regeneration 10 (Deactivated by Fire or Gelato)');
    });

    it('Telepatia con Feet maiuscolo o solo contatto, Spingere o Tirare', () => {
        expect(abilityNameIt('Telepathy (100 Feet)')).toBe('Telepatia (30 m)');
        expect(abilityNameIt('Telepathy (Touch Only)')).toBe('Telepatia (solo contatto)');
        expect(abilityNameIt('Push or Pull 10 feet')).toBe('Spingere o Tirare 3 m');
    });

    it('Spingere (anche Migliorato) e Armatura del Costrutto senza Durezza', () => {
        expect(abilityNameIt('Push 10 feet')).toBe('Spingere 3 m');
        expect(abilityNameIt('Improved Push (20 feet)')).toBe('Spingere Migliorato 6 m');
        expect(abilityNameIt('Construct Armor')).toBe('Armatura del Costrutto');
    });

    it('ritocchi dei nomi: stato, Tocco Spettrale, veleni senza articolo, Vex e Worry distinti', () => {
        expect(abilityNameIt('+2 Status to Fortitude Saves vs. Grapple, Reposition, or Shove')).toContain('+2 di status');
        expect(abilityNameIt('Ghost Touch')).toBe('Tocco Spettrale');
        expect(abilityNameIt('Slow')).toBe('Rallentato');
        expect(abilityNameIt('Wasp Venom')).toBe('Veleno di Vespa');
        expect(abilityNameIt('Vex')).not.toBe(abilityNameIt('Worry'));
    });
});

// B25: l'Archivio creature del GM mostrava «Fast Healing 2 (In Shadow)» e «PF: fast healing 2 (in shadow)» in inglese
describe('Archivio GM: Guarigione Rapida in italiano', () => {
    it('Lesser Shadow Scamp: capacità e riga PF tradotte con la tabella delle evocazioni, il resto resta com\'è', async () => {
        const monster = await monsterOf('lesser-shadow-scamp');
        const it = localizeArchiveFastHealing(monster, 'it');
        const fast = it.actions.find(a => /^Fast Healing/i.test(a.name));
        expect(fast?.nameIt).toBe("Guarigione Rapida 2 (all'ombra)");
        expect(fast?.name).toBe(monster.actions.find(a => /^Fast Healing/i.test(a.name))!.name);
        expect(it.hpNote).toContain("Guarigione Rapida 2 (all'ombra)");
        expect(it.hpNote).not.toMatch(/fast healing/i);
        expect(it.name).toBe(monster.name);
        expect(localizeArchiveFastHealing(monster, 'en')).toBe(monster);
    });
    it('nota PF con più voci: solo la Guarigione Rapida cambia; condizione ignota resta in inglese', () => {
        const base = { actions: [], hpNote: 'fast healing 5; thresholds 10' } as unknown as Parameters<typeof localizeArchiveFastHealing>[0];
        expect(localizeArchiveFastHealing(base, 'it').hpNote).toBe('Guarigione Rapida 5; thresholds 10');
        const odd = { actions: [], hpNote: 'fast healing 5 (while on Mars)' } as unknown as Parameters<typeof localizeArchiveFastHealing>[0];
        expect(localizeArchiveFastHealing(odd, 'it').hpNote).toBe('fast healing 5 (while on Mars)');
    });
});

describe('Archivio creature del GM: capacità tradotte voce per voce (lotto C2)', () => {
    const monster = {
        actions: [
            { name: 'Zzz Test Ability', text: 'Zzz test text with 2d6 damage.' },
            { name: 'Zzz Untranslated', text: 'Zzz nothing known.' },
            { name: 'Fast Healing 2 (In Shadow)', text: '' },
        ],
    } as unknown as Parameters<typeof localizeArchiveAbilities>[0];

    it('traduce nome e testo dove la tabella li ha, lascia in inglese il resto, in inglese non cambia nulla', async () => {
        setSummonTextBatches([{
            lotto: 1,
            names: { 'Zzz Test Ability': 'Capacità di Prova' },
            entries: [{ name: 'Zzz Test Ability', creatures: [], en: 'Zzz test text with 2d6 damage.', it: 'Testo di prova con 2d6 danni.' }],
        }]);
        try {
            const it = localizeArchiveAbilities(monster, 'it');
            expect(it.actions[0]).toMatchObject({ name: 'Zzz Test Ability', nameIt: 'Capacità di Prova', textIt: 'Testo di prova con 2d6 danni.' });
            expect(it.actions[1].nameIt).toBeUndefined();
            expect(it.actions[1].textIt).toBeUndefined();
            expect(it.actions[2].nameIt).toBe("Guarigione Rapida 2 (all'ombra)");
            expect(localizeArchiveAbilities(monster, 'en')).toBe(monster);
        } finally {
            // ripristina i lotti veri (non una tabella vuota): con isolate:false lo stato resta agli altri file del worker
            await reloadSummonTexts();
        }
    });
});
