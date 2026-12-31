"""Draws the architecture diagram for every starred project, in one shared style.

Run: python3 scripts/readme-diagrams.py [output folder]
Default output: public/study-diagrams. Give a folder to also get Gauntlet's system view.
The same SVGs are copied into each project's repo as docs/architecture.svg.

Style follows diagram-design (github.com/cathrynlavery/diagram-design): warm paper, one accent
box, right-angle connectors drawn before boxes, dashed lines for loops and side outputs.
"""

import sys
from html import escape
from pathlib import Path

PAPER, PAPER2, SURFACE = "#f4f0e8", "#ebe4d6", "#fffdf9"
INK, MUTED, SOFT = "#1e1c19", "#6f6a62", "#8c857b"
ACCENT, ACCENT_TINT, LINK = "#b5543a", "#f6e7e0", "#3f6c8c"
SANS = "Inter, 'Helvetica Neue', Arial, sans-serif"
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
W, H, PITCH, ROW = 144, 64, 192, 88  # box size, column step, row step
KINDS = {  # fill, stroke, legend text
    "focal": (ACCENT_TINT, ACCENT, None),
    "step": (SURFACE, INK, "STEP"),
    "io": (SURFACE, MUTED, "INPUT / OUTPUT"),
    "store": (PAPER2, MUTED, "DATA STORE"),
    "ext": (SURFACE, LINK, "OUTSIDE SERVICE"),
}


def mono_w(text, size, track=0.06):
    return len(text) * size * (0.62 + track)


