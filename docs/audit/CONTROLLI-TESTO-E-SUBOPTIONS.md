# Controlli nuovi: scelte nel testo e parità suboptions (lotto F1)

Generato da `npm run audit:effects` (`src/audit/textchoices.audit.test.ts`, `src/audit/suboptions.audit.test.ts`; JSON in `audit-out/text-choices.json` e `audit-out/suboptions.json`). Report solo informativi. Logica in `src/audit/auditLib.ts` (test: `auditLib.audit.test.ts`).

## 1. Scelte nel testo senza ChoiceSet

- Talenti esaminati: 6486 (fusi con le regole aggiuntive). Segnalati: **485** (alta 19, media 174, bassa 292); in whitelist: 0.
- Esclusi automaticamente: regole con `ChoiceSet`/`GrantItem`/`RollOption` con suboptions, `parseFeatChoices(f).length > 0`, voci in `INNATE_SPELL_SOURCES`, `DEVOTION_SPELL_SOURCES`, `FEAT_SUPPLEMENT_RULES` (include le Advanced multiclasse).
- Priorità (euristica): **alta** = "you gain one … feat" o "selecting a different … each time" (scelta di un talento/elemento che il personaggio deve poter registrare); **media** = "of your choice", "or another skill", "select the/any/either/from"; **bassa** = "choose/select/pick one/a/two" (molti falsi positivi: scelte al tavolo, per azione).
- Categorie: {"ancestry":89,"bonus":2,"class":359,"general":4,"skill":31}.
- Whitelist: `docs/audit/overrides/textchoices.json` (oggi vuota; formato `{"<slug>": {"reason": "..."}}`).

### Prime 40 per priorità

