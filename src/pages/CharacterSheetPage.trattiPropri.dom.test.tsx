// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import { ancestries, classes, getFeats, getWeapons, heritages } from '../data';
import { getGameData } from '../data/gameDataStore';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { createEmptyCharacter } from '../types/character';
import { sanitizeCustomWeapon, upsertCustomGear } from '../utils/customGear';
import { customFeatToLoaded } from '../data/customPackLoaded';
import { emptyCustomAncestry } from '../utils/customAncestry';
import { emptyCustomClass, sanitizeCustomClass } from '../utils/customClass';
import { CUSTOM_PACK_STORAGE_KEY, sanitizeCustomEffect, sanitizeCustomFeat, sanitizeCustomHeritage, unknownPackTraits, upsertCustomAncestry, upsertCustomClass, upsertCustomDefinition } from '../utils/customPack';
import { getInvalidAncestryFeats } from '../utils/ignoredFeats';
import { upsertCharacter } from '../utils/characterStorage';
import { getArmedModifiers } from '../utils/optionalRollStore';
import { getSlotFeats } from '../utils/featOffers';
import { getCharacterFeatSlots } from '../utils/levelingSchedule';
import { getFeatsByLevel } from '../utils/printLevels';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { apriApp, apriScheda, assesta, chiudiPagina, conTesto, guerriero, premi, pulsante, riapri, salvato, scheda, tutti, uno } from './schedaVeraTestUtils';
import { preparaPacchetto, pulisciPacchetto, scegliNelPiano } from './pacchettoTestUtils';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));
beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const classe = 'custom:classe';
const stirpe = 'custom:stirpe';
const talento = (category: 'class' | 'ancestry', trait: string, i = 0) => sanitizeCustomFeat({
    id: 'custom:prova-' + category + i, name: 'Prova ' + category + i, category, traits: [trait],
    effects: [{ kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 2 }],
})!;

it.each(['Ombra', 'Kholo', 'Tripkee', 'Athamaru'])('B1057/B1058 sceglie e riapre il talento di %s', async nome => {
    upsertCustomClass(emptyCustomClass(classe, 'Ombra'));
    upsertCustomAncestry(emptyCustomAncestry(stirpe, 'Ombra'));
    const ancestryId = nome === 'Ombra' ? stirpe : ancestries.find(a => a.name === nome)!.id;
    upsertCustomDefinition('feats', talento('class', 'Ombra'));
    upsertCustomDefinition('feats', talento('ancestry', nome));
    const pg = guerriero({ classId: classe, ancestryId });
    await apriScheda(pg);
    await scegliNelPiano('ancestryFeat1-0', 'Prova ancestry0');
    await scegliNelPiano('classFeat1-1', 'Prova class0');
    await riapri();
    expect(Number(uno('.hp-max').textContent)).toBe(pg.hitPoints.max + 4);
});

it('B1057/B1058 nomi EN e IT, vecchi e attuali, di ogni classe e stirpe', () => {
    for (const [category, origini] of [['class', classes], ['ancestry', ancestries]] as const) {
        for (const origine of origini) {
            const names = [origine.name, origine.nameIt || origine.name];
            if (origine.name === 'Kholo') names.push('gnoll');
            if (origine.name === 'Tripkee') names.push('grippli');
            if (origine.name === 'Athamaru') names.push('locathah');
            const feats = names.map((n, i) => customFeatToLoaded(talento(category, n, i)));
            const offerti = getSlotFeats(feats, { category, level: 1, classId: origine.id, ancestryId: origine.id });
            expect.soft(offerti.map(f => f.name), names.join('/')).toEqual(feats.map(f => f.name));
        }
    }
});

