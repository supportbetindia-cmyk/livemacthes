"use client";

import { useEffect, useRef, useState } from "react";

export type LoadMoreLabels = { loadMore: string; loading: string; loadError: string };

// End of a long list: loads the next part when the reader gets near it. It's a real link to that part (`href`), so
// it also works without JavaScript and for crawlers. `load` adds the next part, or throws.
export function LoadMore({ href, load, labels }: { href: string; load: () => Promise<void>; labels: LoadMoreLabels }) {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const link = useRef<HTMLAnchorElement>(null);

  async function run() {
    if (status === "loading") return;
    setStatus("loading");
    try {
      await load();
      setStatus("idle");
    } catch {
      setStatus("error"); // no automatic retry: the reader presses the button
    }
  }

  // A new observer per render: it reports straight away if the button is still in range after a short page.
  useEffect(() => {
    if (!link.current || status !== "idle") return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && run(), { rootMargin: "600px" });
    observer.observe(link.current);
    return () => observer.disconnect();
  });

  return (
    <div className="flex flex-col items-center gap-3" aria-live="polite">
      {status === "error" && <p className="text-sm text-muted">{labels.loadError}</p>}
      <a
        ref={link}
        href={href}
        className="chip"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
          e.preventDefault();
          run();
        }}
      >
        {status === "loading" ? labels.loading : labels.loadMore}
      </a>
    </div>
  );
}

export async function fetchPage<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