| Pri | Talento | Cat | Liv | Pattern | Estratto |
|---|---|---|---|---|---|
| alta | Widespread Fascination | class | 1 | different-each-time | m independent study or sought-out tutelage. Special You can select this feat more than once, choosing a different grave  |
| alta | Spell Trickster Dedication | class | 2 | gain-feat | stomizing familiar spells to create novel effects. Whenever you gain a feat from this archetype, you either learn to mod |
| alta | Wellspring Mage Dedication | class | 2 | gain-feat | u can gain per day from wellspring magic. Special You can't select another dedication feat until you gain two other feat |
| alta | Basic Red Mantis Magic | class | 4 | gain-feat | ells is Charisma, and they are divine Red Mantis spells. If you gain a Focus Pool from any Red Mantis Assassin class fea |
| alta | Blessing of the Sun Gods | class | 4 | different-each-time | The Old Sun Gods share their power with you. Select the ambition, cities, darkness, dreams, family, fire, freedom, heali |
| alta | Listener's Boon | class | 4 | different-each-time | ell DC, increasing to expert at 11th level. Special You can select this feat multiple times, selecting a different domai |
| alta | Cascade Bearer's Flexibility | class | 6 | gain-feat | pell for the current situation. Until the end of your turn, you gain a single spellshape feat from the druid class or th |
| alta | Consult the Spirits | skill | 7 | different-each-time | le you to perceive minor, invisible spirits within a place. Choose Nature, Occultism, or Religion when you select this f |
| alta | Elemental Overlap | class | 8 | different-each-time | el at which you selected Elemental Overlap. Special You can select this feat more than once, choosing a different impuls |
| alta | Magical Knowledge | class | 8 | gain-feat | rom expert to master and in another from trained to expert. You gain a skill feat associated with each of the skills you |
| alta | Adept Storyteller | class | 12 | gain-feat |  skill feats that require a particular rank in Performance. You gain two Performance skill feats of 7th level or lower t |
| alta | Advanced Seeker of Truths | class | 12 | different-each-time | ve unlocked deeper secrets to uncovering and hoarding lore. You gain an advanced domain spell from one domain you select |
| alta | Archdiabolic Usurpation | class | 12 | different-each-time | nal power, usually reserved for the greatest of diabolists. You gain an advanced domain spell from one domain you select |
| alta | Liberty's Devotion | class | 12 | different-each-time | You've deepened your connection with the ideals of Andoran. You gain an advanced domain spell from one domain you select |
| alta | Stronger Debilitating Venom | ancestry | 13 | different-each-time | ne of the following to the debilitations from which you can choose when you Envenom. These debilitations reduce the dama |
| alta | Signature Synergy | class | 14 | gain-feat | s form, and it comes more easily than your other synergies. You gain one evolution feat from the following list: For the |
| alta | Spell Tinker | class | 16 | different-each-time | ice you made when Casting the Spell (for instance, choosing a different type of damage for resist energy). You can't use |
| alta | Boundless Reprisals | class | 20 | gain-feat | y situation as required. At the start of each enemy's turn, you gain a reaction you can use only during that turn for an |
| alta | Ultimate Flexibility | class | 20 | gain-feat | ies on the fly and face the most dangerous challenges. When you gain a fighter feat using combat flexibility, you gain t |
| media | Anadi Lore | ancestry | 1 | of-your-choice | You've learned how to provide for your community, be it through hard-earned sustenance or useful crafts. You gain the tr |
| media | Android Lore | ancestry | 1 | of-your-choice | You have a keen interest in the origins of your people. You gain the trained proficiency rank in Crafting and Thievery.  |
| media | Automaton Lore | ancestry | 1 | of-your-choice | You have come to better understand the process that made your body and the magic that powers it. You gain the trained pr |
| media | Axiomatic Lore | ancestry | 1 | of-your-choice | You possess a strong understanding of process among mortals and lawful outsiders alike. The source of this knowledge mig |
| media | Azarketi Lore | ancestry | 1 | of-your-choice | You have learned the history and origins of your people and how to connect to both your land and sea heritage. You becom |
| media | Blast Lock | class | 1 | select-the | hin 10 feet. Make an attack roll against the DC required to Pick the Lock Critical Success You open the lock, or you ach |
| media | Bouncy Goblin | ancestry | 1 | another-skill | quish. You gain the trained proficiency rank in Acrobatics (or another skill of your choice, if you were already trained |
| media | Caretaker's Intuition | ancestry | 1 | of-your-choice | Your forebears had a deep understanding of the natural world around them, and you've learned some of their knowledge and |
| media | Childlike Plant | ancestry | 1 | another-skill | atures to pass as a human. You become trained in Deception (or another skill if you're already trained in Deception). Yo |
| media | Comical Recovery | skill | 1 | of-your-choice | Trigger You critically fail a skill check that would cause you to fall , or an enemy succeeds at a skill check that woul |
| media | Conrasu Lore | ancestry | 1 | of-your-choice | You have learned about your history and your people from shapers. You gain the trained proficiency rank in Crafting and  |
| media | Consult the Stars | ancestry | 1 | of-your-choice | You find wisdom in the movements of the heavens. Once per day, you can spend 10 minutes to draw upon your readings of a  |
| media | Devil Allies | bonus | 1 | of-your-choice | You can call forth devils to assist your efforts in preventing criminal acts. You gain as a 6th-rank innate spell of a t |
| media | Dig Quickly | ancestry | 1 | of-your-choice | Requirements You are standing on dirt, sand, snow, or similar particulate material. Your hands work as effectively as sh |
| media | Double Slice | class | 1 | of-your-choice | Requirements You are wielding two melee weapons, each in a different hand. You lash out at your foe with both weapons. M |
| media | Dustsoul | ancestry | 1 | of-your-choice | Your earth elemental ancestor's influence manifests in you as dust and dirt, like the soil of a field or the hot desert  |
| media | Elemental Embellish | ancestry | 1 | of-your-choice | n a skill of your choice. When you Demoralize a foe, if you choose to Demoralize via an elemental display, Demoralize lo |
| media | Embodied Legionary Subjectivity | ancestry | 1 | of-your-choice | Access You're from Nex. Nex's Fleshforges shaped you not to achieve individual greatness at arms, but rather to become a |
| media | Extra Squishy | ancestry | 1 | of-your-choice | you get a critical success instead. While you're Squeezing, you gain a +4 circumstance bonus to your Fortitude or Reflex |
| media | Fascinated by Society | ancestry | 1 | of-your-choice | Just as some humanoids find themselves driven to study nature, you are obsessed with the artificial constructs of societ |
| media | Flexible Form | ancestry | 1 | of-your-choice | Your body is as supple as a sapling, capable of bending without breaking. You become trained in Acrobatics, and if you r |

### Confronto con la sezione 3.2 dell'analisi

| Sospetto dell'analisi | Esito audit |
|---|---|
| Signature Synergy | **confermato** (alta, gain-feat) |
| Cascade Bearer's Flexibility | **confermato** (alta, gain-feat) |
| Boundless Reprisals | **confermato** (alta, gain-feat) |
| Spell Trickster Dedication | **confermato** (alta, gain-feat) |
| Bestiary Scholar | **confermato** (bassa, choose) |
| Masterful Obfuscation | **confermato** (bassa, choose) |
| Consult the Spirits | **confermato** (alta, different-each-time) |
| Elemental Overlap | **confermato** (alta, different-each-time) |
| Holy Flower | non rilevato dal pattern (falso negativo del controllo o gestione esistente: da verificare a mano) |
| Holy Bloom | **confermato** (media, select-the) |
| Listener's Boon | **confermato** (alta, different-each-time) |
| Malleable Mental Forge | **confermato** (media, select-the) |
| Special Sentinel Technique | non rilevato dal pattern (falso negativo del controllo o gestione esistente: da verificare a mano) |
| Future Spell Learning | non rilevato dal pattern (falso negativo del controllo o gestione esistente: da verificare a mano) |
| Devout Magic | **confermato** (media, of-your-choice) |
| Blessing of the Sun Gods | **confermato** (alta, different-each-time) |
| Bouncy Goblin | **confermato** (media, another-skill) |
| Adroit Manipulation | **confermato** (bassa, choose) |
| Innocuous | **confermato** (media, another-skill) |
| Harmless Doll | **confermato** (media, another-skill) |
| Round Ears | **confermato** (media, another-skill) |
| Hellknight Preferment | **confermato** (media, of-your-choice) |

Nuove voci emerse (non nell'elenco 3.2): vedi la tabella sopra per le prime 40; il resto è in `audit-out/text-choices.json`. Falsi negativi noti: Holy Flower e simili ("the domain you …" senza verbo di scelta), Special Sentinel Technique, Future Spell Learning: la scelta è descritta con altre parole.

## 2. Parità suboptions ↔ interfaccia

- Fonti esaminate: talenti, oggetti (gear), armi, armature, scudi, retaggi. **Non** coperti (non caricati dal loader): class feature, azioni, ascendenze, incantesimi (la sezione 3.1 dell'analisi li conta; mancano ~190 righe di quel totale).
- Voci con RollOption ≥ 2 suboptions non coperte da `rulesSelections` e non in `SUBOPTION_HANDLERS`: **30** (la scelta cambia i numeri: 22; solo testo: 8).
- `SUBOPTION_HANDLERS` (`src/audit/suboptions.handlers.ts`): 1 voce (Weapon Infusion, commit 1e5238ab). Le altre voci "gestite da codice" dell'analisi (Dodging Roll, One-Inch Punch, Lethal Finisher, Unsheathing the Sword-Light, Nudge the Scales, Werecreature Dedication…) NON sono state verificate in questa sessione e restano "da verificare".
- Priorità: **alta** = la scelta cambia i numeri (valori nei predicati di altre regole) e non c'è UI verificata; **bassa** = solo testo.

### Prime 40 (tutte, sono 30)

| Pri | Tipo | Voce | Liv | Opzione | N. opz | Cambia i numeri |
|---|---|---|---|---|---|---|
| alta | feat | Nudge the Scales | 1 | nudge-the-scales | 2 | sì |
| alta | feat | Web Walker | 1 | web-walker | 2 | sì |
| alta | feat | Chronoskimmer Dedication | 2 | chronoskimmer-dedication | 3 | sì |
| alta | feat | Geomancer Dedication | 2 | terrain-attunement | 9 | sì |
| alta | feat | Werecreature Dedication | 2 | change-shape | 2 | sì |
| alta | feat | Discerning Strike | 6 | discerning-strike | 2 | sì |
| alta | feat | One-Inch Punch | 6 | one-inch-punch | 2 | sì |
| alta | feat | Death from Above | 8 | death-from-above | 2 | sì |
| alta | feat | Do You Know Who I Am? | 12 | do-you-know-who-i-am | 2 | sì |
| alta | feat | Dodging Roll | 12 | dodging-roll | 2 | sì |
| alta | feat | Five-Gods Ram | 12 | five-gods-ram | 2 | sì |
| alta | feat | Rearing Display | 12 | rearing-display | 2 | sì |
| alta | feat | Lethal Finisher | 18 | lethal-result | 4 | sì |
| alta | feat | Worldsphere Gravity | 20 | worldsphere-type | 2 | sì |
| alta | gear | Mechanical Torch | 1 | lit-mechanical-torch | 2 | sì |
| alta | gear | Shawl of Seasons | 5 | shawl-of-seasons:change-of-seasons | 4 | sì |
| alta | gear | Nosoi Charm | 12 | nosoi-charm | 2 | sì |
| alta | gear | Pharasmin Visor | 13 | pharasmin-visor | 3 | sì |
| alta | gear | Nosoi Charm (Greater) | 18 | nosoi-charm-greater | 2 | sì |
| alta | gear | Cloak of Waves & Clouds | 19 | cut-air-and-sea | 2 | sì |
| alta | weapon | Chimera's Claw | 4 | chimeras-claw | 3 | sì |
| alta | weapon | Chimera Flail | 9 | chimera-flail:head | 3 | sì |
| bassa | feat | Darklands Light | 1 | darklands-light | 10 | no |
| bassa | feat | Draining Strike | 2 | draining-strike | 3 | no |
| bassa | feat | United Assault | 2 | united-assault | 4 | no |
| bassa | feat | Attunement Shift | 4 | attunement-shift | 9 | no |
| bassa | feat | Myriad Forms | 5 | change-shape | 2 | no |
| bassa | feat | Golden Dragon's Bounty | 8 | damage:material | 3 | no |
| bassa | feat | Unsheathing the Sword-Light | 10 | unsheathing-the-sword-light | 10 | no |
| bassa | heritage | Asterid Nymph | 0 | asterid-nymph-lit | 10 | no |

### Confronto con la sezione 3.1 dell'analisi
Tutte le voci elencate come "nessun codice nostro" nell'analisi (Web Walker, Rearing Display, Chronoskimmer Dedication, Do You Know Who I Am?, Golden Dragon's Bounty, Attunement Shift, Geomancer Dedication, Discerning Strike, Death from Above, Chimera's Claw, Pharasmin Visor, Shawl of Seasons, Nosoi Charm, Mechanical Torch, Cloak of Waves & Clouds, Myriad Forms) compaiono nella tabella: **confermate**. Compaiono anche Draining Strike, United Assault, Darklands Light, Asterid Nymph, Nudge the Scales, Dodging Roll, One-Inch Punch, Lethal Finisher, Unsheathing the Sword-Light, Worldsphere Gravity, Werecreature Dedication, Five-Gods Ram, Mechanical Torch: l'analisi li dava come gestiti da codice o li ignorava, ma il controllo non può saperlo senza tabella `SUBOPTION_HANDLERS`: **da verificare** (non sono falsi positivi accertati). Non compaiono Debilitating Strike, Masterful Hunter, Flowing Spirit Strike (class feature/azioni, fuori perimetro).
