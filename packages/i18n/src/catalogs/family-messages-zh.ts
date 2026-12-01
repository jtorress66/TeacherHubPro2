import type { FamilyMessagesMessages } from './marketing-types.ts';

// 家长与老师之间的留言（中文）。
export const familyMessagesZh: FamilyMessagesMessages = {
  familyMessages: {
    navLink: '留言',
    title: '与家长的留言',
    intro: '家长可以在家长门户中给孩子的老师留言。班级老师在这里回复，家长在门户中查看回复。',
    oversight: '学校管理人员可以查看这些留言。',
    noConversations: '还没有家长留言。',
    newCount: '{count} 条新留言',
    conversationTitle: '留言：{name}',
    back: '返回留言',
    readOnly: '你可以查看这段对话。只有班级老师可以回复。',
    from_family: '家长',
    from_staff: '学校',
    newBadge: '新',
    reply: '你的回复',
    send: '发送',
    sent: '已发送。',
    portalHeading: '与老师的留言',
    portalIntro:
      '给孩子的老师留言。回复会显示在这里。如果学校有你的电子邮箱，收到回复时我们也会发邮件提醒你。',
    portalNone: '还没有留言。',
    portalMessage: '你的留言',
    portalSend: '发送',
    portalSent: '已发送。老师的回复会显示在这里。',
    portalTooMany: '今天通过此链接发送的留言较多，请明天再试。',
    emailTeacherSubject: '{className} 的一位家长给你留言了',
    emailTeacherBody:
      '{className} 的一位家长给你留言了。留言保存在 TeacherHubPro 中：请登录查看并回复。',
    emailTeacherButton: '查看留言',
    emailFamilySubject: '{school}：老师已回复',
    emailFamilyBody: '{className} 的老师回复了你的留言。请打开你的家长门户链接查看。',
    emailPrivacy: '为保护隐私，留言内容不会通过电子邮件发送。',
    file: '留言',
    col_from: '来自',
    col_author: '发送人',
    col_message: '留言内容',
  },
};
