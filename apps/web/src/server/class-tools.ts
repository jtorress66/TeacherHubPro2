import type { MessageKey } from '@thp/i18n';

// What a teacher does with one class, in named groups. A page whose name does not say what it is
// for has a short line that does.

interface ClassTool {
  /** Under the class's own page. */
  readonly path: string;
  readonly label: MessageKey;
  readonly hint?: MessageKey;
}

export function classTools(has2: boolean) {
  const learning: readonly ClassTool[] = [
    { path: 'curriculum-map', label: 'standards.mapTitle', hint: 'classes.hintMap' },
    { path: 'standards', label: 'standards.coverageOpen', hint: 'classes.hintCoverage' },
    { path: 'skills', label: 'skills.open', hint: 'classes.hintSkills' },
    { path: 'helper', label: 'skills.helperNav', hint: 'classes.hintHelper' },
    { path: 'projects', label: 'skills.projectNav', hint: 'classes.hintProjects' },
  ];
  return [
    {
      id: 'everyday',
      tools: [
        { path: 'attendance', label: 'attendance.take' },
        { path: 'attendance/report', label: 'attendance.report' },
        { path: 'assignments', label: 'assignmentsPage.open' },
        { path: 'student-links', label: 'studentLinks.open', hint: 'classes.hintStudentLinks' },
        { path: 'sub-packet', label: 'subPacket.open', hint: 'classes.hintSubPacket' },
      ],
    },
    {
      id: 'grades',
      tools: [
        { path: 'gradebook', label: 'gradebook.open' },
        { path: 'report-cards', label: 'gradebook.reportCards' },
      ],
    },
    {
      id: 'learning',
      tools: has2 ? learning : learning.filter(({ path }) => path === 'standards'),
    },
    {
      id: 'families',
      tools: [
        { path: 'portal-links', label: 'portalLinks.open', hint: 'classes.hintPortal' },
        { path: 'pickup-list', label: 'contacts.pickupLink', hint: 'classes.hintPickup' },
      ],
    },
  ] as const satisfies readonly { readonly id: string; readonly tools: readonly ClassTool[] }[];
}
