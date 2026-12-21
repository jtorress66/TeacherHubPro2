import { describe, expect, it } from 'vitest';
import type { ProjectRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { supportGuidance } from '../drafting/supports.ts';
import { ProjectWriter, projectSystemPrompt, reviewProject } from './project-writer.ts';

const request: ProjectRequest = {
  subject: 'Math',
  grade: '3',
  standards: [
    {
      code: 'CCSS.Math.Content.3.NF.A.1',
      description: 'Understand a fraction 1/b as the quantity formed by 1 part of a whole.',
    },
  ],
  angle: 'our town after the storm',
  days: 3,
  language: 'en',
  supports: [],
};

const project = {
  standards: ['CCSS.Math.Content.3.NF.A.1'],
  title: 'Shelves for the corner store',
  scenario:
    'After the storm, the corner store needs new shelves. Plan how to split each shelf into equal parts for different goods.',
  days: [
    { steps: ['Measure a shelf strip of paper.', 'Fold it into 2, 3 and 4 equal parts.'] },
    { steps: ['Decide which goods get 1/2, 1/3 or 1/4 of a shelf.'] },
    { steps: ['Draw the final plan.', 'Present it to a partner.'] },
  ],
  materials: ['Paper strips', 'Ruler', 'Colored pencils'],
  deliverables: [
    'Draw your shelf plan and label each part with its fraction.',
    'Explain why 1/4 of a shelf is smaller than 1/2.',
  ],
  criteria: [
    {
      name: 'Fractions',
      levels: [
        'Every part is equal and labeled correctly',
        'Most parts are equal and labeled',
        'Some parts are unequal or mislabeled',
        'Parts are not equal or not labeled',
      ],
    },
    {
      name: 'Explaining',
      levels: ['Clear reason with an example', 'Clear reason', 'Partly clear', 'No reason given'],
    },
  ],
};

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown, req = request) => {
  const reviewed = reviewProject(reply(value), req);
  return reviewed.ok ? null : reviewed.error;
};

describe('ProjectWriter', () => {
  it('sends the class, standards, angle, days and language, and returns the project', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(project));

    const draft = unwrap(await new ProjectWriter(llm).write(request));

    expect(draft).toEqual({
      title: project.title,
      scenario: project.scenario,
      days: project.days.map((day) => day.steps),
      materials: project.materials,
      deliverables: project.deliverables,
      criteria: project.criteria.map((row) => ({ name: row.name, descriptors: row.levels })),
    });
    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(projectSystemPrompt);
    expect(prompt).toContain('"code":"CCSS.Math.Content.3.NF.A.1"');
    expect(prompt).toContain('"angle":"our town after the storm"');
    expect(prompt).toContain('"days":3');
    expect(prompt).toContain('Write in English.');
    expect(prompt.startsWith(message?.stablePrefix ?? '')).toBe(true);
    expect(message?.stablePrefix).not.toContain('CCSS');
    expect(prompt).not.toContain('Learning supports');
  });

  it('builds in the learning-support areas the teacher chose', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(project));
    await new ProjectWriter(llm).write({ ...request, supports: ['writing', 'attention'] });
    expect(llm.requests[0]?.messages[0]?.content).toContain(
      supportGuidance(['writing', 'attention']),
    );
  });

  it('asks again with the problem when a reply cannot be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ ...project, days: project.days.slice(0, 2) }))
      .replyWith(JSON.stringify(project));

    unwrap(await new ProjectWriter(llm).write(request));

    expect(llm.requests).toHaveLength(2);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('Plan exactly 3 days');
  });

  it('refuses replies that do not fit the request or the rules', () => {
    expect(problemOf('not json')).toBe('The reply was not one JSON object.');
    expect(problemOf({ ...project, standards: ['4.NF.A.2'] })).toContain('Use exactly');
    expect(problemOf({ ...project, deliverables: [] })).toContain('"deliverables"');
    expect(
      problemOf({ ...project, criteria: [{ name: 'Only', levels: ['a', 'b', 'c', 'd'] }] }),
    ).toContain('"criteria"');
    expect(
      problemOf({
        ...project,
        criteria: [project.criteria[0], { name: 'Three', levels: ['a', 'b', 'c'] }],
      }),
    ).toContain('4 "levels"');
    expect(problemOf({ ...project, title: 'x'.repeat(121) })).toContain('"title"');
    expect(
      problemOf({ ...project, scenario: `${project.scenario} It also covers 4.NF.A.2.` }),
    ).toContain('standard code');
    expect(problemOf({ ...project, title: 'Shelves for [student name]' })).toContain('placeholder');
    const spanish = {
      ...project,
      title: 'Repisas para la tienda de la esquina',
      scenario:
        'Después de la tormenta, la tienda de la esquina necesita repisas nuevas para todos los productos que vende.',
      days: [
        { steps: ['Mide una tira de papel y dóblala en partes iguales.'] },
        { steps: ['Decide qué productos van en cada parte de la repisa.'] },
        { steps: ['Dibuja el plan final y preséntalo a un compañero.'] },
      ],
      deliverables: ['Dibuja tu plan y escribe la fracción de cada parte.'],
    };
    expect(problemOf(spanish)).toContain('English');
    expect(reviewProject(reply(project, 'max_tokens'), request)).toMatchObject({ ok: false });
  });
});
