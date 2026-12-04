// lib/basivisRules.ts

export type BasivisInput = {
  direction: string;
  tragline: string;
  elements: string;
  constraints: string;
};

export type BasivisIntegrityLevel = "weak" | "partial" | "strong";

export type BasivisAnalysis = {
  score: number;
  summary: string;
  blindspots: string[];
  integrity: {
    direction: BasivisIntegrityLevel;
    tragline: BasivisIntegrityLevel;
    elements: BasivisIntegrityLevel;
    constraints: BasivisIntegrityLevel;
  };
  improvements: string[];
  tension: string[];
  signals: {
    direction: string[];
    tragline: string[];
    elements: string[];
    constraints: string[];
  };
  balance: {
    lengthBalanceIssue: boolean;
    honestyGap: boolean;
  };
};

// ---------- Helpers ----------

function wordCount(text: string): number {
  return text.trim().length === 0
    ? 0
    : text.trim().split(/\s+/).length;
}

function hasAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((k) => lower.includes(k.toLowerCase()));
}

function extractSignalsDirection(text: string): string[] {
  const signals: string[] = [];
  if (hasAny(text, ["build", "create", "launch", "start"])) signals.push("outcome");
  if (hasAny(text, ["for ", "target", "audience", "customer", "user"])) signals.push("audience");
  if (hasAny(text, ["change", "transform", "shift", "impact"])) signals.push("change");
  if (hasAny(text, ["why", "purpose", "reason", "because"])) signals.push("purpose");
  return signals;
}

function extractSignalsTragline(text: string): string[] {
  const signals: string[] = [];
  if (hasAny(text, ["principle", "core", "backbone", "foundation", "fundament"])) signals.push("principle");
  if (hasAny(text, ["mechanism", "engine", "system", "logic"])) signals.push("mechanism");
  if (hasAny(text, ["belief", "stance", "attitude", "haltung"])) signals.push("stance");
  return signals;
}

function extractSignalsElements(text: string): string[] {
  const signals: string[] = [];
  if (hasAny(text, ["system", "module", "component", "service", "feature"])) signals.push("components");
  if (hasAny(text, ["process", "workflow", "pipeline"])) signals.push("processes");
  if (hasAny(text, ["tool", "platform", "stack"])) signals.push("infrastructure");
  return signals;
}

function extractSignalsConstraints(text: string): string[] {
  const signals: string[] = [];
  if (hasAny(text, ["time", "no time", "busy", "deadline"])) signals.push("time");
  if (hasAny(text, ["money", "budget", "no budget", "cost"])) signals.push("money");
  if (hasAny(text, ["skill", "ability", "can’t", "cannot"])) signals.push("skills");
  if (hasAny(text, ["fear", "anxiety", "unsure", "doubt"])) signals.push("emotional");
  if (hasAny(text, ["market", "competition", "regulation", "external"])) signals.push("external");
  if (hasAny(text, ["alone", "solo", "no team"])) signals.push("capacity");
  return signals;
}

function clarityScore(text: string): number {
  const wc = wordCount(text);
  if (wc === 0) return 0;

  let score = 0;
  if (hasAny(text, ["specific", "exact", "concrete", "number", "metric"])) score += 2;
  if (/\d/.test(text)) score += 2;
  if (hasAny(text, ["impact", "change", "better", "future", "growth"])) score -= 1;
  if (wc > 80) score -= 1; // Gefahr von Verwässerung
  if (wc >= 15 && wc <= 80) score += 1;

  return Math.max(0, Math.min(5, score));
}

function integrityFrom(text: string, signals: string[], minWords = 10): BasivisIntegrityLevel {
  const wc = wordCount(text);
  if (wc === 0) return "weak";
  if (wc < minWords) return "weak";
  if (signals.length === 0) return "weak";

  const clarity = clarityScore(text);
  if (clarity >= 3 && signals.length >= 2) return "strong";
  if (clarity >= 1) return "partial";
  return "weak";
}

function detectHonestyGap(direction: string, constraints: string): boolean {
  const dirWords = wordCount(direction);
  const conWords = wordCount(constraints);
  if (dirWords === 0) return false;
  if (dirWords >= 60 && conWords <= 10) return true;
  return false;
}

