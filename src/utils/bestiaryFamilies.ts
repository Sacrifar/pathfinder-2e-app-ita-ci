/**
 * Lotto C2b: regole per famiglie di capacita' del bestiario (Archivio creature del GM), nel solco di `actionTextFamilyIt` degli evocati.
 * Ogni regola copre molti mostri con un solo test: se il testo/nome non rientra nello schema esatto, `undefined` (resta l'inglese, voce per voce).
 * Il soggetto inglese («The zebub», «The dragon») diventa «la creatura»: la regola vale per ogni mostro (come Pack Attack e Constrict).
 * Traduzioni non ufficiali, coerenti con docs/report/trad-evocati.md e con i nomi gia' in `names` dei lotti.
 */
import { convertFeetInItalianText } from './formatDistance';
import { localizeSpellDamage } from './spellText';
import { TRAIT_IT } from './traitLabel';

const SAVE_IT: Readonly<Record<string, string>> = { fortitude: 'Tempra', reflex: 'Riflessi', will: 'Volontà' };
const SIZE_IT: Readonly<Record<string, string>> = {
    tiny: 'Minuscola', small: 'Piccola', medium: 'Media', large: 'Grande', huge: 'Enorme', gargantuan: 'Mastodontica',
};
/** Parte del corpo di un Colpo/Calpestare: «claw Strike» -> «Colpo di artiglio». */
const PART_IT: Readonly<Record<string, string>> = {
    claw: 'artiglio', claws: 'artigli', jaws: 'fauci', jaw: 'fauci', tail: 'coda', wing: 'ala', wings: 'ali', horn: 'corno', horns: 'corna',
    fangs: 'zanne', fang: 'zanna', bite: 'morso', foot: 'piede', feet: 'piedi', hoof: 'zoccolo', hooves: 'zoccoli', leg: 'zampa', legs: 'zampe',
    tentacle: 'tentacolo', tentacles: 'tentacoli', talon: 'artiglio', talons: 'artigli', tusk: 'zanna', tusks: 'zanne', stinger: 'pungiglione',
    fist: 'pugno', mandibles: 'mandibole', beak: 'becco', pincer: 'chela', pincers: 'chele', antler: 'palco', antlers: 'palchi',
    special: 'speciale',
};
const DAMAGE_PLURAL_IT: Readonly<Record<string, string>> = { bludgeoning: 'contundenti', piercing: 'perforanti', slashing: 'taglienti' };
const COUNT_IT: Readonly<Record<string, string>> = { one: 'un', two: 'due', three: 'tre', four: 'quattro' };
/** Cosa contrasta un bonus «vs. X»: con articolo, minuscolo (dopo «contro»). */
const SAVE_KIND_IT: Readonly<Record<string, string>> = {
    Fear: 'la paura', 'Death Effects': 'gli effetti di morte', Mental: 'gli effetti mentali', 'Mental Effects': 'gli effetti mentali',
    Emotion: 'gli effetti di emozione', 'Emotion Effects': 'gli effetti di emozione', Poison: 'il veleno', Disease: 'le malattie', Cold: 'il freddo', Sonic: 'gli effetti sonori',
    Auditory: 'gli effetti uditivi', Unholy: 'gli effetti empi', Chaotic: 'gli effetti caotici', Good: 'gli effetti del bene',
    'Magical Effects': 'gli effetti magici', 'Arcane Magic': 'la magia arcana', 'Primal Magic': 'la magia primordiale',
    'Dream and Sleep': 'i sogni e il sonno', Illusions: 'le illusioni', Disarm: 'il Disarmare', Water: "gli effetti dell'acqua",
    Earth: 'gli effetti della terra', 'Shove and Trip': 'Spingere e Sgambettare', 'Auditory and Visual': 'gli effetti uditivi e visivi',
    'Mental or Divine': 'gli effetti mentali o divini', 'Darkness or Shadow': "l'oscurità o l'ombra", 'Air and Electricity': "l'aria e l'elettricità",
};
const BONUS_IT: Readonly<Record<string, string>> = { Status: 'di stato', Circumstance: 'di circostanza', Item: 'di oggetto' };
const SKILL_IT: Readonly<Record<string, string>> = {
    Initiative: "all'Iniziativa", Perception: 'a Percezione', 'Sense Motive': 'a Intuire le Intenzioni', Acrobatics: 'ad Acrobazia', Arcana: 'ad Arcano',
    Athletics: 'ad Atletica', Crafting: 'ad Artigianato', Deception: 'a Inganno', Diplomacy: 'a Diplomazia', Intimidation: 'a Intimidire',
    Medicine: 'a Medicina', Nature: 'a Natura', Occultism: 'a Occultismo', Performance: 'a Intrattenere', Religion: 'a Religione',
    Society: 'a Società', Stealth: 'a Furtività', Survival: 'a Sopravvivenza', Thievery: 'a Furto',
};
const SKILL_NAME_IT: Readonly<Record<string, string>> = {
    Perception: 'Percezione', Acrobatics: 'Acrobazia', Arcana: 'Arcano', Athletics: 'Atletica', Crafting: 'Artigianato', Deception: 'Inganno',
    Diplomacy: 'Diplomazia', Intimidation: 'Intimidire', Medicine: 'Medicina', Nature: 'Natura', Occultism: 'Occultismo',
    Performance: 'Intrattenere', Religion: 'Religione', Society: 'Società', Stealth: 'Furtività', Survival: 'Sopravvivenza', Thievery: 'Furto',
};

