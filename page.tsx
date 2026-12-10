import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/application-form";
import { AccessDenied, Alert, LoadingBlock } from "@/components/ui";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getApplication, getFormOptions } from "@/server/applications";

export const metadata: Metadata = { title: "Edit application" };

export default function EditApplicationPage(props: PageProps<"/applications/[id]/edit">) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<LoadingBlock label="Loading form" rows={8} />}>
        <EditApplication params={props.params} />
      </Suspense>
    </div>
  );
}

async function EditApplication({ params }: { params: PageProps<"/applications/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/applications/${id}/edit`);
  if (!hasRole(user.role, "EDITOR")) {
    return <AccessDenied message="Only editors and admins can edit applications." />;
  }
  const [app, { departments, categories }] = await Promise.all([getApplication(user, id), getFormOptions(user)]);
  if (!app) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-sm">
        <Link href={`/applications/${app.id}`} className="text-blue-700 hover:underline">
          ← {app.name}
        </Link>
      </nav>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit {app.name}</h1>
      {app.archivedAt ? (
        <Alert tone="warning" title="This application is archived">
          Archived applications can’t be edited. An admin can restore it from its details page first.
        </Alert>
      ) : (
        <ApplicationForm
          departments={departments}
          categories={categories}
          existing={{
            id: app.id,
            updatedAt: app.updatedAt.toISOString(),
            licenseModel: app.licenseModel,
            purchasedSeats: app.purchasedSeats,
            assignedSeats: app.assignedSeats,
            seatsConfirmedAt: app.seatsConfirmedAt?.toISOString() ?? null,
          }}
          initialValues={{
            name: app.name,
            vendor: app.vendor,
            description: app.description,
            websiteUrl: app.websiteUrl ?? "",
            categoryId: app.category.id,
            owningDepartmentId: app.owningDepartment.id,
            additionalDepartmentIds: app.departments.map((d) => d.id).filter((d) => d !== app.owningDepartment.id),
            status: app.status,
            licenseModel: app.licenseModel,
            purchasedSeats: app.purchasedSeats === null ? "" : String(app.purchasedSeats),
            assignedSeats: app.assignedSeats === null ? "" : String(app.assignedSeats),
          }}
        />
      )}
    </>
  );
}
