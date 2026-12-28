import { useEffect, useMemo, useRef, useState } from "react";
import { BODIES, SPEEDS, type BodyId, type SpeedId, type ViewMode } from "./data";
import { Hud } from "./hud";
import { SolarScene } from "./scene";
import { createPlanetTextures } from "./textures";

const ORDER = BODIES.map((body) => body.id);

export function SolarApp() {
  const textures = useMemo(() => createPlanetTextures(), []);
  const [view, setView] = useState<ViewMode>("orrery");
  const [selected, setSelected] = useState<BodyId | null>(null);
  const [paused, setPaused] = useState(false);
  const [speedId, setSpeedId] = useState<SpeedId>("10");
  const [showLabels, setShowLabels] = useState(true);
  const [days, setDays] = useState(0);
  const [reduce, setReduce] = useState(false);
  const epoch = useRef(Date.now());
  const daysRef = useRef(0);
  const pausedRef = useRef(false);
  const speedRef = useRef(20);

  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    speedRef.current = SPEEDS.find((item) => item.id === speedId)?.daysPerSec ?? 20;
  }, [speedId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.code === "Space") {
        event.preventDefault();
        setPaused((value) => !value);
      } else if (event.code === "Escape") {
        setSelected(null);
      } else if (event.code === "KeyL") {
        setShowLabels((value) => !value);
      } else if (event.code === "KeyV") {
        setView((value) => (value === "orrery" ? "scale" : "orrery"));
      } else if (event.code === "ArrowRight" || event.code === "ArrowDown") {
        event.preventDefault();
        setSelected((current) => ORDER[(ORDER.indexOf(current ?? "sun") + 1) % ORDER.length] ?? "sun");
      } else if (event.code === "ArrowLeft" || event.code === "ArrowUp") {
        event.preventDefault();
        setSelected((current) => {
          const index = ORDER.indexOf(current ?? "sun");
          return ORDER[(index - 1 + ORDER.length) % ORDER.length] ?? "sun";
        });
      } else if (event.code === "Digit0") {
        setSelected("sun");
      } else if (/^Digit[1-9]$/.test(event.code)) {
        const index = Number(event.code.slice(5));
        const id = ORDER[index];
        if (id) setSelected(id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <div className="stage absolute inset-0">
        <SolarScene
          view={view}
          selected={selected}
          showLabels={showLabels}
          textures={textures}
          daysRef={daysRef}
          speedRef={speedRef}
          pausedRef={pausedRef}
          reduce={reduce}
          onSelect={setSelected}
          onDays={setDays}
        />
      </div>
      <Hud
        view={view}
        selected={selected}
        paused={paused}
        speedId={speedId}
        showLabels={showLabels}
        epoch={epoch.current}
        days={days}
        onView={setView}
        onSelect={setSelected}
        onPaused={setPaused}
        onSpeed={setSpeedId}
        onLabels={setShowLabels}
      />
    </main>
  );
}