/** «Aura, Magical» -> «Aura, Magica»; `undefined` se un tratto non e' noto. */
function traitsIt(list: string): string | undefined {
    const out: string[] = [];
    for (const raw of list.split(',')) {
        const key = raw.trim().toLowerCase();
        const it = TRAIT_IT[key];
        if (!it) return undefined;
        out.push(it.charAt(0).toUpperCase() + it.slice(1));
    }
    return out.join(', ');
}

function strikeCount(count: string, part: string): string | undefined {
    const n = COUNT_IT[count.toLowerCase()];
    const noun = PART_IT[part.toLowerCase()];
    if (!n || !noun) return undefined;
    const of = /^(ala|ali)$/.test(noun) ? "d'" : 'di '; // elisione: «Colpo d'ala»
    return `${n} ${count.toLowerCase() === 'one' ? 'Colpo' : 'Colpi'} ${of}${noun}`;
}

/** Il testo di una capacita' del bestiario, se rientra in una famiglia a regola; `nameIt` rende il nome di una capacita' citata. */
export function bestiaryFamilyTextIt(action: { name: string; text: string }, nameIt: (name: string) => string): string | undefined {
    const text = (action.text ?? '').trim();
    if (!text) return undefined;
    let m: RegExpExecArray | null;
    const translatedName = (name: string): string | undefined => {
        const it = nameIt(name.trim());
        return it !== name.trim() ? it : undefined;
    };

    // Attacco Furtivo: «The X deals an extra 1d6 precision damage to Off-Guard creatures.» e varianti (Strikes, additional, senza articolo)
    m = /^The .+? Strikes deal (?:an? )?(?:(?:extra|additional) )?(\d+(?:d\d+)?) (?:(?:extra|additional) )?precision damage to Off-Guard creatures\.?$/i.exec(text);
    if (m) return `I Colpi della creatura infliggono ${m[1]} danni extra di precisione alle creature Impreparate.`;
    // «precision» è facoltativo: le schede della Beginner Box dicono solo «an additional 1d6 damage» (resa fedele, senza «di precisione»)
    m = /^(?:The |An? )?.+? deals? (?:an? )?(?:(?:extra|additional) )?(\d+(?:d\d+)?) (?:(?:extra|additional) )?(precision )?damage to Off-Guard creatures\.?$/i.exec(text);
    if (m) return `La creatura infligge ${m[1]} danni extra${m[2] ? ' di precisione' : ''} alle creature Impreparate.`;
    // Beginner Box: «The kobold warrior deals an extra 1d4 damage to creatures that have the Off-Guard condition.»
    m = /^(?:The |An? )?.+? deals? (?:an? )?(?:extra|additional) (\d+(?:d\d+)?)(?: damage)? to creatures that have the Off-Guard condition\.?$/i.exec(text);
    if (m) return `La creatura infligge ${m[1]} danni extra alle creature che hanno la condizione Impreparato.`;

    // Smoke Vision
    if (/^The [^.]+? ignores the Concealed condition from smoke\.?$/i.test(text)) return 'La creatura ignora la condizione Occultato causata dal fumo.';

    // Aura/emanazione con tiro salvezza: «(Aura, Olfactory) 30 feet fortitude save DC 33 Stench» (e «90 feet. will save DC 41 Frightful Presence»)
    m = /^\(([^)]+)\) (\d+) feet([.,]?) (basic )?(fortitude|reflex|will) save DC (\d+) (.+)$/i.exec(text);
    if (m) {
        const traits = traitsIt(m[1]);
        const ability = translatedName(m[7]);
        if (traits && ability) {
            const save = `${m[4] ? 'tiro salvezza base su' : 'tiro salvezza su'} ${SAVE_IT[m[5].toLowerCase()]}`;
            return `(${traits}) ${convertFeetInItalianText(`${m[2]} feet`)}${m[3]} ${save} CD ${m[6]} ${ability}`;
        }
    }
    // Solo il tiro salvezza: «reflex save DC 36 Buck»
    m = /^(basic )?(fortitude|reflex|will) save DC (\d+) (.+)$/i.exec(text);
    if (m) {
        const ability = translatedName(m[4]);
        if (ability) return `${m[1] ? 'tiro salvezza base su' : 'tiro salvezza su'} ${SAVE_IT[m[2].toLowerCase()]} CD ${m[3]} ${ability}`;
    }
    // Trample: «Huge or smaller, foot, basic reflex save DC 28 Trample»
    m = /^(Tiny|Small|Medium|Large|Huge|Gargantuan)( or smaller)?, ([a-z]+), basic (fortitude|reflex|will) save DC (\d+) (.+)$/i.exec(text);
    if (m) {
        const size = SIZE_IT[m[1].toLowerCase()];
        const part = PART_IT[m[3].toLowerCase()];
        const ability = translatedName(m[6]);
        if (size && part && ability) return `${size}${m[2] ? ' o più piccola' : ''}, ${part}, tiro salvezza base su ${SAVE_IT[m[4].toLowerCase()]} CD ${m[5]} ${ability}`;
    }
    // Swallow Whole: «(Attack) Large, 3d12 bludgeoning, Rupture 29 Swallow Whole»
    m = /^\(Attack\) (Tiny|Small|Medium|Large|Huge|Gargantuan), (\d+d\d+(?:[+-]\d+)?) ([a-z]+)(?: damage)?, Rupture (\d+) Swallow Whole$/i.exec(text);
    if (m) {
        const size = SIZE_IT[m[1].toLowerCase()];
        const type = DAMAGE_PLURAL_IT[m[3].toLowerCase()] ?? (localizeSpellDamage(m[3], 'it') !== m[3].toLowerCase() ? `da ${localizeSpellDamage(m[3], 'it')}` : undefined);
        const ability = translatedName('Swallow Whole');
        if (size && type && ability) return `(Attacco) ${size}, ${m[2]} danni ${type}, Rottura ${m[4]} ${ability}`;
    }
    // Draconic Frenzy e simili: «The dragon makes two claw Strikes and one jaws Strike in any order.»
    m = /^The .+? makes (one|two|three|four) ([a-z]+) Strikes? and (one|two|three|four) ([a-z]+) Strikes? in (?:any|either) order\.?$/i.exec(text);
    if (m) {
        const a = strikeCount(m[1], m[2]);
        const b = strikeCount(m[3], m[4]);
        if (a && b) return `La creatura effettua ${a} e ${b} in qualsiasi ordine.`;
    }
    // Fast Swallow
    m = /^Trigger The .+? Grabs a creature(\.?) Effect The .+? uses Swallow Whole(\.?)$/i.exec(text);
    if (m) {
        const ability = translatedName('Swallow Whole');
        if (ability) return `Innesco La creatura Afferra una creatura${m[1]} Effetto La creatura usa ${ability}${m[2]}`;
    }
    // Attacco a sorpresa
    if (/^On the first round of combat, creatures (?:that|who) haven't acted(?: yet)? are Off-Guard to (?:the )?[^.,]+?\.?$/i.test(text)) {
        return 'Nel primo round di combattimento, le creature che non hanno ancora agito sono Impreparate nei confronti della creatura.';
    }
    // Difese della Truppa: «HP 135 (4 segments); Thresholds 90 (3 segments), 45 (2 segments) Troop Defenses»
    m = /^(?:HP (\d+) \((\d+) segments\); )?Thresholds (\d+) \((\d+) segments\), (\d+) \((\d+) segments\) (Troop Defenses)$/.exec(text);
    if (m) {
        const ability = translatedName(m[7]);
        if (ability) return `${m[1] ? `PF ${m[1]} (${m[2]} segmenti); ` : ''}Soglie ${m[3]} (${m[4]} segmenti), ${m[5]} (${m[6]} segmenti) ${ability}`;
    }
    // Balzo
    m = /^The .+? Strides and makes a Strike at the end of that movement\. If (?:the .+?|they|it) began this action Hidden, (?:it|they) remains? hidden until after (this ability's Strike|the attack)\.$/.exec(text);
    if (m) {
        return `La creatura si Muove ed effettua un Colpo al termine di quel movimento. Se la creatura ha iniziato questa azione Nascosta, rimane Nascosta fino a dopo ${m[1] === 'the attack' ? "l'attacco" : 'il Colpo di questa capacità'}.`;
    }
    // Consumare la Carne
    m = /^\(Manipulate\) Requirements? The .+? is adjacent to the corpse of a creature that died within the last hour(\.?) Effect The .+? devours a chunk of the corpse and regains (\d+d\d+) healing Hit Points\.( It can regain Hit Points from any given corpse only once\.)?$/.exec(text);
    if (m) {
        return `(Manipolare) Requisiti La creatura è adiacente al cadavere di una creatura morta nell'ultima ora${m[1]} Effetto La creatura divora un pezzo del cadavere e recupera ${m[2]} Punti Ferita.${m[3] ? ' Può recuperare Punti Ferita da uno stesso cadavere una sola volta.' : ''}`;
    }
    // Febbre dei ghoul/ghast (afflizione a sei stadi)
    m = /^\(Disease\) Saving Throw fortitude save DC (\d+) Stage 1 carrier with no ill effect \(1 day\) Stage 2 (\d+d\d+) void damage and regains half as many Hit Points from all healing \(1 day\) Stage 3 as stage 2 \(1 day\) Stage 4 \2 void damage and gains no benefit from healing \(1 day\) Stage 5 as stage 4 \(1 day\) Stage 6 dead, and rises as an? (Ghoul|Ghast) the next midnight\.?$/.exec(text);
    if (m) {
        const dead = m[3].toLowerCase();
        return `(Malattia) Tiro salvezza su Tempra CD ${m[1]} Stadio 1 portatore senza effetti negativi (1 giorno) Stadio 2 ${m[2]} danni da vuoto e recupera la metà dei Punti Ferita da ogni guarigione (1 giorno) Stadio 3 come lo stadio 2 (1 giorno) Stadio 4 ${m[2]} danni da vuoto e non trae alcun beneficio dalla guarigione (1 giorno) Stadio 5 come lo stadio 4 (1 giorno) Stadio 6 morto, e si rialza come ${dead} la mezzanotte successiva.`;
    }
    const rule = bestiaryFamilyD6TextIt(text, translatedName);
    if (rule) return rule;
    // «(Aura, Magical) Telepathy», «Fast Healing»: il testo e' il solo nome della capacita' (con o senza tratti), diverso dal nome completo
    m = /^(?:\(([^)]+)\) )?([A-Za-z' -]{3,40})$/.exec(text);
    if (m && m[2].trim() !== action.name.trim()) {
        const ability = translatedName(m[2]);
        if (ability) {
            if (!m[1]) return ability;
            const traits = traitsIt(m[1]);
            if (traits) return `(${traits}) ${ability}`;
        }
    }
    return undefined;
}

/** Nomi di capacita' a famiglia con numeri o parentesi (oltre a quelli di `abilityByRule`); `nameIt` rende il nome base gia' tradotto. */
export function bestiaryFamilyNameIt(name: string, nameIt: (name: string) => string): string | undefined {
    const base = (word: string): string | undefined => {
        const it = nameIt(word);
        return it !== word ? it : undefined;
    };
    let m = /^(Reactive Strike|Attack of Opportunity) \((.+?)(?: Only)?\)$/i.exec(name);
    if (m) {
        const head = base(m[1].replace(/^reactive strike$/i, 'Reactive Strike').replace(/^attack of opportunity$/i, 'Attack of Opportunity'));
        const parts = m[2].split(/,? and |, /).map(part => PART_IT[part.trim().toLowerCase()]);
        if (head && parts.every(Boolean)) {
            const only = /Only\)$/i.test(name) ? 'solo ' : '';
            return `${head} (${only}${parts.join(', ').replace(/, ([^,]+)$/, ' e $1')})`;
        }
    }
    m = /^Protean Anatomy (\d+)$/.exec(name);
    if (m) return `Anatomia Proteiforme ${m[1]}`;
    m = /^([+-]\d+) to (Initiative|Perception|Sense Motive|[A-Z][a-z]+)$/.exec(name);
    if (m && SKILL_IT[m[2]]) return `${m[1]} ${SKILL_IT[m[2]]}`;
    m = /^Mythic Resilience \((Fortitude|Reflex|Will)(?: and (Fortitude|Reflex|Will))?\)$/.exec(name);
    if (m) {
        const saves = [m[1], m[2]].filter(Boolean).map(s => SAVE_IT[s.toLowerCase()]);
        return `Resilienza Mitica (${saves.join(' e ')})`;
    }
    m = /^Mythic Skill \((.+)\)$/.exec(name);
    if (m) {
        const skills = m[1].split(/,? and |, /).map(s => SKILL_NAME_IT[s.trim()]);
        if (skills.every(Boolean)) return `Abilità Mitica (${skills.join(', ').replace(/, ([^,]+)$/, ' e $1')})`;
    }
    m = /^Telepathy (\d+) [Ff]eet$/.exec(name);
    if (m) return `Telepatia ${convertFeetInItalianText(`${m[1]} feet`)}`;
    // Bonus a un tipo di tiro salvezza contro qualcosa: «+4 Status to Will Saves vs. Mental», «-1 Status to All Saves vs. Death Effects»
    m = /^([+-]\d+) (Status|Circumstance|Item) to (All|Will|Fortitude|Reflex) Saves? (?:vs\.|Vs\.) (.+)$/i.exec(name);
    if (m && SAVE_KIND_IT[m[4].trim()]) {
        const scope = /^all$/i.test(m[3]) ? 'a tutti i tiri salvezza' : `ai tiri salvezza su ${SAVE_IT[m[3].toLowerCase()]}`;
        return `${m[1]} ${BONUS_IT[m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()]} ${scope} contro ${SAVE_KIND_IT[m[4].trim()]}`;
    }
    return undefined;
}

