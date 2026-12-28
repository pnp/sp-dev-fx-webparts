import type { Risk } from "../models/Audit";

const RISK_RULES: readonly { pattern: RegExp; risk: Exclude<Risk, "low"> }[] = [
  { pattern: /FullControl/i, risk: "high" },
  { pattern: /ReadWrite\.All$|Write\.All$|Manage\.All$/i, risk: "high" },
  {
    pattern: /^(Directory|RoleManagement|Application|AppRoleAssignment)\./i,
    risk: "high",
  },
  { pattern: /^Mail\.Send|^Sites\.Manage/i, risk: "high" },
  {
    pattern: /\.Read\.All$|ReadWrite|\.Create$|\.Send$|^user_impersonation$/i,
    risk: "medium",
  },
];

export function assessRisk(scope: string): Risk {
  return RISK_RULES.find((rule) => rule.pattern.test(scope))?.risk ?? "low";
}