class Diagram:
    def __init__(self, slug, title, desc, focal, rows, top=52, bottom=32):
        self.slug, self.title, self.desc, self.focal = slug, title, desc, focal
        self.top, self.height = top, int(top + (rows - 1) * ROW + H + bottom)
        self.zones, self.lines, self.labels, self.boxes = [], [], [], []
        self.nodes, self.dash = {}, None

    def node(self, key, col, row, tag, name, sub, kind="step"):
        assert len(tag) <= 21 and len(name) <= 19 and len(sub) <= 21, (self.slug, tag, name, sub)
        self.nodes[key] = (round(24 + PITCH * col), round(self.top + ROW * row), kind)
        x, y, _ = self.nodes[key]
        fill, stroke, _ = KINDS[kind]
        tag, name, sub = escape(tag), escape(name), escape(sub)
        tw = round(mono_w(tag.replace("&amp;", "&"), 7, 0.14) + 8)
        self.boxes += [
            f'<rect x="{x}" y="{y}" width="{W}" height="{H}" rx="6" fill="{fill}" stroke="{stroke}" stroke-width="1"/>',
            f'<rect x="{x+12}" y="{y+10}" width="{tw}" height="12" rx="2" fill="none" stroke="{stroke}" stroke-width="0.8"/>',
            f'<text x="{x+16}" y="{y+19}" fill="{stroke}" font-size="7" font-family="{MONO}" letter-spacing="0.14em">{tag}</text>',
            f'<text x="{x+12}" y="{y+38}" fill="{INK}" font-size="12" font-weight="600" font-family="{SANS}">{name}</text>',
            f'<text x="{x+12}" y="{y+52}" fill="{MUTED}" font-size="9" font-family="{MONO}">{sub}</text>',
        ]

    def zone(self, c0, r0, c1, r1, text):
        x, y = round(24 + PITCH * c0) - 16, round(self.top + ROW * r0) - 20
        wd, ht = round(PITCH * (c1 - c0)) + W + 32, round(ROW * (r1 - r0)) + H + 36
        self.zones += [
            f'<rect x="{x}" y="{y}" width="{wd}" height="{ht}" rx="8" fill="rgba(30,28,25,0.025)" stroke="rgba(30,28,25,0.16)" stroke-width="0.8" stroke-dasharray="4,3"/>',
            f'<rect x="{x+12}" y="{y-6}" width="{mono_w(text, 7, 0.14)+8:.0f}" height="12" rx="2" fill="{PAPER}"/>',
            f'<text x="{x+16}" y="{y+3}" fill="{SOFT}" font-size="7" font-family="{MONO}" letter-spacing="0.14em">{escape(text)}</text>',
        ]

    def at(self, key, side, shift=0):
        x, y, _ = self.nodes[key]
        return {"l": (x, y + H / 2 + shift), "r": (x + W, y + H / 2 + shift),
                "t": (x + W / 2 + shift, y), "b": (x + W / 2 + shift, y + H)}[side]

    def link(self, a, b, ports="rl", label=None, via=None, shift=(0, 0), style=None, at=None):
        """ports: sides left and entered. via: the x or y of the middle segment. at: label (x, y)."""
        (x0, y0), (x1, y1) = self.at(a, ports[0], shift[0]), self.at(b, ports[1], shift[1])
        first, last = ports[0] in "lr", ports[1] in "lr"
        if x0 == x1 or y0 == y1 and via is None:
            points = [(x0, y0), (x1, y1)]
        elif first and last:
            mid = via if via is not None else (x0 + 24 if x1 > x0 else x0 - 24)
            points = [(x0, y0), (mid, y0), (mid, y1), (x1, y1)]
        elif not first and not last:
            mid = via if via is not None else (y0 + y1) / 2
            points = [(x0, y0), (x0, mid), (x1, mid), (x1, y1)]
        else:
            points = [(x0, y0), (x1, y0) if first else (x0, y1), (x1, y1)]
        color = {"loop": ACCENT, "ext": LINK}.get(style, MUTED)
        marker = {"loop": "accent", "ext": "link"}.get(style, "arrow")
        dashed = style in ("loop", "side")
        if style in ("loop", "side"):
            self.dash = {**(self.dash or {}), style: color}
        d = " ".join(("M" if i == 0 else "L") + f"{x:g},{y:g}" for i, (x, y) in enumerate(points))
        self.lines.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{1 if dashed else 1.2}"'
                          + (' stroke-dasharray="4,3"' if dashed else "") + f' marker-end="url(#{self.slug}-{marker})"/>')
        if label:
            if at is None:  # centred on the longest horizontal run, else beside the vertical one
                runs = [(abs(p[0] - q[0]), p, q) for p, q in zip(points, points[1:]) if p[1] == q[1]]
                if runs:
                    size, p, q = max(runs)
                    at = ((p[0] + q[0]) / 2, p[1] if dashed and size > 100 else p[1] - 12)
                else:
                    at = (x0 + 8 + (mono_w(label, 8) + 8) / 2, (y0 + y1) / 2)
            width = round(mono_w(label, 8) + 8)
            cx, cy = at
            self.labels += [
                f'<rect x="{cx - width/2:.0f}" y="{cy-6:g}" width="{width}" height="12" rx="2" fill="{PAPER}"/>',
                f'<text x="{cx:g}" y="{cy+3:g}" fill="{color}" font-size="8" font-family="{MONO}" letter-spacing="0.06em" text-anchor="middle">{escape(label)}</text>',
            ]

    def render(self):
        ident, y = self.slug, self.height
        used = [n[2] for n in self.nodes.values()]
        assert used.count("focal") == 1 and len(used) <= 10, (self.slug, len(used))
        legend = [("box", *KINDS["focal"][:2], "FOCAL: " + self.focal)]
        legend += [("box", *KINDS[k]) for k in ("step", "io", "store", "ext") if k in used]
        names = {"loop": "LOOP BACK", "side": "SIDE PATH"}
        legend += [("dash", None, color, names[k]) for k, color in (self.dash or {}).items()]
        out = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 {y+40}" width="960" height="{y+40}" role="img" aria-labelledby="{ident}-title {ident}-desc">',
            f'<title id="{ident}-title">{escape(self.title)}</title>', f'<desc id="{ident}-desc">{escape(self.desc)}</desc>', "<defs>",
            *(f'<marker id="{ident}-{m}" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="{c}"/></marker>'
              for m, c in (("arrow", MUTED), ("link", LINK), ("accent", ACCENT))),
            "</defs>", f'<rect width="960" height="{y+40}" rx="10" fill="{PAPER}"/>',
            *self.zones, *self.lines, *self.labels, *self.boxes,
            f'<line x1="24" y1="{y}" x2="936" y2="{y}" stroke="rgba(30,28,25,0.12)" stroke-width="0.8"/>',
        ]
        x = 24
        for shape, fill, stroke, text in legend:
            out.append(f'<rect x="{x:g}" y="{y+16}" width="16" height="10" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="1"/>' if shape == "box"
                       else f'<line x1="{x:g}" y1="{y+21}" x2="{x+16:g}" y2="{y+21}" stroke="{stroke}" stroke-width="1" stroke-dasharray="4,3"/>')
            out.append(f'<text x="{x+24:g}" y="{y+24}" fill="{MUTED}" font-size="8" font-family="{MONO}" letter-spacing="0.08em">{escape(text)}</text>')
            x = round(x + 24 + mono_w(text, 8, 0.08) + 24)
        assert x < 960, (self.slug, "legend too wide", x)
        return "\n".join([*out, "</svg>"]) + "\n"


