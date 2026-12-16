# Frontend & UX Guide

This guide covers the user experience of **Parakh**, the multilingual assessment assistant: who uses each screen, what they should understand at a glance, and the rules that keep the interface simple. Read it before you change a page.

The technical design (API, database, clustering) is in [project_readme.md](project_readme.md).

---

## 1. Who we design for

| User | Situation | What they need |
| :--- | :--- | :--- |
| **Student** (8–14 years) | Often on a shared or low-end device, typing in Hindi or Marathi, possibly for the first time in a web form. | One clear path, large targets, no jargon, reassurance that their answers were sent. |
| **Teacher** | Marking 100+ answers per question, short on time, not a data scientist. | Always know the next step, mark many answers at once, and stay confident that nothing is marked without them. |

**Design test:** a teacher who has never seen the app should be able to mark a whole question **without reading this guide**.

---

## 2. UX principles

1. **One next step, always visible.** The teacher dashboard shows a banner that names the current step ("Step 1 · Group the answers", "Step 2 · Mark each group (5 left)"). Change the banner logic whenever you add a step.
2. **Plain words, not model words.** The UI never says *cluster*, *embedding*, *cosine*, *DBSCAN* or *threshold*. Use the vocabulary table in §6.
3. **The teacher decides.** No mark is ever applied automatically. Suggested marks are shown as a *link the teacher clicks*, never pre-filled into the submit button.
4. **Show the consequence on the button.** Buttons say what will happen: "Give 2 marks to 6 answers", "Create test with 3 questions", "Delete test". Avoid "Submit" or "OK".
5. **Safe by default.** Destructive actions use a confirmation dialog that states what is lost. Regrouping keeps existing marks, and the UI says so beside the button.
6. **Motion supports, never blocks.** Animations are decorative. Every one stops for users who set *reduce motion* (see §5), and no content waits for an animation to finish.
7. **Colour is never the only signal.** Every colour has a text label and an icon or shape next to it (see §4).

---

## 3. Screens and journeys

### 3.1 Home `/`
**Goal:** choose a role in under five seconds.

- Hero headline animates in word by word (React Bits **BlurText**) over a soft **Aurora** background.
- "How it works": three numbered steps that set expectations for both roles.
- Two **SpotlightCard** role cards ("I'm a student" / "I'm a teacher"), each with a **StarBorder** call-to-action.
- The top navigation repeats the two roles, so the home page is never a dead end.

### 3.2 Student · Answer a test `/student`
**Journey:** pick test → enter ID → choose language → write answers → send → confirmation.

| Element | Component | UX notes |
| :--- | :--- | :--- |
| Step 1 · About you | `Card`, `Field`, `Select`, `Input`, `ToggleGroup` | Student ID is remembered on the device (`localStorage`) so returning students do not retype it. Language toggle shows both scripts: "हिन्दी · Hindi". |
| Step 2 · Your answers | `Card`, `Progress`, `Textarea`, `Badge` | The counter "2 of 4 answered" and the progress bar update as they type. Question badges fill in when answered. Placeholder text is in the chosen language. |
| Send | `Button` + React Bits **ClickSpark** | Disabled until at least one answer exists. The footer explains why ("Answer at least one question to send"). A spinner shows while sending. |
| Confirmation | `Empty` | "Answers sent!" with the count and student ID. Already-marked answers are reported as unchanged, not as an error. |
| Errors | `sonner` toast | Server messages are already plain language ("Choose Hindi or Marathi"). |

Students **never** see model answers: the server strips them before the page is rendered.

### 3.3 Teacher desk `/faculty`
- One `Card` per test: subject `Badge`, question and answer counts, a **marking progress** bar, and a button whose label follows progress: "View test" → "Continue marking" → "Review marks".
- Delete sits behind an `AlertDialog` that names exactly what will be lost.
- With no tests, an `Empty` state offers "Create a test".

### 3.4 Create a test `/faculty/assessments`
- `FieldGroup` forms with helper text under each field ("Hidden from students. Keep it short and to the point.").
- Example placeholders in Hindi show teachers what a good question and model answer look like.
- The submit button counts the questions: "Create test with 3 questions".

### 3.5 Marking dashboard `/faculty/dashboard/[id]`
The main working screen. Top to bottom:

