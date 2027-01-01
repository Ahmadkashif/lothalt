/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Lothalt",
  /** Short, lower case. Used for cookies and file names. */
  slug: "lothalt",
  port: 5247,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 200, tables: 2 } } as Plan,
  plans: [
    { id: "one", name: "One table", monthly: 199, currency: "USD", stripePriceEnv: "STRIPE_PRICE_ONE", limits: { members: 10, storageMb: 5000, tables: 1 } },
    { id: "four", name: "Four tables", monthly: 640, currency: "USD", stripePriceEnv: "STRIPE_PRICE_FOUR", limits: { members: 40, storageMb: 20000, tables: 4 } },
    { id: "twelve", name: "Twelve tables", monthly: 1680, currency: "USD", stripePriceEnv: "STRIPE_PRICE_TWELVE", limits: { members: 150, storageMb: 60000, tables: 12 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/csv"],
  },
};
