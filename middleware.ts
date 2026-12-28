import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/", "/accesso"];
const PUBLIC_PREFIXES = ["/api/", "/_next/", "/favicon.ico"];

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Basic security: block path traversal
  let decoded = path;
  while (true) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  const normalized = decoded.replace(/\\/g, "/");
  if (normalized.split("/").some((segment) => segment === ".." || segment.toLowerCase() === "%2e%2e")) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Minimal session gate: protected app routes require os_session cookie.
  const isPublic =
    PUBLIC_PATHS.includes(path) ||
    PUBLIC_PREFIXES.some((p) => path.startsWith(p));
  if (!isPublic) {
    const session = request.cookies.get("os_session")?.value;
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/accesso";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};