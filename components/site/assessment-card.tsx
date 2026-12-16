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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="flex flex-wrap gap-2">
          <Badge variant="secondary">{subject}</Badge>
          <span>{questions} question{questions === 1 ? "" : "s"} · {answers} answer{answers === 1 ? "" : "s"}</span>
        </CardDescription>
        <CardAction>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Delete ${title}`}><Trash2Icon /></Button>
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
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span>Marking progress</span>
          <span className="text-muted-foreground">{graded} / {answers} marked</span>
        </div>
        <Progress value={percent} aria-label={`${percent}% marked`} />
      </CardContent>
      <CardFooter>
        <Button asChild variant={percent === 100 ? "outline" : "default"}>
          <Link href={`/faculty/dashboard/${id}`} transitionTypes={["nav-forward"]}>
            {answers === 0 ? "View test" : percent === 100 ? "Review marks" : "Continue marking"}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
