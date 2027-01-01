import type { Migration, MigrationProvider } from 'kysely/migration';
import * as initial from './0001_initial.ts';
import * as accounts from './0002_accounts.ts';
import * as classes from './0003_classes.ts';
import * as attendanceDetails from './0004_attendance_details.ts';
import * as gradebook from './0005_gradebook.ts';
import * as lessonPlanner from './0006_lesson_planner.ts';
import * as assistant from './0007_assistant.ts';
import * as assignments from './0008_assignments.ts';
import * as games from './0009_games.ts';
import * as live from './0010_live.ts';
import * as learning from './0011_learning.ts';
import * as portals from './0012_portals.ts';
import * as formsExports from './0013_forms_exports.ts';
import * as googleQuizzes from './0014_google_quizzes.ts';
import * as dropGoogleQuizzes from './0015_drop_google_quizzes.ts';
import * as student360 from './0016_student_360.ts';
import * as prepBatches from './0017_prep_batches.ts';
import * as admin from './0018_admin.ts';
import * as marketing from './0019_marketing.ts';
import * as planFormat from './0020_plan_format.ts';
import * as hardening from './0021_hardening.ts';
import * as rubrics from './0022_rubrics.ts';
import * as canvaConnections from './0023_canva_connections.ts';
import * as microsoftConnections from './0024_microsoft_connections.ts';
import * as microsoftTeams from './0025_microsoft_teams.ts';
import * as accountProtections from './0026_account_protections.ts';
import * as reconfirmPasswordAccounts from './0027_reconfirm_password_accounts.ts';
import * as calendarFeeds from './0028_calendar_feeds.ts';
import * as lti from './0029_lti.ts';
import * as ltiRosters from './0030_lti_rosters.ts';
import * as approvalLog from './0031_approval_log.ts';
import * as oneSignIn from './0032_one_sign_in.ts';
import * as ltiGrades from './0033_lti_grades.ts';
import * as jobProgress from './0034_job_progress.ts';
import * as sampleClasses from './0035_sample_classes.ts';
import * as usedTickets from './0036_used_tickets.ts';
import * as referrals from './0037_referrals.ts';
import * as schoolDeletions from './0038_school_deletions.ts';
import * as schoolFeatures from './0039_school_features.ts';
import * as familyLanguages from './0040_family_languages.ts';
import * as curriculumGuides from './0041_curriculum_guides.ts';
import * as assignmentStandards from './0042_assignment_standards.ts';
import * as sampleSchools from './0043_sample_schools.ts';
import * as schoolNews from './0044_school_news.ts';
import * as lunchMenus from './0045_lunch_menus.ts';
import * as schoolDocuments from './0046_school_documents.ts';
import * as familyMessages from './0047_family_messages.ts';
import * as admissions from './0048_admissions.ts';
import * as applicationEnrollment from './0049_application_enrollment.ts';
import * as studentContacts from './0050_student_contacts.ts';
import * as admissionWelcomeEs from './0051_admission_welcome_es.ts';
import * as businessBriefs from './0052_business_briefs.ts';
import * as blog from './0053_blog.ts';
import * as blogPlan from './0054_blog_plan.ts';
import * as blogResources from './0055_blog_resources.ts';
import * as seoReports from './0056_seo_reports.ts';
import * as siteAudits from './0057_site_audits.ts';
import * as signupLeads from './0058_signup_leads.ts';
import * as followUps from './0059_follow_ups.ts';
import * as snippetFixes from './0060_snippet_fixes.ts';
import * as inbox from './0061_inbox.ts';
import * as socialPosts from './0062_social_posts.ts';
import * as outreachLetters from './0063_outreach_letters.ts';
import * as generationSources from './0064_generation_sources.ts';
import * as leadArrivals from './0065_lead_arrivals.ts';
import * as businessHealth from './0066_business_health.ts';
import * as healthReports from './0067_health_reports.ts';
import * as familyConsents from './0068_family_consents.ts';
import * as consentRules from './0069_consent_rules.ts';
import * as trialAiAllowance from './0070_trial_ai_allowance.ts';
import * as progressReports from './0071_progress_reports.ts';
import * as schoolNameKey from './0072_school_name_key.ts';
import * as contentLanguage from './0073_content_language.ts';
import * as liveLessons from './0074_live_lessons.ts';
import * as liveTeams from './0075_live_teams.ts';
import * as liveAnswerTypes from './0076_live_answer_types.ts';
import * as gameHomework from './0077_game_homework.ts';
import * as schoolPreview from './0078_school_preview.ts';
import * as supportPlans from './0079_support_plans.ts';
import * as supportPlanFollowUp from './0080_support_plan_follow_up.ts';
import * as studentProfiles from './0081_student_profiles.ts';
import * as skillPaths from './0082_skill_paths.ts';
import * as familyCards from './0083_family_cards.ts';
import * as studyHelper from './0084_study_helper.ts';
import * as projects from './0085_projects.ts';
import * as growthCoach from './0086_growth_coach.ts';
import * as privacyCenter from './0087_privacy_center.ts';
import * as pilots from './0088_pilots.ts';
import * as sharedLibrary from './0089_shared_library.ts';
import * as impactReports from './0090_impact_reports.ts';
import * as spokenAnswers from './0091_spoken_answers.ts';
import * as assignmentVersions from './0092_assignment_versions.ts';
import * as gameVersions from './0093_game_versions.ts';
import * as observations from './0095_observations.ts';
import * as planSupports from './0096_plan_supports.ts';
import * as sharedSupports from './0097_shared_supports.ts';
import * as schoolStandards from './0098_school_standards.ts';
import * as ownStandards from './0099_own_standards.ts';
import * as curriculumMaps from './0100_curriculum_maps.ts';
import * as standardsSchedules from './0101_standards_schedules.ts';
import * as presentationStandards from './0102_presentation_standards.ts';
import * as courses from './0103_courses.ts';
import * as practicePictures from './0104_practice_pictures.ts';
import * as blogPositioning from './0105_blog_positioning.ts';
import * as blogHomeschooling from './0106_blog_homeschooling.ts';
import * as previewForAll from './0094_preview_for_all.ts';

