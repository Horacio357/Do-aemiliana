import { NextResponse } from "next/server";
import {
  getAdminCookieConfig,
  getCookieName,
  isAdminAuthenticated,
  verifyPassword,
} from "@/lib/auth";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    if (!body.password || !verifyPassword(body.password)) {
      return NextResponse.json(
        { error: "Contraseña incorrecta" },
        { status: 401 }
      );
    }
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(getAdminCookieConfig());
    return response;
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(getCookieName());
  return response;
}
