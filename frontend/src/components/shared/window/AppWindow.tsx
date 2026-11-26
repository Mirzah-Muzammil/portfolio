import Link from "next/link";
import { WindowTitlebar } from "./WindowControls";

type Props = {
  label: string;
  title?: string;
  status?: string;
  detail?: string;
  parent?: string;
  children: React.ReactNode;
};

export function AppWindow({
  label,
  title = label,
  status,
  detail,
  parent = "/",
  children,
}: Props) {
  return (
    <section
      className={`app-window ${detail ? "detail-window" : ""}`}
      aria-label={detail || label}
    >
      <WindowTitlebar title={detail || title} parent={parent} />
      <nav className="path" aria-label="Window path">
        <Link href="/">Desktop</Link>
        <b>/</b>
        {detail ? (
          <>
            <Link href={parent}>{label}</Link>
            <b>/</b>
            <span>{detail}</span>
          </>
        ) : (
          <span>{label}</span>
        )}
      </nav>
      <div className="window-body" tabIndex={0}>
        {children}
      </div>
      <footer className="window-status">
        <span>{label}</span>
        <span>{status}</span>
      </footer>
    </section>
  );
}
