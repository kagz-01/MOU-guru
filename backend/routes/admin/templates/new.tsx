import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../../islands/AppLayout.tsx";
// @ts-ignore: template content type
export const handler: Handlers = {
  GET(_req, ctx) {
    // lightweight guard could be added
    return ctx.render(null);
  },
};

export default function NewTemplatePage({ state }: PageProps<null>) {
  // Ensure AppLayout receives required `name` and `role` strings
  // @ts-ignore: template content type
  const rawUser = state.user as { name?: string; role?: string } | undefined;
  const user = rawUser && rawUser.name && rawUser.role
    ? { name: rawUser.name, role: rawUser.role }
    : { name: "Admin", role: "admin" };

  return (
    <AppLayout user={user} active="admin">
      <div class="p-8">
        <h1 class="text-2xl font-bold mb-4">Create Template</h1>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-4 rounded border bg-background/30">
            <label class="block mb-2 font-semibold">Prompt</label>
            <textarea
              id="prompt"
              class="w-full h-40 p-2 rounded border"
              placeholder="Describe the template you want..."
            />
            <div class="mt-3 flex gap-2">
              <button
                id="generate"
                type="button"
                class="px-4 py-2 rounded bg-primary text-primary-foreground"
              >
                Generate
              </button>
              <a href="/admin/templates" class="px-4 py-2 rounded border">
                Cancel
              </a>
            </div>
            <div id="genStatus" class="mt-3 text-sm text-muted-foreground">
            </div>
          </div>

          <div class="p-4 rounded border bg-background/30">
            <label class="block mb-2 font-semibold">Preview</label>
            <div
              id="preview"
              class="p-2 bg-white rounded min-h-[200px] overflow-auto"
            >
            </div>
          </div>
        </div>

        <script
          // deno-lint-ignore react-no-danger
          dangerouslySetInnerHTML={{
            __html: `
          (function(){
            const genBtn = document.getElementById('generate');
            const promptEl = document.getElementById('prompt');
            const preview = document.getElementById('preview');
            const status = document.getElementById('genStatus');

            genBtn?.addEventListener('click', async function(){
              status.textContent = 'Generating...';
              try{
                const res = await fetch('/api/templates/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: promptEl.value })});
                const json = await res.json();
                if(!res.ok){ status.textContent = json.error || 'Generation failed'; return; }
                preview.innerHTML = json.template.content_html || '<pre>' + (json.template.content || '') + '</pre>';
                status.textContent = 'Generated — review and save.';
                // attach a save button
                if(!document.getElementById('saveTemplate')){
                  const btn = document.createElement('button');
                  btn.id = 'saveTemplate';
                  btn.className = 'mt-3 px-4 py-2 rounded bg-green-600 text-white';
                  btn.textContent = 'Save Template';
                  btn.addEventListener('click', async ()=>{
                    status.textContent = 'Saving...';
                    const payload = { title: (document.getElementById('prompt') as HTMLTextAreaElement).value.slice(0,60), description: '', category: 'Generated', content_html: preview.innerHTML };
                    const r = await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if(!r.ok){ status.textContent = 'Save failed'; return; }
                    status.textContent = 'Saved';
                    window.location.href = '/admin/templates';
                  });
                  genBtn.parentElement?.appendChild(btn);
                }
              }catch(e){ status.textContent = 'Generation error'; console.error(e); }
            });
          })();
        `,
          }}
        />
      </div>
    </AppLayout>
  );
}
