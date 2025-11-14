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
  created_by?: number
  org_id?: number
  data_source_id?: number
}

export interface IUpdateDataset {
  name?: string
  slug?: string
  description?: string
  price?: number
  url?: string
  format?: string
  thumbnail?: string
  license?: string
  terms?: string
  visibility?: 'private' | 'org' | 'public'
  org_id?: number
  data_source_id?: number
}
