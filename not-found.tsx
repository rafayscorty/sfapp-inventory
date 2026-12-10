import { ButtonLink, EmptyState } from "@/components/ui";

export default function ApplicationNotFound() {
  return (
    <EmptyState title="Application not found" action={<ButtonLink href="/">Back to the inventory</ButtonLink>}>
      This link may be mistyped, or the application may have been removed.
    </EmptyState>
  );
}
