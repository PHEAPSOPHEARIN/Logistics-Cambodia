"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
      <p>Something went wrong.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
