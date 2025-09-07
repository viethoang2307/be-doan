// Hàm hỗ trợ convert/format dữ liệu

// Convert string thành number an toàn
export function toNumber(value: string | number, defaultValue = 0): number {
  const num = Number(value)
  return isNaN(num) ? defaultValue : num
}

// Convert ngày thành chuỗi yyyy-mm-dd
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

// Convert object thành JSON đẹp
export function toPrettyJSON(obj: unknown): string {
  return JSON.stringify(obj, null, 2)
}
