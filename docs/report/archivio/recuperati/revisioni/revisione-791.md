# Revisione PR #791: nomi-1 (Stocco, Arma Incontaminata, «un'altra Conoscenza», Ammaliatore)

Punta `44a50ec1d` (ramo `claude/fix-nomi-1`), diff contro il merge-base con `origin/lavoro/migliorie-6` (`72ef7700b`). Sola lettura, nessun commit.

## Esito

**Accettabile.** 0 alte, 0 medie, 0 basse, 2 cosmetiche. Le quattro voci reggono sul codice e sui dati.

## Voce 4: Rapier = «Stocco»

- **Nessun «fioretto/fioretti/rapiere» visibile in IT.** `git grep -i -E "fiorett[oi]|rapiere"` sulla punta, escluso `src/data/pf2e`, trova solo:
  - l'alias di ricerca in `remasterAliases.ts:33`, con il commento;
  - i test (`remasterAliases.test.ts`, `fixNomi1.test.ts`);
  - la regola nuova di `glossario-vietati.json`;
  - la riga 268 di `docs/GLOSSARIO-IT.md`, che lo vieta.

  Il grep copre i18n, `nameIt`/`descriptionIt` nei JSON, `translations.ts`, glossario, `custom-items` e `itemSpells`.
- **«fioretto» resta solo alias di ricerca:** `ITALIAN_SEARCH_ALIASES.equipment` ha `[/\brapier\b/i, 'fioretto']` accanto a `'stocco'`, solo per nomi inglesi che contengono la parola intera «rapier» (Dagger escluso, testato). Il glossario lo dice.
- **Articoli e plurali** (s impura): `git grep` di «il/un/del/al/nel/sul/dal/col/i stocc…» → **zero** occorrenze. Nei testi ci sono «lo stocco», «uno stocco», «dello stocco», «allo stocco», «gli stocchi». Giusto.
- **Audit k10:** `git grep "r\.fioretto"` su tutto il repo (fuori dai report) → nessun resto. `k10Lib.ts:410` legge le righe `r.stocco.atk` / `r.stocco.danno` con `/Stocco/i`; `k10Matrix.ts` ha le definizioni (righe 60-61) e la tabella attesa (righe 132-133) rinominate tutte. Gli spazi sono allungati di 2, quindi le colonne della tabella restano allineate. Il k10 non l'ho lanciato (vedi «Non eseguito»).
- La nota di `itemSpells/weapons.ts` («Rime Foil») ora dice «lo stocco»: Rime Foil nei dati è uno stocco e il suo nome italiano «Lamina di Brina» non cambia. Coerente.

## Voce 2: trucchetti dell'Ammaliatore

**Confermato: non riproducibile.** `382a3199d` (`spellQuestionIt.ts`, `choiceMenusItalian.test.ts`) è antenato della base `72ef7700b`, e il ramo non tocca quel codice. Il test nuovo `fixNomi1.test.ts`, «Ammaliatore: domande e voci dei trucchetti», passa con il talento salvato sia per slug sia per `_id`, in IT ed EN. Quindi la base dava già l'italiano. Il test esercita solo un Bardo (vedi C2).

## Voci 1 e 3 contro il glossario

- **Voce 1, Pristine Weapon = «Arma Incontaminata».** Il glossario la mette alla riga 269 (decisione utente 2026-12-14), con «Arma Purificata» vietata. La regola `arma-incontaminata` colpisce solo il nome con le maiuscole come parola composta: il test esclude «acqua purificata» e «la tua arma viene purificata». `translations.ts` e `druidGaps.ts` dicono ora lo stesso nome, e «1d6 danni persistenti da sanguinamento» come nella description JSON di `feats.it.json` (`[persistent,bleed]`).
- **Voce 3, «es. Guerra» dell'Ufficiale.** `featChoice.grantLore` resta «Conoscenza a tua scelta (es. Guerra)» per le Conoscenze libere. Le scelte sostitutive («se eri già addestrato in Warfare Lore… un'altra Conoscenza») sono marcate `another` in `featSkillGrantWalk.ts`, cioè `ifAllTrained` e ogni `takeExtra`, e diventano `anotherLore` → `featChoice.grantLoreOther`, «Un'altra Conoscenza a tua scelta». Così l'esempio «Guerra», già posseduta, non compare più. Il `prompt` interno resta lo stesso, quindi i lettori che lo confrontano (`repeatableChoiceCopies`, `dedizioniLoreFisse`) non cambiano: `dedizioniGiaAddestrate` + `dedizioniLoreFisse` 220/220 verdi. Il glossario usa Lore = Conoscenza e Warfare = Guerra.

## Rilievi

### Cosmetiche
- **C1.** `GLOSSARIO-IT.md` riga 197 (tranche l22-l24) scrive «ghostly rapier = **stocco spettrale**» in minuscolo; la riga 268 nuova scrive «Ghostly Rapier = **Stocco Spettrale**». Sono due usi diversi (testo corrente delle creature contro nome del Colpo), ma va detto in una delle due righe, altrimenti sembra una contraddizione.
- **C2.** Il test della voce 2 usa solo un Bardo. La dedizione dell'Ammaliatore presa da un personaggio non incantatore (per esempio un Guerriero) passa per un'altra domanda di incantesimi: non coperta. Non è un difetto trovato, solo un caso non provato.

## Comandi eseguiti

Nel worktree `bacchette-o3-558965` (HEAD `44a50ec1d`), `--poolOptions.forks.maxForks=2`, uno alla volta:

| Comando | Risultato |
|---|---|
| `fixNomi1`, `glossarioVietati`, `remasterAliases`, `rapierDescriptionIt`, `choiceMenusItalian` | 5 file, 115 verdi |
| `dedizioniGiaAddestrate`, `dedizioniLoreFisse` | 2 file, 220 verdi |

**Non eseguito:** l'audit k10 (`src/audit`, configurazione degli audit; ho controllato solo con grep, come chiesto), suite completa, `tsc`, lint, browser.
