import { shownCopy } from "@/lib/fitCopy";
import { FeatureCopy } from "@/components/FeatureCopy";
import { readDomains } from "@/lib/domains";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import WorkGallery from "@/components/WorkGallery";
import ProjectGalaxy from "@/components/ProjectGalaxy";
import { categories } from "@/data/projects";
import { getAllProjects } from "@/lib/github-projects";
import { withFittedBlurbs } from "@/lib/fittedBlurbs";
import { getProjectCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import RichText from "@/components/RichText";

export const metadata = { title: "Work" };

// Reads admin-editable project overrides (blurbs, tags, results/article links)
// from Blobs, so it must render per request like the other editable pages,
// otherwise edits get baked into a static prerender and never show up.
export const dynamic = "force-dynamic";

export default async function Work() {
  // card-length descriptions from the first paint, not after a fetch
  const [projects, copy] = await Promise.all([
    getAllProjects().then(projects => withFittedBlurbs(projects)),
    getProjectCopy("work.intro", "work.title", "work.galaxy.", "work.domains.", "work.action.", "work.diagram.", "work.icons.").then(shownCopy),
  ]);
  const intro = copyToHtml(copy["work.intro"]).replace("{count}", String(projects.length));

  // the built-in taxonomy plus any custom tags added to projects in the atelier,
  // so a hand-added area (reinforcement learning, robotics, …) still gets a filter
  const allCategories = Array.from(new Set([...categories, ...projects.flatMap((p) => p.categories)]));
  const usedDomains = new Set(projects.flatMap(p => p.domains ?? []));
  const allDomains = Array.from(new Set([...readDomains(copy["work.domains.options"]), ...usedDomains]))
    .filter(domain => usedDomains.has(domain));

  return (
    <PageShell vibe="meadow">
      <PageTitle><RichText html={copyToHtml(copy["work.title"])} /></PageTitle>
      <p className="mt-3 max-w-4xl font-body text-lg text-ink-soft">
        <span className="rich-passage" dangerouslySetInnerHTML={{ __html: intro }} />
      </p>

      {/* Featured blooms, then the galaxy, then the shelves. The galaxy used to
          sit at the very bottom, where read-depth said only about a third of
          visits ever reached, so the best thing on the page went unseen. */}
      <FeatureCopy copy={copy}>
        <WorkGallery
          projects={projects}
          categories={allCategories}
          domains={allDomains}
          // Keyed because it is handed across as a prop and lands where React
          // treats it as a list child; without one it warns about a missing key
          // on every render of this page.
          afterFeatured={<ProjectGalaxy key="galaxy" copy={copy} />}
        />
      </FeatureCopy>
      {/* Icons8 asks for a visible link wherever its free icons are used */}
      <p className="mt-10 text-center font-body text-xs text-ink-soft">
        <a href="https://icons8.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 transition hover:text-ink">
          <RichText html={copyToHtml(copy["work.icons.credit"])} />
        </a>
      </p>
    </PageShell>
  );
}
