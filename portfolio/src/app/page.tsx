import { FeatureCopy } from "@/components/FeatureCopy";
import HomeClient from "@/components/HomeClient";
import { getCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import { getPortraitFrame } from "@/lib/files";

// passages are editable in the atelier (/edit), so render fresh
export const dynamic = "force-dynamic";

export default async function Home() {
  const [copy, portraitFrame] = await Promise.all([getCopy(), getPortraitFrame()]);
  return (
    <FeatureCopy copy={copy}><HomeClient
      portraitFrame={portraitFrame}
      name1={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.name1"]) }} />}
      name2={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.name2"]) }} />}
      greeting={<span dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.greeting"]) }} />}
      intro={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.intro"]) }} />}
      nowLine={<span dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.now"]) }} />}
      recruiterLine={<span dangerouslySetInnerHTML={{ __html: copyToHtml(copy["home.recruiter"]) }} />}
      tabBlurbs={Object.fromEntries(
        ["about", "work", "blog", "contact"].map((k) => [
          k,
          <span key={k} className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy[`home.tab.${k}`]) }} />,
        ]),
      )}
      tabIcons={Object.fromEntries(
        ["about", "work", "blog", "contact"].map((k) => [
          k,
          <span key={k} dangerouslySetInnerHTML={{ __html: copyToHtml(copy[`home.tab.${k}.icon`]) }} />,
        ]),
      )}
    /></FeatureCopy>
  );
}
