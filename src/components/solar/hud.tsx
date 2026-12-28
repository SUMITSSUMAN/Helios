import { Pause, Play, Tags, X } from "lucide-react";
import type { ReactNode } from "react";
import { BODIES, SPEEDS, formatSimDate, type BodyId, type SpeedId, type ViewMode } from "./data";

type HudProps = {
  view: ViewMode;
  selected: BodyId | null;
  paused: boolean;
  speedId: SpeedId;
  showLabels: boolean;
  epoch: number;
  days: number;
  onView: (view: ViewMode) => void;
  onSelect: (id: BodyId | null) => void;
  onPaused: (paused: boolean) => void;
  onSpeed: (id: SpeedId) => void;
  onLabels: (show: boolean) => void;
};

export function Hud(props: HudProps) {
  const speed = SPEEDS.find((item) => item.id === props.speedId) ?? SPEEDS[1];
  const body = props.selected ? BODIES.find((item) => item.id === props.selected) ?? null : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-3 sm:p-5">
      <div className="vignette pointer-events-none absolute inset-0" />
      <div className="relative flex min-h-0 flex-1 gap-4">
        <aside className="pointer-events-auto hidden w-56 shrink-0 flex-col sm:flex">
          <Wordmark />
          <nav className="mt-6 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Worlds">
            {BODIES.map((item) => (
              <WorldButton
                key={item.id}
                name={item.name}
                color={item.color}
                active={props.selected === item.id}
                onClick={() => props.onSelect(props.selected === item.id ? null : item.id)}
              />
            ))}
          </nav>
          <p className="mt-4 text-xs leading-relaxed text-muted">Drag to look around. Scroll or pinch to move closer.</p>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="sm:hidden">
              <Wordmark />
            </div>
            <div className="pointer-events-auto ml-auto flex max-w-full flex-col items-end gap-2">
              <div className="text-right">
                <p className="font-display text-xl leading-none sm:text-3xl">{formatSimDate(props.epoch, props.days)}</p>
                <p className="mt-1 text-xs text-muted">{props.paused ? "Time held" : speed.hint}</p>
              </div>
              <div className="flex max-w-full flex-wrap justify-end gap-2">
                <div className="panel flex p-1" role="group" aria-label="View">
                  <Seg active={props.view === "orrery"} onClick={() => props.onView("orrery")}>
                    Orrery
                  </Seg>
                  <Seg active={props.view === "scale"} onClick={() => props.onView("scale")}>
                    True scale
                  </Seg>
                </div>
                <div className="panel flex items-center gap-1 p-1">
                  <IconButton
                    label={props.paused ? "Play time" : "Pause time"}
                    pressed={props.paused}
                    onClick={() => props.onPaused(!props.paused)}
                  >
                    {props.paused ? <Play className="size-4" /> : <Pause className="size-4" />}
                  </IconButton>
                  {SPEEDS.map((item) => (
                    <Seg key={item.id} active={props.speedId === item.id} onClick={() => props.onSpeed(item.id)}>
                      {item.label}
                    </Seg>
                  ))}
                  <IconButton
                    label={props.showLabels ? "Hide names" : "Show names"}
                    pressed={props.showLabels}
                    onClick={() => props.onLabels(!props.showLabels)}
                  >
                    <Tags className="size-4" />
                  </IconButton>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto flex flex-col items-stretch gap-3 sm:items-end">
            {body ? (
              <Dossier bodyId={body.id} view={props.view} onClose={() => props.onSelect(null)} />
            ) : (
              <IdleCard view={props.view} />
            )}
            <div className="pointer-events-auto -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:hidden" aria-label="Worlds">
              {BODIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={props.selected === item.id}
                  onClick={() => props.onSelect(props.selected === item.id ? null : item.id)}
                  className={
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm " +
                    (props.selected === item.id
                      ? "border-line bg-surface text-fg"
                      : "border-transparent bg-surface/70 text-muted")
                  }
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Wordmark() {
  return (
    <div>
      <h1 className="font-display text-4xl leading-none">Helios</h1>
      <p className="mt-1 text-sm text-muted">The solar system</p>
    </div>
  );
}

function WorldButton({
  name,
  color,
  active,
  onClick,
}: {
  name: string;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        "flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm " +
        (active ? "bg-surface text-fg" : "text-muted hover:bg-surface/80 hover:text-fg")
      }
    >
      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="flex-1">{name}</span>
    </button>
  );
}

function Seg({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        "min-h-11 rounded-lg px-3 text-sm " + (active ? "bg-surface text-fg" : "text-muted hover:text-fg")
      }
    >
      {children}
    </button>
  );
}

function IconButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={
        "grid size-11 place-items-center rounded-lg " + (pressed ? "bg-surface text-accent" : "text-fg hover:bg-surface")
      }
    >
      {children}
    </button>
  );
}

function IdleCard({ view }: { view: ViewMode }) {
  return (
    <section className="panel pointer-events-none max-w-md p-4">
      <h2 className="font-display text-2xl leading-none">{view === "orrery" ? "Eight worlds and a star" : "True diameters"}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {view === "orrery"
          ? "Orbits are tightened and planets enlarged, so Neptune still fits on the screen. Pick a world to fly in."
          : "Widths match Earth. The Sun could hold about 1.3 million Earths. This is a lineup, not the real distance."}
      </p>
    </section>
  );
}

function Dossier({ bodyId, view, onClose }: { bodyId: BodyId; view: ViewMode; onClose: () => void }) {
  const body = BODIES.find((item) => item.id === bodyId)!;
  const facts = [
    ["Diameter", body.diameter],
    ["From the Sun", body.distance],
    ["Day", body.day],
    ["Year", body.year],
    ["Moons", body.moons],
  ];
  return (
    <article className="panel pointer-events-auto w-full max-w-md p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-widest text-accent uppercase">{body.kind}</p>
          <h2 className="mt-1 font-display text-4xl leading-none">{body.name}</h2>
        </div>
        <button type="button" aria-label="Close" onClick={onClose} className="grid size-11 place-items-center rounded-lg text-muted hover:text-fg">
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{body.blurb}</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs tracking-wide text-muted uppercase">{label}</dt>
            <dd className="mt-0.5 text-sm text-fg">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted">
        {view === "orrery" ? "Shown enlarged, not to scale." : "Diameters to scale. Spacing is a lineup, not an orbit."}
        {body.id === "earth" ? " You are here." : ""}
      </p>
    </article>
  );
}
