export const countryRules: Record<string, { zone: string; weekend: number[] }> = {
  AU: { zone: "Australia/Sydney", weekend: [0, 6] },
  GB: { zone: "Europe/London", weekend: [0, 6] },
  PK: { zone: "Asia/Karachi", weekend: [0, 6] },
  SA: { zone: "Asia/Riyadh", weekend: [5, 6] },
  US: { zone: "America/New_York", weekend: [0, 6] },
};
