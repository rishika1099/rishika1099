import { FeatureCopy } from "@/components/FeatureCopy";
import { getProjectCopy } from "@/lib/siteCopy";
import { readDomains } from "@/lib/domains";
import WorkEditClient from "@/components/WorkEditClient";
import { getAllProjects } from "@/lib/github-projects";
import { categories } from "@/data/projects";

export const dynamic = "force-dynamic";

export default async function WorkEdit() {
  const [projects, copy] = await Promise.all([getAllProjects(), getProjectCopy("work.")]);
  const domains = readDomains(copy["work.domains.options"]);
  return (
    <FeatureCopy copy={copy}>
      <WorkEditClient projects={projects} categories={categories} domains={domains} />
    </FeatureCopy>
  );
}
