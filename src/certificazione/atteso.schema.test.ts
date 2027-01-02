/**
 * Schema dell'atteso (fase 9, lotto L4): le tabelle vere passano, ogni guasto di forma, invariante o riferimento dà un errore
 * col suo percorso. Il contenuto contro i dati Foundry sta in atteso.test.ts e talenti.test.ts.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
    abilitaCanonica, abilitaDiVoceNota, caricaAtteso, componiAtteso, leggiGrezzo, validaFileTalenti, validaTabellaClasse,
    validaTabellaComune, CLASSI_ATTESE,
} from './atteso.schema';

const here = fileURLToPath(new URL('.', import.meta.url));
const grezzo = leggiGrezzo();
const talenti = (slug: string): any => {
    for (const file of grezzo.talenti as any[]) {
        const voce = file.feats.find((f: any) => f.slug === slug);
        if (voce) return voce;
    }
    throw new Error(`voce ${slug} assente`);
};
const guasta = <T>(base: T, guasto: (copia: any) => void): any => {
    const copia = structuredClone(base) as any;
    guasto(copia);
    return copia;
};
const atteso = (errori: string[], inizio: string) => expect(errori).toContainEqual(expect.stringContaining(inizio));

describe('istinti e doni condizionati', () => {
    it('rifiuta una soglia invertita e un talento di Furia ripetuto', () => {
        atteso(validaTabellaClasse(guasta(grezzo.barbarian, t => { t.subclasses[0].rage.damage[7] = 2; })), 'danni Ira');
        atteso(validaTabellaClasse(guasta(grezzo.barbarian, t => {
            const b = t.subclasses[5].bonusClassFeat.options;
            b[0] = b[1];
        })), 'scelte di Furia');
    });
    it('risolve ciascuna variante prima di controllare rango, identità, abilità e focalizzati', () => {
        const errore = (guasto: (s: any) => void, motivo: string) =>
            atteso(validaTabellaClasse(guasta(grezzo.sorcerer, t => guasto(t.subclasses[5]))), motivo);
        errore(s => { s.grants[0].rank = 9; }, 'manca dono di rango 0');
        errore(s => { s.grants[0].id = s.grants[1].id; }, 'dieci doni distinti');
        errore(s => { s.variants.divine.skill = 'arcana'; }, 'abilità esemplare');
        errore(s => { s.grants.at(-1).when = 'advanced-bloodline'; }, 'condizione dei focalizzati');
        errore(s => { s.grants[0].when = 'sconosciuta'; }, 'variante sconosciuta');
    });
});

describe('schema dell\'atteso: le tabelle vere', () => {
    it('caricano senza errori e sono intere', () => {
        const tabelle = caricaAtteso();
        const file = readdirSync(join(here, 'atteso')).filter(f => f.endsWith('.json') && f !== 'comune.json');
        expect(Object.keys(tabelle.classi).sort()).toEqual(file.map(f => basename(f, '.json')).sort());
        for (const tabella of Object.values(tabelle.classi)) expect(tabella.levels).toHaveLength(20);
        expect(Object.keys(tabelle.comune.formulas)).toHaveLength(17);
        // Almeno i 111 talenti da ladro e i 96 da bardo del progetto del banco (§2.3)
        expect(tabelle.talenti.size).toBeGreaterThanOrEqual(207);
        expect(tabelle.talenti.get('nimble-dodge')?.level).toBe(1);
    });

    it.each(CLASSI_ATTESE)('%s: quello che atteso.test non guarda nel JSON della classe', (chiave) => {
        const tabella = caricaAtteso().classi[chiave];
        const classe = JSON.parse(readFileSync(join(here, '..', 'data', 'pf2e', 'classes', `${chiave}.json`), 'utf8'));
        expect(tabella.class.slug).toBe(chiave);
        expect(`Pathfinder ${tabella.class.source}`).toBe(classe.system.publication.title);
        expect(tabella.base.classDCKey).toBe(chiave);
        expect(tabella.base.spellcasting !== undefined).toBe(classe.system.spellcasting > 0);
    });
});

describe('schema dell\'atteso: guasti alle tabelle di classe', () => {
    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        ['chiave scritta male', 'rogue', (d) => { d.levels[0].state.clasHP = 8; }, 'levels[0].state.clasHP: chiave sconosciuta'],
        ['chiave obbligatoria tolta', 'rogue', (d) => { delete d.situations; }, 'situations: manca'],
        ['tipo sbagliato', 'rogue', (d) => { d.base.hpPerLevel = '8'; }, 'base.hpPerLevel: atteso un intero'],
        ['grado fuori scala', 'rogue', (d) => { d.levels[4].state.ranks.will = 5; }, 'levels[4].state.ranks.will: atteso un intero'],
        ['valore fuori elenco', 'bard', (d) => { d.levels[0].gains.choices[0].what = 'muse2'; }, 'levels[0].gains.choices[0].what: valore non ammesso'],
        ['versione dello schema', 'bard', (d) => { d.schemaVersion = 2; }, 'schemaVersion: valore non ammesso'],
        ['_id malformato', 'rogue', (d) => { d.class.id = 'rogue'; }, 'class.id: atteso un testo'],
        ['un livello in meno', 'rogue', (d) => { d.levels.pop(); }, 'levels: attese 20 voci'],
        ['livelli fuori ordine', 'rogue', (d) => { d.levels[1].level = 3; }, 'levels[1].level: atteso 2'],
        ['PF di classe non cumulati', 'rogue', (d) => { d.levels[9].state.classHP = 8; }, 'levels[9].state.classHP: atteso 80'],
        ['grado che scende', 'rogue', (d) => { d.levels[10].state.ranks.perception = 1; }, 'levels[10].state.ranks.perception: scende'],
        ['tetto delle abilità che scende', 'bard', (d) => { d.levels[19].state.maxSkillRank = 3; }, 'levels[19].state.maxSkillRank: scende'],
        ['Attacco Furtivo mancante a un livello', 'rogue', (d) => { delete d.levels[5].state.sneakAttack; }, 'levels[5].state.sneakAttack: manca'],
        ['slot di dieci ranghi', 'bard', (d) => { d.levels[0].state.slots.pop(); }, 'levels[0].state.slots: attese 10 voci'],
        ['slot che scendono', 'bard', (d) => { d.levels[6].state.slots[0] = 0; }, 'levels[6].state.slots[0]: scende'],
        ['Riserva di Focalizzazione mancante', 'bard', (d) => { delete d.levels[3].state.focusPoints; }, 'levels[3].state.focusPoints: manca'],
        ['slot da incantatore su chi non lo è', 'rogue', (d) => { d.levels[0].state.cantrips = 5; }, 'levels[0].state.cantrips: di troppo'],
        ['conteggio dei talenti mancante', 'rogue', (d) => { delete d.levels[1].gains.classFeatOptions; }, 'levels[1].gains.classFeatOptions: manca'],
        ['concessione con slug senza _id', 'bard', (d) => { delete d.subclasses[0].grants[0].id; }, 'subclasses[0].grants[0]: slug e id vanno insieme'],
        ['racket inesistente', 'rogue', (d) => { d.choiceLists.debilitations.find((x: any) => x.requires?.racket).requires.racket = 'bruto'; }, 'requires.racket: sottoclasse sconosciuta'],
        ['talento e anyOf insieme', 'rogue', (d) => { d.choiceLists.debilitations.find((x: any) => x.requires?.anyOf).requires.slug = 'tactical-debilitations'; }, 'requires: serve slug oppure anyOf'],
        ['privilegio soppresso inesistente', 'rogue', (d) => { d.subclasses.find((s: any) => s.suppresses).suppresses = ['attacco']; }, 'suppresses[0]: privilegio sconosciuto'],
        ['interpretazione su un percorso che non c\'è', 'bard', (d) => { d.interpretations[0].path = 'levels[].state.nulla'; }, 'interpretations[0].path: non porta a nulla'],
        ['sottoclasse ripetuta', 'rogue', (d) => { d.subclasses[1].slug = d.subclasses[0].slug; }, 'subclasses[1].slug: ripetuto'],
    ])('%s', (_nome, chiave, guasto, errore) => {
        atteso(validaTabellaClasse(guasta(grezzo[chiave], guasto)), errore);
    });

    it('un tipo di radice sbagliato non fa esplodere il controllo', () => {
        atteso(validaTabellaClasse(null), '(radice): atteso un oggetto');
        atteso(validaTabellaClasse({ levels: 3 }), 'levels: atteso un elenco');
    });
});

describe('schema dell\'atteso: comune e talenti', () => {
    it.each<[string, (d: any) => void, string]>([
        ['formula tolta', (d) => { delete d.formulas.maxHP; }, 'formulas.maxHP: manca'],
        ['formula sconosciuta', (d) => { d.formulas.maxHp = d.formulas.maxHP; }, 'formulas.maxHp: chiave sconosciuta'],
        ['abilità mancante', (d) => { d.skills.pop(); }, 'skills: attese 16 voci'],
        ['abilità ripetuta', (d) => { d.skills[1] = d.skills[0]; }, 'skills[1]: ripetuto'],
        ['caratteristica inventata', (d) => { d.attributes[0] = 'forza'; }, 'attributes[0]: valore non ammesso'],
    ])('comune: %s', (_nome, guasto, errore) => {
        atteso(validaTabellaComune(guasta(grezzo.comune, guasto)), errore);
    });

    const file = (voce: any) => ({ schemaVersion: 1, feats: [voce] });
    it.each<[string, string, (d: any) => void, string]>([
        ['statistica inventata', 'combat-reading', (v) => { v.delta = [{ stat: 'fortuna', value: '1' }]; }, 'feats[0].delta[0].stat: valore non ammesso'],
        ['abilità inventata in un delta', 'combat-reading', (v) => { v.delta = [{ stat: 'skill:volo', value: '1' }]; }, 'feats[0].delta[0].stat: valore non ammesso'],
        ['competenza inventata in un delta', 'combat-reading', (v) => { v.delta = [{ stat: 'proficiency:volo', value: '1' }]; }, 'feats[0].delta[0].stat: valore non ammesso'],
        ['un talento non dà più di «addestrato»', 'combat-reading', (v) => { v.trainedSkills = [{ skill: 'arcana', rank: 2, alreadyTrained: 'not stated' }]; }, 'feats[0].trainedSkills[0].rank'],
        ['delta numerico senza segno', 'combat-reading', (v) => { v.delta = [{ stat: 'focusPoints', value: '1' }]; }, 'feats[0].delta[0].value: atteso «+N»'],
        ['grado di competenza fuori scala', 'combat-reading', (v) => { v.delta = [{ stat: 'proficiency:spellDC', value: '7' }]; }, 'feats[0].delta[0].value: atteso un grado'],
        ['scelta senza numero', 'combat-reading', (v) => { v.choices = [{ what: 'x' }]; }, 'feats[0].choices[0]: serve count oppure countByLevel'],
        ['scelta con due numeri', 'combat-reading', (v) => { v.choices = [{ what: 'x', count: 1, countByLevel: { 2: 1 } }]; }, 'feats[0].choices[0]: serve count oppure countByLevel'],
        ['livello inesistente', 'combat-reading', (v) => { v.choices = [{ what: 'x', countByLevel: { 21: 1 } }]; }, 'feats[0].choices[0].countByLevel.21: chiave non ammessa'],
        ['abilità sconosciuta', 'combat-reading', (v) => { v.trainedSkills = [{ skill: 'furtivita', rank: 1, alreadyTrained: 'not stated' }]; }, 'feats[0].trainedSkills[0].skill: valore non ammesso'],
        ['riga di tipo sconosciuto', 'combat-reading', (v) => { v.added = [{ type: 'azione', name: 'x' }]; }, 'feats[0].added[0].type: valore non ammesso'],
        ['chiave in più', 'combat-reading', (v) => { v.deltas = []; }, 'feats[0].deltas: chiave sconosciuta'],
    ])('talenti: %s', (_nome, slug, guasto, errore) => {
        atteso(validaFileTalenti(file(guasta(talenti(slug), guasto))), errore);
    });
});

// --- Lettura dei dati Foundry per i controlli sul contenuto -----------------------------------------------------------------

const radicePf2e = join(here, '..', 'data', 'pf2e');
const indici = new Map<string, Map<string, string[]>>();
/** Percorsi dei documenti di una cartella dei dati Foundry per nome di file senza estensione (lo slug). */
function documenti(cartella: string): Map<string, string[]> {
    let indice = indici.get(cartella);
    if (!indice) {
        indice = new Map();
        for (const file of readdirSync(join(radicePf2e, cartella), { recursive: true, encoding: 'utf8' })) {
            if (!file.endsWith('.json')) continue;
            const slug = basename(file, '.json');
            indice.set(slug, [...(indice.get(slug) ?? []), join(radicePf2e, cartella, file)]);
        }
        indici.set(cartella, indice);
    }
    return indice;
}
const documentiDi = (cartella: string, slug: string): any[] =>
    (documenti(cartella).get(slug) ?? []).map((percorso) => JSON.parse(readFileSync(percorso, 'utf8')));
