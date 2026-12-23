import { describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { it as itDict } from '../i18n/it';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';
import {
    monsterDamageTextIt, monsterDefenseTextIt, monsterLanguagesTextIt, monsterSaveNoteIt, monsterSensesTextIt, monsterSkillNameIt, monsterSkillsTextIt,
    monsterSpeedsTextIt,
} from './monsterTextIt';

describe('monsterSpeedsTextIt', () => {
    it('swim/climb/fly/burrow diventano i nomi nuoto/scalata/volo/scavo; il resto resta', () => {
        expect(monsterSpeedsTextIt('20 ft, swim 25 ft')).toBe('20 ft, nuoto 25 ft');
        // Creature N4: il dettaglio è il nome di una capacità già tradotta (Earth Glide = Scivolare nella Terra)
        expect(monsterSpeedsTextIt('25 ft, climb 20 ft, fly 40 ft, burrow 10 ft (earth glide)')).toBe('25 ft, scalata 20 ft, volo 40 ft, scavo 10 ft (scivolare nella terra)');
        expect(monsterSpeedsTextIt('25 ft (zzz unknown)')).toBe('25 ft (zzz unknown)');
        expect(monsterSpeedsTextIt('30 ft')).toBe('30 ft');
        expect(monsterSpeedsTextIt('')).toBe('');
    });
    it('coccodrillo evocato: la riga delle velocità non ha più «swim»', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature('crocodile'))!, { id: 'db:crocodile' });
        expect(monster.speeds).toMatch(/swim/);
        expect(monsterSpeedsTextIt(monster.speeds)).not.toMatch(/swim/);
        expect(monsterSpeedsTextIt(monster.speeds)).toMatch(/nuoto/);
    });
    it('anche le etichette delle Velocità nell’interfaccia sono nomi: forme di battaglia, pacchetti, Schiavi Mobili', () => {
        const kinds = { fly: 'volo', swim: 'nuoto', climb: 'scalata', burrow: 'scavo' } as const;
        for (const [kind, noun] of Object.entries(kinds)) {
            const label = noun.charAt(0).toUpperCase() + noun.slice(1);
            expect(itDict[`battleForm.speed.${kind}`]).toBe(label);
            expect(itDict[`customPackUi.opt.${kind}`]).toBe(label);
            if (kind !== 'burrow') expect(itDict[`necromancer.move.${kind}`]).toBe(noun);
        }
        expect(itDict['necromancer.overburdening']).toContain('Velocità di scalata, volo e nuoto');
    });
});

async function convert(id: string) {
    const creature = await loadCreature(id);
    expect(creature, id).not.toBeNull();
    return foundryCreatureToGMMonster(creature!, { id: `db:${id}` });
}

