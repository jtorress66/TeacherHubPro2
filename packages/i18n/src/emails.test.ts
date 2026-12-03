import { describe, expect, it } from 'vitest';
import {
  announcementEmail,
  applicationNoticeEmail,
  applicationReceivedEmail,
  familyMessageNoticeEmail,
  familyReplyNoticeEmail,
  confirmEmailEmail,
  emailTemplates,
  portalLinkEmail,
  schoolDeletionEmail,
  leadNoticeEmail,
  setPasswordEmail,
  trialReminderEmail,
  businessBriefEmail,
  weeklyUpdateEmail,
} from './emails.ts';
import { locales } from './locales.ts';

describe('portalLinkEmail', () => {
  const input = {
    language: 'es' as const,
    firstName: 'Ana',
    schoolName: 'Escuela <Luna>',
    className: 'Historia 6',
    url: 'https://teacherhubpro-web.onrender.com/es/p/abc123',
  };

  it('writes the email in the parent’s language, with the configured site link', () => {
    const mail = portalLinkEmail(input);
    expect(mail.subject).toBe('Progreso de Ana en Escuela <Luna>');
    expect(mail.text).toContain(input.url);
    expect(mail.text).toContain('Historia 6');
    expect(mail.html).toContain(`href="${input.url}"`);
    expect(mail.text).toMatch(/solo lectura/u);
  });

  it('escapes names in the HTML', () => {
    expect(portalLinkEmail(input).html).toContain('Escuela &lt;Luna&gt;');
    expect(portalLinkEmail(input).html).not.toContain('<Luna>');
  });

  it('is written in every language', () => {
    for (const language of locales) {
      expect(portalLinkEmail({ ...input, language }).subject).toContain('Ana');
    }
    expect(portalLinkEmail({ ...input, language: 'zh' }).subject).not.toBe(
      portalLinkEmail(input).subject,
    );
  });
});

describe('trialReminderEmail', () => {
  it('says how many days are left and links to billing', () => {
    const mail = trialReminderEmail({
      language: 'en',
      name: 'Juan',
      daysLeft: 3,
      billingUrl: 'https://app.test/en/app/billing',
    });
    expect(mail.subject).toBe('Your TeacherHubPro trial ends in 3 days');
    expect(mail.text).toContain('Hi Juan,');
    expect(mail.html).toContain('href="https://app.test/en/app/billing"');
  });

  it('has a last-day wording', () => {
    expect(
      trialReminderEmail({ language: 'es', name: 'Juan', daysLeft: 1, billingUrl: 'https://x' })
        .subject,
    ).toBe('Su prueba de TeacherHubPro termina hoy');
  });
});

describe('application emails', () => {
  it('tells the family, in their language, that the school received the application', () => {
    const mail = applicationReceivedEmail({ language: 'es', schoolName: 'Escuela Luna' });
    expect(mail.subject).toContain('Escuela Luna');
    expect(mail.html).toContain('lang="es"');
  });

  it('tells the school a new application arrived, with a link to read it', () => {
    const mail = applicationNoticeEmail({
      language: 'en',
      schoolName: 'Escuela Luna',
      url: 'https://teacherhubpro.com/en/app/applications/a1',
    });
    expect(mail.subject).toContain('Escuela Luna');
    expect(mail.html).toContain('https://teacherhubpro.com/en/app/applications/a1');
  });
});

describe('family message notices', () => {
  it('tells the teacher a family of a class wrote, with a link to sign in and read it', () => {
    const mail = familyMessageNoticeEmail({
      language: 'en',
      className: 'Arte 3',
      url: 'https://teacherhubpro.com/en/app/messages/s1',
    });
    expect(mail.subject).toContain('Arte 3');
    expect(mail.html).toContain('https://teacherhubpro.com/en/app/messages/s1');
    expect(mail.text).toMatch(/The message stays in TeacherHubPro/u);
  });

  it('tells the family, in their language, that the teacher replied in their portal', () => {
    const mail = familyReplyNoticeEmail({
      language: 'es',
      schoolName: 'Escuela Luna',
      className: 'Arte 3',
    });
    expect(mail.subject).toContain('Escuela Luna');
    expect(mail.text).toMatch(/portal familiar/u);
    expect(mail.html).toContain('lang="es"');
  });
});

