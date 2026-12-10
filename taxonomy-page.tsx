import { Suspense } from "react";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { listTaxonomy, type TaxonomyKind } from "@/server/taxonomy";
import { TaxonomyManager } from "./taxonomy-manager";
import { AccessDenied, LoadingBlock, PageHeader } from "./ui";

const COPY: Record<TaxonomyKind, { title: string; description: string; path: string }> = {
  department: {
    title: "Departments",
    description:
      "Departments own and use applications. Renaming keeps every application link, because applications reference departments by a stable ID.",
    path: "/admin/departments",
  },
  category: {
    title: "Categories",
    description:
      "Each application has one primary category. Renaming keeps every application link, because applications reference categories by a stable ID.",
    path: "/admin/categories",
  },
};

export function TaxonomyPage({ kind }: { kind: TaxonomyKind }) {
  const copy = COPY[kind];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={copy.title} description={copy.description} />
      <Suspense fallback={<LoadingBlock label={`Loading ${copy.title.toLowerCase()}`} />}>
        <TaxonomyContent kind={kind} path={copy.path} />
      </Suspense>
    </div>
  );
}

async function TaxonomyContent({ kind, path }: { kind: TaxonomyKind; path: string }) {
  const user = await requireUser(path);
  if (!hasRole(user.role, "ADMIN")) return <AccessDenied message="Only admins can manage departments and categories." />;
  const items = await listTaxonomy(user, kind);
  return <TaxonomyManager kind={kind} items={items} />;
}
