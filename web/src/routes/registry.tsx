import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/registry")({
  validateSearch: (search: Record<string, string | undefined>) => search,
  beforeLoad: ({ search }) => {
    // oxlint-disable-next-line typescript/only-throw-error -- TanStack Router redirects by throwing redirect()
    throw redirect({
      to: "/profiles",
      search,
    });
  },
});
