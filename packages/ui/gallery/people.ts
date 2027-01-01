import type { PresentPerson } from "../src";

/** The made-up team of the examples. */
export const people = {
  asha: { id: "asha", name: "Asha Kumar", first: "Asha", tone: "marigold" },
  ravi: { id: "ravi", name: "Ravi Menon", first: "Ravi", tone: "blue" },
  meera: { id: "meera", name: "Meera Iyer", first: "Meera", tone: "violet" },
  nila: { id: "nila", name: "Nila Selvam", first: "Nila", tone: "pink" },
  joseph: { id: "joseph", name: "Joseph Paul", first: "Joseph", tone: "teal" },
} as const satisfies Record<string, PresentPerson>;
