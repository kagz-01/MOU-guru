import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import {
  getAllTemplates,
  TemplateRow,
} from "../../../database/models/template.ts";

type Data = { templates: TemplateRow[] };

export const handler: Handlers<Data> = {
  async GET(_req, ctx) {
    // lightweight admin guard could be added here
    const templates = await getAllTemplates();
    return ctx.render({ templates });
  },
};

export default function AdminTemplates({ data, state }: PageProps<Data>) {
  // Provide a safe `user` object matching AppLayout props
  // @ts-ignore: state.user typing varies across pages
  const rawUser = state.user as { name?: string; role?: string } | undefined;
  const user = rawUser && rawUser.name && rawUser.role
    ? { name: rawUser.name, role: rawUser.role }
    : { name: "Admin", role: "admin" };

  return (
    <AppLayout user={user} active="admin">
      <div class="p-8">
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold">Templates</h1>
          <a
            href="/admin/templates/new"
            class="px-4 py-2 rounded bg-primary text-primary-foreground"
          >
            Create Template
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.templates.map((t) => (
            <div
              key={t.template_id}
              class="p-4 rounded border bg-background/30"
            >
              <div class="flex items-start justify-between">
                <div>
                  <h3 class="font-semibold">{t.title}</h3>
                  <p class="text-sm text-muted-foreground">
                    {t.category} • {t.created_at
                      ? new Date(t.created_at).toLocaleDateString()
                      : "N/A"}
                  </p>
                </div>
                <div class="flex gap-2">
                  <a
                    href={`/admin/templates/${t.template_id}/edit`}
                    class="px-3 py-1 rounded bg-background/20"
                  >
                    Edit
                  </a>
                  <form
                    method="post"
                    action={`/api/templates/${t.template_id}?_method=delete`}
                  >
                    <button
                      type="submit"
                      class="px-3 py-1 rounded bg-red-600 text-white"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
