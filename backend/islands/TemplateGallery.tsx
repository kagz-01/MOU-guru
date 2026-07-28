import { useState } from "preact/hooks";
import {
  emptyTemplateData,
  MOU_TEMPLATE_CATEGORIES,
  MouFormData,
  MouTemplate,
} from "../utils/templates.ts";

interface TemplateGalleryProps {
  onSelectTemplate: (data: MouFormData) => void;
}

export default function TemplateGallery(
  { onSelectTemplate }: TemplateGalleryProps,
) {
  const [activeCategory, setActiveCategory] = useState(
    MOU_TEMPLATE_CATEGORIES[0].id,
  );

  const handleSelect = (template: MouTemplate) => {
    // Merge the empty template with the specific template data to ensure all keys exist
    const mergedData: MouFormData = {
      ...emptyTemplateData,
      ...template.data,
      binding_metadata: {
        ...emptyTemplateData.binding_metadata,
        ...(template.data.binding_metadata || {}),
      },
    };
    onSelectTemplate(mergedData);
  };

  return (
    <div
      class="space-y-8 animate-in fade-in duration-500"
      aria-label="Template Gallery"
    >
      <div>
        <h1 class="text-3xl font-black font-serif tracking-tight text-foreground mb-3">
          Select a Template
        </h1>
        <p class="text-muted-foreground text-lg max-w-2xl">
          Choose a standardized protocol framework tailored for the Kenyan
          market, or start from a blank canvas.
        </p>
      </div>

      <div class="flex flex-col md:flex-row gap-8">
        {/* Sidebar Categories */}
        <div class="w-full md:w-64 flex-shrink-0 space-y-1">
          {MOU_TEMPLATE_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              class={`w-full text-left px-4 py-3 rounded-xl transition-all ${
                activeCategory === cat.id
                  ? "bg-primary/10 text-primary font-semibold border border-primary/20"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border border-transparent"
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>

        {/* Template Grid */}
        <div class="flex-1">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Blank Canvas Card */}
            <div
              onClick={() => onSelectTemplate(emptyTemplateData)}
              class="group relative overflow-hidden rounded-2xl border border-dashed border-border hover:border-primary/50 bg-transparent p-6 transition-all hover:bg-primary/5 cursor-pointer flex flex-col justify-center items-center text-center min-h-[12rem] h-auto"
            >
              <div class="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-4 text-2xl group-hover:scale-110 transition-transform">
                ✨
              </div>
              <h3 class="font-bold text-foreground mb-1">
                Start Blank (AI Assisted)
              </h3>
              <p class="text-sm text-muted-foreground">
                Draft a custom MOU from scratch or use AI to generate terms.
              </p>
            </div>

            {/* Upload Document Card */}
            <label class="group relative overflow-hidden rounded-2xl border border-dashed border-border hover:border-primary/50 bg-transparent p-6 transition-all hover:bg-primary/5 cursor-pointer flex flex-col justify-center items-center text-center min-h-[12rem] h-auto">
              <input
                type="file"
                accept=".txt,.md,.pdf,.docx"
                class="hidden"
                onChange={async (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (!file) return;
                  
                  let content = "";
                  
                  if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
                    // Text files can be read client-side
                    content = await file.text();
                  } else {
                    // PDF/DOCX: upload to server-side parser
                    try {
                      const formData = new FormData();
                      formData.append("file", file);
                      const res = await fetch("/api/templates/parse", {
                        method: "POST",
                        body: formData,
                      });
                      const data = await res.json();
                      if (!res.ok) {
                        alert(data.error || "Failed to parse file");
                        return;
                      }
                      content = data.content;
                    } catch {
                      alert("Failed to parse file. Please try again.");
                      return;
                    }
                  }
                  
                  onSelectTemplate({
                    ...emptyTemplateData,
                    title: `Imported: ${file.name.replace(/\.[^/.]+$/, "")}`,
                    content_html: content,
                  });
                }}
              />
              <div class="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-4 text-2xl group-hover:scale-110 transition-transform">
                📄
              </div>
              <h3 class="font-bold text-foreground mb-1">
                Upload Local File
              </h3>
              <p class="text-sm text-muted-foreground">
                Browse your system to import an existing MOU.
              </p>
            </label>

            {/* Category Templates */}
            {MOU_TEMPLATE_CATEGORIES.find((c) => c.id === activeCategory)
              ?.templates.map((template) => (
                <div
                  key={template.id}
                  onClick={() => handleSelect(template)}
                  class="group relative overflow-hidden rounded-2xl border border-border/40 bg-card hover:border-primary/50 p-6 transition-all shadow-sm hover:shadow-md cursor-pointer flex flex-col min-h-[12rem] h-auto"
                >
                  <div class="flex items-start justify-between mb-4">
                    <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-xl shrink-0">
                      {template.icon}
                    </div>
                    <span class="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full bg-muted text-muted-foreground shrink-0 ml-2">
                      Template
                    </span>
                  </div>

                  <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                    {template.title}
                  </h3>
                  <p class="text-sm text-muted-foreground line-clamp-3">
                    {template.description}
                  </p>

                  <div class="mt-auto pt-4 flex items-center text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    Use this template <span class="ml-1">→</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
