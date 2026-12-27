import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { stateSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 4.5 * 1024 * 1024; // bucket allows 5MB; leave headroom
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Avatar upload. Uses the caller's SESSION (not the service role), so the
 * storage RLS policies from 0003 actually govern the write: a user can only
 * write into avatars/<their-own-uid>/.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const body = await req.json();
    const dataUrl = String(body.dataUrl || "");
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: "send an image as a data URL (image/jpeg;base64,...)" }, { status: 400 });
    }
    const mime = match[1].toLowerCase();
    if (!TYPES[mime]) {
      return NextResponse.json({ error: `unsupported image type: ${mime}` }, { status: 400 });
    }
    const bytes = Buffer.from(match[2], "base64");
    if (!bytes.length) return NextResponse.json({ error: "empty image" }, { status: 400 });
    if (bytes.length > MAX_BYTES) {
      return NextResponse.json(
        { error: `image is ${(bytes.length / 1024 / 1024).toFixed(1)}MB — keep it under 4.5MB` },
        { status: 400 },
      );
    }

    const ext = TYPES[mime];
    const path = `${ctx.uid}/avatar.${ext}`;

    // Overwrite: fixed path means no orphan files and one cache-busted URL.
    const up = await ctx.sb.storage.from("avatars").upload(path, bytes, {
      contentType: mime,
      upsert: true,
    });
    if (up.error) {
      const hint = /bucket/i.test(up.error.message)
        ? " Run supabase/migrations/0003_avatars.sql in the Supabase SQL editor once - it creates the 'avatars' bucket and its RLS policies."
        : "";
      return NextResponse.json(
        { error: `storage upload failed: ${up.error.message}${hint}` },
        { status: 500 },
      );
    }
    const pub = ctx.sb.storage.from("avatars").getPublicUrl(path);
    const url = `${pub.data.publicUrl}?v=${Date.now()}`;

    const save = await ctx.sb.from("profiles").update({ avatar_url: url }).eq("id", ctx.uid);
    if (save.error) {
      return NextResponse.json(
        { error: `profile update failed: ${save.error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, avatar_url: url, state: await stateSnapshot(ctx) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    // remove whatever extension is present (own folder only — RLS enforces too)
    await ctx.sb.storage.from("avatars").remove([
      `${ctx.uid}/avatar.jpg`, `${ctx.uid}/avatar.png`, `${ctx.uid}/avatar.webp`, `${ctx.uid}/avatar.gif`,
    ]);
    await ctx.sb.from("profiles").update({ avatar_url: "" }).eq("id", ctx.uid);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
