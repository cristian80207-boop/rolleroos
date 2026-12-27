import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

type Department =
  | 'AI & Computing'
  | 'Capital & Infrastructure'
  | 'Architecture & Patronage'
  | 'Land & Forestry'
  | 'Industrial Policy'
  | 'Culture & Patronage';

type Region = 'Palo Alto' | 'Europe & Nordics' | 'Asia-Pacific' | 'Global';

interface MarginNote {
  refNumber: string;
  label: string;
  text: string;
}

interface BenchmarkMetric {
  label: string;
  value: string;
  unit: string;
}

interface ArticleSection {
  heading?: string;
  paragraphs: string[];
}

interface Article {
  id: string;
  title: string;
  deck: string;
  department: Department | "Editor's Essay";
  author: string;
  authorRole: string;
  publishedDate: string;
  issueId: string;
  issueLabel: string;
  readTimeMinutes: number;
  tier: 'lead' | 'feature' | 'dispatch' | 'editorial';
  region?: Region;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  pullQuote: string;
  sections: ArticleSection[];
  marginNotes: MarginNote[];
  assetBenchmark?: {
    title: string;
    rows: BenchmarkMetric[];
  };
}

interface DraftEssayOption {
  optionNumber: number;
  title: string;
  angle: string;
  deck: string;
}

interface Issue {
  id: string;
  volumeLabel: string;
  seasonLabel: string;
  title: string;
  editorNote: string;
  pageCount: number;
  printSpec: string;
  coverImage: string;
  featuredTheme: string;
  editorEssay: {
    title: string;
    deck: string;
    author: string;
    authorRole: string;
    publishedDate: string;
    pullQuote: string;
    paragraphs: string[];
    assetBenchmark?: {
      title: string;
      rows: BenchmarkMetric[];
    };
  };
  draftEssayOptions?: DraftEssayOption[];
}

interface GeneratedStore {
  issues: Issue[];
  articles: Article[];
}

interface NwsForecastPeriod {
  name: string;
  temperature: number;
  temperatureUnit: string;
  windSpeed: string;
  windDirection: string;
  shortForecast: string;
  detailedForecast: string;
  isDaytime: boolean;
}

interface AiStoryDraft {
  title: string;
  deck: string;
  department: Department;
  region: Region;
  publishedDate?: string;
  readTimeMinutes?: number;
  pullQuote: string;
  paragraphs: string[];
  sourceLabel?: string;
  sourceUrl?: string;
}

interface AiIssuePayload {
  issueTitle: string;
  featuredTheme: string;
  draftEditorEssayTitle: string;
  draftEditorEssayDeck: string;
  draftEditorEssayBullets: string[];
  draftEssayOptions?: Array<{
    title: string;
    angle: string;
    deck: string;
  }>;
  stories: AiStoryDraft[];
}

const VALID_DEPARTMENTS: Department[] = [
  'AI & Computing',
  'Capital & Infrastructure',
  'Architecture & Patronage',
  'Land & Forestry',
  'Industrial Policy',
  'Culture & Patronage',
];

const VALID_REGIONS: Region[] = ['Palo Alto', 'Europe & Nordics', 'Asia-Pacific', 'Global'];

const COVER_IMAGES = [
  '/assets/rollero-news/ai_photonic_silicon_1797395700009.jpg',
  '/assets/rollero-news/ai_nordic_compute_campus_1797395700243.jpg',
  '/assets/rollero-news/ai_autonomous_robotics_1797395701796.jpg',
  '/assets/rollero-news/hero_alpine_pavilion_1797395276767.jpg',
];

const DENVER_WEATHER_IMAGE = '/assets/rollero-news/denver_winter_dec22_2026.jpg';
const STORE_PATH = path.resolve(process.cwd(), 'src/data/generatedWeeklyIssues.json');
const SUMMARY_PATH = path.resolve(process.cwd(), 'weekly-draft-summary.md');

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/Denver',
  }).format(date);
}

function formatIsoDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'America/Denver',
  }).format(date);
}

function computeNextIssueNumber(existingIssues: Issue[]): { number: number; volume: string } {
  let highest = 2; // Issue 01 = Dec 15, 2026; Issue 02 = Dec 22, 2026
  for (const issue of existingIssues) {
    const match = issue.volumeLabel.match(/No\.\s*(\d+)/i);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > highest) {
        highest = parsed;
      }
    }
  }
  return { number: highest + 1, volume: 'Vol. I' };
}

