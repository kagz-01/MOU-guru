import { PageProps } from "$fresh/server.ts";
import AuthLayout from "../components/AuthLayout.tsx";

export default function Terms({ data }: PageProps) {
  return (
    <AuthLayout
      title="Terms & Privacy"
      subtitle="Please review our terms of service and privacy policy."
    >
      <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem]">
        <div class="flex justify-between items-center mb-8 border-b border-border/50 pb-6">
          <h1 class="text-3xl md:text-4xl font-serif font-black tracking-tight leading-none text-foreground">
            Terms & Conditions
          </h1>
          <a
            href="/signup"
            class="text-xs font-bold text-primary hover:underline hidden sm:block"
          >
            &larr; Back to Register
          </a>
        </div>

        <div class="prose prose-sm prose-primary max-w-none text-muted-foreground space-y-6 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
          <p class="font-bold">Last updated: July 2026</p>
          <p>
            This Agreement outlines the Terms and Conditions of Use and the
            Privacy Policy for the use of MOU-Guru, a software platform for
            digital agreements. This document governs the use of all MOU-Guru
            modules, including Protocol Intelligence, MOU Management, and other
            connected services.
          </p>

          <section>
            <h3 class="text-foreground font-bold mb-2">1. INTRODUCTION</h3>
            <p>
              These Terms apply to the use of MOU-Guru, including all web and
              mobile platforms. By using MOU-Guru, you agree to these Terms.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">2. DEFINITIONS</h3>
            <ul class="list-disc pl-5 space-y-1">
              <li>
                <strong>Client/Tenant:</strong>{" "}
                Any company or institution who subscribes to or uses MOU-Guru
                services.
              </li>
              <li>
                <strong>User:</strong>{" "}
                Any individual authorized by the Client to access the system.
              </li>
              <li>
                <strong>Service:</strong>{" "}
                The MOU-Guru platform and all related modules for digital
                agreements and protocol management.
              </li>
              <li>
                <strong>Platform:</strong>{" "}
                Refers to the MOU-Guru system including all interfaces.
              </li>
              <li>
                <strong>Provider:</strong>{" "}
                The entity licensing and operating MOU-Guru.
              </li>
            </ul>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              3. USER ONBOARDING & SETUP
            </h3>
            <p>
              Upon onboarding, Clients must complete the setup process. The
              Client is responsible for configuring their organizational
              structure, user permissions, and agreement templates. Clients are
              fully responsible for the accuracy of all data entered into
              MOU-Guru, including legal documents, signatures, and
              organizational data.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              4. INFORMATION COLLECTION & USE
            </h3>
            <p>
              When you register on our website, we collect personal information,
              such as your name, email address, institutional details, and
              contact information. This information is used to provide you with
              access to our services, manage your registered account, ensure
              seamless access, and deliver necessary compliance communications.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              5. SERVICE ACCESS & AVAILABILITY
            </h3>
            <p>
              Supported devices include modern browsers (Chrome, Edge, Firefox,
              Safari). Access to MOU-Guru requires stable internet connectivity.
              Access management and user roles must be handled by the Client.
              Scheduled maintenance and updates may lead to temporary service
              unavailability. Where possible, Clients will be notified in
              advance.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              6. DATA OWNERSHIP & CLIENT RESPONSIBILITIES
            </h3>
            <p>
              All business data and digital agreements entered into MOU-Guru by
              the Client remains the Client’s property. Clients are responsible
              for ensuring data is lawful, accurate, and up to date. The
              platform must not be used to process or store data in breach of
              any applicable law or regulation.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              7. AI-DRIVEN FEATURES AND DATA VALIDATION
            </h3>
            <p>
              MOU-Guru may incorporate artificial intelligence (AI)-driven
              features to enhance document analysis and protocol intelligence.
              While these tools are designed to improve productivity, Clients
              remain fully responsible for verifying the accuracy, completeness,
              and legal appropriateness of all data before final validation,
              submission, or signature.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              8. DATA PROTECTION & PRIVACY
            </h3>
            <p>
              We act as the Data Processor and follow the Client’s instructions.
              The Client is the Data Controller. Data is encrypted in transit
              and at rest using up-to-date encryption technologies. We maintain
              robust security controls including Role-based access, 2FA, and
              Audit trails to safeguard the confidentiality, integrity, and
              availability of data.
            </p>
          </section>

          <section>
            <h3 class="text-foreground font-bold mb-2">
              9. LIMITATION OF LIABILITY
            </h3>
            <p>
              The Provider shall not be liable for indirect or consequential
              damages, including data loss, business interruption, or
              reputational damage arising from the use of MOU-Guru.
            </p>
          </section>
        </div>

        <div class="mt-8 pt-6 border-t border-border/50 flex justify-end">
          <a
            href="/signup"
            class="btn rounded-xl px-8 py-2 shadow-lg shadow-primary/20 bg-foreground text-background hover:bg-foreground/90 font-bold inline-block"
          >
            I Understand
          </a>
        </div>
      </div>
    </AuthLayout>
  );
}
