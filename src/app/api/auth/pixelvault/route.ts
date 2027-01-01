import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Only publishable keys: they can upload images from this site and nothing else,
// so the browser may have them. A secret key (pv_live_) must never end up here.
const PUBLISHABLE_KEY = /^pv_pub_[A-Za-z0-9_-]{16,128}$/;

/** Saves the key of the PixelVault account the user connected in the editor. */
export async function PUT(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (typeof body?.key !== "string" || !PUBLISHABLE_KEY.test(body.key)) {
    return NextResponse.json({ error: "key must be a PixelVault publishable key (pv_pub_...)" }, { status: 400 });
  }
  await prisma.user.update({ where: { id: user.id }, data: { pixelvaultKey: body.key } });
  return NextResponse.json({ connected: true });
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  await prisma.user.update({ where: { id: user.id }, data: { pixelvaultKey: null } });
  return NextResponse.json({ connected: false });
}
