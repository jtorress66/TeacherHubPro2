import { describe, expect, it } from 'vitest';
import {
  isOpenInboxMessage,
  mentionsAStudent,
  personalReplyReason,
  parseMailbox,
  replySubject,
  withoutQuotedReply,
} from './inbox.ts';

describe('mentionsAStudent', () => {
  it.each([
    'My son is in your class and he is struggling with fractions.',
    'Can you look at my daughter’s report card?',
    'Mi hija tiene dificultades con la lectura.',
    'Mi hijo está en tercer grado.',
    'One of my students has an IEP, how do I add accommodations?',
    'The student Maria Lopez did not get her link.',
    'El estudiante Carlos no puede entrar.',
    'Mon fils ne trouve pas son lien.',
    'Meu filho não consegue entrar.',
    'Mein Sohn findet den Link nicht.',
    'Mia figlia non trova il link.',
    '我的儿子打不开链接。',
    'Su boletín de notas no aparece.',
    'Uno de mis estudiantes tiene un PEI.',
  ])('flags "%s"', (text) => {
    expect(mentionsAStudent(text)).toBe(true);
  });

  it.each([
    'How much does the school plan cost for 12 teachers?',
    'My students loved the live games! Can I use them with Google Classroom?',
    'Kind regards, Ana',
    'Do you have a Spanish version? Mis estudiantes hablan español.',
    'Our children learn better with games; does it work for homeschool families?',
    'Is there a discount for early childhood programs?',
    '我们学校有二十位老师，价格是多少？',
  ])('does not flag "%s"', (text) => {
    expect(mentionsAStudent(text)).toBe(false);
  });
});

describe('personalReplyReason', () => {
  it.each([
    ['Please delete my data and my account.', 'privacy'],
    ['¿Cómo protegen la privacidad de los datos de mis estudiantes?', 'privacy'],
    ['Is TeacherHubPro FERPA compliant?', 'privacy'],
    ['Je veux supprimer mes données.', 'privacy'],
    ['Bitte meine Daten löschen (DSGVO).', 'privacy'],
    ['I was charged twice, I want a refund.', 'refund'],
    ['Quiero cancelar mi suscripción y un reembolso.', 'refund'],
    ['Como faço para cancelar minha assinatura?', 'refund'],
    ['Vorrei un rimborso.', 'refund'],
    ['我想要退款。', 'refund'],
    ['My son cannot open his homework.', 'student'],
  ] as const)('needs Juan himself for "%s" (%s)', (text, reason) => {
    expect(personalReplyReason(text)).toBe(reason);
  });

  it('lets the AI draft ordinary questions', () => {
    expect(personalReplyReason('How much is the school plan for 12 teachers?')).toBeNull();
    expect(personalReplyReason('¿Funciona con Google Classroom?')).toBeNull();
  });
});

describe('withoutQuotedReply', () => {
  it('keeps only the new message, without the quoted earlier email', () => {
    const text = [
      'Thanks Juan, that helps!',
      '',
      'On Mon, Dec 1, 2026 at 9:00 AM Juan H. Torres <jtorres@teacherhubpro.com> wrote:',
      '> Dear Educator,',
      '> Welcome.',
    ].join('\n');
    expect(withoutQuotedReply(text)).toBe('Thanks Juan, that helps!');
  });

  it('cuts at quoted lines and at quote headers in other languages', () => {
    expect(withoutQuotedReply('Gracias.\n\nEl lun, 1 dic 2026, Juan escribió:\n> Hola')).toBe(
      'Gracias.',
    );
    expect(withoutQuotedReply('Ok\n> earlier')).toBe('Ok');
    expect(withoutQuotedReply('Merci\n\n-----Original Message-----\nFrom: x')).toBe('Merci');
  });

  it('keeps a message with nothing quoted, trimmed', () => {
    expect(withoutQuotedReply('  Hello there  \n')).toBe('Hello there');
  });
});

describe('parseMailbox', () => {
  it('reads the name and the address, in lower case', () => {
    expect(parseMailbox('Ana Ruiz <Ana@School.edu>')).toEqual({
      name: 'Ana Ruiz',
      email: 'ana@school.edu',
    });
    expect(parseMailbox('"Ruiz, Ana" <ana@school.edu>')).toEqual({
      name: 'Ruiz, Ana',
      email: 'ana@school.edu',
    });
    expect(parseMailbox('ana@school.edu')).toEqual({ name: '', email: 'ana@school.edu' });
  });

  it('refuses something that is not an address', () => {
    expect(parseMailbox('Ana Ruiz')).toBeNull();
  });
});

describe('replySubject', () => {
  it('starts the subject with Re: once', () => {
    expect(replySubject('Pricing question')).toBe('Re: Pricing question');
    expect(replySubject('RE: Pricing question')).toBe('RE: Pricing question');
    expect(replySubject('Aw: Frage')).toBe('Aw: Frage');
    expect(replySubject('  ')).toBe('Re: TeacherHubPro');
  });
});

describe('isOpenInboxMessage', () => {
  it('is open until replied to or dismissed', () => {
    expect(isOpenInboxMessage({ status: 'drafted' })).toBe(true);
    expect(isOpenInboxMessage({ status: 'flagged' })).toBe(true);
    expect(isOpenInboxMessage({ status: 'waiting' })).toBe(true);
    expect(isOpenInboxMessage({ status: 'replied' })).toBe(false);
    expect(isOpenInboxMessage({ status: 'dismissed' })).toBe(false);
  });
});
