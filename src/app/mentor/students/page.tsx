import { redirect } from "next/navigation";

// Students are on the mentor's home page now; keep old links working.
export default function MentorStudentsPage() {
  redirect("/mentor");
}
