// @vitest-environment happy-dom
/**
 * Un recupero ridà i punti scritti nella regola e non di più, anche quando dopo l'ultima spesa è arrivata una fonte nuova: Rifocalizzarsi
 * ne ridà 1 (Player Core p. 298), come Consume Thrall, Infuse Void e Linked Focus. Coi pulsanti veri del Riposo, o con le funzioni dei pannelli.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { addThralls, applyInfuseVoidFocus, consumeThrall, getThralls, refocusNecromancer } from '../../utils/necromancerThralls';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from '../../utils/secondaryClassView';
import { spendDrainBondedItem } from '../../utils/wizardBond';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const riaperto = (c: Character): Character => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const punti = (c: Character) => `${c.spellcasting?.focusPool?.current ?? 0}/${c.spellcasting?.focusPool?.max ?? 0}`;
/** Come i comandi che spendono: scrivono solo `current` */
const spendi = (c: Character, quanti: number): Character => {
    const pool = c.spellcasting!.focusPool!;
    return salva({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...pool, current: pool.current - quanti } } });
};
const a = (c: Character, level: number) => salva({ ...c, level });

/** «Refocus» premuto davvero */
async function rifocalizza(c: Character): Promise<Character> {
    let dopo: Character | undefined;
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={x => { dopo = x; }} initialTab="short" /></LanguageProvider>); });
    const pulsante = Array.from(container.querySelectorAll<HTMLButtonElement>('button.rest-action-btn')).find(b => (b.textContent ?? '').trim() === 'Refocus');
    await act(async () => { pulsante?.click(); });
    await act(async () => { root.render(null); });
    expect(dopo, 'Rifocalizzarsi si può premere').toBeTruthy();
    return salva(dopo!);
}

