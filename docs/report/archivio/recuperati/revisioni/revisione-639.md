# Revisione PR #639: tiri di guarigione, terza parte (KO del QA n271)

Branch `origin/claude/fix-tiri-guarigione-3` (head `9c635dd01`), base `origin/lavoro/migliorie-6`. Ho letto codice e manuali; non ho lanciato test né audit.

**Esito: 0 alte, 0 medie, 0 basse.**

## 1. Celle «—» di Schiera Sacra e Forma Donatrice di Vita

**Causa e correzione.** `getSpellTextHealingCell` valeva solo per gli incantesimi di sola cura (`healingOnly`). La sostituisce `getSpellTextCell` (`spells/spellTextRollFormulas.ts`), che vale per ogni incantesimo **senza danno nel dato** che ha un tiro. Il testo della cella segue tre regole:
- cura e danni stanno in due rami, «Guarigione: … · Danni: …», nell'ordine dei pulsanti;
- le cure alternative di Faro Vitale sono separate da «/»;
- se non c'è altro, la cella mostra i persistenti degli esiti (Aura Incendiaria, Infusione di Sangue).

**Stessi numeri di cella e pulsanti.** `getSpellTextRollFormulas` è usata sia dalla cella sia da `buildSpellRollData`, quindi le due cose non possono divergere.
- Ai danni si applicano `resolveSpellDamage`, `withPersistentBonuses` e la forma dell'incantesimo.
- Le cure restano grezze. È lo stesso trattamento dei pulsanti già prima, e le spunte di guarigione si aggiungono al tiro.
- Prima la cella delle cure del testo passava da `resolveSpellDamage`. Per un incantesimo `healingOnly` però quella funzione non aggiunge bonus ai danni (`entered` è falso), quindi non si perde niente.

**Righe coperte.** Il percorso vale per la classe (`SpellRow.tsx`), per gli innati e gli oggetti (`SpellsPanel.spellDamageDisplay`) e per i bastoni.

**Più di quattro alternative** (scelta del delegato da confermare). La cella mostra «N tiri»: per esempio «Danni: 16 tiri» per Esercito Empio.
- L'elenco intero resta nel `title` della cella (`SpellRow.tsx:217`, calcolato sul testo completo) e nella finestra dei dadi.
- La chiave `spell.damageCellMany` c'è in IT e in EN.
- Mi sembra ragionevole: 16 formule non entrano in una riga.

## 2. «sanguinamento persistente»

**Regola.** Il glossario di Player Core (txt riga 34923, p. 409) dice «bleed (damage type) A type of persistent damage». Trattare `[bleed]` come persistente è quindi corretto.

**Dove cambia.**
- **Testo degli incantesimi** (`spellDescriptionDamage.ts`): `isPersistentPart` e `stripPersistentDamageTags` riconoscono `bleed`.
- **Loader** (`pf2e-loader.ts:936`): il danno del dato di tipo `bleed` diventa persistente. Vale solo per gli incantesimi (`transformSpell`): secondo il delegato tocca solo Blossoming Gore, e per regola è comunque giusto per ogni sanguinamento.

**Conseguenza.** Infusione di Sangue perde i tre pulsanti doppi.

## 3. Pulsanti allineati a 1440 (CSS)

Le regole stanno in `components.css:3131-3146`, accanto a `.weapon-actions-grid`, con `:where`, senza `!important`. Valgono solo per le finestre con `.text-roll`.
- **Altezze.** `grid-auto-rows: 1fr` rende le righe tutte alte come la più alta.
- **Danno / Critico / Triplo.** Stanno insieme in `.text-roll-triple`, che occupa una riga intera ed è diviso in tre colonne uguali.
  - Anche a 375 la riga occupa tutta la larghezza (`1 / -1`) e prevale sulla griglia a 2 colonne del telefono (`components.css:3990`).
  - Ogni colonna è larga circa 100 px: le parole lunghe vanno controllate nel browser.
- **Colonne della griglia.** «Triplo» non è più figlio diretto della griglia, quindi la regola `:has(> .triple-btn)` (riga 3109) non scatta più per queste finestre. È il passaggio da 6 a 5 colonne che il delegato dichiara.

## 4. Audit k9: il confronto della cella non è indebolito

`damageCellBranch` (`k9ParityLib.ts:302-310`) confronta il primo pulsante con la **prima** alternativa della cella e le ridà il tipo comune scritto in coda («4d10 / 4d8 vitalità» → «4d10 vitalità»).
- **Perché serve.** Per gli incantesimi senza danno nel dato, `buildSpellRollData:113-117` mette in `data.damage` il primo tiro (o il primo passo di cura). k9 quindi li controlla, e la cella ha più alternative separate da «/».
- **Cosa non toglie.** Prima non esisteva una cella con alternative da confrontare per intero, quindi non sparisce nessun confronto. I pulsanti successivi al primo non erano confrontati nemmeno prima.
- **Celle riassunte.** k9 legge il `title` della cella (`k9Spells.audit.test.ts:160`), che resta completo, quindi «16 tiri» non entra nel confronto.

## Da ricontrollare

Prima del merge vanno lanciati, perché il delegato non li ha eseguiti:
- `tsc -b`, guardie e `check:delegato`;
- gli audit `k9Spells`, `k10Matrix`, `tipiDanno` e `situationalToggleCoverage`.

**Per k9:** i controlli «incantesimi:danno …» non devono scendere sotto 55/55/17 (totale 306). Dovrebbero salire, perché ora la cella ha numeri anche per incantesimi che prima mostravano «—».

## Da ricontrollare nel browser

Valgono le 3 righe del report del delegato. In più:

1. **Infusione di Sangue (375 e 1440, IT).** Restano tre pulsanti «Danno persistente», uno per esito, senza doppioni. La cella mostra «sanguinamento persistente».
2. **Blossoming Gore.** La cella e la finestra dicono «10 sanguinamento persistente», non «10 sanguinamento».
3. **Esercito Empio a 375.** La cella mostra «Danni: 16 tiri»; il tocco sulla riga non deve aspettarsi un suggerimento (sul telefono il `title` non si apre); la finestra dei dadi mostra i 16 pulsanti, che vanno a capo dentro la finestra.

## Comandi

Solo lettura: `gh pr view`, `git diff`, `git show`, `git grep`, più grep nel txt di Player Core.
