const fs = require('fs');

const html = fs.readFileSync('viralhooks-home.html', 'utf8');
const start = html.indexOf('const GANCHOS_VIDEOS = [');
const end = html.indexOf('];', start);
if (start < 0 || end < 0) {
  console.error('Não achei a lista GANCHOS_VIDEOS');
  process.exit(1);
}
const block = html.slice(start, end);
const names = (block.match(/"([^"]+\.mp4)"/g) || []).map((s) => s.slice(1, -1));

const dir = 'ganchos videos-web';
const have = new Set(fs.readdirSync(dir));
const missing = names.filter((n) => !have.has(n));
const empty = names.filter((n) => have.has(n) && fs.statSync(dir + '/' + n).size === 0);

console.log('Listados na página: ' + names.length + ' | na pasta: ' + have.size);
console.log('Faltando: ' + (missing.length ? missing.join(', ') : 'nenhum'));
console.log('Vazios: ' + (empty.length ? empty.join(', ') : 'nenhum'));

const extra = [...have].filter((f) => !names.includes(f));
console.log('Na pasta mas não listados: ' + extra.length);

process.exit(missing.length || empty.length ? 1 : 0);