it('B1057 trenta nomi personali e nessun talento ufficiale preso per omonimia', () => {
    const nomi = ['Ombra', 'Drago', 'Luce', 'Spirito', 'Gigante', 'Monaco', 'Demone', 'Bestia', 'Fata', 'Non Morto',
        'Fuoco', 'Acqua', 'Terra', 'Aria', 'Custode Blu', 'Shadow', 'Dragon', 'Light', 'Spirit', 'Giant', 'Monk', 'Demon',
        'Beast', 'Fey', 'Undead', 'Fire', 'Water', 'Earth', 'Air', 'Blue Warden'];
    for (const nome of nomi) {
        upsertCustomClass({ ...emptyCustomClass(classe, nome), nameIt: 'Classe di prova' });
        upsertCustomAncestry({ ...emptyCustomAncestry(stirpe, nome), nameIt: 'Stirpe di prova' });
        for (const category of ['class', 'ancestry'] as const) {
            const propri = [nome, category === 'class' ? 'Classe di prova' : 'Stirpe di prova']
                .map((n, i) => customFeatToLoaded(talento(category, n, i)));
            const ufficiale = { ...propri[0], id: 'official', traits: [propri[0].traits[0]] };
            const offerti = getSlotFeats([...propri, ufficiale], { category, level: 1, classId: classe, ancestryId: stirpe });
            expect.soft(offerti.map(f => f.id), category + ' ' + nome).toEqual(propri.map(f => f.id));
        }
    }
    const offerti = getSlotFeats(getFeats(), { category: 'class', level: 20, classId: classe });
    expect(offerti.some(f => f.id === 'double-slice')).toBe(false);
});

it('B1057 i nomi italiani dichiarati identificano anche i talenti senza categoria salvata', () => {
    upsertCustomClass({ ...emptyCustomClass(classe, 'Blue Warden'), nameIt: 'Custode Blu' });
    upsertCustomAncestry({ ...emptyCustomAncestry(stirpe, 'Moon Child'), nameIt: 'Figlio della Luna' });
    const nomi = ['Custode Blu', 'Figlio della Luna'];
    expect.soft(unknownPackTraits(nomi)).toEqual([]);
    expect(nomi.map(n => customFeatToLoaded({ ...talento('class', n), category: undefined }).category)).toEqual(['class', 'ancestry']);
});

it.each(['Ombra', 'Shadow', 'Luce', 'Acqua', 'Fuoco', 'Aria', 'Pianta', 'Elfo', 'Gnoll', 'Elf', 'Dwarf'])('B1066 eredità personale %s senza tratti', async name => {
    const heritageId = 'custom:retaggio';
    const ancestryId = ancestries.find(a => a.name === 'Human')!.id;
    upsertCustomDefinition('heritages', sanitizeCustomHeritage({ id: heritageId, name })!);
    const proprio = talento('ancestry', name);
    upsertCustomDefinition('feats', proprio);
    const base = getSlotFeats(getFeats(), { category: 'ancestry', ancestryId, level: 9 }).map(f => f.id);
    await apriScheda(guerriero({ ancestryId, heritageId, level: 9 }));
    await premi('[data-choice-id^="ancestryFeat9-"]');
    const extra = tutti('.browser-item').map(e => e.dataset.testid!.slice(5)).filter(id => !base.includes(id));
    expect(extra).toEqual([proprio.id]);
});

it('B1066 tratti dichiarati, talento salvato e retaggio ufficiale', async () => {
    const heritageId = 'custom:retaggio';
    const ancestryId = ancestries.find(a => a.name === 'Human')!.id;
    const query = { category: 'ancestry', ancestryId, level: 9 } as const;
    const feat = getFeats().find(f => f.id === 'elven-lore')!;
    const pg = guerriero({ ancestryId, level: 9, feats: [{ source: 'ancestry', level: 1, featId: feat.rawId! }] });
    const offerti = (id: string) => getSlotFeats(getFeats(), { ...query, heritageId: id }).map(f => f.id);
    const changeling = offerti(heritages.find(h => h.name === 'Changeling')!.id);
    expect(changeling.length).toBeGreaterThan(getSlotFeats(getFeats(), query).length);
    upsertCustomDefinition('heritages', sanitizeCustomHeritage({ id: heritageId, name: 'Elf' })!);
    expect.soft(getInvalidAncestryFeats({ ...pg, heritageId })).toEqual([]);
    const origine = { id: heritageId, name: 'Luna', traits: ['Elfo', 'Changeling'] };
    upsertCustomDefinition('heritages', sanitizeCustomHeritage(origine)!);
    const ufficiali = offerti(heritageId);
    upsertCustomDefinition('heritages', sanitizeCustomHeritage({ ...origine, traits: [...origine.traits, 'Ombra', 'Luce', 'Acqua'] })!);
    expect.soft(offerti(heritageId)).toEqual(ufficiali);
    upsertCustomDefinition('feats', talento('ancestry', 'Ombra'));
    const elfo = offerti(heritageId);
    expect.soft(elfo).toContain(feat.id);
    expect.soft(elfo).toEqual(expect.arrayContaining(changeling));
    expect.soft(elfo).not.toContain('clever-shadow');
    expect.soft(getInvalidAncestryFeats({ ...pg, heritageId })).toEqual([]);
    await apriScheda(guerriero({ ancestryId, heritageId, level: 9 }));
    await scegliNelPiano('ancestryFeat1-0', 'Prova ancestry0');
    await riapri();
    expect(getInvalidAncestryFeats(salvato())).toEqual([]);
});

