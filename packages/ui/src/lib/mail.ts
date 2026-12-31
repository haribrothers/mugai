/** Whether something can be an email address at all. Whether it exists, only a letter can tell. */
export const isMail = (typed: string) => /^\S+@\S+\.[^\s@]+$/.test(typed);
