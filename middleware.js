import { NextResponse } from 'next/server';

// Función helper para decodificar JWT sin librerías externas en Next.js Edge Runtime
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    // Buffer no está disponible en Edge, se usa atob estándar
    const jsonPayload = atob(base64);
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const tokenCookie = request.cookies.get('token');
  const token = tokenCookie ? tokenCookie.value : null;

  // Rutas públicas y de autenticación
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/register');
  
  // Rutas protegidas
  const isProtectedRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/tickets');

  // 1. Si no hay token y quiere acceder a ruta protegida -> Redirigir a login
  if (!token && isProtectedRoute) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Si hay token
  if (token) {
    const userPayload = parseJwt(token);

    // Si el token es inválido o corrupto -> Borrar cookie y mandar a login
    if (!userPayload) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('token');
      return response;
    }

    // Si ya está logueado y va a login/registro -> Mandar al dashboard
    if (isAuthRoute) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Opcional: Proteger rutas específicas del administrador
    if (pathname.startsWith('/dashboard/users') && userPayload.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

// Configuración de rutas que procesará el Middleware
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/tickets/:path*',
    '/login',
    '/register'
  ]
};
