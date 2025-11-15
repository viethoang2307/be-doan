# Dataset Schema Processing

## Tổng Quan

Module này xử lý việc tạo các thực thể `DataColumn` và `DataTable` tự động từ file CSV khi tạo dataset.

## Cấu Trúc

### Services

#### 1. **DatasetSchemaService** (`dataset-schema.service.ts`)

Service chính để xử lý CSV parsing và tạo schema entities.

**Các phương thức chính:**

- `parseCSVSchema(filePath: string)`: Đọc file CSV và trích xuất thông tin schema
  - Phát hiện tên cột từ header
  - Suy luận kiểu dữ liệu cho mỗi cột
  - Kiểm tra xem cột có nullable hay không
  - Trả về `IDatasetSchemaInfo` chứa tên bảng, danh sách cột, và số hàng ước tính

- `createDatasetSchema(dataset, schemaInfo, fileRef)`: Tạo `DatasetTable` và `DatasetColumn` entities
  - Tạo `DatasetTableEntity` với thông tin bảng
  - Tạo `DatasetColumnEntity` cho mỗi cột
  - Lưu tất cả vào database

- `processDatasetCSV(dataset, csvFilePath, fileRef)`: Method chính để gọi
  - Kết hợp parsing và tạo schema

#### 2. **DatasetService** (`dataset.service.ts`)

Đã được cập nhật để tích hợp schema processing.

**Luồng tạo Dataset:**

1. Tạo `DatasetEntity` chính
2. Tạo `StorageObject` cho dataset file và thumbnail
3. **Nếu file là CSV**: Gọi `DatasetSchemaService.processDatasetCSV()` để tạo `DataTable` + `DataColumn`

## Kiểu Dữ Liệu Được Hỗ Trợ

Service tự động suy luận các kiểu dữ liệu sau từ dữ liệu mẫu:

- **integer**: Giá trị nguyên (-?\d+)
- **float**: Giá trị thập phân (-?\d+\.?\d\*)
- **boolean**: true/false/yes/no/0/1
- **date**: YYYY-MM-DD format
- **timestamp**: YYYY-MM-DD HH:MM:SS format
- **varchar**: Kiểu mặc định cho dữ liệu khác

## Nullable Detection

Một cột được coi là **nullable** nếu:

- Hơn 10% giá trị trong mẫu là trống hoặc null

## Interfaces

```typescript
interface IColumnInfo {
  columnName: string
  dataType: string
  nullable: boolean
  ordinalPos: number
}

interface IDatasetSchemaInfo {
  tableName: string
  columns: IColumnInfo[]
  rowEstimate: number
}

interface ICreateDatasetRequest {
  name: string
  description?: string
  price: number
  license: string
  terms: string
  visibility?: 'private' | 'org' | 'public'
  user: any
  datasetFile?: Express.Multer.File
  thumbnailFile?: Express.Multer.File
}
```

## Repositories

Hai repository mới được tạo:

- `datasetTableRepository`: Quản lý `DatasetTableEntity`
- `datasetColumnRepository`: Quản lý `DatasetColumnEntity`

## Lưu Ý

1. **CSV Parsing**: Service sử dụng dòng đầu tiên là header
2. **Mẫu Dữ Liệu**: Suy luận kiểu dữ liệu từ tối đa 100 hàng đầu tiên
3. **Error Handling**: Nếu CSV parsing thất bại, dataset vẫn được tạo, schema creation sẽ được log lỗi
4. **Format Detection**: Chỉ xử lý file `.csv` (case-insensitive)

## Ví Dụ

Khi upload dataset với file `sales_data.csv`:

```csv
order_id,customer_name,amount,purchase_date,is_active
1,John Doe,99.99,2024-01-15,true
2,Jane Smith,150.50,2024-01-16,true
3,Bob Johnson,,2024-01-17,false
```

Sẽ tạo:

- **DatasetTable**: tableName = "sales_data"
- **DatasetColumns**:
  - order_id (integer, nullable: false, pos: 0)
  - customer_name (varchar, nullable: false, pos: 1)
  - amount (float, nullable: true, pos: 2)
  - purchase_date (date, nullable: false, pos: 3)
  - is_active (boolean, nullable: false, pos: 4)

## Cài Đặt Dependencies

```bash
npm install csv-parse
```

Package đã được thêm vào `package.json`.
