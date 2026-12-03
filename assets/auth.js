/* ============================================================================
   SYNTHATIC · AUTENTICAÇÃO REAL COM SUPABASE
   ----------------------------------------------------------------------------
   CONFIGURAÇÃO — cole aqui as chaves do SEU projeto Supabase:

     Supabase → Project Settings (engrenagem) → API
       Project URL       → SUPABASE_URL
       anon public key   → SUPABASE_ANON_KEY   (chave pública, pode ficar aqui)

   NUNCA coloque neste arquivo a chave "service_role".
   ========================================================================== */

var SUPABASE_URL = 'https://oyostxmbbbtyurkkvdur.supabase.co';
var SUPABASE_ANON_KEY = 'sb_publishable_ykpGW2mc-Xa0Rcsnn2vfyg_kZHqgBm4';

/* Páginas do fluxo. Ajuste apenas se renomear os arquivos. */
var AUTH_INTERNAL_PAGE = 'viralhooks-home.html';
var AUTH_LOGIN_PAGE = 'login.html';

window.SynthaticAuth = (function () {
  'use strict';

  var client = null;
  var clientError = null;

  /* ------------------------------------------------------------------ */
  /* Cliente Supabase (uma única instância por página)                  */
  /* ------------------------------------------------------------------ */
  function getClient() {
    if (client) return client;
    if (clientError) return null;

    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      clientError = new Error('Biblioteca do Supabase não carregada.');
      return null;
    }
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY ||
        SUPABASE_URL.indexOf('COLE_AQUI') !== -1 ||
        SUPABASE_ANON_KEY.indexOf('COLE_AQUI') !== -1) {
      clientError = new Error('Supabase ainda não configurado.');
      return null;
    }

    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'synthatic-auth'
      }
    });
    return client;
  }

  /* ------------------------------------------------------------------ */
  /* Sessão                                                             */
  /* ------------------------------------------------------------------ */
  function getSession() {
    var sb = getClient();
    if (!sb) return Promise.reject(clientError || new Error('Supabase indisponível.'));
    return sb.auth.getSession().then(function (result) {
      if (result.error) throw result.error;
      return (result.data && result.data.session) || null;
    });
  }

  function getUser() {
    var sb = getClient();
    if (!sb) return Promise.reject(clientError || new Error('Supabase indisponível.'));
    return sb.auth.getUser().then(function (result) {
      if (result.error) return null;
      return (result.data && result.data.user) || null;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Redirecionamentos e proteção de rota                               */
  /* ------------------------------------------------------------------ */
  function goToLogin(motivo) {
    var target = AUTH_LOGIN_PAGE + (motivo ? '?motivo=' + encodeURIComponent(motivo) : '');
    window.location.replace(target);
  }

  function isLoginPage() {
    var path = window.location.pathname;
    return path.slice(-AUTH_LOGIN_PAGE.length) === AUTH_LOGIN_PAGE;
  }

  /* Usar na página interna: devolve a sessão ou redireciona para o login. */
  function requireSession() {
    return getSession()
      .then(function (session) {
        if (!session) {
          goToLogin('sessao');
          return null;
        }
        return session;
      })
      .catch(function () {
        goToLogin('conexao');
        return null;
      });
  }

  /* ------------------------------------------------------------------ */
  /* Logout                                                             */
  /* ------------------------------------------------------------------ */
  function logout() {
    var sb = getClient();
    var finish = function () {
      try { window.localStorage.removeItem('synthatic_ia_user'); } catch (e) {}
      window.location.replace(AUTH_LOGIN_PAGE);
    };
    if (!sb) {
      finish();
      return Promise.resolve();
    }
    return sb.auth.signOut().catch(function () {}).then(finish);
  }

  /* ------------------------------------------------------------------ */
  /* Estados de autenticação                                            */
  /* ------------------------------------------------------------------ */
  function onAuthStateChange(callback) {
    var sb = getClient();
    if (!sb) return function () {};
    var subscription = sb.auth.onAuthStateChange(function (event, session) {
      try { callback(event, session); } catch (e) {}
    });
    return function () {
      if (subscription && subscription.data && subscription.data.subscription) {
        subscription.data.subscription.unsubscribe();
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Login social (Google, GitHub, Apple)                               */
  /* ------------------------------------------------------------------ */

  /* Provedores ativos no projeto (Supabase → Authentication → Providers). */
  var providersPromise = null;
  function getProviders() {
    if (providersPromise) return providersPromise;
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return Promise.reject(new Error('Supabase ainda não configurado.'));
    }
    providersPromise = window.fetch(SUPABASE_URL + '/auth/v1/settings', {
      headers: { apikey: SUPABASE_ANON_KEY }
    }).then(function (response) {
      if (!response.ok) throw new Error('Não foi possível ler a configuração do Supabase.');
      return response.json();
    }).then(function (data) {
      return (data && data.external) || {};
    });
    providersPromise.catch(function () { providersPromise = null; });
    return providersPromise;
  }

  function signInWithOAuth(provider) {
    var sb = getClient();
    if (!sb) return Promise.reject(clientError || new Error('Supabase indisponível.'));
    return sb.auth.signInWithOAuth({
      provider: provider,
      options: { redirectTo: new URL(AUTH_INTERNAL_PAGE, window.location.href).href }
    }).then(function (result) {
      if (result.error) throw result.error;
      return result.data || true;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Recuperação de senha                                               */
  /* ------------------------------------------------------------------ */
  function resetPassword(email) {
    var sb = getClient();
    if (!sb) return Promise.reject(clientError || new Error('Supabase indisponível.'));
    return sb.auth.resetPasswordForEmail(email, {
      redirectTo: new URL(AUTH_LOGIN_PAGE, window.location.href).href
    }).then(function (result) {
      if (result.error) throw result.error;
      return true;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Mensagens de erro em português                                     */
  /* ------------------------------------------------------------------ */
  function friendlyError(error) {
    var raw = (error && (error.message || error.error_description || error.msg)) || '';
    var msg = String(raw);
    var code = (error && (error.code || error.error_code)) || '';

    if (/invalid login credentials|invalid_credentials|user not found/i.test(msg) ||
        /invalid_credentials/i.test(code)) {
      return 'E-mail ou senha incorretos.';
    }
    if (/email not confirmed|email_not_confirmed/i.test(msg) ||
        /email_not_confirmed/i.test(code)) {
      return 'Confirme o seu e-mail antes de entrar.';
    }
    if (/already registered|already been registered|user already exists|email_exists/i.test(msg) ||
        /email_exists|user_already_exists/i.test(code)) {
      return 'Este e-mail já está em uso. Faça login ou recupere a senha.';
    }
    if (/password should be at least|password.*(short|weak|length)|weak_password/i.test(msg) ||
        /weak_password/i.test(code)) {
      return 'A senha deve ter no mínimo 6 caracteres.';
    }
    if (/should be different from the old password|same_password/i.test(msg) ||
        /same_password/i.test(code)) {
      return 'A nova senha deve ser diferente da atual.';
    }
    if (/invalid email|email address.*invalid|validation_failed/i.test(msg) ||
        /validation_failed|email_address_invalid/i.test(code)) {
      return 'Escreva um e-mail válido.';
    }
    if (/rate limit|too many requests|over_email_send_rate_limit|over_request_rate_limit/i.test(msg) ||
        /rate_limit/i.test(code)) {
      return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    }
    if (/provider is not enabled|unsupported provider|validation_failed.*provider/i.test(msg)) {
      return 'Este método de login ainda não está ativado no projeto.';
    }
    if (/signups not allowed|signup.*disabled/i.test(msg)) {
      return 'O cadastro está desativado neste projeto.';
    }
    if (/fetch|network|failed to fetch|load failed|timeout/i.test(msg)) {
      return 'Sem conexão com o servidor. Verifique a internet e tente de novo.';
    }
    if (/user not found/i.test(msg)) {
      return 'Não encontrámos uma conta com este e-mail.';
    }
    if (/auth session missing|session.*missing|jwt expired/i.test(msg)) {
      return 'A sua sessão expirou. Entre novamente.';
    }
    return 'Não foi possível concluir a operação. Tente novamente.';
  }

  return {
    config: {
      SUPABASE_URL: SUPABASE_URL,
      SUPABASE_ANON_KEY: SUPABASE_ANON_KEY,
      INTERNAL_PAGE: AUTH_INTERNAL_PAGE,
      LOGIN_PAGE: AUTH_LOGIN_PAGE
    },
    getClient: getClient,
    getSession: getSession,
    getUser: getUser,
    requireSession: requireSession,
    goToLogin: goToLogin,
    isLoginPage: isLoginPage,
    logout: logout,
    onAuthStateChange: onAuthStateChange,
    getProviders: getProviders,
    signInWithOAuth: signInWithOAuth,
    resetPassword: resetPassword,
    friendlyError: friendlyError
  };
})();
