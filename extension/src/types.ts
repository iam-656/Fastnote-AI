export enum MessageType {
  START_RECORDING = 'START_RECORDING',
  STOP_RECORDING = 'STOP_RECORDING',
  VIDEO_BLOB_READY = 'VIDEO_BLOB_READY',
  RECORDING_STARTED = 'RECORDING_STARTED',
  RECORDING_STOPPED = 'RECORDING_STOPPED',
  UPLOAD_PROGRESS = 'UPLOAD_PROGRESS',
  UPLOAD_DONE = 'UPLOAD_DONE',
  UPLOAD_ERROR = 'UPLOAD_ERROR',
  // Legacy — kept for backward compat but no longer used
  TRANSCRIPT_CHUNK = 'TRANSCRIPT_CHUNK',
  UPDATE_STATE = 'UPDATE_STATE'
}

export interface RecordingState {
  isRecording: boolean;
  meetingId?: string;
  startTime?: number;
}

export interface Message {
  type: MessageType;
  target?: string;
  payload?: any;
}
