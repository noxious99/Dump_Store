// Amount entry logic for the Add sheet. Framework-agnostic, no eval.

const OPERATORS = ['+', '-', '*', '/'] as const
type Operator = (typeof OPERATORS)[number]
const isOperator = (c: string): c is Operator => (OPERATORS as readonly string[]).includes(c)

const MAX_LENGTH = 40

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/**
 * Work out a typed sum like "120+80*2". A trailing operator is ignored so the
 * running total stays on screen while the next number is being typed.
 * Returns null when there is nothing to work out.
 */
export const evaluateAmount = (expression: string): number | null => {
  const tokens = expression.replace(/[\s,]/g, '').match(/\d+\.?\d*|\.\d+|[+\-*/]/g)
  if (!tokens) return null
  while (tokens.length && isOperator(tokens[tokens.length - 1])) tokens.pop()

  // Multiply and divide as we go, then add up what is left
  const terms: number[] = []
  let op: Operator = '+'
  for (const token of tokens) {
    if (isOperator(token)) {
      op = token
      continue
    }
    const value = Number(token)
    if (op === '+') terms.push(value)
    else if (op === '-') terms.push(-value)
    else if (terms.length === 0) return null
    else terms.push(op === '*' ? terms.pop()! * value : terms.pop()! / value)
    op = '+'
  }
  if (terms.length === 0) return null
  const total = terms.reduce((a, b) => a + b, 0)
  return Number.isFinite(total) ? round2(total) : null
}

/** Apply one key press, refusing anything that would make the sum invalid. */
export const pressKey = (value: string, key: string): string => {
  if (key === 'back') return value.slice(0, -1)
  if (key === 'clear') return ''
  if (value.length + key.length > MAX_LENGTH) return value

  const last = value[value.length - 1] ?? ''
  const current = value.split(/[+\-*/]/).pop() ?? ''

  if (isOperator(key)) {
    if (!value) return value
    return isOperator(last) ? value.slice(0, -1) + key : value + key
  }
  if (key === '.') {
    if (current.includes('.')) return value
    return value + (current ? '.' : '0.')
  }
  // Digits: two decimals at most, and no leading zeros
  if (/\.\d{2}$/.test(current)) return value
  if (current.includes('.') && current.split('.')[1].length + key.length > 2) return value
  if (current === '0') return value.slice(0, -1) + key.replace(/^0+(?=.)/, '')
  if (!current && key === '00') return value + '0'
  return value + key
}

/** "1200+50" → "1,200 + 50" */
export const formatExpression = (value: string): string =>
  value
    .replace(/\d+(\.\d*)?/g, (n) => {
      const [whole, decimals] = n.split('.')
      return Number(whole).toLocaleString('en-US') + (decimals !== undefined ? `.${decimals}` : '')
    })
    .replace(/[+\-*/]/g, (op) => ` ${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op]} `)

export const hasOperator = (value: string): boolean => /[+\-*/]/.test(value)

/** Split a total evenly; the uneven cents stay with the person who paid. */
export const splitEvenly = (total: number, people: number): { each: number; mine: number } => {
  if (people <= 0) return { each: 0, mine: total }
  const each = Math.floor((total / (people + 1)) * 100) / 100
  return { each, mine: round2(total - each * people) }
}
