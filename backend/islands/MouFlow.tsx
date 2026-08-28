import { useState } from "preact/hooks";
import TemplateGallery from "./TemplateGallery.tsx";
import MouWizard from "./MouWizard.tsx";
import TemplateLibrary from "./TemplateLibrary.tsx";
import { emptyTemplateData, MouFormData } from "../utils/templates.ts";

interface MouFlowProps {
  partnerId?: string;
}

export default function MouFlow({ partnerId }: MouFlowProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<MouFormData | null>(
    null,
  );
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  if (selectedTemplate) {
    return (
      <div class="animate-in slide-in-from-right-4 duration-500">
        <button
          type="button"
          onClick={() => setSelectedTemplate(null)}
          class="mb-6 text-sm text-primary hover:underline flex items-center gap-2 font-medium"
        >
          <span>←</span> Back to Templates
        </button>
        <MouWizard initialData={selectedTemplate} partnerId={partnerId} />
      </div>
    );
  }

  return (
    <>
      <TemplateGallery
        onSelectTemplate={(data) => {
          setSelectedTemplate(data);
        }}
      />
      <TemplateLibrary
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onUseTemplate={(id, html) => {
          setIsLibraryOpen(false);
          setSelectedTemplate({
            ...emptyTemplateData,
            content_html: html,
            source_template_id: id,
          });
        }}
        onCreateBlank={() => {
          setIsLibraryOpen(false);
          setSelectedTemplate({ ...emptyTemplateData });
        }}
      />
    </>
  );
}
