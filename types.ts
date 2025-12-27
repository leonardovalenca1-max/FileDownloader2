export enum AgentStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface StateConfig {
  name: string;
  abbreviation: string;
  enabled: boolean;
}

export interface ExtractedData {
  state: string;
  brand: string;
  volume: number;
  change: number;
}

export interface AgentConfig {
  username: string;
  apiKey: string; // Internal app API key (not Gemini)
  downloadPath: string;
  states: StateConfig[];
  loginUrl: string;
  fileSystemHandle?: any; // FileSystemDirectoryHandle
}
