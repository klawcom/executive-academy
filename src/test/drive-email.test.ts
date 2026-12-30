import { describe, expect, it } from "vitest";

import { renderBrandedEmailHtml } from "../lib/email.server";
import { extractDriveFileId } from "../lib/google-drive.server";

describe("extractDriveFileId", () => {
  it("extracts file ID from standard Google Drive share URLs and raw IDs", () => {
    expect(extractDriveFileId("1AbCDefGhIjKlMnOpQrStUvWxYz123456")).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz123456");
    expect(extractDriveFileId("https://drive.google.com/file/d/1AbCDefGhIjKlMnOpQrStUvWxYz123456/view?usp=sharing")).toBe(
      "1AbCDefGhIjKlMnOpQrStUvWxYz123456",
    );
    expect(extractDriveFileId("https://drive.google.com/open?id=1AbCDefGhIjKlMnOpQrStUvWxYz123456")).toBe(
      "1AbCDefGhIjKlMnOpQrStUvWxYz123456",
    );
    expect(extractDriveFileId("invalid")).toBeNull();
  });
});

describe("renderBrandedEmailHtml", () => {
  it("includes official branding, escapes HTML, and renders CTA", () => {
    const html = renderBrandedEmailHtml({
      title: "Pedido <EA-001>",
      bodyLines: ["Linha 1"],
      ctaLabel: "Acessar",
      ctaUrl: "https://academy.example.com/conta",
    });
    expect(html).toContain("EXECUTIVE ACADEMY");
    expect(html).toContain("Capacitação Executiva.");
    expect(html).toContain("Pedido &lt;EA-001&gt;");
    expect(html).toContain("https://academy.example.com/conta");
  });
});
