'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { findStudents, type FinderStudent } from '../server/student-finder.ts';

const initialsOf = (student: FinderStudent): string =>
  `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();

/** Search by name and filter by class; each card opens the student's Student 360. */
export function StudentFinder(props: {
  readonly locale: Locale;
  readonly classes: readonly { readonly id: string; readonly name: string }[];
  readonly students: readonly FinderStudent[];
}) {
  const { locale, classes, students } = props;
  const t = createTranslator(locale);
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState<string | null>(null);
  const names = new Map(classes.map((cls) => [cls.id, cls.name]));
  const found = findStudents(students, search, classId);

  if (students.length === 0) {
    return <p className="muted">{t('student360.finderEmpty')}</p>;
  }
  return (
    <div className="stack student-finder">
      <div className="field finder-search">
        <label htmlFor="student-search">{t('student360.finderSearch')}</label>
        <input
          id="student-search"
          type="search"
          value={search}
          placeholder={t('student360.finderSearchHint')}
          autoComplete="off"
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        />
      </div>
      {classes.length > 1 ? (
        <div className="finder-classes" role="group" aria-label={t('student360.finderClasses')}>
          {[{ id: null, name: t('student360.finderAll') }, ...classes].map((cls) => (
            <button
              key={cls.id ?? 'all'}
              type="button"
              className="finder-class"
              aria-pressed={classId === cls.id}
              onClick={() => {
                setClassId(cls.id);
              }}
            >
              {cls.name}
            </button>
          ))}
        </div>
      ) : null}
      {found.length === 0 ? (
        <p className="muted" role="status">
          {t('student360.finderNone')}
        </p>
      ) : (
        <ul className="finder-cards" aria-label={t('student360.finderTitle')}>
          {found.map((student) => {
            const name = `${student.firstName} ${student.lastName}`;
            return (
              <li key={student.id}>
                <Link
                  className="finder-card"
                  href={`/${locale}/app/classes/${student.classId}/students/${student.id}`}
                  aria-label={t('student360.finderOpen', { name })}
                  data-testid="finder-card"
                >
                  <span className="profile-avatar finder-avatar" aria-hidden="true">
                    {initialsOf(student)}
                  </span>
                  <span className="finder-card-text">
                    <strong>{name}</strong>
                    <span className="muted">{names.get(student.classId) ?? ''}</span>
                  </span>
                  <span className="finder-card-go" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
