import moment from 'moment'
import { evaluateAmount } from './amount'
import { DAY_FORMAT } from './dates'
import type { CategoryOption, ExpenseRecord } from '@/types/expenseTracker'

// Turns "lunch 250, bus 40 yesterday" or a pasted bank message into entries.
// Runs on the device: nothing typed or pasted here is sent anywhere to be read.
// Framework-agnostic.

export type ParsedKind = 'expense' | 'income' | 'lent' | 'borrowed'

export interface ParsedEntry {
  kind: ParsedKind
  amount: number
  note: string
  /** YYYY-MM-DD */
  date: string
  categoryId?: string
  source?: string
  person?: string
  /** Part of `amount` that was a fee, on bank messages. */
  fee?: number
  /** The bank's own transaction id, so the same message can't be logged twice. */
  transactionId?: string
}

export interface ParseContext {
  categories: CategoryOption[]
  /** Used to put a familiar note back in the category it was in before. */
  recentExpenses: ExpenseRecord[]
  people: string[]
  /** YYYY-MM-DD, the user's own day. */
  today: string
}

export interface ParseResult {
  entries: ParsedEntry[]
  /** Lines with no amount in them. */
  unread: string[]
  /** Cash in or out: the user's own money moving, not spending or income. */
  transfers: number
}

// ── Words ────────────────────────────────────────────────

const CATEGORY_WORDS: Record<string, string> = {
  travel: 'bus taxi cab uber pathao rickshaw cng train metro flight ticket fuel petrol gas diesel parking toll fare ride launch ferry',
  food: 'lunch dinner breakfast snack snacks coffee tea cha restaurant cafe burger pizza biryani foodpanda takeaway takeout meal eating drinks juice kebab fuchka',
  rent: 'rent landlord',
  utility: 'electricity water internet wifi broadband recharge topup phone desco dpdc wasa titas bill bills utilities',
  groceries: 'grocery groceries supermarket vegetables fruit fish meat chicken eggs milk rice oil shwapno agora chaldal bazar bazaar market bread',
  entertainment: 'movie movies cinema game games concert party bowling books book',
  subscriptions: 'netflix spotify youtube subscription icloud prime disney hoichoi chorki',
  clothing: 'clothes shirt pants shoes dress jacket saree sari panjabi jeans socks tailor',
  health: 'medicine medicines doctor pharmacy hospital dentist gym test vitamins checkup clinic',
}

const WORD_TO_CATEGORY = new Map(
  Object.entries(CATEGORY_WORDS).flatMap(([name, words]) => words.split(' ').map((word) => [word, name] as const))
)

const SOURCE_WORDS: [RegExp, string][] = [
  [/\b(salary|paycheck|payslip|wages?)\b/i, 'salary'],
  [/\b(freelance|client paid|invoice paid)\b/i, 'freelance'],
  [/\b(dividends?|investment return)\b/i, 'investment'],
  [/\b(rent received|rental income)\b/i, 'rental'],
  [/\bgift from\b/i, 'gift'],
  [/\bbonus\b/i, 'bonus'],
  [/\b(refund|refunded|cashback)\b/i, 'refund'],
  [/\binterest received\b/i, 'interest'],
  [/\b(received|got paid|income|earned)\b|^got\b|^sold\b/i, 'miscellaneous'],
]

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []

// Bangla digits are read like any others
const normalizeDigits = (text: string) => text.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))

const titleCase = (name: string) => name.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())

// ── Dates ────────────────────────────────────────────────

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** Day and month to a real past date; without a year, the latest one that has happened. */
const pastDate = (day: number, month: number, year: number | undefined, today: string): string | null => {
  const now = moment(today)
  const fullYear = year === undefined ? now.year() : year < 100 ? 2000 + year : year
  const date = moment([fullYear, month - 1, day])
  if (!date.isValid()) return null
  if (year === undefined && date.isAfter(now)) date.subtract(1, 'year')
  return date.isAfter(now) ? null : date.format(DAY_FORMAT)
}

/** 25/12/2026, 25-12, or month first when only that makes sense. */
const slashDate = (a: number, b: number, year: number | undefined, today: string) =>
  b > 12 ? pastDate(b, a, year, today) : pastDate(a, b, year, today)

type DateRule = [RegExp, (m: RegExpMatchArray, today: string) => string | null]
const back = (today: string, days: number) => moment(today).subtract(days, 'days').format(DAY_FORMAT)

