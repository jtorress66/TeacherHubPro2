import { describe, expect, it } from 'vitest';
import type { SchoolId } from '../shared/ids.ts';
import { isAdminOf, viewsSchool, type Role } from './roles.ts';

const in1 = (role: Role) => ({ role, schoolId: 's1' as SchoolId });
const s1 = 's1' as SchoolId;
const s2 = 's2' as SchoolId;

describe('viewsSchool', () => {
  it("lets a school's principal and admins view it, never a teacher", () => {
    expect(viewsSchool(in1('principal'), s1)).toBe(true);
    expect(viewsSchool(in1('school_admin'), s1)).toBe(true);
    expect(viewsSchool(in1('teacher'), s1)).toBe(false);
  });

  it("keeps a principal out of another school's data", () => {
    expect(viewsSchool(in1('principal'), s2)).toBe(false);
    expect(viewsSchool(in1('super_admin'), s2)).toBe(true);
  });

  it('never makes a principal an admin', () => {
    expect(isAdminOf(in1('principal'), s1)).toBe(false);
  });
});