it.each([
    { name: 'Elf', id: 'nimble-elf', velocita: '9 m' },
    { name: 'Dwarf', id: "mountain's-stoutness", pf: 116 },
    { name: 'Elf', id: 'elven-lore', abilita: ['Arcano', 'Natura'] },
    { name: 'Dwarf', id: 'dwarven-lore', abilita: ['Artigianato', 'Religione'] },
    { name: 'Luna', id: 'clever-shadow', traits: ['shadow'] },
    { name: 'Dwarf', id: 'nimble-elf', estraneo: true },
    { name: 'Luna', stirpePersonale: 'Elf', id: 'nimble-elf', velocita: '9 m' },
    { name: 'Luna', stirpePersonale: 'Dwarf', id: "mountain's-stoutness", pf: 116 },
])('B1071/B1072 $name con $id già salvato al 9° livello', async ({ name, stirpePersonale, id, traits, velocita, pf, abilita, estraneo }) => {
    const heritageId = 'custom:retaggio';
    if (stirpePersonale) upsertCustomAncestry(emptyCustomAncestry(stirpe, stirpePersonale));
    const ancestryId = stirpePersonale ? stirpe : ancestries.find(a => a.name === 'Human')!.id;
    upsertCustomDefinition('heritages', sanitizeCustomHeritage({ id: heritageId, name, traits })!);
    const feat = getFeats().find(f => f.id === id)!;
    const pg = guerriero({ ancestryId, heritageId, level: 9 });
    await apriScheda({ ...pg, feats: [{ source: 'ancestry', level: 9, featId: feat.rawId! }] });
    const movimento = () => uno('.physical-value', conTesto('.physical-stat', 'Velocità')).textContent;
    const verifica = () => {
        const scelta = uno('[data-choice-id^="ancestryFeat9-"] .choice-value').textContent!;
        expect.soft(scelta.includes('stirpe diversa')).toBe(!!estraneo);
        expect.soft(movimento()).toBe(velocita ?? '7,5 m');
        expect.soft(Number(uno('.hp-max').textContent)).toBe(pf ?? 107);
        for (const nome of abilita ?? []) {
            expect.soft(uno('.skill-modifier', conTesto('.skill-item', nome)).textContent).toBe('+11');
        }
    };
    verifica();
    await premi('.level-controls .level-btn');
    expect(movimento()).toBe('7,5 m');
    expect(Number(uno('.hp-max').textContent)).toBe(96);
    await premi('[data-testid="level-up"]');
    await riapri();
    verifica();
    expect(salvato().feats.some(f => f.featId === id || f.featId === feat.rawId)).toBe(true);
});

it.each(['Monaco', 'Guerriero'])('B1069 la stirpe personale %s prevale sulla classe ufficiale', async name => {
    upsertCustomAncestry(emptyCustomAncestry(stirpe, name));
    const feat = { ...talento('ancestry', name), category: undefined };
    upsertCustomDefinition('feats', feat);
    const pg = guerriero({ ancestryId: stirpe });
    await apriScheda(pg);
    await scegliNelPiano('ancestryFeat1-0', feat.name);
    await riapri();
    expect(Number(uno('.hp-max').textContent)).toBe(pg.hitPoints.max + 2);
    upsertCustomClass(emptyCustomClass(classe, name));
    expect(customFeatToLoaded(feat).category).toBe('class');
});

