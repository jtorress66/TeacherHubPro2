import type { BusinessMessages } from './marketing-types.ts';

export const businessZh: BusinessMessages = {
  businessAssistant: {
    nav: '业务助手',
    title: '业务助手',
    intro:
      '每天早上 7:00（波多黎各时间）之后，助手会根据平台数据写一份简短摘要并通过电子邮件发给您。它只提供建议，由您决定。它从不读取学生信息。',
    spend: '本月 AI 花费：{spent}，上限 {cap}',
    writeNow: '立即撰写今天的摘要',
    requested: '已提交请求。摘要会在几分钟内显示在这里，请刷新页面。',
    exists: '今天的摘要已写好或正在撰写。',
    overBudget: '本月的 AI 预算已用完。摘要将在下个月恢复。',
    none: '还没有摘要。第一份会在 7:00 之后撰写。',
    today: '今天',
    status_requested: '已请求：将在接下来几分钟内撰写。',
    status_writing: '正在撰写…',
    status_failed: '无法撰写这份摘要。您可以再次请求。',
    actions: '建议的行动',
    open: '打开{page}',
    target_leads: '潜在客户',
    target_schools: '学校',
    target_users: '用户',
    target_blog: '博客文章',
    cost: 'AI 费用：{cost}',
    history: '以前的摘要',
    emailSubject: '您的 TeacherHubPro 晨间摘要，{day}',
    emailIntro: '这是业务助手今天的摘要。它只提供建议，由您决定。',
    emailActions: '建议的行动：',
    emailButton: '打开业务助手',
  },
};
