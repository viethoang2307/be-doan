import { DatasetEntity } from '@/models/entity/dataset.entity'
import { DatasetColumnEntity } from '@/models/entity/datasetColumn.entity'
import { DatasetTableEntity } from '@/models/entity/datasetTable.entity'
import { AppDataSource } from '@/repository/data-source'
import axios from 'axios'
import * as csv from 'csv-parse'
import * as fs from 'fs'
import * as path from 'path'
import { injectable } from 'tsyringe'
import { IColumnInfo, IDatasetSchemaInfo } from '../interfaces/dataset.interface'

@injectable()
export class DatasetSchemaService {
  /**
   * Parse CSV file and extract schema information
   * Detects column names from header and infers data types
   */
  public async parseCSVSchema(filePath: string): Promise<IDatasetSchemaInfo> {
    return new Promise(async (resolve, reject) => {
      const columns: IColumnInfo[] = []
      let rowCount = 0
      const records: string[][] = []

      const parser = csv.parse({
        delimiter: ';',
        quote: '"',
        trim: true,
        skip_empty_lines: true
      })

      parser.on('readable', () => {
        let record
        while ((record = parser.read()) !== null) {
          records.push(record)
        }
      })

      parser.on('error', (err) => {
        reject(new Error(`Failed to parse CSV: ${err.message}`))
      })

      parser.on('end', () => {
        try {
          if (records.length === 0) {
            reject(new Error('CSV file is empty'))
            return
          }

          const headers = records[0]
          // console.log(headers)
          rowCount = records.length - 1

          const sampleData = records.slice(1, Math.min(101, records.length))

          headers.forEach((columnName, index) => {
            const dataType = this.inferDataType(sampleData, index)
            const nullable = this.checkNullable(sampleData, index)

            columns.push({
              columnName: columnName.trim(),
              dataType,
              nullable,
              ordinalPos: index
            })
          })
          // console.log(columns)
          const tableName = path.parse(filePath).name

          resolve({
            tableName,
            columns,
            rowEstimate: rowCount
          })
        } catch (error) {
          reject(error)
        }
      })

      try {
        // Nếu là URL → dùng axios stream
        if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
          const response = await axios.get(filePath, { responseType: 'stream' })
          response.data.pipe(parser)
        } else {
          // Nếu là file local → dùng fs
          fs.createReadStream(filePath).pipe(parser)
        }
      } catch (error) {
        reject(new Error(`Failed to open CSV: ${(error as any).message}`))
      }
    })
  }

  /**
   * Infer data type of a column based on sample values
   */
  private inferDataType(sampleData: string[][], columnIndex: number): string {
    const nonEmptyValues = sampleData.map((row) => (row[columnIndex] || '').trim()).filter((val) => val !== '')

    if (nonEmptyValues.length === 0) {
      return 'varchar'
    }

    // Check if all values are integers
    if (nonEmptyValues.every((val) => /^-?\d+$/.test(val))) {
      return 'integer'
    }

    // Check if all values are floats
    if (nonEmptyValues.every((val) => /^-?\d+\.?\d*$/.test(val) && val !== '.')) {
      return 'float'
    }

    // Check if all values are boolean
    if (nonEmptyValues.every((val) => /^(true|false|yes|no|0|1)$/i.test(val))) {
      return 'boolean'
    }

    // Check if all values are ISO dates
    if (nonEmptyValues.every((val) => this.isValidDate(val))) {
      return 'date'
    }

    // Check if all values are timestamps
    if (nonEmptyValues.every((val) => this.isValidTimestamp(val))) {
      return 'timestamp'
    }

    // Default to varchar
    return 'varchar'
  }

  /**
   * Check if a column has null/empty values
   */
  private checkNullable(sampleData: string[][], columnIndex: number): boolean {
    const totalRows = sampleData.length
    if (totalRows === 0) {
      return true
    }

    const emptyCount = sampleData.filter((row) => !row[columnIndex] || row[columnIndex].trim() === '').length

    // Consider nullable if more than 10% of values are empty
    return emptyCount / totalRows > 0.1
  }

  /**
   * Check if value is a valid date (YYYY-MM-DD format)
   */
  private isValidDate(value: string): boolean {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(value)) {
      return false
    }
    const date = new Date(value)
    return date instanceof Date && !Number.isNaN(date.getTime())
  }

  /**
   * Check if value is a valid timestamp
   */
  private isValidTimestamp(value: string): boolean {
    const timestampRegex = /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}/
    if (!timestampRegex.test(value)) {
      return false
    }
    const date = new Date(value)
    return date instanceof Date && !Number.isNaN(date.getTime())
  }

  /**
   * Create DataTable and DataColumn entities for a dataset
   * @param dataset The dataset entity
   * @param schemaInfo Extracted schema information from CSV
   * @param fileRef Reference to the dataset file (URL or path)
   */
  public async createDatasetSchema(
    dataset: DatasetEntity,
    schemaInfo: IDatasetSchemaInfo,
    fileRef: string
  ): Promise<DatasetTableEntity> {
    const datasetTableRepository = AppDataSource.getRepository(DatasetTableEntity)
    const datasetColumnRepository = AppDataSource.getRepository(DatasetColumnEntity)

    // Create DatasetTable
    const datasetTable = datasetTableRepository.create({
      dataset,
      tableName: schemaInfo.tableName,
      uri: fileRef,
      rowEstimate: schemaInfo.rowEstimate,
      columns: []
    })

    const savedTable = await datasetTableRepository.save(datasetTable)
    // console.log(schemaInfo.columns)
    // Create DatasetColumns
    const columnsToCreate = schemaInfo.columns.map((col) =>
      datasetColumnRepository.create({
        table: savedTable,
        columnName: col.columnName,
        dataType: col.dataType,
        nullable: col.nullable,
        ordinalPos: col.ordinalPos
      })
    )
    // console.log(columnsToCreate)
    const savedColumns = await datasetColumnRepository.save(columnsToCreate)

    // Update table with columns
    savedTable.columns = savedColumns
    await datasetTableRepository.save(savedTable)

    return savedTable
  }

  /**
   * Process CSV file and create schema entities
   * This is the main method to call from dataset service
   */
  public async processDatasetCSV(
    dataset: DatasetEntity,
    csvFilePath: string,
    fileRef: string
  ): Promise<DatasetTableEntity> {
    try {
      // Parse CSV and extract schema
      const schemaInfo = await this.parseCSVSchema(csvFilePath)

      // Create and save DataTable + DataColumns
      const datasetTable = await this.createDatasetSchema(dataset, schemaInfo, fileRef)

      return datasetTable
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error occurred'
      throw new Error(`Failed to process dataset CSV: ${message}`)
    }
  }
}
