import { VisitorNote } from "@/components/letter/note/VisitorNote";
import { getVisitorLetter } from "@/lib/api/visitor-letter";

export const metadata = { title: "A letter for you" };

export default function LetterPage() {
  return <VisitorNote letter={getVisitorLetter()} />;
}