/** Testo di una description senza marcatura: i rimandi `@UUID[...]{etichetta}` diventano l'etichetta, o il nome. */
const senzaMarcatura = (html: string): string => html
    .replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\](?:\{([^}]*)\})?/g, (_t, nome, etichetta) => etichetta || nome)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** Testo di un privilegio di classe. */
function testoPrivilegio(slug: string): string {
    return senzaMarcatura(documentiDi('class-features', slug)[0].system.description.value);
}

const NOMI_CARATTERISTICHE: Record<string, string> = {
    str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};
const SIGLA_CARATTERISTICA = Object.fromEntries(Object.entries(NOMI_CARATTERISTICHE).map(([sigla, nome]) => [nome, sigla]));
const confrontaInsiemi = (a: string[], b: string[]): boolean => [...a].sort().join('|') === [...b].sort().join('|');

/** Valori delle tabelle di classe che vengono da un testo dei dati Foundry. */
function controIDati(tabella: any): string[] {
    const errori: string[] = [];
    const incanti = tabella.base.spellcasting;
    if (incanti) {
        const testo = testoPrivilegio(`${tabella.class.slug}-spellcasting`);
        if (!testo.includes(`spells of the ${incanti.tradition} tradition`)) errori.push('base.spellcasting.tradition');
        if (!testo.includes(`your ${NOMI_CARATTERISTICHE[incanti.ability]} modifier`)) errori.push('base.spellcasting.ability');
    }
    for (const archetipo of tabella.classArchetypes) {
        const testo = testoPrivilegio(archetipo.slug);
        const meno = (forma: RegExp) => -Number(forma.exec(testo)?.[1]);
        if (archetipo.slotModifier.perRank !== meno(/spell slots of each spell rank by (\d+)/)) errori.push('slotModifier.perRank');
        if (archetipo.slotModifier.cantrips !== meno(/cantrips you gain from your class by (\d+)/)) errori.push('slotModifier.cantrips');
    }

    // Ogni sottoclasse e ogni archetipo di classe ha un privilegio che dice che cosa dà, che cosa si sceglie e che cosa è imposto.
    for (const fonte of [...tabella.subclasses, ...tabella.classArchetypes]) {
        // Fra più documenti con lo stesso slug vale quello con il suo _id.
        const candidati = documentiDi('class-features', fonte.slug);
        if (!candidati.length) {
            errori.push(`${fonte.slug}.slug: nessun privilegio con questo slug`);
            continue;
        }
        const privilegio = candidati.find((d) => d._id === fonte.id);
        if (!privilegio) {
            errori.push(`${fonte.slug}.id: nessun privilegio con questo _id`);
            continue;
        }
        const testo = senzaMarcatura(privilegio.system.description.value);
        const regole: any[] = privilegio.system.rules ?? [];

        // Talenti imposti: quali e a che livello.
        const detti = [...testo.matchAll(/You must select (.+?) as your (\d+)(?:st|nd|rd|th)-level class feat/g)].map((m) => `${m[1]}@${m[2]}`);
        const scritti = (fonte.forcedFeats ?? []).map((f: any) => `${f.name}@${f.level}`);
        if (!confrontaInsiemi(detti, scritti)) errori.push(`${fonte.slug}.forcedFeats: il privilegio dice ${detti.join(', ') || 'nessuno'}`);
        // Lo slug e l'_id scritti sono davvero di quel talento (il nome da solo non basta).
        for (const f of fonte.forcedFeats ?? []) {
            if (!documentiDi('feats', f.slug).some((d) => d._id === f.id && d.name === f.name)) {
                errori.push(`${fonte.slug}.forcedFeats: ${f.name} non è il documento ${f.slug} (${f.id})`);
            }
        }

        // Divinità: una sola scelta, se il privilegio fa scegliere una divinità.
        const faScegliereLaDivinita = regole.some((r) => r.key === 'ChoiceSet' && r.choices?.itemType === 'deity');
        const scelteDiDivinita = (fonte.choices ?? []).filter((c: any) => c.what === 'deity').length;
        if (scelteDiDivinita !== (faScegliereLaDivinita ? 1 : 0)) errori.push(`${fonte.slug}.choices`);

        // Abilità a scelta: le stesse che offre il ChoiceSet del privilegio.
        const offerte = regole
            .filter((r) => r.key === 'ChoiceSet' && Array.isArray(r.choices) && r.choices.every((c: any) => /^system\.skills\.[a-z]+\.rank$/.test(c.value)))
            .flatMap((r) => r.choices.map((c: any) => c.value.split('.')[2]));
        if (!confrontaInsiemi(offerte, fonte.trainedSkills?.chooseOne ?? [])) errori.push(`${fonte.slug}.trainedSkills.chooseOne`);

        // Concessioni: i GrantItem per nome (meno i talenti imposti), la scelta da elenco, l'incantesimo della musa, i documenti.
        const concessi = regole
            .filter((r) => r.key === 'GrantItem' && !String(r.uuid).startsWith('{'))
            .map((r) => String(r.uuid).split('.Item.')[1])
            .filter((nome) => !(fonte.forcedFeats ?? []).some((f: any) => f.name === nome));
        const concessioni: any[] = fonte.grants ?? [];
        const scrittiTalentiEAzioni = concessioni.filter((g: any) => ['feat', 'action'].includes(g.type) && !g.choiceList).map((g: any) => g.name);
        if (!confrontaInsiemi(concessi, scrittiTalentiEAzioni)) errori.push(`${fonte.slug}.grants: il privilegio concede ${concessi.join(', ') || 'niente'}`);
        // Una concessione da elenco per ogni GrantItem da elenco, e dà un talento (gli elenchi sono di talenti).
        const daElenco = regole.filter((r) => r.key === 'GrantItem' && String(r.uuid).startsWith('{') && !/deity/.test(String(r.uuid))).length;
        const scritteDaElenco = concessioni.filter((g: any) => g.choiceList);
        if (daElenco !== scritteDaElenco.length) errori.push(`${fonte.slug}.grants: la scelta da elenco (il privilegio ne ha ${daElenco})`);
        if (scritteDaElenco.some((g: any) => g.type !== 'feat')) errori.push(`${fonte.slug}.grants: la scelta da elenco è un talento`);
        const incantesimoDellaMusa = /Muse Spell ([^.]+?)$/.exec(testo)?.[1];
        const incantesimiScritti = concessioni.filter((g: any) => g.type === 'repertoireSpell').map((g: any) => g.name);
        if (!confrontaInsiemi(incantesimoDellaMusa ? [incantesimoDellaMusa] : [], incantesimiScritti)) errori.push(`${fonte.slug}.grants: incantesimo della musa`);

        // I documenti concessi: la cartella è quella del compendio del GrantItem, il nome e l'_id sono quelli del documento.
        const CARTELLA_DEL_COMPENDIO: Record<string, string> = { actionspf2e: 'actions', 'feats-srd': 'feats', classfeatures: 'class-features', 'spells-srd': 'spells' };
        const cartellaDelNome = new Map<string, string>(regole
            .filter((r) => r.key === 'GrantItem' && String(r.uuid).startsWith('Compendium.'))
            .map((r) => {
                const [compendio, nome] = String(r.uuid).replace('Compendium.pf2e.', '').split('.Item.');
                return [nome, CARTELLA_DEL_COMPENDIO[compendio] ?? compendio] as [string, string];
            }));
        // Il tipo scritto (talento, azione, incantesimo) deve essere quello della cartella del compendio: un'azione scritta come
        // talento (stesso nome, slug e _id) non è il documento giusto (rilievo D1).
        const CARTELLA_DEL_TIPO: Record<string, string> = { feat: 'feats', action: 'actions', focusSpell: 'spells', repertoireSpell: 'spells' };
        const documentoDi = (g: any): any => {
            const cartella = g.type === 'feat' || g.type === 'action'
                ? cartellaDelNome.get(g.name) ?? CARTELLA_DEL_TIPO[g.type]
                : 'spells';
            if (cartella !== CARTELLA_DEL_TIPO[g.type]) return undefined;
            return documentiDi(cartella, g.slug).find((d) => d._id === g.id && d.name === g.name);
        };
        for (const g of concessioni.filter((x: any) => x.id)) {
            if (!documentoDi(g)) errori.push(`${fonte.slug}.grants: ${g.name} (${g.type}) non è il documento ${g.slug} (${g.id}) del compendio dei suoi GrantItem`);
        }

        // Incantesimi: di focalizzazione solo quello che insegna il talento concesso (e deve esserlo); della musa del rango giusto.
        const insegnati = concessioni.filter((g: any) => g.type === 'feat' && g.id).flatMap((g: any) => {
            const talento = documentoDi(g);
            return [...senzaMarcatura(talento?.system.description.value ?? '').matchAll(/You learn the (.+?) focus spell/g)].map((m) => m[1]);
        });
        const dettiDiFocus = concessioni.filter((g: any) => g.type === 'focusSpell').map((g: any) => g.name);
        if (!confrontaInsiemi(insegnati, dettiDiFocus)) errori.push(`${fonte.slug}.grants: incantesimo di focalizzazione: il talento concesso insegna ${insegnati.join(', ') || 'nessuno'}`);
        for (const g of concessioni.filter((x: any) => x.id && ['focusSpell', 'repertoireSpell'].includes(x.type))) {
            const incantesimo = documentoDi(g);
            if (g.type === 'focusSpell' && !incantesimo?.system.traits.value.includes('focus')) {
                errori.push(`${fonte.slug}.grants: ${g.name} non è un incantesimo di focalizzazione`);
            }
            if (g.type === 'repertoireSpell' && incantesimo && incantesimo.system.level.value !== g.rank) {
                errori.push(`${fonte.slug}.grants: ${g.name}: rango ${g.rank}, il documento dice ${incantesimo.system.level.value}`);
            }
        }
    }

    // Dedizioni del Truffatore Mistico: la caratteristica è quella con cui il talento dice di lanciare, o quella che serve a entrare.
    for (const dedizione of tabella.choiceLists.eldritchDedications ?? []) {
        const talento = documentiDi('feats', dedizione.slug).find((d) => d._id === dedizione.id);
        const testo = senzaMarcatura(talento?.system.description.value ?? '');
        const detta = /key spellcasting attribute for .+? is (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\b/.exec(testo)?.[1];
        const richieste = (talento?.system.prerequisites.value ?? [])
            .flatMap((p: any) => [...String(p.value).matchAll(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)/gi)]
                .map((m) => SIGLA_CARATTERISTICA[m[1].replace(/^./, (c) => c.toUpperCase())]));
        if (!confrontaInsiemi(detta ? [SIGLA_CARATTERISTICA[detta]] : richieste, dedizione.ability)) errori.push(`${dedizione.slug}.ability`);
    }

    // Debilitazioni: il racket del requisito è quello che dicono i prerequisiti dei talenti richiesti.
    for (const d of tabella.choiceLists.debilitations ?? []) {
        if (!d.requires) continue;
        const talentiRichiesti: any[] = (d.requires.anyOf ?? [d.requires.slug]).flatMap((slug: string) => documentiDi('feats', slug));
        const prerequisiti: string[] = talentiRichiesti.flatMap((talento) => talento.system.prerequisites.value.map((p: any) => String(p.value)));
        const richiesti = prerequisiti
            .filter((p) => / racket$/i.test(p))
            .map((p) => p.replace(/ racket$/i, '').trim().toLowerCase().replace(/\s+/g, '-'));
        if (!confrontaInsiemi(richiesti, d.requires.racket?.split(' or ') ?? [])) errori.push(`${d.key}.racket`);
        // L'abilità addestrata è quella dei prerequisiti («trained in Medicine»); il tiro è quello che la descrizione chiede.
        const abilita = prerequisiti.flatMap((p) => /^trained in (.+)$/i.exec(p)?.[1].toLowerCase() ?? []).map((a) => `${a} trained`);
        if (!confrontaInsiemi(abilita, d.requires.skill ? [d.requires.skill] : [])) errori.push(`${d.key}.skill`);
        const tiro = talentiRichiesti.some((t) => /critically succeed/i.test(senzaMarcatura(t.system.description.value)));
        if (tiro !== (d.requires.trigger !== undefined)) errori.push(`${d.key}.trigger`);
        // «Critically succeed» esclude anche un trigger esteso al successo normale.
        else if (tiro && d.requires.trigger !== 'critical success on the Strike') errori.push(`${d.key}.trigger: il testo chiede un successo critico`);
    }
    return errori;
}

