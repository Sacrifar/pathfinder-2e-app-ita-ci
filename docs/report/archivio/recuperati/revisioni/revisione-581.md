# Revisione PR #581 — condizioni maiuscole in spells.it.json

Punta a6f986b0e: 4 commit più un merge di lavoro/migliorie-6. Merge-base dbf0fd75a; merge con lavoro/migliorie-6 pulito (tree 611870fa97e2…). Report del delegato: `docs/report/condizioni-maiuscole-spells.md`.

## Verifiche
- **Diff**: il confronto stringa per stringa con la base dà 643 parole cambiate, tutte solo nelle maiuscole. Nessuna differenza fuori dalle maiuscole, chiavi invariate.
- **Baseline** `src/i18n/condizioni-accordate-baseline.json:81`: cambia solo «spaventata» → «Spaventata» nella chiave della voce AUZPwEorddewm0x1. È coerente con il testo nuovo e la baseline non cresce.
- **Inglese**: 624 parole maiuscole su 643 hanno nell'inglese dell'incantesimo la keyword della condizione. Le 19 rimaste sono quasi tutte condizioni tradotte male (B2); in più c'è Unfetter Eidolon, «Afferrato» per grappled (forma vecchia di grabbed): ok.
- **Atteggiamenti**: ho controllato tutti i 40 sull'inglese. Stato e cambio di stato sono maiuscoli (Inveigle, Paranoia, Pack Breaker, Celestial Accord, Entreat Thunderbird, Ravenous Portal, Sever Thread…), gli usi descrittivi restano minuscoli. Le eccezioni sono B1 e la riga di Tame in B2.
- **Forme femminili e plurali** (Spaventata, Stordita, Maldestra, Ostili, Indifferenti, Nascoste…): coerenti con `translations.ts`.
- **Test** `condizioniMaiuscole.spells.test.ts`:
  - liste chiuse con conteggi per le condizioni e per gli atteggiamenti minuscoli;
  - la regex `CONDITION` non comprende «rott», per cui i casi di B3 sfuggono;
  - il test degli atteggiamenti non è stato visto rosso (dichiarato nel report del delegato).

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse
- **B1 — atteggiamenti resi con un altro termine e rimasti minuscoli** (`src/data/i18n/spells.it.json`):
  - :1987 c3b6LdLlQDPngNIb Create Undead: «ti è favorevole» (helpful) → «ti è Disponibile»;
  - :3148 6nPc5CPRUbSSRDP1 Create Mycoguardian: «ti è d'aiuto» (helpful) → «ti è Disponibile»;
  - :3009 bS3DW0MptpnZl5Zr Feast of Supplication: «Indifferenti o maldisposti» (unfriendly) → «Indifferenti o Scortesi».

- **B2 — condizione sbagliata resa visibile dalla maiuscola** (traduzioni già sbagliate prima della PR):

  **Stordito per Stupefied** → Stupefatto/a:

  | Riga | Voce | Testo attuale |
  |---|---|---|
  | :2635 | vUEkyqkjDwBDLMZZ, Rude Awakening | «la condizione Spaventato o Stordito» |
  | :2822 | dL3A7H4LlRH26Imo, Arcane Weaving | «la loro condizione Stordito» |
  | :2860 | PVXqMko4yGgw90uo, Heart's Desire | «Stordito 2» |
  | :2931 | XyVGPPhXO6ThXqAN, Unending Tears | «finché è Stordito» |
  | :3014 | DcUGLLyaa9tHH1kN, Incarnate Ancestry | «Stordita 1» ×2 |
  | :3053 | EX6gTy8s4wNyhOnl, Heinous Future | «Stordito 1» |
  | :3059 | MT8usUfwudDVUm5H, Manifold Lives | «Stordita 2» |

  **Nascosto per Concealed** → Occultato/a/e:

  | Riga | Voce | Testo attuale |
  |---|---|---|
  | :2511 | FWuLUKIbkJZjBiuA, Eat Fire | «sono Nascoste per loro» |
  | :2812 | HnykPqaCEPk3d2n3, Tracking Mayflies | «già Nascosto», «non è più Nascosto» |
  | :2818 | k9x6bXXpIgAXMDsx, Whirling Scarves | «condizione Nascosto» ×3 |
  | :2917 | yy2K51kK3a60rRIe, Rust Cloud | «diventano Nascoste» |
  | :2933 | OmhnoYOzFhrp6rXv, Waking Dream | «creature Nascoste» |

  **Atteggiamenti di Tame**, :2528 s7ILzY2xh1tc9U1v: «da Ostile a neutrale, da neutrale ad Amichevole». L'inglese dice «unfriendly to neutral, neutral to friendly», quindi → «da Scortese a Indifferente, da Indifferente ad Amichevole» (nella scala Remaster neutral = Indifferente).

- **B3 — falsi negativi**:
  - «condizione rotto», sempre la condizione:
    - :2788 w00PBRjENqJa7Vxu Rite of Repatriation; :2793 RqUpZmKtfnDEKkcf Still Life Storage;
    - :3037 9lz67JCNCLDfIEy3 Awaken Object; :3081 5uWwusDkfmOOlZjK Shipwreck («già la condizione rotto»);
    - :3211 19V9aVrn8OAHsn4Q Unbroken Panoply («la condizione di rotto»); :3412 a9og2ZYfr8kAeltU Secure Siege Weapons.
  - «diventa rotto/a», «becomes broken» nell'inglese: :3625 wYSLTNvmxbe78l2c Soulshelter Vessel ×3; :3692 5xf9wK9xyAeGFPw7 The Unseeing Blade Master.
  - :2842 ADwX87fWrpB8cQ5Q Cordyceps Command: «è controllato dagli effetti della fase 3» e «mentre è controllato in questo modo». La fase 3 è proprio la condizione Controllato, quindi → «Controllato». Il delegato l'aveva lasciato fra i dubbi.
  - Fix: maiuscole; nel test aggiungere «rott» almeno nei contesti «condizione (di) / diventa / già».
  - Restano minuscoli i sensi fisici: gemma, specchio, vetro, ceramica rotti, «sezione del muro rotta».

### Note
- Dubbi del delegato accettabili minuscoli: «creatura morente» (Gray Shadow, Cryostasis: la creatura che sta morendo), «controllato mentalmente» (Asmodean Wager), «stordita dal colpo», «la tua forma invisibile» (Mislead).
- Outcast's Curse (KSAEhNfZyXMO7Z7V) usa link @UUID senza etichetta per Unfriendly e Indifferent: resta com'è, fuori ambito.

## RIEPILOGO
0 alte, 0 medie, 3 basse.
- **Cosa è a posto**: diff solo maiuscole (643 parole), baseline coerente, atteggiamenti come stato maiuscoli e descrittivi minuscoli, merge pulito.
- **B1**: 3 atteggiamenti resi con un altro termine (helpful = «favorevole», «d'aiuto»; unfriendly = «maldisposti»).
- **B2**: 15 condizioni sbagliate ora maiuscole (Stordito per Stupefied in 7 incantesimi, Nascosto per Concealed in 5) e la scala degli atteggiamenti di Tame (Ostile per unfriendly).
- **B3**: «condizione rotto» e «diventa rotto» minuscoli in 9 incantesimi (il test non copre «rott») e «controllato» di Cordyceps Command.
