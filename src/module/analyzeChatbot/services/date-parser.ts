// Date range parser for natural language queries
export interface DateRange {
  start: string
  end: string
  column: string
}

export function parseDateRange(query: string): DateRange | null {
  const today = new Date()
  const patterns = [
    {
      regex: /last (\d+) days?/i,
      handler: (match: RegExpMatchArray) => {
        const days = parseInt(match[1])
        const start = new Date(today)
        start.setDate(today.getDate() - days)
        return {
          start: start.toISOString().split('T')[0],
          end: today.toISOString().split('T')[0],
          column: 'order_date'
        }
      }
    },
    {
      regex: /this month/i,
      handler: () => {
        const start = new Date(today.getFullYear(), today.getMonth(), 1)
        return {
          start: start.toISOString().split('T')[0],
          end: today.toISOString().split('T')[0],
          column: 'order_date'
        }
      }
    },
    {
      regex: /last month/i,
      handler: () => {
        const start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        const end = new Date(today.getFullYear(), today.getMonth(), 0)
        return {
          start: start.toISOString().split('T')[0],
          end: end.toISOString().split('T')[0],
          column: 'order_date'
        }
      }
    },
    {
      regex: /this year/i,
      handler: () => {
        const start = new Date(today.getFullYear(), 0, 1)
        return {
          start: start.toISOString().split('T')[0],
          end: today.toISOString().split('T')[0],
          column: 'order_date'
        }
      }
    },
    {
      regex: /(\d{4})-(\d{2})-(\d{2})\s+to\s+(\d{4})-(\d{2})-(\d{2})/i,
      handler: (match: RegExpMatchArray) => {
        return {
          start: `${match[1]}-${match[2]}-${match[3]}`,
          end: `${match[4]}-${match[5]}-${match[6]}`,
          column: 'order_date'
        }
      }
    }
  ]

  for (const pattern of patterns) {
    const match = query.match(pattern.regex)
    if (match) {
      return pattern.handler(match)
    }
  }

  return null
}

export function parseFilters(query: string): Array<{ column: string; operator: string; value: string }> {
  const filters: Array<{ column: string; operator: string; value: string }> = []
  
  // Pattern: "where status = completed"
  const wherePattern = /where\s+(\w+)\s*(=|!=|>|<|>=|<=)\s*['"]?(\w+)['"]?/gi
  let match
  while ((match = wherePattern.exec(query)) !== null) {
    filters.push({
      column: match[1],
      operator: match[2],
      value: match[3]
    })
  }

  // Pattern: "status is completed"
  const isPattern = /(\w+)\s+is\s+['"]?(\w+)['"]?/gi
  while ((match = isPattern.exec(query)) !== null) {
    filters.push({
      column: match[1],
      operator: '=',
      value: match[2]
    })
  }

  // Vietnamese patterns
  const vnPatterns = [
    { regex: /hoàn thành|đã xong|completed/i, filter: { column: 'status', operator: '=', value: 'completed' } },
    { regex: /đang chờ|pending/i, filter: { column: 'status', operator: '=', value: 'pending' } },
    { regex: /đã hủy|cancelled/i, filter: { column: 'status', operator: '=', value: 'cancelled' } },
    { regex: /đang giao|shipping/i, filter: { column: 'status', operator: '=', value: 'shipping' } },
  ]

  for (const pattern of vnPatterns) {
    if (pattern.regex.test(query)) {
      // Check if not already added
      const exists = filters.some(f => 
        f.column === pattern.filter.column && f.value === pattern.filter.value
      )
      if (!exists) {
        filters.push(pattern.filter)
      }
    }
  }

  return filters
}

export function parseOrderBy(query: string): { column: string; direction: 'ASC' | 'DESC' } | null {
  // Pattern: "order by revenue desc"
  const orderPattern = /order\s+by\s+(\w+)\s*(asc|desc)?/i
  const match = query.match(orderPattern)
  
  if (match) {
    return {
      column: match[1],
      direction: (match[2]?.toUpperCase() as 'ASC' | 'DESC') || 'ASC'
    }
  }

  // Pattern: "sorted by revenue"
  const sortPattern = /sorted?\s+by\s+(\w+)\s*(ascending|descending)?/i
  const sortMatch = query.match(sortPattern)
  
  if (sortMatch) {
    return {
      column: sortMatch[1],
      direction: sortMatch[2]?.toLowerCase().startsWith('desc') ? 'DESC' : 'ASC'
    }
  }

  return null
}

export function parseLimit(query: string): number {
  // Pattern: "limit 10" or "top 10"
  const limitPattern = /(?:limit|top)\s+(\d+)/i
  const match = query.match(limitPattern)
  
  if (match) {
    return parseInt(match[1])
  }

  return 1000 // default
}