const scelta = (tabella: any, livello: number, cosa: string) =>
    tabella.levels[livello - 1].gains.choices.find((c: any) => c.what === cosa);
const rimuovi = (tabella: any, livello: number, cosa: string) => {
    const gains = tabella.levels[livello - 1].gains;
    gains.choices = gains.choices.filter((c: any) => c.what !== cosa);
};
const sottoclasse = (tabella: any, slug: string) => tabella.subclasses.find((s: any) => s.slug === slug);

describe('schema dell\'atteso: rilievi della revisione (#798)', () => {
    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        ['incantesimi di 1° diversi dal repertorio', 'bard', (d) => { scelta(d, 1, '1st-rank spells').count = 3; }, 'levels[0].gains.choices: 1st-rank spells'],
        ['scelta degli incantesimi di 1° tolta', 'bard', (d) => { rimuovi(d, 1, '1st-rank spells'); }, 'levels[0].gains.choices: 1st-rank spells'],
        ['incantesimi di 10° diversi dal repertorio', 'bard', (d) => { scelta(d, 19, '10th-rank spells').count = 3; }, 'levels[18].gains.choices: 10th-rank spells'],
        ['trucchetti diversi dal repertorio', 'bard', (d) => { scelta(d, 1, 'cantrips').count = 6; }, 'levels[0].gains.choices: cantrips'],
        ['trucchetti dello stato diversi', 'bard', (d) => { d.levels[4].state.cantrips = 6; }, 'levels[4].state.cantrips'],
        ['un distintivo in più', 'bard', (d) => { scelta(d, 5, 'signature spells').count = 2; }, 'levels[4].state.signatureSpells'],
        ['scelta del distintivo tolta', 'bard', (d) => { rimuovi(d, 5, 'signature spells'); }, 'levels[4].state.signatureSpells'],
        ['abilità del bardo', 'bard', (d) => { scelta(d, 1, 'trainedSkills').count = '5+Int'; }, 'levels[0].gains.choices: trainedSkills'],
        ['abilità del ladro', 'rogue', (d) => { scelta(d, 1, 'trainedSkills').count = '8+Int (Avenger 3+Int)'; }, 'levels[0].gains.choices: trainedSkills'],
        ['abilità dell\'Avenger', 'rogue', (d) => { scelta(d, 1, 'trainedSkills').count = '7+Int (Avenger 4+Int)'; }, 'levels[0].gains.choices: trainedSkills'],
        ['eccezione dell\'Avenger sparita', 'rogue', (d) => { scelta(d, 1, 'trainedSkills').count = '7+Int'; }, 'levels[0].gains.choices: trainedSkills'],
        ['due racket', 'rogue', (d) => { scelta(d, 1, 'racket').count = 2; }, 'levels[0].gains.choices: racket'],
        ['due muse', 'bard', (d) => { scelta(d, 1, 'muse').count = 2; }, 'levels[0].gains.choices: muse'],
        ['scelta della musa tolta', 'bard', (d) => { rimuovi(d, 1, 'muse'); }, 'levels[0].gains.choices: muse'],
        ['scelta del racket tolta', 'rogue', (d) => { rimuovi(d, 1, 'racket'); }, 'levels[0].gains.choices: racket'],
        ['scelta della caratteristica tolta', 'rogue', (d) => { rimuovi(d, 1, 'keyAbility'); }, 'levels[0].gains.choices: keyAbility'],
        ['debilitazione del 9° tolta', 'rogue', (d) => { rimuovi(d, 9, 'debilitation (in play)'); }, 'levels[8].gains.choices: debilitation'],
        ['debilitazione del 15° tolta', 'rogue', (d) => { rimuovi(d, 15, 'debilitation (in play)'); }, 'levels[14].gains.choices: debilitation'],
        ['una sola debilitazione dopo Double Debilitation', 'rogue', (d) => { scelta(d, 15, 'debilitation (in play)').count = 1; }, 'levels[14].gains.choices: debilitation'],
        ['conteggio dei talenti dove non c\'è il talento', 'bard', (d) => { d.levels[0].gains.classFeatOptions = { all: 1, remaster: 1 }; }, 'levels[0].gains.classFeatOptions: di troppo'],
        ['tre aumenti liberi al 1°', 'rogue', (d) => { d.base.firstLevelBoosts.free = 3; }, 'base.firstLevelBoosts.free'],
        ['abilità a scelta ripetuta', 'rogue', (d) => { sottoclasse(d, 'mastermind').trainedSkills.chooseOne = ['arcana', 'arcana']; }, 'trainedSkills: ripetuto'],
        ['abilità a scelta già fissa', 'rogue', (d) => { sottoclasse(d, 'mastermind').trainedSkills.chooseOne = ['society', 'arcana']; }, 'trainedSkills: ripetuto'],
        ['divinità scelta al 5°', 'rogue', (d) => { sottoclasse(d, 'avenger').choices[0].level = 5; }, 'choices[0].level'],
    ])('%s', (_nome, chiave, guasto, errore) => {
        atteso(validaTabellaClasse(guasta(grezzo[chiave], guasto)), errore);
    });

    it('un indice singolo in un percorso è ammesso, uno oltre la tabella no', () => {
        const con = (path: string) => validaTabellaClasse(guasta(grezzo.bard, (d) => {
            d.interpretations.find((x: any) => x.path.includes('..')).path = path;
        }));
        expect(con('levels[18].state.signatureSpells')).toEqual([]);
        atteso(con('levels[25].state.signatureSpells'), 'non porta a nulla');
    });

    it.each<[string, any]>([
        ['statistica semplice', { delta: [{ stat: 'maxHP', value: '1' }] }],
        ['modificatore di un\'abilità', { delta: [{ stat: 'skill:stealth', value: '1' }] }],
        ['grado di un tiro salvezza', { delta: [{ stat: 'proficiency:will', value: '2' }] }],
        ['abilità che dipende da una scelta', { trainedSkills: [{ skill: 'choice', rank: 1, alreadyTrained: 'not stated' }] }],
    ])('vocabolario delle voci: %s è ammesso', (_nome, campi) => {
        expect(validaFileTalenti({ schemaVersion: 1, feats: [{ ...talenti('combat-reading'), ...campi }] })).toEqual([]);
    });

    const errori = (guasto: (d: any) => void): string => {
        try {
            componiAtteso(guasta(grezzo, guasto));
        } catch (errore) {
            return (errore as Error).message;
        }
        return '';
    };
    const voceDi = (d: any, slug: string) => d.talenti.flatMap((f: any) => f.feats).find((f: any) => f.slug === slug);

    it.each<[string, (d: any) => void, string]>([
        ['Avenger Dedication al 1°', (d) => { sottoclasse(d.rogue, 'avenger').forcedFeats[0].level = 1; }, 'avenger-dedication: livello diverso'],
        ['Wellspring Mage Dedication al 20°', (d) => { d.bard.classArchetypes[0].forcedFeats[0].level = 20; }, 'wellspring-mage-dedication: livello diverso'],
        ['talento obbligato a un livello senza talento di classe', (d) => {
            voceDi(d, 'avenger-dedication').level = 3;
            sottoclasse(d.rogue, 'avenger').forcedFeats[0].level = 3;
        }, 'avenger-dedication: a quel livello non c\'è un talento di classe'],
        ['Sapienza scritta male nella voce', (d) => { voceDi(d, 'bardic-lore').trainedSkills[0].skill = 'lore:bardc'; }, 'bardic-lore senza un talento concesso'],
        ['Sapienza scritta male nella tabella', (d) => { sottoclasse(d.bard, 'enigma').trainedSkills.fixed = ['bardc-lore']; }, 'bardc-lore senza un talento concesso'],
    ])('%s', (_nome, guasto, errore) => {
        expect(errori(guasto)).toContain(errore);
    });

    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        ['tradizione sbagliata', 'bard', (d) => { d.base.spellcasting.tradition = 'arcane'; }, 'base.spellcasting.tradition'],
        ['caratteristica degli incantesimi sbagliata', 'bard', (d) => { d.base.spellcasting.ability = 'int'; }, 'base.spellcasting.ability'],
        ['slot di Wellspring in più', 'bard', (d) => { d.classArchetypes[0].slotModifier.perRank = 1; }, 'slotModifier.perRank'],
        ['trucchetti di Wellspring invariati', 'bard', (d) => { d.classArchetypes[0].slotModifier.cantrips = 0; }, 'slotModifier.cantrips'],
        ['talento obbligato non al livello detto dal privilegio', 'rogue', (d) => { sottoclasse(d, 'avenger').forcedFeats[0].level = 4; }, 'forcedFeats'],
    ])('contro i dati: %s', (_nome, chiave, guasto, errore) => {
        atteso(controIDati(guasta(grezzo[chiave], guasto)), errore);
    });

    it.each(['rogue', 'bard'] as const)('contro i dati: %s passa', (chiave) => {
        expect(controIDati(grezzo[chiave])).toEqual([]);
    });
});

