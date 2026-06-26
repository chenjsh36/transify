export interface PluralObject {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other?: string;
}

export interface Translation {
  [index: string]: string | PluralObject;
}
