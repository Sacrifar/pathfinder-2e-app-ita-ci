import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { abilityNameIt, actionTextFamilyIt } from './summonLocalization';
import { loadSummonTexts } from './summonTexts';

const textIt = (name: string, text: string) => actionTextFamilyIt({ name, text });

describe('famiglie di capacità del bestiario (lotto C2b): testi', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Attacco Furtivo in tutte le formulazioni dei dati', () => {
        expect(textIt('Sneak Attack', 'The charlatan deals an extra 1d6 precision damage to Off-Guard creatures.')).toBe('La creatura infligge 1d6 danni extra di precisione alle creature Impreparate.');
        expect(textIt('Sneak Attack', "The zebub's Strikes deal an additional 2d6 precision damage to Off-Guard creatures.")).toBe('I Colpi della creatura infliggono 2d6 danni extra di precisione alle creature Impreparate.');
        expect(textIt('Sneak Attack', 'The kobold scout deals 1d6 extra precision damage to Off-Guard creatures.')).toBe('La creatura infligge 1d6 danni extra di precisione alle creature Impreparate.');
        expect(textIt('Sneak Attack', 'The rogue deals 4 extra precision damage to creatures.')).toBeUndefined();
    });

    it('Attacco Furtivo: nome del glossario in coda (@Localize) e formulazioni senza «precision» (fix-fl-creature)', () => {
        // Jinkin di Pathfinder #196: «…creatures.</p><hr /><p>@Localize[PF2E.NPC.Abilities.Glossary.SneakAttack]</p>» appiattito
        expect(textIt('Sneak Attack', 'The jinkin deals 1d6 extra precision damage to off-guard creatures. Sneak Attack'))
            .toBe('La creatura infligge 1d6 danni extra di precisione alle creature Impreparate. Attacco Furtivo');
        // Guerriero Coboldo (BB) e gli altri della Beginner Box: il testo non dice «precision», la resa nemmeno
        expect(textIt('Sneak Attack', 'The kobold warrior deals an extra 1d4 damage to creatures that have the Off-Guard condition.'))
            .toBe('La creatura infligge 1d4 danni extra alle creature che hanno la condizione Impreparato.');
        expect(textIt('Sneak Attack', 'The caligni dancer deals an additional 1d6 damage to Off-Guard creatures.'))
            .toBe('La creatura infligge 1d6 danni extra alle creature Impreparate.');
        // una coda che non è il nome della capacità non si toglie
        expect(textIt('Sneak Attack', 'The jinkin deals 1d6 extra precision damage to off-guard creatures. Tinker')).toBeUndefined();
    });

    it('Vista nel Fumo, aure con tiro salvezza e tiro salvezza da solo', () => {
        expect(textIt('Smoke Vision', 'The cinder rat ignores the Concealed condition from smoke.')).toBe('La creatura ignora la condizione Occultato causata dal fumo.');
        expect(textIt('Frightful Presence', '(Aura, Emotion, Fear, Mental) 90 feet. will save DC 39 Frightful Presence')).toBe('(Aura, Emozione, Paura, Mentale) 27 m. tiro salvezza su Volontà CD 39 Presenza Spaventosa');
        expect(textIt('Stench', '(Aura, Olfactory) 10 feet, fortitude save DC 14 Stench')).toBe('(Aura, Olfattivo) 3 m, tiro salvezza su Tempra CD 14 Fetore');
        expect(textIt('Buck', 'reflex save DC 36 Buck')).toBe('tiro salvezza su Riflessi CD 36 Disarcionare');
        // un tratto o un nome ignoto lascia tutto in inglese
        expect(textIt('Stench', '(Aura, Zzzfoo) 10 feet, fortitude save DC 14 Stench')).toBeUndefined();
    });

    it('Calpestare, Inghiottire Intero, Inghiottire Rapido', () => {
        expect(textIt('Trample', 'Huge or smaller, foot, basic reflex save DC 28 Trample')).toBe('Enorme o più piccola, piede, tiro salvezza base su Riflessi CD 28 Calpestare');
        expect(textIt('Swallow Whole', '(Attack) Large, 3d12 bludgeoning, Rupture 29 Swallow Whole')).toBe('(Attacco) Grande, 3d12 danni contundenti, Rottura 29 Inghiottire Intero');
        expect(textIt('Swallow Whole', '(Attack) Large, 2d8 acid damage, Rupture 22 Swallow Whole')).toBe('(Attacco) Grande, 2d8 danni da acido, Rottura 22 Inghiottire Intero');
        expect(textIt('Fast Swallow', 'Trigger The worm Grabs a creature Effect The worm uses Swallow Whole.')).toBe('Innesco La creatura Afferra una creatura Effetto La creatura usa Inghiottire Intero.');
    });

    it('Attacco a sorpresa, Difese della Truppa, Balzo, Consumare la Carne, Febbre del ghoul', () => {
        expect(textIt('Surprise Attack', "On the first round of combat, creatures that haven't acted yet are Off-Guard to the rebel.")).toBe('Nel primo round di combattimento, le creature che non hanno ancora agito sono Impreparate nei confronti della creatura.');
        expect(textIt('Troop Defenses', 'HP 135 (4 segments); Thresholds 90 (3 segments), 45 (2 segments) Troop Defenses')).toMatch(/^PF 135 \(4 segmenti\); Soglie 90 \(3 segmenti\), 45 \(2 segmenti\) /);
        expect(textIt('Pounce', "The chupacabra Strides and makes a Strike at the end of that movement. If the chupacabra began this action Hidden, it remains hidden until after this ability's Strike."))
            .toBe('La creatura si Muove ed effettua un Colpo al termine di quel movimento. Se la creatura ha iniziato questa azione Nascosta, rimane Nascosta fino a dopo il Colpo di questa capacità.');
        expect(textIt('Consume Flesh', '(Manipulate) Requirements The ghoul is adjacent to the corpse of a creature that died within the last hour. Effect The ghoul devours a chunk of the corpse and regains 3d6 healing Hit Points. It can regain Hit Points from any given corpse only once.'))
            .toBe("(Manipolare) Requisiti La creatura è adiacente al cadavere di una creatura morta nell'ultima ora. Effetto La creatura divora un pezzo del cadavere e recupera 3d6 Punti Ferita. Può recuperare Punti Ferita da uno stesso cadavere una sola volta.");
        const fever = '(Disease) Saving Throw fortitude save DC 22 Stage 1 carrier with no ill effect (1 day) Stage 2 2d6 void damage and regains half as many Hit Points from all healing (1 day) Stage 3 as stage 2 (1 day) Stage 4 2d6 void damage and gains no benefit from healing (1 day) Stage 5 as stage 4 (1 day) Stage 6 dead, and rises as a Ghoul the next midnight.';
        expect(textIt('Ghoul Fever', fever)).toContain('Stadio 6 morto, e si rialza come ghoul la mezzanotte successiva.');
        expect(textIt('Ghoul Fever', fever.replace('2d6 void damage and gains', '3d6 void damage and gains'))).toBeUndefined();
    });

    it('Frenesia Draconica e testo = nome con tratti', () => {
        expect(textIt('Draconic Frenzy', 'The dragon makes two claw Strikes and one jaws Strike in any order.')).toBe('La creatura effettua due Colpi di artiglio e un Colpo di fauci in qualsiasi ordine.');
        expect(textIt('Draconic Frenzy', 'The shadow drake makes one bite Strike and two Tail Strikes in any order.')).toBe('La creatura effettua un Colpo di morso e due Colpi di coda in qualsiasi ordine.');
        expect(textIt('Draconic Frenzy', 'The dragon makes two wing Strikes and one claw Strike in any order.')).toBe("La creatura effettua due Colpi d'ala e un Colpo di artiglio in qualsiasi ordine.");
        expect(textIt('Telepathy 100 feet', '(Aura, Magical) Telepathy')).toBe('(Aura, Magico) Telepatia');
        expect(textIt('Fast Healing 2 (In Open Air)', 'Fast Healing')).toBe('Guarigione Rapida');
    });
});