const SCAMBIO = 'swap one spell or cantrip of the repertoire for another of the same rank';
const aggiungiScelta = (tabella: any, livello: number, voce: any) => tabella.levels[livello - 1].gains.choices.push(voce);
const concessione = (tabella: any, slug: string, tipo: string) => sottoclasse(tabella, slug).grants.find((g: any) => g.type === tipo);
const debilitazione = (tabella: any, chiave: string) => tabella.choiceLists.debilitations.find((x: any) => x.key === chiave);
const percorsoDi = (tabella: any, inizio: string) => tabella.interpretations.find((x: any) => x.path.startsWith(inizio));

// Giro finale di Codex sulla #798, rilievi 9-26: ogni caso è una mutazione che prima passava.
describe('schema dell\'atteso: giro finale di Codex (#798)', () => {
    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        // 10: la divinità dell'Avenger
        ['divinità dell\'Avenger tolta', 'rogue', (d) => { delete sottoclasse(d, 'avenger').choices; }, '.choices: serve una sola scelta della divinità'],
        ['divinità dell\'Avenger doppia', 'rogue', (d) => { sottoclasse(d, 'avenger').choices.push({ ...sottoclasse(d, 'avenger').choices[0] }); }, '.choices: serve una sola scelta della divinità'],
        ['divinità scelta da chi non ne prende l\'abilità', 'rogue', (d) => { sottoclasse(d, 'ruffian').choices = [{ level: 1, what: 'deity', count: 1, from: 'deities' }]; }, '.choices: serve una sola scelta della divinità'],
        // 11: l'abilità a scelta della Mente Criminale
        ['abilità a scelta già concessa dalla classe', 'rogue', (d) => { sottoclasse(d, 'mastermind').trainedSkills.chooseOne = ['stealth', 'nature', 'occultism', 'religion']; }, 'trainedSkills.chooseOne: già concessa dalla classe: stealth'],
        // 12: la Dedizione gratuita del Truffatore Mistico
        ['Truffatore senza concessione', 'rogue', (d) => { sottoclasse(d, 'eldritch-trickster').grants = []; }, 'choiceLists.eldritchDedications: nessuna concessione la usa'],
        ['concessione senza elenco', 'rogue', (d) => { delete sottoclasse(d, 'eldritch-trickster').grants[0].choiceList; }, 'choiceLists.eldritchDedications: nessuna concessione la usa'],
        ['elenco delle Dedizioni tolto', 'rogue', (d) => { delete d.choiceLists.eldritchDedications; }, 'choiceList: eldritchDedications senza elenco'],
        // 14: livello delle concessioni
        ['incantesimo del Maestro al 20°', 'bard', (d) => { concessione(d, 'maestro', 'focusSpell').level = 20; }, '].grants[1].level: atteso 1'],
        ['Hunt Prey al 5°', 'rogue', (d) => { sottoclasse(d, 'avenger').grants[0].level = 5; }, '.grants[0].level: atteso 1'],
        // 17: scelte facoltative e scambi
        ['seconda musa facoltativa', 'bard', (d) => { aggiungiScelta(d, 1, { what: 'muse', count: 1, from: 'muses', optional: true }); }, 'optional: solo lo scambio è facoltativo'],
        ['scambio di due incantesimi', 'bard', (d) => { scelta(d, 2, SCAMBIO).count = 2; }, 'levels[1].gains.choices: swap'],
        ['scambio tolto', 'bard', (d) => { rimuovi(d, 5, SCAMBIO); }, 'levels[4].gains.choices: swap'],
        ['scambio che non è facoltativo', 'bard', (d) => { scelta(d, 2, SCAMBIO).optional = false; }, 'optional: lo scambio è facoltativo'],
        // 18: la scelta e la sua fonte
        ['musa dai racket', 'bard', (d) => { scelta(d, 1, 'muse').from = 'rackets'; }, '.from: atteso muses'],
        ['musa senza fonte', 'bard', (d) => { delete scelta(d, 1, 'muse').from; }, '.from: atteso muses'],
        ['trucchetti dalla fonte degli incantesimi', 'bard', (d) => { scelta(d, 1, 'cantrips').from = scelta(d, 1, '1st-rank spells').from; }, '.from: atteso common occult cantrips'],
        ['scambio con una fonte', 'bard', (d) => { scelta(d, 2, SCAMBIO).from = 'muses'; }, '.from: atteso nessuna fonte'],
        ['elenco dei racket tolto', 'rogue', (d) => { delete d.choiceLists.rackets; }, 'choiceLists.rackets: serve alla scelta racket'],
        ['elenco delle muse vuoto', 'bard', (d) => { d.choiceLists.muses = []; }, 'choiceLists.muses: serve alla scelta muse'],
        ['elenco delle debilitazioni tolto', 'rogue', (d) => { delete d.choiceLists.debilitations; }, 'choiceLists.debilitations: serve alla scelta debilitation'],
        // 19: campi di una classe sull'altra
        ['Ladro con repertorio', 'rogue', (d) => { d.levels[1].gains.repertoire = { rank: 2, count: 1 }; }, 'levels[1].gains.repertoire: di troppo'],
        ['Ladro con incantesimi distintivi', 'rogue', (d) => { aggiungiScelta(d, 3, { what: 'signature spells', count: 1, from: 'new rank' }); }, 'signature spells: solo per chi lancia incantesimi'],
        ['Bardo con Attacco Furtivo', 'bard', (d) => { for (const l of d.levels) l.state.sneakAttack = '4d6'; }, 'levels[0].state.sneakAttack: di troppo'],
        ['Ladro senza il privilegio Attacco Furtivo', 'rogue', (d) => {
            d.levels[0].gains.features = d.levels[0].gains.features.filter((f: any) => f.slug !== 'sneak-attack');
        }, 'levels[0].state.sneakAttack: di troppo'],
        // 22: Sapienza di sottoclasse
        ['Sapienza di sottoclasse senza nome', 'bard', (d) => { sottoclasse(d, 'enigma').trainedSkills.fixed = ['---lore']; }, 'trainedSkills.fixed[0]: valore non ammesso'],
        // 23-24: percorsi
        ['percorso di talento senza campo', 'bard', (d) => { percorsoDi(d, 'talenti/').path = 'talenti/non-esiste'; }, 'percorso di talento incompleto: talenti/non-esiste'],
        ['percorso con punti di troppo', 'bard', (d) => { d.interpretations[0].path = 'levels[18]...state.signatureSpells'; }, 'interpretations[0].path: non porta a nulla'],
        ['percorso con una parentesi di troppo', 'bard', (d) => { d.interpretations[0].path = 'levels[18].state.signatureSpells]'; }, 'interpretations[0].path: non porta a nulla'],
        ['percorso solo di punti', 'bard', (d) => { d.interpretations[0].path = '...'; }, 'interpretations[0].path: non porta a nulla'],
        ['intervallo con un livello senza il campo', 'bard', (d) => { d.interpretations[0].path = 'levels[18..19].gains.repertoire'; }, 'interpretations[0].path: non porta a nulla'],
    ])('%s', (_nome, chiave, guasto, errore) => {
        atteso(validaTabellaClasse(guasta(grezzo[chiave], guasto)), errore);
    });

    it('un intervallo di livelli con il campo a ogni livello resta ammesso', () => {
        expect(validaTabellaClasse(guasta(grezzo.bard, (d) => { d.interpretations[0].path = 'levels[17..18].gains.repertoire'; }))).toEqual([]);
    });

    const file = (voce: any) => ({ schemaVersion: 1, feats: [voce] });
    it.each<[string, string, (d: any) => void, string]>([
        ['conteggio per livello vuoto', 'cantrip-expansion', (v) => { v.choices = [{ what: 'cantrips', countByLevel: {} }]; }, 'feats[0].choices[0].countByLevel: almeno una voce'],
        ['trucchetti in più di zero', 'cantrip-expansion', (v) => { v.delta = [{ stat: 'cantrips', value: '+0' }]; }, 'feats[0].delta[0].value'],
        ['Punti Focalizzazione oltre il tetto', 'lingering-composition', (v) => { v.delta = [{ stat: 'focusPoints', value: '+20', cap: 3 }]; }, 'feats[0].delta[0].value'],
        ['Punti Focalizzazione oltre un tetto più basso del massimo', 'lingering-composition', (v) => { v.delta = [{ stat: 'focusPoints', value: '+3', cap: 2 }]; }, 'atteso fra +1 e +2'],
        ['trucchetti oltre il massimo', 'cantrip-expansion', (v) => { v.delta = [{ stat: 'cantrips', value: '+11' }]; }, 'atteso fra +1 e +10'],
        ['slot oltre l\'unico', 'perfect-encore', (v) => { v.delta = [{ stat: 'spellSlots', value: '+2' }]; }, 'atteso fra +1 e +1'],
        ['Punti Focalizzazione oltre il massimo senza tetto', 'lingering-composition', (v) => { v.delta = [{ stat: 'focusPoints', value: '+4' }]; }, 'feats[0].delta[0].value'],
        ['Sapienza senza nome', 'combat-reading', (v) => { v.trainedSkills = [{ skill: 'lore:---', rank: 1, alreadyTrained: 'not stated' }]; }, 'feats[0].trainedSkills[0].skill: valore non ammesso'],
        ['Sapienza con due trattini di fila', 'combat-reading', (v) => { v.trainedSkills = [{ skill: 'lore:a--b', rank: 1, alreadyTrained: 'not stated' }]; }, 'feats[0].trainedSkills[0].skill: valore non ammesso'],
    ])('talenti: %s', (_nome, slug, guasto, errore) => {
        atteso(validaFileTalenti(file(guasta(talenti(slug), guasto))), errore);
    });

    it('il vocabolario condiviso con talenti.test.ts rifiuta le Sapienze senza nome', () => {
        for (const brutta of ['lore:---', 'lore:', 'lore:a--b', 'lore:-a', 'lore:A']) expect(abilitaDiVoceNota(brutta), brutta).toBe(false);
        for (const buona of ['lore:bardic', 'lore:sea-and-sky']) expect(abilitaDiVoceNota(buona), buona).toBe(true);
        expect(abilitaCanonica('sea-and-sky-lore')).toBe('lore:sea-and-sky');
    });

    const errori = (guasto: (d: any) => void): string => {
        try {
            componiAtteso(guasta(grezzo, guasto));
        } catch (errore) {
            return (errore as Error).message;
        }
        return '';
    };

    it.each<[string, (d: any) => void, string]>([
        // 15: il livello del requisito di una debilitazione
        ['livello di Vicious Debilitations', (d) => { debilitazione(d.rogue, 'weakness').requires.level = 1; }, 'vicious-debilitations: livello diverso dalla voce'],
        ['livello della seconda debilitazione dello stesso talento', (d) => { debilitazione(d.rogue, 'clumsy').requires.level = 1; }, 'vicious-debilitations: livello diverso dalla voce'],
        ['livello di un requisito con due talenti', (d) => { debilitazione(d.rogue, 'prevent-flanking').requires.level = 3; }, 'tactical-debilitations: livello diverso dalla voce'],
        // 26: la voce ripetuta con un solo identificativo uguale
        ['voce ripetuta con lo stesso slug', (d) => { d.talenti[0].feats.push({ ...structuredClone(d.talenti[1].feats[0]), id: 'AAAAAAAAAAAAAAAA' }); }, 'voce ripetuta'],
        ['voce ripetuta con lo stesso _id', (d) => { d.talenti[0].feats.push({ ...structuredClone(d.talenti[1].feats[0]), slug: 'un-altro-talento' }); }, 'voce ripetuta'],
        // 25: un talento preso sotto il suo livello, con un livello che la forma ammette
        ['Twin Parry preso al 3° (è di 4°)', (d) => { sottoclasse(d.rogue, 'avenger').additionalClassFeats.find((x: any) => x.slug === 'twin-parry').takenAt = 3; }, 'twin-parry: takenAt sotto il livello del talento'],
    ])('riferimenti: %s', (_nome, guasto, errore) => {
        expect(errori(guasto)).toContain(errore);
    });

    // 33: il requisito con due talenti confronta il livello di entrambi (l'errore è quello del requisito, non della classe del talento)
    it('il livello del secondo talento di un requisito con due', () => {
        const messaggio = errori((d) => {
            d.talenti.flatMap((f: any) => f.feats).find((f: any) => f.slug === 'methodical-debilitations').level = 12;
        });
        const i = (grezzo.rogue as any).choiceLists.debilitations.findIndex((x: any) => x.key === 'prevent-flanking');
        expect(i).toBeGreaterThanOrEqual(0);
        expect(messaggio).toContain(`rogue.choiceLists.debilitations[${i}]: methodical-debilitations: livello diverso dalla voce`);
    });

    // 9, 10, 11, 12, 13, 14, 16: valori che il JSON Foundry dice e la tabella ripete
    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        ['Wellspring senza talento imposto', 'bard', (d) => { d.classArchetypes[0].forcedFeats = []; }, 'wellspring-magic.forcedFeats'],
        ['Wellspring con un altro talento imposto', 'bard', (d) => {
            d.classArchetypes[0].forcedFeats = [{ level: 2, slot: 'class', name: 'Avenger Dedication', slug: 'avenger-dedication', id: 'qgn9YpmmmnB17mzD' }];
        }, 'wellspring-magic.forcedFeats'],
        ['Avenger senza talento imposto', 'rogue', (d) => { delete sottoclasse(d, 'avenger').forcedFeats; }, 'avenger.forcedFeats'],
        ['Avenger senza divinità né abilità della divinità', 'rogue', (d) => {
            delete sottoclasse(d, 'avenger').choices;
            delete sottoclasse(d, 'avenger').trainedSkills.deityDivineSkill;
        }, 'avenger.choices'],
        ['abilità a scelta della Mente Criminale tolta', 'rogue', (d) => { delete sottoclasse(d, 'mastermind').trainedSkills.chooseOne; }, 'mastermind.trainedSkills.chooseOne'],
        ['abilità a scelta della Mente Criminale cambiata', 'rogue', (d) => { sottoclasse(d, 'mastermind').trainedSkills.chooseOne = ['arcana', 'nature', 'occultism', 'survival']; }, 'mastermind.trainedSkills.chooseOne'],
        ['Truffatore senza la Dedizione gratuita', 'rogue', (d) => { sottoclasse(d, 'eldritch-trickster').grants = []; }, 'eldritch-trickster.grants'],
        ['caratteristica della Dedizione del Mago', 'rogue', (d) => {
            d.choiceLists.eldritchDedications.find((x: any) => x.slug === 'wizard-dedication').ability = ['cha'];
        }, 'wizard-dedication.ability'],
        ['Hunt Prey tolta', 'rogue', (d) => { sottoclasse(d, 'avenger').grants = []; }, 'avenger.grants'],
        ['_id del talento al posto di quello dell\'incantesimo', 'bard', (d) => { concessione(d, 'maestro', 'focusSpell').id = concessione(d, 'maestro', 'feat').id; }, 'maestro.grants: Lingering Composition (focusSpell)'],
        ['incantesimo della musa tolto', 'bard', (d) => { sottoclasse(d, 'enigma').grants = sottoclasse(d, 'enigma').grants.filter((g: any) => g.type !== 'repertoireSpell'); }, 'enigma.grants'],
        ['incantesimo della musa cambiato', 'bard', (d) => { concessione(d, 'enigma', 'repertoireSpell').name = 'Soothe'; }, 'enigma.grants'],
        // Il nome è giusto, ma slug e _id sono quelli di un altro talento: il documento deve avere anche quel nome.
        ['Wellspring: slug e _id di un altro talento col nome giusto', 'bard', (d) => {
            Object.assign(d.classArchetypes[0].forcedFeats[0], { slug: 'avenger-dedication', id: 'qgn9YpmmmnB17mzD' });
        }, 'wellspring-magic.forcedFeats'],
        ['Bardic Lore: slug e _id di un altro talento col nome giusto', 'bard', (d) => {
            Object.assign(concessione(d, 'enigma', 'feat'), { slug: 'versatile-performance', id: 'jBp91q4uzwd4FeSX' });
        }, 'enigma.grants'],
        ['privilegio con un _id che non è suo', 'bard', (d) => { sottoclasse(d, 'maestro').id = 'AAAAAAAAAAAAAAAA'; }, 'maestro.id'],
        ['racket sbagliato in una debilitazione', 'rogue', (d) => { debilitazione(d, 'weakness').requires.racket = 'thief'; }, 'weakness.racket'],
        ['racket tolto da una debilitazione', 'rogue', (d) => { delete debilitazione(d, 'clumsy').requires.racket; }, 'clumsy.racket'],
        ['racket in più su una debilitazione senza', 'rogue', (d) => { debilitazione(d, 'frightened').requires.racket = 'ruffian'; }, 'frightened.racket'],
    ])('contro i dati: %s', (_nome, chiave, guasto, errore) => {
        atteso(controIDati(guasta(grezzo[chiave], guasto)), errore);
    });
});