describe('announcementEmail', () => {
  const input = {
    language: 'es' as const,
    title: 'No hay clases el <lunes>',
    body: 'Queridas familias:\n\nEl lunes es feriado.',
    schoolName: 'Escuela Luna',
    className: null,
  };

  it('sends the post as written: its title as the subject, one paragraph per block', () => {
    const mail = announcementEmail(input);
    expect(mail.subject).toBe('No hay clases el <lunes>');
    expect(mail.text).toContain('El lunes es feriado.');
    expect(mail.html).toContain('No hay clases el &lt;lunes&gt;');
    expect(mail.html).not.toContain('<lunes>');
    expect(mail.html).toContain('lang="es"');
  });

  it('says who sent it, in the family’s language: the school, or a class’s teacher', () => {
    expect(announcementEmail(input).text).toMatch(/Enviado por Escuela Luna/u);
    expect(announcementEmail({ ...input, language: 'en', className: 'Art 3' }).text).toMatch(
      /Sent by the teacher of Art 3 at Escuela Luna/u,
    );
  });
});

describe('weeklyUpdateEmail', () => {
  const input = {
    language: 'es' as const,
    subject: 'Esta semana en Historia 7',
    body: 'Queridas familias:\n\n• Lunes: <Causas>\n• Martes: Batallas\n\nSaludos,\nSra. Rivera',
    schoolName: 'Escuela Luna',
  };

  it('sends the teacher’s text as written, one paragraph per block, lines kept', () => {
    const mail = weeklyUpdateEmail(input);
    expect(mail.subject).toBe('Esta semana en Historia 7');
    expect(mail.text).toContain(input.body);
    expect(mail.text).toContain('Escuela Luna');
    expect(mail.html).toContain('• Lunes: &lt;Causas&gt;<br>• Martes: Batallas');
    expect(mail.html).not.toContain('<Causas>');
    expect(mail.html).toContain('lang="es"');
  });

  it('says who sent it, in the family’s language', () => {
    expect(weeklyUpdateEmail(input).text).toMatch(/Enviado por un maestro de Escuela Luna/u);
    expect(weeklyUpdateEmail({ ...input, language: 'en' }).text).toMatch(
      /Sent by a teacher at Escuela Luna/u,
    );
  });
});

describe('setPasswordEmail', () => {
  const url = 'https://app.test/es/set-password#secret';

  it('welcomes a new account with a link to choose a password', () => {
    const mail = setPasswordEmail({ language: 'es', name: 'Ana', url, purpose: 'welcome' });
    expect(mail.subject).toBe('Su cuenta de TeacherHubPro');
    expect(mail.text).toContain('Hola, Ana:');
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.text).toMatch(/3 días/u);
  });

  it('has a reset wording', () => {
    const mail = setPasswordEmail({ language: 'en', name: 'Ana', url, purpose: 'reset' });
    expect(mail.subject).toBe('Reset your TeacherHubPro password');
    expect(mail.text).toMatch(/ignore this email/u);
  });
});

describe('confirmEmailEmail', () => {
  const url = 'https://teacherhubpro.com/en/confirm-email#secret';

  it('asks the person to confirm their address, with a one-time link that expires', () => {
    const mail = confirmEmailEmail({ language: 'en', name: 'Ana <A>', url });
    expect(mail.subject).toBe('Confirm your email for TeacherHubPro');
    expect(mail.text).toContain('Hi Ana <A>,');
    expect(mail.text).toContain(url);
    expect(mail.text).toMatch(/AI tools/u);
    expect(mail.text).toMatch(/3 days/u);
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.html).toContain('Ana &lt;A&gt;');
  });

  it('is written in every language', () => {
    for (const language of locales) {
      expect(confirmEmailEmail({ language, name: 'Ana', url }).text).toContain(url);
    }
    expect(confirmEmailEmail({ language: 'es', name: 'Ana', url }).subject).toBe(
      'Confirme su correo para TeacherHubPro',
    );
  });
});

describe('schoolDeletionEmail', () => {
  const url = 'https://teacherhubpro.com/en/app/settings';
  const deleteAfter = new Date('2026-12-19T15:30:00Z');

  it('gives the date, the school and where to cancel', () => {
    const mail = schoolDeletionEmail({
      language: 'en',
      name: 'Ana',
      schoolName: 'Luna <School>',
      deleteAfter,
      settingsUrl: url,
    });
    expect(mail.subject).toBe('Your school’s data will be deleted on December 19, 2026');
    expect(mail.text).toContain('Hi Ana,');
    expect(mail.text).toContain('all of the data of Luna <School>');
    expect(mail.text).toMatch(/did not ask for this/u);
    expect(mail.text).toContain(url);
    expect(mail.html).toContain('Luna &lt;School&gt;');
    expect(mail.html).toContain(`href="${url}"`);
  });

  it('is written in every language', () => {
    for (const language of locales) {
      const input = { language, name: 'Ana', schoolName: 'Luna', deleteAfter, settingsUrl: url };
      expect(schoolDeletionEmail(input).text).toContain(url);
    }
    expect(
      schoolDeletionEmail({
        language: 'es',
        name: 'Ana',
        schoolName: 'Luna',
        deleteAfter,
        settingsUrl: url,
      }).subject,
    ).toBe('Los datos de su escuela se eliminarán el 19 de diciembre de 2026');
  });
});