function detectLengthBalanceIssue(input: BasivisInput): boolean {
  const counts = [
    wordCount(input.direction),
    wordCount(input.tragline),
    wordCount(input.elements),
    wordCount(input.constraints),
  ];
  const max = Math.max(...counts);
  const min = Math.min(...counts);
  return max > 0 && min > 0 && max / min >= 4;
}

function detectTension(input: BasivisInput): string[] {
  const t: string[] = [];
  const d = input.direction.toLowerCase();
  const c = input.constraints.toLowerCase();

  if (d.includes("global") && c.includes("no time")) {
    t.push("Tension between global ambition and 'no time' constraint.");
  }
  if (d.includes("enterprise") && c.includes("solo")) {
    t.push("Tension between enterprise-level ambition and solo capacity.");
  }
  if (d.includes("fast") && d.includes("perfect")) {
    t.push("Tension between speed and perfection.");
  }
  if (d.includes("big") && c.includes("no budget")) {
    t.push("Tension between big ambition and no budget.");
  }

  return t;
}

function riskDensityLevel(constraints: string): "low" | "balanced" | "high" {
  const wc = wordCount(constraints);
  if (wc === 0) return "low";

  const riskSignals = extractSignalsConstraints(constraints);
  if (riskSignals.length === 0) return "low";
  if (riskSignals.length >= 4) return "high";
  return "balanced";
}

function computeBaseScore(integrity: BasivisAnalysis["integrity"], tensionCount: number, honestyGap: boolean): number {
  let score = 0;

  const map: Record<BasivisIntegrityLevel, number> = {
    weak: 10,
    partial: 20,
    strong: 30,
  };

  score += map[integrity.direction];
  score += map[integrity.tragline];
  score += map[integrity.elements];
  score += map[integrity.constraints];

  if (tensionCount > 0) score -= 10;
  if (honestyGap) score -= 10;

  return Math.max(0, Math.min(100, score));
}

// ---------- Improvements & Summary ----------

function buildBlindspots(
  input: BasivisInput,
  integrity: BasivisAnalysis["integrity"],
  signals: BasivisAnalysis["signals"],
  honestyGap: boolean,
  riskLevel: "low" | "balanced" | "high"
): string[] {
  const blindspots: string[] = [];

  if (integrity.direction === "weak") {
    blindspots.push("Direction is underdeveloped.");
  }
  if (integrity.tragline === "weak") {
    blindspots.push("Tragline is thin.");
  }
  if (integrity.elements === "weak") {
    blindspots.push("Elements are not fully articulated.");
  }
  if (integrity.constraints === "weak") {
    blindspots.push("Constraints are not fully acknowledged.");
  }

  if (honestyGap) {
    blindspots.push("Vision is strong, but constraint awareness is low (Honesty Gap).");
  }

  if (riskLevel === "low" && wordCount(input.constraints) > 0) {
    blindspots.push("Constraints are mentioned, but risks remain vague.");
  }

  return blindspots;
}