1. **Question tabs** (`Tabs`): each tab shows marked/total ("Q2 12/42") or a check mark when done, so teachers see where work is left.
2. **Question card**: prompt, model answer, marking notes and maximum marks.
3. **Next-step banner** (`Alert`): one of *Waiting for students* → *Step 1 · Group the answers* → *Step 2 · Mark each group (n left)* → *All answers are marked*.
4. **Three stat tiles** with React Bits **CountUp**:
   - *Student answers*, split by language.
   - *Answers you need to read*: the workload saving, phrased as "instead of all 42".
   - *Answers marked*, with a progress bar.
5. **Group answers** button. *Grouping settings* is collapsed by default. It holds the two expert controls, worded for teachers:
   - "Put every answer in a group" / "Set unusual answers aside" (agglomerative / DBSCAN).
   - "How alike must answers be?" slider, labelled *Fewer, bigger groups ↔ More, tighter groups*. Internally `threshold = 1 − strictness`.
6. **Answer map** (D3): one mark per student; ● Hindi, ▲ Marathi; colour = match type. Hovering shows the answer and highlights its whole group. Clicking jumps to that group's card, and hovering a group card highlights its points on the map.
7. **Biggest groups** (shadcn `Chart` / Recharts): the eight largest groups, coloured by match type. The caption tells teachers how to read it: *a tall orange bar is a shared misconception*.
8. **Marks given so far**: score distribution, shown once something is marked.
9. **Answer groups**: filter with `ToggleGroup` (*To mark* · *Marked* · *All*). Each group card holds:
   - Name, match-type `Badge` with icon, and language split.
   - **Typical answer**: the representative nearest the group centre, shown large.
   - **Mark buttons** 0…max (`ToggleGroup`; a number input when max > 10 or not whole). The button reads "Give 2 marks to 6 answers" and sparkles on click (**ClickSpark**).
   - "You gave 1 marks to similar answers before" suggestion link, never auto-applied.
   - **Check all answers** (`Collapsible` + `Table`): per-answer mark override and a "Wrong group? Move" selector.
   - The *One-off answers* group has no group marking and opens straight to the per-answer table.

---

## 4. Colour and meaning

One meaning per colour across the whole dashboard (map dots, bars, card borders, badges). Defined once in [`components/site/match.ts`](components/site/match.ts):

| Match type | Colour | Icon | Teacher-facing text |
| :--- | :--- | :--- | :--- |
| Matches the reference | Blue `--chart-1` `#257de0` | ✓ circle | "These answers say much the same thing as your reference answer." |
| Possible misconception | Orange `--chart-2` `#f47230` | ⚠ triangle | "Often a shared wrong idea worth discussing in class." |
| Partly matches | Aqua `--chart-3` `#00b894` | ? circle | "Read the example before marking." |
| One-off answers | Grey `--chart-muted` | ✦ sparkles | "Mark each one on its own." |

- These are the first three slots of a colour-blind-checked categorical palette. Three hues plus grey is the safe limit for a scatter plot. **Do not add a fifth match type with a new colour.** Merge it into an existing type or use a separate chart.
- Language is shown by **shape** (● / ▲) and text, not colour, so it never competes with match type.
- Brand colour is indigo (`--primary`). Status and match colours are never used for buttons.
- Change colours only in `app/globals.css` (`:root` variables). Components use semantic tokens (`bg-primary`, `text-muted-foreground`), never raw Tailwind colours.

---

## 5. Motion and animation

| Effect | Source | Where | Behaviour |
| :--- | :--- | :--- | :--- |
| **Aurora** background | React Bits | Every page, top 34rem, fades out before content | Stronger on Home (85%), subtle elsewhere (45%). No mouse tracking. Pauses off-screen. |
| **BlurText** | React Bits | Home headline | Word by word, once on load. Animates by *words*, so Devanagari conjuncts are never split. |
| **SpotlightCard** | React Bits | Home role cards | Soft light follows the pointer. |
| **StarBorder** | React Bits | Home call-to-action buttons | A light travels around the border, with a pulse on click. |
| **CountUp** | React Bits | Dashboard stat tiles | Counts up when scrolled into view. |
| **ClickSpark** | React Bits | "Send answers", "Give N marks" | Spark burst on click as success feedback. |

**Rules**
- Every React Bits component honours `prefers-reduced-motion`. Keep that intact when editing them.
- Never put animation behind data (charts, tables, answer text). The aurora is masked to fade out above the content cards.
- Charts render without entry animation (`isAnimationActive={false}`), so values are readable immediately.
- React Bits has **no chart components**. Charts use shadcn `Chart` (Recharts) and D3, and CountUp animates the numbers.

---

## 6. Words we use