describe.each(['slug', '_id'] as const)('Un recupero dopo una fonte nuova (%s)', come => {
    const voce = (slug: string, level: number, slotType: CharacterFeat['slotType'] = 'class'): CharacterFeat =>
        ({ featId: come === '_id' ? getFeatById(slug)!.rawId! : slug, source: 'class', slotType, level });
    const pg = (classe: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
        riaperto(salva({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level, feats, ...extra } as Character));

    /** 1/3 prima, 2/3 dopo il primo recupero (anche riaprendo, scendendo al 1° e risalendo), 3/3 dopo il secondo */
    async function unoPerVolta(prima: Character, recupera: (c: Character) => Promise<Character> | Character) {
        expect(punti(prima)).toBe('1/3');
        const dopo = await recupera(prima);
        expect(punti(dopo)).toBe('2/3');
        expect(punti(riaperto(dopo))).toBe('2/3');
        expect(punti(a(riaperto(a(dopo, 1)), dopo.level))).toBe('2/3');
        expect(punti(await recupera(riaperto(dopo)))).toBe('3/3');
        // Dalla scheda riaperta e passata dal 1° livello è lo stesso
        expect(punti(await recupera(a(riaperto(a(prima, 1)), prima.level)))).toBe('2/3');
    }

    it('Bardo di 3° a 0/2, al 4° prende Hymn of Healing', async () => {
        const speso = spendi(pg('Bard', 3, [voce('lingering-composition', 1)]), 2);
        expect(punti(speso)).toBe('0/2');
        await unoPerVolta(salva({ ...speso, level: 4, feats: [...speso.feats, voce('hymn-of-healing', 4)] }), rifocalizza);
        // Già nel piano: arriva salendo di livello
        const inPiano = spendi(pg('Bard', 3, [voce('lingering-composition', 1), voce('hymn-of-healing', 4)]), 2);
        await unoPerVolta(a(inPiano, 4), rifocalizza);
    });

    it('Guerriero di 5° a 0/2 con due Dedizioni, all\'8° la terza', async () => {
        const speso = spendi(pg('Fighter', 5, [voce('blessed-one-dedication', 2), voce('shadowcaster-dedication', 4)]), 2);
        expect(punti(speso)).toBe('0/2');
        await unoPerVolta(salva({ ...speso, level: 8, feats: [...speso.feats, voce('cultivator-dedication', 8)] }), rifocalizza);
    });

    it('Bardo di 14° a 0/3, Hymn of Healing cambiato con Soothing Ballad', async () => {
        const speso = spendi(pg('Bard', 14, [voce('lingering-composition', 1), voce('hymn-of-healing', 14)]), 3);
        expect(punti(speso)).toBe('0/3');
        await unoPerVolta(salva({ ...speso, feats: [...speso.feats.filter(f => f.level !== 14), voce('soothing-ballad', 14)] }), rifocalizza);
    });

    const OSSA = '4Y2Bt7bvuOeptAqS'; // Grim Fascination: Bone, il secondo incantesimo della tomba dopo Necrotic Bomb
    const DOPPIA = { secondaryClassId: getClassIdByName('Necromancer')!, secondaryClassSpecializationId: OSSA,
        variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } };
    const NEGROMANTI = [['prima classe', 'Necromancer', 'class', { classSpecializationId: OSSA }], ['seconda classe', 'Fighter', 'secondClass', DOPPIA]] as const;
    /** Un comando del pannello del Negromante, che da seconda classe lavora sulla sua vista */
    const dalPannello = (comando: (c: Character) => Character) => (c: Character): Character => {
        const vista = secondaryClassModalView(c);
        return salva(vista ? applySecondaryClassModalUpdate(c, comando(vista)) : comando(c));
    };

    describe('Negromante di 3° a 0/2, al 4° prende Deathly Scream', () => {
        it.each(NEGROMANTI)('%s', async (_, classe, casella, extra) => {
            const speso = spendi(pg(classe, 3, [], extra), 2);
            expect(punti(speso)).toBe('0/2');
            const prima = salva({ ...speso, level: 4, feats: [...speso.feats, voce('deathly-scream', 4, casella)] });
            await unoPerVolta(prima, dalPannello(refocusNecromancer));
            await unoPerVolta(prima, dalPannello(applyInfuseVoidFocus));
            await unoPerVolta(prima, rifocalizza);
            // Un servitore distrutto ne ridà due
            const conServitori = dalPannello(c => addThralls(c, 3, 'medium'))(prima);
            expect(punti(dalPannello(c => refocusNecromancer(c, getThralls(c)[0].id))(conServitori))).toBe('3/3');
            // Consume Thrall vuole la riserva vuota: qui il punto nuovo è già speso
            expect(punti(dalPannello(c => consumeThrall(c, getThralls(c)[0].id))(spendi(conServitori, 1)))).toBe('1/3');
        });
    });

    it('Mago: Linked Focus ne ridà uno', () => {
        const speso = spendi(pg('Wizard', 7, [voce('linked-focus', 4), voce('blessed-one-dedication', 2)],
            { classSpecializationId: 'E4GZDMn4DYk6qSEV' }), 2); // School of Battle Magic: il suo incantesimo di scuola dà il primo punto
        expect(punti(speso)).toBe('0/2');
        const prima = salva({ ...speso, level: 8, feats: [...speso.feats, voce('shadowcaster-dedication', 8)] });
        expect(punti(prima)).toBe('1/3');
        const dopo = riaperto(salva(spendDrainBondedItem(prima, true)!));
        expect(punti(dopo)).toBe('2/3');
        expect(punti(a(riaperto(a(dopo, 1)), 8))).toBe('2/3');
    });

    /** Riserva a 3 con quattro fonti, 1/3: togliere la fonte di prima `vecchia` non si porta via il punto recuperato, in qualunque ordine */
    describe('Riserva a 3 e una quarta fonte: il punto recuperato resta', () => {
        async function resta(prima: Character, vecchia: string, recupera: (c: Character) => Promise<Character> | Character) {
            const senza = (c: Character) => salva({ ...c, feats: c.feats.filter(f => getFeatById(f.featId)?.id !== getFeatById(vecchia)!.id) });
            expect(punti(prima)).toBe('1/3');
            expect(punti(senza(prima))).toBe('2/3');
            const dopo = await recupera(prima);
            expect(punti(dopo)).toBe('2/3');
            expect(punti(senza(dopo)), 'recuperato, poi tolta').toBe('3/3');
            expect(punti(senza(riaperto(dopo))), 'recuperato e riaperto, poi tolta').toBe('3/3');
            expect(punti(senza(a(riaperto(a(dopo, 1)), dopo.level))), 'recuperato e passato dal 1°, poi tolta').toBe('3/3');
            expect(punti(await recupera(senza(prima))), 'tolta, poi recuperato').toBe('3/3');
        }

        it.each(NEGROMANTI)('Negromante di 2° con Deathly Scream, al 4° Muscle Barrier (%s)', async (_, classe, casella, extra) => {
            const speso = spendi(pg(classe, 2, [voce('deathly-scream', 2, casella), voce('muscle-barrier', 4, casella)], extra), 2);
            expect(punti(speso)).toBe('1/3');
            for (const recupera of [dalPannello(refocusNecromancer), dalPannello(applyInfuseVoidFocus), rifocalizza]) await resta(a(speso, 4), 'deathly-scream', recupera);
        });

        it('Bardo di 5° con due Dedizioni, al 7° Hymn of Healing', async () => {
            const speso = spendi(pg('Bard', 5, [voce('blessed-one-dedication', 2), voce('shadowcaster-dedication', 4), voce('hymn-of-healing', 7)]), 2);
            expect(punti(speso)).toBe('1/3');
            await resta(a(speso, 7), 'blessed-one-dedication', rifocalizza);
        });

        it('Mago di 7°, all\'8° la terza Dedizione: Linked Focus', async () => {
            const speso = spendi(pg('Wizard', 7, [voce('blessed-one-dedication', 2), voce('linked-focus', 4), voce('shadowcaster-dedication', 6), voce('cultivator-dedication', 8)],
                { classSpecializationId: 'E4GZDMn4DYk6qSEV' }), 2);
            expect(punti(speso)).toBe('1/3');
            await resta(a(speso, 8), 'blessed-one-dedication', c => salva(spendDrainBondedItem(c, true)!));
        });
    });

    it('la fonte nuova spesa anche lei, o una spesa sola: come prima', async () => {
        const base = pg('Bard', 3, [voce('lingering-composition', 1), voce('hymn-of-healing', 4)]);
        expect(punti(await rifocalizza(spendi(a(spendi(base, 2), 4), 1)))).toBe('1/3');
        expect(punti(await rifocalizza(a(spendi(base, 1), 4)))).toBe('3/3');
        // Recuperato in basso, il punto nuovo arriva pieno salendo
        expect(punti(a(await rifocalizza(spendi(base, 2)), 4))).toBe('2/3');
    });
});