function computeNextIssueDate(existingIssues: Issue[], now: Date): Date {
  // Baseline: Vol. I, No. 02 was published Tuesday, December 22, 2026
  let latestUtcMs = Date.UTC(2026, 11, 22, 12, 0, 0);
  for (const issue of existingIssues) {
    const match = issue.id.match(/(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const y = Number.parseInt(match[1], 10);
      const m = Number.parseInt(match[2], 10) - 1;
      const d = Number.parseInt(match[3], 10);
      const ms = Date.UTC(y, m, d, 12, 0, 0);
      if (ms > latestUtcMs) {
        latestUtcMs = ms;
      }
    }
  }
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  let nextMs = latestUtcMs + sevenDaysMs;
  // If weeks were skipped, advance in weekly steps until on or after today
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0);
  while (nextMs < todayUtcMs) {
    nextMs += sevenDaysMs;
  }
  return new Date(nextMs);
}

function extractJsonObject(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1);
  }
  throw new Error('Could not find a JSON object in Gemini response.');
}

async function fetchDenverWeather(): Promise<NwsForecastPeriod[]> {
  try {
    const pointsRes = await fetch('https://api.weather.gov/points/39.7392,-104.9903', {
      headers: { 'User-Agent': 'RolleroMagazineWeeklyBot/1.0 (customerservice@rolleroassets.com)' },
    });
    if (!pointsRes.ok) {
      throw new Error(`NWS points HTTP ${pointsRes.status}`);
    }
    const pointsJson = (await pointsRes.json()) as { properties?: { forecast?: string } };
    const forecastUrl = pointsJson.properties?.forecast;
    if (!forecastUrl) {
      throw new Error('NWS forecast URL missing');
    }
    const forecastRes = await fetch(forecastUrl, {
      headers: { 'User-Agent': 'RolleroMagazineWeeklyBot/1.0 (customerservice@rolleroassets.com)' },
    });
    if (!forecastRes.ok) {
      throw new Error(`NWS forecast HTTP ${forecastRes.status}`);
    }
    const forecastJson = (await forecastRes.json()) as {
      properties?: { periods?: NwsForecastPeriod[] };
    };
    return (forecastJson.properties?.periods ?? []).slice(0, 4);
  } catch (error) {
    console.warn('Warning: could not fetch live NWS Denver forecast:', error);
    return [];
  }
}

function buildDenverWeatherArticle(
  periods: NwsForecastPeriod[],
  issueId: string,
  issueLabel: string,
  publishedDate: string,
  isoDate: string
): Article {
  const today = periods[0];
  const tonight = periods[1];
  const tomorrow = periods[2];

  const headline = today
    ? `Denver Weather Today: ${today.shortForecast} With ${today.temperature}°${today.temperatureUnit} ${
        today.isDaytime ? 'High' : 'Low'
      }`
    : 'Denver Weather Dispatch: Front Range Conditions for This Week';

  const deck = today && tonight
    ? `${today.name}: ${today.shortForecast} near ${today.temperature}°${today.temperatureUnit}. ${tonight.name}: ${tonight.shortForecast} near ${tonight.temperature}°${tonight.temperatureUnit}.`
    : 'Latest National Weather Service check-in from Rollero Assets’ home city in Denver, Colorado.';

  const paragraphs = today
    ? [
        `${today.name} in Denver, Colorado: ${today.detailedForecast}`,
        tonight ? `${tonight.name}: ${tonight.detailedForecast}` : 'Check weather.gov for updated overnight advisories.',
        tomorrow
          ? `Looking ahead to ${tomorrow.name}: ${tomorrow.detailedForecast}`
          : 'Stay prepared for fast Front Range temperature swings and shifting commuter conditions.',
      ]
    : [
        'Live National Weather Service data could not be reached automatically during this draft run. Review the latest Denver forecast at weather.gov before approving this issue.',
      ];

  const rows: BenchmarkMetric[] =
    periods.length > 0
      ? periods.slice(0, 4).map((p) => ({
          label: p.name,
          value: `${p.temperature}°${p.temperatureUnit}`,
          unit: `${p.shortForecast} · ${p.windSpeed} ${p.windDirection}`,
        }))
      : [{ label: 'Status', value: 'Pending Check', unit: 'Verify at weather.gov' }];

  return {
    id: `denver-weather-${isoDate}`,
    title: headline,
    deck,
    department: 'Land & Forestry',
    author: 'Rollero Denver Desk',
    authorRole: 'Local Weather & Front Range Dispatch',
    publishedDate,
    issueId,
    issueLabel,
    readTimeMinutes: 3,
    tier: 'feature',
    region: 'Global',
    image: DENVER_WEATHER_IMAGE,
    imageAlt: 'Downtown Denver skyline with the Front Range mountains in the background',
    imageCaption: `Denver, Colorado · ${publishedDate}. Automated National Weather Service morning briefing.`,
    pullQuote: today
      ? `Denver opens this week with ${today.shortForecast.toLowerCase()} and ${today.temperature}°${today.temperatureUnit} conditions along the Front Range.`
      : 'Front Range weather checked directly from Denver, Colorado.',
    sections: [{ heading: 'National Weather Service Briefing', paragraphs }],
    marginNotes: [
      {
        refNumber: '01',
        label: 'Source',
        text: 'National Weather Service API (https://api.weather.gov) · Denver/Boulder Forecast Office.',
      },
    ],
    assetBenchmark: {
      title: `Denver, CO · ${publishedDate} Forecast`,
      rows,
    },
  };
}

