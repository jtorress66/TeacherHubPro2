// Prints a paper for schools (docs/papers/*.html) to a tagged PDF that screen readers can follow.
// The footer shows the page's <title>. After editing a paper, run from apps/web, for example:
//   node scripts/print-paper.mjs ../../docs/papers/student-data-and-ai.html public/papers/student-data-and-ai.pdf
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [, , html, pdf] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(html).href);
await page.pdf({
  path: pdf,
  format: 'Letter',
  printBackground: true,
  tagged: true,
  outline: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate:
    '<div style="font-size:8px;width:100%;text-align:center;color:#55607a">TeacherHubPro · <span class="title"></span> · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
  margin: { top: '0.7in', bottom: '0.8in', left: '0.85in', right: '0.85in' },
});
await browser.close();