it('B1059 nessun avviso per i tratti del catalogo, compresi quelli non tradotti', () => {
    const tratti = new Set<string>();
    for (const entries of Object.values(getGameData('test'))) {
        for (const entry of Object.values(entries)) {
            const values = (entry.default as { system?: { traits?: { value?: string[] } } })?.system?.traits?.value;
            if (Array.isArray(values)) for (const value of values) tratti.add(value);
        }
    }
    expect(tratti.size).toBeGreaterThanOrEqual(358);
    expect(unknownPackTraits([...tratti])).toEqual([]);
    expect(unknownPackTraits(['agile-5', 'Lama Lunare'])).toEqual(['agile-5', 'Lama Lunare']);
});

it.each(['vanara', 'geniekin', 'azarketi', 'conrasu', 'ghoran', 'vishkanya', 'Lama Lunare'])('B1059 Colpo con filtro %s', async tratto => {
    const libero = tratto === 'Lama Lunare';
    const nome = libero ? 'Longsword' : tratto === 'vanara' ? 'Gada' : undefined;
    const arma = getWeapons().find(w => nome ? w.name === nome : w.traits.includes(tratto))!;
    const feat = sanitizeCustomFeat({ id: 'custom:colpo', name: 'Colpo', effects: [
        { kind: 'bonus', target: 'attack', bonusType: 'status', value: 2, weaponTraits: [tratto] },
        { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', weaponTraits: [tratto] },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const pg = guerriero({ equipment: [{ id: arma.id, name: arma.name, bulk: 1, quantity: 1, wielded: { hands: 1 },
        customization: libero ? { extraTraits: [tratto] } : undefined }] });
    const item = getEquippedStrikeItems(pg, getWeapons()).find(i => i.id === arma.id)!;
    const base = getStrikeLine(pg, item, { language: 'it', t: k => k });
    await apriScheda(guerriero({ equipment: pg.equipment, feats: [{ featId: feat.id, level: 1, source: 'bonus' }] }));
    await scheda('weapons');
    const carta = conTesto('.weapon-card', base.displayName);
    expect.soft(Number(uno('.attack-bonus-value', carta).textContent!.split('/')[0])).toBe(base.baseAttackBonus + 2);
    const danni = uno('.damage-row', carta);
    expect(danni.textContent).toContain('+1d6');
    expect(tutti('.damage-type-icon', danni).at(-1)?.title).toMatch(/^fuoco$/i);
});

it('B1059 il tratto libero della definizione vale solo per quell’arma e non concede Agile', async () => {
    const def = sanitizeCustomWeapon({ id: 'custom:lama', name: 'Lama Lunare', traits: ['agile-5'] })!;
    upsertCustomGear('weapons', def);
    const feat = sanitizeCustomFeat({ id: 'custom:colpo', name: 'Colpo', effects: [
        { kind: 'bonus', target: 'damage', bonusType: 'untyped', value: 3, weaponTraits: ['agile-5'] },
    ] })!;
    upsertCustomDefinition('feats', feat);
    await apriScheda(guerriero({ feats: [{ featId: feat.id, level: 1, source: 'bonus' }],
        equipment: [{ id: def.id, name: def.name, quantity: 1, bulk: 1, wielded: { hands: 1 } }] }));
    await scheda('weapons');
    const carta = conTesto('.weapon-card', def.name);
    expect(uno('.damage-row', carta).textContent).toContain('1d6+7');
    expect(uno('.attack-bonus-value', carta).textContent).toContain('+9/+4/-1');
    expect(tutti('.weapon-card').filter(c => c !== carta).some(c => c.textContent?.includes('1d4+7'))).toBe(false);
});

