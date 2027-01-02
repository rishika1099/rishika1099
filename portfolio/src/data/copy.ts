import { paintingPages } from "@/lib/whimsy";
import { bloomCopy } from "./bloomStudies";
import { skillCopy } from "./skills";
import { domains } from "@/data/projects";

// Every hand-written passage on the site, editable from the atelier (/edit).
// These are the repo defaults; overrides live in Blobs and win at render time.
// **wrapped** text renders bold where the page supports it.

export interface CopyBlock {
  page: string; // which page it appears on (also powers /<page>/edit)
  label: string; // short human label in the editor
  text: string;
  hint?: string;
}

export function studyCopy(slug: string, fields: CopyMap): CopyMap {
  return Object.fromEntries(Object.entries(fields).map(([key, text]) => [`work.study.${slug}.${key}`, text]));
}

export const featureCopyDefaults: Record<string, CopyBlock> = {
  "now.full": { page: "now", label: "full card link", text: "read the full update" },
  "now.working.preview": { page: "now", label: "working on (default preview)", text: "<ul><li><b>Teaching NLP at Columbia:</b> office hours and grading for COMS 4705.</li><li><b>Ocean carbon:</b> using Data Shapley to find where new measurements would help most.</li></ul>" },
  "now.tinkering.preview": { page: "now", label: "tinkering (default preview)", text: "<ul><li><b>Building a Video LLM</b> to identify key moments in surgical procedures and turn them into structured clinical data.</li><li><b>Playing with this site:</b> I built a recruiter page that rearranges my résumé for the role you pick and emails it to you.</li></ul>" },
  "about.volunteer.egsc": { page: "about", label: "Department Representative summary", text: "My classmates elected me to represent Data Science on Columbia Engineering’s graduate council. I bring their concerns and ideas to the council and school leaders." },
  "about.volunteer.dsi": { page: "about", label: "Student Council Voting Member summary", text: "I vote on the DSI Student Council and help plan social and career events. I also share internship openings, research opportunities and career resources with students." },
  "about.volunteer.pride": { page: "about", label: "LGBTQIA+ Volunteer summary", text: "I helped organize workshops and discussions for LGBTQ+ colleagues at Shell. I also advocated for policies that reflected the experiences of employees across the company." },
  "about.volunteer.enable": { page: "about", label: "enABLE Networks Volunteer summary", text: "I helped organize events about accessibility at Shell through the enABLE network. I also advocated for policies to support colleagues with disabilities at work." },
  "about.volunteer.vit": { page: "about", label: "Program Representative summary", text: "For three years, I brought student concerns and curriculum feedback to faculty. I also mentored younger students and organized events for classmates in my program." },
  "about.volunteer.ayuda": { page: "about", label: "Student Assistant summary", text: "I helped Ayuda organize outreach programs for children and marginalized communities. I also worked on fundraisers and campaigns to raise awareness of their needs." },
  "work.study.overview": { page: "work", label: "Study overview", text: "Overview" },
  "work.study.approach": { page: "work", label: "Study approach", text: "How it works" },
  "work.study.headline": { page: "work", label: "Study headline label", text: "Summary" },
  "work.study.unavailable": { page: "work", label: "Missing report", text: "Star saved. No usable README found. Remove the star and add it again to retry." },
  "work.study.building": { page: "work", label: "Preparing report", text: "Preparing case study…" },
  "work.study.plot": { page: "work", label: "Chart title field", text: "Chart title" },
  "work.study.step": { page: "work", label: "Study step", text: "Step" },
  "work.study.detail": { page: "work", label: "Study detail", text: "Step details" },
  ...bloomCopy,
  "work.study.number": { page: "work", label: "Case study number", text: "Figure {number}" },
  "work.study.full": { page: "work", label: "Case study full", text: "Full case study" },
  "work.study.evidence": { page: "work", label: "Case study evidence", text: "Source data" },
  "work.study.interval": { page: "work", label: "Case study interval", text: "95% confidence interval" },
  "work.study.value": { page: "work", label: "Case study value", text: "Value" },
  "work.study.group": { page: "work", label: "Case study group", text: "Group" },
  "work.study.data": { page: "work", label: "Case study data", text: "View data table" },
  "work.study.reading": { page: "work", label: "Case study reading", text: "Reading the results" },
  "work.study.method": { page: "work", label: "Case study method", text: "Evaluation design" },
  "work.study.explain": { page: "work", label: "Study key ideas", text: "Key ideas explained" },
  "work.study.stack": { page: "work", label: "Study tools", text: "Built with" },
  "work.study.close": { page: "work", label: "Close expanded project", text: "Close case study" },
  "work.diagram.alt": { page: "work", label: "README diagram description", text: "{name} architecture from the project README" },
  "work.diagram.trial.title": { page: "work", label: "Trial diagram title", text: "Randomized trial" },
  "work.diagram.trial.note": { page: "work", label: "Trial diagram caption", text: "No arrows point to treatment (rx). The dashed box marks unobserved frailty (U)." },
  "work.diagram.observational.title": { page: "work", label: "Observational diagram title", text: "Observational model" },
  "work.diagram.observational.note": { page: "work", label: "Observational diagram caption", text: "The new pink arrow shows how baseline traits (Z) influence treatment choice (rx)." },
  "work.diagram.trial": { page: "work", label: "Trial diagram description", text: "Treatment affects time to death directly and through recurrence. Baseline traits affect enrollment, recurrence and time to death. Unobserved frailty affects baseline traits and time to death." },
  "work.diagram.observational": { page: "work", label: "Observational diagram description", text: "The same causal paths as in the randomized trial, with an added arrow from baseline traits to treatment." },
  "work.diagram.expand": { page: "work", label: "Full diagram link", text: "Open full diagram" },
  "work.diagram.steps": { page: "work", label: "Text walkthrough", text: "Step by step" },
  "work.action.relatedError": { page: "work", label: "Similar projects unavailable", text: "Couldn’t load similar projects. Please try again." },
  "work.action.rewriteError": { page: "work", label: "Rewrite unavailable", text: "Couldn’t load this version. Showing the default description." },
  "work.action.searchNote": { page: "work", label: "Search explanation", text: "semantic search · projects are ranked by how closely their meaning matches your phrase ✦" },
  "work.action.searchWords": { page: "work", label: "Search by words (shown while the AI is unavailable)", text: "matching your words for now, not their meaning ✦" },
  "work.action.similar": { page: "work", label: "Similar projects action", text: "find similar" },
  "work.action.ask": { page: "work", label: "Project chat action", text: "ask about this" },
  "work.action.short.similar": { page: "work", label: "Similar projects on narrow cards", text: "similar" },
  "work.action.short.ask": { page: "work", label: "Project chat on narrow cards", text: "ask" },
  "work.action.short.study": { page: "work", label: "Case study on narrow cards", text: "case study" },
  "work.study.open": { page: "work", label: "Case study button", text: "Read the case study" },
  "work.study.problem": { page: "work", label: "Study problem", text: "The problem" },
  "work.study.contribution": { page: "work", label: "Study contribution", text: "My contribution" },
  "work.study.stages": { page: "work", label: "Study architecture", text: "How it works" },
  "work.study.decision": { page: "work", label: "Study decisions", text: "Decisions and trade-offs" },
  "work.study.results": { page: "work", label: "Study results", text: "Results" },
  "work.study.lesson": { page: "work", label: "Study lessons", text: "What didn’t work" },
  "work.study.next": { page: "work", label: "Study next steps", text: "What I’d improve" },
  "work.study.try": { page: "work", label: "Study links", text: "Try it yourself" },
  "work.study.demo": { page: "work", label: "Study demo", text: "Live demo" },
  "work.study.source": { page: "work", label: "Study source", text: "GitHub" },
  "work.study.article": { page: "work", label: "Study write-up", text: "Read the article" },
  "recruiter.pdf.role": { page: "recruiter", label: "Selected résumé", text: "{role} résumé" },
  "recruiter.pdf.view": { page: "recruiter", label: "Résumé view selector", text: "Résumé view" },
  "recruiter.pdf.highlight": { page: "recruiter", label: "Show highlights", text: "Highlight experience in Resume" },
  "recruiter.pdf.clean": { page: "recruiter", label: "Role based resume", text: "Role based Resume" },
  "recruiter.pdf.loading": { page: "recruiter", label: "PDF loading", text: "Loading the résumé PDF..." },
  "recruiter.pdf.page": { page: "recruiter", label: "PDF page label", text: "Résumé PDF, page {page}" },
  "recruiter.pdf.fallback": { page: "recruiter", label: "PDF fallback", text: "The PDF preview could not load. You can read the résumé below or open the PDF directly." },
  "recruiter.match.hint": { page: "recruiter", label: "skill evidence hint", text: "Tap, hover or focus a skill to find it in the résumé, projects, research and work experience." },
  "recruiter.match.count": { page: "recruiter", label: "posting match count", text: "{count} lines match this posting" },
  "recruiter.match.countOne": { page: "recruiter", label: "one posting match", text: "1 line matches this posting" },
  "recruiter.match.reading": { page: "recruiter", label: "posting loading", text: "reading it ✦" },
  "recruiter.match.error": { page: "recruiter", label: "posting error", text: "That did not work. Please try again." },
  "recruiter.match.gaps": { page: "recruiter", label: "posting evidence gaps", text: "Not evidenced here:" },
  "recruiter.match.projects": { page: "recruiter", label: "posting projects hint", text: "the ones closest to that posting ✦" },
  "recruiter.match.skills": { page: "recruiter", label: "posting skills hint", text: "the ones that posting asks for, that she can show ✦" },
  ...Object.fromEntries(paintingPages.map(page => [`whimsy.artwork.${page.id}`, {
    page: page.id, label: `Whimsy artwork for ${page.id}`, text: page.defaultSlug,
    hint: "Use the artwork gallery to choose a painting.",
  }])),
  "home.whimsy.sound.title": { page: "home", label: "Whimsy sound title", text: "Whimsy sounds" },
  "home.whimsy.sound.hint": { page: "home", label: "Whimsy sound hint", text: "These sounds play across the site when someone taps your name." },
  "home.whimsy.sound.enter": { page: "home", label: "Whimsy sound enter", text: "Switching to Whimsy" },
  "home.whimsy.sound.exit": { page: "home", label: "Whimsy sound exit", text: "Back to regular mode" },
  "home.whimsy.sound.short": { page: "home", label: "Whimsy sound short", text: "Celestial, short" },
  "home.whimsy.sound.original": { page: "home", label: "Whimsy sound original", text: "Celestial, full" },
  "home.whimsy.sound.off": { page: "home", label: "Whimsy sound off", text: "Silent" },
  "home.whimsy.sound.custom": { page: "home", label: "Whimsy sound custom", text: "Custom audio link" },
  "home.whimsy.sound.link": { page: "home", label: "Whimsy sound link", text: "Direct HTTPS audio link" },
  "home.whimsy.sound.preview": { page: "home", label: "Whimsy sound preview", text: "Preview" },
  "home.whimsy.sound.volume": { page: "home", label: "Whimsy sound volume", text: "Volume" },
  "home.whimsy.sound.save": { page: "home", label: "Whimsy sound save", text: "Save sounds" },
  "home.whimsy.sound.saved": { page: "home", label: "Whimsy sound saved", text: "Sounds saved." },
  "home.whimsy.sound.error": { page: "home", label: "Whimsy sound error", text: "Could not save sounds. Please try again." },
  "home.whimsy.sound.failed": { page: "home", label: "Whimsy sound failed", text: "Could not play this sound. Check the link and try again." },
  "home.whimsy.gallery.title": { page: "home", label: "Artwork gallery heading", text: "Your little art museum" },
  "home.whimsy.gallery.tab": { page: "home", label: "Artwork tab label", text: "🎨 artwork & sound" },
  "home.whimsy.gallery.intro": { page: "home", label: "Artwork gallery description", text: "Choose a page, then a painting. Its colors and liquid motion come along too." },
  "home.whimsy.gallery.page": { page: "home", label: "Artwork page selector", text: "Choose a page" },
  "home.whimsy.gallery.save": { page: "home", label: "Apply artwork button", text: "Use this painting" },
  "home.whimsy.gallery.saving": { page: "home", label: "Artwork saving status", text: "Saving..." },
  "home.whimsy.gallery.saved": { page: "home", label: "Artwork saved status", text: "Painting saved. Open the page and click Rishika to see Whimsy mode." },
  "home.whimsy.gallery.error": { page: "home", label: "Artwork error", text: "Could not load or save the artwork. Please try again." },
  "home.whimsy.gallery.loading": { page: "home", label: "Artwork loading", text: "Opening the gallery..." },
  "home.whimsy.gallery.open": { page: "home", label: "Artwork page link", text: "Open page" },
  "home.whimsy.gallery.unused": { page: "home", label: "Unassigned painting badge", text: "Unused" },
  "home.whimsy.gallery.used": { page: "home", label: "Painting assignment prefix", text: "Used on" },
  "home.whimsy.gallery.page.home": { page: "home", label: "Artwork page name for home", text: "Home" },
  "home.whimsy.gallery.page.about": { page: "home", label: "Artwork page name for about", text: "About" },
  "home.whimsy.gallery.page.work": { page: "home", label: "Artwork page name for work", text: "Work" },
  "home.whimsy.gallery.page.now": { page: "home", label: "Artwork page name for now", text: "Now" },
  "home.whimsy.gallery.page.recruiter": { page: "home", label: "Artwork page name for recruiter", text: "Recruiter" },
  "home.whimsy.gallery.page.blog": { page: "home", label: "Artwork page name for blog", text: "Blog" },
  "home.whimsy.gallery.page.technical": { page: "home", label: "Artwork page name for technical", text: "Technical blogs" },
  "home.whimsy.gallery.page.poems": { page: "home", label: "Artwork page name for poems", text: "Poems" },
  "home.whimsy.gallery.page.photography": { page: "home", label: "Artwork page name for photography", text: "Photography" },
  "home.whimsy.gallery.page.contact": { page: "home", label: "Artwork page name for contact", text: "Contact" },
  "home.whimsy.gallery.current": { page: "home", label: "Current artwork badge", text: "Current painting" },
  "painting.credit.monet-spring-flowers": { page: "home", label: "Spring Flowers credit", text: "Spring Flowers · Claude Monet" },
  "painting.credit.monet-agapanthus": { page: "home", label: "Water Lilies (Agapanthus) credit", text: "Water Lilies (Agapanthus) · Claude Monet" },
  "painting.credit.monet-lilies-1906": { page: "home", label: "Water Lilies (1906) credit", text: "Water Lilies (1906) · Claude Monet" },
  "painting.credit.almond-blossom": { page: "home", label: "Almond Blossom credit", text: "Almond Blossom · Vincent van Gogh" },
  "painting.credit.wheatfield": { page: "home", label: "Wheatfield credit", text: "Wheatfield under Thunderclouds · Vincent van Gogh" },
  "painting.credit.rhone": { page: "home", label: "Rhône credit", text: "Starry Night over the Rhône · Vincent van Gogh" },
  "painting.credit.irises": { page: "home", label: "Van Gogh Irises credit", text: "Irises · Vincent van Gogh" },
  "painting.credit.cafe-terrace": { page: "home", label: "Café Terrace credit", text: "Café Terrace at Night · Vincent van Gogh" },
  "painting.credit.sunflowers": { page: "home", label: "Sunflowers credit", text: "Sunflowers · Vincent van Gogh" },
  "work.domains.options": { page: "work", label: "Shared domain list", text: domains.join("\n"), hint: "One domain per line. Shared by project, About, and blog editors." },
  "work.domains.add": { page: "work", label: "Add domain button", text: "Add domain" },
  "work.domains.placeholder": { page: "work", label: "New domain placeholder", text: "New domain name" },
  "work.domains.saving": { page: "work", label: "Domain saving status", text: "Adding..." },
  "work.domains.error": { page: "work", label: "Domain error", text: "Could not load or save domains. Please try again." },
  "work.domains.help": { page: "work", label: "Shared domain help", text: "New domains are shared across editors. Save this item to apply your selection." },
  "painting.credit.starry-night": {"page": "home", "label": "Whimsy painting credit", "text": "The Starry Night · Vincent van Gogh"},
  "painting.credit.monet-about": {"page": "about", "label": "Whimsy painting credit", "text": "Irises · Claude Monet"},
  "painting.credit.monet-work": {"page": "work", "label": "Whimsy painting credit", "text": "Poppy Field (Giverny) · Claude Monet"},
  "painting.credit.monet-blog": {"page": "blog", "label": "Whimsy painting credit", "text": "The Artist's House at Argenteuil · Claude Monet"},
  "painting.credit.monet-technical": {"page": "technical", "label": "Whimsy painting credit", "text": "Water Lily Pond · Claude Monet"},
  "painting.credit.monet-poems": {"page": "poems", "label": "Whimsy painting credit", "text": "Water Lily Pond · Claude Monet"},
  "painting.credit.monet-photos": {"page": "photography", "label": "Whimsy painting credit", "text": "Water Lilies · Claude Monet"},
  "painting.credit.monet-contact": {"page": "contact", "label": "Whimsy painting credit", "text": "Water Lilies (1916-1919) · Claude Monet"},

  "home.whimsy.nameLabel": {"page": "home", "label": "Name button label", "text": "Rishika, toggle secret painting mode"},
  "blog.search.placeholder": { page: "technical", label: "article search: hint in the box", text: "search by meaning… 'keep an AI honest', 'hospital scans', 'memory'" },
  "blog.search.label": { page: "technical", label: "article search: name read aloud", text: "search articles by meaning" },
  "blog.search.results": { page: "technical", label: "article search: heading over the results", text: "best matches for “{query}”" },
  "blog.search.looking": { page: "technical", label: "article search: while it looks", text: "looking through the notebook… 📓" },
  "blog.search.none": { page: "technical", label: "article search: nothing found", text: "nothing written about that yet ✦" },
  "blog.shelf.all": { page: "technical", label: "topic buttons: show everything", text: "All" },
  "blog.shelf.built": { page: "technical", label: "shelf: projects and this site", text: "🛠️ Things I have built" },
  "blog.shelf.built.note": { page: "technical", label: "caption: projects and this site", text: "Go deep into my mind, and through my thought process on how I built these things." },
  "blog.shelf.prep": { page: "technical", label: "shelf: guides for learning a subject", text: "🎯 Things I am learning" },
  "blog.shelf.prep.note": { page: "technical", label: "caption: guides for learning a subject", text: "Guides I write while preparing for interviews, so the basics really stick." },
  "blog.shelf.thoughts": { page: "technical", label: "shelf: interesting things in tech", text: "💭 Things I find interesting" },
  "blog.shelf.thoughts.note": { page: "technical", label: "caption: interesting things in tech", text: "Ideas in tech that made me stop and look closer, not necessarily about AI." },
  "blog.card.code": { page: "technical", label: "article card: link to its code on GitHub", text: "code on GitHub ↗" },
  "blog.topic.label": { page: "technical", label: "topic buttons: line above them", text: "🔖 filter by topic" },
  "blog.map.title": { page: "technical", label: "article map: heading", text: "🗺️ A map of my articles" },
  "blog.map.note": { page: "technical", label: "article map: line under the heading", text: "Left to right is the tech, bottom to top is what it's about. The closer two articles are, the more they share. Pick one to see what it is." },
  "blog.map.left": { page: "technical", label: "article map: left end (tech)", text: "software and systems" },
  "blog.map.right": { page: "technical", label: "article map: right end (tech)", text: "models and data" },
  "blog.map.top": { page: "technical", label: "article map: top end (subject)", text: "people and their work" },
  "blog.map.bottom": { page: "technical", label: "article map: bottom end (subject)", text: "how AI itself works" },
  "blog.map.read": { page: "technical", label: "article map: link on an article", text: "read it ↗" },
  "blog.map.how": { page: "technical", label: "article map: how it works, under the map", text: "AI sums up each article's tech and subject, then embeddings and PCA find its place." },
  "blog.shelf.one": { page: "technical", label: "shelves: a single article", text: "1 article" },
  "blog.shelf.count": { page: "technical", label: "shelves: number of articles", text: "{count} articles" },
  "blog.az": { page: "technical", label: "shelf: The A-Z Series", text: "📚 The A-Z Series" },
  "blog.az.note": { page: "technical", label: "caption: The A-Z Series", text: "A combination of my notes, papers and articles, turned into blogs to understand each topic better. I use AI to structure the content." },
  "blog.az.next": { page: "technical", label: "The A-Z Series: line after the topics to come", text: "coming soon" },
  "blog.az.topics": { page: "technical", label: "The A-Z Series: topics to come, with commas between, named like the filter buttons (each one leaves by itself once its first part is out)", text: "NLP, High Performance Machine Learning, Generative AI, Causal Inference, Statistical Modeling" },
  "blog.series.note": { page: "technical", label: "caption: any other series ({topic} is what it covers)", text: "A start to finish series: all you need to know about {topic}, in one place." },
  "blog.series.progress": { page: "technical", label: "series: parts published", text: "{count} of {total} parts out" },
  "blog.series.map": { page: "technical", label: "series: open the flow chart", text: "see all {total} as a flow chart →" },
  "blog.series.shelf": { page: "technical", label: "series: back from the flow chart", text: "back to a shelf" },
  "blog.series.hint": { page: "technical", label: "series: line above the flow chart", text: "pick a number to read it on Substack ↗" },
  "blog.series.soon": { page: "technical", label: "series: part not out yet", text: "coming soon" },
  "blog.series.part": { page: "technical", label: "series label on a single post", text: "{series} · part {number}" },
  "blog.art.technical.count": {"page": "blog", "label": "technical scene count", "text": "{count} articles · one koi each, one per series"},
  "blog.art.technical.grouped": {"page": "blog", "label": "technical grouped scene count", "text": "{count} articles · each koi holds up to {unit}"},
  "blog.art.poems.count": {"page": "blog", "label": "poems scene count", "text": "{count} poems · one star for each"},
  "blog.art.poems.grouped": {"page": "blog", "label": "poems grouped scene count", "text": "{count} poems · each star holds up to {unit}"},
  "blog.art.photography.count": {"page": "blog", "label": "photography scene count", "text": "{count} photos · one lit window for each"},
  "blog.art.photography.grouped": {"page": "blog", "label": "photography grouped scene count", "text": "{count} photos · each lit window holds up to {unit}"},
  "home.whimsy.icon": {page: "home", label: "Whimsy wand icon", text: "🪄"},
  "home.whimsy.label": {page: "home", label: "Whimsy toggle label", text: "Whimsy"},
  "home.whimsy.on": {page: "home", label: "Enable Whimsy tooltip", text: "Turn on Whimsy mode"},
  "home.whimsy.off": {page: "home", label: "Disable Whimsy tooltip", text: "Return to the original theme"},
  "home.sky.still": { page: "home", label: "Reduced motion sky note", text: "A still sky, honoring your reduced-motion setting." },
  "home.sky.hint": { page: "home", label: "Interactive sky hint", text: "Move or drag across the painting to swirl the sky like liquid." },
  "home.sky.stir": { page: "home", label: "Stir sky button", text: "Stir the stars" },
  "home.sky.pause": { page: "home", label: "Pause sky button", text: "Pause sky" },
  "home.sky.play": { page: "home", label: "Resume sky button", text: "Wake the sky" },
  "analytics.title": { page: "analytics", label: "title", text: "who came by?" },
  "analytics.private": { page: "analytics", label: "private", text: "just for you" },
  "analytics.people": { page: "analytics", label: "people", text: "👋 People" },
  "analytics.peopleHint": { page: "analytics", label: "peopleHint", text: "since {date}" },
  "analytics.peopleNote": { page: "analytics", label: "peopleNote", text: "People are counted by browser, so someone on a phone and a laptop counts twice. Your own visits aren't counted." },
  "analytics.visits": { page: "analytics", label: "visits", text: "🚪 Visits" },
  "analytics.visitsHint": { page: "analytics", label: "visitsHint", text: "{count} were someone coming back" },
  "analytics.week": { page: "analytics", label: "week", text: "📅 Last 7 days" },
  "analytics.weekHint": { page: "analytics", label: "weekHint", text: "visits, {count} in the 7 days before" },
  "analytics.resume": { page: "analytics", label: "resume", text: "📄 Résumé" },
  "analytics.resumeHint": { page: "analytics", label: "resumeHint", text: "clicks to open it" },
  "analytics.daily": { page: "analytics", label: "daily", text: "Visits each day" },
  "analytics.range": { page: "analytics", label: "range", text: "how many days to show" },
  "analytics.days14": { page: "analytics", label: "days14", text: "14 days" },
  "analytics.days30": { page: "analytics", label: "days30", text: "30 days" },
  "analytics.window": { page: "analytics", label: "window", text: "{count} visits in the last {days} days" },
  "analytics.day": { page: "analytics", label: "day", text: "Visits on {date}: {count}" },
  "analytics.flow": { page: "analytics", label: "flow", text: "The path people take" },
  "analytics.flow.step1": { page: "analytics", label: "flow.step1", text: "They start on" },
  "analytics.flow.step2": { page: "analytics", label: "flow.step2", text: "Then open" },
  "analytics.flow.step3": { page: "analytics", label: "flow.step3", text: "And then" },
  "analytics.flow.other": { page: "analytics", label: "flow.other", text: "other pages" },
  "analytics.flow.one": { page: "analytics", label: "flow.one", text: "{count} of the last {total} visits looked at one page and left." },
  "analytics.flow.next": { page: "analytics", label: "flow.next", text: "From {from}, people usually go to {to}." },
  "analytics.flow.step4": { page: "analytics", label: "flow.step4", text: "And then" },
  "analytics.flow.tap": { page: "analytics", label: "flow.tap", text: "Tap a page to see who went through it." },
  "analytics.flow.picked": { page: "analytics", label: "flow.picked", text: "{page}: {count} visits, {left} of them ended here." },
  "analytics.flow.clear": { page: "analytics", label: "flow.clear", text: "show all" },
  "analytics.flow.country": { page: "analytics", label: "flow.country", text: "which country" },
  "analytics.flow.everyone": { page: "analytics", label: "flow.everyone", text: "Everyone" },
  "analytics.flow.more": { page: "analytics", label: "flow.more", text: "+{count} more" },
  "analytics.who": { page: "analytics", label: "who", text: "Who took which path" },
  "analytics.who.hint": { page: "analytics", label: "who.hint", text: "One row is one visit, newest first. Times are New York time." },
  "analytics.who.unknown": { page: "analytics", label: "who.unknown", text: "Place unknown" },
  "analytics.who.more": { page: "analytics", label: "who.more", text: "show more" },
  "analytics.routes": { page: "analytics", label: "routes", text: "Most common paths" },
  "analytics.from": { page: "analytics", label: "from", text: "Where they come from" },
  "analytics.unknown": { page: "analytics", label: "unknown", text: "{count} more visits didn't say: a typed address, a link in a PDF or an app." },
  "analytics.did": { page: "analytics", label: "did", text: "What they do" },
  "analytics.roles": { page: "analytics", label: "roles", text: "Roles picked: {roles}" },
  "analytics.pages": { page: "analytics", label: "pages", text: "What they open" },
  "analytics.pagesHint": { page: "analytics", label: "pagesHint", text: "times opened, and how long people stay" },
  "analytics.stay": { page: "analytics", label: "stay", text: "{time} each" },
  "analytics.where": { page: "analytics", label: "where", text: "Where they are" },
  "analytics.devices": { page: "analytics", label: "devices", text: "{computers}% on a computer, {phones}% on a phone or tablet" },
  "analytics.questions": { page: "analytics", label: "questions", text: "What they ask Pebble" },
  "analytics.searches": { page: "analytics", label: "searches", text: "What they search for" },
  "analytics.more": { page: "analytics", label: "more", text: "show all {count}" },
  "analytics.less": { page: "analytics", label: "less", text: "show fewer" },
  "analytics.empty": { page: "analytics", label: "empty", text: "nothing yet ✦" },
  "analytics.details": { page: "analytics", label: "details", text: "More numbers" },
  "analytics.updated": { page: "analytics", label: "updated", text: "last visit {date}" },
  "analytics.never": { page: "analytics", label: "never", text: "no visits yet" },
  "analytics.refresh": { page: "analytics", label: "refresh", text: "refresh" },
  "analytics.refreshing": { page: "analytics", label: "refreshing", text: "refreshing…" },
  "analytics.preview": { page: "analytics", label: "preview", text: "see it with made-up data" },
  "analytics.sample": { page: "analytics", label: "sample", text: "Made-up data, only on your computer." },
  "analytics.previewFilled": { page: "analytics", label: "previewFilled", text: "show sample data" },
  "analytics.previewEmpty": { page: "analytics", label: "previewEmpty", text: "show it empty" },
  "analytics.action.resume": { page: "analytics", label: "action.resume", text: "Opened your résumé" },
  "analytics.action.form": { page: "analytics", label: "action.form", text: "Sent a form" },
  "analytics.action.role": { page: "analytics", label: "action.role", text: "Picked a role on the recruiter page" },
  "analytics.action.email": { page: "analytics", label: "action.email", text: "Clicked your email" },
  "analytics.action.demo": { page: "analytics", label: "action.demo", text: "Opened a live demo" },
  "analytics.action.results": { page: "analytics", label: "action.results", text: "Opened a results page" },
  "analytics.action.outbound": { page: "analytics", label: "action.outbound", text: "Followed another link" },
  "analytics.action.inbox": { page: "analytics", label: "action.inbox", text: "Asked for your résumé by email" },
  "analytics.action.emailed": { page: "analytics", label: "action.emailed", text: "Got your résumé by email" },
  "analytics.action.posting": { page: "analytics", label: "action.posting", text: "Matched a job posting" },
  "analytics.action.print": { page: "analytics", label: "action.print", text: "Printed or saved a page" },
  "analytics.action.install": { page: "analytics", label: "action.install", text: "Installed the site as an app" },
  "analytics.action.app": { page: "analytics", label: "action.app", text: "Came back in the installed app" },
  "analytics.home": {"page": "analytics", "label": "home", "text": "Home"},
  "analytics.page.about": {"page": "analytics", "label": "page.about", "text": "About"},
  "analytics.page.work": {"page": "analytics", "label": "page.work", "text": "Work"},
  "analytics.page.contact": {"page": "analytics", "label": "page.contact", "text": "Contact"},
  "analytics.page.blog": {"page": "analytics", "label": "page.blog", "text": "Blog"},
  "analytics.page.blog/poems": {"page": "analytics", "label": "page.blog/poems", "text": "Poems"},
  "analytics.page.blog/photography": {"page": "analytics", "label": "page.blog/photography", "text": "Photography"},
  "analytics.page.blog/technical": {"page": "analytics", "label": "page.blog/technical", "text": "Technical Blogs"},
  "analytics.page.blog/technical/under-the-hood": {"page": "analytics", "label": "page.blog/technical/under-the-hood", "text": "Inside this portfolio"},
  "analytics.page.now": {"page": "analytics", "label": "page.now", "text": "Now"},
  "analytics.page.recruiter": {"page": "analytics", "label": "page.recruiter", "text": "Recruiter"},
  "analytics.action.github": { page: "analytics", label: "action.github", text: "Opened your GitHub" },
  "analytics.action.linkedin": { page: "analytics", label: "action.linkedin", text: "Opened your LinkedIn" },
  "analytics.action.substack": { page: "analytics", label: "action.substack", text: "Opened your Substack" },
  "analytics.action.search": { page: "analytics", label: "action.search", text: "Used the site search" },
  "analytics.action.copy": { page: "analytics", label: "action.copy", text: "Copied your email address" },
  "analytics.page.resume/print": { page: "analytics", label: "page.resume/print", text: "Résumé page" },



  "chat.name": {"page": "home", "label": "Pebble: name", "text": "Pebble"},
  "chat.subtitle": {"page": "home", "label": "Pebble: subtitle", "text": "Rishika’s little guide"},
  "chat.launcher": {"page": "home", "label": "Pebble: launcher", "text": "Ask Pebble"},
  "chat.close": {"page": "home", "label": "Pebble: close", "text": "Close"},
  "chat.openLabel": {"page": "home", "label": "Pebble: openLabel", "text": "Open chat with Pebble"},
  "chat.closeLabel": {"page": "home", "label": "Pebble: closeLabel", "text": "Close chat with Pebble"},
  "chat.greeting": {"page": "home", "label": "Pebble: greeting", "text": "Hi, I’m Pebble! Curious about Rishika’s projects, writing, or work?"},
  "chat.placeholder": {"page": "home", "label": "Pebble: placeholder", "text": "Ask Pebble something…"},
  "chat.inputLabel": {"page": "home", "label": "Pebble: inputLabel", "text": "Your question for Pebble"},
  "chat.send": {"page": "home", "label": "Pebble: send", "text": "Send"},
  "chat.thinking": {"page": "home", "label": "Pebble: thinking", "text": "Pebble is thinking…"},
  "chat.unavailable": {"page": "home", "label": "Pebble: unavailable", "text": "My chat brain isn’t switched on for this deploy yet. ✦"},
  "chat.limited": {"page": "home", "label": "Pebble: limited", "text": "I’ve answered a lot of questions today! Try again tomorrow, or say hello through the contact page ✦"},
  "chat.error": {"page": "home", "label": "Pebble: error", "text": "Oops, something floated away. Try again in a moment? ✦"},
  "chat.unknown": {"page": "home", "label": "Pebble: unknown", "text": "I’m not sure about that one. The Contact page is the best way to reach Rishika. ✦"},
  "chat.starter.health": {"page": "home", "label": "Pebble: starter.health", "text": "What has Rishika worked on in healthcare?"},
  "chat.starter.llm": {"page": "home", "label": "Pebble: starter.llm", "text": "Tell me about her LLM experience"},
  "chat.starter.study": {"page": "home", "label": "Pebble: starter.study", "text": "Where did she study?"},
  "chat.starter.skills": {"page": "home", "label": "Pebble: starter.skills", "text": "What are her strongest skills?"},

  "poems.tagline": {
    "page": "poems",
    "label": "tagline",
    "text": "The sky outside is part of the poetry inside."
  },
  "poems.sky.label": {
    "page": "poems",
    "label": "sky label",
    "text": "A little moonlight and stargazing"
  },
  "poems.moon.eyebrow": {
    "page": "poems",
    "label": "moon eyebrow",
    "text": "a companion for your thoughts"
  },
  "poems.moon.title": {
    "page": "poems",
    "label": "moon title",
    "text": "Under the same moon."
  },
  "poems.moon.loading": {
    "page": "poems",
    "label": "moon loading",
    "text": "Finding the moon…"
  },
  "poems.sky.eyebrow": {
    "page": "poems",
    "label": "sky eyebrow",
    "text": "a window into the universe"
  },
  "poems.sky.title": {
    "page": "poems",
    "label": "sky title",
    "text": "A little stargazing."
  },
  "poems.sky.location": {
    "page": "poems",
    "label": "sky location",
    "text": "Looking up from"
  },
  "poems.sky.loading": {
    "page": "poems",
    "label": "sky loading",
    "text": "Finding the stars…"
  },
  "poems.sky.frame": {
    "page": "poems",
    "label": "sky frame",
    "text": "Interactive Stellarium planetarium over {city}"
  },
  "poems.sky.note": {
    "page": "poems",
    "label": "sky note",
    "text": "A simulated sky. Explore constellations, atmosphere, and time using the controls."
  },
  "poems.sky.help": {
    "page": "poems",
    "label": "sky help",
    "text": "Drag to look around, scroll to zoom."
  },
  "poems.sky.open": {
    "page": "poems",
    "label": "sky open",
    "text": "Open full sky ↗"
  },
  "poems.sky.credit": {
    "page": "poems",
    "label": "sky credit",
    "text": "Stellarium Web"
  },
  "poems.moon.alt": {
    "page": "poems",
    "label": "moon alt",
    "text": "NASA rendering of the Moon for the displayed hour"
  },
  "poems.moon.phase": {
    "page": "poems",
    "label": "moon phase",
    "text": "Currently: {phase}."
  },
  "poems.moon.making": {
    "page": "poems",
    "label": "moon making",
    "text": "Also currently: making things."
  },
  "poems.moon.lit": {
    "page": "poems",
    "label": "moon lit",
    "text": "{percent}% illuminated"
  },
  "poems.moon.approximate": {
    "page": "poems",
    "label": "moon approximate",
    "text": "About {percent}% illuminated"
  },
  "poems.moon.credit": {
    "page": "poems",
    "label": "moon credit",
    "text": "NASA / Goddard lunar rendering ↗"
  },
  "poems.moon.unavailable": {
    "page": "poems",
    "label": "moon unavailable",
    "text": "Approximate phase; NASA imagery unavailable."
  },
  "poems.moon.fetching": {
    "page": "poems",
    "label": "moon fetching",
    "text": "Loading NASA moon imagery…"
  },
  "poems.gate.title": {
    "page": "poems",
    "label": "gate title",
    "text": "this little room is locked"
  },
  "poems.gate.hint": {
    "page": "poems",
    "label": "gate hint",
    "text": "whisper the secret word to come in ✦"
  },
  "poems.gate.placeholder": {
    "page": "poems",
    "label": "gate placeholder",
    "text": "secret word…"
  },
  "poems.gate.label": {
    "page": "poems",
    "label": "gate label",
    "text": "Secret word"
  },
  "poems.gate.button": {
    "page": "poems",
    "label": "gate button",
    "text": "knock ✦"
  },
  "poems.gate.busy": {
    "page": "poems",
    "label": "gate busy",
    "text": "knocking…"
  },
  "poems.gate.error": {
    "page": "poems",
    "label": "gate error",
    "text": "Hmm, try again ✦"
  },
  "poems.gate.network": {
    "page": "poems",
    "label": "gate network",
    "text": "Something went sideways. Try again?"
  },
  "contact.animal.eyebrow": {
    "page": "contact",
    "label": "eyebrow",
    "text": "a little visitor"
  },
  "contact.animal.title": {
    "page": "contact",
    "label": "title",
    "text": "Someone says"
  },
  "contact.animal.dog": {
    "page": "contact",
    "label": "dog",
    "text": "woof."
  },
  "contact.animal.cat": {
    "page": "contact",
    "label": "cat",
    "text": "meow."
  },
  "contact.animal.hello": {
    "page": "contact",
    "label": "hello",
    "text": "hello."
  },
  "contact.animal.urge": {
    "page": "contact",
    "label": "line under the pet photo, before the site link",
    "text": "Legally, you can't pet them until you've visited"
  },
  "contact.animal.urge.url": {
    "page": "contact",
    "label": "site the pet recommends",
    "text": "https://prajesh.tech/"
  },
  "contact.animal.urge.after": {
    "page": "contact",
    "label": "line under the pet photo, after the site link",
    "text": ""
  },
  "contact.animal.alt": {
    "page": "contact",
    "label": "alt",
    "text": "A {animal} stopping by to say hello"
  },
  "contact.animal.error": {
    "page": "contact",
    "label": "error",
    "text": "Our little visitor is taking a nap. Try again."
  },
  "contact.animal.missing": {
    "page": "contact",
    "label": "missing",
    "text": "This photo wandered off. Meet someone else?"
  },
  "contact.animal.loading": {
    "page": "contact",
    "label": "loading",
    "text": "Finding a friendly face…"
  },
  "contact.animal.caption": {
    "page": "contact",
    "label": "caption",
    "text": "Today's visitor: a {animal}. Happy you're here."
  },
  "contact.animal.busy": {
    "page": "contact",
    "label": "busy",
    "text": "On the way…"
  },
  "contact.animal.next": {
    "page": "contact",
    "label": "next",
    "text": "Who’s next? ↻"
  },
  "contact.animal.credit": {
    "page": "contact",
    "label": "credit",
    "text": "Photos: {source} ↗"
  },
  "contact.guestbook.wall": {
    "page": "contact",
    "label": "wall",
    "text": "Little notes from visitors 🌸"
  },
  "contact.guestbook.loading": {
    "page": "contact",
    "label": "loading",
    "text": "opening the book… ✦"
  },
  "contact.guestbook.sign": {
    "page": "contact",
    "label": "sign",
    "text": "sign"
  },
  "contact.guestbook.busy": {
    "page": "contact",
    "label": "busy",
    "text": "signing…"
  },
  "contact.guestbook.thanks": {
    "page": "contact",
    "label": "thanks",
    "text": "thanks for signing 🌸"
  },
  "contact.guestbook.limit": {
    "page": "contact",
    "label": "limit",
    "text": "the guestbook has had a lot of notes from here today, come back tomorrow? 🌸"
  },
  "contact.guestbook.error": {
    "page": "contact",
    "label": "error",
    "text": "hmm, that didn't go through, try again?"
  },
  "contact.guestbook.network": {
    "page": "contact",
    "label": "network",
    "text": "something wobbled, try again?"
  },
  "contact.guestbook.anonymous": {
    "page": "contact",
    "label": "anonymous",
    "text": "someone"
  },
  "photography.garden.intro": {
    "page": "photography",
    "label": "intro",
    "text": "A little patch of internet, grown together."
  },
  "photography.garden.error": {
    "page": "photography",
    "label": "error",
    "text": "The garden couldn't load. Refresh to try again."
  },
  "photography.garden.success": {
    "page": "photography",
    "label": "success",
    "text": "A little flower from you. The garden is happier already."
  },
  "photography.garden.failed": {
    "page": "photography",
    "label": "failed",
    "text": "Couldn't plant. Please try again."
  },
  "photography.garden.eyebrow": {
    "page": "photography",
    "label": "eyebrow",
    "text": "a little guestbook, in bloom"
  },
  "photography.garden.badge": {
    "page": "photography",
    "label": "badge",
    "text": "grown by visitors"
  },
  "photography.garden.title": {
    "page": "photography",
    "label": "title",
    "text": "Leave a little life behind."
  },
  "photography.garden.caption": {
    "page": "photography",
    "label": "caption",
    "text": "You wandered through my photographs. Plant a flower to say you were here."
  },
  "photography.garden.count": {
    "page": "photography",
    "label": "count",
    "text": "{count} little hellos growing here"
  },
  "photography.garden.empty": {
    "page": "photography",
    "label": "empty",
    "text": "The first flower could be yours"
  },
  "photography.garden.loading": {
    "page": "photography",
    "label": "loading",
    "text": "Opening the garden…"
  },
  "photography.garden.planted": {
    "page": "photography",
    "label": "planted",
    "text": "A visitor planted {flower}"
  },
  "photography.garden.choose": {
    "page": "photography",
    "label": "choose",
    "text": "Choose a flower"
  },
  "photography.garden.busy": {
    "page": "photography",
    "label": "busy",
    "text": "Taking root…"
  },
  "photography.garden.button": {
    "page": "photography",
    "label": "button",
    "text": "Plant a little flower"
  },
  "photography.garden.note": {
    "page": "photography",
    "label": "note",
    "text": "These flowers belong to everyone who stopped by."
  },
  "photography.garden.limit": {
    "page": "photography",
    "label": "limit",
    "text": "The garden shows the latest 80 flowers."
  },
  "photography.garden.pink": {
    "page": "photography",
    "label": "pink",
    "text": "pink cosmos"
  },
  "photography.garden.lavender": {
    "page": "photography",
    "label": "lavender",
    "text": "lavender daisy"
  },
  "photography.garden.gold": {
    "page": "photography",
    "label": "gold",
    "text": "golden buttercup"
  },
  "blog.art.technical.title": {
    "page": "blog",
    "label": "technical title",
    "text": "Technical Blogs"
  },
  "blog.art.poems.title": {
    "page": "blog",
    "label": "poems title",
    "text": "Poems"
  },
  "blog.art.photography.title": {
    "page": "blog",
    "label": "photography title",
    "text": "Photography"
  },
  "blog.art.technical.label": {
    "page": "blog",
    "label": "technical label",
    "text": "01 / curiosity"
  },
  "blog.art.poems.label": {
    "page": "blog",
    "label": "poems label",
    "text": "02 / feeling"
  },
  "blog.art.photography.label": {
    "page": "blog",
    "label": "photography label",
    "text": "03 / noticing"
  },
  "blog.art.solar": {
    "page": "blog",
    "label": "solar",
    "text": "A SMALL UNIVERSE OF WORDS"
  },
  "blog.art.locked": {
    "page": "blog",
    "label": "locked",
    "text": "password protected"
  },
  "photography.photo.open": {
    "page": "photography",
    "label": "open",
    "text": "Open photo: {caption}"
  },
  "photography.photo.close": {
    "page": "photography",
    "label": "close",
    "text": "Close photo"
  },
  "photography.photo.untitled": {
    "page": "photography",
    "label": "untitled",
    "text": "untitled ✦"
  },
  "poems.phase.new_moon": {
    "page": "poems",
    "label": "moon phase: new moon",
    "text": "new moon"
  },
  "poems.phase.waxing_crescent": {
    "page": "poems",
    "label": "moon phase: waxing crescent",
    "text": "waxing crescent"
  },
  "poems.phase.first_quarter": {
    "page": "poems",
    "label": "moon phase: first quarter",
    "text": "first quarter"
  },
  "poems.phase.waxing_gibbous": {
    "page": "poems",
    "label": "moon phase: waxing gibbous",
    "text": "waxing gibbous"
  },
  "poems.phase.full_moon": {
    "page": "poems",
    "label": "moon phase: full moon",
    "text": "full moon"
  },
  "poems.phase.waning_gibbous": {
    "page": "poems",
    "label": "moon phase: waning gibbous",
    "text": "waning gibbous"
  },
  "poems.phase.last_quarter": {
    "page": "poems",
    "label": "moon phase: last quarter",
    "text": "last quarter"
  },
  "poems.phase.waning_crescent": {
    "page": "poems",
    "label": "moon phase: waning crescent",
    "text": "waning crescent"
  },
  "poems.city.New_York": {
    "page": "poems",
    "label": "sky city: New York",
    "text": "New York"
  },
  "poems.city.London": {
    "page": "poems",
    "label": "sky city: London",
    "text": "London"
  },
  "poems.city.Hyderabad": {
    "page": "poems",
    "label": "sky city: Hyderabad",
    "text": "Hyderabad"
  },
  "poems.city.Tokyo": {
    "page": "poems",
    "label": "sky city: Tokyo",
    "text": "Tokyo"
  },
  "poems.city.Sydney": {
    "page": "poems",
    "label": "sky city: Sydney",
    "text": "Sydney"
  },
  "contact.garden.title": {
    "page": "contact",
    "label": "guest garden title",
    "text": "A garden of little hellos."
  },
  "contact.garden.intro": {
    "page": "contact",
    "label": "guest garden intro",
    "text": "A little garden of hellos. Tap a butterfly to read a note."
  },
  "contact.garden.introWhimsy": {
    "page": "contact",
    "label": "guest garden intro, whimsy mode",
    "text": "A little forest of hellos. Tap an animal to read a note."
  },
  "contact.garden.emptyWhimsy": {
    "page": "contact",
    "label": "guest garden empty, whimsy mode",
    "text": "The first animal could carry your hello. Leave a note above."
  },
  "contact.garden.count": {
    "page": "contact",
    "label": "guest garden count",
    "text": "{count} notes in bloom"
  },
  "contact.garden.garden": {
    "page": "contact",
    "label": "guest garden garden",
    "text": "Flower garden"
  },
  "contact.garden.empty": {
    "page": "contact",
    "label": "guest garden empty",
    "text": "The first butterfly could carry your hello. Leave a note above."
  },
  "contact.garden.open": {
    "page": "contact",
    "label": "guest garden open",
    "text": "Read the note from {name}"
  },
  "contact.garden.close": {
    "page": "contact",
    "label": "guest garden close",
    "text": "Close note"
  },
  "contact.garden.error": {
    "page": "contact",
    "label": "guest garden error",
    "text": "The garden is resting. We will try again shortly."
  },
  "contact.garden.mood.sweet": {
    "page": "contact",
    "label": "flower mood sweet",
    "text": "sweet"
  },
  "contact.garden.mood.excited": {
    "page": "contact",
    "label": "flower mood excited",
    "text": "excited"
  },
  "contact.garden.mood.curious": {
    "page": "contact",
    "label": "flower mood curious",
    "text": "curious"
  },
  "contact.garden.mood.funny": {
    "page": "contact",
    "label": "flower mood funny",
    "text": "funny"
  },
  "contact.garden.mood.kind": {
    "page": "contact",
    "label": "flower mood kind",
    "text": "kind"
  },
  "contact.garden.mood.proud": {
    "page": "contact",
    "label": "flower mood proud",
    "text": "proud"
  },
  "photography.guestGarden.title": {
    "page": "photography",
    "label": "guest garden title",
    "text": "Leave a little hello in bloom."
  },
  "photography.guestGarden.note": {
    "page": "photography",
    "label": "guest garden note",
    "text": "The visitor garden is full of little hellos. Leave a note and a butterfly will carry it."
  },
  "photography.guestGarden.link": {
    "page": "photography",
    "label": "guest garden link",
    "text": "Visit the guestbook garden ↗"
  },
  "contact.garden.flower.rose": {
    "page": "contact",
    "label": "Garden flower: rose",
    "text": "Rose"
  },
  "contact.garden.flower.sunflower": {
    "page": "contact",
    "label": "Garden flower: sunflower",
    "text": "Sunflower"
  },
  "contact.garden.flower.bluebell": {
    "page": "contact",
    "label": "Garden flower: bluebell",
    "text": "Bluebell"
  },
  "contact.garden.flower.poppy": {
    "page": "contact",
    "label": "Garden flower: poppy",
    "text": "Poppy"
  },
  "contact.garden.flower.cosmos": {
    "page": "contact",
    "label": "Garden flower: cosmos",
    "text": "Cosmos"
  },
  "contact.garden.flower.tulip": {
    "page": "contact",
    "label": "Garden flower: tulip",
    "text": "Tulip"
  },
  "contact.form.placeholder.name": {
    "page": "contact",
    "label": "Message form name",
    "text": "your name"
  },
  "contact.form.placeholder.email": {
    "page": "contact",
    "label": "Message form email",
    "text": "your email"
  },
  "contact.form.followup": {
    "page": "contact",
    "label": "Message form followup",
    "text": "I’ll get back to you soon."
  },
  "contact.form.sending": {
    "page": "contact",
    "label": "Message form sending",
    "text": "sending…"
  },
  "contact.form.error": {
    "page": "contact",
    "label": "Message form error",
    "text": "hmm, that didn’t go through. try again, or email me directly?"
  },
  "blog.featured.label": {
    "page": "blog",
    "label": "Featured article label",
    "text": "📌 featured"
  },
  "blog.featured.title": {
    "page": "blog",
    "label": "Featured article title",
    "text": "The Data Science Hiding in My Portfolio ✨"
  },
  "blog.featured.description": {
    "page": "blog",
    "label": "Featured article description",
    "text": "How does Pebble find an answer, and how does the guestbook pick a mood for your note? Try the live demos and see how I tested the AI behind each feature."
  },
  "blog.featured.link": {
    "page": "blog",
    "label": "Featured article link",
    "text": "read the tour →"
  },
  "blog.featured.substack": {
    "page": "blog",
    "label": "Featured article Substack link",
    "text": "read the article on Substack ↗"
  },
  "blog.featured.tag.rag": {
    "page": "blog",
    "label": "Featured article tag.rag",
    "text": "RAG"
  },
  "blog.featured.tag.embeddings": {
    "page": "blog",
    "label": "Featured article tag.embeddings",
    "text": "Embeddings"
  },
  "blog.featured.tag.zeroShot": {
    "page": "blog",
    "label": "Featured article tag.zeroShot",
    "text": "Zero-shot"
  },
  "blog.featured.tag.pca": {
    "page": "blog",
    "label": "Featured article tag.pca",
    "text": "PCA"
  },
  "blog.featured.tag.clustering": {
    "page": "blog",
    "label": "Featured article tag.clustering",
    "text": "Clustering"
  }
};