/** I `delta` di numero (trucchetti e slot) confrontati con quello che il testo del talento dice di dare. */
function deltaControITesti(voci: ReadonlyMap<string, { slug: string; id: string; delta: { stat: string; value: string }[] }> = caricaAtteso().talenti): string[] {
    const NUMERI: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 };
    const errori: string[] = [];
    for (const voce of voci.values()) {
        const talento = documentiDi('feats', voce.slug).find((d) => d._id === voce.id);
        const testo = senzaMarcatura(talento?.system.description.value ?? '');
        for (const d of voce.delta) {
            const forma = d.stat === 'cantrips' ? /(?:add|prepare|learn|gain)\s+(a|an|one|two|three|four)\s+(?:additional\s+)?cantrips?/i
                : d.stat === 'spellSlots' ? /gain\s+(a|an|one|two|three|four)\s+additional\s+(?:\d+(?:st|nd|rd|th)-rank\s+)?spell\s+slots?/i
                    : null;
            const detto = forma?.exec(testo)?.[1];
            if (detto && `+${NUMERI[detto.toLowerCase()]}` !== d.value) errori.push(`${voce.slug}.delta.${d.stat}: il testo dice ${detto}`);
        }
    }
    return errori;
}

const nuovoSlugGuasto = (tabella: any, cosa: string) => { sottoclasse(tabella, cosa).slug = 'nessun-privilegio'; };

