"use client";
import { ArrowRightIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { send } from "@/components/post";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function AssessmentCard({ id, title, subject, questions, answers, graded }: {
  id: number; title: string; subject: string; questions: number; answers: number; graded: number;
}) {
  const router = useRouter();
  const percent = answers ? Math.round((graded / answers) * 100) : 0;

  async function remove() {
    try {
      await send(`/api/assessments?id=${id}`, undefined, "DELETE");
      toast.success(`Deleted “${title}”`);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <article className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 px-4 py-4 md:grid-cols-[minmax(0,1fr)_12rem_10rem_auto] md:gap-6 md:px-5">
      <div className="min-w-0">
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {subject} · {questions} question{questions === 1 ? "" : "s"} · {answers} answer{answers === 1 ? "" : "s"}
        </p>
      </div>
      <div className="text-sm tabular-nums max-md:col-span-2">
        {answers ? (
          <>
            <p className="mb-2">{graded} of {answers} marked</p>
            <Progress value={percent} aria-label={`Marking progress for ${title}`} />
          </>
        ) : <span className="text-muted-foreground">Waiting for answers</span>}
      </div>
      <Link href={`/faculty/dashboard/${id}`} transitionTypes={["nav-forward"]}
        className={`inline-flex min-h-10 items-center gap-2 text-sm font-medium hover:underline md:justify-self-end ${answers > graded ? "text-primary" : "text-muted-foreground"}`}>
        {answers === 0 ? "View test" : graded === answers ? "Review marks" : graded ? "Continue marking" : "Start marking"}
        <ArrowRightIcon className="size-4" aria-hidden="true" />
        <span className="sr-only"> {title}</span>
      </Link>
      <div className="max-md:col-start-2 max-md:row-start-1">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" aria-label={`Delete ${title}`}><Trash2Icon /></Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the test, all {answers} student answers and every mark you have given. It cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove}>Delete test</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </article>
  );
}
