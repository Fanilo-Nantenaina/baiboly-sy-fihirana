import { failureOf } from "../domain/failure";
import { currentWords } from "./language/store";

export const wordsFor = (error: unknown): string => currentWords().failures[failureOf(error).code];
