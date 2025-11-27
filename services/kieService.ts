import { GeneratePayload, Song, KieResponse } from '../types';

export const DEFAULT_BASE_URL = 'https://api.kie.ai/suno/v1';

// Helpers to get/set config from local storage for persistence across reloads
export const getStoredConfig = () => {
  try {
    const key = localStorage.getItem('kie_api_key') || '';
    const url = localStorage.getItem('kie_base_url') || DEFAULT_BASE_URL;
    return { apiKey: key, baseUrl: url };
  } catch (e) {
    console.warn("LocalStorage access denied", e);
    return { apiKey: '', baseUrl: DEFAULT_BASE_URL };
  }
};

export const saveConfig = (apiKey: string, baseUrl: string) => {
  try {
    localStorage.setItem('kie_api_key', apiKey);
    localStorage.setItem('kie_base_url', baseUrl);
  } catch (e) {
    console.warn("LocalStorage save failed", e);
  }
};

const getHeaders = (apiKey: string) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${apiKey}`,
});

export const KieService = {
  // Generate Music (Simple or Custom handled by payload)
  generate: async (payload: GeneratePayload): Promise<string[]> => {
    const { apiKey, baseUrl } = getStoredConfig();
    
    if (!apiKey) throw new Error("API Key is missing. Please set it in Settings.");

    // Determine endpoint based on payload content (Custom vs Simple usually hit the same or slightly different in wrappers)
    // Most Suno wrappers use /generate for both, distinguishing by fields present.
    // If 'tags' (style) and 'title' are present, it's custom. 
    // If only 'prompt' is present, it's simple description mode.
    
    // Note: Adjust endpoint path if Kie.ai specific documentation requires /custom_generate
    const endpoint = `${baseUrl}/generate`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: getHeaders(apiKey),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.msg || errorData.detail || `Error ${response.status}: Failed to generate`);
    }

    const json: KieResponse<any> = await response.json();
    
    // Normalize response: some APIs return { data: [id1, id2] } or { data: { id: ... } }
    // Assuming standard list of IDs returned
    if (json.data && Array.isArray(json.data)) {
        return json.data.map((item: any) => item.id);
    } else if (json.data && json.data.id) {
        return [json.data.id];
    }
    
    throw new Error("Unexpected response structure from API");
  },

  // Get Task/Song Status
  getIds: async (ids: string[]): Promise<Song[]> => {
    const { apiKey, baseUrl } = getStoredConfig();
    if (!ids.length) return [];

    const idsParam = ids.join(',');
    const endpoint = `${baseUrl}/get?ids=${idsParam}`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: getHeaders(apiKey),
    });

    if (!response.ok) {
        throw new Error("Failed to fetch song status");
    }

    const json: KieResponse<Song[]> = await response.json();
    return json.data || [];
  }
};