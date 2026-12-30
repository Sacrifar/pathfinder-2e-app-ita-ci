/**
 * Banco, controlli su tutti i dati, punto 4: collegamenti. Ogni talento, incantesimo, azione, oggetto o effetto che le regole e i dati citano è
 * una voce del catalogo grezzo ed è caricato dall'app; ogni nome mostrato al posto di un collegamento è un nome, non un codice; ogni etichetta
 * italiana scritta a mano nomina la voce a cui punta. Gli scarti noti stanno uno per uno in `eccezioniLegami.ts`.
 */
import { describe, expect, it } from 'vitest';
import { getAncestryById } from '../../data';
import { fixKnownAncestrySystem } from '../../data/errataSystem';
import { DEVOTION_SPELL_SOURCES } from '../../data/devotionSpellSources';
import { INNATE_SPELL_SOURCES, type InnateSpellGrant } from '../../data/innateSpellSources';
import { cleanDescriptionForDisplay, getActions, getAncestries, getArmor, getBackgrounds, getClasses, getConditions, getFeatById, getFeats, getGear, getHeritages, getShields, getSpells, getWeapons } from '../../data/pf2e-loader';
import { ID_GREZZO, bersaglio, cartellaDi, collegamenti, etichette, paroleEstranee, pendenti } from './collegamenti';
import { fuoriRegistro } from './eccezioni';
import { ETICHETTE_LEGAMI, LEGAMI_PENDENTI, NON_CARICATI } from './eccezioniLegami';
import { descrizione, grezzi, tabellaIt, type Grezzo } from './grezzi';

const PACCHETTI = ['feats', 'spells', 'equipment', 'actions', 'conditions', 'backgrounds', 'class-features', 'ancestry-features', 'heritages', 'ancestries', 'classes', 'deities', 'familiar-abilities'];
const tutte = (): (readonly [string, Grezzo])[] => PACCHETTI.flatMap(p => grezzi(p).map(v => [`${p}/${v._id} ${v.name}`, v] as const));

/** Gli `_id` caricati dall'app, per cartella */
function caricati(): Record<string, Set<string>> {
    const id = (voci: readonly { id: string; rawId?: string }[]): string[] => voci.map(v => v.rawId ?? v.id);
    return {
        feats: new Set(id(getFeats())), spells: new Set(id(getSpells())), actions: new Set(id(getActions())), conditions: new Set(id(getConditions())),
        equipment: new Set([...id(getWeapons()), ...id(getArmor()), ...id(getShields()), ...id(getGear())]),
        heritages: new Set(id(getHeritages())), ancestries: new Set(id(getAncestries())), classes: new Set(id(getClasses())), backgrounds: new Set(id(getBackgrounds())),
    };
}

