/** The words that pages, their comments and the menu of blocks say by themselves. */
export interface PageWords {
  blocks: string;
  noBlocks: string;
  opening: string;
  stillOpening: string;
  openingNote: string;
  words: string;
  placeholder: string;
  /** Names the box of a to-do. */
  done: (text: string) => string;
  open: (title: string) => string;
  beside: (kind: string) => string;
  trashed: string;
  trashedName: (title: string) => string;
  deleted: string;
  closed: string;
  takeOff: string;
  hidden: string;
  changeState: string;
  changeIcon: string;
  background: (colour: string) => string;
  show: string;
  hide: string;
  contents: string;
  noHeadings: string;
  noTitle: string;
  code: string;
  codeIn: (language: string) => string;
  run: string;
  unknown: string;
  send: string;
  sayHere: string;
  cancel: string;
  noneOpen: string;
  lost: string;
  edit: string;
  editAnswer: string;
  delete: string;
  change: string;
  settledBy: (name: string, when: string) => string;
}
