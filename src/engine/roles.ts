// Trial roles (provisional; replaced by the role spec). Display texts live outside the engine.

/** Good or Evil: the two sides of the game. */
export type Side = "good" | "evil";

export type Category = "woodfolk" | "stranger" | "fogwalker" | "fog";

export type RoleId =
  | "tracker"
  | "guardian"
  | "herbalist"
  | "woodcutter"
  | "wanderer"
  | "hermit"
  | "fogweaver"
  | "masked"
  | "heir"
  | "eavesdropper"
  | "fog";

export type Role = {
  id: RoleId;
  category: Category;
  /** A repeatable role may appear more than once in one Role set. */
  repeatable: boolean;
};

export const TRIAL_ROLES: readonly Role[] = [
  { id: "tracker", category: "woodfolk", repeatable: false },
  { id: "guardian", category: "woodfolk", repeatable: false },
  { id: "herbalist", category: "woodfolk", repeatable: false },
  { id: "woodcutter", category: "woodfolk", repeatable: true },
  { id: "wanderer", category: "stranger", repeatable: false },
  { id: "hermit", category: "stranger", repeatable: false },
  { id: "fogweaver", category: "fogwalker", repeatable: false },
  { id: "masked", category: "fogwalker", repeatable: false },
  { id: "heir", category: "fogwalker", repeatable: false },
  { id: "eavesdropper", category: "fogwalker", repeatable: false },
  { id: "fog", category: "fog", repeatable: false },
];
