import { AppWindow } from "@/components/shared/window/AppWindow";
import type { getVisitorLetter } from "@/lib/api/visitor-letter";

export function VisitorNote({
  letter,
}: {
  letter: ReturnType<typeof getVisitorLetter>;
}) {
  return (
    <AppWindow label="LETTER.TXT" status="Read only">
      <article className="visitor-letter">
        <h1>{letter.greeting}</h1>
        {letter.paragraphs.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <footer>
          {letter.closing}
          <br />
          <strong>{letter.signature}</strong>
        </footer>
      </article>
    </AppWindow>
  );
}
