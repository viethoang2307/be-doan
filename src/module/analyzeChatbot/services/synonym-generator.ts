// Advanced Synonym Generator for weird column names
export class SynonymGenerator {
  /**
   * Generate comprehensive synonyms for a column name
   */
  static generate(columnName: string, dataType: string, tableName?: string): string[] {
    const synonyms = new Set<string>([columnName])
    
    // 1. Basic transformations
    this.addBasicTransformations(synonyms, columnName)
    
    // 2. Pattern-based synonyms
    this.addPatternSynonyms(synonyms, columnName, dataType)
    
    // 3. Vietnamese translations
    this.addVietnameseTranslations(synonyms, columnName)
    
    // 4. Abbreviation expansions
    this.addAbbreviationExpansions(synonyms, columnName)
    
    // 5. Business term mappings
    this.addBusinessTerms(synonyms, columnName)
    
    // 6. Context from table name
    if (tableName) {
      this.addTableContext(synonyms, columnName, tableName)
    }
    
    return Array.from(synonyms)
  }
  
  /**
   * Basic transformations (underscore, camelCase, etc.)
   */
  private static addBasicTransformations(synonyms: Set<string>, name: string): void {
    // Remove underscores
    if (name.includes('_')) {
      synonyms.add(name.replace(/_/g, ' '))
      synonyms.add(name.replace(/_/g, ''))
    }
    
    // Split camelCase
    const camelSplit = name.replace(/([A-Z])/g, ' $1').trim().toLowerCase()
    if (camelSplit !== name.toLowerCase()) {
      synonyms.add(camelSplit)
    }
    
    // Lowercase version
    synonyms.add(name.toLowerCase())
    
    // Remove common prefixes/suffixes
    const withoutPrefix = name.replace(/^(fld_|col_|field_|tbl_)/i, '')
    if (withoutPrefix !== name) {
      synonyms.add(withoutPrefix)
    }
  }
  
  /**
   * Pattern-based synonyms
   */
  private static addPatternSynonyms(synonyms: Set<string>, name: string, dataType: string): void {
    const lower = name.toLowerCase()
    
    // ID patterns
    if (lower.includes('id') || lower.match(/^(ma_|cid|oid|pid)/)) {
      synonyms.add('id')
      synonyms.add('mã')
      synonyms.add('identifier')
    }
    
    // Name patterns
    if (lower.includes('name') || lower.includes('nm') || lower.includes('ten')) {
      synonyms.add('name')
      synonyms.add('tên')
      synonyms.add('họ tên')
    }
    
    // Date patterns
    if (lower.includes('date') || lower.includes('dt') || lower.includes('ngay') || dataType.includes('DATE')) {
      synonyms.add('date')
      synonyms.add('ngày')
      synonyms.add('thời gian')
    }
    
    // Amount/Money patterns
    if (lower.includes('amount') || lower.includes('amt') || lower.includes('tien') || lower.includes('price')) {
      synonyms.add('amount')
      synonyms.add('tiền')
      synonyms.add('số tiền')
      synonyms.add('giá trị')
    }
    
    // Status patterns
    if (lower.includes('status') || lower.includes('sts') || lower.includes('trang_thai')) {
      synonyms.add('status')
      synonyms.add('trạng thái')
      synonyms.add('tình trạng')
    }
    
    // Email patterns
    if (lower.includes('email') || lower.includes('em') || lower.includes('mail')) {
      synonyms.add('email')
      synonyms.add('địa chỉ email')
      synonyms.add('email address')
    }
    
    // Phone patterns
    if (lower.includes('phone') || lower.includes('tel') || lower.includes('dien_thoai')) {
      synonyms.add('phone')
      synonyms.add('điện thoại')
      synonyms.add('số điện thoại')
      synonyms.add('sdt')
    }
    
    // Address patterns
    if (lower.includes('address') || lower.includes('addr') || lower.includes('dia_chi')) {
      synonyms.add('address')
      synonyms.add('địa chỉ')
    }
    
    // Country patterns
    if (lower.includes('country') || lower.includes('ctry') || lower.includes('quoc_gia')) {
      synonyms.add('country')
      synonyms.add('quốc gia')
      synonyms.add('nước')
    }
    
    // Quantity patterns
    if (lower.includes('qty') || lower.includes('quantity') || lower.includes('so_luong')) {
      synonyms.add('quantity')
      synonyms.add('số lượng')
      synonyms.add('qty')
    }
  }
  
  /**
   * Vietnamese translations
   */
  private static addVietnameseTranslations(synonyms: Set<string>, name: string): void {
    const translations: Record<string, string[]> = {
      // IDs
      'customer_id': ['id khách hàng', 'mã khách', 'mã khách hàng'],
      'product_id': ['id sản phẩm', 'mã sản phẩm', 'mã sp'],
      'order_id': ['id đơn hàng', 'mã đơn', 'mã đơn hàng'],
      'user_id': ['id người dùng', 'mã người dùng'],
      
      // Names
      'customer_name': ['tên khách hàng', 'tên khách'],
      'product_name': ['tên sản phẩm', 'tên sp'],
      'user_name': ['tên người dùng', 'tên user'],
      
      // Amounts
      'total_amount': ['tổng tiền', 'tổng số tiền', 'giá trị đơn hàng'],
      'unit_price': ['đơn giá', 'giá đơn vị'],
      'price': ['giá', 'giá bán'],
      
      // Dates
      'order_date': ['ngày đặt', 'ngày đặt hàng', 'ngày order'],
      'created_at': ['ngày tạo', 'ngày đăng ký'],
      'updated_at': ['ngày cập nhật'],
      
      // Status
      'status': ['trạng thái', 'tình trạng'],
      'order_status': ['trạng thái đơn hàng'],
      
      // Others
      'category': ['danh mục', 'loại', 'nhóm'],
      'stock': ['tồn kho', 'hàng tồn', 'inventory'],
      'email': ['email', 'địa chỉ email'],
      'phone': ['điện thoại', 'số điện thoại', 'sdt'],
      'address': ['địa chỉ'],
      'country': ['quốc gia', 'nước'],
      'city': ['thành phố'],
      'quantity': ['số lượng'],
    }
    
    const lower = name.toLowerCase()
    for (const [key, values] of Object.entries(translations)) {
      if (lower.includes(key) || key.includes(lower)) {
        values.forEach(v => synonyms.add(v))
      }
    }
  }
  