/** Ordered list of migrations, bundled with the code (no filesystem lookups at runtime). */
const migrations: Readonly<Record<string, Migration>> = {
  '0001_initial': initial,
  '0002_accounts': accounts,
  '0003_classes': classes,
  '0004_attendance_details': attendanceDetails,
  '0005_gradebook': gradebook,
  '0006_lesson_planner': lessonPlanner,
  '0007_assistant': assistant,
  '0008_assignments': assignments,
  '0009_games': games,
  '0010_live': live,
  '0011_learning': learning,
  '0012_portals': portals,
  '0013_forms_exports': formsExports,
  '0014_google_quizzes': googleQuizzes,
  '0015_drop_google_quizzes': dropGoogleQuizzes,
  '0016_student_360': student360,
  '0017_prep_batches': prepBatches,
  '0018_admin': admin,
  '0019_marketing': marketing,
  '0020_plan_format': planFormat,
  '0021_hardening': hardening,
  '0022_rubrics': rubrics,
  '0023_canva_connections': canvaConnections,
  '0024_microsoft_connections': microsoftConnections,
  '0025_microsoft_teams': microsoftTeams,
  '0026_account_protections': accountProtections,
  '0027_reconfirm_password_accounts': reconfirmPasswordAccounts,
  '0028_calendar_feeds': calendarFeeds,
  '0029_lti': lti,
  '0030_lti_rosters': ltiRosters,
  '0031_approval_log': approvalLog,
  '0032_one_sign_in': oneSignIn,
  '0033_lti_grades': ltiGrades,
  '0034_job_progress': jobProgress,
  '0035_sample_classes': sampleClasses,
  '0036_used_tickets': usedTickets,
  '0037_referrals': referrals,
  '0038_school_deletions': schoolDeletions,
  '0039_school_features': schoolFeatures,
  '0040_family_languages': familyLanguages,
  '0041_curriculum_guides': curriculumGuides,
  '0042_assignment_standards': assignmentStandards,
  '0043_sample_schools': sampleSchools,
  '0044_school_news': schoolNews,
  '0045_lunch_menus': lunchMenus,
  '0046_school_documents': schoolDocuments,
  '0047_family_messages': familyMessages,
  '0048_admissions': admissions,
  '0049_application_enrollment': applicationEnrollment,
  '0050_student_contacts': studentContacts,
  '0051_admission_welcome_es': admissionWelcomeEs,
  '0052_business_briefs': businessBriefs,
  '0053_blog': blog,
  '0054_blog_plan': blogPlan,
  '0055_blog_resources': blogResources,
  '0056_seo_reports': seoReports,
  '0057_site_audits': siteAudits,
  '0058_signup_leads': signupLeads,
  '0059_follow_ups': followUps,
  '0060_snippet_fixes': snippetFixes,
  '0061_inbox': inbox,
  '0062_social_posts': socialPosts,
  '0063_outreach_letters': outreachLetters,
  '0064_generation_sources': generationSources,
  '0065_lead_arrivals': leadArrivals,
  '0066_business_health': businessHealth,
  '0067_health_reports': healthReports,
  '0068_family_consents': familyConsents,
  '0069_consent_rules': consentRules,
  '0070_trial_ai_allowance': trialAiAllowance,
  '0071_progress_reports': progressReports,
  '0072_school_name_key': schoolNameKey,
  '0073_content_language': contentLanguage,
  '0074_live_lessons': liveLessons,
  '0075_live_teams': liveTeams,
  '0076_live_answer_types': liveAnswerTypes,
  '0077_game_homework': gameHomework,
  '0078_school_preview': schoolPreview,
  '0079_support_plans': supportPlans,
  '0080_support_plan_follow_up': supportPlanFollowUp,
  '0081_student_profiles': studentProfiles,
  '0082_skill_paths': skillPaths,
  '0083_family_cards': familyCards,
  '0084_study_helper': studyHelper,
  '0085_projects': projects,
  '0086_growth_coach': growthCoach,
  '0087_privacy_center': privacyCenter,
  '0088_pilots': pilots,
  '0089_shared_library': sharedLibrary,
  '0090_impact_reports': impactReports,
  '0091_spoken_answers': spokenAnswers,
  '0092_assignment_versions': assignmentVersions,
  '0093_game_versions': gameVersions,
  '0094_preview_for_all': previewForAll,
  '0095_observations': observations,
  '0096_plan_supports': planSupports,
  '0097_shared_supports': sharedSupports,
  '0098_school_standards': schoolStandards,
  '0099_own_standards': ownStandards,
  '0100_curriculum_maps': curriculumMaps,
  '0101_standards_schedules': standardsSchedules,
  '0102_presentation_standards': presentationStandards,
  '0103_courses': courses,
  '0104_practice_pictures': practicePictures,
  '0105_blog_positioning': blogPositioning,
  '0106_blog_homeschooling': blogHomeschooling,
};

export const migrationProvider: MigrationProvider = {
  getMigrations: () => Promise.resolve(migrations),
};
