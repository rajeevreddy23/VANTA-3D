/** Sample heads for the studio. One licensed scan, reshaped and toned, so nobody's face is used without consent. */
export type Model = { id: string; name: string; tone: [number, number, number]; shape: [number, number, number]; hair: string };
export const MODELS: Model[] = [
  { id: "one", name: "Model one", tone: [1, 1, 1], shape: [1, 1, 1], hair: "espresso" },
  { id: "two", name: "Model two", tone: [0.42, 0.3, 0.235], shape: [0.95, 1.03, 1], hair: "black" },
  { id: "three", name: "Model three", tone: [0.76, 0.62, 0.5], shape: [1.05, 0.96, 0.99], hair: "black" },
  { id: "four", name: "Model four", tone: [0.6, 0.45, 0.35], shape: [0.92, 1.05, 1.02], hair: "black" },
];
export const modelById = (id?: string) => MODELS.find((m) => m.id === id) ?? MODELS[0];
