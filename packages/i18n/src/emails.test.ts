import { describe, expect, it } from 'vitest';
import {
  announcementEmail,
  applicationNoticeEmail,
  applicationReceivedEmail,
  familyMessageNoticeEmail,
  familyReplyNoticeEmail,
  followUpEmail,
  inboxReplyEmail,
  confirmEmailEmail,
  consentReminderEmail,
  progressReminderEmail,
  emailTemplates,
  portalLinkEmail,
  schoolDeletionEmail,
  leadNoticeEmail,
  setPasswordEmail,
  trialReminderEmail,
  businessBriefEmail,
  weeklyHealthEmail,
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

describe('consentReminderEmail', () => {
  const input = {
    language: 'es' as const,
    firstName: 'Ana',
    schoolName: 'Escuela <Luna>',
    title: 'Excursión al museo',
    url: 'https://teacherhubpro.com/es/p/abc123',
  };

  it('asks the family to answer, in their language, with their new portal link', () => {
    const mail = consentReminderEmail(input);
    expect(mail.subject).toBe('Por favor, responda: Excursión al museo');
    expect(mail.text).toContain('Escuela <Luna> le pide su respuesta sobre Ana');
    expect(mail.text).toContain(input.url);
    expect(mail.text).toContain('Los enlaces anteriores ya no funcionan.');
    expect(mail.html).toContain(`href="${input.url}"`);
    expect(mail.html).toContain('Escuela &lt;Luna&gt;');
  });

  it('is written in every language', () => {
    for (const language of locales) {
      expect(consentReminderEmail({ ...input, language }).subject).toContain('Excursión al museo');
    }
  });
});

describe('progressReminderEmail', () => {
  const input = {
    language: 'es' as const,
    firstName: 'Ana',
    schoolName: 'Escuela <Luna>',
    title: 'Progreso del trimestre',
    url: 'https://teacherhubpro.com/es/p/abc123',
  };

  it('asks the family to read and sign, in their language, with their new portal link', () => {
    const mail = progressReminderEmail(input);
    expect(mail.subject).toBe('Por favor, lea y firme: Progreso del trimestre');
    expect(mail.text).toContain('Escuela <Luna> le envió el informe de progreso de Ana');
    expect(mail.text).toContain(input.url);
    expect(mail.text).toContain('Los enlaces anteriores ya no funcionan.');
    expect(mail.html).toContain(`href="${input.url}"`);
  });

  it('is written in every language', () => {
    for (const language of locales) {
      expect(progressReminderEmail({ ...input, language }).subject).toContain(
        'Progreso del trimestre',
      );
    }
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

describe('inboxReplyEmail', () => {
  const site = 'https://teacherhubpro.com';

  it('sends the founder’s reply as written, in paragraphs, with the signature in its language', () => {
    const mail = inboxReplyEmail(
      {
        language: 'es',
        subject: 'Re: Precios',
        body: 'Hola, Ana:\n\nEl plan escolar cuesta $6 por maestro.\nVea https://teacherhubpro.com/es/pricing <b>',
      },
      site,
    );
    expect(mail.subject).toBe('Re: Precios');
    expect(mail.text).toContain('Hola, Ana:\n\nEl plan escolar cuesta $6 por maestro.');
    expect(mail.text).toContain('Fundador y CEO · TeacherHubPro');
    expect(mail.html).toContain('<p style="margin:0 0 16px">Hola, Ana:</p>');
    expect(mail.html).toContain('href="https://teacherhubpro.com/es/pricing"');
    expect(mail.html).toContain('&lt;b&gt;');
    expect(mail.html).not.toContain('<b>');
  });
});

describe('followUpEmail', () => {
  const site = 'https://teacherhubpro.com';
  const links = {
    demo: `${site}/es/demo`,
    freeTools: `${site}/es/free-tools`,
    pricing: `${site}/es/pricing`,
    signup: `${site}/es/signup`,
    help: `${site}/es/help`,
    billing: `${site}/es/app/billing`,
    login: `${site}/es/login`,
    resources: `${site}/es/resources`,
    privacy: `${site}/es/privacy`,
  };
  const prices = {
    monthly: '$9.99',
    yearly: '$79',
    school: '$6',
    schoolMinimum: 10,
    district: '$4',
    districtMinimum: 100,
  };
  const input = {
    kind: 'lead_thanks' as const,
    language: 'es' as const,
    firstName: 'Mía <3',
    trialDays: 7,
    links,
    prices,
    unsubscribeUrl: null,
  };

  it('thanks a lead in their language, with the demo, free tools and pricing as links', () => {
    const mail = followUpEmail(input, site);
    expect(mail.subject).toBe('Gracias por comunicarse con TeacherHubPro');
    expect(mail.text).toContain('Hola, Mía <3:');
    expect(mail.html).toContain('Hola, Mía &lt;3:');
    for (const url of [links.demo, links.freeTools, links.pricing]) {
      expect(mail.text).toContain(url);
      expect(mail.html).toContain(`href="${url}"`);
    }
  });

  it('ends with the founder’s signature in the email’s language', () => {
    const spanish = followUpEmail(input, site);
    expect(spanish.text).toContain('Juan H. Torres');
    expect(spanish.text).toContain('Fundador y CEO · TeacherHubPro');
    expect(spanish.text).toContain('(939) 459-0145 · jtorres@teacherhubpro.com');
    expect(spanish.html).toContain('Vea la demo en 5 minutos');
    expect(spanish.html).toContain('href="mailto:jtorres@teacherhubpro.com"');
    expect(spanish.html).toContain('IA para maestros y escuelas');
    const english = followUpEmail({ ...input, language: 'en' }, site);
    expect(english.text).toContain('Founder and CEO · TeacherHubPro');
    expect(english.html).toContain(`href="${site}/en/demo"`);
    expect(english.text).not.toContain('The TeacherHubPro team');
  });

  it('puts the unsubscribe link only on emails that have one', () => {
    expect(followUpEmail(input, site).text).not.toContain('Darse de baja');
    const checkIn = followUpEmail(
      { ...input, kind: 'trial_check_in', unsubscribeUrl: `${site}/es/unsubscribe?token=abc` },
      site,
    );
    expect(checkIn.subject).toBe('¿Cómo le va con TeacherHubPro?');
    expect(checkIn.text).toContain(
      `¿No desea recibir estos correos? Darse de baja: ${site}/es/unsubscribe?token=abc`,
    );
    expect(checkIn.html).toContain(`href="${site}/es/unsubscribe?token=abc"`);
    expect(checkIn.text).toContain(links.help);
  });

  it('writes each email with its own subject and the trial length', () => {
    const subjects = (
      ['lead_thanks', 'lead_follow_up', 'welcome', 'trial_check_in', 'after_trial'] as const
    ).map((kind) => followUpEmail({ ...input, kind, language: 'en', firstName: 'Mia' }, site));
    expect(subjects.map((m) => m.subject)).toEqual([
      'Thanks for reaching out to TeacherHubPro',
      'Any questions about TeacherHubPro?',
      'Welcome to TeacherHubPro, Mia!',
      'How is TeacherHubPro going?',
      'How was your TeacherHubPro trial?',
    ]);
    expect(subjects[1]?.text).toContain(`free for 7 days: ${links.signup}`);
    expect(subjects[4]?.text).toContain(links.billing);
    // A link at the end of a sentence keeps its full stop outside the link.
    expect(subjects[4]?.html).toContain(`href="${links.billing}"`);
  });

  it('welcomes every educator with the founder’s letter: features, links and the catalog’s prices', () => {
    const welcome = followUpEmail(
      { ...input, kind: 'welcome', language: 'en', firstName: 'Mia' },
      site,
    );
    expect(welcome.text.startsWith('Dear Educator,')).toBe(true);
    expect(welcome.text).toContain('I’m Juan Torres, the founder.');
    expect(welcome.text).toContain('Your free trial lasts 7 days, with every feature included');
    expect(welcome.text).toContain('• Prep Agent: type one sentence');
    for (const url of [links.demo, links.login, links.help, links.resources, links.privacy]) {
      expect(welcome.html).toContain(`href="${url}"`);
    }
    expect(welcome.text).toContain(
      'TeacherHubPro is $6 per teacher per month for schools (billed yearly, 10 teachers minimum) and $4 per teacher per month for districts (billed yearly, 100 teachers minimum). Individual teachers pay $9.99 a month or $79 a year.',
    );
    expect(welcome.html).toContain(`href="${links.pricing}"`);
    expect(welcome.text).toContain('Thank you again, and welcome!');
    expect(welcome.text).not.toContain('Unsubscribe');
    const spanish = followUpEmail({ ...input, kind: 'welcome' }, site);
    expect(spanish.text.startsWith('Estimado educador:')).toBe(true);
    expect(spanish.text).toContain('$6 por maestro al mes');
  });
});

describe('weeklyHealthEmail', () => {
  const report = {
    week: '2026-11-30',
    numbers: {
      income: { grossCents: 2997, feeCents: 177, refundCents: 0 },
      claudeCents: 900,
      bunnyCents: null,
    },
    fixedWeeklyCents: 705,
    leftOverCents: 1215,
    complete: false,
    weekBefore: { leftOverCents: -300 },
    monthlyRecurringCents: 2997,
    payingSubscriptions: 3,
    signups: [
      { channel: 'linkedin' as const, count: 4 },
      { channel: null, count: 1 },
    ],
    customers: [],
  };
  const url = 'https://teacherhubpro.com/en/app/super-admin/health';

  it('lists last week’s money, what is not known, sign-ups by channel and the notes', () => {
    const mail = weeklyHealthEmail({
      language: 'en',
      report,
      notes: ['LinkedIn brought 4 sign-ups <wow>.'],
      url,
    });
    expect(mail.subject).toBe('TeacherHubPro weekly numbers: week of 2026-11-30');
    expect(mail.text).toContain('Customers paid: $29.97');
    expect(mail.text).toContain('Claude (AI): $9.00');
    expect(mail.text).toContain('Bunny (videos): not known');
    expect(mail.text).toContain('Left over: $12.15');
    expect(mail.text).toContain('Not every cost is connected yet');
    expect(mail.text).toContain('The week before, the left over was -$3.00.');
    expect(mail.text).toContain('$29.97 a month from 3 paying subscriptions');
    expect(mail.text).toContain('• LinkedIn: 4');
    expect(mail.text).toContain('• Not known: 1');
    expect(mail.text).toContain('LinkedIn brought 4 sign-ups <wow>.');
    expect(mail.html).toContain('&lt;wow&gt;');
    expect(mail.html).toContain(`href="${url}"`);
  });

  it('is written in the owner’s language, and leaves the notes out when there are none', () => {
    const mail = weeklyHealthEmail({
      language: 'es',
      report: { ...report, numbers: null, weekBefore: null, signups: [] },
      notes: [],
      url,
    });
    expect(mail.subject).toBe('Números semanales de TeacherHubPro: semana del 2026-11-30');
    expect(mail.text).toContain('Pagado por clientes: no se sabe');
    expect(mail.text).toContain('Aún no hay registros.');
    expect(mail.text).not.toContain('Notas del asistente');
  });
});