describe('monsterTextIt - creature reali', () => {
    it('lupo: danno «plus knockdown» -> «più Sgambettare», sensi in italiano con distanza in metri', async () => {
        const wolf = await convert('wolf');
        const jaws = wolf.attacks.find(attack => attack.name === 'Jaws')!;
        // I dati salvati restano in inglese (glossario e tiri li leggono cosi')
        expect(jaws.damage).toBe('1d6+2 piercing plus knockdown');
        expect(monsterDamageTextIt(jaws.damage)).toBe('1d6+2 perforante più Sgambettare');
        expect(wolf.senses).toBe('low light vision, scent 30 ft (imprecise)');
        expect(monsterSensesTextIt(wolf.senses)).toBe('visione crepuscolare, fiuto 9 m (impreciso)');
    });

    it('spingere con distanza e danni persistenti/spargimento', () => {
        expect(monsterDamageTextIt('2d10+12 bludgeoning plus Push 10 feet')).toBe('2d10+12 contundente più Spingere 3 m');
        expect(monsterDamageTextIt('1d8 piercing plus improved grab, improved knockdown')).toBe('1d8 perforante più Afferrare Migliorato, Sgambettare Migliorato');
        expect(monsterDamageTextIt('3d12+14 piercing plus 3d6 persistent bleed')).toBe('3d12+14 perforante più 3d6 danni persistenti da sanguinamento');
        expect(monsterDamageTextIt('1d6+2 fire plus 1d4 splash fire')).toBe('1d6+2 fuoco più 1d4 fuoco a spargimento');
        // effetti propri della creatura (veleni, malattie): il nome già tradotto altrove vale anche qui (creature N4, decisione del
        // coordinatore 2026-12-03: nome uguale = stessa capacità); un nome sconosciuto resta invariato, mai tradotto a meta'
        expect(monsterDamageTextIt('1d6+1 piercing plus ghoul fever')).toBe('1d6+1 perforante più Febbre del Ghoul');
        expect(monsterDamageTextIt('1d6+1 piercing plus zzz unknown fever')).toBe('1d6+1 perforante più zzz unknown fever');
        expect(monsterDamageTextIt('')).toBe('');
    });

    it('Lupo Rognoso: «plus fleas» -> «più pulci», dati salvati in inglese', async () => {
        const mangy = await convert('mangy-wolf');
        const jaws = mangy.attacks.find(attack => attack.name === 'Jaws')!;
        expect(jaws.damage).toBe('1d6+1 piercing plus fleas');
        expect(monsterDamageTextIt(jaws.damage)).toBe('1d6+1 perforante più pulci');
        expect(monsterDamageTextIt('1d6+1 piercing plus fleas, knockdown')).toBe('1d6+1 perforante più pulci, Sgambettare');
    });

    it('Skeleton Guard: immunita in italiano', async () => {
        const guard = await convert('skeleton-guard');
        expect(guard.immunities).toBe('death effects, disease, paralyzed, poison, unconscious, bleed');
        expect(monsterDefenseTextIt(guard.immunities)).toBe('effetti di morte, malattia, Paralizzato, veleno, Privo di Sensi, sanguinamento');
    });

    it('Angelic Chorus: debolezze e resistenze con valore', async () => {
        const chorus = await convert('angelic-chorus');
        expect(monsterDefenseTextIt(chorus.weaknesses)).toBe('danni ad area 10, danni da spargimento 10, sacrilego 10');
        expect(monsterDefenseTextIt(chorus.resistances)).toBe('sonoro 15');
    });

    it('Aapoph Granitescale: sensi, linguaggi e abilita', async () => {
        const aapoph = await convert('aapoph-granitescale');
        expect(monsterSensesTextIt(aapoph.senses)).toBe('scurovisione, fiuto 9 m (impreciso)');
        expect(monsterLanguagesTextIt(aapoph.languages)).toMatch(/^Aklo, Comune, Sakvroth \(Telepatia 30 m\)$/);
        expect(monsterSkillsTextIt(aapoph.skills)).toBe('Acrobazia +14, Atletica +15, Intimidazione +15');
    });
});

