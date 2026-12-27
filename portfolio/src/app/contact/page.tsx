import { shownCopy } from "@/lib/fitCopy";
import { FeatureCopy } from "@/components/FeatureCopy";
import ContactClient from "@/components/ContactClient";
import { getPageCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import { getContactLinks } from "@/lib/contactLinks";

export const metadata = { title: "Contact" };
// the intro passage is editable in the atelier (/edit)
export const dynamic = "force-dynamic";

export default async function Contact() {
  const [copy, links] = await Promise.all([getPageCopy("contact.").then(shownCopy), getContactLinks()]);
  return (
    <FeatureCopy copy={copy}>
    <ContactClient
      title={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["contact.title"]) }} />}
      intro={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["contact.intro"]) }} />}
      links={links}
      copy={copy}
    />
    </FeatureCopy>
  );
}
