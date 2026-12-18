/**
 * The study helper answers students on Claude Haiku 5.5, thinking lightly so replies come fast
 * and cheap. Haiku has no server-side fallback model, so none is asked for.
 */
export const studyHelperClaude = {
  model: 'claude-haiku-5-5',
  effort: 'low',
  serverFallback: false,
} as const;
