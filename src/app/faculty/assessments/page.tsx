import { localResearchEnabled } from "@/lib/local-research";
import { localPapers } from "@/lib/papers";
import NewAssessment from "./new-assessment";

export default async function Page() {
  return <NewAssessment papers={await localResearchEnabled() ? localPapers() : []} />;
}
