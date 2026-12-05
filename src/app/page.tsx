import { UnfurlWorkspace } from "@/components/UnfurlWorkspace";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawUrl = Array.isArray(params.url) ? params.url[0] : params.url;

  return <UnfurlWorkspace initialUrlParam={rawUrl} />;
}
