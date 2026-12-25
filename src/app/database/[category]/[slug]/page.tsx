import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getEncyclopediaByCategory,
  resolveDatabaseRouteEntry,
} from "@/database/catalog";
import { EncyclopediaDetailView } from "@/frontend/components/database/EncyclopediaDetailView";

type RouteParams = Promise<{ category: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const entry = resolveDatabaseRouteEntry(category, slug);
  if (!entry) {
    return { title: "Không tìm thấy mục Bách khoa | Sword x Staff Wiki" };
  }
  return {
    title: `${entry.nameVi} (${entry.nameEn}) | Sword x Staff Wiki`,
    description: entry.summaryVi,
  };
}

export default async function DatabaseItemDetailPage({
  params,
}: {
  params: RouteParams;
}) {
  const { category, slug } = await params;
  const entry = resolveDatabaseRouteEntry(category, slug);
  if (!entry) {
    notFound();
  }

  const related = getEncyclopediaByCategory(entry.category)
    .filter((item) => item.slug !== entry.slug)
    .slice(0, 6);

  return <EncyclopediaDetailView entry={entry} related={related} />;
}
