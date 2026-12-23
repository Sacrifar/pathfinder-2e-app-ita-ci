import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import * as diceRollerModule from '../../hooks/useDiceRoller';

// Linguetta «Forma» aperta da un talento senza incantesimo (fix-linguetta-forma-talenti): il selettore offre la forma del talento al suo rango.
// Nessun DOM: renderToStaticMarkup; spia sull'export del roller (con isolate:false niente vi.resetModules).
let diceSpy: { mockRestore: () => void } | undefined;

type Mod = {
    pc: (level: number, featId: string, featLevel: number) => Character;
    BattleFormTab: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    hasBattleFormTab: (c: Character) => boolean;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (character: Character) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider><m.BattleFormTab character={character} onCharacterUpdate={() => undefined} /></m.LanguageProvider>);
};
/** The <select> that follows a label text in the picker */
const selectAfter = (html: string, label: string) => html.split(`<span>${label}</span>`)[1]?.split('</select>')[0] ?? '';
/** Il selettore della scelta di una forma (Natura Incarnata), che ha lo stesso titolo del selettore della forma: il secondo */
const incarnations = (html: string, label: string) => html.split(`<span>${label}</span>`)[2]?.split('</select>')[0] ?? '';

beforeAll(async () => {
    diceSpy = vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rollDice: () => undefined })) as never);
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const tab = await import('./BattleFormTab');
    const logic = await import('../../utils/battleFormTab');
    await i18n.loadContentTranslations();
    m = {
        pc: (level, featId, featLevel) => ({
            ...types.createEmptyCharacter(), level,
            abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
            hitPoints: { current: 20, max: 20, temporary: 0 },
            feats: [{ featId, level: featLevel, source: 'ancestry' }],
        } as unknown as Character),
        BattleFormTab: tab.BattleFormTab,
        LanguageProvider: lang.LanguageProvider,
        hasBattleFormTab: logic.hasBattleFormTab,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });
afterAll(() => { diceSpy?.mockRestore(); });

