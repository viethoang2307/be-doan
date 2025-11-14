declare module 'streamifier' {
  export function createReadStream(buffer: Buffer): NodeJS.ReadableStream
  export function createWriteStream(): NodeJS.WritableStream
}
