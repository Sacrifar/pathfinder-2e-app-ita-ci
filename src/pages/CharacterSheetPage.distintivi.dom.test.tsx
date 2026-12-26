// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getSpells } from '../data';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { canMakeSignatureSpell } from '../utils/spellsPanelState';
import { addSpellToEsotericPolymathBook, setEsotericPolymathDailyPreparation } from '../utils/esotericPolymath';
import { incantesimo, personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, riapri, salvato, scheda, tutti, uno } from './schedaVeraTestUtils';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

beforeEach(preparaPagina);
afterEach(chiudiPagina);

const casella = (id: string, grado = 1) => `#spell-rank-rows-${grado} [data-testid="signature-${id}"]`;
const prima = (nome: string) => conTesto('#spell-rank-rows-1 .spell-row', nome);
const bardo = (musa: string, level = 3) => personaggio('Bard', { level, classSpecializationId: musa },
    c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [incantesimo('Soothe')] } }));

function vistaIncantesimi(vista: string) {
    if (vista !== 'desktop') {
        localStorage.setItem('pf2e-mobile-ui', vista);
        const match = window.matchMedia.bind(window);
        vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
    }
    return async () => {
        if (vista === 'desktop') await scheda('spells');
        else if (vista === 'attuale') await premi('[role="tab"][id$="-spells"]');
        else await premi(conTesto('.phone-dock button', 'Magia'));
    };
}

it.each([
    ['muse_warrior', 'Fear', 'Paura', 'desktop'],
    ['muse_enigma', 'Sure Strike', 'Colpo Sicuro', 'attuale'],
    ['muse_zoophonia', 'Summon Animal', 'Evoca Animale', 'nuova'],
])('%s, %s (%s, %s) si spunta, si salva e si toglie senza perdere la concessione', async (musa, name, nome, vista) => {
    const apri = vistaIncantesimi(vista);
    const id = incantesimo(name);
    await apriScheda(bardo(musa));
    await apri();
    expect(canMakeSignatureSpell(salvato(), id)).toBe(true);
    expect(prima(nome).querySelector('.spell-remove-btn')).toBeNull();
    const input = () => uno<HTMLInputElement>(casella(id));
    expect(input().disabled).toBe(false);
    expect(input().getAttribute('aria-label')).toBe(`Incantesimo distintivo: ${nome}`);
    await premi(input());
    expect(salvato().spellcasting?.signatureSpells).toEqual([id]);
    expect(prima(nome).querySelector('.signature-icon')).toBeTruthy();
    expect(uno<HTMLInputElement>(casella(incantesimo('Soothe'))).disabled).toBe(true);
    await riapri();
    await apri();
    expect(input().checked).toBe(true);
    expect(input().disabled).toBe(false);
    await premi(input());
    expect(salvato().spellcasting?.signatureSpells).toEqual([]);
    expect(prima(nome).querySelector('.locked-icon')).toBeTruthy();
    expect(prima(nome).querySelector('.spell-remove-btn, .signature-icon')).toBeNull();
    await premi(casella(incantesimo('Soothe')));
    expect(canMakeSignatureSpell(salvato(), id)).toBe(false);
    expect(tutti(casella(id))).toHaveLength(0);
    await premi(casella(incantesimo('Soothe')));
    expect(input().disabled).toBe(false);
});

function pauraOggi(classe: string, scelte: string[] = []) {
    const paura = incantesimo('Fear');
    // Paura è già appresa quando si sceglie Evoluzione Arcana, altrimenti sarebbe una concessione temporanea.
    const pg = personaggio(classe, { level: 5, classSpecializationId: classe === 'Bard' ? 'muse_polymath' : 'bloodline_imperial' },
        c => ({ ...c, feats: [...c.feats, classe === 'Bard' ? talento('Esoteric Polymath', 2)
            : { ...talento('Arcane Evolution', 4), choiceMap: { dailySpell: paura } }],
            spellcasting: { ...c.spellcasting!, knownSpells: [paura, ...['Sleep', 'Invisibility', 'Slow'].map(incantesimo)], signatureSpells: scelte },
        }));
    return classe === 'Bard' ? setEsotericPolymathDailyPreparation(pg, paura) : pg;
}

