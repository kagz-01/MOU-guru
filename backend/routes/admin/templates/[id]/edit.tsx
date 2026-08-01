import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../../../islands/AppLayout.tsx";
import { getTemplateById } from "../../../../../database/models/template.ts";

interface TemplateRecord {
  template_id?: string;
  title?: string;
  content_html?: string;
  [key: string]: unknown;
}

export const handler: Handlers = {
  async GET(_req, ctx) {
    const { id } = ctx.params;
    const tpl = await getTemplateById(id);
    if (!tpl) return new Response("Not found", { status: 404 });
    return ctx.render({ tpl });
  },
};

export default function EditTemplate(
  { data, state }: PageProps<{ tpl: TemplateRecord }>,
) {
  // Ensure AppLayout receives required `name` and `role` strings
  // @ts-ignore: template content type
  const rawUser = state.user as { name?: string; role?: string } | undefined;
  const user = rawUser && rawUser.name && rawUser.role
    ? { name: rawUser.name, role: rawUser.role }
    : { name: "Admin", role: "admin" };

  const tpl = data.tpl;

  return (
    <AppLayout user={user} active="admin">
      <div class="p-8">
        <h1 class="text-2xl font-bold mb-4">Edit Template</h1>

        <div class="grid grid-cols-1 gap-4">
          <div class="p-4 rounded border bg-background/30">
            <label class="block mb-2 font-semibold">Title</label>
            <input
              id="title"
              class="w-full p-2 rounded border"
              value={tpl.title}
            />
            <label class="block mb-2 font-semibold mt-3">Preview</label>
            <div
              id="preview"
              class="p-2 bg-white rounded min-h-[200px] overflow-auto"
              // deno-lint-ignore react-no-danger
              dangerouslySetInnerHTML={{ __html: tpl.content_html || "" }}
            />
            <div class="mt-3 flex gap-2">
              <button
                id="save"
                type="button"
                class="px-4 py-2 rounded bg-primary text-primary-foreground"
              >
                Save
              </button>
              <a href="/admin/templates" class="px-4 py-2 rounded border">
                Back
              </a>
            </div>
          </div>
        </div>
        <script
          // deno-lint-ignore react-no-danger
          dangerouslySetInnerHTML={{
            __html: `
          (function(){
            const save = document.getElementById('save');
            save?.addEventListener('click', async ()=>{
              const title = (document.getElementById('title') as HTMLInputElement).value;
              const content = document.getElementById('preview')?.innerHTML;
              const res = await fetch('/api/templates/${tpl.template_id}', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, content_html: content })});
              if(res.ok) window.location.href = '/admin/templates'; else alert('Save failed');
            });
          })();
        `,
          }}
        />
      </div>
    </AppLayout>
  );
}
