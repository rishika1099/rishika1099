import { skillClusters } from "@/data/skills";
import { copyDefaults, type CopyMap } from "@/data/copy";
import { volunteering as shippedVolunteering, type Entry } from "@/data/about";
import { entryNoteKey } from "@/lib/aboutSections";
import { fittedNotes, shownCopy } from "@/lib/fitCopy";
import { filledNotes } from "@/lib/fittedBlurbs";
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

// The hand-written volunteering summaries, each for the note it shipped beside.
const VOLUNTEER_SUMMARY: Record<string, string> = {
  "Department Representative": "about.volunteer.egsc",
  "Student Council Voting Member": "about.volunteer.dsi",
  "LGBTQIA+ Volunteer": "about.volunteer.pride",
  "enABLE Networks Volunteer": "about.volunteer.enable",
  "Program Representative": "about.volunteer.vit",
  "Student Assistant": "about.volunteer.ayuda",
};

// A summary stands for its note until the note is rewritten. After that the card
// follows the note, unless the summary has been edited by hand as well.
function volunteerSummary(e: Entry, copy: CopyMap): string | undefined {
  const title = richToText(e.title);
  const id = VOLUNTEER_SUMMARY[title];
  const shipped = shippedVolunteering.find((v) => v.title === title);
  return id && (copy[id] !== copyDefaults[id].text || richToText(e.note, 4000) === shipped?.note) ? id : undefined;
}

export default async function About() {
  const [{ education, timeline, certifications, teaching, volunteering }, copy] = await Promise.all([
    getAboutEntries(),
    getCopy(),
  ]);
  const [shown, filled, teachingNotes, certificationNotes, volunteerNotes] = await Promise.all([
    shownCopy(copy),
    filledNotes([...education, ...timeline]),
    fittedNotes("teaching", teaching),
    fittedNotes("certifications", certifications),
    fittedNotes("volunteering", volunteering.filter((e) => !volunteerSummary(e, copy))),
  ]);
  const volunteerCard = (e: Entry) => {
    const id = volunteerSummary(e, copy);
    return id ? shown[id] : (volunteerNotes[entryNoteKey(e)] ?? e.note);
  };
  return (
    <AboutClient
      education={education}
      timeline={timeline}
      certifications={certifications}
      teaching={teaching}
      volunteering={volunteering}
      cardNotes={{ ...filled, ...teachingNotes }}
      certificationNotes={certificationNotes}
      volunteerSummaries={Object.fromEntries(volunteering.map((e) => [entryNoteKey(e), volunteerCard(e)]))}
      bioHtml={copyToHtml(shown["about.bio"])}
      fullBio={shown["about.bio"] === copy["about.bio"] ? undefined : { label: richToText(copy["about.bio.full"], 60), html: copyToHtml(copy["about.bio"]) }}
      title={<RichText html={copyToHtml(shown["about.title"])} />}
      navLabels={{
        education: richToText(shown["about.nav.education"], 40) || "🎓 education",
        skills: richToText(shown["about.nav.skills"], 40) || "🛠️ skills",
        work: richToText(shown["about.nav.work"], 40) || "💼 work",
        research: richToText(shown["about.nav.research"], 40) || "🔬 research",
        certifications: richToText(shown["about.nav.certifications"], 40) || "📜 certifications",
        teaching: richToText(shown["about.nav.teaching"], 40) || "🍎 teaching",
        volunteering: richToText(shown["about.nav.volunteering"], 40) || "🤝 volunteering",
      }}
      heads={{
        education: <RichText html={copyToHtml(shown["about.heading.education"])} />,
        skills: <RichText html={copyToHtml(shown["about.heading.skills"])} />,
        clusters: skillClusters(shown),
        root: richToText(shown["about.skills.root"], 80),
        analytics: richToText(shown["about.skills.analytics"], 80),
        ai: richToText(shown["about.skills.ai"], 80),
        systems: richToText(shown["about.skills.systems"], 80),
        expand: richToText(shown["about.skills.expand"], 60),
        collapse: richToText(shown["about.skills.collapse"], 60),
        tree: richToText(shown["about.skills.tree"], 40),
        graph: richToText(shown["about.skills.graph"], 40),
        skillsSub: <RichText html={copyToHtml(shown["about.heading.skills.sub"])} />,
        work: <RichText html={copyToHtml(shown["about.heading.work"])} />,
        research: <RichText html={copyToHtml(shown["about.heading.research"])} />,
        certifications: <RichText html={copyToHtml(shown["about.heading.certifications"])} />,
        teaching: <RichText html={copyToHtml(shown["about.heading.teaching"])} />,
        volunteering: <RichText html={copyToHtml(shown["about.heading.volunteering"])} />,
      }}
    />
  );
}
