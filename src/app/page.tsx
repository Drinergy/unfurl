import { UnfurlWorkspace } from "@/components/UnfurlWorkspace";
import { createAnalyzeToken } from "@/lib/request-token";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawUrl = Array.isArray(params.url) ? params.url[0] : params.url;
  const analyzeToken = createAnalyzeToken();
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

  return (
    <UnfurlWorkspace
      initialUrlParam={rawUrl}
      analyzeToken={analyzeToken}
      turnstileSiteKey={turnstileSiteKey}
    />
  );
}