/** «dal fuoco», «dall'acido»: complemento d'agente di un tipo di energia (Antimagia del Golem). */
const ENERGY_BY_IT: Readonly<Record<string, string>> = {
    fire: 'dal fuoco', acid: "dall'acido", cold: 'dal freddo', electricity: "dall'elettricità", sonic: 'dal sonoro', water: "dall'acqua",
    earth: 'dalla terra', air: "dall'aria", poison: 'dal veleno', force: 'dalla forza', mental: 'dal mentale', vitality: 'dalla vitalità', void: 'dal vuoto',
};
/** Come sopra, ma dopo «Rallentato»/«curato»: stesse forme. */
function energyList(list: string): string | undefined {
    const parts = list.split(/,? and |, /).map(p => ENERGY_BY_IT[p.trim().toLowerCase()]);
    if (!parts.length || !parts.every(Boolean)) return undefined;
    return parts.join(' e '); // «dal freddo e dall'acqua»
}
/** Soffio: cosa esala (maiuscole ignorate). */
const BREATH_FLAVOR_A_IT: Readonly<Record<string, string>> = {
    'a spray of acid': "un getto d'acido", 'a blast of flame': 'una vampata di fiamme', 'a cloud of frost': 'una nuvola di gelo',
    'a toxic cloud': 'una nube tossica', lightning: 'un fulmine', 'a blast of frost': 'una vampata di gelo', 'a bolt of lightning': 'un fulmine',
};
const BREATH_FLAVOR_B_IT: Readonly<Record<string, string>> = { fire: 'fuoco', acid: 'acido', lightning: 'fulmini', frost: 'gelo' };

