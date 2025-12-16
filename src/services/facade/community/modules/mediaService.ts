/**
 * Media Service Module
 * Handles media uploads and optimization
 */

export const mediaService = {
  async uploadMany(files: string[]) {
    return files.map((uri, index) => ({ id: `media_${index}_${Date.now()}`, url: uri }));
  },
  getOptimizedUrl(url: string) {
    return url;
  },
};