describe('monsterTextIt - correttivo L12 lotto 2', () => {
    it('Air Scamp: «darkvision; fog vision» -> entrambe le parti in italiano, separatore «;» conservato', async () => {
        const scamp = await convert('air-scamp');
        expect(scamp.senses).toBe('darkvision; fog vision');
        expect(monsterSensesTextIt(scamp.senses)).toBe('scurovisione; visione nella nebbia');
        expect(monsterSensesTextIt('scent 30 ft (imprecise), darkvision; mist vision')).toBe('fiuto 9 m (impreciso), scurovisione; visione nella nebbia');
    });

    it('Dybbuk: resistenze senza parole inglesi (tutti i danni, Tocco Spettrale, spirituale, non magico)', async () => {
        const dybbuk = await convert('dybbuk');
        const text = monsterDefenseTextIt(dybbuk.resistances);
        expect(text).toBe('tutti i danni 10 (eccetto forza, Tocco Spettrale, spirituale, vitalità; doppio contro non magico)');
        expect(text).not.toMatch(/\b(?:all|damage|ghost|touch|spirit|vitality|magical|except|double)\b/);
        expect(monsterDefenseTextIt('all damage 5 (double vs. non-magical)')).toBe('tutti i danni 5 (doppio contro non magico)');
    });

    it('tipi di danno come il glossario e le chiavi gm.damageType: freddo e spirituale (non gelo / spirito)', () => {
        expect(monsterDamageTextIt('2d6 cold')).toBe('2d6 freddo');
        expect(monsterDamageTextIt('2d6 spirit plus 1d4 persistent cold')).toBe('2d6 spirituale più 1d4 danni persistenti da freddo');
        expect(monsterDefenseTextIt('cold 5, spirit 10')).toBe('freddo 5, spirituale 10');
    });

    it('«plus grab (DC 20)» conserva il testo dopo l\'effetto, con DC reso «CD» in italiano', () => {
        expect(monsterDamageTextIt('1d8 piercing plus grab (DC 20)')).toBe('1d8 perforante più Afferrare (CD 20)');
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (DC 22)')).toBe('1d8 perforante più Spingere 3 m (CD 22)');
        expect(monsterDamageTextIt('1d8 piercing plus grab')).toBe('1d8 perforante più Afferrare');
    });

    // QA lotto E1, difetto C: una difesa scritta a mano nell'Editor Bestiario si legge come quella della scheda del giocatore
    it('«haunt» e i danni «from haunts» sono infestazioni', () => {
        expect(monsterDefenseTextIt('haunt 5')).toBe('infestazione 5');
        expect(monsterDefenseTextIt('haunts 5, fire 3')).toBe('infestazioni 5, fuoco 3');
        expect(monsterDefenseTextIt('damage from haunts 5')).toBe('danni da infestazione 5');
        expect(monsterDefenseTextIt('void and spirit damage from haunt/spirit/undead 5')).toBe('danni da vuoto e spirituali da infestazione / spirito / non morto 5');
        expect(monsterDefenseTextIt('all damage from haunts and spirits 5')).toBe('danni da infestazione / spirito 5');
        expect(monsterDefenseTextIt('physical 5 (except haunts)')).toBe('fisico 5 (eccetto infestazioni)');
    });

    it('una frase «damage from» con una parola senza resa resta in inglese', () => {
        expect(monsterDefenseTextIt('damage from cursed clowns 5')).toBe('damage from cursed clowns 5');
        expect(monsterDefenseTextIt('weird damage from haunts 5')).toBe('weird damage from haunts 5');
    });

    it('termini di difesa: una traduzione solo parziale lascia l\'inglese intero', () => {
        expect(monsterDefenseTextIt('fire spells 5')).toBe('fire spells 5');
        expect(monsterDefenseTextIt('fire 5')).toBe('fuoco 5');
        expect(monsterDefenseTextIt('acid 5, poison 5')).toBe('acido 5, veleno 5');
    });
});