describe('famiglie di capacità del bestiario (lotto C2b): nomi', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Colpo Reattivo / Attacco di Opportunità con la parte del corpo', () => {
        expect(abilityNameIt('Reactive Strike (Tentacle Only)')).toBe('Colpo Reattivo (solo tentacolo)');
        expect(abilityNameIt('Attack of Opportunity (Special)')).toBe('Attacco di Opportunità (speciale)');
    });

    it('bonus alle abilità e ai tiri salvezza, Telepatia, Anatomia Proteiforme, Mitico', () => {
        expect(abilityNameIt('+26 to Initiative')).toBe("+26 all'Iniziativa");
        expect(abilityNameIt('+4 to Sense Motive')).toBe('+4 a Intuire le Intenzioni');
        expect(abilityNameIt('+4 Status to Will Saves vs. Mental')).toBe('+4 di stato ai tiri salvezza su Volontà contro gli effetti mentali');
        expect(abilityNameIt('-1 Status to All Saves vs. Death Effects')).toBe('-1 di stato a tutti i tiri salvezza contro gli effetti di morte');
        expect(abilityNameIt('Telepathy 100 Feet')).toBe('Telepatia 30 m');
        expect(abilityNameIt('Protean Anatomy 25')).toBe('Anatomia Proteiforme 25');
        expect(abilityNameIt('Mythic Resilience (Fortitude)')).toBe('Resilienza Mitica (Tempra)');
        expect(abilityNameIt('Mythic Skill (Athletics)')).toBe('Abilità Mitica (Atletica)');
        expect(abilityNameIt('Mythic Skill (Athletics, Stealth and Thievery)')).toBe('Abilità Mitica (Atletica, Furtività e Furto)');
        expect(abilityNameIt('+2 Status to All Saves vs. Emotion')).toBe('+2 di stato a tutti i tiri salvezza contro gli effetti di emozione');
        expect(abilityNameIt('Zzz Unknown Ability 3')).toBe('Zzz Unknown Ability 3');
    });
});