| Technical term | Say in the UI |
| :--- | :--- |
| Assessment | **Test** |
| Faculty | **Teacher** |
| Submission / response | **Answer** |
| Reference answer | **Model answer** |
| Rubric | **Marking notes** |
| Cluster | **Group** |
| Representative answer | **Typical answer** |
| Noise / outliers (`cluster = -1`) | **One-off answers** |
| Run clustering | **Group answers** |
| Distance threshold | **How alike must answers be?** |
| Agglomerative / DBSCAN | **Put every answer in a group** / **Set unusual answers aside** |
| Cosine similarity | **Similarity** (shown only in the detailed answer table) |
| Override | **Marked on its own** |
| Grade / score | **Marks** |
| Workload reduction | **Answers you need to read … instead of all N** |

Write in short sentences, address the user as "you", and end empty states with an action.

---

## 7. Accessibility checklist

- [ ] Every form control has a visible label (`FieldLabel` / `FieldTitle` + `aria-labelledby` for toggle groups).
- [ ] Answer text carries `lang="hi"` / `lang="mr"` so screen readers pronounce it correctly. Devanagari gets extra line height (`globals.css`).
- [ ] Icon-only buttons have `aria-label` (delete, remove question).
- [ ] Colour is paired with an icon, shape or text everywhere (§4).
- [ ] Charts have a text equivalent: group cards list every answer in a table.
- [ ] The navigation marks the current page with `aria-current="page"`.
- [ ] Animations respect *reduce motion*.
- [ ] Toasts duplicate information that is also visible on the page; they are never the only feedback for a saved mark.

---

## 8. Where things live

```text
app/
  layout.tsx                      App shell: header, nav, demo-mode badge, Aurora, toasts
  globals.css                     Theme tokens (brand, chart colours, radius) - edit colours here only
  page.tsx                        Home → components/site/home.tsx
  student/student-form.tsx        Student flow
  faculty/page.tsx                Teacher desk
  faculty/assessments/page.tsx    Create a test
  faculty/dashboard/[id]/
    page.tsx                      Loads data, 2D projection for the map
    question-tabs.tsx             Q1…Qn tabs with progress
    dashboard.tsx                 Next-step banner, stats, settings, charts, group list
components/
  ui/                             shadcn/ui components (generated - prefer variants over edits)
  reactbits/                      React Bits components (Aurora, BlurText, ClickSpark, CountUp, SpotlightCard, StarBorder)
  site/                           App-specific pieces: nav, background, home, assessment card, match.ts
  charts/ClusterPlot.tsx          D3 answer map with hover + click-to-group
  charts/GroupCharts.tsx          Group-size and score charts, colour key
  grading/ClusterReviewCard.tsx   One group: typical answer, mark buttons, answer table
```

---

## 9. Working on the UI

```bash
npm run dev                                         # http://127.0.0.1:3000
npx shadcn@latest add <component>                   # add a shadcn/ui component into components/ui
npx shadcn@latest docs <component>                  # docs + examples for a component
npx shadcn@latest add @react-bits/<Name>-TS-TW      # add a React Bits component, then move it to components/reactbits/
```

Conventions (from the shadcn skill, enforced in this codebase):
- Layout with `flex … gap-*`, never `space-y-*`.
- Forms use `FieldGroup` + `Field`; 2–7 choices use `ToggleGroup`.
- Icons inside buttons use `data-icon="inline-start|inline-end"` and no size classes.
- Use `Badge`, `Alert`, `Empty`, `Spinner` and `Separator` rather than hand-styled divs.
- The project uses the **Radix** base: `asChild` for custom triggers, `type="single"` on toggle groups, array values on sliders.
- Components that use state or browser APIs need `"use client"`.

**Checking a change.** Run `npx tsc --noEmit` and `npm run build`. Then open each affected page and check four things: the next-step banner still makes sense, there are no console errors, nothing overflows at 375px width, and the page works with *reduce motion* switched on.

---

## 10. Known UX gaps

- **Demo mode groups by spelling, not meaning.** Until the BharatGen Param 2 endpoint is configured, groups are rougher and cross-language grouping is weak. The header badge says so; keep it until the model is connected.
- **No sign-in.** Anyone who can reach the server can use the teacher pages. Add authentication before sharing beyond one machine.
- **No dark mode** yet. Tokens for `.dark` exist in `globals.css`, but the chart colours have not been checked against a dark surface.
- **Large classes.** The answer map stays readable to a few hundred points per question. Beyond that, add zoom or sampling.