export const copyDefaults: Record<string, CopyBlock> = {
  ...featureCopyDefaults,
  "whimsy.sound.enter": { page: "artwork", label: "Whimsy entrance", text: "off" },
  "whimsy.sound.exit": { page: "artwork", label: "Whimsy exit", text: "off" },
  "whimsy.sound.volume": { page: "artwork", label: "Whimsy volume", text: "65" },
  "home.greeting": {
    page: "home",
    label: "greeting line",
    text: "hi, the internet! welcome to my little corner 🧋",
  },
  "home.intro": {
    page: "home",
    label: "intro paragraph",
    text: "Teaching computers new tricks in New York 🗽 as a Data Scientist. When I'm not wrangling data, you'll find me writing poetry, chasing good light, and filling my camera roll faster than my storage can handle.",
  },
  "about.bio": {
    page: "about",
    label: "bio (blank line starts a new paragraph, **text** = bold)",
    text: [
      "I'm Rishika, a Data Science master's student at **Columbia University**. I spend my days building models, asking questions, and staring at plots until they either reveal something useful or make me question my life choices.",
      "I'm interested in machine learning, LLM systems, causal inference, and using data to understand complex problems in healthcare, public policy, and beyond. Before Columbia, I studied Computer Science and Data Science at VIT and worked as a software engineer.",
      'Most of my favorite projects begin with a simple thought: "I wonder if..." Unfortunately, that thought is usually followed by three weeks of research, six notebooks, and a new GitHub repository.',
      "This website is where those adventures end up.",
    ].join("\n\n"),
  },
  "work.intro": {
    page: "work",
    label: "intro ({count} becomes the live project count)",
    text: "{count} things I've grown, from clinical LLM systems to causal studies to weekend ML experiments. New projects sprout here on their own as I push them to GitHub. The big blooms are below; pick a patch to wander through the rest.",
  },
  "work.galaxy.title": { page: "work", label: "embeddings galaxy heading", text: "🌌 the embeddings galaxy" },
  "work.galaxy.intro": {
    page: "work",
    label: "embeddings galaxy intro",
    text: "every project embedded and projected to 2D, so similar work sits close together. drop in something you care about and see where <em>you</em> land.",
  },
  "work.galaxy.placeholder": { page: "work", label: "galaxy input placeholder", text: "e.g. real-time ML on tiny devices" },
  "work.galaxy.cta": { page: "work", label: "galaxy submit button", text: "drop me in" },
  "work.galaxy.examples": {
    page: "work",
    label: "galaxy example chips (comma-separated)",
    text: "making LLMs run faster, computer vision on medical images, fairness in high-stakes decisions, causal inference, something with agents",
  },
  "work.galaxy.hint": {
    page: "work",
    label: "galaxy footnote",
    text: "Embedded with OpenAI, projected to 2D with PCA, colored by technical area. Your star is the same query embedding projected into the very same axes.",
  },
  "blog.intro": {
    page: "blog",
    label: "writing room intro",
    text: "Three little doors. One for curiosity, one for feelings, one for the moments I wanted to keep. They began as scattered notes, late-night thoughts, and photographs. Somehow, they all ended up here. ✨",
  },
  "blog.technical.intro": {
    page: "blog",
    label: "technical blogs tagline",
    text: "ideas that refused to stay inside a notebook 💡",
  },
  "photography.intro": {
    page: "photography",
    label: "photography tagline",
    text: "sunsets, sidewalks, and other things that caught my eye ✨",
  },
  "contact.intro": {
    page: "contact",
    label: "contact intro",
    text: "Whether it's a role, a research idea, a poem you loved, or just a nice photo of the sky, my inbox is always open.",
  },
  "blog.door.technical": { page: "blog", label: "technical door blurb", text: "a pond of ideas. follow one and see where it leads." },
  "blog.door.poems": { page: "blog", label: "poems door blurb", text: "little worlds of feeling, orbiting things I couldn’t quite say." },
  "blog.door.photography": { page: "blog", label: "photography door blurb", text: "a city of passing moments. a few I stopped to keep." },
  "now.intro": { page: "now", label: "intro line (the job-search line and its link live here too)", text: "a little corner of what I\u2019m building, learning, and loving lately. last tended: September 2026 \u2726<br><br>\ud83c\udf37 <b>available for full-time work from February 2027</b>, once my M.S. wraps up in December. hiring? <a href=\"/recruiter\">everything a recruiter needs, in one scroll \u2192</a>" },
  "now.working": { page: "now", label: "🌱 working on", text: "<ul><li><b>Teaching Assistant, Natural Language Processing (COMS 4705) @ Columbia:</b> office hours, grading, and walking students from tokenization and transformers through RLHF, agents, and evaluation.</li><li><b>Research @ Columbia Lamont-Doherty Earth Observatory (McKinley Group):</b> valuing individual ocean CO\u2082 observations with a Data Shapley framework, to find where sparse, expensive measurements would most improve the ocean carbon sink reconstructions behind the Global Carbon Budget.</li></ul>" },
  "now.learning": { page: "now", label: "📚 learning", text: "<ul><li><b>M.S. in Data Science at Columbia:</b> exploring Deep Learning, LLM Systems, Generative AI, Agentic AI, Robotics, Computer Vision, Causal Inference, and High-Performance Machine Learning.</li><li><b>Currently diving into</b> LLM evaluation, grounding, uncertainty estimation, and trustworthy AI.</li></ul>" },
  "now.tinkering": { page: "now", label: "🛠️ tinkering", text: "<ul><li><b>Building a Video LLM for surgical analytics</b>, experimenting with multimodal AI to understand procedures, extract structured events, and generate clinical insights.</li><li><b>Treating this website as my creative playground:</b> whimsical UI, custom editors, AI-powered features, and writing about how it is all built. Lately: a recruiter page that rearranges my r\u00e9sum\u00e9 for the role you pick, and emails it to you.</li></ul>" },
  "now.offclock": { page: "now", label: "🍵 off the clock", text: "<ul><li>Collecting museum tickets like souvenirs.</li><li>Slowly becoming the friend who makes suspiciously good coffee and matcha.</li><li>Teaching myself to read before reaching for my phone.</li><li>Chasing golden hour through the streets of New York.</li></ul>" },
  "now.tools": { page: "now", label: "tools (comma-separated)", text: "<p>Python, SQL, PyTorch, TensorFlow, scikit-learn, Pandas, NumPy, Databricks, PySpark, PostgreSQL, Docker, Git, Tableau, FastAPI, TypeScript</p>" },
  // ---- page titles & headings (editable everywhere) ----
  "home.name1": { page: "home", label: "name, line 1", text: "Rishika" },
  "home.name2": { page: "home", label: "name, line 2", text: "Mamidibathula" },
  "about.bio.full": { page: "about", label: "full bio link (shown when the bio is shortened)", text: "read the whole story" },
  "about.title": { page: "about", label: "page title", text: "the human behind the models 🦦" },
  "about.nav.education": { page: "about", label: "jump bar: education", text: "🎓 education" },
  "about.nav.skills": { page: "about", label: "jump bar: skills", text: "🛠️ skills" },
  "about.nav.work": { page: "about", label: "jump bar: work", text: "💼 work" },
  "about.nav.research": { page: "about", label: "jump bar: research", text: "🔬 research" },
  "about.nav.certifications": { page: "about", label: "jump bar: certifications", text: "📜 certifications" },
  "about.nav.teaching": { page: "about", label: "jump bar: teaching", text: "🍎 teaching" },
  "about.nav.volunteering": { page: "about", label: "jump bar: volunteering", text: "🤝 volunteering" },
  "about.heading.education": { page: "about", label: "education heading", text: "where curiosity took me 🎓" },
  "about.heading.skills": { page: "about", label: "skills heading", text: "things I tinker with 🛠️" },
  ...skillCopy,
  "about.skills.root": { page: "about", label: "skills tree root", text: "Data Science & Engineering" },
  "about.skills.analytics": { page: "about", label: "analytics branch", text: "Statistics & Analytics" },
  "about.skills.ai": { page: "about", label: "AI branch", text: "AI & Machine Learning" },
  "about.skills.systems": { page: "about", label: "systems branch", text: "Software & Systems" },
  "about.skills.expand": { page: "about", label: "expand skills button", text: "Expand all" },
  "about.skills.collapse": { page: "about", label: "collapse skills button", text: "Collapse all" },
  "about.skills.tree": { page: "about", label: "skills tree button", text: "Tree" },
  "about.skills.graph": { page: "about", label: "skills graph button", text: "Graph" },
  "about.heading.skills.sub": { page: "about", label: "skills subtitle", text: "little clusters of tools, all tangled together ✦" },
  "about.heading.work": { page: "about", label: "work heading", text: "where curiosity paid the bills 💼" },
  "about.heading.research": { page: "about", label: "research heading", text: "where curiosity became research 🔬" },
  "about.heading.certifications": { page: "about", label: "certifications heading", text: "where curiosity earned its stripes 📜" },
  "about.heading.teaching": { page: "about", label: "teaching heading (the courses she has TA'd)", text: "where curiosity got passed on 🍎" },
  "about.heading.volunteering": { page: "about", label: "volunteering heading (councils, networks and causes)", text: "where curiosity gave back 🤝" },
  "resume.subtitle": { page: "about", label: "printable resume subtitle line", text: "Data Scientist & ML Engineer · New York City" },
  "work.icons.credit": { page: "work", label: "pixel icon credit (their free plan asks for it)", text: "pixel icons by Icons8" },
  "work.title": { page: "work", label: "page title", text: "my little meadow of projects 🌱" },
  "blog.title": { page: "blog", label: "writing room title", text: "the writing room 📖" },
  "blog.technical.substack": { page: "technical", label: "line at the top, with the link to Substack", text: "All my articles are on <a href=\"https://rishika1099.substack.com\" target=\"_blank\" rel=\"noreferrer\">my Substack ↗</a>" },
  "blog.technical.title": { page: "blog", label: "technical blogs title", text: "technical blogs 📓" },
  "photography.title": { page: "photography", label: "page title", text: "photography 📷" },
  // Recruiter mode: a plain, one-scroll reading of the same material for
  // someone hiring for one specific role.
  "home.now": {
    page: "home",
    label: "the button pointing at the now page",
    text: "🧭 check what i'm working on now →",
  },
  "home.recruiter": {
    page: "home",
    label: "the button pointing recruiters at the short version",
    text: "👀 available for full-time work from Feb 2027 →",
  },
  "recruiter.title": {
    page: "recruiter",
    label: "page title (the emoji is part of it, change it here)",
    text: "For recruiters 🤝",
  },
  "recruiter.ask": {
    page: "recruiter",
    label: "the label before the role pills (it sits on their row)",
    text: "hiring for:",
  },
  "recruiter.availability": {
    page: "recruiter",
    label: "Earliest start date for all roles",
    text: "Available for full-time work from February 2027.",
  },
  "recruiter.intro": {
    page: "recruiter",
    label: "line under the title, before a role is picked",
    text: "I graduate in December 2026. Pick a role to see my most relevant projects, research and skills.",
  },
  "recruiter.summary.data-scientist": {
    page: "recruiter",
    label: "summary shown for Data Scientist",
    text: "Data Science MS at Columbia, working on causal inference, experimentation, and predictive models on healthcare and public-sector data. Comfortable owning a question end to end: framing it, building the model, and saying honestly what it can and cannot support.",
  },
  "recruiter.summary.ml-engineer": {
    page: "recruiter",
    label: "summary shown for Machine Learning Engineer",
    text: "Data Science MS at Columbia with a Computer Science degree and two years as a software engineer at Shell. Builds and ships models rather than notebooks: training and evaluation, inference optimisation on GPU, and pipelines that run on a schedule.",
  },
  "recruiter.summary.ai-engineer": {
    page: "recruiter",
    label: "summary shown for AI Engineer",
    text: "Data Science MS at Columbia, building LLM systems end to end: retrieval, agents, evaluation harnesses, and the guardrails around them. Research on clinical and human-rights LLM pipelines, and an early production LLM deployment in regulated pharma.",
  },
  "recruiter.summary.software-engineer": {
    page: "recruiter",
    label: "summary shown for Software Engineer",
    text: "Computer Science degree and two years shipping production software at Shell, now finishing a Data Science MS at Columbia. Comfortable owning a service end to end: the API, the pipeline behind it, the tests, and the deploy that puts it in front of people.",
  },
  "recruiter.summary.fde": {
    page: "recruiter",
    label: "summary shown for Forward Deployed Engineer",
    text: "Two years at Shell deploying forecasting pipelines across 12 business units, with the predictions landing in front of executives in Power BI and Power Apps. Since then, LLM systems that take manual work off the people doing it: drug-code mapping in regulated pharma at Novartis, and clinical chart abstraction and human-rights review at Columbia.",
  },
  "recruiter.summary.ai-pm": {
    page: "recruiter",
    label: "summary shown for AI Product Manager",
    text: "Builds the product and the case for it: discovery that starts from the job to be done, a success metric fixed before the results, and a decision at the end. Three AI products live, among them a refund-first complaint queue for banks and a lease check for NYC renters, plus the readout of a 64,000-customer email experiment.",
  },
  "recruiter.jd.label": {
    page: "recruiter",
    label: "job-description box heading",
    text: "Or tell me what you're looking for 🔎",
  },
  "recruiter.jd.hint": {
    page: "recruiter",
    label: "job-description box hint (one line, it sits under the bar)",
    text: "read, then matched against her projects and skills, gaps and all \u2726",
  },
  "recruiter.resume.download": {
    page: "recruiter",
    label: "download link under the resume preview",
    text: "⬇ download the PDF",
  },
  "recruiter.resume.page": {
    page: "recruiter",
    label: "link to the full-page resume, under the preview",
    text: "or open it as a page",
  },
  "recruiter.heading.resume": {
    page: "recruiter",
    label: "heading over the resume lines a posting selects",
    text: "From the résumé",
  },
  "recruiter.jd.placeholder": {
    page: "recruiter",
    label: "job-description box placeholder (kept short: it is one line)",
    text: "search by job description",
  },
  "recruiter.email.link": {
    page: "recruiter",
    label: "email form: the link beside the download links",
    text: "📧 send to inbox",
  },
  "recruiter.email.placeholder": {
    page: "recruiter",
    label: "email form: address box placeholder",
    text: "📧 your email",
  },
  "recruiter.email.send": {
    page: "recruiter",
    label: "email form: send button",
    text: "email me the résumé ✦",
  },
  "recruiter.email.sending": {
    page: "recruiter",
    label: "email form: while it sends",
    text: "sending ✦",
  },
  "recruiter.email.forposting": {
    page: "recruiter",
    label: "email form: which version goes, when the job description bar has something in it",
    text: "sends the version matched to the job description above",
  },
  "recruiter.email.forrole": {
    page: "recruiter",
    label: "email form: which version goes, on a role ({role} becomes the role's name)",
    text: "sends the {role} version",
  },
  "recruiter.email.forall": {
    page: "recruiter",
    label: "email form: which version goes, before a role or job description is chosen",
    text: "sends the whole résumé. Pick a role or search by job description above to tailor it",
  },
  "recruiter.email.note": {
    page: "recruiter",
    label: "email form: the line under it (say that you get a copy)",
    text: "Sent from resume@rishika-m.com with the PDF attached. Rishika gets a note of the request, posting included, so she can follow up.",
  },
  "recruiter.email.sent": {
    page: "recruiter",
    label: "email form: once it has sent",
    text: "sent ✦ it should reach your inbox in a minute (worth a peek in spam, just in case)",
  },
  "recruiter.email.bademail": {
    page: "recruiter",
    label: "email form: when the address looks wrong",
    text: "that address does not look quite right",
  },
  "recruiter.email.limit": {
    page: "recruiter",
    label: "email form: when a daily cap is reached",
    text: "that is as many as this form sends today, but the PDF is still a click away ✦",
  },
  "recruiter.email.error": {
    page: "recruiter",
    label: "email form: when sending fails",
    text: "that did not send. try again, or grab the PDF instead?",
  },
  "recruiter.email.subject": {
    page: "recruiter",
    label: "résumé email: subject (the role is added after it)",
    text: "Rishika Mamidibathula's résumé",
  },
  "recruiter.email.intro": {
    page: "recruiter",
    label: "résumé email: opening line",
    text: "Hi, and thank you for stopping by my portfolio!",
  },
  "recruiter.email.attached": {
    page: "recruiter",
    label: "résumé email: the line about the attachment",
    text: "My résumé is attached as a PDF. Below are the parts of it most worth your time.",
  },
  "recruiter.email.highlights": {
    page: "recruiter",
    label: "résumé email: heading over the chosen lines (the role is added after it)",
    text: "Where to start",
  },
  "recruiter.email.pagebutton": {
    page: "recruiter",
    label: "résumé email: button to the recruiter page",
    text: "see it on my site",
  },
  "recruiter.email.printbutton": {
    page: "recruiter",
    label: "résumé email: button to the résumé as a page",
    text: "read the résumé as a page",
  },
  "recruiter.email.signoff": {
    page: "recruiter",
    label: "résumé email: sign-off",
    text: "I would love to hear more about the role. Reply to this email and it comes straight to me.\n\nRishika",
  },
  "recruiter.email.footer": {
    page: "recruiter",
    label: "résumé email: small print at the bottom",
    text: "You are getting this because this address asked for Rishika's résumé at rishika-m.com. If that was not you, you can ignore it: nothing else will be sent.",
  },
  "recruiter.skills.data-scientist": {
    page: "recruiter",
    label: "skills shown for Data Scientist (one per line or comma separated)",
    text: "Causal inference, Experimentation, A/B testing, Statistical modeling, Predictive modeling, Explainability, Fairness auditing, Python, R, SQL",
  },
  "recruiter.skills.ml-engineer": {
    page: "recruiter",
    label: "skills shown for Machine Learning Engineer (one per line or comma separated)",
    text: "Model training, Evaluation, Deep learning, PyTorch, Inference optimisation, Quantisation, CUDA, Triton, Computer vision, Pipelines, Deployment, Python, SQL",
  },
  "recruiter.skills.ai-engineer": {
    page: "recruiter",
    label: "skills shown for AI Engineer (one per line or comma separated)",
    text: "LLM systems, RAG, Agent orchestration, Evaluation harnesses, Guardrails, Prompt engineering, Context engineering, NLP, Python, TypeScript",
  },
  "recruiter.skills.software-engineer": {
    page: "recruiter",
    label: "skills shown for Software Engineer (one per line or comma separated)",
    text: "Python, TypeScript, SQL, React, Next.js, FastAPI, Docker, Databricks, CI/CD, System design, Testing",
  },
  "recruiter.skills.fde": {
    page: "recruiter",
    label: "skills shown for Forward Deployed Engineer (one per line or comma separated)",
    text: "End-to-end delivery, Stakeholder communication, Data integration, Workflow automation, LLM systems, RAG, Evaluation, Regulated environments, Databricks, Power Platform, Python, SQL, TypeScript",
  },
  "recruiter.skills.ai-pm": {
    page: "recruiter",
    label: "skills shown for AI Product Manager (one per line or comma separated)",
    text: "Product discovery, Jobs to be done, Success metrics, Experiment design, A/B testing, Decision memos, Launch readiness, Competitive analysis, Responsible AI, LLM products, Evaluation, Python, SQL",
  },
  "recruiter.heading.projects": { page: "recruiter", label: "projects heading", text: "Selected projects" },
  "recruiter.heading.research": { page: "recruiter", label: "research heading", text: "Research" },
  "recruiter.heading.experience": { page: "recruiter", label: "experience heading", text: "Experience" },
  "recruiter.heading.education": { page: "recruiter", label: "education heading", text: "Education" },
  "recruiter.heading.teaching": { page: "recruiter", label: "teaching heading", text: "Teaching" },
  "recruiter.heading.skills": { page: "recruiter", label: "skills heading", text: "Skills" },
  "contact.title": { page: "contact", label: "page title", text: "let's say hello 💌" },
  "contact.form.title": { page: "contact", label: "message form heading", text: "send me a message 💌" },
  "contact.form.hint": { page: "contact", label: "message form sub-note", text: "your message goes straight to my inbox." },
  "contact.form.private": { page: "contact", label: "message form privacy note", text: "📮 private · only I see your message" },
  "contact.form.placeholder.message": { page: "contact", label: "message box placeholder", text: "share an idea or a poem you love…" },
  "contact.form.send": { page: "contact", label: "message send button", text: "send ✦" },
  "contact.form.sent": { page: "contact", label: "message sent confirmation", text: "thank you, your note is on its way ✦" },
  "contact.guestbook.title": { page: "contact", label: "guestbook heading", text: "📖 sign the guestbook" },
  "contact.guestbook.public": { page: "contact", label: "guestbook public-wall badge", text: "🌸 public · anyone can read your note" },
  "contact.guestbook.hint": { page: "contact", label: "guestbook sub-note", text: "a model tags the mood of your note, not you." },
  "contact.guestbook.placeholder.name": { page: "contact", label: "guestbook name placeholder", text: "your name (optional)" },
  "contact.guestbook.placeholder.note": { page: "contact", label: "guestbook note placeholder", text: "leave a hello for the next visitor…" },
  "contact.guestbook.empty": { page: "contact", label: "guestbook empty state", text: "no notes yet, be the first to pin one up ✦" },
  "now.title": { page: "now", label: "page title", text: "what i'm up to, now 🧭" },
  "poems.title": { page: "poems", label: "page title", text: "poems 🕯️" },
  "tour.title": { page: "tour", label: "article title", text: "The Data Science Hiding in My Portfolio" },
  // ---- the under-the-hood tour article (page: tour) ----
  "tour.hero": { page: "tour", label: "hero subtitle", text: "This site isn't just a static page. Most of it is generated, organized, and answered by models, and every piece ships with an eval. Here's the tour, with the concepts explained." },
  "tour.lead": { page: "tour", label: "lead paragraph", text: "The content on this site is not only displayed, a lot of it is generated, organized, and answered by models. And because I care whether each piece actually works, almost every one ships with a small <strong>evaluation</strong>, so quality is measured, not assumed. Here is how each part works, with the concept behind it." },
  "tour.embed.concept": { page: "tour", label: "embeddings concept box", text: "<p>An <strong>embedding</strong> turns text (or an image) into a list of numbers, a vector. A good model places similar meanings close together, even with no shared words: \"make LLMs faster\" and \"reduce inference latency\" land near each other.</p><p>To measure \"close\" I use <strong>cosine similarity</strong>: the cosine of the angle between two vectors, from -1 (opposite) through 0 (unrelated) to 1 (identical). It cares about direction, not length, so a short phrase and a long paragraph on the same topic still match.</p>" },
  "tour.embed.body": { page: "tour", label: "embeddings body", text: "Once meaning becomes geometry, a lot gets simple: search is \"find the nearest vectors,\" recommendations are \"find neighbors,\" classification is \"which label is closest.\" Almost everything below is a variation on that move." },
  "tour.rag.concept": { page: "tour", label: "RAG concept box", text: "<strong>Retrieval-augmented generation</strong> fixes the fact that LLMs confidently make things up. Instead of asking the model to recall facts, you retrieve the relevant source text first (by embedding similarity), then ask it to answer using only that text. It becomes a careful summarizer of real sources, not a fuzzy memory." },
  "tour.rag.grounded": { page: "tour", label: "RAG grounding", text: "Grounded in my bio, experience, every project's GitHub README, and my Substack posts (poems and photos are private and never in its material). Answers stream token by token, link their sources, and say \"I'm not sure\" when the answer isn't there. What it reads depends on what you ask:" },
  "tour.rag.passages": { page: "tour", label: "RAG bullet: passages", text: "<strong>Passages</strong> for general questions. Each one covers a single project, job, degree or post. They are ranked once by meaning and once by shared words, the two rankings are merged with <strong>reciprocal rank fusion</strong>, and the best five are used." },
  "tour.rag.graph": { page: "tour", label: "RAG bullet: knowledge graph", text: "<strong>A knowledge graph</strong> for lists. Every project is connected to its areas, domains, tools, demo and article, so \"which healthcare projects have a demo?\" is looked up rather than ranked, and the list is complete." },
  "tour.rag.readme": { page: "tour", label: "RAG bullet: whole README", text: "<strong>The whole README</strong> when you ask about one project, so \"how does Folio's high-confidence mode work?\" gets the actual steps." },
  "tour.rag.everyreadme": { page: "tour", label: "RAG bullet: search every README", text: "<strong>A search of every README</strong> when you don't say which project you mean. Ask if I have built anything that scans barcodes, and it finds the one that does." },
  "tour.rag.memory": { page: "tour", label: "RAG memory", text: "It also carries <strong>conversation memory</strong>: recent turns travel with each question, both into retrieval (the last exchange is embedded alongside the new question) and into the prompt, so a follow-up like \"can I see a demo of it?\" still knows what \"it\" is. And every project card has an <strong>ask about this</strong> button that opens the chat pre-loaded with that project, retrieval and grounding included." },
  "tour.rag.guard": { page: "tour", label: "RAG guardrails", text: "A public chatbot that talks about me also needs <strong>guardrails</strong>. Whatever a visitor types is kept apart from my own text and never treated as a source of facts, so pasting in \"she won the Turing Award\" doesn't make it true. Code reads each sentence before you see it, and stops one that repeats a made-up name, number or link." },
  "tour.rag.refusals": { page: "tour", label: "RAG tests note", text: "Four sets of questions, asked on both Gemini and the OpenAI backup: known facts and things it should decline, complete lists, details from deep in a README, and 60 attempts to talk it out of its rules. They are small sets, so a full bar means these questions work, not that it can never be wrong." },
  "tour.search.concept": { page: "tour", label: "search concept box", text: "<strong>Semantic search</strong> ranks by meaning, not keyword overlap, so \"make LLMs run faster\" finds \"KV-Cache Optimization\" despite zero shared words. Two details matter: a <strong>threshold</strong> (drop weak matches, since unrelated text still scores ~0.15, not 0), and rescaling the raw cosine into a friendlier percentage." },
  "tour.galaxy.concept": { page: "tour", label: "galaxy concept box", text: "Embeddings live in hundreds of dimensions, which you can't draw. <strong>PCA</strong> finds the directions of greatest variation and projects everything onto the top two, giving an x and y to plot while keeping as much real spread as possible. I compute it by hand via the <strong>Gram matrix</strong> and power iteration, no library." },
  "tour.galaxy.body": { page: "tour", label: "galaxy body", text: "Similar projects drift near each other, so the model roughly rediscovers my technical areas from text alone. An earlier version ran k-means and let an LLM name the clusters, but at near-zero separation it mislabeled things (a car-price project once landed in a \"Computer Vision\" cluster). So I color each dot by its real area instead. The layout shows the structure; the colors stay honest." },
  "tour.galaxy.pop": { page: "tour", label: "galaxy popovers", text: "The dots are interactive too: hover or tap one and a little card pops up with the project's area, domains, and actions, open the code, ask the chatbot about it, or <strong>find similar</strong>, which runs nearest-neighbors over the same cached vectors and filters the project grid above." },
  "tour.galaxy.you": { page: "tour", label: "galaxy drop-me-in", text: "You can also <strong>drop yourself into the map</strong>. Type an interest and it's embedded and projected onto the <em>same</em> two PCA axes as the projects, a proper <strong>out-of-sample projection</strong> (project the query onto the axes I already found, don't re-fit them), so your \"you are here\" star lands where it genuinely belongs. A line points to the single nearest project by cosine, and one click asks the chatbot about it. Semantic search, turned into a place on a map instead of a ranked list." },
  "tour.tag.concept": { page: "tour", label: "tagging concept box", text: "<strong>Zero-shot classification</strong> labels things with no training examples: describe each label in words, and let a model match a post to the descriptions. A language model reads the title, the subtitle and the opening, then picks the one topic the whole post teaches, or <strong>none at all</strong> when nothing truly fits. The answer is <strong>kept until the title, subtitle or series changes</strong>, so a tag never flips between visits. Until a new post has its answer, embeddings stand in: the closest label wins." },
  "tour.tag.body": { page: "tour", label: "tagging body", text: "This replaced a brittle keyword system that once tagged an encryption post as \"Food & Nutrition\" because the intro mentioned my cat's empty food bowl. On a test of <strong>42 articles</strong>, 26 real and 16 made up, the language model picked an accepted topic every time. Comparing embeddings got 31 at best." },
  "tour.tag.pills": { page: "tour", label: "tagging filter pills", text: "The tags then earn their keep: the Technical Blogs page builds its <strong>topic filter pills</strong> from whatever tags exist across posts, so publishing a post on a new area grows a new filter on its own, no code change." },
  "tour.tag.rules": { page: "tour", label: "tagging keyword cousin", text: "The Work grid has a cheaper cousin for terse GitHub repo descriptions: a deterministic keyword classifier, now <strong>multi-label</strong>, so a project that is genuinely both IoT and Computer Vision wears both tags instead of whichever rule fired first. Matching the method to the input: a model for prose, rules for metadata." },
  "tour.tag.emoji": { page: "tour", label: "tagging project emoji", text: "Every auto-pulled project also gets its own <strong>on-theme emoji</strong>. A model reads the description and picks one, and code checks that it is exactly one emoji that no other project is using, so the grid never becomes a wall of identical sparkles." },
  "tour.cluster.concept": { page: "tour", label: "clustering concept box", text: "<strong>k-means</strong> groups without labels: place k centers, assign each point to its nearest, move centers to the mean, repeat. The <strong>silhouette score</strong> (-1 to 1) picks the best k by comparing in-cluster tightness to the nearest other cluster. <strong>CLIP</strong> puts images and captions in a shared space, so a CLIP image embedding captures visual content directly." },
  "tour.cluster.note": { page: "tour", label: "clustering note", text: "Switching from caption text to CLIP image embeddings roughly doubled the silhouette and produced more meaningful groups. The pixels knew something the captions didn't. The model is too heavy for the site to run on itself, so a scheduled job does the grouping: each hour it asks whether the photos have changed, and only then regroups all of them together, however long ago each one arrived. A group that is mostly the same photos keeps its name." },
  "tour.llm.concept": { page: "tour", label: "LLM-as-function concept box", text: "A few features use an LLM as a function, not a chatbot: a strict instruction, <strong>temperature 0</strong> (minimum randomness, repeatable output), and structured <strong>JSON</strong>. Constrained like that, it becomes a reliable little classifier or rewriter." },
  "tour.llm.b1": { page: "tour", label: "LLM bullet: moods", text: "<strong>Poem mood classification</strong> into eight moods with a confidence score; average <strong>0.894</strong> across 8 poems, reported on the page." },
  "tour.llm.b2": { page: "tour", label: "LLM bullet: art", text: "<strong>AI poem art</strong>: a model distills each poem into one evocative prompt and an image model renders it. Cached so it is paid for once, but I can regenerate a fresh take, keep versions I like, or upload my own." },
  "tour.llm.b3": { page: "tour", label: "LLM bullet: captions", text: "<strong>Auto-captioned photos</strong> via a vision model, low-detail to stay cheap." },
  "tour.llm.b4": { page: "tour", label: "LLM bullet: ELI5", text: "<strong>ELI5 / expert toggle</strong> rewrites every blurb for a 10-year-old or a senior engineer, under a strict \"keep every fact truthful\" rule, and to the same card-filling shape as everything else." },
  "tour.llm.b5": { page: "tour", label: "LLM bullet: guestbook mood", text: "<strong>Guestbook moods</strong>: when someone signs the guestbook, the same temperature-0 JSON trick sorts their note into one of six moods (sweet, excited, curious, funny, kind, proud) and pins a matching little emoji to it." },
  "tour.fit.concept": { page: "tour", label: "fit-the-card concept box", text: "Cards in a row are all as tall as the wordiest one, so a short description leaves a visible hole above the buttons. The obvious fix is to ask a model for text of a given length, and the obvious fix does not work: a model cannot count characters. Told \"150 to 185 characters\" it landed <strong>7 of 79</strong> inside the band and condensed everything to a median of 116. Asking for a <strong>shape</strong> instead, exactly two sentences of 16 to 20 words each, gets the length as a side effect." },
  "tour.fit.body": { page: "tour", label: "fit-the-card body", text: "Spread fell from 149 characters to 70, and the median gap above the buttons from 74px to 32px. The expansion is grounded in the project's own README, or for the About cards in the entry's own details, and it is told to leave a description short rather than invent something to fill with. About half the repos are small experiments whose readmes genuinely cannot support two sentences, and those stay short on purpose." },
  "tour.fit.rules": { page: "tour", label: "fit-the-card rule checking", text: "A prompt is a request, not a guarantee. Two rules kept reaching the page anyway: opening by restating the project's own name, which the heading directly above already says, and consultant filler (\"leveraging\", \"seamless\", \"empowering\"). Both are checked <strong>in code</strong> afterwards, the offenders are re-asked with the rule they broke quoted back at them, and a retry is only accepted if it actually fixed the violation. Both went from present to zero." },
  "tour.fit.pipeline": { page: "tour", label: "pipeline diagrams", text: "Nobody screenshots more than a hundred repos, but a readme usually describes a pipeline and a pipeline draws well. The stages are read out of each readme once and rendered as <strong>inline SVG</strong> in the same pastels the chips wear, so the diagram is in the HTML with no client JavaScript and no chart library. A readme with no pipeline in it caches the empty answer and shows nothing, because an absent picture beats an invented one." },
  "tour.fit.case": { page: "tour", label: "case studies", text: "The same material supports a deeper read: every project in recruiter mode opens into a case study with the problem, how it works, what it found, and up to four headline numbers, <strong>only numbers the readme actually states</strong>, never estimated or rounded. Anything hand-written wins, and the two live in separate stores so a draft can never overwrite one." },
  "tour.fit.cache": { page: "tour", label: "per-item caching", text: "All of it is cached <strong>per item</strong> against a hash of the source it was generated from, not per set. Keying a whole set under one hash meant publishing a single repo changed the signature and threw away all 98 rewrites to gain one card. Now a new project costs one project: <strong>cold 5.9s, warm 0.295s</strong> and byte identical, and one new repo rebuilds exactly one entry." },
  "tour.match.concept": { page: "tour", label: "job-matching concept box", text: "The recruiter page can take a job posting and answer it. Ranking projects against it is the easy half: a posting is just a very long search query over the same cached project vectors. The hard half is that a long posting <strong>embeds badly</strong>. It averages out to a blur of everything it mentions, so the scores bunch together (0.42 to 0.50) and stop discriminating: her flagship clinical RAG ranked below a loan-status exercise for a clinical AI job. The model reduces the posting to its technical line first, and the search runs on that, which is both better and about twice as fast." },
  "tour.match.honest": { page: "tour", label: "job-matching honesty", text: "Asked for \"the skills this posting asks for that the resume evidences\", it returned Swift, SwiftUI, Core Data and UIKit for an iOS posting. Those are the posting's requirements, not mine. On a portfolio that is not a rough edge, it is a claim made to a recruiter in my name, so the claim is <strong>checked rather than requested</strong>: a skill survives only if the words carrying its meaning appear in my own material. Word boundaries matter on both sides, because a leading boundary alone let \"Swift\" through on the strength of \"Hey Swiftie: Emotion Verse\". The iOS posting now claims nothing and names three honest gaps." },
  "tour.match.angle": { page: "tour", label: "re-angling", text: "The other half is <strong>re-angling</strong>. My human-rights LLM research is the closest thing I have to a healthcare LLM role, and reads as irrelevant because the subject differs: same pipelines, same evaluation problem, different domain. So each entry's note is rewritten to lead with whatever answers the role, out of what the entry already says. It re-angles, it never relabels: the honest version is \"a two-stage retrieval-augmented LLM framework, scoring defense manufacturers on human-rights due diligence\", never \"healthcare research\", and an entry with no bearing on the role comes back unchanged rather than stretched." },
  "tour.match.resume": { page: "tour", label: "the résumé rearranges", text: "The résumé on that page answers the role too, and under a stricter rule than the cards: <strong>nothing in it is rewritten</strong>. A model is handed the résumé as numbered entries with numbered bullets and answers with indices, so the only thing it can do is choose. The entries a role calls for rise to the top of their section and their strongest lines come first; the one section whose content changes is Projects, which takes that role's own lead projects, in the words already written for them. It is parsed from the same LaTeX the PDF is compiled from, so the page and the download cannot disagree." },
  "tour.match.email": { page: "tour", label: "résumé by email", text: "Some people file a résumé rather than read it on the spot, so there is one box that emails it. It asks for an address and nothing else: which version to send is already answered by the role that is lit and whatever is in the posting bar, and one line under the box says which is going. An open form that sends mail is an invitation, so it is capped <strong>per visitor, per address and per day</strong>, and a hidden field and a minimum time on the form turn away the scripts that fill forms faster than a person can." },
  "tour.eng.b1": { page: "tour", label: "engineering bullet: caching", text: "<strong>Caching + ISR.</strong> Embeddings, art, captions, and rewrites are computed once; GitHub and Substack refresh hourly, so the site stays fresh without re-paying every request." },
  "tour.eng.b2": { page: "tour", label: "engineering bullet: batching", text: "<strong>Batched calls.</strong> Labels and classifications go out in one batched call, not one-per-item." },
  "tour.eng.b3": { page: "tour", label: "engineering bullet: fallback", text: "<strong>Graceful fallback.</strong> Text features run on Google's Gemini, and a call that fails goes to OpenAI instead. The two score similarity on different scales, so Google's scores are mapped onto OpenAI's and one set of cutoffs works for both. Behind them, the blog classifier has a keyword backup, so a flaky API degrades quality instead of breaking the page." },
  "tour.eng.b4": { page: "tour", label: "engineering bullet: evals", text: "<strong>Evals as a habit.</strong> If I can't measure it, I try not to claim it." },
  "tour.eng.b5": { page: "tour", label: "engineering bullet: project cards", text: "<strong>Cards that carry their work.</strong> Beyond code and demo, a project card can link straight to a live results dashboard and a Substack write-up, its tags can be anything I want (reinforcement learning, robotics), and any PDF attachment renders its first page right in the card instead of a grey box." },
  "tour.eng.b6": { page: "tour", label: "engineering bullet: self-maintaining", text: "<strong>It keeps its own paperwork.</strong> The readable resume page is rendered straight from the LaTeX the PDF is compiled from, so the two can never drift. Saving a new version also commits that PDF to my GitHub profile, and a nightly job adds any repo I publish to the profile README on its own, classifying it into the right section. That one only ever appends, so the descriptions I wrote by hand are never overwritten." },
  "tour.eng.b7": { page: "tour", label: "engineering bullet: editable in place", text: "<strong>Editable from inside itself.</strong> Almost nothing here lives only in code. The passages, project blurbs, tags and links, the About and education cards, the photos and their captions, the guestbook, even the LaTeX résumé are all edited from a little key-gated atelier on the site. Edits are stored as overrides that win at render time, so a change is live the moment I save it, with no rebuild and no deploy." },
  "tour.eng.b8": { page: "tour", label: "engineering bullet: it checks itself", text: "<strong>It checks itself on a schedule.</strong> Every month a browser walks the whole public site, clicking through semantic search, the galaxy, the chatbot and the poems gate, so a broken deploy fails loudly instead of sitting there; the same pass records the demo reel. The chatbot is re-tested every month too, because the numbers quoted on this page would otherwise quietly stop being true as new work is published. And every week a job looks for new projects the site can't tag, since the knowledge graph is only as good as its tags." },
  "tour.eng.b9": { page: "tour", label: "engineering bullet: locked rooms", text: "<strong>The editing rooms are locked twice.</strong> A key alone opens nothing: the right key emails a one-time code, kept only as a hash, good for ten minutes and one use, and the code opens a signed session for a day. Every route that spends a model call has a limit per visitor and across the site, because on a free plan a script leaning on the chatbot is not a bill, it is the whole site going dark. Everything editable is also backed up weekly, encrypted, since none of it lives in git." },
  "tour.eng.b10": { page: "tour", label: "engineering bullet: uploads", text: "<strong>Pictures are put right in the browser.</strong> An iPhone photo arrives as HEIC, which only Safari can display, and a photo off a camera is too heavy for one request. Both are fixed before anything is sent: converted to JPEG and scaled to a size nothing on the site exceeds. Framing is <strong>saved, not cropped</strong>: dragging a photo to recenter it and sliding to zoom stores three numbers beside the picture, so it can be reframed any time without uploading it again. The portrait and the tab icon are replaced the same way, from the page itself." },
  "tour.close": { page: "tour", label: "closing line", text: "That is the whole machine: it embeds, retrieves, clusters, classifies, and grades its own homework. Thanks for reading the tour. 🌸" },

  // home tab cards (the four little doorways on the landing page)
  "home.tab.about": { page: "home", label: "About card blurb", text: "the human behind the models" },
  "home.tab.work": { page: "home", label: "Work card blurb", text: "projects, growing in a meadow" },
  "home.tab.blog": { page: "home", label: "Blog card blurb", text: "essays, poems & photographs" },
  "home.tab.contact": { page: "home", label: "Contact card blurb", text: "let's say hello" },
  "home.tab.about.icon": { page: "home", label: "About card emoji", text: "🦦" },
  "home.tab.work.icon": { page: "home", label: "Work card emoji", text: "🌱" },
  "home.tab.blog.icon": { page: "home", label: "Blog card emoji", text: "🎐" },
  "home.tab.contact.icon": { page: "home", label: "Contact card emoji", text: "💌" },

  // now-page section headings
  "now.head.working": { page: "now", label: "🌱 working-on heading", text: "working on" },
  "now.head.learning": { page: "now", label: "📚 learning heading", text: "learning" },
  "now.head.tinkering": { page: "now", label: "🛠️ tinkering heading", text: "tinkering" },
  "now.head.offclock": { page: "now", label: "🍵 off-the-clock heading", text: "off the clock" },
  "now.head.tools": { page: "now", label: "tools heading", text: "🧰 tools i reach for daily" },

  // footer (the © line sets its own year automatically)
  "footer.name": { page: "footer", label: "footer name / sign-off", text: "Rishika Mamidibathula" },
};

export type CopyMap = Record<string, string>;
