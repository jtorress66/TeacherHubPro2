import type { SampleSchoolMessages } from './marketing-types.ts';

// "立即试用"：访客的示例学校，中文。
export const sampleSchoolZh: SampleSchoolMessages = {
  sampleSchool: {
    navLink: '立即试用',
    tryButton: '试用示例学校（无需注册）',
    schoolName: '河畔小学',
    teacherName: '示例教师',
    metaTitle: '立即试用 TeacherHubPro，无需注册',
    metaDescription:
      '打开一所带有虚构班级的示例学校，在 24 小时内使用 TeacherHubPro 的全部功能。无需注册，无需银行卡。',
    title: '立即试用 TeacherHubPro，无需注册',
    intro:
      '打开一所已经有虚构班级的示例学校：学生、一周的考勤、成绩、本周的教案、一份待批改的测验和一个课堂互动游戏。',
    pointHours: '它会开放 {hours} 小时，之后连同其中的所有内容一起删除。',
    pointAi:
      '包含 {tries} 次真实的 AI 使用机会：教案、练习单、游戏等。备好一周的课会用掉其中 {prep} 次。',
    pointOff: '邮件、付款以及与其他应用的连接均已关闭。',
    pointPrivate: '请不要输入真实的学生信息。',
    signedInNote: '你已登录。打开示例学校会先让你退出自己的账户。',
    start: '打开我的示例学校',
    endedTitle: '你的示例学校已结束',
    endedText:
      '它已连同其中的所有内容一起删除。你可以再打开一所，或开始免费试用，用你自己的班级使用 TeacherHubPro。',
    barLabel: '示例学校',
    barEnds: '{hours} 小时后结束。',
    barEndsSoon: '不到一小时后结束。',
    barTries: '还剩 {left} 次 AI 机会（共 {total} 次）。',
    barPrivate: '请不要输入真实的学生信息。',
    barTrial: '开始免费试用',
    locked: '免费试用中可用。示例学校不会发送邮件、不收取付款，也不连接其他应用。',
    superAdmin: '示例学校 · {date} 结束 · 已用 {used}/{total} 次 AI 机会',
  },
};
