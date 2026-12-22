/** Checked while typing. The server also refuses very common passwords and ones built from your name or email. */
export const PASSWORD_RULES = [
  { id: "lower", label: "One small letter (a-z)", test: (p: string) => /[a-z]/.test(p) },
  { id: "upper", label: "One capital letter (A-Z)", test: (p: string) => /[A-Z]/.test(p) },
  { id: "number", label: "One number (0-9)", test: (p: string) => /\d/.test(p) },
  { id: "special", label: "One special symbol (! @ # $ ...)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
  { id: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
] as const;

export function passwordMeetsRules(p: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(p));
}

export const PASSWORD_RULES_MESSAGE = "Password needs at least 8 characters with one small letter, one capital letter, one number and one special symbol.";
