# Fuori lista del QA di ricontrollo su 49c708b65: testi e Ricercatore Arcano

Branch `claude/fix-testi-regole-qa` da `origin/lavoro/migliorie-6` (49c708b65). Fonte: `qa-ricontrollo-49c708b65-A.md`, `-B.md`, `-C.md`.

## Esito

Gli 8 punti sono corretti e visti nel browser a 1440 e 375, in italiano e in inglese (dev server sulla 5202, senza login).

Da approvare: **Raging Intimidation → «Intimidazione Furiosa»** (alternativa: «Intimidire Furioso»; il glossario vuole «Intimidire» per il nome dell'abilità, qui è il nome di un talento).

## File e comportamento

| Punto | File | Prima → dopo |
|---|---|---|
| B1 Cercatore di Verità | `utils/dedicationSpellcasting.ts`, `utils/featChoiceParsing.ts`, `utils/archetypeSpellFeats.ts` | Ricercatore Arcano senza voce di lancio, dominio senza tradizione e su Carisma → la dedizione chiede la tradizione (Arcano/Occulto), dà un blocco «Archetipo Ricercatore Arcano» su Intelligenza con 1 trucchetto, e Cercatore di Verità (base e avanzato) usa quella tradizione |
| B2 | `i18n/it.ts` | «Incantesimi Qi» → «Incantesimi del Qi» (finestra del Monaco) |
| FL-A7 | `utils/classFeatureStrikes.ts` | «Danno persistente 2 sanguinamento - Furia di Sangue», senza importo e tipo ripetuti |
| FL-A12 | `utils/rogueSneakAttack.ts` | EN «Critical Specialization», IT «Specializzazione critica», da qualunque privilegio venga la spunta |
| a | `data/i18n/feats.it.json` | «Intimidazione Furiosa» |
| b | `utils/summonerSpells.ts`, `components/desktop/pets/EidolonView.tsx` | la carta del drago elenca anche l'abilità della tradizione («Intimidire, Occultismo»), con la classe e con la Dedizione |
| f | `components/desktop/FighterModal.tsx` | «Spade» / «Sword» invece di «sword» |
| i | `utils/activeFeatBonuses.ts`, `components/desktop/SurvivalHeader.tsx`, `components/mobile/MobileCharacterSheet.tsx` | «WV» → «Esperto di Spettacoli» / «Well-Versed» (suggerimento a 1440, testo a 375) |

Documenti: riga in `docs/MAPPA-APP.md` (chi disegna i distintivi dei tiri salvezza) e una lezione in `docs/lezioni/test-tipi-lint.md`.

### Scelte di B1

- Finché la tradizione non è scelta vale arcana, come per le altre dedizioni a scelta (Arciere Mistico). La scelta compare come richiesta anche nei salvataggi che hanno già il talento.
- La scelta dell'abilità (Arcano o Occultismo) non decide la tradizione: il testo le dichiara indipendenti.
- Chi lancia già con incantesimi di classe di quella tradizione tiene la caratteristica della classe («If you weren't already»).
- Su un solo punto ho allargato oltre la lettera del brief: la dedizione ora ha una voce di lancio (blocco con il trucchetto), perché il report B segnalava che il trucchetto non era offerto.

### Regola (solo dalla description: il volume #164 non è tra i manuali in txt)

- Eldritch Researcher Dedication: «You gain the ability to cast a single arcane or occult cantrip of your choice»; «If you weren't already, you become trained in that tradition's spell DCs and spell attack rolls with Intelligence as your spellcasting ability»; «Regardless of whether you choose an arcane or occult cantrip, you also become an expert in your choice of either Arcana or Occultism».
- Seeker of Truths: «You cast that domain's domain spell as a focus spell of the same tradition as your cantrip from Eldritch Researcher Dedication».

## Altri lettori controllati

- B1: `recalcSpells` (voci di dedizione e incantesimi di focalizzazione), `spellSources`, `getArchetypeCasting`, `casterFacts`, bastoni e Ingannare Oggetti Magici (leggono `archetypeCasting`), `spellListData`, `spellcastingInitializer`, intestazione del blocco in `SpellsPanel`.
- i: `getFeatModifiers` ha tre lettori: `DesktopCharacterLayout` → `SurvivalHeader`, `MobileCharacterSheet`, e `StatsHeader`, che nessuno monta (lasciato com'era). La prima versione del fix aveva toccato `StatsHeader`: l'ha scoperto la verifica nel browser, corretto nel secondo giro.

## Comandi eseguiti

- `npx vitest run` sui file nuovi e dell'area (`maxForks=2`): B1 37 file / 546 test verdi; area degli altri punti 46 file verdi; `qaTestiRicontrollo` + `keyboardControls.dom` verdi dopo il fix di `SurvivalHeader`.
- `npx tsc -b`: pulito. `npx eslint` sui file di B1: pulito.
- `npx vitest run --config vitest.audit.config.ts src/audit/sceltaTalenti.audit.test.ts src/audit/sceltaTalentiSelettore.audit.test.ts`: 13 verdi, 1 saltato (copertura, solo nel giro completo). La dedizione è in `KNOWN_PROVEN` di quell'audit.
- `npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts`: verde (151 s).
- Browser (kit Playwright del repo, script nello scratchpad): 8 punti a 1440 e 375, IT ed EN. B1 anche passando dai comandi veri: scelta «Occulto» dal menu del piano (375: finestra di scelta e «Accetta»), poi «+ Aggiungi incantesimo» offre la lista occulta (757 voci; senza tradizione 905, arcana).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 21 file del diff>"` (senza `--audit`): ESITO VERDE (tsc 0 errori, eslint 0 su 17 file, fixture QA verdi, 14 file di test verdi).
- test:guardie (completo, dopo il via del coordinatore, su 5cc11e955): **1 rosso**, `src/audit/featSlugConstants.audit.test.ts`; verdi la corsa principale (89 file) e quella isolata (3 file). Causa: `classAbilityFor`, inserita subito dopo `choiceStrings` in `dedicationSpellcasting.ts`, la accorciava fino a farla contare come aiutante dei talenti (22 falsi positivi su `BLOODLINE_TRADITIONS`). Spostata sopra, senza voci nuove nei casi noti.
- test:guardie, dopo lo spostamento: rilanciato solo il gruppo audit delle guardie (12 file, tutti verdi), più `tsc -b` e i test di B1, verdi. Le corse principale e isolata non sono state ripetute.

## Advisor

Consultato due volte. Prima del lavoro: ordine dei punti e trappole di B1 (la scelta dell'abilità letta come tradizione). Prima della consegna: controllare le altre liste degli audit e del QA (fatto, nessuna voce da togliere), provare B1 dai menu veri (fatto).

## Checklist

1. Test rosso prima del fix: sì (elenco sotto).
2. Stringhe in entrambe le lingue: sì.
3. Nomi inglesi o slug nell'interfaccia italiana: sì, tolti «sword» e «WV»; nessuno aggiunto.
4. Slug e `_id`: sì per B1 (test con entrambi).
5. Livello: sì per B1 (Cercatore di Verità sotto il 6°).
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nuova.
7. Dati calcolati non salvati: sì, la voce di lancio si ricostruisce nel ricalcolo.
8. Desktop e mobile: sì, vista a 1440 e 375.
9. Doppia applicazione: sì per B1 (accanto a Guarigione Animale le due fonti restano distinte).
10. Il report dice quello che fa il codice: sì.
11. Regola e casi limite: sì dalla description; il libro non è tra i txt.
12. Advisor: sì (prima del lavoro e prima della consegna).
13. Estensione ad altri oggetti: sì, solo Seeker of Truths e Advanced Seeker of Truths, entrambi legati per testo alla tradizione del trucchetto.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì (vedi «Altri lettori controllati»).
16. Collisioni e doppioni: n.a., nessuna chiave condivisa cambiata.

## Test visti rossi prima del fix

- `src/utils/eldritchResearcherCasting.test.ts`: 11 casi rossi; quello «sotto il 6°» passava già (controllo di confine).
- `src/utils/qaTestiRicontrollo.test.tsx`: B2, FL-A7, FL-A12 (due casi), a, i (quest'ultimo visto rosso di nuovo su `SurvivalHeader`).
- `src/components/desktop/PetsPanelEidolonCard.test.tsx` › «drago: la carta nomina anche l'abilità della tradizione».
- `src/components/desktop/FighterModal.weaponGroups.dom.test.tsx`.
- Riscritto sulla regola: `src/utils/rogueAvenger.test.ts` (la fonte della spunta non è più «Avenger» ma «Critical Specialization»).

## Da ricontrollare nel browser

Fixture di `scripts/qa/fixtures`, modificate in memoria; a 1440 e 375, IT ed EN.

1. B1: `Q38-guerriero-dedizione-ladro-L2` al 10°, Archetipo Gratuito, solo Dedizione del Ricercatore Arcano (2°) e Cercatore di Verità (6°, «Parola di Verità»). Tradizione = Occulto. Incantesimi → blocco «Archetipo Ricercatore Arcano», CD 23, +13, Int +1, un trucchetto; «Incantesimi di focalizzazione (Occulto)», «Parola di Verità». Senza tradizione: nel piano «… — Tradizione magica», Arcano / Occulto.
2. B2: `FL3-monaco-qi-L5` → finestra di classe → «Incantesimi del Qi» / «Qi Spells».
3. FL-A7: `Q04-barbaro-guardia-ulfen-L18` al 7°, `classSpecializationId=instinct_bloodrager` → Azioni → Furia → Armi (375: Attacco): «Danno persistente 2 sanguinamento - Furia di Sangue» / «Persistent damage 2 bleed - Blood Rage».
4. FL-A12: `Q29-ladro-rissoso-L5` → armi: «Specializzazione critica [Solo sul colpo critico]» / «Critical Specialization [Only on a critical hit]».
5. a: `Q04` + talento Raging Intimidation → Talenti: «Intimidazione Furiosa».
6. b: `D-evocatore-eidolon-L5`, `classSpecializationId=JttI3raKFGG4C8up`, `eidolonTradition=occult`, eidolon `dragon` → Compagni: «Abilità addestrate: Intimidire, Occultismo».
7. f: Guerriero 8° con Advanced Weapon Training (spade) → finestra di classe → quarta linguetta: «Spade» / «Sword».
8. i: `Q12-bardo-composizioni-L20` al 5° + Well-Versed → 1440: «+1» sui tre tiri salvezza con suggerimento «Esperto di Spettacoli»; 375, tab Difesa: «+1 Esperto di Spettacoli».

## Non verificato

- Suite completa, build, audit completi.
- B1: «già addestrato» è gestito per le classi incantatrici (prima e seconda), non per altre dedizioni della stessa tradizione; le competenze date dagli altri talenti del Ricercatore Arcano (Words of Unraveling, Entities from Afar) non sono state esaminate; il salvataggio vero di un giocatore con il talento non è stato provato.
- a: visto nella lista Talenti, non nella finestra di scelta di Furia Avanzata.

## Visto di passaggio, non corretto

- `utils/rangerFeatEffects.ts` (circa righe 105-112), sanguinamento di Animal Strength: `dice: '1d6', critical: true` senza `persistentDice`; potrebbe finire nel danno del critico come danno normale, e `sourceIt` ripete importo e tipo. Da verificare.
- La carta dell'eidolon Drago non mostra la tradizione scelta.
- `activeFeatBonuses.getActiveFeatBonuses` ha un nome italiano sbagliato («Bene Allenato») ma non sembra avere lettori.

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — test di resa su un componente che nessuno monta; audit `featSlugConstants` rosso per la posizione di una funzione nuova.
- Candidato hook: modifica a `src/` in un worktree con dev server acceso → il server va riavviato (lezione già scritta in `dev-server-browser.md`, ripetuta qui).

## Decisioni richieste

- «Intimidazione Furiosa» (vedi sopra).
