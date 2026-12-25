// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getSpells } from '../data';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { canMakeSignatureSpell } from '../utils/spellsPanelState';
import { incantesimo, personaggio } from './personaggioTestUtils';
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

it.each([
    ['muse_warrior', 'Fear', 'Paura', 'desktop'],
    ['muse_enigma', 'Sure Strike', 'Colpo Sicuro', 'attuale'],
    ['muse_zoophonia', 'Summon Animal', 'Evoca Animale', 'nuova'],
])('%s, %s (%s, %s) si spunta, si salva e si toglie senza perdere la concessione', async (musa, name, nome, vista) => {
    if (vista !== 'desktop') {
        localStorage.setItem('pf2e-mobile-ui', vista);
        const match = window.matchMedia.bind(window);
        vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
    }
    const apri = async () => {
        if (vista === 'desktop') await scheda('spells');
        else if (vista === 'attuale') await premi('[role="tab"][id$="-spells"]');
        else await premi(conTesto('.phone-dock button', 'Magia'));
    };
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