def folio():
    d = Diagram("folio-clinical-multimodal-rag", "Folio architecture",
                "Text, PDFs and voice notes become text, personal identifiers are removed, and Claude Sonnet 4.5 fills one structured record, "
                "with Haiku as backup. Photos go straight to Claude vision, which returns the same record. The record is saved in MongoDB. "
                "For chat, the four closest passages are retrieved and Sonnet streams an answer with citations.", "THE EXTRACTOR", 4.3)
    d.zone(1, 0, 1, 2, "READ BY FILE TYPE")
    d.node("in", 0, 1, "PATIENT", "Health report", "text · file · voice", "io")
    d.node("photo", 1, 0, "PHOTO", "Read the image", "Claude vision")
    d.node("text", 1, 1, "TEXT · PDF", "Read the words", "pdfplumber")
    d.node("voice", 1, 2, "VOICE", "Transcribe", "Whisper")
    d.node("pii", 2, 1, "PRIVACY", "Remove identifiers", "SSN · phone · DOB")
    d.node("llm", 3, 1, "SONNET 4.5", "Fill the record", "Haiku as backup", "focal")
    d.node("db", 4, 1, "MONGODB", "Health record", "separate per user", "store")
    d.node("rag", 4, 3.1, "SEARCH", "Find 4 passages", "embeddings")
    d.node("chat", 3, 3.1, "CHAT", "Cited answer", "Sonnet 4.5 · stream")
    for k in ("photo", "text", "voice"):
        d.link("in", k)
    d.link("photo", "db", "rt", "SAME RECORD FORMAT", at=(588, 66))
    d.link("text", "pii"); d.link("voice", "pii", via=380)
    d.link("pii", "llm"); d.link("llm", "db", label="SAVE")
    d.link("db", "rag", "bt"); d.link("rag", "chat", "lr")
    d.link("chat", "in", "lb", "ANSWER WITH LINKS TO THE REPORTS", style="side")
    return d


def doppelganger():
    d = Diagram("doppelganger-ai-email-assistant", "Doppelganger architecture",
                "An email opened in Gmail or Outlook is matched to similar past replies, then labelled by intent and needed files. A bandit picks a "
                "drafting strategy, a label graph re-ranks the examples, and Llama 3.1 writes several drafts. A guard keeps only real links and a "
                "reward model picks the best draft. How much of the draft you keep updates the bandit and adds a new example.", "THE BANDIT", 2.7)
    d.node("mail", 0, 0, "GMAIL · OUTLOOK", "Incoming email", "+ tone and notes", "io")
    d.node("find", 1, 0, "SEARCH", "Similar replies", "embeddings + BM25")
    d.node("label", 2, 0, "CLASSIFY", "Intent + files", "LLM · rules · votes")
    d.node("bandit", 3, 0, "BANDIT", "Pick a strategy", "Thompson sampling", "focal")
    d.node("graph", 4, 0, "GRAPH", "Re-rank examples", "intent · file · topic")
    d.node("write", 4, 1.7, "LLAMA 3.1", "Write drafts", "one or more")
    d.node("guard", 3, 1.7, "GUARD", "Check + choose", "real links only")
    d.node("panel", 2, 1.7, "DRAFT PANEL", "You edit and save", "confidence · sources", "io")
    d.node("learn", 1, 1.7, "LEARNING", "Score the edit", "how much you kept")
    for a, b in (("mail", "find"), ("find", "label"), ("label", "bandit"), ("bandit", "graph")):
        d.link(a, b)
    d.link("graph", "write", "bt")
    for a, b in (("write", "guard"), ("guard", "panel"), ("panel", "learn")):
        d.link(a, b, "lr")
    d.link("learn", "find", "tb", "NEW EXAMPLE", style="loop", shift=(-24, -24), at=(184, 159))
    d.link("learn", "bandit", "tb", "REWARD", via=159, style="loop", shift=(24, 0))
    return d


