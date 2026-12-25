# Invocare Codex CLI

Ricetta operativa per questa macchina (percorso e gestione stdin valgono qui). Il contratto di delega sta in [AGENTS.md](../AGENTS.md) e [DELEGA.md](DELEGA.md).

- Eseguibile: `C:/Users/sacri/AppData/Local/Programs/OpenAI/Codex/bin/codex.exe`
- Comando, con cwd nella root del repo:

  ```bash
  codex exec -m gpt-6.3-astra -c model_reasoning_effort="high" -s read-only|workspace-write "<prompt autosufficiente>"
  ```

- Modello: `gpt-6.3-astra` (dal 2026-12-14, il più capace dell'elenco in `~/.codex/models_cache.json`); `gpt-6.2-sol` per i giri leggeri. Come revisore delle PR: `-s read-only`, `-o <file>` per la sola risposta finale (regole in [COORDINATORE.md](COORDINATORE.md) §2).

- Il reasoning effort di default è `none`: passare sempre `-c model_reasoning_effort="high"`.
- Stdin: in Git Bash aggiungere `< /dev/null` in fondo (altrimenti attende stdin); in PowerShell usare `$null | codex exec ...`.
- Prima di ogni esecuzione controllare che `~/.codex/config.toml` non contenga un `service_tier` diverso da `"default"` (il `/fast` della TUI salva `priority`/`fast`; `service_tier = "default"` = non fast ed e' ammesso, decisione utente 2026-11-11). Se c'e' un altro valore, non lanciare Codex e avvisare l'utente. Non passare mai `service_tier` da riga di comando.
- La CLI 0.164 non ha `mcp-server`: si usa solo `codex exec`.
- Il prompt deve seguire la struttura di delega in AGENTS.md ("Prompt di delega").
- Rivedere il risultato (diff e criterio di completamento) prima di accettarlo.
