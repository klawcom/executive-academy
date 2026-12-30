const encoder = new TextEncoder();

function getTicketSecret(): string {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"] || process.env["LOVABLE_API_KEY"];
  if (!secret) throw new Error("Missing server signing secret");
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function signPayload(payloadB64: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getTicketSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

export async function createEbookTicket(params: {
  userId: string;
  productId: string;
  action: "read" | "download";
  ttlSeconds?: number;
}): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? 120);
  const payloadB64 = toBase64Url(
    encoder.encode(JSON.stringify({ u: params.userId, p: params.productId, a: params.action, exp })),
  );
  const sig = await signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export async function verifyEbookTicket(
  ticket: string,
  expectedProductId: string,
  expectedAction: "read" | "download",
): Promise<string | null> {
  const parts = ticket.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = await signPayload(payloadB64);
  if (sig.length !== expectedSig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  if (diff !== 0) return null;

  const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as {
    u?: string;
    p?: string;
    a?: string;
    exp?: number;
  };
  if (!parsed.u || parsed.p !== expectedProductId || parsed.a !== expectedAction) return null;
  if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
  return parsed.u;
}
