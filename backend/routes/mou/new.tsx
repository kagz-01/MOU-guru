// routes/mou/new.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import MouFlow from "../../islands/MouFlow.tsx";

interface NewMOUData {
  partnerId?: string;
}

export const handler: Handlers = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const partnerId = url.searchParams.get("partner") || undefined;
    return ctx.render({ partnerId });
  },
};

export default function NewMOU({ data, state }: PageProps<NewMOUData>) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="max-w-5xl mx-auto py-8">
        <div class="mb-8">
          <a
            href="/dashboard"
            class="text-sm text-primary hover:underline flex items-center gap-2 font-medium"
          >
            <span>←</span> Back to Dashboard
          </a>
        </div>

        <MouFlow partnerId={data?.partnerId} />
      </div>
    </AppLayout>
  );
}
