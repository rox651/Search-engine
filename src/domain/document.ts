export interface Document {
  id: number;
  title: string;
  content: string;
  url: string;
  created_at: Date;
  rank: number;
  matchType: string;
}