describe('monsterTextIt - L12 lotto 3a (improved-grab, N-foot, tipi a più parole)', () => {
    it('«improved-grab» col trattino è lo stesso effetto di «improved grab»', () => {
        expect(monsterDamageTextIt('2d8+9 piercing plus improved grab')).toBe('2d8+9 perforante più Afferrare Migliorato');
        expect(monsterDamageTextIt('2d8+9 piercing plus improved-grab')).toBe('2d8+9 perforante più Afferrare Migliorato');
        // il testo dopo il nome si conserva, senza il trattino residuo
        expect(monsterDamageTextIt('2d8 bludgeoning plus improved-grab (DC 25)')).toBe('2d8 contundente più Afferrare Migliorato (CD 25)');
    });

    it('«10-foot» e «10 feet» diventano metri (1,5 m = 5 ft, virgola italiana)', () => {
        expect(monsterDamageTextIt('1d6 piercing plus Push 10 feet')).toBe('1d6 perforante più Spingere 3 m');
        expect(monsterDamageTextIt('1d6 piercing plus Push 10-foot')).toBe('1d6 perforante più Spingere 3 m');
        expect(monsterDamageTextIt('1d6 piercing plus Pull 5-foot')).toBe('1d6 perforante più Tirare 1,5 m');
        expect(monsterDamageTextIt('1d6 piercing plus Push 15 ft (DC 20)')).toBe('1d6 perforante più Spingere 4,5 m (CD 20)');
    });

    it('un tipo di danno a più parole si traduce solo per intero', () => {
        expect(monsterDamageTextIt('3d6 piercing plus 2d6 persistent bleed')).toBe('3d6 perforante più 2d6 danni persistenti da sanguinamento');
        // «1» al singolare, e la stessa forma del parser delle descrizioni (italianPersistentDamage)
        expect(monsterDamageTextIt('1d6 piercing plus 1 persistent bleed')).toBe('1d6 perforante più 1 danno persistente da sanguinamento');
        expect(monsterDamageTextIt('1d8 persistent fire')).toBe(parsePF2EAnnotations('@Damage[1d8[persistent,fire]] danni', 'it').trim());
        expect(monsterDamageTextIt('1d4 splash fire')).toBe('1d4 fuoco a spargimento');
        // negativo: una parola ignota lascia l'intera voce in inglese (niente «1d6 foo sanguinamento»)
        expect(monsterDamageTextIt('1d6 foo bleed')).toBe('1d6 foo bleed');
        expect(monsterDamageTextIt('1d6 piercing plus 1d6 foo bleed')).toBe('1d6 perforante più 1d6 foo bleed');
    });

    it('una distanza dentro il resto non si duplica in testa: «Grab (DC 20, 10-foot)» ha una sola distanza, in metri', () => {
        expect(monsterDamageTextIt('1d8 piercing plus Grab (DC 20, 10-foot)')).toBe('1d8 perforante più Afferrare (CD 20, 3 m)');
        expect(monsterDamageTextIt('1d8 piercing plus Grab (DC 20, 30-foot)')).toBe('1d8 perforante più Afferrare (CD 20, 9 m)');
        // «push or pull» = due effetti alternativi, mai «Spingere or pull»
        expect(monsterDamageTextIt('2d12+11 bludgeoning plus push or pull 10 feet')).toBe('2d12+11 contundente più Spingere o Tirare 3 m');
        expect(monsterDamageTextIt('2d8+7 bludgeoning plus push or pull')).toBe('2d8+7 contundente più Spingere o Tirare');
        // distanza in testa + altra nel resto: ciascuna al suo posto
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (DC 22, 30-foot line)')).toBe('1d8 perforante più Spingere 3 m (CD 22, linea di 9 m)');
    });

    it('forme d\'area dopo la distanza in italiano, come nel glossario: linea / cono / emanazione / esplosione di N m', () => {
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (DC 22, 30-foot line)')).not.toMatch(/\b(?:line|cone|emanation|foot|feet|ft)\b/i);
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (DC 22, 30-foot cone)')).toBe('1d8 perforante più Spingere 3 m (CD 22, cono di 9 m)');
        expect(monsterDamageTextIt('1d8 piercing plus Pull 5 feet (DC 22, 10-foot emanation)')).toBe('1d8 perforante più Tirare 1,5 m (CD 22, emanazione di 3 m)');
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (30 feet line)')).toBe('1d8 perforante più Spingere 3 m (linea di 9 m)');
        expect(monsterDamageTextIt('1d8 piercing plus Push 10 feet (DC 22, 20-foot burst)')).toBe('1d8 perforante più Spingere 3 m (CD 22, esplosione di 6 m)');
    });

    it('«X or Y» vale per le quattro basi del glossario (push, pull, grab, knockdown)', () => {
        expect(monsterDamageTextIt('2d8 bludgeoning plus push or grab')).toBe('2d8 contundente più Spingere o Afferrare');
        expect(monsterDamageTextIt('2d8 bludgeoning plus grab or knockdown')).toBe('2d8 contundente più Afferrare o Sgambettare');
        // Prefisso «improved» su uno o su entrambi (UX-L2 residuo): «Afferrare Migliorato o Sgambettare»
        expect(monsterDamageTextIt('2d8 bludgeoning plus improved grab or knockdown')).toBe('2d8 contundente più Afferrare Migliorato o Sgambettare');
        expect(monsterDamageTextIt('2d8 bludgeoning plus improved-grab or knockdown')).toBe('2d8 contundente più Afferrare Migliorato o Sgambettare');
        expect(monsterDamageTextIt('2d8 bludgeoning plus knockdown or improved grab')).toBe('2d8 contundente più Sgambettare o Afferrare Migliorato');
        expect(monsterDamageTextIt('2d8 bludgeoning plus knockdown or pull 10 feet')).toBe('2d8 contundente più Sgambettare o Tirare 3 m');
        expect(monsterDamageTextIt('2d8 bludgeoning plus Push or Grab (DC 20)')).toBe('2d8 contundente più Spingere o Afferrare (CD 20)');
        // la coppia originale resta com'era
        expect(monsterDamageTextIt('2d8 bludgeoning plus push or pull')).toBe('2d8 contundente più Spingere o Tirare');
    });
});

