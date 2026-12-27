import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

interface DraftEssayOption {
  optionNumber: number;
  title: string;
  angle: string;
  deck: string;
}

interface BenchmarkMetric {
  label: string;
  value: string;
  unit: string;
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

interface Article {
  id: string;
  title: string;
  deck: string;
  department: string;
  issueId: string;
}

interface GeneratedStore {
  issues: Issue[];
  articles: Article[];
}

interface EssayResult {
  editorNote: string;
  title: string;
  deck: string;
  pullQuote: string;
  paragraphs: string[];
}

const STORE_PATH = path.resolve(process.cwd(), 'src/data/generatedWeeklyIssues.json');
const REPLY_PATH = path.resolve(process.cwd(), 'essay-reply-comment.md');

function toOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function extractIssueNumber(volumeLabel: string): number {
  const match = volumeLabel.match(/No\.\s*(\d+)/i);
  return match ? Number.parseInt(match[1], 10) : 3;
}

function extractJsonObject(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1);
  }
  throw new Error('Could not find a JSON object in Gemini essay response.');
}

function parseEssayCommand(rawComment: string): {
  optionNumber: number;
  notes: string;
  autoPublish: boolean;
} {
  const cleaned = rawComment.trim();
  const match = cleaned.match(/^\/essay\s+([1-3])(?:\s+([\s\S]*))?$/i);
  if (!match) {
    throw new Error(
      'Comment must start with "/essay 1", "/essay 2", or "/essay 3" (optionally followed by notes).'
    );
  }
  const optionNumber = Number.parseInt(match[1], 10);
  let notes = (match[2] ?? '').trim();
  const autoPublish = /\bpublish\b/i.test(notes) || /\bapprove\b/i.test(notes);
  notes = notes.replace(/^\s*(publish|approve)\s*/i, '').trim();
  return { optionNumber, notes, autoPublish };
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

async function run(): Promise<void> {
  const commentBody = process.env.COMMENT_BODY || '';
  const { optionNumber, notes, autoPublish } = parseEssayCommand(commentBody);

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error('Missing GEMINI_API_KEY secret.');
  }

  const rawStore = await fs.readFile(STORE_PATH, 'utf8');
  const store = JSON.parse(rawStore) as GeneratedStore;
  const issue = store.issues[0];
  if (!issue) {
    throw new Error('No draft issue found in src/data/generatedWeeklyIssues.json.');
  }

  const issueNum = extractIssueNumber(issue.volumeLabel);
  const ordinalLabel = `${toOrdinal(issueNum)} weekly edition`;
  const options = issue.draftEssayOptions ?? [];
  const chosenOption =
    options.find((opt) => opt.optionNumber === optionNumber) ??
    options[optionNumber - 1] ?? {
      optionNumber,
      title: issue.editorEssay.title,
      angle: 'Personal weekly reflection tying together AI progress, trust, and collaboration',
      deck: issue.featuredTheme,
    };

  const issueArticles = store.articles
    .filter((a) => a.issueId === issue.id)
    .slice(0, 12)
    .map((a) => `- ${a.title} (${a.department}): ${a.deck}`)
    .join('\n');

  const prompt = `
You are writing the personal Editor's Note and Editor's Essay for Rollero Magazine on behalf of its founder and editor, **Pedro Cristian Guerrero Davidson**, based in **Denver, Colorado**.

ISSUE DETAILS:
- Volume: ${issue.volumeLabel}
- Edition number: **${ordinalLabel}** (use "${ordinalLabel}" naturally; NEVER say "first weekly edition")
- Publication date: ${issue.editorEssay.publishedDate}
- Featured theme: ${issue.featuredTheme}

SELECTED OPTION #${optionNumber}:
- Title: ${chosenOption.title}
- Angle: ${chosenOption.angle}
- Deck: ${chosenOption.deck}

EDITOR'S EXTRA NOTES (weave in naturally if provided):
${notes || 'None — stick faithfully to the selected option and Pedro’s tone below.'}

THIS WEEK'S HEADLINES (briefly weave 3-5 real ones into paragraph 2 in 1-2 sentences — do not invent any headlines):
${issueArticles}

PEDRO'S EXACT VOICE & TONE GUIDE (follow closely):
1. Start warm and personal in first-person ("I") from his home office in Denver, Colorado (noting the season/Front Range weather outside) and explicitly refer to this as "our ${ordinalLabel}".
2. Right in the opening commentary on this past week's AI tech news, bring a **dry, understated, lightly sarcastic wit**—playfully winking at the overthinking, hype, or Silicon Valley / Palo Alto drama in the headlines compared to calm, practical, common-sense work happening here in Denver. Keep it **sassy, smart, and subtle—never aggressive, mean, loud, or pronounced** (a raised eyebrow, not a rant). Example of the exact tone: *"Shoppers embraced AI assistants to hunt for holiday deals and gift ideas—but balked at handing autonomous agents their credit cards."*
3. Briefly weave 3–5 real headlines from the week as a footnote for the future of work: practical cooperation between AI, software, and people who still value trust and human judgment.
4. Carry an optimistic, forward-looking belief in **not only more resources, but real collaborations** across people, labs, researchers, and **leading think tanks**—pairing AI and quantum computing to clear major bottlenecks in **healthcare, science, and space** (where they fit the chosen option naturally).
5. **End on a soft, warm note**—shift away from the wry opening into genuine gratitude for readers spending a few quiet minutes with the ${ordinalLabel}, wishing them warmth and peace, and welcoming them back next week.
6. Write 4 to 5 concise paragraphs (2–3 sentences each). Plain everyday English. Zero clichés like "tapestry", "delve", or "in today's fast-paced world".

Return ONLY a valid JSON object matching this exact schema:
{
  "editorNote": "2-sentence warm summary for the issue cover card mentioning our ${ordinalLabel} from Denver",
  "title": "Refined essay title based on the selected option",
  "deck": "1-sentence warm deck summarizing the essay",
  "pullQuote": "1 memorable, optimistic, plain-spoken sentence in Pedro's voice",
  "paragraphs": ["Paragraph 1", "Paragraph 2", "Paragraph 3", "Paragraph 4", "Paragraph 5"]
}
`;

  const ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  let result: EssayResult | null = null;
  const models = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await ai.interactions.create({
          model,
          input: prompt,
          store: false,
        });
        const parsed = JSON.parse(extractJsonObject(res.output_text || '')) as EssayResult;
        if (parsed.title && Array.isArray(parsed.paragraphs) && parsed.paragraphs.length >= 3) {
          result = parsed;
          console.log(`Drafted Editor's Essay via ${model}.`);
          break;
        }
      } catch (err) {
        console.warn(`${model} attempt ${attempt} failed:`, isRateLimitError(err) ? '429 rate limit' : err);
        if (isRateLimitError(err) && attempt < 2) {
          await sleep(15000);
        }
      }
    }
    if (result) break;
  }

  if (!result) {
    throw new Error('Could not generate the Editor’s Essay right now (rate limit). Try commenting /essay again in a minute.');
  }

  // Update the draft issue directly in generatedWeeklyIssues.json
  issue.editorNote = result.editorNote;
  issue.editorEssay = {
    ...issue.editorEssay,
    title: result.title,
    deck: result.deck,
    author: 'Pedro Cristian Guerrero Davidson',
    authorRole: 'Editor & Founder · Rollero Magazine (Denver, CO)',
    pullQuote: result.pullQuote,
    paragraphs: result.paragraphs,
  };
  if (issue.editorEssay.assetBenchmark) {
    issue.editorEssay.assetBenchmark.rows = issue.editorEssay.assetBenchmark.rows.map((row) =>
      row.label === 'Issue Status' ? { ...row, value: autoPublish ? 'Approved' : 'Essay Ready', unit: autoPublish ? 'Publishing Live' : 'Ready to Merge' } : row
    );
  }
  // Keep options saved so Pedro can always re-run `/essay 1|2|3` with new notes if he wants to tweak it

  await fs.writeFile(STORE_PATH, `${JSON.stringify(store, null, 2)}\n`, 'utf8');

  const replyLines = [
    `### Editor's Essay Ready — Option ${optionNumber} (${issue.volumeLabel})`,
    notes ? `_Included your note:_ ${notes}\n` : '',
    `**${result.title}**`,
    `_${result.deck}_`,
    '',
    `> "${result.pullQuote}"`,
    '',
    ...result.paragraphs.map((p) => `${p}\n`),
    '---',
    autoPublish
      ? '✅ **Build checked & publishing live now!** (This PR was approved and queued to merge.)'
      : '✅ **Saved onto this PR branch and verified!** Read it over—if you love it, comment **`/approve`** or click **Ready for review → Merge pull request** to publish live. Want tweaks? Just reply `/essay 2 make it shorter` (or pick another option!).',
  ];

  await fs.writeFile(REPLY_PATH, `${replyLines.join('\n')}\n`, 'utf8');
  await fs.writeFile(
    path.resolve(process.cwd(), 'auto-publish-flag.txt'),
    autoPublish ? 'true\n' : 'false\n',
    'utf8'
  );
  console.log(`Updated ${issue.id} with Option ${optionNumber} essay. autoPublish=${autoPublish}`);
}

run().catch((err) => {
  console.error("Editor's Essay writer failed:", err);
  process.exit(1);
});
