import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Character } from '../types';
import { planMultipliedRoll } from './diceFormula';
import { activationDamageFormula, activationDamageText, checkRoller, collectActiveItemActivations, damagesForActions, isDisplayableActivation, parseItemActivations } from './itemActivations';

// Oggetti reali: la description raw dei JSON Foundry (non quella semplificata del loader)
const dir = join(process.cwd(), 'src/data/pf2e/equipment');
/** Tutti i file JSON dell'equipaggiamento, sottocartelle comprese (come il loader) */
const allFiles = (base: string): string[] => readdirSync(base, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? allFiles(join(base, e.name)) : e.name.endsWith('.json') && !e.name.startsWith('_') ? [join(base, e.name)] : []);
const files = allFiles(dir);
const raw = (slug: string): string => {
    const file = files.find(f => f.split(/[\\/]/).pop() === `${slug}.json`);
    return JSON.parse(readFileSync(file!, 'utf8')).system.description.value as string;
};
// Le descrizioni italiane stanno in due file (oggetti generici e armi/armature/scudi)
const rawIt = (id: string): string | undefined => ['equipment.it.json', 'equipment-combat.it.json']
    .map(f => (JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n', f), 'utf8')) as { descriptions: Record<string, string> }).descriptions[id])
    .find(Boolean);
const acts = (slug: string) => parseItemActivations(raw(slug));

describe('parseItemActivations: oggetti reali', () => {
    it('Mantis Plate: 2 azioni, Colpo, +6d6 perforante con Riflessi CD 30 base', () => {
        const [a] = acts('mantis-plate');
        expect(a.name).toBe('Mandible Vambraces');
        expect(a.cost).toBe('2');
        expect(a.traits).toEqual(['concentrate', 'manipulate']);
        expect(a.requiresStrike).toBe(true);
        expect(a.damages.map(activationDamageText)).toEqual(['6d6 piercing']);
        expect(a.checks).toEqual([{ type: 'reflex', dc: 30, basic: true }]);
        expect(a.effectHtml).not.toContain('Craft Requirements');
        expect(a.effectHtml).toContain('Make a melee Strike');
    });

    it('Cloak of Elvenkind: senza nome, 2 azioni, frequenza una volta al giorno, tratto interact', () => {
        const [a] = acts('cloak-of-elvenkind');
        expect(acts('cloak-of-elvenkind')).toHaveLength(1);
        expect(a.name).toBeUndefined();
        expect(a.cost).toBe('2');
        expect(a.traits).toEqual(['interact']);
        expect(a.frequency).toBe('once per day');
        expect(a.damages).toEqual([]);
        expect(a.requiresStrike).toBe(false);
    });

    it('Ring of the Ram: «A or more», danni per numero di azioni, Tempra CD 22', () => {
        const [a] = acts('ring-of-the-ram');
        expect(a.cost).toBe('variable');
        expect(a.orMore).toBe(true);
        expect(a.frequency).toBe('once per minute');
        expect(a.damages.map(d => [d.forActions, activationDamageText(d)])).toEqual([['1', '2d6 force'], ['2', '4d6 force'], ['3', '6d6 force']]);
        expect(damagesForActions(a, '2').map(activationDamageText)).toEqual(['4d6 force']);
        expect(a.checks[0]).toEqual({ type: 'fortitude', dc: 22, basic: false });
    });

    it('chi tira la prova: i tiri salvezza il bersaglio (info per il GM), le altre prove chi usa l\'oggetto', () => {
        expect(acts('mantis-plate')[0].checks.map(checkRoller)).toEqual(['target']); // Riflessi base CD 30
        expect(checkRoller({ type: 'fortitude' })).toBe('target');
        expect(checkRoller({ type: 'will' })).toBe('target');
        expect(checkRoller({ type: 'flat' })).toBe('bearer');
        expect(checkRoller({ type: 'athletics' })).toBe('bearer');
        expect(checkRoller({ type: 'perception' })).toBe('bearer');
    });

    it('più glifi nell\'intestazione: intervallo («1 to 3») o scelta («1 or 2», «r or a», «F or 1»)', () => {
        const range = acts('midday-lantern-greater')[0];
        expect([range.cost, range.costRange, range.costOptions]).toEqual(['variable', true, ['1', '3']]);
        const two = acts('fleshgem-earthspeaker')[0];
        expect([two.costRange, two.costOptions]).toEqual([true, ['1', '2']]);
        expect(acts('limitless-power').map(a => a.cost)).toEqual(['3', 'variable']);
        expect(acts('limitless-power')[1].costRange).toBe(true);
        for (const [slug, options] of [['horned-hand-rests', ['1', '2']], ['dirt-sea-in-a-jar', ['1', '2']], ['fungal-armor', ['reaction', '1']], ['golden-liberators-feather', ['free', '1']]] as const) {
            const a = acts(slug)[0];
            expect([slug, a.cost, a.costRange, a.costOptions]).toEqual([slug, 'variable', undefined, options]);
        }
    });

    it('Sparkblade: danno (2d4+4) con Riflessi base → doppio per il fallimento critico', () => {
        const [a] = acts('sparkblade');
        expect(a.checks).toEqual([{ type: 'reflex', dc: 19, basic: true }]);
        const [d] = a.damages;
        expect(activationDamageText(d)).toBe('2d4+4 electricity');
        // fallimento critico: 2d4+4 tirato una volta, totale ×2
        const plan = planMultipliedRoll(activationDamageFormula(d), 2);
        expect(plan.formula).toBe('2d4+4');
        expect(plan.factor).toBe(2);
    });

    it('Anchor of Aquatic Exploration: costo in minuti', () => {
        const [a] = acts('anchor-of-aquatic-exploration');
        expect(a.cost).toBe('time');
        expect(a.time).toMatch(/^1 minute/);
        expect(a.traits).toContain('manipulate');
    });

    it('Bloodstride Blade: reazione con innesco', () => {
        const list = acts('bloodstride-blade');
        const reaction = list.find(a => a.cost === 'reaction');
        expect(reaction).toBeDefined();
        expect(reaction!.trigger).toBeTruthy();
    });

    it('Adaptive Cogwheel: azione gratuita', () => {
        expect(acts('adaptive-cogwheel')[0].cost).toBe('free');
    });

    it('Amaranthine Visage: due attivazioni con nome, reazione con innesco e frequenza', () => {
        const list = acts('amaranthine-visage');
        expect(list.map(a => [a.name, a.cost])).toEqual([['Eternal Renewal', 'reaction'], ['Sublimate Self', '2']]);
        expect(list[0].frequency).toBe('once per day');
        expect(list[0].trigger).toMatch(/would reach the value/);
        expect(list[0].traits).toEqual(['healing']);
        // L'effetto della prima non si porta dietro la seconda attivazione
        expect(list[0].effectHtml).not.toMatch(/purple vapor/);
        expect(list[1].traits).toEqual(['air', 'concentrate', 'polymorph']);
    });

    it('Chimera Flail: tre attivazioni, i danni stanno nella propria', () => {
        const list = acts('chimera-flail');
        expect(list).toHaveLength(3);
        expect(list.some(a => a.damages.length > 0)).toBe(true);
    });

    it('Accursed Staff (Greater): «Cast a Spell» è riconosciuto e nascosto', () => {
        const [a] = acts('accursed-staff-greater');
        expect(a.castSpell).toBe(true);
        expect(isDisplayableActivation(a)).toBe(false);
    });

    it('Acid Flask (Greater): «A Strike» = 1 azione; «Strike» non è un tratto; senza @Damage niente danni da tirare', () => {
        const [a] = acts('acid-flask-greater');
        expect(a.cost).toBe('1');
        expect(a.traits).toEqual([]);
        expect(a.damages).toEqual([]);
        expect(a.requiresStrike).toBe(false);
    });

    it('Absolute Solvent (Greater): 1 azione (manipulate)', () => {
        const [a] = acts('absolute-solvent-greater');
        expect(a.cost).toBe('1');
        expect(a.traits).toEqual(['manipulate']);
    });

    it('oggetto senza attivazione: lista vuota', () => {
        expect(acts('boots-of-bounding')).toEqual([]);
        expect(parseItemActivations(undefined)).toEqual([]);
        expect(parseItemActivations('')).toEqual([]);
    });
});

describe('parseItemActivations: tutto l\'equipaggiamento', () => {
    it('legge ogni oggetto con «Activate» e produce attivazioni sensate', () => {
        const stats = { items: 0, activations: 0, noCost: 0, emptyEffect: 0, withDamage: 0, strike: 0, unnamedMulti: 0, noMarker: 0 };
        for (const file of files) {
            let html = '';
            try { html = JSON.parse(readFileSync(file, 'utf8')).system?.description?.value ?? ''; } catch { continue; }
            if (!/<strong>\s*Activate/i.test(html)) continue;
            stats.items++;
            const list = parseItemActivations(html);
            if (list.length === 0) stats.noMarker++;
            if (list.length > 1 && list.some(a => !a.name)) stats.unnamedMulti++;
            for (const a of list) {
                stats.activations++;
                if (a.cost === 'none') stats.noCost++;
                if (!a.effectHtml.replace(/<[^>]*>/g, '').trim()) stats.emptyEffect++;
                if (a.damages.length) stats.withDamage++;
                if (a.requiresStrike) stats.strike++;
                for (const d of a.damages) expect(d.formula).toMatch(/^[\d d+\-*/()]+$/i);
            }
        }
        if (process.env.ACTIVATION_CENSUS) console.warn('CENSUS', JSON.stringify(stats));
        expect(stats.items).toBeGreaterThan(3000);
        expect(stats.noMarker).toBe(0);
        expect(stats.activations).toBeGreaterThanOrEqual(stats.items);
    });
});

describe('collectActiveItemActivations: solo oggetti in uso', () => {
    const mantis = JSON.parse(readFileSync(join(dir, 'mantis-plate.json'), 'utf8'));
    const lookup = (id: string) => (id === 'mantis-plate' ? { name: 'Mantis Plate', traits: mantis.system.traits.value as string[], rawDescription: mantis.system.description.value as string } : undefined);
    const character = (entry: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
        ({ equipment: [{ id: 'mantis-plate', name: 'Mantis Plate', bulk: 4, ...entry }], ...extra }) as unknown as Character;

    it('armatura investita: le attivazioni compaiono', () => {
        const list = collectActiveItemActivations(character({ worn: true, invested: true }), lookup);
        expect(list).toHaveLength(1);
        expect(list[0].activations[0].name).toBe('Mandible Vambraces');
    });
    it('tratto investito ma non investita: niente, anche se indossata o equipaggiata', () => {
        expect(collectActiveItemActivations(character({ worn: true }, { equippedArmor: 'mantis-plate' }), lookup)).toEqual([]);
    });
    it('nello zaino o a portata di mano: niente', () => {
        expect(collectActiveItemActivations(character({ containerId: 'backpack' }), lookup)).toEqual([]);
        expect(collectActiveItemActivations(character({}), lookup)).toEqual([]);
    });
    it('lingua: con l\'interfaccia inglese i testi restano inglesi, in italiano vengono dalla description italiana', () => {
        const id = mantis._id as string;
        const withIt = (i: string) => ({ ...lookup(i === id ? 'mantis-plate' : '')!, rawDescriptionIt: rawIt(id) });
        const c = character({ worn: true, invested: true });
        const en = collectActiveItemActivations(c, () => withIt(id), 'en')[0].activations[0];
        const it = collectActiveItemActivations(c, () => withIt(id), 'it')[0].activations[0];
        expect(en.name).toBe('Mandible Vambraces');
        expect(en.effectHtml).toContain('Make a melee Strike');
        expect(it.name).toBe('Bracciali a Mandibola');
        expect(it.effectHtml).toContain('Colpo in mischia');
        // Predefinito: inglese
        expect(collectActiveItemActivations(c, () => withIt(id))[0].activations[0].name).toBe('Mandible Vambraces');
    });
    it('oggetto personalizzato o id sconosciuto: ignorato', () => {
        expect(collectActiveItemActivations(character({ worn: true, invested: true, custom: {} }), lookup)).toEqual([]);
        expect(collectActiveItemActivations(character({ id: 'altro', worn: true, invested: true }), lookup)).toEqual([]);
    });
});

describe('parseItemActivations: testi italiani', () => {
    it('i testi vengono dall\'italiano, costo/tratti/danni dall\'originale', () => {
        // Cloak of Elvenkind ha la description italiana nel bundle
        const id = JSON.parse(readFileSync(join(dir, 'cloak-of-elvenkind.json'), 'utf8'))._id as string;
        const it = rawIt(id);
        expect(it).toBeTruthy();
        const [a] = parseItemActivations(raw('cloak-of-elvenkind'), it);
        expect(a.cost).toBe('2');
        expect(a.traits).toEqual(['interact']);
        expect(a.frequency).toMatch(/giorno/i);
        expect(a.effectHtml).not.toMatch(/You draw the hood/);
    });

    it('Mantis Plate: la description italiana è nel bundle e si legge', () => {
        const id = JSON.parse(readFileSync(join(dir, 'mantis-plate.json'), 'utf8'))._id as string;
        const it = rawIt(id);
        expect(it).toBeTruthy();
        const [a] = parseItemActivations(raw('mantis-plate'), it);
        expect(a.name).toBe('Bracciali a Mandibola');
        expect(a.effectHtml).toMatch(/Colpo/);
        expect(a.damages.map(activationDamageText)).toEqual(['6d6 piercing']);
        expect(a.requiresStrike).toBe(true);
    });

    it('numero di attivazioni diverso tra EN e IT: si resta sull\'originale', () => {
        const [a] = parseItemActivations(raw('cloak-of-elvenkind'), '<p>Nessuna attivazione qui.</p>');
        expect(a.effectHtml).toContain('You draw the hood');
    });
});

describe('prove di abilità: del portatore o di un\'altra creatura', () => {
    const skillChecks = (slug: string) => acts(slug).flatMap(a => a.checks).filter(c => !['reflex', 'fortitude', 'will'].includes(c.type));

    it('Gadget Skates («you must succeed at a check»): prova del portatore, tiro', () => {
        const [c] = skillChecks('gadget-skates');
        expect(c).toMatchObject({ type: 'acrobatics', dc: 20 });
        expect(checkRoller(c)).toBe('bearer');
    });
    it('Gorget of the Primal Roar (Intimidazione senza CD): del portatore', () => {
        const [c] = skillChecks('gorget-of-the-primal-roar');
        expect(c.type).toBe('intimidation');
        expect(c.dc).toBeUndefined();
        expect(checkRoller(c)).toBe('bearer');
    });
    it('The Crows («attended by a creature, you must make a check»): del portatore in EN e in IT (stesse prove, classificate sull\'originale)', () => {
        const [en] = acts('the-crows');
        expect(checkRoller(en.checks[0])).toBe('bearer');
        const itRaw = rawIt('y1vxwZhnvjBz9HRn');
        const [it] = parseItemActivations(raw('the-crows'), itRaw);
        expect(it.checks).toEqual(en.checks);
        expect(checkRoller(it.checks[0])).toBe('bearer');
        // Anche sul solo testo italiano (soggetto sottinteso) la prova resta del portatore
        const synthetic = '<p><strong>Activate</strong> 1 Interact</p><p><strong>Effect</strong> Se l\'oggetto è tenuto da una creatura, devi effettuare una prova @Check[thievery|defense:reflex] contro la CD.</p>';
        expect(checkRoller(parseItemActivations(synthetic)[0].checks[0])).toBe('bearer');
    });
    it('Spider Gun («a creature in the webbing … must attempt»): informativa', () => {
        const checks = acts('spider-gun').flatMap(a => a.checks);
        expect(checks.find(c => c.type === 'athletics')).toMatchObject({ other: true });
        expect(checkRoller(checks.find(c => c.type === 'athletics')!)).toBe('target');
    });
    it('Sage\'s Lash («A creature can attempt»): informativa', () => {
        expect(checkRoller(skillChecks('sages-lash')[0])).toBe('target');
    });
    it('Bracelet of Buoyancy («a creature that attempts to pull you … must first succeed»): è la prova di un\'altra creatura, informativa', () => {
        const [c] = skillChecks('bracelet-of-buoyancy');
        expect(c).toMatchObject({ type: 'athletics', dc: 17, other: true });
        expect(checkRoller(c)).toBe('target');
    });
});
