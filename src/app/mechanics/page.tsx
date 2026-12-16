import { redirect } from "next/navigation";

export default function MechanicsPage() {
  redirect("/database?tab=guides#mechanics");
}
