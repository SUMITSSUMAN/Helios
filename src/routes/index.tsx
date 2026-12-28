import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [App, setApp] = useState<ComponentType | null>(null);

  useEffect(() => {
    let live = true;
    void import("@/components/solar/app").then((mod) => {
      if (live) setApp(() => mod.SolarApp);
    });
    return () => {
      live = false;
    };
  }, []);

  if (!App) return <Boot />;
  return <App />;
}

function Boot() {
  return (
    <main className="grid h-dvh place-items-center bg-bg text-fg">
      <div className="text-center">
        <p className="font-display text-5xl leading-none">Helios</p>
        <p className="mt-3 text-sm text-muted">Charting the solar system</p>
      </div>
    </main>
  );
}