describe('monsterTextIt - casi limite', () => {
    it('voci sconosciute restano come sono (niente frasi miste), mai null o undefined', () => {
        expect(monsterSensesTextIt('weird sense 30 ft')).toBe('weird sense 30 ft');
        expect(monsterDefenseTextIt('flibber 5')).toBe('flibber 5');
        expect(monsterDefenseTextIt('physical 5 (except silver; double vs. magical)')).toBe('fisico 5 (eccetto argento; doppio contro magico)');
        expect(monsterLanguagesTextIt('Klingon')).toBe('Klingon');
        expect(monsterLanguagesTextIt('')).toBe('');
        expect(monsterSkillNameIt('Arcana Lore')).toBe('Sapienza (Arcana)');
        expect(monsterSkillNameIt('Zorp')).toBe('Zorp');
    });

    it('un testo gia italiano (mostro scritto dal GM) non viene toccato', () => {
        expect(monsterDamageTextIt('1d6+2 perforante più Afferrare')).toBe('1d6+2 perforante più Afferrare');
        expect(monsterSensesTextIt('scurovisione, fiuto 9 m')).toBe('scurovisione, fiuto 9 m');
        expect(monsterDefenseTextIt('fuoco 5')).toBe('fuoco 5');
    });
});

describe('QA giro 2 (EF/G): note dei TS e delle lingue in italiano', () => {
    it('Seugathi e simili: «+1 status to all saves vs. magic» (testo esatto dei dati, 393 creature)', () => {
        expect(monsterSaveNoteIt('+1 status to all saves vs. magic')).toBe('+1 di status a tutti i tiri salvezza contro la magia');
        expect(monsterSaveNoteIt('+2 status to all saves vs. magic; +1 circumstance to all saves vs. poison')).toBe('+2 di status a tutti i tiri salvezza contro la magia; +1 di circostanza a tutti i tiri salvezza contro il veleno');
        expect(monsterSaveNoteIt('+1 to all saves vs. magic')).toBe('+1 a tutti i tiri salvezza contro la magia');
        expect(monsterSaveNoteIt('+2 status to all saves vs. sleep')).toBe('+2 status to all saves vs. sleep');
        expect(monsterSaveNoteIt('')).toBe('');
    });
    it('Shade (Astral Plane): la nota «any one spoken in life (such as common)» è tradotta', () => {
        expect(monsterLanguagesTextIt('(any one spoken in life (such as common))')).toBe('(una lingua parlata in vita, come il Comune)');
    });
});