const DATE_RULES: DateRule[] = [
  [/\bday before yesterday\b/i, (_, today) => back(today, 2)],
  [/\b(yesterday|last night)\b/i, (_, today) => back(today, 1)],
  [/\b(today|tonight|this morning)\b/i, (_, today) => today],
  [/\b(\d{1,3}) days? ago\b/i, (m, today) => back(today, Number(m[1]))],
  [new RegExp(`\\b(last |on )?(${WEEKDAYS.join('|')})\\b`, 'i'), (m, today) => {
    const ago = (moment(today).day() - WEEKDAYS.indexOf(m[2].toLowerCase()) + 7) % 7
    return back(today, ago === 0 && /last/i.test(m[1] ?? '') ? 7 : ago)
  }],
  [/\b(\d{4})-(\d{2})-(\d{2})\b/, (m, today) => pastDate(Number(m[3]), Number(m[2]), Number(m[1]), today)],
  [/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})\b/, (m, today) => slashDate(Number(m[1]), Number(m[2]), Number(m[3]), today)],
  [/\b(\d{1,2})\/(\d{1,2})\b/, (m, today) => slashDate(Number(m[1]), Number(m[2]), undefined, today)],
  [new RegExp(`\\b(?:on )?(\\d{1,2})(?:st|nd|rd|th)?[ -]${MONTH}\\b(?:[ -](20\\d{2})\\b)?`, 'i'), (m, today) =>
    pastDate(Number(m[1]), MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[3] ? Number(m[3]) : undefined, today)],
  [new RegExp(`\\b(?:on )?${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?!,?\\d)`, 'i'), (m, today) =>
    pastDate(Number(m[2]), MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, undefined, today)],
]

const takeDate = (text: string, today: string): { date: string | null; rest: string } => {
  for (const [pattern, resolve] of DATE_RULES) {
    const match = text.match(pattern)
    const date = match && resolve(match, today)
    if (match && date) return { date, rest: text.replace(match[0], ' ') }
  }
  return { date: null, rest: text }
}

// ── Amounts ──────────────────────────────────────────────

const CURRENCY = '(?:tk\\.?|bdt|taka|usd|eur|gbp|inr|rs\\.?|cad|aud|pkr|sar|aed|myr|ngn|brl|rm|[৳$€£₹¥₨₦])'
const NUMBER = '\\d[\\d,]*(?:\\.\\d+)?'
const MARKED = new RegExp(`(?:[a-z]?${CURRENCY}\\s*(${NUMBER})(k)?|(?<![\\w.])(${NUMBER})(k)?\\s*(?:${CURRENCY}(?![a-z])|/-))`, 'i')
const SUM = /(?<![\w.])\d+(?:\.\d+)?(?:\s*[+*×x]\s*\d+(?:\.\d+)?)+(?![\w.])/i
const PLAIN = new RegExp(`(?<![\\w.])(${NUMBER})(k)?(?![\\w%])`, 'gi')

const toNumber = (digits: string, k?: string) => Number(digits.replace(/,/g, '')) * (k ? 1000 : 1)

const takeAmount = (text: string): { amount: number; rest: string } | null => {
  const sum = text.match(SUM)
  if (sum) {
    const amount = evaluateAmount(sum[0].replace(/[x×]/gi, '*'))
    if (amount) return { amount, rest: text.replace(sum[0], ' ') }
  }
  const marked = text.match(MARKED)
  if (marked) return { amount: toNumber(marked[1] ?? marked[3], marked[2] ?? marked[4]), rest: text.replace(marked[0], ' ') }

  // "2 coffees 240": the price is the bigger number
  let best: { amount: number; match: RegExpMatchArray } | null = null
  for (const match of text.matchAll(PLAIN)) {
    const amount = toNumber(match[1], match[2])
    if (amount > 0 && (!best || amount > best.amount)) best = { amount, match }
  }
  if (!best) return null
  const { index = 0, 0: matched } = best.match
  return { amount: best.amount, rest: `${text.slice(0, index)} ${text.slice(index + matched.length)}` }
}

// ── Category ─────────────────────────────────────────────

const guessCategory = (note: string, { categories, recentExpenses }: ParseContext): string | undefined => {
  const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c._id]))
  const known = (record?: ExpenseRecord) => (categories.some((c) => c._id === record?.category?._id) ? record?.category?._id : undefined)
  const text = note.toLowerCase()
  const words = wordsOf(note)

  // What the user did last time beats any word list
  const same = text ? known(recentExpenses.find((r) => r.note?.trim().toLowerCase() === text)) : undefined
  if (same) return same
  // "Pet care" is a closer match than "Food" for "cat food pet care"
  const named = [...byName]
    .map(([name, id]) => ({ id, parts: wordsOf(name) }))
    .filter(({ parts }) => parts.length > 0 && parts.every((part) => words.includes(part)))
    .sort((x, y) => y.parts.length - x.parts.length)[0]
  if (named) return named.id
  for (const word of words) {
    const id = byName.get(WORD_TO_CATEGORY.get(word) ?? '')
    if (id) return id
  }
  const similar = recentExpenses.find((r) => wordsOf(r.note ?? '').some((w) => w.length >= 4 && words.includes(w)))
  return known(similar) ?? byName.get('miscellaneous') ?? categories[0]?._id
}