it('B1062 il dado e il bonus mantengono le spunte fra cambio lingua e rinomina, dal Colpo al registro', async () => {
    const condition = 'Contro i draghi';
    const feat = sanitizeCustomFeat({ id: 'custom:giuramento', name: 'Star Oath', nameIt: 'Giuramento Stellare', effects: [
        { kind: 'bonus', target: 'damage', bonusType: 'status', value: 2, condition },
        { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', condition },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    const pg = guerriero({ feats: [{ featId: feat.id, level: 1, source: 'bonus' }],
        equipment: [{ id, name, bulk: 1, wielded: { hands: 1 } }] });
    upsertCharacter(pg, { immediate: true });
    await apriApp('/sheet/' + pg.id);
    await scheda('weapons');
    if (uno('.situational-header').getAttribute('aria-expanded') === 'false') await premi('.situational-header');
    const righe = (sel: string) => tutti(sel).filter(n => n.textContent?.includes(condition));
    const controlla = (sel: string, nome: string) => {
        expect.soft(righe(sel).map(n => n.textContent)).toEqual([expect.stringContaining(nome), expect.stringContaining(nome)]);
    };
    const spade = () => conTesto('.weapon-card', localStorage.getItem('pf2e-language') === 'en' ? name : "Spada d'Arme");
    const spunte = () => tutti<HTMLInputElement>('.optional-tick input', spade());
    const verificaScheda = (nome: string) => {
        controlla('.situational-roll .situational-toggle', nome);
        expect.soft(tutti('.optional-tick', spade()).map(n => n.textContent)).toEqual([expect.stringContaining(nome), expect.stringContaining(nome)]);
    };
    verificaScheda('Giuramento Stellare');
    for (const input of spunte()) await premi(input);
    const chiavi = () => getArmedModifiers().map(m => m.id);
    const prima = chiavi();
    expect(prima).toHaveLength(2);
    await premi('[aria-label="Passa a Inglese"]');
    verificaScheda('Star Oath');
    expect(chiavi()).toEqual(prima);
    await premi('[aria-label="Switch to Italian"]');
    for (const nameIt of [undefined, 'Patto Lunare']) {
        await act(async () => {
            upsertCustomDefinition('feats', { ...feat, name: 'Moon Pact', nameIt });
            window.dispatchEvent(new StorageEvent('storage', { key: CUSTOM_PACK_STORAGE_KEY }));
        });
        await assesta();
        verificaScheda(nameIt || 'Moon Pact');
        expect.soft(chiavi()).toEqual(prima);
    }
    await premi('.main-attack', spade());
    controlla('.weapon-actions-section .optional-tick', 'Patto Lunare');
    const danni = '.weapon-actions-section .damage-btn:not(.crit-btn)';
    await premi(danni);
    expect.soft(uno('.dice-roll-label').textContent?.match(/Patto Lunare/g)).toHaveLength(2);
    await premi(danni);
    expect(uno('.history-label').textContent?.match(/Patto Lunare/g)).toHaveLength(2);
    expect(uno('.dice-roll-label').textContent).not.toContain('Patto Lunare');
});

it('B1060 caselle, stampa e scelte rimaste senza posto', async () => {
    upsertCustomClass({ ...emptyCustomClass(classe, 'Knight'), generalFeatLevels: [4, 8], ancestryFeatLevels: [4, 8] });
    await apriScheda(guerriero({ classId: classe, level: 8, feats: [{ featId: 'fleet', source: 'general', level: 3 }] }));
    const mancanti = () => tutti('[data-pending="true"]').filter(e => /^(ancestry|general)Feat\d/.test(e.dataset.choiceId ?? ''));
    expect.soft(mancanti()).toHaveLength(4);
    await premi('.level-controls .level-btn');
    expect.soft(mancanti()).toHaveLength(2);
    await premi('[data-testid="level-up"]');
    await riapri();
    expect.soft(mancanti()).toHaveLength(4);
    expect.soft(uno('.level-pending-badge').textContent).toContain(String(tutti('[data-pending="true"]').length));
    const stampa = getFeatsByLevel(salvato(), 'it');
    for (const tipo of ['general', 'ancestry']) {
        const righe = tutti(`[data-choice-id^="${tipo}Feat"]`).map(e => e.dataset.choiceId!).filter(id => /Feat\d/.test(id));
        expect.soft(righe.map(id => Number(id.match(/\d+/)![0]))).toEqual([4, 8]);
        expect.soft(stampa.filter(r => r.slots.some(s => s.type === tipo)).map(r => r.level)).toEqual([4, 8]);
    }
    expect(stampa[2].freeFeats).toContain(uno('[data-choice-id^="addedFeat-fleet-"] .choice-value').textContent!.trim());
});

it('B1060 progressione standard per ogni classe ufficiale e per elenchi vuoti o assenti', () => {
    const verifica = (classId: string) => {
        const slots = getCharacterFeatSlots({ ...createEmptyCharacter(), classId });
        expect(slots.filter(s => s.type === 'general').map(s => s.level)).toEqual([3, 7, 11, 15, 19]);
        expect(slots.filter(s => s.type === 'ancestry').map(s => s.level)).toEqual([1, 5, 9, 13, 17]);
    };
    for (const c of classes) verifica(c.id);
    for (const levels of [[], undefined]) {
        upsertCustomClass(sanitizeCustomClass({ id: classe, name: 'Knight', generalFeatLevels: levels, ancestryFeatLevels: levels }, sanitizeCustomEffect)!);
        verifica(classe);
    }
});

it.each(['Patto Stellare', undefined])('B1070 fonti condizionali con nome italiano %s', async nameIt => {
    const name = 'Fleet';
    const condition = 'Solo di notte';
    const feat = sanitizeCustomFeat({ id: 'custom:patto', name, nameIt, effects: [
        { kind: 'sense', sense: 'scent', condition },
        { kind: 'speed', move: 'swim', value: 15, condition },
        { kind: 'resistance', damageType: 'fire', value: 3, condition },
        { kind: 'weakness', damageType: 'cold', value: 2, condition },
        { kind: 'immunity', immunityType: 'poison', condition },
        { kind: 'bonus', target: 'perception', bonusType: 'status', value: 2, condition },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const pg = guerriero({ ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats: [{ featId: feat.id, level: 1, source: 'bonus' }] });
    upsertCharacter(pg, { immediate: true });
    await apriApp('/sheet/' + pg.id);
    await scheda('defense');
    if (uno('.situational-header').getAttribute('aria-expanded') === 'false') await premi('.situational-header');
    const verifica = (fonte: string) => {
        const titoli = tutti('.physical-stat').map(e => e.title).filter(t => t.includes(condition));
        expect.soft(titoli).toEqual(Array(2).fill(expect.stringContaining(fonte + ' · ' + condition)));
        expect.soft(tutti('.conditional .defense-entry-source').map(e => e.textContent)).toEqual(Array(3).fill(fonte));
        expect.soft(conTesto('.situational-roll .situational-toggle', condition).textContent).toContain(fonte);
    };
    verifica(nameIt || name);
    await premi('[aria-label="Passa a Inglese"]');
    verifica(name);
    await premi('[aria-label="Switch to Italian"]');
    const match = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
    await riapri();
    await vi.waitFor(() => pulsante('Altro'));
    await premi(pulsante('Altro'));
    await premi(pulsante('Profilo · Note'));
    expect(tutti('.mobile-profile-stats .mobile-situational').map(e => e.textContent))
        .toEqual(Array(2).fill(expect.stringContaining((nameIt || name) + ' · ' + condition)));
});

it('B1061 la barra distingue il senso condizionale anche con nome lungo', async () => {
    const feat = sanitizeCustomFeat({ id: 'custom:buio', name: 'Buio', effects: [
        { kind: 'sense', sense: 'scent', condition: 'solo di notte' },
    ] })!;
    upsertCustomDefinition('feats', feat);
    await apriScheda(guerriero({ name: 'Cavaliere della Grande Torre di Mezzanotte', feats: [{ featId: feat.id, level: 1, source: 'bonus' }] }));
    expect(salvato().senses ?? []).not.toContain('scent');
    expect(conTesto('.physical-stat', 'Sensi').textContent).toMatch(/Situazionale: Fiuto.*solo di notte/);
});
