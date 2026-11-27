/**
 * Sobe a pasta "ganchos videos" para um bucket do Cloudflare R2 (API S3).
 * Sem dependências: assinatura AWS SigV4 feita com o crypto do Node.
 *
 * Uso (variáveis de ambiente):
 *   R2_ACCOUNT_ID=...            -> Account ID do Cloudflare
 *   R2_ACCESS_KEY_ID=...         -> token de API do R2 (Access Key ID)
 *   R2_SECRET_ACCESS_KEY=...     -> Secret Access Key do token
 *   R2_BUCKET=viralhooks         -> nome do bucket
 *
 *   node _upload-r2.cjs            -> sobe tudo
 *   node _upload-r2.cjs --limit 1  -> sobe só 1 arquivo (teste)
 *   node _upload-r2.cjs --dry      -> só lista o que faria
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const SRC_DIR = 'ganchos videos';
const PREFIX = 'ganchos videos';
const REGION = 'auto';
const SERVICE = 's3';
const CONCURRENCY = 4;

const accountId = process.env.R2_ACCOUNT_ID;
const accessKey = process.env.R2_ACCESS_KEY_ID;
const secretKey = process.env.R2_SECRET_ACCESS_KEY;
const bucket = process.env.R2_BUCKET;
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const limitArg = args.indexOf('--limit');
const limit = limitArg >= 0 ? Number(args[limitArg + 1]) : 0;

if (!dry && (!accountId || !accessKey || !secretKey || !bucket)) {
  console.error('Faltam variáveis: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET');
  process.exit(2);
}

const host = accountId + '.r2.cloudflarestorage.com';

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}
function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}
/** Codifica a key preservando as barras (cada segmento é codificado). */
function encodeKey(key) {
  return key.split('/').map((s) => encodeURIComponent(s)).join('/');
}

function signPut(canonicalUri) {
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = 'UNSIGNED-PAYLOAD';

  const canonicalHeaders =
    'host:' + host + '\n' +
    'x-amz-content-sha256:' + payloadHash + '\n' +
    'x-amz-date:' + amzDate + '\n';
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const scope = dateStamp + '/' + REGION + '/' + SERVICE + '/aws4_request';
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest)
  ].join('\n');

  const kDate = hmac('AWS4' + secretKey, dateStamp);
  const kRegion = hmac(kDate, REGION);
  const kService = hmac(kRegion, SERVICE);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return {
    amzDate,
    authorization:
      'AWS4-HMAC-SHA256 Credential=' + accessKey + '/' + scope +
      ', SignedHeaders=' + signedHeaders + ', Signature=' + signature,
    payloadHash
  };
}

function putObject(filePath, key) {
  const stat = fs.statSync(filePath);
  const canonicalUri = '/' + bucket + '/' + encodeKey(key);
  const s = signPut(canonicalUri);

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host,
        method: 'PUT',
        path: canonicalUri,
        headers: {
          Host: host,
          'Content-Type': 'video/mp4',
          'Content-Length': stat.size,
          'x-amz-content-sha256': s.payloadHash,
          'x-amz-date': s.amzDate,
          Authorization: s.authorization
        }
      },
      (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve();
          else reject(new Error(key + ' -> HTTP ' + res.statusCode + ' ' + body.slice(0, 300)));
        });
      }
    );
    req.on('error', reject);
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.pipe(req);
  });
}

(async () => {
  const files = fs.readdirSync(SRC_DIR).filter((f) => f.toLowerCase().endsWith('.mp4'));
  const todo = limit > 0 ? files.slice(0, limit) : files;
  const keyFor = (f) => PREFIX + '/' + f;
  const publicBase = process.env.R2_PUBLIC_BASE || 'https://<public-id>.r2.dev';

  let bytes = 0;
  for (const f of todo) bytes += fs.statSync(path.join(SRC_DIR, f)).size;
  console.log('Arquivos: ' + todo.length + ' | Total: ' + (bytes / 1048576).toFixed(1) + ' MB');
  console.log('Destino: ' + bucket + '/' + PREFIX + '/');

  if (dry) {
    todo.slice(0, 5).forEach((f) => console.log('  ' + keyFor(f)));
    if (todo.length > 5) console.log('  ... +' + (todo.length - 5));
    console.log('DRY RUN, nada foi enviado.');
    return;
  }

  let done = 0;
  let failed = 0;
  const started = Date.now();

  async function worker() {
    for (;;) {
      const f = todo.shift();
      if (!f) return;
      try {
        await putObject(path.join(SRC_DIR, f), keyFor(f));
        done++;
        const pct = ((done / files.length) * 100).toFixed(0);
        console.log('[' + pct + '%] ok ' + f);
      } catch (e) {
        failed++;
        console.log('ERRO ' + e.message);
      }
    }
  }

  const pool = Array.from({ length: CONCURRENCY }, worker);
  await Promise.all(pool);

  const mins = ((Date.now() - started) / 60000).toFixed(1);
  console.log('Terminou em ' + mins + ' min — enviados: ' + done + ', falhas: ' + failed);
  if (!failed) {
    console.log('Teste de URL: ' + publicBase + '/' + encodeKey(keyFor(todo[0] || files[0])));
  }
  process.exit(failed ? 1 : 0);
})();
