import { NextResponse } from "next/server";
import { sbAdmin, supabaseConfigured, ownerId } from "@/lib/supabase";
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

export async function POST(req: Request) {
  try {
    if (!supabaseConfigured || !ownerId()) {
      return NextResponse.json(
        { error: "Supabase is not configured on this deployment — the picture needs storage." },
        { status: 400 },
      );
    }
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

    const uid = ownerId()!;
    const ext = TYPES[mime];
    const path = `${uid}/avatar.${ext}`;

    // Overwrite: fixed path means no orphan files and one cache-busted URL.
    const up = await sbAdmin().storage.from("avatars").upload(path, bytes, {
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
    const pub = sbAdmin().storage.from("avatars").getPublicUrl(path);
    const url = `${pub.data.publicUrl}?v=${Date.now()}`;

    const save = await sbAdmin()
      .from("profiles")
      .update({ avatar_url: url })
      .eq("id", uid);
    if (save.error) {
      return NextResponse.json(
        { error: `profile update failed: ${save.error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, avatar_url: url, state: await stateSnapshot() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    if (!supabaseConfigured || !ownerId()) {
      return NextResponse.json({ error: "no supabase" }, { status: 400 });
    }
    const uid = ownerId()!;
    // remove whatever extension is present
    await sbAdmin().storage.from("avatars").remove([`${uid}/avatar.jpg`, `${uid}/avatar.png`, `${uid}/avatar.webp`, `${uid}/avatar.gif`]);
    await sbAdmin().from("profiles").update({ avatar_url: "" }).eq("id", uid);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
