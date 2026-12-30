/** Apprentice program: a 12-month schedule of weekend homework plus a monthly test. */

export type TaskKind = "read" | "rig" | "shop" | "write" | "study";

/** Training-rig sims that log Service calls by tech name on the shop server */
export type RigSim = "Refrigeration" | "Electrical" | "Water side";

/** Service calls a rig task requires; the worksheet pulls them from the shop server and lists them under the task */
export interface RigCalls {
  sim: RigSim;
  n: number;
}

/** A page, tab or panel the task sends the tech to */
export interface TaskLink {
  label: string;
  href: string;
}

export interface Task {
  id: string;
  kind: TaskKind;
  /** What to do, in the tech's words */
  text: string;
  /** Minutes the task should take */
  min: number;
  /** In-app link that goes with the task (older tasks); `links` wins when both are set */
  href?: string;
  /** Every page, tab or panel the task names, in the order they come up */
  links?: TaskLink[];
  /** A written answer is expected (shows a text box, saved with the worksheet) */
  prompt?: string;
  /** Service calls the task requires; the latest ones by this tech are shown and turned in with the worksheet */
  calls?: RigCalls;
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
