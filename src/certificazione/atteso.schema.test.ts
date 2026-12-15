/**
 * Schema dell'atteso (fase 9, lotto L4): le tabelle vere passano, ogni guasto di forma, invariante o riferimento dà un errore
 * col suo percorso. Il contenuto contro i dati Foundry sta in atteso.test.ts e talenti.test.ts.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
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

/** Testo di un privilegio di classe, senza marcatura; il file sta in una sottocartella qualsiasi. */
function testoPrivilegio(slug: string): string {
    const radicePrivilegi = join(here, '..', 'data', 'pf2e', 'class-features');
    const file = readdirSync(radicePrivilegi, { recursive: true, encoding: 'utf8' })
        .find((f) => basename(f) === `${slug}.json`);
    const documento = JSON.parse(readFileSync(join(radicePrivilegi, file!), 'utf8'));
    return documento.system.description.value
        .replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\]/g, '$1')
        .replace(/<[^>]+>/g, ' ');
}

const NOMI_CARATTERISTICHE: Record<string, string> = {
    str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};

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
    for (const fonte of [...tabella.subclasses, ...tabella.classArchetypes]) {
        if (!fonte.forcedFeats) continue;
        const livelloDetto = Number(/as your (\d+)(?:st|nd|rd|th)-level class feat/.exec(testoPrivilegio(fonte.slug))?.[1]);
        for (const talento of fonte.forcedFeats) {
            if (talento.level !== livelloDetto) errori.push(`${fonte.slug}.forcedFeats: il privilegio dice ${livelloDetto}`);
        }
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
        ['Conoscenza scritta male nella voce', (d) => { voceDi(d, 'bardic-lore').trainedSkills[0].skill = 'lore:bardc'; }, 'bardic-lore senza un talento concesso'],
        ['Conoscenza scritta male nella tabella', (d) => { sottoclasse(d.bard, 'enigma').trainedSkills.fixed = ['bardc-lore']; }, 'bardc-lore senza un talento concesso'],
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
