export interface Meeting {
  id: string;
  userId: string;
  title: string;
  startedAt: Date;
  endedAt?: Date;
  status: 'recording' | 'processing' | 'done';
}

export interface TranscriptChunk {
  id: string;
  meetingId: string;
  speaker: string;
  text: string;
  startTime: number;
  endTime: number;
  confidence: number;
}

export interface Summary {
  meetingId: string;
  tldr: string;
  bulletSummary: string[];
  actionItems: ActionItem[];
  keyDecisions: string[];
}

export interface ActionItem {
  text: string;
  owner?: string;
  dueDate?: string;
}

export interface AudioChunk {
  meetingId: string;
  sequenceNumber: number;
  data: ArrayBuffer;
  timestamp: number;
}
