export type Answer = {
  id: number; studentId: string; language: "hi" | "mr"; text: string; similarity: number | null;
  clusterId: number | null; marks: number | null; verified: boolean; override: boolean; point: [number, number] | null;
};
export type Group = { id: number; label: string; isNoise: boolean; representativeId: number | null; suggestedMarks: number | null };
export type Question = { id: number; prompt: string; reference: string; rubric: string; maxMarks: number };
