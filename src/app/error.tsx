"use client";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { STUDIO } from "@/data/studio";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="wrap flex min-h-[80svh] flex-col justify-center pt-24"><h1 className="display display-lg">That did not load.</h1><p className="mt-6 max-w-md text-lg text-silver">Try once more. If you were booking, you can also call {STUDIO.phone}.</p><div className="mt-9 flex flex-wrap gap-3"><Button main onClick={reset}>Try again</Button><ButtonLink href="/">Back to the start</ButtonLink></div></div>;
}
