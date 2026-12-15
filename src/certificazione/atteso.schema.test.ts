/**
 * Schema dell'atteso (fase 9, lotto L4): le tabelle vere passano, ogni guasto di forma, invariante o riferimento dà un errore
 * col suo percorso. Il contenuto contro i dati Foundry sta in atteso.test.ts e talenti.test.ts.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
    caricaAtteso, componiAtteso, leggiGrezzo, validaFileTalenti, validaTabellaClasse, validaTabellaComune,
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

describe('schema dell\'atteso: le tabelle vere', () => {
    it('caricano senza errori e sono intere', () => {
        const tabelle = caricaAtteso();
        expect(Object.keys(tabelle.classi).sort()).toEqual(['bard', 'rogue']);
        for (const tabella of Object.values(tabelle.classi)) expect(tabella.levels).toHaveLength(20);
        expect(Object.keys(tabelle.comune.formulas)).toHaveLength(17);
        // Almeno i 111 talenti da ladro e i 96 da bardo del progetto del banco (§2.3)
        expect(tabelle.talenti.size).toBeGreaterThanOrEqual(207);
        expect(tabelle.talenti.get('nimble-dodge')?.level).toBe(1);
    });

    it.each(['rogue', 'bard'] as const)('%s: quello che atteso.test non guarda nel JSON della classe', (chiave) => {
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
        ['statistica inventata', 'combat-reading', (v) => { v.delta = [{ stat: 'ac', value: '1' }]; }, 'feats[0].delta[0].stat: valore non ammesso'],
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
        ['talento preso sotto il suo livello', (d) => { d.rogue.subclasses.find((s: any) => s.additionalClassFeats).additionalClassFeats[0].takenAt = 0; }, 'takenAt'],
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
