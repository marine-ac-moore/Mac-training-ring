/** Apprentice program: a 12-month schedule of weekend homework plus a monthly test. */

export type TaskKind = "read" | "rig" | "shop" | "write" | "study";

export interface Task {
  id: string;
  kind: TaskKind;
  /** What to do, in the tech's words */
  text: string;
  /** Minutes the task should take */
  min: number;
  /** In-app link that goes with the task */
  href?: string;
  /** A written answer is expected (shows a text box, saved with the worksheet) */
  prompt?: string;
}

export interface Session {
  id: string;
  title: string;
  /** "Weekend 1" / "Weekend 2" */
  when: string;
  /** Short plain-words lesson the tech reads before the tasks */
  lesson: string[];
  tasks: Task[];
}

export interface Question {
  id: string;
  q: string;
  choices: string[];
  /** Index into choices */
  answer: number;
  why: string;
}

export interface Month {
  n: number;
  title: string;
  focus: string;
  goals: string[];
  /** Topics each weekend covers; used as the outline when the sessions are not written yet */
  outline: [string[], string[]];
  testTopics: string[];
  sessions?: Session[];
  test?: Question[];
}

export const PASS_PCT = 80;
export const SESSIONS_PER_MONTH = 2;
export const HOURS_PER_SESSION = "2 to 3";

export const TASK_LABEL: Record<TaskKind, string> = {
  read: "Read",
  rig: "Training rig",
  shop: "At the shop",
  write: "Write",
  study: "Study",
};
