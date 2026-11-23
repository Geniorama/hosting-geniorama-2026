import { NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  findAccountByDomain,
  primaryServer,
  secondaryServer,
  suspendCpanelAccount,
} from "@/lib/whm";

const DEFAULT_REASON = "Periodo vencido sin renovar";

function constantTimeEquals(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

/**
 * Suspends a cPanel account on one of the WHM resellers, looked up by domain.
 * Does NOT touch the order (no `suspended_at`) — it only acts on WHM.
 *
 * Dry run unless `apply: true`: it only reports the account it would suspend.
 * Reverse it from WHM (Unsuspend) or `unsuspendacct`.
 *
 * POST /api/admin/suspend-account  (Authorization: Bearer <RESCUE_SECRET>)
 * Body: { domain, server?: "secondary" (default) | "primary", reason?, apply? }
 */
export async function POST(req: Request) {
  const expected = process.env.RESCUE_SECRET;
  if (!expected) {
    console.error("[admin:suspend-account] RESCUE_SECRET not configured");
    return new NextResponse("Not configured", { status: 503 });
  }
  const auth = req.headers.get("authorization") ?? "";
  const presented = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : "";
  if (!presented || !constantTimeEquals(presented, expected)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    domain?: string;
    server?: string;
    reason?: string;
    apply?: boolean;
  } | null;
  const domain = body?.domain?.trim().toLowerCase();
  if (!domain) return NextResponse.json({ error: "domain es obligatorio" }, { status: 400 });

  const which = body?.server === "primary" ? "primary" : "secondary";
  const server = which === "primary" ? primaryServer() : secondaryServer();
  if (!server) {
    return NextResponse.json(
      { error: "El reseller secundario no está configurado (WHM2_API_URL/USER/TOKEN)" },
      { status: 503 },
    );
  }

  const found = await findAccountByDomain(server, domain);
  if (!found.ok) return NextResponse.json({ error: found.error }, { status: 404 });

  const reason = body?.reason?.trim() || DEFAULT_REASON;
  const account = {
    server: server.key,
    user: found.user,
    domain: found.domain,
    plan: found.plan,
    email: found.email,
    alreadySuspended: found.suspended,
  };

  if (found.suspended) {
    return NextResponse.json({ ok: true, applied: false, note: "Ya estaba suspendida", account });
  }
  if (body?.apply !== true) {
    return NextResponse.json({
      ok: true,
      applied: false,
      note: "Simulacro: reenvía con apply:true para suspender",
      reason,
      account,
    });
  }

  const result = await suspendCpanelAccount(server, found.user, reason);
  console.log("[admin:suspend-account]", { server: server.key, user: found.user, ok: result.ok });
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error, account }, { status: 502 });
  return NextResponse.json({ ok: true, applied: true, reason, account });
}
