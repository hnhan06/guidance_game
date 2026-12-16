import { redirect } from "next/navigation";

export default function FaqLegacyRedirectPage() {
  redirect("/qa?tab=faq");
}