// ── One typed line ───────────────────────────────────────

const tidy = (text: string) => text.replace(/[\s,.;:]+/g, ' ').replace(/^[\s\-+]+|[\s\-+]+$/g, '').trim()

const cleanNote = (text: string): string => {
  let note = tidy(text)
  let before = ''
  while (before !== note) {
    before = note
    note = note.replace(/^(i|spent|paid|bought|got|for|on|at|in|of|to|a|an|the)\b\s*/i, '').replace(/\s*\b(for|on|at|in|of|to|i|spent|paid)$/i, '').trim()
  }
  return note
}

/** Lending and borrowing, from what's left once amount and date are out. */
const IOU_RULES: [RegExp, 'lent' | 'borrowed'][] = [
  [/^(?:i )?(?:lent|loaned)(?: money)?(?: to)? (.+)$/i, 'lent'],
  [/^(?:i )?borrowed(?: money)? from (.+)$/i, 'borrowed'],
  [/^(?:i )?owe(?: to)? (.+)$/i, 'borrowed'],
  [/^(.+?) (?:owes(?: me)?|borrowed(?: from me)?)( for .+)?$/i, 'lent'],
  [/^(.+?) (?:lent|loaned)(?: me)?( for .+)?$/i, 'borrowed'],
]

const parseIou = (rest: string, people: string[]): Pick<ParsedEntry, 'kind' | 'person' | 'note'> | null => {
  const text = tidy(rest)
  for (const [pattern, kind] of IOU_RULES) {
    const match = text.match(pattern)
    if (!match) continue
    const [name, ...reason] = `${match[1]}${match[2] ?? ''}`.split(/ for /i)
    const person = cleanNote(name)
    if (!person) return null
    return {
      kind,
      person: people.find((p) => p.toLowerCase() === person.toLowerCase()) ?? titleCase(person),
      note: reason.join(' for ').trim(),
    }
  }
  return null
}

const parseLine = (line: string, context: ParseContext): ParsedEntry | null => {
  const { date, rest: undated } = takeDate(line, context.today)
  const found = takeAmount(undated)
  if (!found || !(found.amount > 0)) return null
  const base = { amount: Math.round(found.amount * 100) / 100, date: date ?? context.today }

  const iou = parseIou(found.rest, context.people)
  if (iou) return { ...base, ...iou }

  const source = SOURCE_WORDS.find(([pattern]) => pattern.test(tidy(found.rest)))?.[1] ?? (/^\s*\+/.test(line) ? 'miscellaneous' : null)
  if (source) {
    const note = cleanNote(found.rest.replace(/\breceived\b/i, ' '))
    return { ...base, kind: 'income', source, note: note.toLowerCase() === source ? '' : note }
  }

  const note = cleanNote(found.rest)
  const categoryId = guessCategory(note, context)
  const categoryName = context.categories.find((c) => c._id === categoryId)?.name.toLowerCase()
  return { ...base, kind: 'expense', categoryId, note: note.toLowerCase() === categoryName ? '' : note }
}

/** Split on commas and "and", keeping "1,200" and "rice and dal 80" whole. */
const splitLine = (line: string, today: string): string[] => {
  const pieces: string[] = []
  let held = ''
  for (const part of line.split(/((?<!\d),|,(?!\d)|;|\s+(?:and|&)\s+)/i)) {
    const joined = held + part
    const isSeparator = /^(,|;|\s+(?:and|&)\s+)$/i.test(part)
    if (isSeparator || !takeAmount(takeDate(joined, today).rest)) {
      held = joined
      continue
    }
    pieces.push(joined.replace(/^\s*(,|;|(?:and|&)\s)\s*/i, ''))
    held = ''
  }
  // Words after the last amount belong to it: "lunch 250, yesterday"
  if (held.trim()) {
    if (pieces.length) pieces[pieces.length - 1] += held
    else pieces.push(held)
  }
  return pieces
}

// ── Bank and wallet messages ─────────────────────────────

