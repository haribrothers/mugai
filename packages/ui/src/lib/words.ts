import { createContext, useContext } from "react";
import type { CanvasWords } from "#lib/canvas-words";
import type { FloorWords } from "#lib/floor-words";
import type { PageWords } from "#lib/page-words";
import type { KindName, Role, SecretKind, Tint } from "#lib/types";

/** What a change that AI asks for is called: smaller steps are issues too, and a new canvas is a diagram. */
type ChangeName = "issue" | "steps" | "page" | "status" | "comment" | "draw" | "canvas" | "send";

/** The words that parts say by themselves, such as "Close". An app gives them once, in the language in use. What a screen says goes in as props. */
export interface PartWords {
  canvas: CanvasWords;
  floor: FloorWords;
  page: PageWords;
  close: string;
  clear: string;
  showPassword: string;
  hidePassword: string;
  /** The two ends of a range. */
  minimum: string;
  maximum: string;
  /** Between two keys that are pressed one after the other. */
  keyThen: string;
  more: (count: number) => string;
  status: Record<"online" | "away" | "offline", string>;
  loading: string;
  sample: string;
  or: string;
  copy: string;
  copied: string;
  /** Said when copying failed. The text is selected then. */
  notCopied: string;
  textToCopy: string;
  /** Names the button that removes one thing. The name can be empty. */
  removeThis: (name: string) => string;
  /** Names the button that copies one thing. */
  copyThis: (what: string) => string;
  palette: {
    title: string;
    label: string;
    placeholder: string;
    list: string;
    nothing: (typed: string) => string;
    hint: string;
    results: (count: number) => string;
    move: string;
    open: string;
    closeKey: string;
    close: string;
  };
  kinds: Record<KindName, string>;
  picker: { list: string; none: string; nothing: (typed: string) => string };
  tints: Record<Tint, string>;
  icons: {
    title: string;
    kind: string;
    emoji: string;
    drawn: string;
    surprise: string;
    remove: string;
    findEmoji: string;
    findDrawn: string;
    colour: string;
    group: string;
    last: string;
    found: string;
    use: (name: string) => string;
    noEmoji: (typed: string) => string;
    noDrawn: (typed: string) => string;
    /** The headings, by their English names. */
    groups: Record<string, string>;
  };
  cover: {
    title: string;
    tabs: Record<"hills" | "moving" | "color" | "image", string>;
    kinds: Record<"fireflies" | "dawn" | "drift" | "color" | "gradient", string>;
    palettes: Record<string, string>;
    colours: string;
    place: (n: number) => string;
    others: string;
    remove: string;
    choose: string;
    position: string;
    tooBig: { title: string; description: string };
    broken: string;
    later: string;
    offline: string;
  };
  roles: Record<Role, { name: string; note: string }>;
  secret: {
    show: string;
    hide: string;
    showThis: (what: string) => string;
    hideThis: (what: string) => string;
    empty: string;
    left: (seconds: number) => string;
    unreadable: string;
    /** From weak to strong. */
    strength: readonly [string, string, string, string];
    make: string;
    another: string;
    mode: string;
    modes: Record<"random" | "words" | "pin", string>;
    count: string;
    length: string;
    capitals: string;
    digits: string;
    symbols: string;
    use: string;
  };
  /** Days and dates. The locale is the language they are written in. */
  days: {
    locale: string;
    today: string;
    tomorrow: string;
    yesterday: string;
    late: (days: number) => string;
  };
  steps: { list: string; done: string };
  /** Names a square code for a camera. */
  qr: string;
  recovery: {
    names: Record<"vault" | "sync" | "copies", string>;
    save: string;
    last: string;
    why: string;
    wrong: string;
    later: string;
  };
  habits: {
    title: string;
    none: string;
    start: string;
    week: string;
    all: string;
    done: (done: number, all: number) => string;
    allDone: (done: number, all: number) => string;
    streak: (times: number) => string;
    free: string;
    day: (name: string, day: string, planned: boolean) => string;
  };
  voice: {
    play: string;
    pause: string;
    position: string;
    silent: string;
    speed: (times: number) => string;
    recording: (time: string, paused: boolean) => string;
    back: string;
  };
  study: {
    known: Record<"known" | "learning" | "new", string>;
    answers: Record<"again" | "hard" | "good" | "easy", string>;
    stop: string;
    progress: string;
    at: (card: number, total: number) => string;
    done: string;
    say: string;
    tap: string;
    show: string;
    how: string;
    inDays: (days: number) => string;
    nothing: string;
    soonest: (day: string) => string;
    add: string;
    back: string;
    knewAll: string;
    knew: (right: number, total: number) => string;
    needs: (cards: number) => string;
    later: string;
    again: string;
    coming: string;
    cards: (count: number) => string;
    free: string;
    more: (count: number) => string;
    today: string;
  };
  health: Record<"good" | "risk" | "off", string>;
  timeline: {
    span: (start: string, end: string) => string;
    keys: string;
    stop: (name: string, day: string, done: boolean) => string;
    week: string;
    none: string;
  };
  chart: {
    form: string;
    forms: Record<"bar" | "line" | "parts", string>;
    how: string;
    hows: Record<"count" | "sum" | "average", string>;
    of: string;
    by: string;
    each: string;
    plain: string;
    rows: string;
    rest: string;
    title: (how: "count" | "sum" | "average", column: string, by: string) => string;
    total: (sum: string) => string;
    nothing: string;
    named: string;
  };
  mails: { takeOut: (mail: string) => string; sample: string; bad: (mail: string) => string };
  /** `here` is what the device is called in a sentence: "this Mac". */
  offline: {
    title: string;
    waiting: (count: number, here: string) => string;
    nothing: string;
    works: string;
    models: (here: string) => string;
    device: string;
    waits: (what: { synced: boolean; models: boolean }) => string;
    secret: string;
    more: (count: number) => string;
  };
  silent: {
    title: (server: string) => string;
    since: (time: string) => string;
    works: (workspace: string, here: string) => string;
    waiting: (count: number) => string;
    later: string;
    others: string;
    retry: string;
    keeper: (name: string) => string;
  };
  signedOut: {
    title: (server: string) => string;
    why: Record<"long" | "password", string>;
    waiting: (count: number, here: string) => string;
    signIn: string;
  };
  presence: {
    writing: (first: string) => string;
    follow: (first: string) => string;
    sees: (first: string) => string;
    following: (first: string) => string;
    stop: string;
  };
  sync: {
    title: string;
    states: Record<
      "ok" | "busy" | "offline" | "paused" | "full" | "gone" | "signin" | "missing" | "key",
      (facts: { place: string; here: string; last: string; waiting: number }) => {
        title: string;
        note: string;
      }
    >;
    fix: Record<"full" | "gone" | "signin" | "missing" | "key", string>;
    elsewhere: string;
    now: string;
    pause: string;
    carryOn: string;
    waitingHere: (here: string) => string;
    secret: string;
    more: (count: number) => string;
    less: string;
    clashes: {
      title: string;
      note: string;
      where: (device: string | undefined, when: string) => string;
      compare: string;
    };
    devices: {
      title: string;
      server: (server: string) => string;
      old: (names: readonly string[]) => string;
      add: string;
      now: string;
      seen: (when: string) => string;
      unread: (count: number, name: string, long: boolean) => string;
      thisOne: string;
      takeAway: string;
      takeThis: (name: string) => string;
    };
    key: {
      title: string;
      note: string;
      cloud: string;
      cloudNote: string;
      kept: string;
      keptNote: (here: string, safe: string) => string;
      lost: string;
      lostNote: string;
      show: string;
      save: string;
    };
    enter: {
      title: string;
      where: string;
      label: string;
      bad: string;
      length: (count: number) => string;
      scan: string;
      use: string;
    };
  };
  share: {
    share: string;
    now: (who: string) => string;
    openTo: Record<"me" | "some" | "team" | "link", string>;
    levels: Record<"read" | "comment" | "edit", string>;
    takeAway: string;
    /** After the level somebody has now, for a screen reader. */
    current: string;
    title: (name: string) => string;
    away: (server: string) => string;
    who: string;
    same: Record<"page" | "project", (name: string) => string>;
    sameNote: Record<"page" | "project", string>;
    everybody: (workspace: string) => string;
    everybodyNote: (count: number) => string;
    onlyThese: string;
    onlyYou: string;
    onlyNote: Record<"item" | "project", string>;
    people: string;
    you: string;
    guest: string;
    made: Record<"item" | "project", string>;
    copyTeam: string;
    done: string;
    add: string;
    addHint: string;
    invite: (mail: string) => string;
    nobody: string;
    link: {
      title: string;
      none: string;
      fresh: string;
      seen: (count: number) => string;
      copy: string;
      copyThis: string;
      preview: string;
      they: string;
      what: string;
      can: Record<"read" | "comment", string>;
      ends: string;
      when: string;
      never: string;
      week: string;
      month: string;
      ask: string;
      password: string;
      until: (day: string) => string;
    };
  };
  issue: {
    title: string;
    untitled: string;
    properties: string;
    names: Record<
      | "state"
      | "priority"
      | "assignee"
      | "labels"
      | "due"
      | "repeat"
      | "estimate"
      | "cycle"
      | "milestone"
      | "project",
      string
    >;
    /** Names a button by its property and what it is now: "Status: In progress". */
    property: (
      name:
        | "state"
        | "priority"
        | "assignee"
        | "labels"
        | "due"
        | "repeat"
        | "estimate"
        | "cycle"
        | "milestone"
        | "project",
      now: string,
    ) => string;
    none: Record<"labels" | "due" | "estimate" | "cycle" | "milestone" | "project" | "short", string>;
    /** From 0, no priority, and 1, urgent, to 4, low. */
    priorities: readonly [string, string, string, string, string];
    nobody: string;
    nobodyYet: string;
    you: (name: string) => string;
    points: (count: number) => string;
    chosen: string;
    waits: string;
    makeLabels: string;
    addLabels: string;
    setDate: string;
    never: string;
    of: (done: number, all: number) => string;
    stepsDone: string;
    steps: string;
    addStep: string;
    partOf: (title: string) => string;
    twice: string;
    notSame: string;
    also: string;
    read: string;
    comment: string;
    inTheWay: string;
    blockedBy: string;
    blocks: string;
    blocked: (by: readonly string[]) => string;
    unblock: string;
    unblockThis: (key: string) => string;
    pulls: Record<"open" | "merged" | "draft", string>;
    pull: (number: number, state: string) => string;
    ideas: {
      ask: string;
      busy: string;
      title: string;
      enough: string;
      keep: (step: string) => string;
      step: (n: number) => string;
      from: string;
      add: (count: number) => string;
      again: string;
    };
    outside: {
      code: string;
      branch: string;
      copyBranch: string;
      going: (check: string) => string;
      failed: (check: string) => string;
      from: (where: string) => string;
      links: string;
      link: string;
      unlink: (title: string) => string;
      open: (title: string) => string;
      add: string;
    };
  };
  /** Of an issue, from none and urgent to low. */
  priorities: readonly [string, string, string, string, string];
  ai: {
    about: (names: string) => string;
    answer: string;
    done: string;
    open: string;
    code: string;
    table: string;
    stopped: string;
    sources: string;
    source: (n: number, name: string) => string;
    thinking: string;
    looked: (places: number) => string;
    copy: string;
    save: string;
    again: string;
    good: string;
    bad: string;
    settings: string;
    trouble: Record<"failed" | "key" | "limit" | "offline" | "down", string>;
    used: (money: string) => string;
    limit: (money: string) => string;
  };
  ask: {
    label: string;
    hint: string;
    /** The hint once something was asked. */
    more: string;
    along: string;
    leaveOut: (name: string) => string;
    closed: string;
    add: string;
    stop: string;
    ask: string;
    answerWith: string;
    model: (name: string) => string;
  };
  change: {
    head: Record<ChangeName, (count: number) => string>;
    where: Record<ChangeName, (name: string) => string>;
    verb: Record<ChangeName, (count: number) => string>;
    did: Record<ChangeName, (count: number, name: string) => string>;
    may: Record<"issue" | "page" | "status" | "comment" | "draw" | "send", string>;
    trust: (may: string, who: { agent?: string; project?: string }) => string;
    refused: string;
    to: string;
    message: string;
    drawn: (shapes: number, arrows: number) => string;
    away: (service: string, device: string) => string;
    signIn: string;
    no: string;
    always: string;
    allow: string;
    outside: string;
    allowed: string;
    open: string;
    undo: string;
  };
  vault: {
    untitled: string;
    kinds: Record<SecretKind, string>;
    groups: Record<"everyday" | "papers" | "building", string>;
    /** The types of field: the name, and a hint beside it or nothing. */
    fields: Record<
      "text" | "hidden" | "otp" | "long" | "url" | "email" | "phone" | "date" | "check",
      readonly [string, string]
    >;
    edit: string;
    save: string;
    cancel: string;
    star: string;
    unstar: string;
    changeIcon: string;
    name: string;
    nameThis: (kind: string) => string;
    where: (place: string | undefined) => string;
    noPlace: string;
    addField: string;
    fieldName: string;
    nameField: string;
    value: string;
    setupKey: string;
    address: string;
    options: (field: string) => string;
    type: string;
    up: string;
    down: string;
    removeField: string;
    none: string;
    yes: string;
    no: string;
    notes: string;
    notesHint: string;
    remind: string;
    expiry: string;
    /** The day, and how many days are left. Less than 0: it has run out. */
    runsOut: (day: string, left: number) => string;
    commands: string;
    neverPrinted: string;
    changed: (when: string) => string;
    earlier: (count: number) => string;
    earlierThis: (label: string, when: string) => string;
    join: {
      name: string;
      device: (from: string, count: number) => string;
      passphrase: (from: string, count: number) => string;
      earlier: (from: string, count: number) => string;
      field: string;
      join: string;
      wrong: (how: "device" | "passphrase" | "earlier", from: string) => string;
    };
  };
  carry: { many: (count: number) => string };
  sidebar: {
    favourites: string;
    projects: string;
    loose: string;
    newProject: string;
    newPage: string;
    dropHere: string;
    empty: string;
    open: (name: string) => string;
    close: (name: string) => string;
    picked: string;
    addPage: (name: string) => string;
    addTo: (name: string) => string;
    options: (name: string) => string;
    name: string;
  };
  tabs: {
    label: string;
    close: (name: string) => string;
    trashed: (name: string) => string;
    all: string;
    count: (count: number) => string;
    aside: string;
    closeOne: string;
    closeOthers: string;
    closeRight: string;
    closeAll: string;
  };
  phone: {
    drawer: string;
    offline: (why: string) => string;
    ask: string;
    search: string;
    places: string;
    more: string;
    unread: (count: number) => string;
    create: string;
  };
  commands: {
    title: string;
    label: string;
    hint: string;
    results: string;
    none: (query: string) => string;
  };
  pad: {
    untitled: string;
    title: string;
    changeIcon: string;
    kinds: Record<"text" | "code" | "checklist" | "calc", string>;
    language: string;
    languageIs: (name: string) => string;
    findLanguage: string;
    noLanguage: string;
    recognised: string;
    backToText: string;
    firstHint: string;
    textHint: string;
    codeHint: string;
    /** Names the list of words that finish what is typed. */
    offers: string;
    ticked: (done: number, all: number) => string;
    line: (n: number) => string;
    addLine: string;
    tools: string;
    send: string;
    compare: string;
    copy: string;
    copyRows: string;
    download: string;
    duplicate: string;
    wrap: string;
    running: string;
    rename: string;
    nameIt: string;
    up: string;
    down: string;
    delete: string;
    more: string;
    moreAll: string;
    foldAll: string;
    unfoldAll: string;
    compareTwo: string;
    copyAll: string;
    downloadAll: string;
    makePage: string;
    looksLikeKey: string;
    toVault: string;
    leaveIt: string;
    fold: string;
    unfold: string;
    drag: string;
    dragHint: string;
    blockOf: (name: string, n: number, all: number) => string;
    blockName: string;
    nameOfBlock: string;
    renameHint: string;
    empty: string;
    add: (kind: string) => string;
    addHere: string;
    blocks: (n: number) => string;
    lines: (n: number) => string;
    words: (n: number) => string;
    /** Stands behind the keys: "adds a block". */
    addsBlock: (apple: boolean) => string;
  };
  calc: {
    name: string;
    hint: string;
    /** Beside a name that is offered. */
    above: string;
    phrases: readonly { label: string; detail: string }[];
    soFar: string;
    use: string;
    copy: (result: string) => string;
    follow: string;
    inPage: string;
    inTable: string;
    numbers: {
      title: string;
      group: string;
      groups: Record<"lakh" | "million", string>;
      places: string;
      /** For no decimals up to four. */
      decimals: readonly [string, string, string, string, string];
      fixed: string;
      whole: Record<"false" | "true", string>;
      round: string;
      rounds: Record<"half" | "even" | "up" | "down", string>;
      total: string;
      totals: Record<"shown" | "exact", string>;
      negative: string;
      negatives: Record<"minus" | "brackets", string>;
      dates: string;
      orders: Record<"dmy" | "mdy", string>;
      note: string;
    };
    learn: string;
    lessons: readonly { name: string; lines: readonly (readonly [line: string, says: string])[] }[];
    lessonsNote: string;
  };
  home: {
    sizes: Record<"s" | "m" | "l" | "xl", string>;
    size: (name: string, letters: string) => string;
    arrange: string;
    /** After the size a card has now, in its menu, for a screen reader. */
    now: string;
    remove: string;
    removeOne: (name: string) => string;
    move: (name: string) => string;
    moveHint: string;
    place: (name: string, at: number, of: number) => string;
    lifted: (place: string) => string;
    down: (place: string) => string;
    back: (place: string) => string;
    first: (shown: number, of: number) => string;
    note: string;
    noteHint: string;
  };
  create: {
    label: string;
    project: string;
    folder: string;
    templates: string;
    ready: string;
    fresh: (name: string) => string;
    close: string;
    choose: string;
    where: (name: string) => string;
    nowhere: string;
    name: string;
  };
  card: {
    options: (name: string) => string;
    pages: (count: number) => string;
    about: (kind: string, when: string) => string;
  };
  terminal: {
    panel: string;
    tabs: Record<"terminal" | "tasks", string>;
    list: string;
    new: string;
    newIn: string;
    newInHead: string;
    workspace: string;
    split: string;
    fill: string;
    smaller: string;
    hide: string;
    height: string;
    rename: string;
    name: string;
    close: string;
    closeThis: (name: string) => string;
    commandIn: (name: string) => string;
    noProject: string;
    ask: {
      harm: string;
      reads: string;
      missing: (names: readonly string[]) => string;
      /** Before and after the names of the entries. */
      gets: readonly [string, string];
      and: string;
      nothing: (count: number) => string;
      noUndo: string;
      run: string;
      skip: string;
      stop: string;
      always: string;
      alwaysNote: (project: string) => string;
    };
    folder: {
      name: (project: string) => string;
      title: (project: string, device: string) => string;
      note: (device: string) => string;
      folder: string;
      shell: string;
      use: string;
      later: string;
      missing: (folder: string) => string;
    };
    tasks: {
      commands: string;
      add: string;
      run: string;
      runThis: (name: string) => string;
      remove: (name: string) => string;
      name: string;
      nameHint: string;
      command: string;
      commandHint: string;
      addIt: string;
      cancel: string;
      first: string;
      none: string;
      runbooks: string;
      firstRunbook: string;
      steps: (n: number) => string;
      names: string;
      folder: string;
      folderHint: string;
      from: (entry: string) => string;
      noNames: string;
      sure: string;
      askAgain: (command: string) => string;
    };
  };
  table: {
    title: string;
    untitled: string;
    untitledRow: string;
    changeIcon: string;
    types: Record<
      | "text"
      | "number"
      | "select"
      | "date"
      | "checkbox"
      | "person"
      | "url"
      | "formula"
      | "relation"
      | "rollup"
      | "ai",
      string
    >;
    kinds: Record<"table" | "board" | "gallery" | "calendar" | "timeline" | "chart", string>;
    hows: Record<"is" | "not" | "has" | "over" | "under" | "before" | "after" | "empty" | "filled", string>;
    yes: string;
    no: string;
    ticked: string;
    notTicked: string;
    isTicked: string;
    isNotTicked: string;
    without: (column: string) => string;
    cell: (column: string, value?: string) => string;
    clear: string;
    nobody: string;
    nothing: string;
    findChoice: string;
    makeChoice: (name: string) => string;
    findRow: string;
    makeRow: (name: string) => string;
    noRowsThere: string;
    tableGone: string;
    byAi: string;
    writing: string;
    fill: string;
    fillAgain: string;
    fillIn: (column: string) => string;
    fillAgainIn: (column: string) => string;
    typedByYou: string;
    noResult: string;
    follows: (column: string, value: string, how: string) => string;
    openPad: string;
    followOther: string;
    stopFollowing: (value: string) => string;
    followIn: (column: string) => string;
    followHint: string;
    sorted: string;
    drag: string;
    dragRow: string;
    views: string;
    viewOptions: (name: string) => string;
    rename: string;
    showAs: string;
    duplicate: string;
    deleteView: string;
    addView: string;
    filter: string;
    filters: (n: number) => string;
    filtersLabel: string;
    rowsThatMatch: string;
    whichFilters: string;
    all: string;
    any: string;
    everyRow: string;
    column: string;
    how: string;
    value: string;
    choose: string;
    today: string;
    someNumber: string;
    someWords: string;
    removeFilter: (column: string) => string;
    addFilter: string;
    sort: string;
    sorting: string;
    sortedBy: (column: string) => string;
    ownOrder: string;
    by: string;
    andThen: string;
    goingUp: string;
    goingDown: string;
    removeSort: string;
    sortBy: string;
    thenBy: string;
    group: string;
    groups: string;
    groupBy: string;
    groupedBy: (column: string) => string;
    noGroups: string;
    columns: string;
    hidden: (n: number) => string;
    dates: string;
    startsOn: string;
    endsOn: string;
    noDates: string;
    find: string;
    findIn: string;
    newRow: string;
    new: string;
    newIn: (group: string) => string;
    addOn: (day: string) => string;
    addColumn: string;
    type: string;
    writes: string;
    fillAll: string;
    changeFormula: string;
    changeRollup: string;
    showTotal: string;
    asMoney: string;
    sortUp: string;
    sortDown: string;
    stopSorting: string;
    hide: string;
    moveLeft: string;
    moveRight: string;
    wider: string;
    narrower: string;
    deleteColumn: string;
    open: string;
    openRow: (row: string) => string;
    deleteRow: (row: string) => string;
    hasPage: string;
    total: string;
    rows: (n: number) => string;
    inAll: (rows: string, sum: string, column: string) => string;
    noRows: string;
    noMatch: string;
    showAll: string;
    needsChoice: string;
    needsDate: string;
    needsDates: string;
    addOne: string;
    zoom: string;
    zooms: Record<"weeks" | "months" | "quarters", string>;
    dragBar: string;
    onTimeline: (title: string) => string;
    monthBefore: string;
    monthAfter: string;
    boardKeys: string;
    pickedUp: (name: string) => string;
    putDown: (name: string) => string;
    putBack: (name: string) => string;
    overLane: (lane: string) => string;
    atPlace: (at: number, of: number) => string;
  };
}

const Words = createContext<PartWords | null>(null);
/** Goes around the app once, with the words of the language in use. */
export const PartWordsProvider = Words.Provider;
export function useWords(): PartWords {
  const words = useContext(Words);
  if (!words) throw new Error("PartWordsProvider is missing around this part.");
  return words;
}