describe('BattleFormTab: forma da talento senza incantesimo', () => {
    it('Spirit Guide Form (14°): la linguetta c\'è, il selettore offre solo la forma del talento, niente elenco di ripiego', () => {
        const c = m.pc(14, 'spirit-guide-form', 14);
        expect(m.hasBattleFormTab(c)).toBe(true);
        const html = render(c);
        expect(selectAfter(html, 'Form')).toMatch(/^<select[^>]*><option[^>]*>Spirit Guide Form<\/option>$/);
        expect(html).not.toContain('battle-form-hint'); // il ripiego «tutte le forme» non compare
        expect(html).toContain('Activate form');
        // anteprima, scelta di partenza artiglio: «Your attack modifier is +29 or your normal unarmed attack modifier, whichever is higher … Claws … 3d6+5 slashing plus 1d6 force»
        const claw = html.split('data-strike="').slice(1).find(s => s.startsWith('claw'))!;
        expect(claw).toContain('Attack +29');
        expect(claw).toContain('3d6+5');
        context.language = 'it';
        const it = render(c);
        expect(it).toContain('>Forma della Guida Spirituale</option>');
        expect(it).not.toContain('battleForm.');
    });

    it('Form of the Bat (13°): Forma di Parassita al 4° grado, grado fisso', () => {
        const html = render(m.pc(13, 'form-of-the-bat', 13));
        expect(selectAfter(html, 'Form')).toMatch(/^<select[^>]*><option[^>]*>Pest Form<\/option>$/);
        expect(selectAfter(html, 'Rank')).toMatch(/^<select[^>]*disabled[^>]*><option value="4"[^>]*>4<\/option>$/);
        context.language = 'it';
        expect(render(m.pc(13, 'form-of-the-bat', 13))).toContain('>Forma di Parassita</option>');
    });

    // «You become Tiny … and you can't make Strikes … AC = 20 + your level»
    it('A Little Bird Told Me... (8°): anteprima senza Colpi, CA 28', () => {
        const c = m.pc(8, 'a-little-bird-told-me...', 8);
        expect(m.hasBattleFormTab(c)).toBe(true);
        const html = render(c);
        expect(selectAfter(html, 'Form')).toMatch(/^<select[^>]*><option[^>]*>A Little Bird Told Me\.\.\.<\/option>$/);
        expect(html).toMatch(/data-stat="ac"[^>]*>.*?battle-form-stat-value">28</);
        expect(html).not.toContain('data-strike="');
    });

    it('Rampaging Form (17°): la linguetta c\'è e offre la sola forma di fuoco', () => {
        const c = m.pc(17, 'rampaging-form', 17);
        expect(m.hasBattleFormTab(c)).toBe(true);
        const html = render(c);
        expect(selectAfter(html, 'Form')).toMatch(/^<select[^>]*><option[^>]*>Rampaging Form<\/option>$/);
        expect(html).not.toContain('<span>Variant</span>'); // una sola forma: nessun selettore di variante
        context.language = 'it';
        const it = render(c);
        expect(selectAfter(it, 'Forma')).toMatch(/^<select[^>]*><option[^>]*>Forma Furiosa<\/option>$/);
        expect(it).not.toContain('battleForm.');
    });

    it('Rampaging Form attiva del Kitsune del Vento Gelido: nome tutto italiano nell\'intestazione', async () => {
        const { getBattleForms } = await import('../../data/battleForms');
        const { activateBattleForm } = await import('../../utils/battleFormState');
        const ice = getBattleForms().find(f => f.name === 'Rampaging Form (Frozen Winds Kitsune)')!;
        const on = activateBattleForm(m.pc(17, 'rampaging-form', 17), { formId: ice.id, rank: ice.rank, source: 'feat' });
        context.language = 'it';
        expect(render(on)).toContain('>Forma Furiosa (Kitsune del Vento Gelido)<');
        context.language = 'en';
        expect(render(on)).toContain('>Rampaging Form (Frozen Winds Kitsune)<');
    });

    // True Shapeshifter (Druido, 20°): «Once per day you can cast nature incarnate, even if you don't have it prepared, to transform into a
    // kaiju. If you have Plant Shape, you can choose to transform into a green man instead»
    it('True Shapeshifter (slug e _id): Natura Incarnata al 10° grado, solo Kaiju, una volta al giorno; non al 19°', () => {
        for (const id of ['true-shapeshifter', 'mGzPR7M9H733j2wN']) {
            const c = m.pc(20, id, 20);
            expect(m.hasBattleFormTab(c), id).toBe(true);
            expect(m.hasBattleFormTab(m.pc(19, id, 20)), id).toBe(false);
            context.language = 'en';
            const html = render(c);
            expect(selectAfter(html, 'Form'), id).toMatch(/^<select[^>]*><option[^>]*>Nature Incarnate<\/option>$/);
            expect(selectAfter(html, 'Rank'), id).toMatch(/^<select[^>]*disabled[^>]*><option value="10"[^>]*>10<\/option>$/);
            expect(incarnations(html, 'Form'), id).toMatch(/^<select[^>]*><option[^>]*>Kaiju<\/option>$/);
            expect(html).toContain('From: True Shapeshifter · Frequency: once per day');
            expect(html).toMatch(/data-stat="temp-hp"[^>]*>.*?battle-form-stat-value">30</);
            expect(html).toContain('data-strike="jaws"');
            expect(html).not.toContain('data-strike="vine"');
            context.language = 'it';
            const it = render(c);
            expect(selectAfter(it, 'Forma')).toMatch(/^<select[^>]*><option[^>]*>Natura Incarnata<\/option>$/);
            expect(it).toContain('Da: Mutaforma Puro · Frequenza: una volta al giorno');
            expect(it).not.toContain('battleForm.');
        }
    });

    it('True Shapeshifter: attivata, la forma dura 1 minuto e dà 30 PF temporanei; la descrizione italiana del talento è quella giusta', async () => {
        const { getBattleForms } = await import('../../data/battleForms');
        const { activateBattleForm } = await import('../../utils/battleFormState');
        const { getFeats } = await import('../../data/pf2e-loader');
        const nature = getBattleForms().find(f => f.family === 'Nature Incarnate')!;
        const on = activateBattleForm(m.pc(20, 'true-shapeshifter', 20), { formId: nature.id, rank: 10, source: 'feat', grantedBy: 'True Shapeshifter', choices: { natureIncarnate: 'kaiju' } });
        expect(on.battleForm).toMatchObject({ rank: 10, roundsRemaining: 10, tempHpGranted: 30, grantedBy: 'True Shapeshifter' });
        context.language = 'it';
        expect(render(on)).toContain('Frequenza: una volta al giorno');
        expect(getFeats().find(f => f.name === 'True Shapeshifter')!.descriptionIt).toContain('Una volta al giorno');
    });

    it('True Shapeshifter con Plant Shape: anche Uomo Verde; con l\'incantesimo preparato la forma resta una sola voce', () => {
        const base = m.pc(20, 'true-shapeshifter', 20);
        const plant = { ...base, feats: [...base.feats, { featId: 'plant-shape', level: 10, source: 'class' as const }] };
        const html = render(plant);
        expect(incarnations(html, 'Form')).toMatch(/^<select[^>]*><option[^>]*>Green man<\/option><option[^>]*>Kaiju<\/option>$/);
        context.language = 'it';
        expect(incarnations(render(plant), 'Forma')).toMatch(/^<select[^>]*><option[^>]*>Uomo Verde<\/option><option[^>]*>Kaiju<\/option>$/);
        context.language = 'en';
        const prepared = { ...base, spellcasting: { ...base.spellcasting, knownSpells: ['ZXwxs5tRjEGrjAJT'] } } as unknown as Character;
        const both = render(prepared);
        expect(selectAfter(both, 'Form')).toMatch(/^<select[^>]*><option[^>]*>Nature Incarnate<\/option>$/);
        // l'incantesimo lascia scegliere tra le due incarnazioni anche senza Plant Shape
        expect(incarnations(both, 'Form')).toContain('>Green man</option>');
    });

    // Lotto 2, Animal Rage: «You must be raging to use abilities with the rage trait»; «you use your own statistics, temporary Hit Points, and unarmed attacks»
    it('Furia Animale: fuori dalla Furia il pulsante è spento con l\'avviso; in Furia si attiva, con le note delle statistiche proprie', async () => {
        const { getClassIdByName } = await import('../../data/classSpecializations');
        const { startRaging } = await import('../../utils/barbarianRage');
        const c = { ...m.pc(8, 'animal-rage', 8), classId: getClassIdByName('Barbarian'), barbarianInstinctChoice: { animal: 'bear' } } as Character;
        context.language = 'it';
        const calm = render(c);
        expect(calm).toContain('data-needs-rage="true"');
        expect(calm).toContain('Capacità di furia: per usarla devi essere in Furia.');
        expect(calm).toMatch(/<button[^>]*disabled=""[^>]*>Attiva forma<\/button>|<button[^>]*disabled=""[^>]*title="Capacità di furia/);
        const angry = render(startRaging(c));
        expect(angry).not.toContain('data-needs-rage');
        expect(angry).toContain('La tua CA, come dice il talento');
        expect(angry).toContain('data-own-statistics="true"');
        expect(angry).toContain('data-rage-ability="true"');
        expect(angry).not.toContain('data-section="strikes"');
        expect(angry).not.toContain('data-section="skills"');
        expect(angry).not.toContain('data-stat="temp-hp"');
        expect(selectAfter(angry, 'Forma')).toMatch(/^<select[^>]*><option[^>]*>Forma Animale<\/option>$/);
    });

    it('Trasformazione in Drago (18°) in Furia: soffio con la CD di classe e +14, danno della Furia nei Colpi, PF sommati, una volta ogni 10 minuti', async () => {
        const { getClassIdByName } = await import('../../data/classSpecializations');
        const { startRaging } = await import('../../utils/barbarianRage');
        const c = startRaging({
            ...m.pc(18, 'dragon-transformation', 16), classId: getClassIdByName('Barbarian'), classSpecializationId: 'dragon-instinct',
            barbarianInstinctChoice: { dragonType: 'diabolic' },
        } as Character);
        context.language = 'it';
        const html = render(c);
        expect(html).not.toContain('data-needs-rage');
        expect(html).toContain('data-dragon-breath="true"');
        expect(html).toMatch(/Soffio di Drago: usa la tua CD di classe \(\d+\)\. Bonus di status \+14 ai danni del Soffio di Drago\./);
        expect(html).toContain('Comprende il danno della Furia (+2)');
        expect(html).toContain('Si sommano ai PF temporanei della Furia');
        expect(html).toContain('La tua CA, come dice il talento');
        expect(html).toContain('Frequenza: una volta ogni 10 minuti');
        context.language = 'en';
        expect(render(c)).toContain('Frequency: once per 10 minutes');
        // Furia Draconica: il danno della Furia (+16 fuoco) è un addendo a parte, nel testo e nel pulsante del danno
        const empowered = { ...c, activeRage: { ...c.activeRage!, instinctEmpowered: true } } as Character;
        const jaws = render(empowered).split('data-strike="jaws"')[1].split('</li>')[0];
        expect(jaws).toContain('Includes your extra damage from Rage (+16)');
        expect(jaws).toMatch(/ \+ 16/);
        expect(jaws).toMatch(/2d12\+12\+2d6\+16/);
    });

    // Lotto 2: la fonte (talento o eredità) e la frequenza del talento, nell'anteprima e nella forma attiva
    it('Spirit Guide Form: «Da: …» e «Frequenza: una volta al giorno», anche a forma attiva', async () => {
        const { getBattleFormsByFamily } = await import('../../data/battleForms');
        const { activateBattleForm } = await import('../../utils/battleFormState');
        const c = m.pc(14, 'spirit-guide-form', 14);
        context.language = 'it';
        const preview = render(c);
        expect(preview).toContain('data-granted-by="Spirit Guide Form"');
        expect(preview).toContain('Da: Forma della Guida Spirituale · Frequenza: una volta al giorno');
        const def = getBattleFormsByFamily('Spirit Guide Form')[0];
        const on = activateBattleForm(c, { formId: def.id, rank: def.rank, source: 'feat', grantedBy: 'Spirit Guide Form' });
        const active = render(on);
        expect(active).toContain('· Forma della Guida Spirituale</div>');
        expect(active).toContain('Frequenza: una volta al giorno');
        context.language = 'en';
        expect(render(on)).toContain('Frequency: once per day');
    });

    it('Kitsune dei Campi Oscuri senza talenti: la volpe come Forma di Parassita al 1°, «Da:» l\'eredità, nessuna frequenza', async () => {
        const { getHeritages } = await import('../../data/pf2e-loader');
        const c = { ...m.pc(1, 'none', 99), feats: [], heritageId: getHeritages().find(h => h.name === 'Dark Fields Kitsune')!.id } as Character;
        context.language = 'it';
        const html = render(c);
        expect(selectAfter(html, 'Forma')).toMatch(/^<select[^>]*><option[^>]*>Forma di Parassita<\/option>$/);
        expect(html).toMatch(/data-granted-by="Dark Fields Kitsune"[^>]*>Da: Kitsune [^<]+</);
        expect(html).not.toContain('Frequenza:');
    });

    // Animal Shape: «can use your humanoid form's AC if it's higher than what the animal form grants» (revisione #695, B2)
    it('Animal Shape attiva con la CA propria più alta: la CA mostrata è la sua, con quella della forma fra parentesi', async () => {
        const { getBattleFormsByFamily } = await import('../../data/battleForms');
        const { activateBattleForm } = await import('../../utils/battleFormState');
        const animal = getBattleFormsByFamily('Animal Form')[0];
        // bonus di oggetto alla CA: conta per la CA propria (10 + 30 + addestramento 0 senza armatura) e non per la forma (18 + 17 = 35)
        const armored = { ...m.pc(17, 'animal-shape', 17), buffs: [{ id: 'qa-armor', name: 'Armatura', bonus: 30, type: 'item', selector: 'ac' }] } as unknown as Character;
        const on = activateBattleForm(armored, { formId: animal.id, rank: 5, source: 'feat' });
        const acCell = (html: string) => html.split('data-stat="ac"')[1]?.split('</div>')[0] ?? '';
        context.language = 'it';
        const it = render(on);
        expect(acCell(it)).toContain('data-ac-own="true"');
        expect(acCell(it)).toContain('La tua CA, più alta di quella della forma (35)');
        expect(it).not.toContain('Sostituisce la tua CA');
        context.language = 'en';
        expect(acCell(render(on))).toContain('Your own AC, higher than the form&#x27;s (35)');
        // senza il bonus: resta la CA della forma con la sua formula
        const plain = render(activateBattleForm(m.pc(17, 'animal-shape', 17), { formId: animal.id, rank: 5, source: 'feat' }));
        expect(acCell(plain)).not.toContain('data-ac-own');
        expect(acCell(plain)).toContain('>35<');
    });
});