async function sendOptionalResendEmail(params: {
  subject: string;
  markdownBody: string;
  issueLabel: string;
  prUrl?: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.EDITOR_EMAIL || 'cristian80207@gmail.com';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Rollero Magazine <onboarding@resend.dev>';

  if (!apiKey) {
    console.log(
      `RESEND_API_KEY not set — skipping direct email. GitHub PR notification will still email ${toEmail}.`
    );
    return;
  }

  const lines = params.markdownBody.replace(/\n/g, '<br />');
  const html = `
    <div style="font-family: Georgia, serif; color: #171D18; max-width: 640px; line-height: 1.6;">
      <h2 style="margin-bottom: 4px;">Rollero Magazine · ${params.issueLabel} Draft Ready</h2>
      <p style="color: #4E5950; margin-top: 0;">Please add your Editor's Essay and approve the pull request to publish live.</p>
      ${
        params.prUrl
          ? `<p><a href="${params.prUrl}" style="display:inline-block;padding:10px 18px;background:#14532D;color:#ffffff;text-decoration:none;font-family:sans-serif;font-size:14px;">Review Draft &amp; Add Editor's Essay</a></p>`
          : ''
      }
      <hr style="border:none;border-top:1px solid #D9E0D5;margin:20px 0;" />
      <div style="font-family: system-ui, sans-serif; font-size: 14px;">${lines}</div>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: params.subject,
      html,
      text: params.markdownBody,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.warn(`Warning: Resend email returned HTTP ${res.status}: ${body}`);
    return;
  }
  console.log(`Sent draft review email via Resend to ${toEmail}.`);
}

