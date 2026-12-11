// Prints the white paper for schools to a tagged PDF (screen readers can follow it). After editing
// docs/papers/student-data-and-ai.html, run from apps/web:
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
    '<div style="font-size:8px;width:100%;text-align:center;color:#55607a">TeacherHubPro · How TeacherHubPro protects student data and uses AI safely · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
  margin: { top: '0.7in', bottom: '0.8in', left: '0.85in', right: '0.85in' },
});
await browser.close();
