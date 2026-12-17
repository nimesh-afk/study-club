import { redirect } from "next/navigation";

// Progress is on the student's home page now; keep old links working.
export default function StudentProgressPage() {
  redirect("/student");
}
