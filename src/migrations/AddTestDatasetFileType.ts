import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddTestDatasetFileType1734163200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add 'test_dataset' to the fileType enum
    await queryRunner.query(`
      ALTER TYPE storage_objects_filetype_enum ADD VALUE IF NOT EXISTS 'test_dataset';
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Note: PostgreSQL doesn't support removing enum values directly
    // You would need to recreate the enum type if you want to remove the value
    console.log('Cannot remove enum value in PostgreSQL. Manual intervention required.')
  }
}
