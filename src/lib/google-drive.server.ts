const DRIVE_BASE = "https://connector-gateway.lovable.dev/google_drive/drive/v3";

export function extractDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{10,100}$/.test(trimmed)) return trimmed;
  const match =
    /\/file\/d\/([A-Za-z0-9_-]{10,100})/.exec(trimmed) ||
    /[?&]id=([A-Za-z0-9_-]{10,100})/.exec(trimmed);
  return match?.[1] ?? null;
}

export interface DrivePdfMetadata {
  fileId: string;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  validatedAt: string | null;
  validationError: string | null;
}

function getDriveAuthHeaders(rangeHeader?: string | null): Record<string, string> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  const connKey = process.env["GOOGLE_DRIVE_API_KEY"];
  if (!apiKey || !connKey) {
    throw new Error("DRIVE_NOT_CONFIGURED");
  }
  return {
    Authorization: `Bearer ${apiKey}`,
    "X-Connection-Api-Key": connKey,
    ...(rangeHeader ? { Range: rangeHeader } : {}),
  };
}

export async function validateDrivePdf(fileId: string): Promise<DrivePdfMetadata> {
  let headers: Record<string, string>;
  try {
    headers = getDriveAuthHeaders();
  } catch {
    return {
      fileId,
      fileName: null,
      mimeType: null,
      sizeBytes: null,
      validatedAt: null,
      validationError: "Conector Google Drive (LOVABLE_API_KEY / GOOGLE_DRIVE_API_KEY) ainda não configurado no servidor.",
    };
  }

  const res = await fetch(
    `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size`,
    { headers },
  );

  if (!res.ok) {
    return {
      fileId,
      fileName: null,
      mimeType: null,
      sizeBytes: null,
      validatedAt: null,
      validationError: `Erro ${res.status} ao consultar o arquivo no Google Drive.`,
    };
  }

  const meta = (await res.json()) as { name?: string; mimeType?: string; size?: string };
  if (meta.mimeType !== "application/pdf") {
    return {
      fileId,
      fileName: meta.name ?? null,
      mimeType: meta.mimeType ?? null,
      sizeBytes: meta.size ? Number(meta.size) : null,
      validatedAt: null,
      validationError: `O arquivo não é um PDF (${meta.mimeType ?? "desconhecido"}).`,
    };
  }

  return {
    fileId,
    fileName: meta.name ?? null,
    mimeType: meta.mimeType ?? null,
    sizeBytes: meta.size ? Number(meta.size) : null,
    validatedAt: new Date().toISOString(),
    validationError: null,
  };
}

export async function fetchDriveFileStream(fileId: string, rangeHeader: string | null): Promise<Response> {
  const headers = getDriveAuthHeaders(rangeHeader);
  return fetch(`${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?alt=media`, { headers });
}
