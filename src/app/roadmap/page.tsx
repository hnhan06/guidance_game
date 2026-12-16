import { redirect } from "next/navigation";

export default function RoadmapPage() {
  redirect("/database?tab=guides");
}