// Secondo giro di Codex sulla #798: ogni caso è una mutazione che prima passava.
describe('schema dell\'atteso: secondo giro di Codex (#798)', () => {
    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        // 39: un elenco delle Dedizioni vuoto non è un elenco
        ['elenco delle Dedizioni vuoto', 'rogue', (d) => { d.choiceLists.eldritchDedications = []; }, 'choiceList: eldritchDedications senza elenco'],
        // 27: gli incantesimi distintivi
        ['distintivi del 5° dichiarati «uno per rango»', 'bard', (d) => { scelta(d, 5, 'signature spells').from = 'one per accessible rank'; }, 'signature spells: il primo livello'],
        ['distintivi del 3° dichiarati «nuovo rango»', 'bard', (d) => { scelta(d, 3, 'signature spells').from = 'new rank'; }, 'signature spells: il primo livello'],
        ['distintivi del 3° in due righe, una per fonte', 'bard', (d) => {
            const riga = scelta(d, 3, 'signature spells');
            riga.count = 1;
            d.levels[2].gains.choices.push({ ...riga, from: 'new rank' });
        }, 'signature spells: il primo livello'],
        ['distintivi del 3° che non coprono i ranghi', 'bard', (d) => { scelta(d, 3, 'signature spells').count = 1; d.levels[2].state.signatureSpells = 1; }, 'signature spells: il primo livello'],
        // 20: una concessione senza documento
        ['concessione senza slug né _id', 'bard', (d) => { const g = concessione(d, 'maestro', 'focusSpell'); delete g.slug; delete g.id; }, '.grants[1]: serve slug e id'],
    ])('%s', (_nome, chiave, guasto, errore) => {
        atteso(validaTabellaClasse(guasta(grezzo[chiave], guasto)), errore);
    });

    // 35 e 36: un intervallo vuole il campo anche al primo livello; un selettore per slug e un segmento per tipo scelgono davvero
    it('un intervallo con il campo mancante al primo livello non porta a nulla', () => {
        // Il Bardo non ha `classFeatOptions` al 1° livello (non c'è il talento di classe), ce l'ha dal 2°.
        expect((grezzo.bard as any).levels[0].gains.classFeatOptions).toBeUndefined();
        expect((grezzo.bard as any).levels[1].gains.classFeatOptions).toBeDefined();
        const con = (path: string) => validaTabellaClasse(guasta(grezzo.bard, (d) => { d.interpretations[0].path = path; }));
        expect(con('levels[1..1].gains.classFeatOptions')).toEqual([]);
        atteso(con('levels[0..1].gains.classFeatOptions'), 'non porta a nulla');
    });

    it.each<[string, string, boolean]>([
        ['il selettore sceglie la sottoclasse con quello slug', 'subclasses[enigma].trainedSkills.fixed', true],
        ['il campo che ha solo un\'altra sottoclasse', 'subclasses[maestro].trainedSkills.fixed', false],
        ['uno slug che non c\'è', 'subclasses[nessuna].grants', false],
        ['il segmento sceglie per tipo', 'subclasses[enigma].grants.repertoireSpell', true],
        ['un tipo che ha solo un\'altra sottoclasse', 'subclasses[enigma].grants.focusSpell', false],
    ])('percorso: %s', (_nome, path, porta) => {
        const errore = validaTabellaClasse(guasta(grezzo.bard, (d) => { d.interpretations[0].path = path; }));
        if (porta) expect(errore).toEqual([]);
        else atteso(errore, 'non porta a nulla');
    });

    // 28: un campo con una chiave numerica è un campo come gli altri
    it('un percorso con segmenti numerici si risolve', () => {
        const con = (path: string) => validaTabellaClasse(guasta(grezzo.rogue, (d) => { d.interpretations[0].path = path; }));
        expect(con('subclasses[avenger].rankOverlay.medium.13')).toEqual([]);
        atteso(con('subclasses[avenger].rankOverlay.medium.99'), 'non porta a nulla');
        atteso(con('subclasses[avenger].rankOverlay.medium.1x3.'), 'non porta a nulla');
    });

    it('un percorso di talento con una chiave numerica si risolve', () => {
        const con = (path: string) => {
            try {
                componiAtteso(guasta(grezzo, (d) => { d.bard.interpretations.find((x: any) => x.path.startsWith('talenti/')).path = path; }));
            } catch (errore) {
                return (errore as Error).message;
            }
            return '';
        };
        expect(con('talenti/deep-lore.choices[0].countByLevel.18')).toBe('');
        expect(con('talenti/deep-lore.choices[0].countByLevel.17')).toContain('non porta a nulla');
    });

    const file = (voce: any) => ({ schemaVersion: 1, feats: [voce] });
    it.each<[string, string, (d: any) => void, string]>([
        ['conteggio per livello che non parte dal livello del talento', 'cantrip-expansion', (v) => { v.choices = [{ what: 'cantrips', countByLevel: { 20: 2 } }]; }, 'countByLevel: manca il conteggio al livello del talento'],
        ['uno slot in più dell\'unico', 'perfect-encore', (v) => { v.delta = [{ stat: 'spellSlots', value: '+5' }]; }, 'feats[0].delta[0].value'],
    ])('talenti: %s', (_nome, slug, guasto, errore) => {
        atteso(validaFileTalenti(file(guasta(talenti(slug), guasto))), errore);
    });

    // 30: i numeri che il testo del talento dice
    it('i delta di numero dicono quello che dice il testo del talento', () => {
        expect(deltaControITesti()).toEqual([]);
        for (const [slug, valore, errore] of [['cantrip-expansion', '+1', 'cantrip-expansion.delta.cantrips'], ['perfect-encore', '+2', 'perfect-encore.delta.spellSlots'], ['minor-magic', '+1', 'minor-magic.delta.cantrips']]) {
            const talentiGuasti = new Map(caricaAtteso().talenti);
            const voce = talentiGuasti.get(slug)!;
            talentiGuasti.set(slug, { ...voce, delta: voce.delta.map((d) => ({ ...d, value: valore })) });
            atteso(deltaControITesti(talentiGuasti), errore);
        }
    });

    it.each<[string, 'rogue' | 'bard', (d: any) => void, string]>([
        // 19: l'azione è quella del compendio delle azioni, non il privilegio omonimo
        ['Hunt Prey con l\'_id del privilegio omonimo', 'rogue', (d) => { concessione(d, 'avenger', 'action').id = '0nIOGpHQNHsKSFKT'; }, 'avenger.grants: Hunt Prey'],
        // 21 e 22: la concessione da elenco è un talento, una sola
        ['Dedizione gratuita come azione', 'rogue', (d) => { sottoclasse(d, 'eldritch-trickster').grants.find((g: any) => g.choiceList).type = 'action'; }, 'eldritch-trickster.grants'],
        ['due Dedizioni gratuite', 'rogue', (d) => { const g = sottoclasse(d, 'eldritch-trickster').grants; g.push({ ...g.find((x: any) => x.choiceList) }); }, 'eldritch-trickster.grants'],
        // 23 e 24: l'incantesimo di focalizzazione è quello che insegna il talento concesso, ed è di focalizzazione
        ['incantesimo di focalizzazione a chi non ha il talento', 'rogue', (d) => {
            sottoclasse(d, 'thief').grants.push({ level: 1, type: 'focusSpell', name: 'Lingering Composition', slug: 'lingering-composition', id: 'irTdhxTixU9u9YUm' });
        }, 'thief.grants: incantesimo di focalizzazione'],
        ['incantesimo di focalizzazione del Maestro tolto', 'bard', (d) => {
            sottoclasse(d, 'maestro').grants = sottoclasse(d, 'maestro').grants.filter((g: any) => g.type !== 'focusSpell');
        }, 'maestro.grants: incantesimo di focalizzazione'],
        // D4: Soothe (documento vero, senza il tratto «focus») messo davvero fra le concessioni di Enigma come incantesimo di
        // focalizzazione: l'errore è quello del tratto, non quello del talento che lo insegna (che c'è lo stesso).
        ['Soothe come incantesimo di focalizzazione di Enigma', 'bard', (d) => {
            sottoclasse(d, 'enigma').grants.push({ level: 1, type: 'focusSpell', name: 'Soothe', slug: 'soothe', id: 'szIyEsvihc5e1w8n' });
        }, 'enigma.grants: Soothe non è un incantesimo di focalizzazione'],
        // D1: l'azione del compendio delle azioni scritta come talento (stesso nome, slug e _id)
        ['Hunt Prey scritta come talento', 'rogue', (d) => { concessione(d, 'avenger', 'action').type = 'feat'; }, 'avenger.grants: Hunt Prey (feat)'],
        ['Hunt Prey scritta come incantesimo', 'rogue', (d) => { concessione(d, 'avenger', 'action').type = 'focusSpell'; }, 'avenger.grants: Hunt Prey (focusSpell)'],
        ['incantesimo della musa di un altro rango', 'bard', (d) => { concessione(d, 'enigma', 'repertoireSpell').rank = 3; }, 'enigma.grants: Sure Strike'],
        // 25: una sottoclasse senza privilegio nei dati
        ['sottoclasse senza privilegio nei dati', 'rogue', (d) => { nuovoSlugGuasto(d, 'mastermind'); }, 'nessun-privilegio.slug: nessun privilegio con questo slug'],
        // 26: i requisiti di una debilitazione oltre il racket
        ['Bloody Debilitation senza l\'abilità', 'rogue', (d) => { delete debilitazione(d, 'bloody').requires.skill; }, 'bloody.skill'],
        ['Bloody Debilitation con un\'altra abilità', 'rogue', (d) => { debilitazione(d, 'bloody').requires.skill = 'athletics trained'; }, 'bloody.skill'],
        ['abilità richiesta a chi non la chiede', 'rogue', (d) => { debilitazione(d, 'frightened').requires.skill = 'medicine trained'; }, 'frightened.skill'],
        ['Critical Debilitation senza il tiro', 'rogue', (d) => { delete debilitazione(d, 'critical').requires.trigger; }, 'critical.trigger'],
        ['tiro richiesto a chi non lo chiede', 'rogue', (d) => { debilitazione(d, 'bloody').requires.trigger = 'critical success on the Strike'; }, 'bloody.trigger'],
        ['Critical Debilitation con un altro esito del tiro', 'rogue', (d) => { debilitazione(d, 'critical').requires.trigger = 'failure on the Strike'; }, 'critical.trigger: il testo chiede un successo critico'],
        ['Critical Debilitation estesa al successo normale', 'rogue', (d) => { debilitazione(d, 'critical').requires.trigger = 'critical success or success on the Strike'; }, 'critical.trigger: il testo chiede un successo critico'],
        // 34, 37, 38, 39: coperture che mancavano
        ['caratteristica della Dedizione dello Psichico', 'rogue', (d) => {
            d.choiceLists.eldritchDedications.find((x: any) => x.slug === 'psychic-dedication').ability = ['int'];
        }, 'psychic-dedication.ability'],
        ['incantesimo della musa cambiato per intero (nome, slug e _id)', 'bard', (d) => {
            Object.assign(concessione(d, 'enigma', 'repertoireSpell'), { name: 'Soothe', slug: 'soothe', id: 'szIyEsvihc5e1w8n' });
        }, 'enigma.grants: incantesimo della musa'],
        ['talento imposto con il solo _id sbagliato', 'bard', (d) => { d.classArchetypes[0].forcedFeats[0].id = 'AAAAAAAAAAAAAAAA'; }, 'wellspring-magic.forcedFeats'],
    ])('contro i dati: %s', (_nome, chiave, guasto, errore) => {
        atteso(controIDati(guasta(grezzo[chiave], guasto)), errore);
    });
});