it.each([
    ['Sorcerer', 'desktop', false], ['Sorcerer', 'attuale', false],
    ['Sorcerer', 'desktop', true], ['Sorcerer', 'nuova', true],
    ['Bard', 'desktop', false], ['Bard', 'nuova', false],
] as const)('%s, %s, Paura del giorno (già scelta: %s) si può spuntare e riaprire', async (classe, vista, scelta) => {
    const apri = vistaIncantesimi(vista);
    const paura = incantesimo('Fear');
    const input = () => uno<HTMLInputElement>(casella(paura));
    await apriScheda(pauraOggi(classe, scelta ? [paura] : []));
    await apri();
    expect(salvato().spellcasting?.grantedSpells ?? []).not.toContain(paura);
    if (scelta) {
        expect(input().checked).toBe(true);
        await premi(input());
        expect(salvato().spellcasting?.signatureSpells).toEqual([]);
    }
    expect(prima('Paura').querySelector('.signature-icon')).toBeTruthy();
    expect(canMakeSignatureSpell(salvato(), paura)).toBe(true);
    expect(input()).toMatchObject({ checked: false, disabled: false, title: 'Rendi incantesimo distintivo' });
    await premi(input());
    expect(input()).toMatchObject({ checked: true, disabled: false, title: 'Rimuovi da incantesimi distintivi' });
    expect(salvato().spellcasting?.signatureSpells).toEqual([paura]);
    await riapri();
    await apri();
    expect(input().checked).toBe(true);
    expect(uno('.signature-spells-badge').textContent).toContain('1/3');

    if (vista === 'desktop') await premi('.survival-actions .survival-action-btn');
    else if (vista === 'attuale') {
        await premi('[role="tab"][id$="-defense"]');
        await premi(conTesto('.mobile-wide-button', 'Riposo e recupero'));
    } else {
        await premi(conTesto('.phone-dock button', 'Altro'));
        await premi(conTesto('.phone-links button', 'Riposo'));
    }
    await premi(tutti('.rest-modal-container .modal-tab')[1]);
    await premi('.rest-action-btn.success');
    if (classe === 'Bard') {
        expect(salvato().spellbook?.esotericPolymath?.dailyPreparation).toBeNull();
        if (vista !== 'desktop') await apri();
        await premi('.esoteric-polymath-btn');
        await premi(conTesto('.esoteric-tab', 'Preparazione'));
        await premi(conTesto('.esoteric-spell-item', 'Sonno'));
        await premi('.modal-actions .btn-primary');
    } else {
        if (vista === 'desktop') await premi('[data-testid*="arcane-evolution-spell-"]');
        else {
            if (vista === 'attuale') await premi('[role="tab"][id$="-build"]');
            else await premi(conTesto('.phone-links button', 'Creazione e livelli'));
            await premi(conTesto('button.mobile-build-choice', 'Paura ('));
        }
        await premi(conTesto('.plan-choice-list button', 'Sonno ('));
        await premi('.plan-choice-modal .modal-btn-primary');
        if (vista !== 'desktop') await apri();
    }
    expect(prima('Sonno').querySelector('.signature-icon')).toBeTruthy();
    expect(uno<HTMLInputElement>(casella(incantesimo('Sleep')))).toMatchObject({
        checked: false, disabled: true, title: 'Hai già un incantesimo distintivo di questo grado',
    });
    expect(input().checked).toBe(true);
    expect(prima('Paura').querySelector('.signature-icon')).toBeTruthy();
    await premi(input());
    expect(prima('Paura').querySelector('.signature-icon')).toBeNull();
});

it.each([['Sorcerer', 'desktop'], ['Bard', 'attuale']])('%s, %s, posti esauriti con Paura distintiva solo per oggi', async (classe, vista) => {
    const apri = vistaIncantesimi(vista);
    await apriScheda(pauraOggi(classe, ['Sleep', 'Invisibility', 'Slow'].map(incantesimo)));
    await apri();
    expect(prima('Paura').querySelector('.signature-icon')).toBeTruthy();
    expect(uno<HTMLInputElement>(casella(incantesimo('Fear')))).toMatchObject({
        checked: false, disabled: true, title: 'Limite incantesimi distintivi raggiunto',
    });
});