  /**
   * Expand common abbreviations
   */
  private static addAbbreviationExpansions(synonyms: Set<string>, name: string): void {
    const abbreviations: Record<string, string[]> = {
      // Common abbreviations
      'cid': ['customer id', 'client id'],
      'oid': ['order id'],
      'pid': ['product id'],
      'uid': ['user id'],
      'nm': ['name'],
      'em': ['email'],
      'amt': ['amount'],
      'qty': ['quantity'],
      'dt': ['date'],
      'sts': ['status'],
      'addr': ['address'],
      'ctry': ['country'],
      'tel': ['telephone', 'phone'],
      'desc': ['description'],
      'cat': ['category'],
      'txn': ['transaction'],
      'acct': ['account'],
      
      // Vietnamese abbreviations
      'ma_kh': ['mã khách hàng', 'customer id'],
      'ma_dh': ['mã đơn hàng', 'order id'],
      'ma_sp': ['mã sản phẩm', 'product id'],
      'ten_kh': ['tên khách hàng', 'customer name'],
      'dia_chi': ['địa chỉ', 'address'],
      'dien_thoai': ['điện thoại', 'phone'],
      'ngay_dat': ['ngày đặt', 'order date'],
      'tong_tien': ['tổng tiền', 'total amount'],
    }
    
    const lower = name.toLowerCase()
    for (const [abbr, expansions] of Object.entries(abbreviations)) {
      if (lower === abbr || lower.includes(abbr)) {
        expansions.forEach(exp => synonyms.add(exp))
      }
    }
  }
  
  /**
   * Add business/domain-specific terms
   */
  private static addBusinessTerms(synonyms: Set<string>, name: string): void {
    const businessTerms: Record<string, string[]> = {
      // Financial
      'revenue': ['doanh thu', 'sales', 'thu nhập', 'doanh số'],
      'profit': ['lợi nhuận', 'profit'],
      'cost': ['chi phí', 'cost'],
      'balance': ['số dư', 'balance'],
      
      // E-commerce
      'cart': ['giỏ hàng', 'shopping cart'],
      'checkout': ['thanh toán', 'checkout'],
      'shipping': ['vận chuyển', 'giao hàng'],
      'delivery': ['giao hàng', 'delivery'],
      
      // CRM
      'lead': ['khách hàng tiềm năng', 'lead'],
      'prospect': ['khách hàng tiềm năng', 'prospect'],
      'contact': ['liên hệ', 'contact'],
      
      // Inventory
      'stock': ['tồn kho', 'inventory', 'hàng tồn'],
      'warehouse': ['kho', 'warehouse'],
      'sku': ['mã sản phẩm', 'sku'],
    }
    
    const lower = name.toLowerCase()
    for (const [term, synonyms_list] of Object.entries(businessTerms)) {
      if (lower.includes(term)) {
        synonyms_list.forEach(s => synonyms.add(s))
      }
    }
  }
  
  /**
   * Add context from table name
   */
  private static addTableContext(synonyms: Set<string>, columnName: string, tableName: string): void {
    const tableContext = tableName.toLowerCase().replace(/_/g, ' ')
    
    // Add table name as prefix
    synonyms.add(`${tableContext} ${columnName}`)
    
    // If column is just "id", add table-specific version
    if (columnName.toLowerCase() === 'id') {
      synonyms.add(`${tableContext} id`)
      synonyms.add(`id ${tableContext}`)
    }
  }
  
  /**
   * Generate metric synonyms
   */
  static generateMetricSynonyms(metricName: string, operation: string, columnName: string): string[] {
    const synonyms = new Set<string>([metricName])
    
    // Operation-based synonyms
    const opSynonyms: Record<string, string[]> = {
      'sum': ['tổng', 'total', 'sum'],
      'count': ['số', 'số lượng', 'count', 'number of', 'có bao nhiêu'],
      'avg': ['trung bình', 'average', 'avg', 'mean'],
      'min': ['nhỏ nhất', 'minimum', 'min', 'lowest'],
      'max': ['lớn nhất', 'maximum', 'max', 'highest'],
    }
    
    const opWords = opSynonyms[operation.toLowerCase()] || []
    
    // Combine operation with column
    const colWords = this.generate(columnName, 'DOUBLE')
    
    for (const op of opWords) {
      for (const col of colWords.slice(0, 3)) {
        synonyms.add(`${op} ${col}`)
      }
    }
    
    // Common metric patterns
    if (columnName.includes('amount') || columnName.includes('tien')) {
      synonyms.add('doanh thu')
      synonyms.add('revenue')
      synonyms.add('sales')
      synonyms.add('tổng doanh thu')
    }
    
    if (columnName.includes('id')) {
      const entity = columnName.replace('_id', '').replace('id', '')
      synonyms.add(`số ${entity}`)
      synonyms.add(`count ${entity}`)
      synonyms.add(`có bao nhiêu ${entity}`)
    }
    
    return Array.from(synonyms)
  }
}
