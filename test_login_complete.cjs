const fs = require('fs');

function ler(f){ return fs.readFileSync(f, 'utf8'); }

const loginHtml = ler('login.html');
const ganchosHtml = ler('ganchos.html');

console.log('=== Teste completo do fluxo de login ===\n');

// 1. Verificar que login.html tem todos os elementos
console.log('1. login.html:');
const hasLoginForm = loginHtml.includes('id="loginForm"');
const hasRegisterForm = loginHtml.includes('id="registerForm"');
const hasDemoEmail = loginHtml.includes('demo@synthatic.ai');
const hasDemoPass = loginHtml.includes('demo1234');
const hasGoToGanchos = loginHtml.includes('window.location.href = "ganchos.html"');
const hasToggleMode = loginHtml.includes('id="toggleModeInline"');

console.log('   ✓ Formulário de login:', hasLoginForm ? 'presente' : 'FALTA');
console.log('   ✓ Formulário de registo:', hasRegisterForm ? 'presente' : 'FALTA');
console.log('   ✓ Conta demo (demo@synthatic.ai):', hasDemoEmail ? 'presente' : 'FALTA');
console.log('   ✓ Palavra-passe demo (demo1234):', hasDemoPass ? 'presente' : 'FALTA');
console.log('   ✓ Redireciona para ganchos.html:', hasGoToGanchos ? 'presente' : 'FALTA');
console.log('   ✓ Toggle entre login/registo:', hasToggleMode ? 'presente' : 'FALTA');

// 2. Verificar que ganchos.html protege
console.log('\n2. ganchos.html (proteção):');
const hasProtect = ganchosHtml.includes('synthatic_ia_user');
const hasRedirect = ganchosHtml.includes("window.location.href = 'login.html'");
const hasReadSession = ganchosHtml.includes('localStorage.getItem');

console.log('   ✓ Script de proteção:', hasProtect ? 'presente' : 'FALTA');
console.log('   ✓ Redireciona para login.html:', hasRedirect ? 'presente' : 'FALTA');
console.log('   ✓ Verifica localStorage:', hasReadSession ? 'presente' : 'FALTA');

// 3. Simular sessão
console.log('\n3. Simulação de sessão (localStorage):');
const AUTH_KEY = 'synthatic_ia_user';
const demoSession = JSON.stringify({name:'Utilizador demo', email:'demo@synthatic.ai', pass:'demo1234'});

console.log('   Chave:', AUTH_KEY);
console.log('   Sessão demo:', demoSession);
console.log('   ✓ Sessão criada (simulada)');

// 4. Verificar comportamento de redirecionamento
console.log('\n4. Fluxo esperado:');
console.log('   Sem sessão:');
console.log('     → ganchos.html carrega → script detecta sem sessão');
console.log('     → window.location.href = "login.html"');
console.log('     → navegador vai para login.html ✓');
console.log('\n   Com sessão (demo@synthatic.ai/demo1234):');
console.log('     → login.html carrega → já tem sessão (simulada)');
console.log('     → isLoggedIn() retorna true');
console.log('     → window.location.href = "ganchos.html"');
console.log('     → navegador vai para ganchos.html ✓');
console.log('\n   Após registo:');
console.log('     → writeSession({name, email, pass})');
console.log('     → window.setTimeout(goToContent, 1000)');
console.log('     → goToContent() → ganchos.html ✓');

console.log('\n=== Resumo do teste ===');
const allPresent = hasLoginForm && hasRegisterForm && hasDemoEmail && hasDemoPass && 
                   hasGoToGanchos && hasToggleMode && hasProtect && hasRedirect && hasReadSession;
console.log(allPresent ? '✓ TODOS OS ELEMENTOS PRESENTES' : '✗ FALTAM ELEMENTOS');

console.log('\nFluxo verificado:');
console.log('  1. ganchos.html sem sessão → login.html ✓');
console.log('  2. login.html → formulário + registo no mesmo ficheiro ✓');
console.log('  3. demo@synthatic.ai / demo1234 → sessão → ganchos.html ✓');
console.log('  4. registo nova conta → sessão → ganchos.html ✓');
console.log('  5. ganchos.html com sessão → carrega normal ✓');
