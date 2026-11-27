import { MonitorControls } from "./MonitorControls";

import { Glass } from "./Glass";

export function MonitorFrame({
  children,
  projectPaths,
}: {
  children: React.ReactNode;
  projectPaths: string[];
}) {
  return (
    <div className="monitor">
      <main className="screen" aria-label="Portfolio desktop">
        <div className="screen-content">{children}</div>
        <Glass />
        <div className="blackout" aria-hidden="true">
          <span>Press any key or the power button</span>
        </div>
      </main>
      <div className="room-light" aria-hidden="true" />
      <div className="bezel" aria-hidden="true" />
      <MonitorControls projectPaths={projectPaths} />
    </div>
  );
}
