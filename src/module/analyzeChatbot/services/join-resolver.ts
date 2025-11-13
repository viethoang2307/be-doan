// Automatic JOIN resolution based on foreign key relationships
import type { Catalog } from "./gcs-catalog"

export interface JoinPath {
  from: string
  to: string
  condition: string
  type: "INNER" | "LEFT" | "RIGHT"
}

export interface TableRelationship {
  table1: string
  table2: string
  column1: string
  column2: string
}

// Common foreign key patterns
const FK_PATTERNS = [
  { pattern: /^(.+)_id$/, targetTable: (match: string) => match.replace(/_id$/, 's') },
  { pattern: /^id_(.+)$/, targetTable: (match: string) => match.replace(/^id_/, '') + 's' },
]

export class JoinResolver {
  catalog: Catalog
  relationships: TableRelationship[] = []

  constructor(catalog: Catalog) {
    this.catalog = catalog
    this.detectRelationships()
  }

  private detectRelationships(): void {
    // Auto-detect foreign key relationships
    for (const table of this.catalog.tables) {
      for (const column of table.columns) {
        // Check if column name matches FK pattern
        for (const fkPattern of FK_PATTERNS) {
          const match = column.name.match(fkPattern.pattern)
          if (match) {
            const targetTableName = fkPattern.targetTable(match[1])
            const targetTable = this.catalog.tables.find(t => t.name === targetTableName)
            
            if (targetTable) {
              // Assume target table has 'id' or '{table}_id' column
              const targetColumn = targetTable.columns.find(
                c => c.name === 'id' || c.name === `${targetTable.name}_id`
              )
              
              if (targetColumn) {
                this.relationships.push({
                  table1: table.name,
                  table2: targetTable.name,
                  column1: column.name,
                  column2: targetColumn.name,
                })
              }
            }
          }
        }
      }
    }

    console.log(`[join-resolver] Detected ${this.relationships.length} relationships`)
  }

  findJoinPath(tables: string[]): JoinPath[] {
    if (tables.length <= 1) return []

    const joins: JoinPath[] = []
    const visited = new Set<string>([tables[0]])

    // Simple BFS to find join path
    for (let i = 1; i < tables.length; i++) {
      const targetTable = tables[i]
      
      // Find relationship between any visited table and target
      for (const visitedTable of visited) {
        const rel = this.relationships.find(
          r => (r.table1 === visitedTable && r.table2 === targetTable) ||
               (r.table2 === visitedTable && r.table1 === targetTable)
        )

        if (rel) {
          const isForward = rel.table1 === visitedTable
          joins.push({
            from: isForward ? rel.table1 : rel.table2,
            to: isForward ? rel.table2 : rel.table1,
            condition: isForward 
              ? `${rel.table1}.${rel.column1} = ${rel.table2}.${rel.column2}`
              : `${rel.table2}.${rel.column2} = ${rel.table1}.${rel.column1}`,
            type: "INNER",
          })
          visited.add(targetTable)
          break
        }
      }
    }

    return joins
  }

  getRequiredTables(columns: string[]): string[] {
    const tables = new Set<string>()

    for (const column of columns) {
      // Find which table contains this column
      for (const table of this.catalog.tables) {
        if (table.columns.some(c => c.name === column)) {
          tables.add(table.name)
        }
      }
    }

    return Array.from(tables)
  }

  buildJoinClause(joins: JoinPath[]): string {
    if (joins.length === 0) return ""

    return joins
      .map(j => `${j.type} JOIN ${j.to} ON ${j.condition}`)
      .join("\n")
  }
}
