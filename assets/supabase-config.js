/* Configuração pública do Supabase (conta + API de autenticação).
 *
 * Onde pegar os dois valores:
 *   Supabase → seu projeto → Project Settings (ícone de engrenagem) → API
 *     Project URL       -> SUPABASE_URL
 *     anon public key   -> SUPABASE_ANON_KEY
 *
 * Pode deixar esse arquivo no repositório: a chave "anon" é pública e o
 * acesso aos dados é controlado pelas políticas (RLS) do próprio Supabase.
 * NUNCA coloque aqui a chave "service_role".
 */
window.SYNTHATIC_CONFIG = {
  SUPABASE_URL: 'https://oyostxmbbbtyurkkvdur.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_ykpGW2mc-Xa0Rcsnn2vfyg_kZHqgBm4',

  /* Onde os vídeos ficam guardados.
   * 'ganchos%20videos-web/'  -> versão comprimida que vai no deploy (padrão)
   * 'ganchos%20videos/'      -> originais em alta, só existe na sua máquina
   * 'https://pub-xxx.r2.dev/ganchos%20videos/' -> se um dia moverem para o R2
   * Só essa linha precisa mudar.
   */
  VIDEO_BASE: 'ganchos%20videos-web/'
};

/* Devolve a URL completa de um vídeo da biblioteca. */
window.SYNTHATIC_VIDEO_URL = function (name) {
  var base = window.SYNTHATIC_CONFIG.VIDEO_BASE || 'ganchos%20videos/';
  if (base.charAt(base.length - 1) !== '/') base += '/';
  return base + encodeURIComponent(name);
};
