import { getCopy } from "@/lib/siteCopy";
import { readDomains } from "@/lib/domains";
import WorkEditClient from "@/components/WorkEditClient";
import { getAllProjects } from "@/lib/github-projects";
import { categories } from "@/data/projects";

export const dynamic = "force-dynamic";

export default async function WorkEdit() {
  const projects = await getAllProjects();
  const domains = readDomains((await getCopy())["work.domains.options"]);
  return <WorkEditClient projects={projects} categories={categories} domains={domains} />;
}
