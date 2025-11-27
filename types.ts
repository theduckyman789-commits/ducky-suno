export interface Song {
  id: string;
  title: string;
  image_url: string;
  lyric?: string;
  audio_url?: string;
  video_url?: string;
  created_at: string;
  model_name: string;
  status: 'submitted' | 'queueing' | 'streaming' | 'complete' | 'error';
  gpt_description_prompt?: string;
  prompt?: string;
  type?: string;
  tags?: string;
  duration?: number;
  error_message?: string;
}

export interface GeneratePayload {
  prompt?: string;      // Description for simple mode
  tags?: string;        // Style for custom mode
  title?: string;       // Title for custom mode
  mv?: string;          // Model version (e.g., 'chirp-v3-0')
  make_instrumental?: boolean;
  wait_audio?: boolean; // Usually false for async polling
}

export interface CustomGeneratePayload extends GeneratePayload {
  prompt: string; // Used for lyrics in custom mode
}

export interface KieResponse<T> {
  code: number;
  msg: string;
  data: T;
}

export interface GenerationResult {
  id: string; // The task ID
}

export interface UserConfig {
  apiKey: string;
  baseUrl: string;
}