import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from '@supabase/ssr';

// Função auxiliar para garantir uso do domínio correto em redirecionamentos
function getSafeRedirectUrl(requestUrl: string, path: string): URL {
  try {
    // SEMPRE usar a URL da requisição atual para evitar redirect entre ambientes
    return new URL(path, requestUrl);
  } catch (error) {
    console.error("[MIDDLEWARE_ERROR] Erro ao criar URL segura:", error);
    return new URL(path, requestUrl);
  }
}

// Configuração de origens permitidas
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://localhost:3000', 
  'https://localhost:3001', 
  'https://wefixdashboard.vercel.app',
  'https://dashboard.lojapersonalprime.com',
  'http://dashboard.lojapersonalprime.com',
];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Ignorar completamente arquivos estáticos e favicon
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/assets/') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/favicon') ||
    pathname.endsWith('.ico') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.jpg') ||
    pathname.endsWith('.jpeg') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.gif') ||
    pathname.endsWith('.webp') ||
    pathname.endsWith('.woff') ||
    pathname.endsWith('.woff2') ||
    pathname.endsWith('.ttf') ||
    pathname.endsWith('.eot') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.map')
  ) {
    return NextResponse.next();
  }
  
  const origin = request.headers.get('origin') || '';
  const isSocketRoute = pathname.startsWith('/api/socket');
  const isDashboardApiRoute = pathname.startsWith('/api/dashboard');
  const isApiRoute = pathname.startsWith('/api/');

  // Para TODAS as rotas de API, apenas passar adiante com CORS
  if (isApiRoute) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With',
      'Access-Control-Allow-Credentials': 'true',
    };

    if (request.method === 'OPTIONS') {
      return NextResponse.json({}, { headers: corsHeaders });
    }

    const response = NextResponse.next();
    Object.entries(corsHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }

  // Se for rota de socket ou a origem está na lista de permitidos
  if (isSocketRoute || allowedOrigins.includes(origin)) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With',
      'Access-Control-Allow-Credentials': 'true',
    };

    if (request.method === 'OPTIONS') {
      return NextResponse.json({}, { headers: corsHeaders });
    }

    if (isSocketRoute) {
      console.log(`[Socket] Requisição recebida: ${request.method} ${request.nextUrl.pathname}`);
    }

    const response = NextResponse.next();
    Object.entries(corsHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }

  // Rotas específicas para o magic link e autenticação via email
  const isVerifyRoute = pathname.startsWith("/auth/verify");
  const isVerifyRequestRoute = pathname.startsWith("/auth/verify-request");
  const isTestLoginRoute = pathname === "/auth/test-login";
  const isAuthRoute = pathname.startsWith("/auth");
  
  // Evitar autenticação para rotas específicas de verificação por email e test-login
  if (isVerifyRoute || isVerifyRequestRoute || isTestLoginRoute) {
    return NextResponse.next();
  }

  // Interceptar requisições para a imagem de avatar padrão não encontrada
  if (pathname === '/images/default-avatar.png') {
    return NextResponse.redirect(getSafeRedirectUrl(request.url, '/images/default-avatar.svg'));
  }

  // Verificar autenticação Supabase
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
        },
      },
    }
  );

  let user = null;
  
  try {
    const { data: { user: authUser }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('[Middleware] Erro ao buscar usuário:', error.message);
      // Se o erro for de refresh token, limpar sessão e tratar como não autenticado
      if (error.message?.includes('refresh_token') || error.message?.includes('Refresh Token')) {
        user = null;
      } else {
        user = authUser;
      }
    } else {
      user = authUser;
    }
  } catch (error) {
    console.error('[Middleware] Erro inesperado ao buscar usuário:', error);
    user = null;
  }

  // Se está autenticado e está em /auth, redirecionar para dashboard
  if (user && isAuthRoute) {
    return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard/vendas"));
  }

  // Se não está autenticado e está tentando acessar área protegida
  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isGraficosRoute = pathname.startsWith("/graficos");
  const isAdminRoute = pathname.startsWith("/admin");
  
  if (!user && (isDashboardRoute || isGraficosRoute || isAdminRoute)) {
    return NextResponse.redirect(getSafeRedirectUrl(request.url, "/auth"));
  }

  // Se está autenticado e NÃO está em rota de auth, verificar role
  if (user && !isAuthRoute && (isDashboardRoute || isGraficosRoute || isAdminRoute || pathname === "/")) {
    try {
      // Buscar role do usuário na tabela users
      const { data: userData, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

      // Se der erro ao buscar role, assumir role 'user' e permitir acesso
      const userRole = error ? 'user' : (userData?.role || 'user');
      
      if (error) {
        console.error('[Middleware] Erro ao buscar role, usando role padrão "user":', error);
      }

      // Redirecionar raiz para dashboard apropriado
      if (pathname === "/") {
        if (userRole === 'vendedor') {
          return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard-vendedores"));
        }
        return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard/vendas"));
      }

      // PERMITIR ACESSO DIRETO A /dashboard E /graficos SEM REDIRECIONAMENTO
      // Essas rotas são páginas limpas para integração com Gestão Click
      if (pathname === "/dashboard" || pathname === "/dashboard/") {
        // Permitir acesso direto sem redirecionamento
        return NextResponse.next();
      }

      // PERMITIR ACESSO DIRETO A /graficos SEM REDIRECIONAMENTO
      if (pathname === "/graficos" || pathname === "/graficos/") {
        // Permitir acesso direto sem redirecionamento
        return NextResponse.next();
      }

      // Proteção de rotas admin
      if (isAdminRoute && userRole !== 'admin') {
        if (userRole === 'vendedor') {
          return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard-vendedores"));
        }
        return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard/vendas"));
      }

      // Vendedores podem acessar suas rotas específicas
      // Mas permitir acesso a /graficos e /dashboard (rotas limpas)
      if (userRole === 'vendedor' && 
          !pathname.startsWith('/dashboard-vendedores') && 
          !pathname.startsWith('/dashboard') &&
          !pathname.startsWith('/graficos') &&
          !pathname.startsWith('/api')) {
        return NextResponse.redirect(getSafeRedirectUrl(request.url, "/dashboard-vendedores"));
      }

    } catch (error) {
      console.error('[Middleware] Erro inesperado ao verificar role:', error);
      // Em caso de erro inesperado, permitir acesso
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth/callback|api/auth|api/gestao-click|_next/static|_next/image|_next/webpack-hmr|favicon\\.ico|favicon-16x16\\.png|favicon-32x32\\.png|apple-touch-icon\\.png|android-chrome-192x192\\.png|android-chrome-512x512\\.png|site\\.webmanifest|.*\\.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.svg|.*\\.gif|.*\\.webp|.*\\.woff|.*\\.woff2|.*\\.ttf|.*\\.eot|.*\\.css|.*\\.js|.*\\.map).*)",
  ],
};