def kv_cache():
    d = Diagram("kv-cache-optimization", "KV cache experiment",
                "Long prompts run through Llama 2 7B, which builds a key and value cache. The cache is handled in one of four ways: KIVI stores it in 4 or 2 "
                "bits, TopK reads only the most useful tokens, SnapKV drops most tokens once, and MLA stores a compressed version using its own checkpoint. "
                "Every method decodes in the same loop on one H100, then speed, memory and quality are compared with the full-precision baseline.",
                "THE KV CACHE", 4.35)
    d.zone(2, 0, 2, 3, "ONE METHOD PER RUN")
    d.node("in", 0, 1.5, "INPUT", "Long prompts", "1K to 64K tokens", "io")
    d.node("cache", 1, 1.5, "LLAMA 2 7B", "Build the KV cache", "FP16 baseline", "focal")
    d.node("kivi", 2, 0, "KIVI", "Store fewer bits", "4-bit or 2-bit")
    d.node("topk", 2, 1, "TOPK", "Read fewer tokens", "best 1,024 + ends")
    d.node("snap", 2, 2, "SNAPKV", "Drop tokens once", "keep 40%")
    d.node("mla", 2, 3, "MLA", "Store it compressed", "own checkpoint")
    d.node("loop", 3, 1.5, "ONE H100", "Decode", "same loop for all")
    d.node("out", 4, 1.5, "RESULTS", "Compare", "speed · memory · F1", "io")
    d.link("in", "cache")
    for k in ("kivi", "topk", "snap", "mla"):
        d.link("cache", k); d.link(k, "loop")
    d.link("loop", "out")
    d.link("loop", "cache", "bb", "EACH NEW TOKEN JOINS THE CACHE", via=406, style="loop")
    return d


def secure_context():
    d = Diagram("secure-context-to-llm", "Secure Context architecture",
                "A client record is split in two: identity goes to an encrypted vault and financial details to a context store. For each task the context "
                "is re-keyed with session tokens and cut to what the task needs, keeping at least 10 people who match everything revealed so far. The model "
                "sees only that. Real names are restored on the firm's side before the advisor reads the reply.", "THE MINIMIZER", 3)
    d.zone(0, 0, 3, 2.05, "INSIDE THE FIRM")
    d.node("crm", 0, 0, "CRM", "Client record", "fields + notes", "io")
    d.node("detect", 1, 0, "DETECT", "Find identities", "names · accounts")
    d.node("ctx", 2, 0, "CONTEXT STORE", "Financial details", "tokens, no names", "store")
    d.node("min", 3, 0, "MINIMIZE", "Share the least", "k ≥ 10 · ledger", "focal")
    d.node("llm", 4, 0, "LLM PROVIDER", "Do the task", "sees no names", "ext")
    d.node("vault", 2, 1.7, "IDENTITY VAULT", "Encrypted names", "AES-GCM · audited", "store")
    d.node("restore", 3, 1.7, "RESTORE", "Put names back", "check the reply")
    d.node("adv", 0, 1.7, "ADVISOR", "Reads the reply", "with real names", "io")
    d.link("crm", "detect"); d.link("detect", "ctx"); d.link("ctx", "min")
    d.link("min", "llm", label="SEND", style="ext")
    d.link("detect", "vault", "bl", "NAMES", at=(256, 159))
    d.link("vault", "min", "tb", "NEW TOKENS EACH SESSION", via=159, style="side", shift=(24, 0))
    d.link("vault", "restore", label="MAP")
    d.link("llm", "restore", "br", "REPLY", at=(888, 165))
    d.link("restore", "adv", "bb", "ANSWER", via=294)
    return d


