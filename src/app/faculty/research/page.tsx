import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { PageTransition } from "@/components/site/page-transition";
import { Button } from "@/components/ui/button";
import { benchmark, type Research } from "@/lib/local-research";
import check from "../../../../evaluation/hosted-check.json";

export const metadata = { title: "Research & Evaluation · Parakh" };

const pct = (value: number) => (value * 100).toFixed(1) + "%";
const dec = (value: number) => value.toFixed(3);
const names = { keyword: "Keyword overlap", tfidf: "Character TF-IDF", param2: "Param 2" };
const methods = Object.keys(names) as (keyof typeof names)[];

function ResultsTable({ title, columns, rows }: {
  title: string; columns: string[]; rows: (string | number)[][];
}) {
  return (
    <div role="region" aria-label={title} tabIndex={0} className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
        <caption className="sr-only">{title}</caption>
        <thead className="bg-muted/60">
          <tr>{columns.map(c => <th key={c} scope="col" className="px-4 py-3 font-medium first:text-left">{c}</th>)}</tr>
        </thead>
        <tbody>{rows.map(([label, ...cells]) => (
          <tr className="border-t" key={label}>
            <th scope="row" className="px-4 py-3 text-left font-medium">{label}</th>
            {cells.map((value, i) => <td key={columns[i + 1]} className="px-4 py-3">{value}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Benchmark({ data }: { data: Research }) {
  const { methods: scores, clusters: [chosen], test } = data;
  const p = scores.param2.overall;
  const t = scores.tfidf.overall;
  const extraTP = p.confusion_tn_fp_fn_tp[3] - t.confusion_tn_fp_fn_tp[3];
  const extraFP = p.confusion_tn_fp_fn_tp[1] - t.confusion_tn_fp_fn_tp[1];
  const individual = chosen.tasks_if_all_mixed_groups_reviewed_individually;
  return (
    <>
      <section>
        <h2>ScAA benchmark</h2>
        <p>We retained {data.retained.toLocaleString("en-IN")} of {data.original.toLocaleString("en-IN")} responses across {data.questions} parallel science questions and {data.topics} topics.
          The {data.development} development and {test} held-out answers share no questions, students or normalized answer texts.
          We used {data.vectors} cached vectors, including references. We compared each answer with a reference in the same language.</p>
      </section>
      <section>
        <h2>Reference-answer classification</h2>
        <p>We chose each similarity cutoff by maximizing development F1. On the held-out answers, Param 2 reached {pct(p.f1)} F1 against labels agreed by both graders.
          F1 balances precision and recall. It does not measure grading accuracy.</p>
        <ResultsTable title="Held-out classification" columns={["Method", "Cutoff", "Precision", "Recall", "F1", "Balanced accuracy"]}
          rows={methods.map(k => {
            const r = scores[k].overall;
            return [names[k], scores[k].cut.toFixed(2), dec(r.precision), dec(r.recall), dec(r.f1), dec(r.balanced_accuracy)];
          })} />
        <p>Compared with character TF-IDF, Param 2 found {extraTP} more true positives and added {extraFP} false positives.
          F1 rose by {((p.f1 - t.f1) * 100).toFixed(1)} percentage points. The keyword cutoff classified every answer as correct.</p>
        <ResultsTable title="Held-out confusion matrices and language F1"
          columns={["Method", "True negatives", "False positives", "False negatives", "True positives",
            `Hindi F1 (n=${scores.param2.hi.n})`, `Marathi F1 (n=${scores.param2.mr.n})`]}
          rows={methods.map(k => [names[k], ...scores[k].overall.confusion_tn_fp_fn_tp, dec(scores[k].hi.f1), dec(scores[k].mr.f1)])} />
      </section>
      <section>
        <h2>Cross-language retrieval</h2>
        <p>For each correct answer, we retrieved the closest known-correct answer in the other language.
          A hit means both answers came from the same question. We did not independently verify semantic equivalence.</p>
        <ResultsTable title="Same question at rank one"
          columns={["Method", `Marathi → Hindi (n=${scores.param2.mr_to_hi.queries})`, `Hindi → Marathi (n=${scores.param2.hi_to_mr.queries})`]}
          rows={methods.map(k => [names[k], pct(scores[k].mr_to_hi.same_question_at_1), pct(scores[k].hi_to_mr.same_question_at_1)])} />
      </section>
      <section>
        <h2>Choosing a starting distance</h2>
        <p>We looked for fewer review tasks with at least 70% coverage and at most 15% of answers in mixed-correctness groups.
          Average linkage at {chosen.distance} met those limits on development data. No tested DBSCAN setting met all three conditions.</p>
        <ResultsTable title="Held-out grouping by cosine distance, DBSCAN minPts 3"
          columns={["Method and distance", "Groups", "Singletons", "Noise", "Coverage", "Purity", "Mixed groups", "Mixed answers", "Mean cosine"]}
          rows={data.clusters.map(c => [`${c.minPts ? "DBSCAN" : "Agglomerative"} · ${c.distance.toFixed(2)}`,
            c.groups, c.singletons, c.noise, pct(c.coverage), pct(c.purity), c.mixed_groups, pct(c.mixed_answer_rate), dec(c.mean_pairwise_cosine)])} />
        <p>DBSCAN uses minPts 3 here. Noise needs individual review. Purity counts grouped answers with the majority correctness label in their group.
          Singletons always count as pure.</p>
        <p className="border-l-2 border-primary pl-4 font-medium">At {chosen.distance}, the share of answers in mixed groups rose from {pct(data.devMixed)} to {pct(chosen.mixed_answer_rate)}.
          It {chosen.mixed_answer_rate > 0.15 ? "exceeded" : "stayed within"} the 15% development limit on held-out answers.</p>
        <p>{chosen.bilingual_groups} groups contained both languages. Cross-language pairs made up {pct(chosen.cross_language_pair_rate)} of within-group pairs,
          compared with {pct(chosen.cross_language_pair_rate_if_shuffled_within_question)} expected if languages were shuffled within each question.
          Language may still influence grouping.</p>
      </section>
      <section>
        <h2>What a teacher would review</h2>
        <p>One representative per group would mean {chosen.representative_tasks} reviews for {test} answers ({pct(chosen.potential_consolidation)} fewer).
          Reviewing every member of the {chosen.mixed_groups} mixed groups separately would bring that to {individual} reviews ({pct(1 - individual / test)} fewer).
          Only hindsight tells us which groups were mixed. We did not measure teacher time.</p>
      </section>
    </>
  );
}

export default function ResearchPage() {
  return (
    <PageTransition>
      <article className="flex min-w-0 flex-col gap-7 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_p]:max-w-3xl [&_section]:grid [&_section]:min-w-0 [&_section]:grid-cols-1 [&_section]:gap-3">
        <Button asChild variant="link" className="self-start px-0">
          <Link href="/faculty"><ArrowLeftIcon data-icon="inline-start" />Teacher desk</Link>
        </Button>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Research &amp; Evaluation</h1>
          <p className="mt-2 text-muted-foreground">We tested how well Parakh retrieves and groups Hindi and Marathi science answers from Pratham Education Foundation’s <a className="underline" href="https://github.com/PrathamOrg/ScAA-Dataset">ScAA dataset</a> under <a className="underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.
            {" "}Dolly Agarwal, Somya Gupta and Nishant Baghel describe the dataset in their <a className="underline" href="https://aclanthology.org/2020.icon-main.58/">ICON 2020 paper</a>.
            {" "}Competition use remains unconfirmed. We share only aggregate ScAA results.</p>
        </div>
        <Benchmark data={benchmark} />
        <section>
          <h2>Hosted integration check</h2>
          <p>This separate check used one question in the application and three test responses.</p>
          <p className="font-medium">{check.question}</p>
          <ResultsTable title="Recorded cosine similarity to the English reference" columns={["Answer language", "Reference cosine"]}
            rows={check.responses.map((r, i) => [["English", "Hindi", "Marathi"][i], dec(r.referenceCosine)])} />
          <p>The English response repeated the reference. Both methods grouped all three responses at distance {check.distance} using the cached vectors.
            This checks the integration only. The examples have no independent correctness labels.</p>
        </section>
        <section className="border-t pt-5">
          <h2>Before assigning marks</h2>
          <p>Similar wording can hide a negation, a wrong number or a missing explanation. Average linkage compares groups, so some pairs can fall below the chosen similarity. Read the answers and override group marks where needed.</p>
          <p className="text-sm break-words text-muted-foreground">Verified hosted model · {check.model} · bharatgenai/Param2-Embedding-1.4B · {check.dimensions.toLocaleString("en-IN")} dimensions</p>
        </section>
      </article>
    </PageTransition>
  );
}
