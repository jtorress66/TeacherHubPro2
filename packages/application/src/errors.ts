import { err, type Err, type SubmissionError, type ValidationError } from '@thp/domain';

export type ApplicationErrorCode =
  | 'email_taken'
  | 'invalid_credentials'
  | 'unauthenticated'
  | 'session_expired'
  | 'session_replaced'
  | 'sign_in_expired'
  | 'google_failed'
  | 'google_email_unverified'
  | 'forbidden'
  | 'not_found'
  | 'below_minimum_seats'
  | 'already_subscribed'
  | 'subscription_ended'
  | 'billing_failed'
  | 'invalid_signature'
  | 'unknown_subscription'
  | 'class_archived'
  | 'duplicate_student_number'
  | 'semester_in_use'
  | 'categories_exist'
  | 'category_in_use'
  | 'storage_unavailable'
  | 'subscription_required'
  | 'has_submissions'
  | 'too_many_attachments'
  | 'already_submitted'
  | 'not_shareable'
  | 'classroom_not_connected'
  | 'classroom_failed'
  | 'canva_not_connected'
  | 'canva_failed'
  | 'microsoft_not_connected'
  | 'microsoft_failed'
  | 'microsoft_admin_approval'
  | 'teams_not_allowed'
  | 'teams_admin_approval'
  | 'teams_school_account'
  | 'teams_declined'
  | 'teams_failed'
  | 'course_system_refused'
  | 'course_system_unavailable'
  | 'grading_off'
  | 'nothing_to_explain'
  | 'lesson_not_ended'
  | 'no_answers'
  | 'no_standards'
  | 'no_questions'
  /** An adapted version's original changed after it was drafted: draft it again. */
  | 'assignment_changed'
  /** An adapted version that changes the questions or choices, or names a condition. */
  | 'adaptation_invalid'
  /** A game version's original changed after it was drafted: draft it again. */
  | 'game_changed'
  /** A game version that changes the items or choices, breaks a game rule, or names a condition. */
  | 'game_adaptation_invalid'
  /** Pairs and groups keep their wording: their games have no versions. */
  | 'game_not_adaptable'
  /** A game not shared with a class has no students to make a version for. */
  | 'game_not_shared'
  /** A skill group with nobody in it: there is no one to plan for. */
  | 'empty_group'
  | 'name_taken'
  | 'email_failed'
  | 'google_reconnect'
  | 'google_api_disabled'
  | 'own_account'
  | 'has_classes'
  | 'in_use'
  | 'invalid_link'
  | 'setup_unavailable'
  | 'already_set_up'
  | 'rate_limited'
  | 'adult_required'
  | 'throwaway_email'
  | 'blocked_domain'
  | 'email_unconfirmed'
  | 'resend_limit'
  | 'account_suspended'
  | 'name_mismatch'
  | 'renewal_failed'
  | 'ai_off_for_school'
  | 'student_flags_off'
  | 'translations_outdated'
  | 'school_is_paying'
  | 'sample_school'
  | 'over_budget'
  | 'sample_ai_used_up'
  | 'sample_schools_full'
  | 'sources_limit'
  | 'pictures_limit'
  | 'consent_needed'
  | 'no_ai_permission'
  | 'plan_ended'
  | 'trial_already_over'
  | 'school_still_open'
  | 'trial_ai_used_up'
  | 'already_signed';

/**
 * What a use case can report: a broken validation rule (with its field) or an application-level
 * refusal. Codes only: the web app turns them into Spanish or English messages.
 */
export type UseCaseError = ValidationError | { readonly code: ApplicationErrorCode };

/** A submission rule broken: its field error, or a step out of order as a status error. */
export const submissionFailure = (error: SubmissionError): Err<UseCaseError> =>
  err('field' in error ? error : { field: 'status', code: 'not_allowed' });

export const fail = (code: ApplicationErrorCode): Err<{ readonly code: ApplicationErrorCode }> =>
  err({ code });
