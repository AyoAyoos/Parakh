import { readFileSync } from "node:fs";
import { agglomerative, dbscan } from "../src/lib/clustering";

type Setting = { method: "agglomerative" | "dbscan"; distance: number; minPts?: number };
const { questions, settings } = JSON.parse(readFileSync(0, "utf8")) as {
  questions: number[][][];
  settings: Setting[];
};

const results = settings.map(({ method, distance, minPts }) =>
  questions.map((vectors) => method === "dbscan" ? dbscan(vectors, distance, minPts) : agglomerative(vectors, distance)),
);
process.stdout.write(JSON.stringify(results));
