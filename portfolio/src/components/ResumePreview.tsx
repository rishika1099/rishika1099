import ResumePdf from "./ResumePdf";
import EmailResumeLink from "@/components/EmailResumeLink";
import { roleResumeName } from "@/lib/roleResume";
import type { Role } from "@/lib/recruiter";

// Render the actual download, with readable text as a fallback if PDF loading fails.
export default function ResumePreview({
  children,
  downloadLabel,
  pageLabel,
  emailLabel,
  role = null,
}: {
  children: React.ReactNode;
  downloadLabel: string;
  pageLabel: string;
  emailLabel: string;
  /** the role being viewed: its own PDF when one was uploaded, else the main one */
  role?: Role | null;
}) {
  return (
    <div>
      <ResumePdf key={role ?? "main"} src={role ? `/resume?role=${role}` : "/resume"} fallback={children} />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body text-sm">
        <a
          href={role ? `/resume?role=${role}` : "/resume"}
          download={role ? roleResumeName(role) : "Rishika_Mamidibathula_Resume.pdf"}
          style={{ backgroundColor: "#d3d1f5" }}
          className="paint-button rounded-full px-4 py-1.5 font-semibold text-ink transition hover:brightness-[0.97]"
        >
          {downloadLabel}
        </a>
        <a
          href={role ? `/resume?role=${role}` : "/resume"}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink-soft underline decoration-[#a9a5e6] decoration-2 underline-offset-4 transition hover:text-ink"
        >
          {pageLabel}
        </a>
        <EmailResumeLink label={emailLabel} />
      </div>
    </div>
  );
}
