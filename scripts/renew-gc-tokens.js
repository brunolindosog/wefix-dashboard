/**
 * renew-gc-tokens.js
 * Faz login no Gestão Click, extrai os tokens de API e atualiza update-prices.js.
 *
 * Primeira execução: abre janela visível para resolver CAPTCHA (se aparecer).
 * Execuções seguintes: usa cookies salvos — totalmente silencioso.
 *
 * Uso:  node scripts/renew-gc-tokens.js
 */

import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.join(__dirname, '..');
const LOGS_DIR  = path.join(ROOT, 'logs');
const COOKIES_FILE = path.join(ROOT, 'logs', 'gc-session.json');
const TOKEN_PAGE   = 'https://gestaoclick.com/integracao_api/configuracoes/gerar_token';

if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

// ── Credenciais ───────────────────────────────────────────────────────────────
function loadEnv() {
  const envPath = path.join(ROOT, '.env.gc');
  if (!fs.existsSync(envPath)) throw new Error('.env.gc não encontrado.');
  const env = {};
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  });
  if (!env.GC_EMAIL || !env.GC_PASSWORD)
    throw new Error('GC_EMAIL e/ou GC_PASSWORD não definidos em .env.gc');
  return env;
}

// ── Atualiza tokens em update-prices.js ───────────────────────────────────────
function patchUpdateScript(accessToken, secretToken) {
  const scriptPath = path.join(__dirname, 'update-prices.js');
  let src = fs.readFileSync(scriptPath, 'utf8');
  src = src
    .replace(/const GC_TOKEN\s*=\s*'[^']*'/, `const GC_TOKEN  = '${accessToken}'`)
    .replace(/const GC_SECRET\s*=\s*'[^']*'/, `const GC_SECRET = '${secretToken}'`);
  fs.writeFileSync(scriptPath, src);
  console.log('✅ update-prices.js atualizado com novos tokens');
}

// ── Extrai tokens da página ───────────────────────────────────────────────────
async function extractTokens(page) {
  await page.waitForTimeout(2000);

  const tokens = await page.evaluate(() => {
    const found = new Set();
    // Inputs
    document.querySelectorAll('input').forEach(el => {
      const v = (el.value || '').trim();
      if (v.length === 40 && /^[a-f0-9]+$/i.test(v)) found.add(v);
    });
    // Qualquer elemento com texto hexadecimal de 40 chars
    document.querySelectorAll('*').forEach(el => {
      const v = (el.textContent || '').trim();
      if (v.length === 40 && /^[a-f0-9]+$/i.test(v)) found.add(v);
    });
    return [...found];
  });

  return tokens.length >= 2
    ? { accessToken: tokens[0], secretToken: tokens[1] }
    : null;
}

// ── Tenta usar cookies salvos ─────────────────────────────────────────────────
async function tryWithSavedSession(browser) {
  if (!fs.existsSync(COOKIES_FILE)) return null;

  console.log('🍪 Tentando sessão salva...');
  const context = await browser.newContext();
  const cookies = JSON.parse(fs.readFileSync(COOKIES_FILE, 'utf8'));
  await context.addCookies(cookies);

  const page = await context.newPage();
  await page.goto(TOKEN_PAGE, { waitUntil: 'networkidle', timeout: 20000 });

  // Verifica se foi redirecionado para login (sessão expirada)
  if (page.url().includes('/login') || page.url().includes('/sistema/acessar')) {
    console.log('  Sessão expirada, fazendo login novamente...');
    await context.close();
    return null;
  }

  const result = await extractTokens(page);
  await context.close();
  return result;
}

// ── Login com janela visível (para resolver CAPTCHA se aparecer) ──────────────
async function loginWithVisibleBrowser(browser, env) {
  console.log('\n🖥️  Abrindo janela do browser para login...');
  console.log('   Se aparecer CAPTCHA, resolva manualmente. O restante é automático.\n');

  // Usa janela visível para contornar detecção de headless
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();

  await page.goto('https://gestaoclick.com/login', { waitUntil: 'networkidle', timeout: 30000 });

  // Preenche credenciais
  await page.fill('#email, input[name="data.Usuario.email"]', env.GC_EMAIL);
  await page.fill('#senha, input[name="data.Usuario.senha"]', env.GC_PASSWORD);

  // Clica em Acessar
  await page.click('button[type="submit"], a.btn-primary, .btn-acessar, button:has-text("Acessar")');

  // Aguarda: ou redireciona (login ok) ou CAPTCHA aparece
  console.log('   Aguardando login (máx 90s para resolver CAPTCHA se necessário)...');

  await page.waitForURL(
    url => !url.toString().includes('/login'),
    { timeout: 90000 }
  );

  console.log('✅ Login ok — URL:', page.url());

  // Salva cookies para próximas execuções
  const cookies = await context.cookies();
  fs.writeFileSync(COOKIES_FILE, JSON.stringify(cookies, null, 2));
  console.log('🍪 Sessão salva em logs/gc-session.json');

  // Vai para página de tokens
  await page.goto(TOKEN_PAGE, { waitUntil: 'networkidle', timeout: 20000 });
  const result = await extractTokens(page);
  await context.close();
  return result;
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  const env = loadEnv();

  // Tenta headless primeiro (com sessão salva)
  let browser = await chromium.launch({ headless: true });
  let result = await tryWithSavedSession(browser);
  await browser.close();

  // Se sessão expirou ou não existe, abre visível para login
  if (!result) {
    browser = await chromium.launch({ headless: false, slowMo: 50 });
    result = await loginWithVisibleBrowser(browser, env);
    await browser.close();
  }

  if (!result || !result.accessToken || !result.secretToken) {
    await chromium.launch({ headless: true }).then(async b => {
      const ctx = await b.newContext();
      const pg  = await ctx.newPage();
      await pg.goto(TOKEN_PAGE, { timeout: 10000 }).catch(() => {});
      await pg.screenshot({ path: path.join(LOGS_DIR, 'gc-token-page.png'), fullPage: true });
      await b.close();
    }).catch(() => {});
    throw new Error('Não foi possível extrair os tokens. Ver logs/gc-token-page.png');
  }

  console.log(`\n✅ Tokens extraídos:
  Access: ${result.accessToken.slice(0, 8)}...
  Secret: ${result.secretToken.slice(0, 8)}...`);

  patchUpdateScript(result.accessToken, result.secretToken);

  // Output JSON para update-prices.js capturar
  console.log(JSON.stringify(result));
})();