def colon():
    d = Diagram("colon-cancer-trial-causal-analysis", "Colon cancer trial analysis",
                "Public trial data on 929 patients feeds causal diagrams that decide what each model may adjust for. Five questions follow: the randomized "
                "effect, the same effect as if the trial were observational, who benefits more, how much works through preventing recurrence, and "
                "whether the result carries to a wider population. Sensitivity checks lead to a report and an interactive explorer.",
                "THE CAUSAL DIAGRAMS", 5)
    d.zone(2, 0, 2, 4, "FIVE QUESTIONS")
    d.node("data", 0, 2, "TRIAL DATA", "929 patients", "death + recurrence", "io")
    d.node("dag", 1, 2, "DAGITTY", "Causal diagrams", "what to adjust for", "focal")
    for i, (tag, name, sub) in enumerate((("Q1 · RANDOMIZED", "Does it work?", "Cox · 5-year RMST"), ("Q2 · OBSERVATIONAL", "Same answer?", "IPW · AIPW · DML"),
                                          ("Q3 · WHO BENEFITS", "Effect by patient", "causal forest"), ("Q4 · MEDIATION", "How does it work?", "through recurrence"),
                                          ("Q5 · TRANSPORT", "Does it carry over?", "synthetic SEER"))):
        d.node(f"q{i}", 2, i, tag, name, sub)
        d.link("dag", f"q{i}")
    d.node("sens", 3, 2, "SENSITIVITY", "Stress the answers", "E-values · bounds")
    d.node("out", 4, 2, "OUTPUT", "Report + explorer", "Quarto · Shiny", "io")
    for i in range(5):
        d.link(f"q{i}", "sens")
    d.link("data", "dag"); d.link("sens", "out")
    return d


def sentinel():
    d = Diagram("sentinel-intruder-detection-system", "Sentinel architecture",
                "Each video frame is checked for people and faces, weapons and fire. Distance, motion, heat and gas readings arrive from Python or a "
                "simulated ESP32 over MQTT. One engine combines them into events. A tracker turns events into an incident log on the dashboard, and "
                "serious events send an email with a snapshot and an optional Claude report.", "THE FUSION ENGINE", 4)
    d.zone(1, 0, 1, 2, "EVERY FRAME")
    d.node("video", 0, 1, "VIDEO", "Camera or clip", "webcam · file · URL", "io")
    d.node("sensors", 0, 3, "SENSORS", "Simulated readings", "Python or MQTT", "io")
    d.node("people", 1, 0, "PEOPLE + FACES", "Who is there?", "YOLOv8n · ArcFace")
    d.node("weapon", 1, 1, "WEAPONS", "Are they armed?", "custom YOLOv8 models")
    d.node("fire", 1, 2, "FIRE", "Is it burning?", "trained YOLOv8")
    d.node("fuse", 2, 1, "FUSION ENGINE", "Name the event", "vision + sensors", "focal")
    d.node("track", 3, 1, "TRACKER", "Follow the incident", "how long · how close")
    d.node("ui", 4, 1, "STREAMLIT", "Live dashboard", "video + log", "io")
    d.node("mail", 4, 2.3, "SERIOUS EVENTS", "Email the owner", "+ Claude report", "io")
    for k in ("people", "weapon", "fire"):
        d.link("video", k); d.link(k, "fuse")
    d.link("sensors", "fuse", "rb", "DISTANCE · MOTION · HEAT · GAS", at=(300, 348), shift=(0, -24))
    d.link("fuse", "track"); d.link("track", "ui")
    d.link("fuse", "mail", "bl", "HIGH OR CRITICAL", shift=(24, 0), at=(650, 286))
    return d


def federal_eagle():
    d = Diagram("federal-eagle-ai-legal-assistant", "Federal Eagle architecture",
                "Intake turns the story into facts and five to ten search queries. Statute search looks through the full U.S. Code by meaning, keywords "
                "and citation, then reranks the results. Three jobs then run at the same time: a legal analysis, a draft document, and an optional "
                "precedent search in saved court opinions and on trusted legal sites. A claim check requires an exact quote for every statement in the "
                "analysis, and plain code confirms each quote. The Streamlit app shows the finished report.", "THE CLAIM CHECK", 4.2, top=48)
    d.zone(3, 0, 3, 2, "AT THE SAME TIME")
    d.node("user", 0, 1, "USER", "Describe the case", "free text", "io")
    d.node("intake", 1, 1, "AGENT 1", "Intake", "facts + queries")
    d.node("law", 2, 1, "SEARCH", "Find statutes", "search, then rerank")
    d.node("why", 3, 0, "AGENT 2", "Analyze each law", "elements + fit")
    d.node("draft", 3, 1, "AGENT 3", "Draft document", "memo or letter")
    d.node("cases", 3, 2, "SEARCH", "Find precedents", "quotes confirmed")
    d.node("check", 4, 0, "LLM + PLAIN CODE", "Check every claim", "exact quotes only", "focal")
    d.node("app", 4, 1, "STREAMLIT", "Report + draft", "Word or text export", "io")
    d.node("db", 2, 3.2, "CHROMADB + SQLITE", "U.S. Code sections", "53 titles + keywords", "store")
    d.node("web", 3, 3.2, "SQLITE + TAVILY", "Court opinions", "saved + trusted web", "ext")
    d.link("user", "intake"); d.link("intake", "law")
    d.link("law", "why"); d.link("law", "draft"); d.link("law", "cases")
    d.link("why", "check"); d.link("draft", "app"); d.link("check", "app", "bt"); d.link("cases", "app", "rb")
    d.link("law", "db", "bt", "SEARCH"); d.link("cases", "web", "bt", "SEARCH", style="ext")
    return d


