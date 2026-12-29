# Lotto B: talenti di archetipo che concedono un dominio / incantesimo a scelta

Esito: punti 1 e 2 implementati con test verdi, punto 3 solo verificato (mancano). Nessuna voce era già gestita (grep per slug, nome e `_id`: 0 riscontri; nessuna ha ChoiceSet nel JSON), quindi nessuna aggiunta a `docs/audit/overrides/textchoices.json`.

## Meccanismo (un solo schema)
- Nuovo modulo `src/utils/archetypeDomainFeats.ts`: tabella `ARCHETYPE_DOMAIN_FEATS` (talento, flag della scelta, elenco di domini del testo o talento di base), opzioni (`getArchetypeDomainOptions`), Claim Cardinal Domains, Devout Magic.
- `featChoiceParsing.ts` dichiara la scelta (nuovo `optionsSource: 'archetypeDomains'`), `featChoiceOptions.ts` calcola le opzioni, `archetypeSpellFeats.ts` (voci in `ARCHETYPE_SPELL_FEATS`, nuovi `ChoiceKind` `archDomain`, `archDomainAdv`, `devoutMagic`, campo `flag`) trasforma il dominio scelto in incantesimo focus + punto focus; la pipeline esistente (`processDevotionSpells`, `focusCalculator`) li porta tra gli incantesimi focus.
- Righe aggiunte in file condivisi (solo inserimenti): `featChoiceParsing.ts` (import, union `optionsSource`, due blocchi prima di "Basic Dogma"); `featChoiceOptions.ts` (import, un `.filter` nel ramo `choice.options` per Devout Magic, ramo `archetypeDomains` dopo `oracleDomains`, `archetypeDomains` nell'elenco delle etichette dominio). Nessuna modifica a `characterRecalculator.ts`, `devotionSpellSources.ts`, `featSupplementRules.ts`.

## Punto 1: domini
Frase della regola implementata (description JSON):
- Blessing of the Sun Gods (lv4): "Select the ambition, cities, darkness, dreams, family, fire, freedom, healing, moon, passion, or sun domain. You gain an initial domain spell for that domain. ... increase the number of Focus Points in your focus pool by 1." Ripetibile con domini diversi. Pool: add.
- Listener's Boon (lv4): "You gain the Domain Initiate feat for the domain of fire, knowledge, protection, or travel." / "You can select this feat multiple times, selecting a different domain each time". Seconda copia non offre il dominio già scelto. Pool: add (Domain Initiate).
- Diabolic Usurpation (fire, trickery, tyranny) e Liberty's Promise (freedom, truth, zeal): talenti di base non gestiti, aggiunti con lo stesso schema (servono alle versioni avanzate). Liberty's Promise: la scelta è un elenco nel testo, non nei JSON.
- Advanced Seeker of Truths: "You gain an advanced domain spell from one domain you selected with Seeker of Truths. Increase the number of Focus Points ... by 1." Il dominio di Seeker of Truths è dedotto dallo spell scelto sul talento (Scholarly Recollection=knowledge, Whispering Quiet=secrecy, Word of Truth=truth). Pool: add.
- Archdiabolic Usurpation: "You gain an advanced domain spell from one domain you selected with Diabolic Usurpation." Nessun punto focus nel testo: pool none.
- Liberty's Devotion: "You gain an advanced domain spell from one domain you selected with Liberty's Promise. Increase the number of Focus Points ... by 1." Pool: add.
- Claim Cardinal Domains (lv14): "You can lay claim to up to three additional domains ... You learn the advanced domain spell for any domain that you have claimed". Tre slot opzionali (`claimedDomain1..3`), ciascun dominio dà iniziale + avanzato (se esiste). Nessun punto focus dichiarato nel testo: none. NON implementato: la scelta quotidiana del dominio attivo ("each day ... decide which of your domains you are currently drawing power from") e lo slot a Mythic Point: i domini rivendicati compaiono sempre tra gli incantesimi focus.

Test (`src/utils/archetypeDomainFeats.test.ts`, 8 test verdi): elenco offerto = testo (Blessing: 11 domini), dominio scelto -> incantesimo iniziale e pool dopo `recalculateCharacter`, seconda copia di Listener's Boon senza il dominio già scelto e pool 2, versioni avanzate limitate ai domini del talento di base e con incantesimo avanzato concesso, Claim Cardinal iniziale+avanzato.

## Punto 2: Devout Magic
Regola: "You gain a devotion spell of your choice listed in the devotion spells class feature, following the same restrictions listed there." La class feature (devotion-spells.json): "Choose either Shields of the Spirit or a spell based on your deity's divine font (Lay on Hands if your deity allows heal, Touch of the Void if it allows harm)". Opzioni: Shields of the Spirit + l'incantesimo della font della divinità (entrambi se `both`, tutti e tre senza divinità). Pool: add. Test nello stesso file.

## Punto 3: solo verifica (nessuna implementazione)
- Awakened Jewel (`XVQ0grwx919KQ6ak`, "You gain one cantrip from the occult spell list ... innate spell at will"): MANCA. Nessuna voce in `innateSpellSources.ts` (né `_id` né slug); solo la traduzione del nome.
- Perfect Ki Expert (`xCuPob9TuSBKz6Gn`), Grandmaster (`9v3wpgvEEiZHO0SJ`), Exemplar (`ST6AhCbEDSMxXf20`): MANCANO. Nessun riscontro in `src/` (l'incantesimo dipende dalla School of Perfection scelta con la Student of Perfection Dedication, a sua volta non presente nel codice) e nemmeno il punto focus / l'aumento del DC occult.

## Da ricontrollare nel browser
- Scheda di un PG con Blessing of the Sun Gods (lv4+): aggiungere il talento, scegliere un dominio dall'elenco di 11, controllare che l'incantesimo di dominio compaia tra gli incantesimi focus e che i Punti Focus siano 1 (desktop 1440 e mobile 375).
- Due copie di Listener's Boon: nella seconda scelta il dominio già preso non deve comparire.
- Claim Cardinal Domains: tre selettori di dominio nel pannello del talento, i domini scelti con incantesimi iniziale e avanzato tra i focus.
- Devout Magic con divinità curativa / nociva / senza divinità: le opzioni cambiano.
- Italiano: il nome dei domini nelle opzioni e il prompt "Dominio della divinità".

## Verifiche
- Test mirati verdi: archetypeDomainFeats (8), archetypeSpellFeats (19), clericDomains (7), featPlanChoices.archetypeSpell (1).
- `npx tsc -b`: un solo errore, in `src/utils/itemModes.test.ts` (84,38), file non mio (lavoro di un'altra sessione).
- eslint sui file toccati: 0 errori (2 warning `any` preesistenti in `featChoiceOptions.ts` righe ~210).