describe('leadNoticeEmail', () => {
  it('lists the lead’s details for the team, escaping them in HTML', () => {
    const mail = leadNoticeEmail({
      lead: {
        name: 'Pat <Principal>',
        email: 'pat@lincoln.edu',
        organization: 'Lincoln Middle',
        role: 'principal',
        phone: null,
        interest: 'demo',
        source: 'contact',
        message: 'A demo, please.',
        page: '/en/contact',
        score: 'high',
      },
    });
    expect(mail.subject).toBe('New high lead: Pat <Principal>');
    expect(mail.text).toContain('Email: pat@lincoln.edu');
    expect(mail.text).toContain('A demo, please.');
    expect(mail.html).toContain('Pat &lt;Principal&gt;');
  });
});

describe('emailTemplates', () => {
  const site = 'https://teacherhubpro.com';
  const lead = {
    name: 'Pat',
    email: 'pat@lincoln.edu',
    organization: null,
    role: 'principal',
    phone: null,
    interest: 'demo',
    source: 'contact',
    message: null,
    page: null,
    score: 'high',
  };

  it('brands every email with the logo, the name and a link to the site', () => {
    const templates = emailTemplates(site);
    const mails = [
      templates.leadNotice({ lead }),
      templates.trialReminder({ language: 'es', name: 'Ana', daysLeft: 3, billingUrl: site }),
      templates.setPassword({ language: 'fr', name: 'Ana', url: site, purpose: 'reset' }),
      templates.portalLink({
        language: 'en',
        firstName: 'Ana',
        schoolName: 'Luna',
        className: '5A',
        url: site,
      }),
      templates.weeklyUpdate({ language: 'en', subject: 'Week', body: 'Hi', schoolName: 'Luna' }),
      templates.confirmEmail({ language: 'pt', name: 'Ana', url: site }),
      templates.schoolDeletionRequested({
        language: 'de',
        name: 'Ana',
        schoolName: 'Luna',
        deleteAfter: new Date('2026-12-19T00:00:00Z'),
        settingsUrl: site,
      }),
    ];
    for (const mail of mails) {
      expect(mail.html).toContain(`<img src="${site}/brand/logo-mark.png"`);
      expect(mail.html).toContain('alt="TeacherHubPro"');
      expect(mail.html).toContain(`href="${site}"`);
      expect(mail.text).toContain(site);
    }
  });

  it('puts the logo beside the team signature', () => {
    const html = emailTemplates(site).leadNotice({ lead }).html;
    expect(html).toMatch(/logo-mark\.png"[^>]*>\s*<\/td>\s*<td[^>]*>The TeacherHubPro team/u);
  });

  it('shows no image when the site address is not configured', () => {
    const mail = emailTemplates('').leadNotice({ lead });
    expect(mail.html).not.toContain('<img');
    expect(mail.html).toContain('The TeacherHubPro team');
  });
});

describe('businessBriefEmail', () => {
  const brief = {
    day: '2026-12-03',
    summary: 'Three new teachers <signed up>.',
    actions: [{ title: 'Follow up', why: 'A school asked.', target: 'leads' as const }],
    url: 'https://teacherhubpro.com/es/app/super-admin/assistant',
  };

  it('gives the day, the summary, each action and a button to the page, in the reader’s language', () => {
    const mail = businessBriefEmail({ language: 'es', ...brief });
    expect(mail.subject).toBe('Su resumen matutino de TeacherHubPro, 2026-12-03');
    expect(mail.text).toContain('Three new teachers <signed up>.');
    expect(mail.text).toContain('Follow up: A school asked.');
    expect(mail.text).toContain(brief.url);
    expect(mail.html).toContain('Abrir el Asistente de negocio');
  });

  it('escapes what the AI wrote', () => {
    expect(businessBriefEmail({ language: 'en', ...brief }).html).toContain('&lt;signed up&gt;');
  });
});