/** Regole del lotto D6 (Stench lungo, Paralisi di ghoul/ghast, Antimagia del Golem, Arma a Soffio nelle due forme semplici). */
function bestiaryFamilyD6TextIt(text: string, translatedName: (name: string) => string | undefined): string | undefined {
    let m: RegExpExecArray | null;
    const dist = (n: string): string => convertFeetInItalianText(`${n} feet`);

    // Antimagia del Golem: «Harmed by fire (5d8 untyped, 3d4 untyped from areas or persistent damage); healed by acid (area 2d4 healing HP); slowed by cold Golem Antimagic»
    m = /^Harmed by ([a-z, ]+?) \((\d+d\d+) untyped, (\d+d\d+) untyped from areas or persistent damage\); healed by ([a-z, ]+?) \(area (\d+d\d+) healing HP\); slowed by ([a-z, ]+?) (Golem Antimagic)$/.exec(text);
    if (m) {
        const harm = energyList(m[1]);
        const heal = energyList(m[4]);
        const slow = energyList(m[6]);
        const ability = translatedName(m[7]);
        if (harm && heal && slow && ability) {
            return `Danneggiato ${harm} (${m[2]} senza tipo, ${m[3]} senza tipo da aree o danni persistenti); curato ${heal} (area ${m[5]} PF recuperati); Rallentato ${slow} ${ability}`;
        }
    }

    // Fetore: forma lunga con aura da 3 m a 30 m («(Aura, Olfactory) 10 feet. A creature entering the aura or starting its turn in the aura must succeed at a fortitude save DC 16 or become Sickened 1 …»)
    m = /^\(([^)]+)\) (\d+) feet\. A creature entering the aura or starting its turn in the aura must succeed at a fortitude save DC (\d+) or become Sickened (\d+) \(plus Slowed (\d+) (?:for )?as long as it(?:'|ʼ)s sickened on a critical failure\)\. While within the aura, (the creature takes|affected creatures take) a -2 circumstance penalty to saves against disease and to recover from the sickened condition\. A creature that succeeds at its save is temporarily immune for 1 minute\.(?: Effect: (.+))?$/.exec(text);
    if (m) {
        const traits = traitsIt(m[1]);
        const effect = m[7] ? translatedName(m[7]) : undefined;
        if (traits && (!m[7] || effect)) {
            const who = m[6] === 'the creature takes' ? 'la creatura subisce' : 'le creature colpite subiscono';
            return `(${traits}) ${dist(m[2])}. Una creatura che entra nell'aura o inizia il proprio turno nell'aura deve riuscire in un tiro salvezza su Tempra CD ${m[3]} o diventare Nauseata ${m[4]} (più Rallentata ${m[5]} finché è Nauseata, con un fallimento critico). Mentre si trova nell'aura, ${who} una penalità di circostanza di -2 ai tiri salvezza contro le malattie e per recuperare dalla condizione Nauseato. Una creatura che riesce nel proprio tiro salvezza è temporaneamente immune per 1 minuto.${effect ? ` Effetto: ${effect}` : ''}`;
        }
    }
    // Paralisi di ghoul e ghast
    m = /^\(([^)]+)\) Any living(, non-elf)? creature hit by an? (ghoul|ghast)(?:'|ʼ)s attack must succeed at a fortitude save DC (\d+) or become Paralyzed\. It can attempt a new save at the end of each of its turns, and the DC cumulatively decreases by (\d+) on each such save\.$/.exec(text);
    if (m) {
        const traits = traitsIt(m[1]);
        if (traits) {
            return `(${traits}) Qualsiasi creatura vivente${m[2] ? ' non elfica' : ''} colpita dall'attacco di un ${m[3].toLowerCase()} deve riuscire in un tiro salvezza su Tempra CD ${m[4]} o diventare Paralizzata. Può effettuare un nuovo tiro salvezza alla fine di ciascuno dei propri turni, e la CD diminuisce cumulativamente di ${m[5]} a ogni tiro di questo tipo.`;
        }
    }
    // Attacco Furtivo con possessivo: «An imentesh's Strikes deal an additional 1d6 precision damage to Off-Guard targets.»
    m = /^(?:The |An? )?[^.]+?(?:'|ʼ)s Strikes deal (?:an? )?(?:(?:extra|additional) )?(\d+(?:d\d+)?) (?:(?:extra|additional) )?precision damage to Off-Guard (targets|creatures)\.?$/i.exec(text);
    if (m) return `I Colpi della creatura infliggono ${m[1]} danni extra di precisione ${m[2].toLowerCase() === 'targets' ? 'ai bersagli Impreparati' : 'alle creature Impreparate'}.`;
    // Lancio Stabile
    m = /^If a reaction would disrupt (?:the )?[^,]+?(?:'|ʼ)s spellcasting action, (?:the [^ ,]+(?: [^ ,]+)?|she|he|it|they) attempts? a Flat DC (\d+)\. On a success, the action isn(?:'|ʼ)t disrupted\.$/.exec(text);
    if (m) return `Se una reazione dovesse interrompere l'azione di lancio di incantesimi della creatura, la creatura effettua una prova semplice CD ${m[1]}. Con un successo, l'azione non viene interrotta.`;
    // Schivata Agile: «Trigger The burglar is targeted with a melee or ranged attack by an attacker it can see. Effect The burglar gains a +2 circumstance bonus to AC against the triggering attack.»
    m = /^Trigger The [^.]+? is targeted with a melee or ranged attack by an attacker (?:it|he|she|they) can see(\.?) Effect The [^.]+? gains a \+(\d+) circumstance bonus to AC against the triggering attack\.$/.exec(text);
    if (m) return `Innesco La creatura è bersaglio di un attacco in mischia o a distanza da parte di un attaccante che può vedere${m[1]} Effetto La creatura ottiene un bonus di circostanza di +${m[2]} alla CA contro l'attacco che ha attivato l'innesco.`;
    // Arma a Soffio, forma A: «(Acid, Arcane) The dragon breathes a spray of acid that deals 12d6 acid damage in an 80-foot line (basic reflex save DC 30). It can't use Breath Weapon again for 1d4 rounds.»
    m = /^\(([^)]+)\) The (?:[a-z]+ )?dragon breathes (.+?) that deals (\d+d\d+) ([a-z]+) damage in an? (\d+)-foot (cone|line) \(basic (fortitude|reflex|will) save DC (\d+)\)\. (?:It|The dragon) can(?:'|ʼ)t use Breath Weapon again for (\d+d\d+) rounds\.$/.exec(text);
    if (m) {
        const traits = traitsIt(m[1]);
        const flavor = BREATH_FLAVOR_A_IT[m[2].toLowerCase()];
        const type = localizeSpellDamage(m[4], 'it');
        const ability = translatedName('Breath Weapon');
        if (traits && flavor && ability && type !== m[4].toLowerCase()) {
            return `(${traits}) La creatura esala ${flavor} che infligge ${m[3]} danni da ${type} in ${m[6] === 'cone' ? 'un cono' : 'una linea'} di ${dist(m[5])} (tiro salvezza base su ${SAVE_IT[m[7]]} CD ${m[8]}). Non può usare di nuovo ${ability} per ${m[9]} round.`;
        }
    }
    // Arma a Soffio, forma B: «(Arcane, Fire) The brass dragon breathes fire in a 80-foot line that deals 12d6 fire damage (basic reflex save DC 32). The dragon can't use Breath Weapon again for 1d4 rounds.»
    m = /^\(([^)]+)\) The (?:[a-z]+ )?dragon breathes ([a-z]+) in an? (\d+)-foot (cone|line) that deals (\d+d\d+) ([a-z]+) damage \(basic (fortitude|reflex|will) save DC (\d+)\)\. (?:It|The dragon) can(?:'|ʼ)t use Breath Weapon again for (\d+d\d+) rounds\.$/.exec(text);
    if (m) {
        const traits = traitsIt(m[1]);
        const flavor = BREATH_FLAVOR_B_IT[m[2].toLowerCase()];
        const type = localizeSpellDamage(m[6], 'it');
        const ability = translatedName('Breath Weapon');
        if (traits && flavor && ability && type !== m[6].toLowerCase()) {
            return `(${traits}) La creatura esala ${flavor} in ${m[4] === 'cone' ? 'un cono' : 'una linea'} di ${dist(m[3])} che infligge ${m[5]} danni da ${type} (tiro salvezza base su ${SAVE_IT[m[7]]} CD ${m[8]}). Non può usare di nuovo ${ability} per ${m[9]} round.`;
        }
    }
    return undefined;
}