const AI_RSS_FEEDS: Array<{ outlet: string; url: string }> = [
  { outlet: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { outlet: 'The Verge AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  { outlet: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab' },
  { outlet: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/' },
];

interface RssFeedItem {
  outlet: string;
  title: string;
  link: string;
  pubDate: string;
  summary: string;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#8217;|&#x2019;/g, '’')
    .replace(/&#8216;|&#x2018;/g, '‘')
    .replace(/&#8220;|&#x201c;/g, '“')
    .replace(/&#8221;|&#x201d;/g, '”')
    .replace(/&#8211;|&#x2013;/g, '–')
    .replace(/&#8212;|&#x2014;/g, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match?.[1] ? decodeXmlEntities(match[1]) : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
  if (hrefMatch?.[1]) return hrefMatch[1].trim();
  return extractTag(block, 'link');
}

async function fetchLiveAiRssItems(): Promise<RssFeedItem[]> {
  const collected: RssFeedItem[] = [];
  const seenTitles = new Set<string>();

  await Promise.all(
    AI_RSS_FEEDS.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          headers: { 'User-Agent': 'RolleroMagazineWeeklyBot/1.0 (+https://rolleromagazine.rolleroassets.com)' },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) {
          console.warn(`RSS skip (${res.status}): ${feed.outlet}`);
          return;
        }
        const xml = await res.text();
        const blocks = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) ?? [];
        for (const block of blocks.slice(0, 10)) {
          const title = extractTag(block, 'title');
          const link = extractAtomLink(block);
          const pubDate = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated');
          const summary =
            extractTag(block, 'description') ||
            extractTag(block, 'summary') ||
            extractTag(block, 'content');
          const key = title.toLowerCase();
          if (!title || !link || seenTitles.has(key)) continue;
          seenTitles.add(key);
          collected.push({
            outlet: feed.outlet,
            title,
            link,
            pubDate,
            summary: summary.slice(0, 420),
          });
        }
      } catch (err) {
        console.warn(`RSS fetch error (${feed.outlet}):`, err);
      }
    })
  );

  return collected;
}

function isRateLimitError(err: unknown): boolean {
  const text = String(err ?? '');
  return (
    text.includes('too_many_requests') ||
    text.includes('429') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('rate limit')
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildFallbackPayloadFromRss(items: RssFeedItem[], longDate: string): AiIssuePayload {
  const picked = items.slice(0, 18);
  return {
    issueTitle: `Weekly AI & Tech Dispatch · ${longDate}`,
    featuredTheme: 'AI releases, policy, robotics, research & industry updates',
    draftEditorEssayTitle: `Weekly Editor's Essay · ${longDate}`,
    draftEditorEssayDeck:
      'Add your perspective on this week’s top AI technology headlines before publishing.',
    draftEditorEssayBullets: picked.slice(0, 4).map((it) => `${it.title} (${it.outlet})`),
    draftEssayOptions: [
      {
        title: `What ${longDate}’s AI Headlines Tell Us About the Future of Work`,
        angle: 'Future of work & human-AI collaboration grounded in practical trust',
        deck: 'Connecting this week’s releases and policy shifts into one clear lesson for teams building alongside AI.',
      },
      {
        title: 'AI, Quantum Computing & the Next Breakthroughs in Science and Healthcare',
        angle: 'Optimistic big-picture vision linking collaborations, think tanks, labs, and space',
        deck: 'Why sharing resources and partnering across disciplines matters more than chasing headlines alone.',
      },
      {
        title: `From Denver to the World: Notes on a Fast-Moving Week in AI`,
        angle: 'Warm personal reflection from a Denver home office tying local weather to global tech',
        deck: 'A grounded, conversational look at the stories worth watching closely heading into next week.',
      },
    ],
    stories: picked.map((it) => ({
      title: it.title,
      deck: it.summary || `Reported by ${it.outlet} this week.`,
      department: /policy|law|regulat|court|sued|senate|congress|act|ftc/i.test(it.title)
        ? 'Industrial Policy'
        : /chip|nuclear|energy|power|fund|invest|acquir|billion|data center/i.test(it.title)
        ? 'Capital & Infrastructure'
        : 'AI & Computing',
      region: 'Global',
      publishedDate: longDate,
      readTimeMinutes: 3,
      pullQuote: it.summary ? it.summary.split(/(?<=[.!?])\s+/)[0] : it.title,
      paragraphs: [
        it.summary ||
          `${it.outlet} reported this development during the week of ${longDate}. Review the original source link below for full reporting.`,
        `Original reporting from ${it.outlet}. Read full coverage at the source link in the margin note.`,
      ],
      sourceLabel: it.outlet,
      sourceUrl: it.link,
    })),
  };
}

async function run(): Promise<void> {
  const isDryRun = process.argv.includes('--dry-run');
  const now = new Date();

  const rawStore = await fs.readFile(STORE_PATH, 'utf8');
  const store = JSON.parse(rawStore) as GeneratedStore;
  const issueDate = computeNextIssueDate(store.issues, now);
  const isoDate = formatIsoDate(issueDate);
  const longDate = formatLongDate(issueDate);
  const { number: issueNum, volume } = computeNextIssueNumber(store.issues);
  const paddedNum = String(issueNum).padStart(2, '0');
  const issueId = `vol-1-no-${paddedNum}-${isoDate}`;
  const shortIssueLabel = `${volume}, No. ${paddedNum}`;
  const fullVolumeLabel = `${shortIssueLabel} · Weekly AI Dispatch`;

  if (store.issues.some((i) => i.id.startsWith(`vol-1-no-${paddedNum}`) && i.id.endsWith(isoDate))) {
    console.log(`Issue ${issueId} already exists in store. Skipping duplicate run.`);
    return;
  }

  console.log(`Preparing draft for ${fullVolumeLabel} (${longDate})...`);

  if (isDryRun) {
    const [periods, rssItems] = await Promise.all([fetchDenverWeather(), fetchLiveAiRssItems()]);
    console.log(
      `Dry run OK. Next issue: ${fullVolumeLabel} (${isoDate} / ${longDate}). NWS periods: ${periods.length}. Live RSS stories: ${rssItems.length}.`
    );
    return;
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error(
      'Missing GEMINI_API_KEY environment variable. Add it in GitHub Repo Settings -> Secrets and variables -> Actions.'
    );
  }

  const weatherPeriods = await fetchDenverWeather();
  const denverArticle = buildDenverWeatherArticle(
    weatherPeriods,
    issueId,
    shortIssueLabel,
    longDate,
    isoDate
  );

  const ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const jsonSchemaInstructions = `
Return ONLY a valid JSON object matching this exact structure (no extra commentary):
{
  "issueTitle": "Short editorial title for this week's issue (5-9 words)",
  "featuredTheme": "Concise comma-separated themes for the week",
  "draftEditorEssayTitle": "Suggested Editor's Essay title for Pedro Cristian Guerrero Davidson",
  "draftEditorEssayDeck": "Suggested 1-sentence deck summarizing this week's big picture",
  "draftEditorEssayBullets": ["3 to 4 brief talking points Pedro can edit into his personal Editor's Essay"],
  "draftEssayOptions": [
    {
      "title": "Option 1 title (future of work / practical trust angle)",
      "angle": "Short 1-line summary of the angle",
      "deck": "1-sentence deck preview"
    },
    {
      "title": "Option 2 title (big-picture AI + quantum / healthcare / science / space collaboration angle)",
      "angle": "Short 1-line summary of the angle",
      "deck": "1-sentence deck preview"
    },
    {
      "title": "Option 3 title (personal Denver reflection tying this week's biggest headline together)",
      "angle": "Short 1-line summary of the angle",
      "deck": "1-sentence deck preview"
    }
  ],
  "stories": [
    {
      "title": "Headline",
      "deck": "1-sentence summary deck",
      "department": "One of: AI & Computing | Capital & Infrastructure | Architecture & Patronage | Land & Forestry | Industrial Policy | Culture & Patronage",
      "region": "One of: Palo Alto | Europe & Nordics | Asia-Pacific | Global",
      "publishedDate": "${longDate}",
      "readTimeMinutes": 4,
      "pullQuote": "Short sharp takeaway sentence",
      "paragraphs": ["Paragraph 1 (2-3 sentences)", "Paragraph 2 (2-3 sentences)"],
      "sourceLabel": "Outlet name (e.g. TechCrunch AI, The Verge AI, Ars Technica, MIT Technology Review)",
      "sourceUrl": "https://..."
    }
  ]
}`;

  const groundedSources: Array<{ url: string; title?: string }> = [];
  let parsed: AiIssuePayload | null = null;
  let researchMode = 'Google Search Grounding';

  // Stage 1: Try Gemini with Google Search grounding (1 quick retry on transient 429)
  const searchPrompt = `
You are the research desk for Rollero Magazine, a free weekly digital AI technology publication based in Denver, Colorado.
Today is ${longDate}.
Use Google Search to find 16 to 18 REAL, verifiable news articles from the past 7 days strictly about AI technology, frontier models, chips/silicon, robotics, AI energy/nuclear infrastructure, enterprise software automation, open-weight models, AI regulation/lawsuits, cybersecurity AI, and AI in healthcare/science/space.
Do NOT fabricate events, quotes, or numbers. Keep every summary factual and grounded in search results, attributing the real source outlet.
${jsonSchemaInstructions}
`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: searchPrompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                groundedSources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }
    parsed = JSON.parse(extractJsonObject(interaction.output_text || '')) as AiIssuePayload;
    console.log(`Generated ${parsed.stories?.length ?? 0} stories via Gemini + Google Search grounding.`);
  } catch (err) {
    if (isRateLimitError(err)) {
      console.warn('Google Search grounding hit rate limit (429). Falling back to live AI RSS feeds...');
    } else {
      console.warn('Google Search grounding error; falling back to live AI RSS feeds:', err);
    }
  }

  // Stage 2: Automatic free-tier fallback — fetch live verified AI RSS feeds & curate via Gemini (no Search quota)
  if (!parsed || !Array.isArray(parsed.stories) || parsed.stories.length < 15) {
    const rssItems = await fetchLiveAiRssItems();
    console.log(`Fetched ${rssItems.length} live stories from verified AI RSS feeds.`);
    if (rssItems.length < 8) {
      throw new Error(`Could not gather enough AI news stories (RSS returned ${rssItems.length}).`);
    }

    const feedDigest = rssItems
      .slice(0, 28)
      .map(
        (item, idx) =>
          `${idx + 1}. [${item.outlet}] ${item.title}\n   URL: ${item.link}\n   Date: ${item.pubDate || longDate}\n   Excerpt: ${item.summary}`
      )
      .join('\n\n');

    const rssPrompt = `
You are the research desk for Rollero Magazine, a free weekly digital AI technology publication based in Denver, Colorado.
Today is ${longDate}.
Below are REAL news articles fetched just now from TechCrunch AI, The Verge AI, Ars Technica, and MIT Technology Review.
Select the best 16 to 18 AI/tech stories from the list below and rewrite each into a crisp editorial summary. Keep every sourceUrl EXACTLY as provided—do NOT invent stories or numbers.

${feedDigest}

${jsonSchemaInstructions}
`;

    const fallbackModels = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;
    for (const model of fallbackModels) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res = await ai.interactions.create({
            model,
            input: rssPrompt,
            store: false,
          });
          const candidate = JSON.parse(extractJsonObject(res.output_text || '')) as AiIssuePayload;
          if (Array.isArray(candidate.stories) && candidate.stories.length >= 12) {
            parsed = candidate;
            researchMode = `Live AI RSS + ${model}`;
            console.log(`Curated ${candidate.stories.length} stories via ${researchMode}.`);
            break;
          }
        } catch (err) {
          console.warn(`${model} attempt ${attempt} failed:`, isRateLimitError(err) ? '429 rate limit' : err);
          if (isRateLimitError(err) && attempt < 2) {
            await sleep(15000);
          }
        }
      }
      if (parsed && Array.isArray(parsed.stories) && parsed.stories.length >= 12) break;
    }

    // Stage 3: Last-resort direct RSS draft so the weekly PR still arrives even during strict API quota pauses
    if (!parsed || !Array.isArray(parsed.stories) || parsed.stories.length < 12) {
      console.warn('Gemini rate limits active on all attempts — using direct live RSS feed draft.');
      parsed = buildFallbackPayloadFromRss(rssItems, longDate);
      researchMode = 'Direct Live AI RSS Feeds (Gemini rate-limited)';
    }
  }

  for (const story of parsed.stories) {
    if (story.sourceUrl) {
      groundedSources.push({ url: story.sourceUrl, title: story.sourceLabel });
    }
  }
  console.log(`Research mode: ${researchMode}. Total stories: ${parsed.stories.length}.`);

  const coverImage = COVER_IMAGES[issueNum % COVER_IMAGES.length];

  const curatedAiArticles: Article[] = parsed.stories.slice(0, 20).map((story, idx) => {
    const department = VALID_DEPARTMENTS.includes(story.department)
      ? story.department
      : 'AI & Computing';
    const region = VALID_REGIONS.includes(story.region) ? story.region : 'Global';
    const tier: Article['tier'] = idx === 0 ? 'lead' : idx <= 3 ? 'feature' : 'dispatch';
    const groundedFallback = groundedSources[idx];
    const sourceText =
      story.sourceLabel && story.sourceUrl
        ? `${story.sourceLabel} · ${story.sourceUrl}`
        : groundedFallback
        ? `${groundedFallback.title || 'Web source'} · ${groundedFallback.url}`
        : story.sourceLabel || 'Public AI technology news reporting';

    const art: Article = {
      id: `${isoDate}-${slugify(story.title || `story-${idx + 1}`)}`,
      title: story.title,
      deck: story.deck,
      department,
      author: 'Rollero AI Research Desk',
      authorRole: tier === 'lead' ? 'Weekly Cover Report' : 'Weekly AI Technology Desk',
      publishedDate: story.publishedDate || longDate,
      issueId,
      issueLabel: shortIssueLabel,
      readTimeMinutes: Math.min(8, Math.max(2, story.readTimeMinutes || 4)),
      tier,
      region,
      pullQuote: story.pullQuote || story.deck,
      sections: [
        {
          paragraphs:
            Array.isArray(story.paragraphs) && story.paragraphs.length > 0
              ? story.paragraphs
              : [story.deck],
        },
      ],
      marginNotes: [
        {
          refNumber: '01',
          label: 'Source',
          text: sourceText,
        },
      ],
    };

    if (tier === 'lead' || tier === 'feature') {
      art.image = tier === 'lead' ? coverImage : COVER_IMAGES[(issueNum + idx) % COVER_IMAGES.length];
      art.imageAlt = story.title;
      art.imageCaption = `${shortIssueLabel} · ${longDate}. AI-assisted weekly briefing curated for Rollero Magazine.`;
    }
    return art;
  });

  // Put the AI lead story first (hero cover), Denver Weather as the #1 feature card, then remaining AI stories
  const allNewArticles: Article[] = [
    curatedAiArticles[0],
    denverArticle,
    ...curatedAiArticles.slice(1),
  ];

  const bulletsText = (parsed.draftEditorEssayBullets ?? []).map((b) => `• ${b}`).join('\n');

  const rawOptions = Array.isArray(parsed.draftEssayOptions) ? parsed.draftEssayOptions : [];
  const essayOptions: DraftEssayOption[] =
    rawOptions.length >= 3
      ? rawOptions.slice(0, 3).map((opt, idx) => ({
          optionNumber: idx + 1,
          title: opt.title,
          angle: opt.angle,
          deck: opt.deck,
        }))
      : [
          {
            optionNumber: 1,
            title: parsed.draftEditorEssayTitle || `What This Week’s AI News Signals for the Future of Work`,
            angle: 'Practical cooperation between AI, software, and human judgment',
            deck: parsed.draftEditorEssayDeck || 'Connecting this week’s top AI stories into one clear takeaway for everyday builders.',
          },
          {
            optionNumber: 2,
            title: 'AI, Quantum Computing & Solving Humanity’s Biggest Bottlenecks',
            angle: 'Collaboration with leading think tanks, labs, healthcare, science & space',
            deck: 'Why real collaboration and shared ambition turn rapid AI news into lasting breakthroughs.',
          },
          {
            optionNumber: 3,
            title: `Notes From Denver: ${longDate} in AI Tech`,
            angle: 'Warm personal reflection from your Denver home office on this week’s highlights',
            deck: 'A grounded weekly check-in connecting local Front Range life to a fast-moving industry.',
          },
        ];

  const newIssue: Issue = {
    id: issueId,
    volumeLabel: fullVolumeLabel,
    seasonLabel: `Week of ${longDate}`,
    title: parsed.issueTitle || `Weekly AI Dispatch · ${longDate}`,
    editorNote: `DRAFT AWAITING EDITOR APPROVAL — Generated for ${longDate} with Denver's weather dispatch and ${curatedAiArticles.length} researched AI stories. Comment /essay 1, /essay 2, or /essay 3 on the Draft PR to auto-generate the Editor's Essay in your voice.`,
    pageCount: 64,
    printSpec: `Weekly Digital Edition · Curated ${longDate} · ${allNewArticles.length} Stories`,
    coverImage,
    featuredTheme: parsed.featuredTheme || 'Weekly AI technology, policy, infrastructure & Denver dispatch',
    draftEssayOptions: essayOptions,
    editorEssay: {
      title: essayOptions[0].title,
      deck: `[DRAFT] Reply /essay 1, /essay 2, or /essay 3 on the Pull Request to generate your Editor's Essay.`,
      author: 'Pedro Cristian Guerrero Davidson',
      authorRole: 'Editor & Founder · Rollero Magazine (Denver, CO)',
      publishedDate: longDate,
      pullQuote: '[DRAFT] Replace via /essay 1, /essay 2, or /essay 3 before merging.',
      paragraphs: [
        `[DRAFT — Comment /essay 1, /essay 2, or /essay 3 on this PR to generate your Editor's Essay for ${shortIssueLabel} (${longDate}) in your voice.]`,
        `Suggested talking points from this week's ${curatedAiArticles.length} AI stories:\n${bulletsText}`,
      ],
      assetBenchmark: {
        title: `Week of ${longDate} · Snapshot`,
        rows: [
          { label: 'Total Issue Stories', value: String(allNewArticles.length), unit: `Denver + ${curatedAiArticles.length} AI Tech` },
          {
            label: 'Denver Forecast',
            value: weatherPeriods[0]
              ? `${weatherPeriods[0].temperature}°${weatherPeriods[0].temperatureUnit}`
              : 'Verify',
            unit: weatherPeriods[0]?.shortForecast || 'Check weather.gov',
          },
          { label: 'Grounded Citations', value: String(groundedSources.length), unit: researchMode },
          { label: 'Issue Status', value: 'Draft PR', unit: 'Awaiting Approval' },
        ],
      },
    },
  };

  store.issues.unshift(newIssue);
  store.articles.unshift(...allNewArticles);
  await fs.writeFile(STORE_PATH, `${JSON.stringify(store, null, 2)}\n`, 'utf8');

  const headlineList = allNewArticles
    .map((a, i) => `${i + 1}. **${a.title}** _(${a.department}${a.id.startsWith('denver-weather') ? ' · Denver Local' : ''})_`)
    .join('\n');

  const optionsBlock = essayOptions
    .map(
      (opt) =>
        `#### Option ${opt.optionNumber}: ${opt.title}\n- **Angle:** ${opt.angle}\n- **Deck:** ${opt.deck}\n- **To generate this essay, comment on this PR:** \`/essay ${opt.optionNumber}\``
    )
    .join('\n\n');

  const summary = [
    `## Rollero Magazine Draft Ready: ${fullVolumeLabel}`,
    `**Issue Date:** ${longDate}  `,
    `**Stories:** ${allNewArticles.length} total (1 Denver Weather Dispatch + ${curatedAiArticles.length} AI Tech stories)  `,
    `**Source Mode:** ${researchMode}  `,
    `**Status:** Pick an **Editor's Essay** option below—the AI will write the full essay in your voice right onto this PR before you merge.`,
    '',
    '### Choose Your Editor’s Essay Option',
    'Reply in a comment on this Pull Request with **`/essay 1`**, **`/essay 2`**, or **`/essay 3`**. You can also add a short personal note right after the number—for example:',
    '> `/essay 2 keep the opening warm from Denver and mention our focus on healthcare`',
    '',
    optionsBlock,
    '',
    '### Additional Talking Points',
    ...(parsed.draftEditorEssayBullets ?? []).map((b) => `- ${b}`),
    '',
    '### Headlines Included',
    headlineList,
    '',
    '### How to Publish',
    '1. Comment **`/essay 1`**, **`/essay 2`**, or **`/essay 3`** on this PR (with any extra note you want included).',
    '2. Read the drafted essay the bot posts back in this PR thread.',
    '3. Mark this Draft Pull Request **Ready for review** and click **Merge pull request** to publish live to `rolleromagazine.rolleroassets.com`.',
  ].join('\n');

  await fs.writeFile(SUMMARY_PATH, `${summary}\n`, 'utf8');
  await fs.writeFile(path.resolve(process.cwd(), 'weekly-issue-date.txt'), `${isoDate}\n`, 'utf8');

  await sendOptionalResendEmail({
    subject: `[Approval Needed] Rollero Magazine ${shortIssueLabel} (${longDate})`,
    markdownBody: summary,
    issueLabel: shortIssueLabel,
  });

  console.log(`Successfully wrote ${fullVolumeLabel} (${allNewArticles.length} stories) to ${STORE_PATH}.`);
}

run().catch((err) => {
  console.error('Weekly magazine agent failed:', err);
  process.exit(1);
});
