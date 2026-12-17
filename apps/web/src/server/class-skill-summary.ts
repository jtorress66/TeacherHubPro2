/** The Skills page's headline numbers: from the class's levels and its approved plans. */
export function classSkillSummary(
  skills: readonly { readonly counts: { readonly reteach: number } }[],
  plans: readonly { readonly reviewDue: boolean }[],
) {
  return {
    standards: skills.length,
    needReteach: skills.filter((skill) => skill.counts.reteach > 0).length,
    plans: plans.length,
    reviewsDue: plans.filter((plan) => plan.reviewDue).length,
  };
}
