/** Student pages get a rounder, warmer look (see [data-area="student"] in globals.css). */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <div data-area="student">{children}</div>;
}
