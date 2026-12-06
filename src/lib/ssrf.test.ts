import { describe, expect, it } from "vitest";
import {
  assertSafePublicUrl,
  isBlockedIp,
  isSafeHttpUrl,
  normalizePublicUrl,
  safeFetch,
  UnsafeUrlError,
} from "./ssrf";

describe("SSRF URL & IP validation", () => {
  it("normalizes bare domains to https and rejects non-http schemes", () => {
    expect(normalizePublicUrl("stripe.com").toString()).toBe("https://stripe.com/");
    expect(() => normalizePublicUrl("file:///etc/passwd")).toThrow(UnsafeUrlError);
    expect(() => normalizePublicUrl("javascript:alert(1)")).toThrow(UnsafeUrlError);
    expect(() => normalizePublicUrl("https://user:pass@example.com")).toThrow(UnsafeUrlError);
    expect(() => normalizePublicUrl("http://localhost:3000")).toThrow(UnsafeUrlError);
    expect(() => normalizePublicUrl("http://api.local")).toThrow(UnsafeUrlError);
  });

  it("blocks private, loopback, link-local, metadata, CGNAT, and mapped IPv6 ranges", () => {
    const blocked = [
      "127.0.0.1",
      "10.0.0.1",
      "172.16.5.10",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "::1",
      "::",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::ffff:7f00:1",
      "0:0:0:0:0:ffff:127.0.0.1",
      "0000:0000:0000:0000:0000:ffff:7f00:0001",
      "::127.0.0.1",
      "64:ff9b::127.0.0.1",
    ];

    for (const ip of blocked) {
      expect(isBlockedIp(ip), `expected ${ip} to be blocked`).toBe(true);
    }

    const allowed = ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946"];
    for (const ip of allowed) {
      expect(isBlockedIp(ip), `expected ${ip} to be allowed`).toBe(false);
    }
  });

  it("rejects hostnames that resolve to private IPs", async () => {
    const url = normalizePublicUrl("https://rebind.example.com");
    await expect(
      assertSafePublicUrl(url, async () => [{ address: "169.254.169.254", family: 4 }])
    ).rejects.toThrow(UnsafeUrlError);

    await expect(
      assertSafePublicUrl(url, async () => [{ address: "93.184.216.34", family: 4 }])
    ).resolves.toBeUndefined();
  });

  it("re-validates redirect hops and blocks redirects to private IPs", async () => {
    const mockLookup = async (host: string) => {
      if (host === "evil.example.com") return [{ address: "93.184.216.34", family: 4 }];
      return [{ address: "127.0.0.1", family: 4 }];
    };

    const mockFetch: typeof fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data/" },
      });

    await expect(
      safeFetch("https://evil.example.com", { lookupFn: mockLookup, fetchFn: mockFetch })
    ).rejects.toThrow(UnsafeUrlError);
  });

  it("validates UI href/src URLs safely", () => {
    expect(isSafeHttpUrl("https://example.com/og.png")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });
});
