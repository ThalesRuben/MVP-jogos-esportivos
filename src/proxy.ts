import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * Proxy (Next 16) — renova a sessão Supabase em todo request e protege
 * as rotas autenticadas. Redireciona:
 *   • visitante anônimo em rota privada → /login
 *   • usuário autenticado em /login ou /signup → /dashboard
 *
 * IMPORTANTE: o nome do arquivo é `proxy.ts` (Next 16 removeu `middleware.ts`).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            response = NextResponse.next({ request });
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Necessário chamar getUser() para que @supabase/ssr renove cookies.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthPage  = pathname === '/login' || pathname === '/signup';
  const isProtected =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/campeonatos') ||
    pathname.startsWith('/onboarding');

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Pula assets estáticos.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
