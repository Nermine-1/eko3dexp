/**
 * Hunyuan3D-2.1 API Integration
 * Uses Vercel serverless proxy to bypass CORS
 */

const API_URL = "/api/hunyuan"; // Vercel serverless endpoint
const CACHE_KEY = "eko3d_model_cache";

/**
 * Generate 3D model from image using Hunyuan3D-2.1
 * @param {string} imageUrl - URL or path to mascot image
 * @returns {Promise<Blob>} - GLB file blob
 */
export async function generate3DFromImage(imageUrl) {
  try {
    console.log('[Hunyuan3D] Starting 3D generation from:', imageUrl);
    
    // Fetch image and convert to base64
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) throw new Error('Failed to fetch image');
    
    const imageBlob = await imageResponse.blob();
    console.log('[Hunyuan3D] Image fetched:', imageBlob.size, 'bytes');
    
    const base64String = await blobToBase64(imageBlob);
    console.log('[Hunyuan3D] Base64 encoded, length:', base64String.length);
    
    console.log('[Hunyuan3D] Sending to proxy API: /api/hunyuan');
    
    // Call our Vercel serverless proxy (no CORS issues!)
    const response = await fetch('/api/hunyuan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageData: base64String,
      }),
    });

    console.log('[Hunyuan3D] Proxy response:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[Hunyuan3D] API Error response:', errorData);
      throw new Error(`Proxy error: ${response.status} - ${errorData.error || response.statusText}`);
    }

    // Response is binary GLB data
    const glbBlob = await response.blob();
    console.log('[Hunyuan3D] Model generated! Size:', glbBlob.size, 'bytes');
    
    if (glbBlob.size < 100) {
      throw new Error('Generated model too small, likely an error response');
    }
    
    return glbBlob;
    
  } catch (error) {
    console.error('[Hunyuan3D] Generation failed:', error);
    throw error;
  }
}

/**
 * Convert blob to base64 string
 */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Cache the generated model in localStorage
 */
export function cacheModel(glbBlob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      try {
        localStorage.setItem(CACHE_KEY, reader.result);
        console.log('[Hunyuan3D] Model cached');
        resolve();
      } catch (e) {
        console.warn('[Hunyuan3D] Cache failed:', e);
        resolve(); // Non-critical
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(glbBlob);
  });
}

/**
 * Get cached model from localStorage
 */
export function getCachedModel() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    
    // Convert base64 back to blob
    const [header, data] = cached.split(',');
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    
    const binary = atob(data);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i);
    }
    
    console.log('[Hunyuan3D] Retrieved cached model');
    return new Blob([array], { type: mime });
  } catch (e) {
    console.warn('[Hunyuan3D] Failed to get cache:', e);
    return null;
  }
}
