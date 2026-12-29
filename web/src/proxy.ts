import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { decideRoute } from "@/lib/auth-redirect";

export const proxy = auth((request) => {
  const decision = decideRoute(request.nextUrl.pathname, Boolean(request.auth));
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.nextUrl.origin));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/).*)"],
};