describe('schema dell\'atteso: riferimenti fra le tabelle', () => {
    const errori = (guasto: (d: any) => void): string => {
        try {
            componiAtteso(guasta(grezzo, guasto));
        } catch (errore) {
            return (errore as Error).message;
        }
        return '';
    };
    const voce = (d: any, slug: string) => d.talenti.flatMap((f: any) => f.feats).find((f: any) => f.slug === slug);
    const togli = (d: any, slug: string) => d.talenti.forEach((f: any) => { f.feats = f.feats.filter((v: any) => v.slug !== slug); });

    it.each<[string, (d: any) => void, string]>([
        ['talento del racket senza voce', (d) => togli(d, d.rogue.subclasses[0].classFeats[0].slug), 'senza voce in talenti'],
        ['Dedizione dell\'Eldritch Trickster senza voce', (d) => togli(d, 'necromancer-dedication'), 'rogue.choiceLists.eldritchDedications'],
        ['talento obbligato senza voce', (d) => togli(d, 'wellspring-mage-dedication'), 'bard.classArchetypes[0].forcedFeats[0]'],
        ['_id diverso fra tabella e voce', (d) => { voce(d, 'avenger-dedication').id = 'AAAAAAAAAAAAAAAA'; }, '_id diverso dalla voce'],
        ['livello diverso fra tabella e voce', (d) => { d.rogue.subclasses[0].classFeats[0].level = 19; }, 'livello diverso dalla voce'],
        ['talento preso a un livello che la forma non ammette', (d) => { d.rogue.subclasses.find((s: any) => s.additionalClassFeats).additionalClassFeats[0].takenAt = 0; }, 'takenAt'],
        ['voce ripetuta fra due file', (d) => { d.talenti[0].feats.push(structuredClone(d.talenti[1].feats[0])); }, 'voce ripetuta'],
        ['classe scambiata', (d) => { d.rogue = structuredClone(d.bard); }, 'rogue.class.slug: atteso rogue'],
        ['file di talenti guasto', (d) => { d.talenti[0].feats[0].level = 0; }, 'talenti[0].feats[0].level'],
        ['interpretazione su un campo che il talento non ha', (d) => {
            d.bard.interpretations.find((x: any) => x.path.startsWith('talenti/')).path = 'talenti/misdirecting-composition.nulla';
        }, 'non porta a nulla: talenti/misdirecting-composition.nulla'],
        ['interpretazione su livelli oltre la tabella', (d) => {
            d.bard.interpretations.find((x: any) => x.path.includes('..')).path = 'levels[18..20].state.signatureSpells';
        }, 'non porta a nulla: levels[18..20]'],
    ])('%s', (_nome, guasto, errore) => {
        expect(errori(guasto)).toContain(errore);
    });

    it('senza guasti non lancia', () => {
        expect(errori(() => undefined)).toBe('');
    });
});

