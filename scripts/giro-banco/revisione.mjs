import { spawnSync } from 'node:child_process';

// Ogni lavoro legge il proprio checkout. CERT_PUNTA è soltanto il valore di confronto del piano.
export function revisione(errori) {
    const git = spawnSync('git', ['log', '-1', '--format=%H%n%(trailers:only)'], { encoding: 'utf8' });
    if (git.status !== 0) errori.push('Checkout non leggibile');
    return leggiRevisione(git.stdout ?? '', process.env, errori);
}

export function leggiRevisione(log, env, errori) {
    const [head, ...righe] = log.split(/\r?\n/);
    const trailer = chiave => righe.filter(r => r.startsWith(chiave + ':'))
        .map(r => r.slice(chiave.length + 1).trim()).join(' ');
    const pubblico = righe.some(r => r.startsWith('Banco-'));
    const githubSha = env.GITHUB_SHA ?? head;
    const punta = pubblico ? trailer('Banco-Punta') : head;
    const ciBase = pubblico ? trailer('Banco-Base') : head;
    const progresso = pubblico ? trailer('Banco-Progresso') : 'originale';
    const tentativo = Number(env.GITHUB_RUN_ATTEMPT ?? 1);
    if (head !== githubSha) errori.push('Checkout diverso da GITHUB_SHA');
    if (![githubSha, punta, ciBase].every(sha => /^[0-9a-f]{40}$/.test(sha))
        || !['originale', 'innestato'].includes(progresso)) errori.push('Revisione del banco non valida');
    if (!env.CERT_PUNTA) errori.push('Punta assente');
    else if (punta !== env.CERT_PUNTA) errori.push('Punta diversa dal piano');
    if (tentativo !== 1) errori.push('Tentativo ' + tentativo + ' non ammesso, avviare un nuovo giro');
    const giro = env.GITHUB_RUN_ID ?? null;
    if (env.GITHUB_ACTIONS === 'true' && !/^[1-9]\d*$/.test(giro)) errori.push('Identificativo del giro assente');
    return { githubSha, punta, ciBase, progressoInnestato: progresso === 'innestato', tentativo, giro };
}
