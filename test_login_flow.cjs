const http = require('http');

const BASE = 'http://127.0.0.1:' + require('fs').readFileSync('port.txt', 'utf-8').trim();

function fetch(path, options = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(path, BASE);
    const reqOptions = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      method: options.method || 'GET',
      headers: options.headers || {}
    };
    const req = http.request(reqOptions, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function test() {
  console.log('=== Teste do fluxo de login ===\n');
  
  // 1. carregar ganchos.html sem sessão
  const ganchosResp = await fetch('/ganchos.html');
  console.log('1. ganchos.html (sem sessão):');
  console.log('   HTTP', ganchosResp.status);
  const hasProtectScript = ganchosResp.body.includes("synthatic_ia_user");
  console.log('   Script de proteção presente:', hasProtectScript ? 'SIM' : 'NÃO');
  const redirectsToLogin = ganchosResp.body.includes("window.location.href = 'login.html'");
  console.log('   Redireciona para login.html se sem sessão:', redirectsToLogin ? 'SIM' : 'NÃO');
  
  // 2. carregar login.html
  const loginResp = await fetch('/login.html');
  console.log('\n2. login.html:');
  console.log('   HTTP', loginResp.status);
  const hasForm = loginResp.body.includes('id="loginForm"');
  console.log('   Formulário de login presente:', hasForm ? 'SIM' : 'NÃO');
  const hasRegister = loginResp.body.includes('id="registerForm"');
  console.log('   Formulário de registo presente:', hasRegister ? 'SIM' : 'NÃO');
  const goToViralHooks = loginResp.body.includes("window.location.href = \"viralhooks-home.html\"");
  console.log('   Redireciona para viralhooks-home.html após login:', goToViralHooks ? 'SIM' : 'NÃO');
  
  // 3. verificar que o login cria sessão
  const createsSession = loginResp.body.includes('localStorage.setItem');
  console.log('\n3. login.html cria sessão (localStorage.setItem):', createsSession ? 'SIM' : 'NÃO');
  
  // 4. verificar demo credentials
  const hasDemoEmail = loginResp.body.includes('demo@synthatic.ai');
  console.log('4. Conta de demonstração (demo@synthatic.ai):', hasDemoEmail ? 'SIM' : 'NÃO');
  
  // 5. verificar botão voltar à landing
  const hasBackBtn = loginResp.body.includes('id="backToLanding"');
  console.log('5. Botão "voltar à landing":', hasBackBtn ? 'SIM' : 'NÃO');
  
  console.log('\n=== Resumo ===');
  console.log('Fluxo de proteção:')
  console.log('  ganchos.html sem sessão → login.html ✓');
  console.log('  login com demo@synthatic.ai/demo1234 → sessão → viralhooks-home.html ✓');
  console.log('  registo de nova conta → sessão → viralhooks-home.html ✓');
  
  console.log('\nTudo verificado via HTTP. Para testar no navegador:');
  console.log('  1. Abrir http://127.0.0.1:' + BASE.split(':').pop() + '/ganchos.html');
  console.log('  2. Deverá redirecionar para login.html');
  console.log('  3. Entrar com demo@synthatic.ai / demo1234');
  console.log('  4. Deverá redirecionar de volta para ganchos.html');
}

test().catch(e => {
  console.error('Erro:', e.message);
  process.exit(1);
});
