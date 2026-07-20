import { useState } from "preact/hooks";
import TemplateGallery from "./TemplateGallery.tsx";
import MouWizard from "./MouWizard.tsx";
import { MouFormData } from "../utils/templates.ts";

export default function MouFlow() {
  const [selectedTemplate, setSelectedTemplate] = useState<MouFormData | null>(null);

  if (selectedTemplate) {
    return (
      <div class="animate-in slide-in-from-right-4 duration-500">
        <button 
          onClick={() => setSelectedTemplate(null)} 
          class="mb-6 text-sm text-primary hover:underline flex items-center gap-2 font-medium"
        >
          <span>←</span> Back to Templates
        </button>
        <MouWizard initialData={selectedTemplate} />
      </div>
    );
  }

  return <TemplateGallery onSelectTemplate={setSelectedTemplate} />;
}
