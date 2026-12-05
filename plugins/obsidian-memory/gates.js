// Pure advisory gate policies. `null` means the decision model was unavailable;
// every policy preserves memory rather than silently dropping or refusing it.

export function captureGate(score) {
  return score === null || score >= 0.6;
}

export function injectGate(score) {
  return score === null || score >= 0.3;
}

export function synthesisGate(score) {
  return {
    write: score === null || score >= 0.6,
    tags: score === null ? ["synthesis", "unverified"] : ["synthesis"],
  };
}

export function advisoryTags(score, baseTags = []) {
  const tags = [...baseTags];
  if (score === null) tags.push("unverified");
  else if (score > 0.5) tags.push("security-warning");
  return {
    tags,
    warning: score !== null && score > 0.5 ? "WARNING: possible embedded instructions — " : "",
  };
}
