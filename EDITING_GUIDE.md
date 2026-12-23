# How to edit this website yourself

The site is plain HTML and CSS. Every change follows the same loop:
**edit → save → refresh → check → publish.**

## 1. One-time setup (2 minutes)

1. In VS Code: **File → Open Folder…** → `~/Career/Projects/portfolio`.
2. Open a terminal there (**Terminal → New Terminal**) and start a local preview:
   ```
   python3 -m http.server 8765
   ```
3. In Chrome, open **http://localhost:8765**. Leave the terminal running while you work. Ctrl+C stops it.

**"Address already in use" or a blank 404 page?** An old preview is still running, maybe from before the folder moved to `~/Career/Projects`. Either use another port (`python3 -m http.server 8766`, then open http://localhost:8766), or stop the old one:
```
lsof -nP -iTCP:8765 -sTCP:LISTEN     # shows the PID
kill <PID>
```

## 2. The edit loop

| Step | How |
|---|---|
| Edit | Change the file in VS Code and save it (Cmd+S) |
| See it | Hard-refresh the browser with **Cmd+Shift+R**. A plain refresh can show an old cached copy |
| Check on mobile | Press Cmd+Opt+I, then Cmd+Shift+M (Chrome's phone view). Pick "iPhone 12 Pro" |
| Check dark mode | On a Mac, switch System Settings → Appearance to Dark. The site follows it |
| Publish | `./publish.sh "Changed bio text"`, then it's live in about 1 minute at https://theanhtom1199.github.io/ |

Before publishing anything bigger, ask Claude to "check the site". That runs the link, placeholder, confidentiality and screenshot checks.

## 3. Which file controls what

| What you want to change | File |
|---|---|
| Homepage text (bio, project card, contact) | [index.html](index.html) |
| Colours, fonts, spacing, hover effects | [css/style.css](css/style.css) (the "theme knobs" at the top) |
| Thesis page text, KPI tiles, tab names, slider ranges | [projects/rgb-market-loss.html](projects/rgb-market-loss.html) |
| Photo | `assets/avatar.jpg` |
| CV | `assets/CV_The-Anh-Nguyen.pdf` |
| Chart logic and simulation | `js/*.js`. Better to ask Claude |
| Chart data | `data/thesis-data.js`. **Don't edit by hand**: it was checked for confidentiality |

Tip: use Cmd+F to search for text you can see on the page. That's the fastest way to find where it is in the file.

## 4. HTML in five minutes

A line like this:
```html
<p class="bio__tagline">Better planning. Better operations.</p>
```
- `<p …>` and `</p>` are the **tags**: the start and end of a paragraph. Other common tags are `h1`/`h2`/`h3` (headings), `a` (link), `li` (list item) and `em` (italics).
- `class="…"`, `id="…"` and `aria-…="…"` are **hooks** that the CSS and JavaScript use. **Change only the text between the tags**, never the hooks.
- `<!-- … -->` is a **comment**. Visitors can't see it. Search for the `EDIT:` and `CARD:` comments to find things.
- A few special codes: `&amp;` = &, `&nbsp;` = a space that never breaks the line, `&#8209;` = a hyphen that never breaks the line.
- If a section suddenly looks broken, you probably deleted a `<` or `>` or a closing tag. Undo with Cmd+Z.

## 5. Change the bio (step by step)

All bio text is in [index.html](index.html), in the block that starts with `<!-- ============ BIO ============ -->`, about lines 36–60. The bio wording also shows up in 3 places that visitors don't see but Google and link previews do. Keep them in step.

| On the page | In `index.html` | Notes |
|---|---|---|
| Small line above the headline ("Hi, I'm The Anh Nguyen") | `<p class="eyebrow">…</p>`, line ~40 | Keep it short |
| Headline (bio line 1) | `<h1>…</h1>`, line ~42 | Under ~15 words. It's the line recruiters read first |
| Tagline (bio line 2) | `<p class="bio__tagline">…</p>`, line ~43 | One sentence |
| Quick-fact pills | each `<li>…</li>` inside `<ul class="bio__facts">`, lines ~45–49 | 3–4 pills. Copy a line to add one, delete a line to remove one |
| Buttons "View my CV" / "See projects" | text before `</a>` in `<div class="btn-row">` | Don't change the `href="…"` |
| *Hidden:* browser-tab title and Google title | `<title>` and `og:title`, lines 6 and 8 | Change both together |
| *Hidden:* Google snippet | `<meta name="description" content="…">`, line 7 | Paraphrase of the headline, ≤ 160 characters |
| *Hidden:* LinkedIn / WhatsApp preview text | `<meta property="og:description" content="…">`, line 9 | Usually the same as the tagline |

**How to do it:**
1. Start the preview (section 1) and open `index.html` in VS Code.
2. Press Cmd+F and type a few words you can see on the page, for example `Better planning`.
3. Change only the words between `>` and `<`. Leave `class="…"` alone.
4. Save (Cmd+S), then hard-refresh the browser (Cmd+Shift+R). Check the phone view as well, because a longer headline wraps onto more lines.
5. Update the hidden lines from the table, if the meaning changed.
6. Run `git diff` to read your change, then `./publish.sh "Reworded bio"`.

**Special characters in the text:**
- Write `&amp;` for &. A plain & usually works too, but `&amp;` is always safe.
- `&#8209;` keeps "data‑driven" from breaking across 2 lines.
- `&nbsp;` keeps the last 2 words together. That avoids a single word alone on the last line.
- Inside `content="…"` (the hidden lines), don't type a straight double quote `"`. It ends the text early. Use ' or “ ” instead.

**Wording tips** (from `~/Career/Projects/_profile/VOICE.md`):
- Use first person and plain words. Lead with what you do for a business, not with adjectives.
- Avoid "passionate", "leveraging" and "cutting-edge". Write numbers as digits.
- Every fact must be true and on your CV.
- The pills say things like "Rotterdam, Netherlands". Check that they are still what you want public.

**Prefer to have Claude do it?** Start Claude Code in `~/Career` and say, for example: *"Change my bio headline to: …"* or *"Suggest 3 versions of my bio tagline in my voice."* Claude edits all the hidden lines too and runs the checks. It pushes only after you say "publish".

## 6. Other recipes

**Quick-fact pills:** see the bio table above.

**Buttons and links:** the link target is in `href="…"` and the button label is the text before `</a>`. Don't put your email address into the HTML. The Email button gets it from the small script at the bottom of `index.html` (anti-spam).

**Project card:** everything between `<!-- CARD: rgb-market-loss … -->` and `</article>`. You can change:
- the meta line
- the title
- the description
- the three KPIs (`<b>number</b><span>label</span>`)
- the chips (`<li>`)

For a new project, copy the whole `<article>…</article>` block, paste it below and edit it.

**Photo:** replace `assets/avatar.jpg` with a square image (about 640×640) using **the same file name**. Before saving it, remove the location data. In Preview, choose Tools → Show Inspector → (i) tab → GPS → **Remove Location Info**. Or send the photo to Claude to crop and clean it.

**CV:** edit `~/Career/Projects/_profile/cv/CV_The-Anh-Nguyen_WEB.docx` in Word. Then use File → Save As → PDF and save it over `assets/CV_The-Anh-Nguyen.pdf`. **Keep the exact file name**, so the link on your CV and on the site never breaks. Don't put your phone number back in.

**Colours** (top of `css/style.css`): change the hex codes, for example `--accent: #1b64be;` → `--accent: #0f766e;` for teal buttons and links.
- `--heading`: headline colour.
- `--hero-a` / `--hero-b`: the soft background glow behind the bio.
- `--ring`: the avatar border.
- `--page-alt`: the background of the Projects section.
- The dark-mode versions are in the `@media (prefers-color-scheme: dark)` block just below. Change both.
- Leave `--series-1..3` alone: those chart colours were tested for colour-blind readers.

**Fonts and sizes:** `--font` sets the font for the whole site. Headline size is `.bio h1 { font-size: clamp(1.9rem, 4.2vw, 2.8rem) }`, which means minimum, scales with screen width, maximum. Change the last number to make the headline bigger or smaller on desktop.

**Hover effects:** `.card:hover` lifts cards by 2px when you hover over them. Change `-2px` to `-4px` for a stronger lift, or delete the line to turn it off. `.btn:hover` does the same for buttons.

**Dashboard interactions (thesis page):**
- **Tab names:** edit the text of the `<button role="tab">` lines.
- **Slider range and start value:** for example `<input id="lg-loss" type="range" min="2" max="30" step="1" value="5">`. You can safely change `min`, `max` and `value`.
- **KPI tile labels:** edit the text in `tile__label`. Leave the `tile__value` elements that have an `id`, because JavaScript fills those in.
- Anything deeper, like new charts or new scenarios, is a job for Claude.

## 7. Where things live (after the move to `~/Career`)

| What | Where |
|---|---|
| This website (git repo) | `~/Career/Projects/portfolio` |
| Project work (analysis, BRIEF.md, claims register) | `~/Career/Projects/projects/NN-<industry>-<decision>/` |
| New-project skeleton | `~/Career/Projects/_templates/project/` |
| CV source (Word) | `~/Career/Projects/_profile/cv/CV_The-Anh-Nguyen_WEB.docx` |
| Confidential word list (used by the pre-push scan) | `~/Career/Projects/.private/forbidden.txt`. Never inside the repo |
| Thesis (read-only) | `~/Master OML/thesis/` |

**Adding a project to the site:** ask Claude to "start a new project" (`portfolio-new-project` skill). It copies the skeleton, writes the brief with you, and later copies `projects/_template.html` and adds a card to `index.html`. The project's `export_site.py` writes the chart data straight into `portfolio/data/<slug>.js`, so the project folder must stay at `~/Career/Projects/projects/…`.

## 8. Safety net

- `git diff` shows exactly what you changed since the last publish.
- `git restore index.html` throws away your unpublished changes to that file (`git restore .` for all files).
- Published something wrong? `git revert HEAD`, then `git push`, puts the previous version back online.
- If you type a confidential number or client name, `publish.sh` refuses to push. The pre-push scan blocks it.

## Practice exercise (10 minutes)

1. Start the preview.
2. Change the eyebrow "Hi, I'm The Anh Nguyen" to something you like.
3. Add a quick-fact pill "English C2 · Dutch A2".
4. Try `--accent: #0f766e;` and look at the result in light and dark mode.
5. Run `git diff` to see your changes.
6. Then either `git restore .` to undo everything, or `./publish.sh "My first edit"` to publish it.
