export interface ILoginOAuth {
  idToken: string
}

export interface IUpdateDataset {
  name?: string
  description?: string
  price?: number
  visibility?: 'private' | 'org' | 'public'
  datasetFile?: Express.Multer.File
  testDatasetFile?: Express.Multer.File
  thumbnailFile?: Express.Multer.File
  content?: string
}
