import { Home } from "@/components/site/home";
import { PageTransition } from "@/components/site/page-transition";

export default function Page() {
  return (
    <PageTransition>
      <Home />
    </PageTransition>
  );
}