// Chierico e Guerriero: i campi e le scelte che Ladro e Bardo non hanno.
describe('schema dell\'atteso: Chierico e Guerriero', () => {
    it.each<[string, 'cleric' | 'fighter', (d: any) => void, string]>([
        ['divinità non scelta', 'cleric', (d) => { rimuovi(d, 1, 'deity'); }, 'levels[0].gains.choices: deity'],
        ['dottrina non scelta', 'cleric', (d) => { rimuovi(d, 1, 'doctrine'); }, 'levels[0].gains.choices: doctrine'],
        ['fonte divina non scelta', 'cleric', (d) => { rimuovi(d, 1, 'divine font'); }, 'levels[0].gains.choices: divine font'],
        ['santificazione da un\'altra fonte', 'cleric', (d) => { scelta(d, 1, 'sanctification').from = 'deities'; }, '.from: atteso sanctification of the deity (or none)'],
        ['elenco delle divinità tolto', 'cleric', (d) => { delete d.choiceLists.deities; }, 'choiceLists.deities: serve alla scelta deity'],
        ['fonte divina mancante a un livello', 'cleric', (d) => { delete d.levels[7].state.divineFont; }, 'levels[7].state.divineFont: manca'],
        ['fonte divina che scende di rango', 'cleric', (d) => { d.levels[18].state.divineFont.rank = 8; }, 'levels[18].state.divineFont.rank: scende'],
        ['Chierico con un repertorio', 'cleric', (d) => { d.levels[0].state.repertoireBeforeMuse = d.levels[0].state.slots; }, 'levels[0].state.repertoireBeforeMuse: di troppo'],
        ['Chierico senza slot', 'cleric', (d) => { delete d.levels[0].state.slots; }, 'levels[0].state.slots: manca'],
        ['Chierico con un gruppo d\'arma', 'cleric', (d) => { d.levels[4].state.weaponGroup = null; }, 'levels[4].state.weaponGroup: di troppo'],
        ['dominio sconosciuto', 'cleric', (d) => { d.choiceLists.deities[0].domains[0] = 'citta'; }, 'choiceLists.deities[0].domains[0]: dominio sconosciuto: citta'],
        ['divinità ripetuta', 'cleric', (d) => { d.choiceLists.deities[1].slug = d.choiceLists.deities[0].slug; }, 'choiceLists.deities[1].slug: ripetuto'],
        ['concessione da un privilegio che non c\'è', 'cleric', (d) => { sottoclasse(d, 'warpriest').grants[0].feature = 'nessuno'; }, 'grants[0].feature: privilegio sconosciuto: nessuno'],
        ['Reactive Strike del credo prima del suo privilegio', 'cleric', (d) => { sottoclasse(d, 'battle-creed').grants[1].level = 1; }, 'grants[1].level: atteso 9'],
        ['competenza sconosciuta in una dottrina', 'cleric', (d) => { sottoclasse(d, 'warpriest').rankOverlay.volonta = { 1: 2 }; }, 'rankOverlay.volonta: chiave sconosciuta'],
        ['etichetta di sottoclasse tolta', 'cleric', (d) => { delete d.subclassTag; }, 'subclassTag: va con almeno una sottoclasse'],
        ['abilità di classe non scelta', 'fighter', (d) => { rimuovi(d, 1, 'class skill'); }, 'levels[0].gains.choices: class skill'],
        ['caratteristica chiave non scelta', 'fighter', (d) => { rimuovi(d, 1, 'keyAbility'); }, 'levels[0].gains.choices: keyAbility'],
        ['gruppo d\'arma del 5° non scelto', 'fighter', (d) => { rimuovi(d, 5, 'weapon group'); }, 'levels[4].gains.choices: weapon group'],
        ['gruppo d\'arma del 13° non scelto', 'fighter', (d) => { rimuovi(d, 13, 'weapon group'); }, 'levels[12].gains.choices: weapon group'],
        ['gruppo d\'arma che scende', 'fighter', (d) => { d.levels[18].state.weaponGroup.simpleMartialUnarmed = 3; }, 'levels[18].state.weaponGroup: scende'],
        ['talento giornaliero del 9° fino al 14°', 'fighter', (d) => { scelta(d, 9, 'fighter feat (daily)').from = 'fighter feats up to 14th level'; }, 'fighter feat (daily)'],
        ['flessibilità migliorata dal 14°', 'fighter', (d) => { d.levels[13].state.combatFlexibility = [8, 14]; }, 'levels[13].state.combatFlexibility: atteso [8]'],
        ['Guerriero con slot', 'fighter', (d) => { d.levels[0].state.slots = Array(10).fill(0); }, 'levels[0].state.slots: di troppo'],
        ['archetipo che sopprime un privilegio inesistente', 'fighter', (d) => { d.classArchetypes[0].suppresses = ['scudo']; }, 'classArchetypes[0].suppresses[0]: privilegio sconosciuto: scudo'],
        ['archetipo con un gruppo d\'arma inesistente', 'fighter', (d) => { d.classArchetypes[0].weaponGroups = ['lancia']; }, 'classArchetypes[0].weaponGroups[0]: gruppo sconosciuto: lancia'],
    ])('%s', (_nome, chiave, guasto, errore) => {
        atteso(validaTabellaClasse(guasta(grezzo[chiave], guasto)), errore);
    });
});