function buildImprovements(
  input: BasivisInput,
  integrity: BasivisAnalysis["integrity"],
  tension: string[],
  honestyGap: boolean,
  riskLevel: "low" | "balanced" | "high"
): string[] {
  const improvements: string[] = [];

  const dirW = wordCount(input.direction);
  const traW = wordCount(input.tragline);
  const eleW = wordCount(input.elements);
  const conW = wordCount(input.constraints);

  const allStrong =
    integrity.direction === "strong" &&
    integrity.tragline === "strong" &&
    integrity.elements === "strong" &&
    integrity.constraints === "strong" &&
    tension.length === 0 &&
    !honestyGap;

  if (allStrong) {
    improvements.push("The structure carries. No further reinforcement is necessary at this stage.");
    return improvements;
  }

  if (integrity.direction === "weak") {
    improvements.push(
      "Strengthen your direction by making the outcome and audience more concrete — describe what you are building and for whom."
    );
  }

  if (integrity.tragline === "weak") {
    improvements.push(
      "Clarify the backbone: formulate the core principle or mechanism that holds everything together."
    );
  }

  if (integrity.elements === "weak") {
    improvements.push(
      "Your idea is promising, but the elements are thin — identify the 3–5 core components or systems required."
    );
  }

  if (integrity.constraints === "weak") {
    improvements.push(
      "Increase structural honesty by naming concrete constraints: time, resources, skills, dependencies or external factors."
    );
  }

  if (honestyGap) {
    improvements.push(
      "Your vision is well articulated, but reality is underrepresented — add 2–3 concrete constraints that could slow or break execution."
    );
  }

  if (riskLevel === "high") {
    improvements.push(
      "You name many risks — reduce structural overload by prioritizing the few constraints that matter most for execution."
    );
  }

  if (riskLevel === "low" && conW > 0 && conW < 15) {
    improvements.push(
      "Constraints are mentioned, but remain vague — specify where resistance is most likely to appear in practice."
    );
  }

  if (tension.length > 0) {
    improvements.push(
      "Resolve structural tension by deciding which side has priority — ambition or capacity, speed or depth, scale or stability."
    );
  }

  if (dirW > 0 && dirW < 15) {
    improvements.push(
      "Your direction is very compact — if it feels right, expand it slightly to include outcome, audience and movement."
    );
  }

  if (traW > 0 && traW < 10) {
    improvements.push(
      "The backbone is minimal — one or two additional sentences can make the carrying principle more explicit."
    );
  }

  if (eleW > 0 && eleW < 10) {
    improvements.push(
      "Elements are present, but thin — name at least the essential systems or components that must exist."
    );
  }

  return improvements;
}

function buildSummary(score: number, integrity: BasivisAnalysis["integrity"], honestyGap: boolean): string {
  if (score === 0) {
    return "The structure is currently very weak — all four rooms can be reinforced to reach a stable architecture.";
  }

  const strongCount = Object.values(integrity).filter((v) => v === "strong").length;
  const weakCount = Object.values(integrity).filter((v) => v === "weak").length;

  if (strongCount >= 3 && weakCount === 0 && !honestyGap) {
    return "Your vision shows a structurally mature architecture — most core dimensions are strong and coherent.";
  }

  if (honestyGap) {
    return "Your vision is clearly articulated, but constraint awareness is underdeveloped — reality needs more structural weight.";
  }

  if (weakCount >= 2) {
    return "Your vision has recognizable direction, but the backbone, elements and constraints need more structural depth.";
  }

  return "Your vision shows partial structural stability — some areas are clear, others require further thinking and reinforcement.";
}

// ---------- Main Engine ----------

export function analyzeBasivis(input: BasivisInput): BasivisAnalysis {
  const directionSignals = extractSignalsDirection(input.direction);
  const traglineSignals = extractSignalsTragline(input.tragline);
  const elementsSignals = extractSignalsElements(input.elements);
  const constraintsSignals = extractSignalsConstraints(input.constraints);

  const integrity: BasivisAnalysis["integrity"] = {
    direction: integrityFrom(input.direction, directionSignals, 12),
    tragline: integrityFrom(input.tragline, traglineSignals, 10),
    elements: integrityFrom(input.elements, elementsSignals, 10),
    constraints: integrityFrom(input.constraints, constraintsSignals, 10),
  };

  const honestyGap = detectHonestyGap(input.direction, input.constraints);
  const lengthBalanceIssue = detectLengthBalanceIssue(input);
  const tension = detectTension(input);
  const riskLevel = riskDensityLevel(input.constraints);

  const baseScore = computeBaseScore(integrity, tension.length, honestyGap);

  const blindspots = buildBlindspots(input, integrity, {
    direction: directionSignals,
    tragline: traglineSignals,
    elements: elementsSignals,
    constraints: constraintsSignals,
  }, honestyGap, riskLevel);

  const improvements = buildImprovements(input, integrity, tension, honestyGap, riskLevel);
  const summary = buildSummary(baseScore, integrity, honestyGap);

  return {
    score: baseScore,
    summary,
    blindspots,
    integrity,
    improvements,
    tension,
    signals: {
      direction: directionSignals,
      tragline: traglineSignals,
      elements: elementsSignals,
      constraints: constraintsSignals,
    },
    balance: {
      lengthBalanceIssue,
      honestyGap,
    },
  };
}
