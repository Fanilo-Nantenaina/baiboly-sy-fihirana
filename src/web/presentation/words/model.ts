interface Question {
  ask: string;
  answer: string;
}

export interface Words {
  title: string;
  description: string;
  /** Le titre de l’accueil, avant le nom de l’app. */
  get: string;
  choose: string;
  getAndroid: string;
  openApp: string;
  all: string;
  apple: string;
  computer: string;
  androidFile: string;
  inBrowser: string;
  help: string;
  questions: Question[];
  top: string;
  code: string;
  languages: string;
}
