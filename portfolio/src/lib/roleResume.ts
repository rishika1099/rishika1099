// One résumé PDF per role on /recruiter.
//
// The role pages always re-arranged the main résumé on screen, but the PDF a
// recruiter downloaded or was emailed was the same general one whichever role
// they had picked. Each role can now have its own PDF, uploaded in the
// recruiter edit room; a role without one keeps getting the main résumé.
//
// The file names match the ones the email assistant attaches, and each upload
// is also committed to the profile repo under resumes/, so the copies on the
// site, on GitHub and in the inbox are the same files.

import { ROLES, ROLE_SPECS, type Role } from "@/lib/recruiter";

const FILE_PART: Record<Role, string> = {
  "data-scientist": "DataScientist",
  "ml-engineer": "MLE",
  "ai-engineer": "AIEngineer",
  "software-engineer": "SDE",
  fde: "FDE",
  "ai-pm": "AIPM",
};

export type RoleResumeKind = `resume-${Role}`;

export const isResumeRole = (r: unknown): r is Role =>
  typeof r === "string" && (ROLES as readonly string[]).includes(r);

export const roleResumeKind = (r: Role): RoleResumeKind => `resume-${r}`;
export const ROLE_RESUME_KINDS: RoleResumeKind[] = ROLES.map(roleResumeKind);

export const roleOfKind = (kind: string): Role | null => {
  const r = kind.startsWith("resume-") ? kind.slice("resume-".length) : "";
  return isResumeRole(r) ? r : null;
};

export const roleResumeName = (r: Role) => `Rishika_Mamidibathula_${FILE_PART[r]}_Resume.pdf`;
export const roleResumeRepoPath = (r: Role) => `resumes/${roleResumeName(r)}`;
export const roleResumeLabel = (r: Role) => ROLE_SPECS[r].label;