const MONEY_IN = /\b(received|credited|deposited|refunded|cashback)\b/i
const MONEY_OUT = /\b(send money|sent|payment|paid|debited|charged|spent|purchase|purchased|recharge|withdrawn|bill pay)\b/i
const OWN_MONEY = /\bcash (in|out)\b|\bwithdrawn\b|\bATM\b|\badd money\b/i
const MESSAGE_ID = /\b(?:trx|txn|transaction)\.?\s?(?:id|no)\s*[:.]?\s*([a-z0-9]{6,20})/i
const LABELLED = new RegExp(`\\b(balance|bal|fee|charge|vat|limit)\\b[^\\d\\n]{0,24}?(${NUMBER})`, 'gi')

export const isBankMessage = (text: string): boolean =>
  (MONEY_IN.test(text) || MONEY_OUT.test(text) || OWN_MONEY.test(text)) &&
  MARKED.test(text) &&
  (MESSAGE_ID.test(text) || /\b(balance|bal|a\/c|acct|account|card)\b/i.test(text))

const parseMessage = (text: string, context: ParseContext): ParsedEntry | null => {
  let fee = 0
  const main = text.replace(LABELLED, (_, label: string, value: string) => {
    if (/fee|charge|vat/i.test(label)) fee += toNumber(value)
    return ' '
  })
  const found = main.match(MARKED)
  if (!found) return null
  const amount = toNumber(found[1] ?? found[3], found[2] ?? found[4])
  if (!(amount > 0)) return null

  const isIncome = MONEY_IN.test(main) && !/\b(send money|payment|debited|charged)\b/i.test(main)
  const other =
    main.match(/\b(?:sender|receiver|merchant|customer|biller)\s*:\s*([^\n]+)/i)?.[1] ??
    main.match(isIncome ? /\bfrom\s+([^\n]+)/i : /\b(?:to|at|for)\s+(?!\d{1,2}[:/])([^\n]+)/i)?.[1] ?? ''
  const name = tidy(other.split(/\s+(?:successful|is successful|on|at|via|has|using)\b|\.\s|\.$|,/i)[0]).slice(0, 40)
  const { date } = takeDate(text, context.today)
  const base = {
    amount: Math.round((amount + (isIncome ? 0 : fee)) * 100) / 100,
    date: date ?? context.today,
    note: name,
    fee: !isIncome && fee > 0 ? fee : undefined,
    transactionId: text.match(MESSAGE_ID)?.[1].toUpperCase(),
  }
  if (isIncome) return { ...base, kind: 'income', source: /refund|cashback/i.test(main) ? 'refund' : 'miscellaneous' }
  const isRecharge = /recharge|bill pay/i.test(main)
  return { ...base, kind: 'expense', note: name || (isRecharge ? 'Recharge' : ''), categoryId: guessCategory(isRecharge ? 'recharge' : name, context) }
}

/** Several messages pasted together: a new one starts after each id and time. */
const splitMessages = (text: string): string[] =>
  text
    .replace(/((?:trx|txn)\s?id\s*:?\s*\w+(?:\s+at)?\s+\d{1,2}\/\d{1,2}\/\d{2,4}\s+\d{1,2}:\d{2}(?:\s?[ap]m)?)[ \t]*\n?/gi, '$1\n\n')
    .split(/\n\s*\n/)
    .filter((block) => block.trim())

// ── Everything ───────────────────────────────────────────

export const parseQuickText = (input: string, context: ParseContext): ParseResult => {
  const result: ParseResult = { entries: [], unread: [], transfers: 0 }
  const add = (entry: ParsedEntry | null, raw: string) => {
    if (entry) result.entries.push(entry)
    else if (raw.trim()) result.unread.push(raw.trim())
  }

  for (const block of splitMessages(normalizeDigits(input))) {
    if (isBankMessage(block)) {
      if (OWN_MONEY.test(block)) result.transfers += 1
      else add(parseMessage(block, context), block)
      continue
    }
    for (const line of block.split('\n')) {
      const pieces = splitLine(line, context.today)
      // One day said at either end is about the whole line
      const dated = pieces.filter((piece) => takeDate(piece, context.today).date)
      const shared = pieces.length > 1 && dated.length === 1 && (dated[0] === pieces[0] || dated[0] === pieces[pieces.length - 1])
      const sharedDate = shared ? takeDate(dated[0], context.today).date! : context.today
      for (const piece of pieces) {
        const entry = parseLine(piece, context)
        add(entry && shared ? { ...entry, date: sharedDate } : entry, piece)
      }
    }
  }
  return result
}
