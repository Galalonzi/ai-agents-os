import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Basic security: block path traversal
  const path = request.nextUrl.pathname;
  const decoded = decodeURIComponent(path).replace(/\\/g, "/");
  if (decoded.split("/").some((segment) => segment === "..")) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