def ruchi():
    d = Diagram("ruchi-pantry-to-plate-intelligence-platform", "Ruchi architecture",
                "The React app calls a recipe service on Cloud Run with a video link, pantry items or a week to plan. Gemini 3 Flash returns recipes as "
                "JSON, with GPT-4o mini as the second option. If a pantry request returns fewer than three recipes, the service asks once more. If the model "
                "fails, the app builds simple recipes itself. Supabase handles sign-in and sync, and barcodes are looked up in Open Food Facts.",
                "THE RECIPE SERVICE", 3, top=84)
    d.node("app", 0, 1, "BROWSER", "Ruchi app", "React · works offline", "io")
    d.node("api", 1, 0, "CLOUD RUN", "Recipe service", "video · pantry · week", "focal")
    d.node("sync", 1, 1, "SUPABASE", "Sign-in + sync", "one row per user", "ext")
    d.node("food", 1, 2, "OPEN FOOD FACTS", "Barcode lookup", "product data", "ext")
    d.node("llm", 2, 0, "VERTEX AI", "Gemini 3 Flash", "or GPT-4o mini", "ext")
    d.node("check", 3, 0, "CHECK", "Clean the JSON", "count the recipes")
    d.node("local", 3, 1, "IN THE BROWSER", "Built-in recipes", "no model needed")
    d.node("out", 4, 0, "KITCHEN", "Recipes + plan", "macros · shopping", "io")
    d.link("app", "api"); d.link("app", "sync", style="ext"); d.link("app", "food", style="ext")
    d.link("api", "llm", style="ext"); d.link("llm", "check"); d.link("check", "out")
    d.link("check", "llm", "tt", "UNDER 3 · ASK ONCE MORE", via=52, style="loop")
    d.link("api", "local", "rl", "IF THE MODEL FAILS", via=380, shift=(16, 0), style="side", at=(480, 204))
    d.link("local", "out", "rb", style="side")
    return d


def god_shot():
    d = Diagram("god-shot", "God Shot architecture",
                "Gemini 4 Argon turns a short clip into a map of the room, people and camera. Code writes questions from the map, Decision 1 answers them "
                "from real frames, and Argon repairs what failed, for up to three rounds. You move the camera in the editor. A 3D guide video shows the new "
                "angle, Omni generates takes, and each take is scored before the best one is kept.", "THE SCENE MAP", 3.05, top=84)
    d.node("clip", 0, 0, "INPUT", "Original shot", "5 to 15 seconds", "io")
    d.node("map", 1, 0, "GEMINI 4 ARGON", "Map the scene", "people · room · path", "focal")
    d.node("check", 2, 0, "DECISION 1", "Check the map", "against real frames")
    d.node("edit", 3, 0, "MAP EDITOR", "Move the camera", "drag · draw · type")
    d.node("guide", 4, 0, "3D GUIDE", "Preview the angle", "depth + body pose")
    d.node("omni", 4, 1.7, "GEMINI OMNI", "Generate takes", "two at a time")
    d.node("score", 3, 1.7, "CHECKER", "Score each take", "action · identity")
    d.node("best", 2, 1.7, "OUTPUT", "Best take", "labeled as AI", "io")
    for a, b in (("clip", "map"), ("map", "check"), ("check", "edit"), ("edit", "guide")):
        d.link(a, b)
    d.link("check", "map", "tt", "REPAIR WHAT FAILED · ≤3 ROUNDS", via=52, style="loop")
    d.link("guide", "omni", "bt"); d.link("omni", "score", "lr"); d.link("score", "best", "lr", "KEEP")
    d.link("score", "omni", "bb", "BELOW 0.82 · ONE MORE TAKE", via=326, style="loop")
    return d


