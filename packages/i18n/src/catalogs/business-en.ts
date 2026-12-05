// The business assistant on the super admin pages: the morning brief and its email.

export const businessEn = {
  businessAssistant: {
    nav: 'Business assistant',
    title: 'Business assistant',
    intro:
      'Every morning after 7:00 (Puerto Rico time) the assistant writes a short brief from the platform’s numbers and emails it to you. It only suggests; you decide. It never reads student information.',
    spend: 'AI spent this month: {spent} of {cap}',
    writeNow: 'Write today’s brief now',
    requested: 'Asked for. The brief appears here within a few minutes; refresh the page.',
    exists: 'Today’s brief is already written or on its way.',
    overBudget: 'This month’s AI budget is used up. Briefs start again next month.',
    none: 'No briefs yet. The first one is written after 7:00.',
    today: 'Today',
    status_requested: 'Asked for: it will be written in the next few minutes.',
    status_writing: 'Being written…',
    status_failed: 'This brief could not be written. You can ask again.',
    actions: 'Suggested actions',
    open: 'Open {page}',
    target_leads: 'Leads',
    target_schools: 'Schools',
    target_users: 'Users',
    target_blog: 'Blog posts',
    target_seo: 'Search (SEO)',
    cost: 'AI cost: {cost}',
    history: 'Earlier briefs',
    emailSubject: 'Your TeacherHubPro morning brief, {day}',
    emailIntro: 'Here is today’s brief from your business assistant. It only suggests; you decide.',
    emailActions: 'Suggested actions:',
    emailButton: 'Open the Business assistant',
  },
  seo: {
    nav: 'Search (SEO)',
    title: 'Search (SEO)',
    intro:
      'How teacherhubpro.com does in Google and Bing search over the last 28 days with settled numbers (search engines take about 3 days to settle them), next to the 28 days before. The numbers are collected every morning after 6:00 (Puerto Rico time).',
    refresh: 'Refresh now',
    refreshStarted: 'Asked for. The new numbers appear here within a minute or two.',
    refreshRunning: 'Collecting the numbers…',
    sample: 'Sample',
    sampleNote: 'Made-up numbers for testing: this search engine is not connected here.',
    notConnected: 'Not connected',
    error_not_connected: 'Add this search engine’s key in Render to see its numbers.',
    error_unauthorized: 'The search engine refused the key. Check the key in Render.',
    error_not_found: 'The site is not in this account, or the key has no access to it.',
    error_unavailable:
      'The search engine did not answer. The numbers are collected again tomorrow, or press Refresh now.',
    never: 'No numbers yet. They are collected after 6:00, or press Refresh now.',
    period: '{from} to {to}',
    collected: 'Collected {time}',
    metric: 'Number',
    last28: 'Last 28 days',
    previous28: 'The 28 days before',
    change: 'Change',
    clicks: 'Clicks',
    impressions: 'Times shown',
    clickRate: 'Click rate',
    position: 'Average position',
    queries: 'Top searches',
    pages: 'Top pages',
    search: 'Search',
    page: 'Page',
    almost: 'Almost on page 1',
    almostHint:
      'Searches at positions 8 to 20: a clearer title, a better description or a few more helpful words on the page can move them onto page 1 or up it.',
    nothing: 'Nothing yet.',
    noPositions: 'Bing does not give positions here yet.',
    audit: {
      title: 'Site audit',
      intro:
        'Once a week the assistant reads every page in the sitemap, the way search engines do, and lists what to fix. It also checks how fast the main pages load on a phone.',
      run: 'Run audit now',
      started: 'Asked for. The audit starts within a minute and takes a few minutes.',
      running: 'The audit is running. This page updates by itself.',
      never:
        'No audit yet. The first one runs after 5:00 (Puerto Rico time), or press Run audit now.',
      sampleNote:
        'Made-up pages and speeds for testing: this copy of the app does not read the live site.',
      checked: 'Audited {time} · Pages checked: {count}',
      sitemapFailed:
        'The sitemap could not be read, so no pages were checked. The next audit tries again, or press Run audit now.',
      problems: 'Problems found',
      none: 'No problems found on any page.',
      pageCount: 'Pages: {count}',
      more: 'And {count} more.',
      speedTitle: 'Speed on a phone',
      speedHint:
        'From Google’s PageSpeed Insights. Scores of 90 and up are good; the main content should show within 2.5 seconds, and the layout shift should stay under 0.1.',
      performance: 'Speed score',
      seoScore: 'SEO score',
      lcp: 'Main content shows',
      cls: 'Layout shift',
      seconds: '{seconds} s',
      notChecked: 'Not checked',
      speedError_not_connected:
        'Not connected: add a PageSpeed Insights key (PAGESPEED_API_KEY) to the worker in Render to check speed.',
      speedError_unauthorized:
        'Google refused the PageSpeed key. Check that the PageSpeed Insights API is turned on for it.',
      speedError_not_found: 'Google could not check these pages.',
      speedError_unavailable: 'PageSpeed Insights did not answer. The next audit tries again.',
    },
    issues: {
      unreachable: 'Did not load',
      error_status: 'Error page (such as 404)',
      noindex: 'Hidden from search',
      redirected: 'Sitemap address redirects',
      canonical_elsewhere: 'Points search engines to another address',
      missing_title: 'No title',
      missing_description: 'No description',
      duplicate_title: 'Same title as another page',
      duplicate_description: 'Same description as another page',
      short_title: 'Title too short',
      long_title: 'Title too long',
      short_description: 'Description too short',
      long_description: 'Description too long',
      no_h1: 'No main heading',
      many_h1: 'More than one main heading',
      missing_lang: 'No language set',
      thin_content: 'Little text',
      images_without_alt: 'Pictures without a description',
    },
    fixes: {
      unreachable:
        'The address did not answer at all. Open it to check; it may have been a short outage.',
      error_status:
        'The sitemap lists an address that answers with an error. Bring the page back or take it out of the sitemap.',
      noindex:
        'The page asks search engines not to list it. Fine for private pages, but a public page should not do this.',
      redirected:
        'The sitemap should list the final address, not one that sends visitors somewhere else.',
      canonical_elsewhere:
        'Its canonical tag names a different page, so search engines list that one instead.',
      missing_title: 'Search results show the title as the blue link. Every page needs one.',
      missing_description:
        'Search engines show the description under the link. Write one of 70 to 160 characters.',
      duplicate_title: 'Each page needs its own title, so search engines know which one to show.',
      duplicate_description: 'Give each page its own description that says what is on it.',
      short_title:
        'Use 30 to 60 characters (about half that in Chinese), with the words people search for.',
      long_title:
        'Search results cut titles after about 60 characters. Put the important words first.',
      short_description:
        'Use 70 to 160 characters (about half that in Chinese) that say what the page offers.',
      long_description: 'Search results cut descriptions after about 160 characters.',
      no_h1: 'Each page should have one main heading (H1) that says what it is about.',
      many_h1: 'Keep one main heading (H1) and make the others smaller headings.',
      missing_lang:
        'The page does not say which language it is in, which helps search engines show it to the right people.',
      thin_content:
        'Under 200 words. Pages that explain more tend to rank better; add text where it helps readers.',
      images_without_alt:
        'Pictures need a short description (alt text) for screen readers and image search.',
    },
  },
};