describe('famiglie di capacità del bestiario (lotto D6): testi', () => {
    // «Golem Antimagic» sta nei `names` dei lotti: senza loadSummonTexts il nome non si risolve (con isolate:false dipende da chi ha girato prima nel worker).
    beforeAll(async () => { await loadContentTranslations(); await loadSummonTexts(); });

    it('Antimagia del Golem', () => {
        expect(textIt('Golem Antimagic', 'Harmed by cold and water (5d8 untyped, 2d6 untyped from areas or persistent damage); healed by acid (area 2d4 healing HP); slowed by earth Golem Antimagic'))
            .toBe("Danneggiato dal freddo e dall'acqua (5d8 senza tipo, 2d6 senza tipo da aree o danni persistenti); curato dall'acido (area 2d4 PF recuperati); Rallentato dalla terra Antimagia del Golem");
        expect(textIt('Golem Antimagic', 'Harmed by zzz (5d8 untyped, 2d6 untyped from areas or persistent damage); healed by acid (area 2d4 healing HP); slowed by earth Golem Antimagic')).toBeUndefined();
    });

    it('Fetore lungo («the creature takes» con Effect, «affected creatures take» senza)', () => {
        const en = "(Aura, Olfactory) 10 feet. A creature entering the aura or starting its turn in the aura must succeed at a fortitude save DC 16 or become Sickened 1 (plus Slowed 1 as long as it's sickened on a critical failure). While within the aura, the creature takes a -2 circumstance penalty to saves against disease and to recover from the sickened condition. A creature that succeeds at its save is temporarily immune for 1 minute. Effect: Stench";
        expect(textIt('Stench', en)).toBe("(Aura, Olfattivo) 3 m. Una creatura che entra nell'aura o inizia il proprio turno nell'aura deve riuscire in un tiro salvezza su Tempra CD 16 o diventare Nauseata 1 (più Rallentata 1 finché è Nauseata, con un fallimento critico). Mentre si trova nell'aura, la creatura subisce una penalità di circostanza di -2 ai tiri salvezza contro le malattie e per recuperare dalla condizione Nauseato. Una creatura che riesce nel proprio tiro salvezza è temporaneamente immune per 1 minuto. Effetto: Fetore");
        // forma «affected creatures take», senza «Effect:»
        const en2 = "(Aura, Olfactory) 10 feet. A creature entering the aura or starting its turn in the aura must succeed at a fortitude save DC 13 or become Sickened 1 (plus Slowed 1 for as long as it's sickened on a critical failure). While within the aura, affected creatures take a -2 circumstance penalty to saves against disease and to recover from the sickened condition. A creature that succeeds at its save is temporarily immune for 1 minute.";
        const it2 = textIt('Stench', en2);
        expect(it2).toContain('le creature colpite subiscono una penalità di circostanza di -2');
        expect(it2).not.toContain('Effetto:');
        expect(it2?.startsWith('(Aura, Olfattivo) 3 m. ')).toBe(true);
    });

    it('Paralisi di ghoul e ghast', () => {
        const en = '(Incapacitation, Occult) Any living, non-elf creature hit by a ghoul\'s attack must succeed at a fortitude save DC 26 or become Paralyzed. It can attempt a new save at the end of each of its turns, and the DC cumulatively decreases by 1 on each such save.';
        expect(textIt('Paralysis', en)).toBe("(Incapacitazione, Occulto) Qualsiasi creatura vivente non elfica colpita dall'attacco di un ghoul deve riuscire in un tiro salvezza su Tempra CD 26 o diventare Paralizzata. Può effettuare un nuovo tiro salvezza alla fine di ciascuno dei propri turni, e la CD diminuisce cumulativamente di 1 a ogni tiro di questo tipo.");
    });

    it('Attacco Furtivo possessivo, Lancio Stabile, Schivata Agile', () => {
        expect(textIt('Sneak Attack', "An imentesh's Strikes deal an additional 1d6 precision damage to Off-Guard targets.")).toBe('I Colpi della creatura infliggono 1d6 danni extra di precisione ai bersagli Impreparati.');
        expect(textIt('Sneak Attack', "The clockwork assassin's Strikes deal an additional 2d6 precision damage to Off-Guard creatures.")).toBe('I Colpi della creatura infliggono 2d6 danni extra di precisione alle creature Impreparate.');
        expect(textIt('Steady Spellcasting', "If a reaction would disrupt Luxia's spellcasting action, she attempts a Flat DC 15. On a success, the action isn't disrupted."))
            .toBe("Se una reazione dovesse interrompere l'azione di lancio di incantesimi della creatura, la creatura effettua una prova semplice CD 15. Con un successo, l'azione non viene interrotta.");
        expect(textIt('Nimble Dodge', 'Trigger The burglar is targeted with a melee or ranged attack by an attacker it can see. Effect The burglar gains a +2 circumstance bonus to AC against the triggering attack.'))
            .toBe("Innesco La creatura è bersaglio di un attacco in mischia o a distanza da parte di un attaccante che può vedere. Effetto La creatura ottiene un bonus di circostanza di +2 alla CA contro l'attacco che ha attivato l'innesco.");
        expect(textIt('Nimble Dodge', 'Trigger The burglar is targeted with a melee or ranged attack by an attacker it can see Effect The burglar gains a +2 circumstance bonus to AC against the triggering attack.'))
            .toBe("Innesco La creatura è bersaglio di un attacco in mischia o a distanza da parte di un attaccante che può vedere Effetto La creatura ottiene un bonus di circostanza di +2 alla CA contro l'attacco che ha attivato l'innesco.");
    });

    it('Arma a Soffio: forme A e B', () => {
        expect(textIt('Breath Weapon', "(Acid, Arcane) The dragon breathes a spray of acid that deals 12d6 acid damage in an 80-foot line (basic reflex save DC 30). It can't use Breath Weapon again for 1d4 rounds."))
            .toBe("(Acido, Arcano) La creatura esala un getto d'acido che infligge 12d6 danni da acido in una linea di 24 m (tiro salvezza base su Riflessi CD 30). Non può usare di nuovo Arma a Soffio per 1d4 round.");
        expect(textIt('Breath Weapon', "(Arcane, Fire) The brass dragon breathes fire in a 80-foot line that deals 12d6 fire damage (basic reflex save DC 32). The dragon can't use Breath Weapon again for 1d4 rounds."))
            .toBe('(Arcano, Fuoco) La creatura esala fuoco in una linea di 24 m che infligge 12d6 danni da fuoco (tiro salvezza base su Riflessi CD 32). Non può usare di nuovo Arma a Soffio per 1d4 round.');
        expect(textIt('Breath Weapon', "(Arcane, Fire) The dragon breathes a zzz that deals 12d6 fire damage in a 80-foot line (basic reflex save DC 32). It can't use Breath Weapon again for 1d4 rounds.")).toBeUndefined();
    });
});
