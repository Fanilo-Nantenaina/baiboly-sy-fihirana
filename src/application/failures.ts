import { failureOf, type FailureCode } from "../domain/failure";

const WORDS: Record<FailureCode, string> = {
  storage: "Tsy azo ny fitehirizana. Tsy voatahiry izay vao novaina.",
  content: "Tsy voavaky io soratra io.",
  not_found: "Tsy hita izay notadiavina.",
  request: "Tsy nety ilay asa.",
  network: "Tsy azo ny aterineto. Mila jerena ny fifandraisana.",
  backup: "Tsy tahirin’ity app ity io rakitra io.",
  device: "Tsy nety ilay asa.",
  unexpected: "Tsy nety ilay asa.",
};

export const wordsFor = (error: unknown): string => WORDS[failureOf(error).code];
