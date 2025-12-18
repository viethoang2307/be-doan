export interface ILoginOAuth {
  idToken: string
}

export interface ICreateDataset {
  name: string
  slug: string
  description?: string
  price: number
  url: string
  format?: string
  thumbnail: string
  license: string
  terms: string
  visibility?: 'private' | 'org' | 'public'
  user: any
}

export interface IUpdateDataset {
  name?: string
  description?: string
  price?: number
  license?: string
  terms?: string
  visibility?: 'private' | 'org' | 'public'
  datasetFile?: Express.Multer.File
  testDatasetFile?: Express.Multer.File
  thumbnailFile?: Express.Multer.File
}