it.each(['desktop', 'attuale'])('%s, i distintivi permanenti restano fissi anche con la preparazione del libro', async vista => {
    const apri = vistaIncantesimi(vista);
    const sacro = incantesimo('Infuse Vitality'), forma = incantesimo('Pest Form'), nonMorto = incantesimo('Summon Undead');
    const pg = personaggio('Bard', { level: 8, feats: [
        talento('Esoteric Polymath', 2), talento('Faceless Trickster', 8), talento('Reanimator Dedication', 2),
        talento('Hallowed Necromancer Dedication', 4),
        { ...talento('Sacred Spells', 6), choiceMap: { sacredSpell0: sacro } },
    ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [nonMorto, forma] } }));
    await apriScheda(setEsotericPolymathDailyPreparation(pg, forma));
    await apri();
    expect(salvato().spellbook?.esotericPolymath?.dailyPreparation).toBe(forma);
    for (const id of [sacro, forma, nonMorto]) {
        const input = uno<HTMLInputElement>(casella(id));
        expect(input).toMatchObject({ checked: true, disabled: true });
        expect(input.title).toBe(id === nonMorto ? 'Incantesimo distintivo di Dedizione del Rianimatore, oltre ai soliti'
            : 'Questo incantesimo è distintivo automaticamente e non occupa un posto.');
    }
});

it('sul telefono un prestito dal libro resta senza casella', async () => {
    const apri = vistaIncantesimi('attuale');
    const id = incantesimo('Soothe');
    const pg = addSpellToEsotericPolymathBook(pauraOggi('Bard'), id, true);
    await apriScheda(setEsotericPolymathDailyPreparation(pg, id));
    await apri();
    expect(prima('Lenire').querySelector('.spell-row-signature, .signature-icon')).toBeNull();
});

it('Faceless Trickster lascia liberare il posto di una scelta precedente, poi resta fisso', async () => {
    const forma = incantesimo('Pest Form');
    await apriScheda(personaggio('Bard', { level: 8, feats: [talento('Faceless Trickster', 8)] },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [forma], signatureSpells: [forma] } })));
    await scheda('spells');
    expect(uno('.signature-spells-badge').textContent).toContain('1/4');
    await premi(casella(forma));
    expect(uno('.signature-spells-badge').textContent).toContain('0/4');
    expect(uno<HTMLInputElement>(casella(forma))).toMatchObject({ checked: true, disabled: true });
});

it('sotto il 3° la musa non offre una scelta', async () => {
    await apriScheda(bardo('muse_warrior', 2));
    await scheda('spells');
    expect(prima('Paura').querySelector('.spell-row-signature input')).toBeNull();
});

it.each([
    ['Sorcerer', { classSpecializationId: 'bloodline_imperial' }],
    ['Oracle', { classSpecializationId: 'mystery_ancestors' }],
    ['Psychic', { psychicConsciousMind: 'the-distant-grasp' }],
    ['Witch', { classSpecializationId: 'the-resentment' }],
] as const)('%s, concessioni di classe nel repertorio e libro dei preparati', async (cls, scelte) => {
    await apriScheda(personaggio(cls, { level: 5, ...scelte }));
    await scheda('spells');
    const c = salvato();
    const concessi = c.spellcasting!.grantedSpells!;
    const id = concessi.find(id => getSpells().some(s => s.id === id && s.rank === 1))!;
    expect(id).toBeTruthy();
    if (cls === 'Witch') {
        expect(tutti('.spell-row-signature input')).toHaveLength(0);
        return;
    }
    expect(canMakeSignatureSpell(c, id)).toBe(true);
    await premi(casella(id));
    expect(salvato().spellcasting?.signatureSpells).toEqual([id]);
    await premi(casella(id));
    expect(salvato().spellcasting?.signatureSpells).toEqual([]);
    expect(uno<HTMLInputElement>(casella(id)).checked).toBe(false);
});
