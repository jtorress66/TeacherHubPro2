import { liveTools, type LivePlayer, type LiveTools } from '@thp/domain';
import type { SchoolRepository, StudentProfileRepository } from '@thp/ports';

export interface LiveSupportDeps {
  readonly schools: SchoolRepository;
  readonly studentProfiles: StudentProfileRepository;
}

/**
 * What a player's supports open on their own device: for that player and the scoring only, never
 * the host's screen or a classmate's. Null in a school with TeacherHubPro 2.0 turned off.
 */
export async function playerTools(
  deps: LiveSupportDeps,
  player: LivePlayer,
): Promise<LiveTools | null> {
  const school = await deps.schools.findById(player.schoolId);
  if (school?.preview !== true) return null;
  const profile = await deps.studentProfiles.findById(player.schoolId, player.studentId);
  return liveTools(profile?.supports ?? []);
}