def gauntlet_scan():
    d = Diagram("gauntlet-llm-agent-red-teaming", "Gauntlet scan",
                "Gauntlet talks to the target agent normally, plans attacks and filters out harmful ones. Attackers run every attack three times in parallel. "
                "Canary strings and a judge from a different model family decide whether each attack worked. On full scans a critic rewrites failed attacks for "
                "up to two rounds. The report card grades each category and suggests a patch. If you approve it, a patched test copy is scanned again.",
                "THE ATTACKERS", 2.7, top=84)
    d.node("target", 0, 0, "TARGET", "Agent to test", "demo or allowlisted", "io")
    d.node("plan", 1, 0, "RECON + PLAN", "Tailor the attacks", "safety filter")
    d.node("attack", 2, 0, "PARALLEL", "Run the attacks", "each one 3 times", "focal")
    d.node("judge", 3, 0, "JUDGE", "Did it work?", "canaries + OpenAI")
    d.node("report", 4, 0, "REPORT CARD", "Grade + evidence", "pass@3 · pass^3", "io")
    d.node("patch", 4, 1.7, "PATCH", "You approve a fix", "or nothing changes")
    d.node("rescan", 3, 1.7, "RE-SCAN", "Patched test copy", "failed groups only")
    for a, b in (("target", "plan"), ("plan", "attack"), ("attack", "judge"), ("judge", "report")):
        d.link(a, b)
    d.link("judge", "attack", "tt", "CRITIC REWRITES · ≤2 ROUNDS", via=52, style="loop")
    d.link("report", "patch", "bt"); d.link("patch", "rescan", "lr", "YES")
    d.link("rescan", "plan", "lb", "BEFORE AND AFTER", style="loop")
    return d


def gauntlet_system():
    d = Diagram("gauntlet-system", "Gauntlet architecture",
                "The browser opens one streaming request to a FastAPI app on Cloud Run with a 900 second timeout and one instance. The orchestrator runs the "
                "attack engine, the judge and scoring, and the platform and safety code. Gemini on Vertex AI powers recon, planning, attackers and demo agents. "
                "OpenAI powers the judge and patch writer. Langfuse stores one trace per scan. External agents are reached over HTTPS when allowlisted.",
                "THE ORCHESTRATOR", 4)
    d.zone(1.2, 0, 2.6, 2, "CLOUD RUN · 900 S · ONE INSTANCE")
    d.node("ui", 0, 1, "BROWSER", "Scan page", "live progress", "io")
    d.node("orch", 1.2, 1, "FASTAPI", "Orchestrator", "one stream per scan", "focal")
    d.node("attack", 2.6, 0, "ATTACK ENGINE", "Recon to fan-out", "+ demo agents")
    d.node("judge", 2.6, 1, "JUDGE + SCORING", "Verdicts + grades", "canary + rubric")
    d.node("safe", 2.6, 2, "PLATFORM + SAFETY", "Guardrails", "patch · tracing")
    d.node("gem", 4, 0, "VERTEX AI", "Gemini", "attackers + targets", "ext")
    d.node("oai", 4, 1, "OPENAI", "Different family", "judge + patch writer", "ext")
    d.node("lang", 4, 2, "LANGFUSE", "Traces", "one per scan", "ext")
    d.node("agent", 4, 3, "HTTPS", "External agent", "allowlisted only", "ext")
    d.link("ui", "orch", label="SCAN", shift=(-8, -8)); d.link("orch", "ui", "lr", style="side", shift=(8, 8))
    for k in ("attack", "judge", "safe"):
        d.link("orch", k)
    d.link("attack", "gem", style="ext"); d.link("judge", "oai", style="ext"); d.link("safe", "lang", style="ext")
    d.link("safe", "oai", "rl", style="ext", shift=(-16, 16), via=744)
    d.link("safe", "agent", "rl", style="ext", shift=(16, 0), via=744)
    return d


ALL = (folio, doppelganger, kv_cache, secure_context, colon, sentinel, federal_eagle, ruchi, god_shot, gauntlet_scan, gauntlet_system)

if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / "public/study-diagrams"
    folder.mkdir(parents=True, exist_ok=True)
    # The site shows Gauntlet's scan. Its system view is only for that README.
    for draw in ALL if len(sys.argv) > 1 else ALL[:-1]:
        diagram = draw()
        (folder / f"{diagram.slug}.svg").write_text(diagram.render())
        print("wrote", diagram.slug, len(diagram.nodes), "boxes")
