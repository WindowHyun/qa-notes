export type Example = { condition: string; result: string };

export type Post = {
  no: number;
  topicId: string;
  publishDate: string;
  category: string;
  series: { id: string; name: string };
  draft: boolean;
  title: string;
  definition: string;
  usage: string;
  exampleHeaders: [string, string];
  examples: Example[];
  checkPoints: string[];
  plannerRoles: string[];
  developerRoles: string[];
  explanation: string[];
  hashtags: string[];
  video?: string;
};

export type HistoryEntry = {
  no: number;
  topicId: string;
  title: string;
  publishDate: string;
  status: 'active' | 'deleted' | 'unpublished';
};

export type Approval = { pair: string; text: number; examples: number };

export const pad = (n: number) => String(n).padStart(3, '0');
