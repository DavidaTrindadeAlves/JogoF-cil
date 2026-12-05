export function getSafeReturnPath(search: string) {
  const candidate = new URLSearchParams(search).get("next");
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) return "/app";
  try {
    const url = new URL(candidate, window.location.origin);
    const decodedPath = decodeURIComponent(url.pathname);
    if (url.origin !== window.location.origin || decodedPath.startsWith("//") || decodedPath.includes("\\")) return "/app";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/app";
  }
}
