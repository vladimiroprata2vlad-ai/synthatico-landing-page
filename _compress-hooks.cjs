/**
 * Comprime os ganchos para uma pasta separada ("ganchos videos-web") que caiba
 * no limite de 100 MB por deploy da Vercel. Os originais não são alterados.
 *
 *   node _compress-hooks.cjs
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const SRC = 'ganchos videos';
const OUT = 'ganchos videos-web';
const CONCURRENCY = 3;

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);

const files = fs.readdirSync(SRC)
  .filter((f) => f.toLowerCase().endsWith('.mp4'))
  .filter((f) => {
    const out = path.join(OUT, f);
    return !(fs.existsSync(out) && fs.statSync(out).size > 1000);
  });

const total = files.length;
let done = 0;
let failed = 0;
let bytesIn = 0;
let bytesOut = 0;
const started = Date.now();

console.log('A comprimir ' + total + ' ficheiros...');

function compress(file) {
  return new Promise((resolve) => {
    const src = path.join(SRC, file);
    const out = path.join(OUT, file);
    const args = [
      '-y', '-v', 'error',
      '-i', src,
      '-vf', "scale='min(480,iw)':-2",
      '-c:v', 'libx264', '-crf', '33', '-preset', 'veryfast',
      '-c:a', 'aac', '-b:a', '64k',
      '-movflags', '+faststart',
      out
    ];
    const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => {
      done++;
      if (code === 0) {
        const s1 = fs.statSync(src).size;
        const s2 = fs.statSync(out).size;
        bytesIn += s1;
        bytesOut += s2;
        const mb = (bytesOut / 1048576).toFixed(1);
        console.log('[' + done + '/' + total + '] ok ' + file + ' (' + (s2 / 1024).toFixed(0) + ' KB) total: ' + mb + ' MB');
      } else {
        failed++;
        console.log('ERRO ' + file + ': ' + err.slice(0, 200));
      }
      resolve();
    });
  });
}

(async () => {
  let i = 0;
  async function worker() {
    while (i < files.length) {
      const f = files[i++];
      await compress(f);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const mins = ((Date.now() - started) / 60000).toFixed(1);
  console.log('---');
  console.log('Comprimidos: ' + (done - failed) + ' | falhas: ' + failed + ' | ' + mins + ' min');
  console.log('Antes: ' + (bytesIn / 1048576).toFixed(1) + ' MB | depois: ' + (bytesOut / 1048576).toFixed(1) + ' MB');
})();
