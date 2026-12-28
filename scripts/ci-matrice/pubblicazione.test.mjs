import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { load } from 'js-yaml';

// Prova locale distinta dal finale: sulle punte storiche il checkout contiene
// il vecchio ci-pubblica.sh, non quello usato per pubblicarle.
const sha = 'a'.repeat(40);

// Solo il frammento di preparazione, con git finto. Mai costruire né pubblicare un commit.
function preparaCI(origine) {
    const script = readFileSync('scripts/ci-pubblica.sh', 'utf8').replaceAll('\r', '');
    const blocco = script.slice(script.indexOf('CI_BASE="'), script.indexOf('\nTREE='));
    assert.ok(blocco && !blocco.includes('git push'));
    const r = spawnSync('bash', ['-s'], {
        encoding: 'utf8', env: { ...process.env, GIRO: '', CI_BASE: 'mobile', SHA: sha, INDEX: '', NAME: 'prova' },
        input: `set -eu
git() {
    echo "$*" >&2
    case "$*" in
        "rev-parse --verify mobile^{commit}") echo "${'b'.repeat(40)}" ;;
        "cat-file -e $SHA:scripts/ci-matrice") return ${origine === 'originale' ? 0 : 1} ;;
    esac
}
${blocco}
echo "$MESSAGGIO"`,
    });
    assert.equal(r.status, 0, r.stderr);
    return r;
}

test('CI_BASE mobile risolta una volta prima dei workflow e degli strumenti', () => {
    const { stderr } = preparaCI('innestato');
    assert.equal(stderr.match(/mobile/g)?.length, 1, stderr);
    assert.match(stderr, /rev-parse --verify b{40}:\.github\/workflows/);
    assert.match(stderr, /restore --source=b{40} --staged -- scripts\/ci-matrice/);
});

for (const origine of ['originale', 'innestato']) {
    test('provenienza nel commit e nel riepilogo con strumenti della CI, caso ' + origine, t => {
        const cwd = mkdtempSync(join(tmpdir(), 'ci-provenienza-'));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const { stdout } = preparaCI(origine);
        assert.match(stdout, /CI-Punta: a{40}\nCI-Base: b{40}\nCI-Strumenti: /);
        assert.ok(stdout.trim().endsWith('CI-Strumenti: ' + origine));
        for (const nome of ['ci', 'nightly']) {
            const w = load(readFileSync('.github/workflows/' + nome + '.yml', 'utf8'));
            const passo = w.jobs.finale.steps.find(p => p.id === 'provenienza');
            const r = spawnSync('bash', ['-es'], {
                cwd, encoding: 'utf8', env: { ...process.env, GITHUB_REF: 'refs/heads/ci/prova', GITHUB_SHA: 'c'.repeat(40),
                    GITHUB_STEP_SUMMARY: nome + '.md', MESSAGGIO: stdout },
                input: `git() {
    case "$*" in
        *CI-Punta*) chiave=CI-Punta ;;
        *CI-Base*) chiave=CI-Base ;;
        *CI-Strumenti*) chiave=CI-Strumenti ;;
        *) return 1 ;;
    esac
    echo "$MESSAGGIO" | sed -n "s/^$chiave: //p"
}
${passo.run}`,
            });
            assert.equal(r.status, 0, r.stderr);
            const testo = readFileSync(join(cwd, nome + '.md'), 'utf8');
            assert.match(testo, /CI-Punta: a{40} .*CI-Base: b{40} .*CI-Strumenti: /);
            assert.ok(testo.trim().endsWith('CI-Strumenti: ' + origine));
        }
    });
}
