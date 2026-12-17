import { skillClusters } from "@/data/skills";
import AboutClient from "@/components/AboutClient";
import { getAboutEntries } from "@/lib/aboutData";
import { getCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import RichText from "@/components/RichText";
import { richToText } from "@/lib/richHtml";

export const metadata = { title: "About" };
// entries + bio can be edited in the secret /edit room (Blobs overrides),
// so this page renders fresh instead of being frozen at build time
export const dynamic = "force-dynamic";

export default async function About() {
  const [{ education, timeline, certifications, teaching, volunteering }, copy] = await Promise.all([
    getAboutEntries(),
    getCopy(),
  ]);
  return (
    <AboutClient
      education={education}
      timeline={timeline}
      certifications={certifications}
      teaching={teaching}
      volunteering={volunteering}
      volunteerSummaries={{
        "Department Representative": copy["about.volunteer.egsc"],
        "Student Council Voting Member": copy["about.volunteer.dsi"],
        "LGBTQIA+ Volunteer": copy["about.volunteer.pride"],
        "enABLE Networks Volunteer": copy["about.volunteer.enable"],
        "Program Representative": copy["about.volunteer.vit"],
        "Student Assistant": copy["about.volunteer.ayuda"],
      }}
      bioHtml={copyToHtml(copy["about.bio"])}
      title={<RichText html={copyToHtml(copy["about.title"])} />}
      navLabels={{
        education: richToText(copy["about.nav.education"], 40) || "🎓 education",
        skills: richToText(copy["about.nav.skills"], 40) || "🛠️ skills",
        work: richToText(copy["about.nav.work"], 40) || "💼 work",
        research: richToText(copy["about.nav.research"], 40) || "🔬 research",
        certifications: richToText(copy["about.nav.certifications"], 40) || "📜 certifications",
        teaching: richToText(copy["about.nav.teaching"], 40) || "🍎 teaching",
        volunteering: richToText(copy["about.nav.volunteering"], 40) || "🤝 volunteering",
      }}
      heads={{
        education: <RichText html={copyToHtml(copy["about.heading.education"])} />,
        skills: <RichText html={copyToHtml(copy["about.heading.skills"])} />,
        clusters: skillClusters(copy),
        root: richToText(copy["about.skills.root"], 80),
        analytics: richToText(copy["about.skills.analytics"], 80),
        ai: richToText(copy["about.skills.ai"], 80),
        systems: richToText(copy["about.skills.systems"], 80),
        expand: richToText(copy["about.skills.expand"], 60),
        collapse: richToText(copy["about.skills.collapse"], 60),
        tree: richToText(copy["about.skills.tree"], 40),
        graph: richToText(copy["about.skills.graph"], 40),
        skillsSub: <RichText html={copyToHtml(copy["about.heading.skills.sub"])} />,
        work: <RichText html={copyToHtml(copy["about.heading.work"])} />,
        research: <RichText html={copyToHtml(copy["about.heading.research"])} />,
        certifications: <RichText html={copyToHtml(copy["about.heading.certifications"])} />,
        teaching: <RichText html={copyToHtml(copy["about.heading.teaching"])} />,
        volunteering: <RichText html={copyToHtml(copy["about.heading.volunteering"])} />,
      }}
    />
  );
}