describe('banco dati: collegamenti', () => {
    it('la Ninfa legge la regola dell’oggetto legato senza un privilegio inesistente', () => {
        const nymph = getAncestryById('Nymph')!;
        expect.soft(nymph.featureNames ?? []).not.toContain('Bonded Item');
        expect.soft(nymph.description).toMatch(/Bonded Item.*drained 1.*24.hour/is);
        expect.soft(nymph.descriptionIt).toMatch(/Oggetto Legato.*Risucchiato 1.*24 ore/is);
    });

    it('regole e dati citano solo voci che esistono', () => {
        let esaminati = 0;
        const trovati: Record<string, string[]> = {};
        for (const [nome, voce] of tutte()) {
            esaminati += collegamenti(voce).filter(c => c.sede !== 'descrizione').length;
            const p = pendenti(voce.type === 'ancestry' ? { ...voce, system: fixKnownAncestrySystem(voce.name, voce.system) } : voce);
            if (p.length) trovati[nome] = p;
        }
        expect(esaminati).toBeGreaterThan(4000);
        expect(fuoriRegistro(trovati, LEGAMI_PENDENTI, /./)).toEqual([]);
    });

    it('la voce concessa, offerta o citata dai dati è caricata dall\'app', () => {
        const app = caricati();
        for (const [pacchetto, voci] of Object.entries(app)) expect(voci.size, pacchetto).toBeGreaterThan(20);
        let esaminati = 0;
        const trovati: Record<string, string[]> = {};
        for (const [nome, voce] of tutte()) for (const c of collegamenti(voce)) {
            const dentro = app[cartellaDi(c.pacchetto)], meta = bersaglio(c);
            if (c.sede === 'descrizione' || !dentro || !meta) continue;
            esaminati++;
            if (!dentro.has(meta._id)) (trovati[`${c.pacchetto}/${meta._id} ${meta.name}`] ??= []).push(nome);
        }
        expect(esaminati).toBeGreaterThan(2500);
        expect(fuoriRegistro(trovati, NON_CARICATI, /./)).toEqual([]);
    });

    it.each(['en', 'it'] as const)('al posto di un collegamento si legge un nome, mai un codice (%s)', lingua => {
        const testi: Record<string, string> = {};
        if (lingua === 'en') for (const [nome, voce] of tutte()) testi[nome] = descrizione(voce);
        else for (const t of ['feats', 'spells', 'equipment', 'equipment-combat', 'actions', 'conditions', 'backgrounds']) for (const [id, html] of Object.entries(tabellaIt(t).descriptions)) testi[`${t}/${id}`] = html;
        const conLegami = Object.entries(testi).filter(([, html]) => /Compendium\./.test(html));
        expect(conLegami.length).toBeGreaterThan(5000);
        const codici = conLegami.flatMap(([nome, html]) => { const m = ID_GREZZO.exec(cleanDescriptionForDisplay(html, lingua)); return m ? [`${nome}: «${m[0]}»`] : []; });
        expect(codici).toEqual([]);
    });

    it('l\'etichetta italiana di un collegamento nomina la voce a cui punta', () => {
        const nomi: Record<string, Record<string, string>> = Object.fromEntries(['feats', 'spells', 'actions', 'conditions', 'backgrounds'].map(t => [t, tabellaIt(t).names]));
        nomi.equipment = { ...tabellaIt('equipment-combat').names, ...tabellaIt('equipment').names };
        let esaminate = 0;
        const trovati: Record<string, string[]> = {};
        for (const t of ['feats', 'spells', 'equipment', 'equipment-combat', 'actions', 'conditions', 'backgrounds']) for (const [id, html] of Object.entries(tabellaIt(t).descriptions)) for (const e of etichette(html)) {
            const meta = bersaglio(e), tabella = nomi[cartellaDi(e.pacchetto)];
            const nome = tabella?.[meta?.name ?? e.voce] ?? tabella?.[meta?._id ?? e.voce];
            if (!nome) continue;
            esaminate++;
            if (paroleEstranee(e.etichetta, nome).length) (trovati[`${t}/${id}`] ??= []).push(`«${e.etichetta}» per «${nome}»`);
        }
        expect(esaminate).toBeGreaterThan(1000);
        expect(fuoriRegistro(trovati, ETICHETTE_LEGAMI, /./)).toEqual([]);
    });

    it('le tabelle a mano degli incantesimi concessi citano fonti e incantesimi caricati', () => {
        const spells = caricati().spells;
        const fissi = (s: unknown): InnateSpellGrant[] => Array.isArray(s) ? s as InnateSpellGrant[] : [];
        const concessi = [
            ...Object.entries(INNATE_SPELL_SOURCES).flatMap(([k, s]) => [...fissi(s.spells), ...fissi(s.fixedSpells)].map(g => [`innati ${k} ${s.name}`, g.spellId] as const)),
            ...Object.entries(DEVOTION_SPELL_SOURCES).flatMap(([k, s]) => s.devotionSpell ? [[`devozione ${k}`, s.devotionSpell.spellId] as const] : []),
        ];
        expect(concessi.length).toBeGreaterThan(200);
        expect(concessi.filter(([, id]) => !spells.has(id)).map(([k, id]) => `${k}: ${id}`)).toEqual([]);
        // «zodiac-bound» è la scelta del segno, comune ai background zodiacali: non è una voce del catalogo
        const fonti = new Set([...tutte().map(([, v]) => v._id), 'zodiac-bound']);
        expect(Object.entries(INNATE_SPELL_SOURCES).filter(([k]) => !fonti.has(k)).map(([k, s]) => `${k} ${s.name}`)).toEqual([]);
        expect(Object.keys(DEVOTION_SPELL_SOURCES).filter(k => !getFeatById(k))).toEqual([]);
    });
});

describe('banco dati: i controlli dei collegamenti diventano rossi', () => {
    const voce = (system: Record<string, unknown>): Pick<Grezzo, 'system'> => ({ system });
    const concede = (uuid: string) => voce({ rules: [{ key: 'GrantItem', uuid }] });

    it('una voce che non esiste, per nome, per codice o per pacchetto', () => {
        expect(pendenti(concede('Compendium.pf2e.feats-srd.Item.Double Slice'))).toEqual([]);
        expect(pendenti(concede('Compendium.pf2e.feats-srd.Item.Double Slicee'))).toEqual(['regola: feats-srd «Double Slicee»']);
        expect(pendenti(concede('Compendium.pf2e.inventato.Item.Double Slice'))).toEqual(['regola: inventato «Double Slice»']);
        expect(pendenti(voce({ items: { a: { uuid: 'Compendium.pf2e.classfeatures.Item.Nessuno' } } }))).toEqual(['dato: classfeatures «Nessuno»']);
        expect(pendenti(voce({ rules: [{ key: 'ChoiceSet', choices: [{ value: 'Compendium.pf2e.spells-srd.Item.Nessuno' }] }] }))).toEqual(['regola: spells-srd «Nessuno»']);
    });

    it('le descrizioni e l\'effetto di Foundry sul token non contano', () => {
        expect(pendenti(voce({ description: { value: '@UUID[Compendium.pf2e.feats-srd.Item.Nessuno]' }, selfEffect: { uuid: 'Compendium.pf2e.feat-effects.Item.Nessuno' } }))).toEqual([]);
    });

    it('un codice al posto del nome', () => {
        expect(ID_GREZZO.test('Ottieni jGTRRCqxn1FIBxE2 una volta')).toBe(true);
        expect(ID_GREZZO.test('Ottieni Inno di Guarigione una volta (straordinariamente)')).toBe(false);
    });

    it('un\'etichetta che nomina un\'altra voce, non una coniugata', () => {
        expect(paroleEstranee('Artigli di Drago', 'Raffica di Artigli')).toEqual(['drago']);
        expect(paroleEstranee('Cerchi', 'Cercare')).toEqual([]);
        expect(paroleEstranee('Scateni la tua Psiche', 'Scatenare la Psiche')).toEqual([]);
        expect(paroleEstranee('Garanzia (Furto)', 'Garanzia')).toEqual([]);
        expect(etichette('@UUID[Compendium.pf2e.actionspf2e.Item.Seek]{Cerchi}')).toEqual([{ pacchetto: 'actionspf2e', voce: 'Seek', etichetta: 'Cerchi' }]);
    });
});
