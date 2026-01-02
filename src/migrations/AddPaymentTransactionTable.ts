import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm'

export class AddPaymentTransactionTable1735570000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create payment_transactions table
    await queryRunner.createTable(
      new Table({
        name: 'payment_transactions',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment'
          },
          {
            name: 'order_id',
            type: 'int'
          },
          {
            name: 'order_code',
            type: 'varchar',
            length: '20',
            isUnique: true
          },
          {
            name: 'amount',
            type: 'float'
          },
          {
            name: 'status',
            type: 'varchar',
            length: '50',
            default: "'PENDING'"
          },
          {
            name: 'payment_link',
            type: 'text',
            isNullable: true
          },
          {
            name: 'qr_content',
            type: 'text',
            isNullable: true
          },
          {
            name: 'description',
            type: 'varchar',
            length: '100',
            isNullable: true
          },
          {
            name: 'payment_gateway',
            type: 'varchar',
            length: '50',
            default: "'PAYOS'"
          },
          {
            name: 'expired_at',
            type: 'datetime',
            isNullable: true
          },
          {
            name: 'paid_at',
            type: 'datetime',
            isNullable: true
          },
          {
            name: 'cancellation_reason',
            type: 'varchar',
            length: '255',
            isNullable: true
          },
          {
            name: 'created_at',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP'
          },
          {
            name: 'updated_at',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP'
          }
        ]
      }),
      true
    )

    // Add foreign key
    await queryRunner.createForeignKey(
      'payment_transactions',
      new TableForeignKey({
        columnNames: ['order_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'orders',
        onDelete: 'CASCADE'
      })
    )

    // Add index
    await queryRunner.createIndex(
      'payment_transactions',
      new TableIndex({
        name: 'IDX_payment_transactions_order_id',
        columnNames: ['order_id']
      })
    )

    await queryRunner.createIndex(
      'payment_transactions',
      new TableIndex({
        name: 'IDX_payment_transactions_status',
        columnNames: ['status']
      })
    )

    // Modify payment_logs table - add payment_transaction_id column
    await queryRunner.query(`
      ALTER TABLE payment_logs 
      ADD COLUMN payment_transaction_id INT NULL AFTER order_id
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      ADD COLUMN bank_account_number VARCHAR(100) NULL AFTER bank_code
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      ADD COLUMN bank_account_name VARCHAR(255) NULL AFTER bank_account_number
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      ADD COLUMN description VARCHAR(255) NULL AFTER sender_amount
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      ADD COLUMN callback_type VARCHAR(50) NOT NULL DEFAULT 'WEBHOOK' AFTER description
    `)

    // Rename columns in payment_logs
    await queryRunner.query(`
      ALTER TABLE payment_logs 
      CHANGE COLUMN webhook_receive_time received_at DATETIME NOT NULL
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      CHANGE COLUMN webhook_payload raw_payload TEXT NULL
    `)

    // Modify orders table - remove payment-related columns (moved to payment_transactions)
    // First check if columns exist before dropping
    const orderTable = await queryRunner.getTable('orders')

    if (orderTable?.findColumnByName('order_code')) {
      await queryRunner.query(`ALTER TABLE orders DROP COLUMN order_code`)
    }
    if (orderTable?.findColumnByName('payment_link')) {
      await queryRunner.query(`ALTER TABLE orders DROP COLUMN payment_link`)
    }
    if (orderTable?.findColumnByName('transfer_note')) {
      await queryRunner.query(`ALTER TABLE orders DROP COLUMN transfer_note`)
    }
    if (orderTable?.findColumnByName('qr_content')) {
      await queryRunner.query(`ALTER TABLE orders DROP COLUMN qr_content`)
    }
    if (orderTable?.findColumnByName('payment_method')) {
      await queryRunner.query(`ALTER TABLE orders DROP COLUMN payment_method`)
    }
    if (orderTable?.findColumnByName('payment_time')) {
      await queryRunner.query(`ALTER TABLE orders CHANGE COLUMN payment_time paid_at DATETIME NULL`)
    }

    // Add updated_at to orders if not exists
    if (!orderTable?.findColumnByName('updated_at')) {
      await queryRunner.query(`
        ALTER TABLE orders 
        ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      `)
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert orders table changes
    await queryRunner.query(`
      ALTER TABLE orders 
      ADD COLUMN order_code VARCHAR(255) NULL,
      ADD COLUMN payment_link TEXT NULL,
      ADD COLUMN transfer_note VARCHAR(50) NULL,
      ADD COLUMN qr_content TEXT NULL,
      ADD COLUMN payment_method VARCHAR(255) NULL
    `)

    await queryRunner.query(`
      ALTER TABLE orders 
      CHANGE COLUMN paid_at payment_time DATETIME NULL
    `)

    // Revert payment_logs changes
    await queryRunner.query(`
      ALTER TABLE payment_logs 
      CHANGE COLUMN received_at webhook_receive_time DATETIME NOT NULL
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      CHANGE COLUMN raw_payload webhook_payload TEXT NULL
    `)

    await queryRunner.query(`
      ALTER TABLE payment_logs 
      DROP COLUMN IF EXISTS payment_transaction_id,
      DROP COLUMN IF EXISTS bank_account_number,
      DROP COLUMN IF EXISTS bank_account_name,
      DROP COLUMN IF EXISTS description,
      DROP COLUMN IF EXISTS callback_type
    `)

    // Drop payment_transactions table
    await queryRunner.dropTable('payment_transactions', true)
  }
}
