// @vitest-environment happy-dom
/**
 * Lotto 2P (controllo del browser sulla lingua, cause T29 e T26): pantheon, patti e filosofie con il nome italiano,
 * «Trucchetti psi» nei due modali dello Psichico e nessun identificativo grezzo per una giunzione salvata fuori dagli elementi scelti.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes } from '../../data';
import { getDeities } from '../../data/deities';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../../data/classSpecializations';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { PSYCHIC_CONSCIOUS_MINDS } from '../../utils/psychicConsciousMind';
import { describeSaveAdjustment, getSaveDegreeAdjustments } from '../../utils/saveDegreeUpgrades';
import { PsychicArchetypeModal } from './PsychicArchetypeModal';
import { PsychicModal } from './PsychicModal';
import { KineticistModal } from './KineticistModal';
import { buildLevelSections } from './levelSections';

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
        useLocalizedRawDescription: () => (x: { description: string }) => x.description,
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

const render = async (el: ReactElement) => { await act(async () => { root.render(el); }); };
const schermo = () => document.body.textContent ?? '';
const nulla = () => undefined;
const apri = async (testo: string) => {
    const pulsante = Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.includes(testo));
    if (!pulsante) throw new Error(`manca il pulsante «${testo}»`);
    await act(async () => { pulsante.click(); });
};

describe('Pantheon, patti, filosofie e nomi doppi (T29)', () => {
    it('i 14 nomi approvati arrivano al selettore delle divinità', () => {
        const attesi: Record<string, string> = {
            'Keepers of the Hearth': 'Custodi del Focolare',
            "The Laborer's Bastion": 'Il Baluardo del Lavoratore',
            'The Perplexing Jest': 'La Burla Sconcertante',
            'Demon Bringers': 'Portatori di Demoni',
            'Sovyrian Conclave': 'Conclave di Sovyrian',
            'Blooms of the Spreading Weald': 'Fioriture della Selva che si Espande',
            'Rivethun': 'Rivethun',
            'The Pandemonia': 'Le Pandemonie',
            'Prophecies of Kalistrade': 'Profezie di Kalistrade',
            'Sangpotshi': 'Sangpotshi',
            'Shoanti Animism': 'Animismo Shoanti',
            'Upion and Warrik': 'Upion e Warrik',
            'Mugura and Nrithu': 'Mugura e Nrithu',
            'Srikalis, Sritaming, and Sribaril': 'Srikalis, Sritaming e Sribaril',
        };
        const nomi = Object.fromEntries(getDeities().filter(d => d.name in attesi).map(d => [d.name, d.nameIt]));
        expect(nomi).toEqual(attesi);
    });

    it('nessun pantheon, patto o filosofia resta senza nome italiano', () => {
        const senza = getDeities().filter(d => ['Pantheons', 'Covenants', 'Philosophies'].some(g => d.categories.includes(g as never)) && !d.nameIt).map(d => d.name);
        expect(senza).toEqual([]);
    });
});

describe('Trucchetti psi nei modali dello Psichico (T26)', () => {
    const psichico = (extra: Partial<Character>) => recalculateCharacter({ ...createEmptyCharacter(), level: 5, ...extra } as Character);

    it('scheda di classe: la sezione si chiama «Trucchetti psi»', async () => {
        const c = psichico({ classId: classes.find(x => x.name === 'Psychic')!.id, psychicConsciousMind: PSYCHIC_CONSCIOUS_MINDS[0].id });
        await render(<PsychicModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await apri('Mente Cosciente');
        expect(schermo()).toContain('Trucchetti psi');
        expect(schermo()).not.toMatch(/Incantesimi Psi|Psi Incantesimi|Psi Cantrips/);
    });

    it('archetipo: titolo, mente conscia e carte dicono «Trucchetti psi»', async () => {
        await render(<PsychicArchetypeModal isOpen onClose={nulla} character={psichico({ classId: classes.find(x => x.name === 'Fighter')!.id, feats: [{ featId: 'psychic-dedication', level: 2, source: 'class', slotType: 'class' }] })} onCharacterUpdate={nulla} />);
        await apri('Mente');
        expect(schermo()).toContain('Mente Cosciente & Trucchetti psi');
        expect(schermo()).toContain('Trucchetti psi:');
        expect(schermo()).not.toMatch(/Psi Incantesimi|Psi Cantrips/);
        await apri('Talenti');
        expect(schermo()).toContain('un trucchetto psi standard');
        expect(schermo()).not.toMatch(/incantesim[oi] psi\b/i);
    });
});

describe('Voce del browser già corretta dal lotto 2I', () => {
    it('il suggerimento del tiro salvezza del Mago dice «Volontà Prodigiosa»', () => {
        const mago = { ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 17 } as Character;
        const riga = describeSaveAdjustment(getSaveDegreeAdjustments(mago).will, (k: string) => (itDict as Record<string, string>)[k] ?? k, 'it').join(' / ');
        expect(riga).toContain('Volontà Prodigiosa');
        expect(riga).not.toContain('Prodigious Will');
    });
});

describe('Giunzione salvata fuori dagli elementi scelti (T26, «junction»)', () => {
    const classId = () => getClassIdByName('Kineticist')!;
    const gate = (element: string) => getSpecializationsForClass(classId())[0].options.find(g => getKineticistElementFromGateId(g.id) === element)!.id;
    /** Cancello del fuoco con la giunzione dell'aria rimasta salvata (cambio di elemento): è lo scenario del controllo nel browser. */
    const cineta = () => ({ ...createEmptyCharacter(), classId: classId(), level: 5, kineticistGateMode: 'single', classSpecializationId: gate('fire'),
        kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_aura_junction'] } } }) as Character;
    const attesa = () => `${itDict['traits.air' as keyof typeof itDict]}: ${itDict['kineticist.junction.aura']}`;

    it('la riga del pianificatore dei livelli mostra il nome, non l\'identificativo', () => {
        const righe = buildLevelSections({ character: cineta(), t: (k: string) => (itDict as Record<string, string>)[k] ?? k, language: 'it',
            getName: (o: { name: string; nameIt?: string }) => o.nameIt || o.name, choiceSummary: () => '', ancestryName: '', className: 'Kineticist', secondaryClassName: null,
            backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
            onOpenSelection: nulla, openChoiceModal: nulla, onOpenPlanChoice: nulla });
        const riga = righe.flatMap(s => s.choices).find(c => c.id === 'kinetic-threshold-5-junction')!;
        expect(riga.value).toBe(attesa());
    });

    it('anche il modale del Cineticista mostra il nome', async () => {
        await render(<KineticistModal isOpen onClose={nulla} character={cineta()} onCharacterUpdate={nulla} />);
        expect(schermo()).toContain(attesa());
        expect(schermo()).not.toContain('junction');
    });
});
