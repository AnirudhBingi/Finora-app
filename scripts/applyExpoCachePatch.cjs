const fs = require('fs');
const path = require('path');

const targetPath = path.join(
  __dirname,
  '..',
  'node_modules',
  '@expo',
  'cli',
  'build',
  'src',
  'api',
  'rest',
  'cache',
  'wrapFetchWithCache.js',
);

const patchedMarker = 'const [responseBodyForClient, responseBodyForCache] = response.body.tee();';
const originalBlock = [
  '            const response = await fetch(url, init);',
  '            if (!response.ok || !response.body) {',
  '                return response;',
  '            }',
  '            // Cache the response',
  '            cachedResponse = await cache.set(cacheKey, {',
  '                body: response.body,',
  '                info: (0, _ResponseCache.getResponseInfo)(response)',
  '            });',
  '            // Warn through debug logs that caching failed',
  '            if (!cachedResponse) {',
  '                debug(`Failed to cache response for: ${url}`);',
  '                await cache.remove(cacheKey);',
  '                return response;',
  '            }',
  '            // Return the cached response',
  '            return new (_undici()).Response(cachedResponse.body, cachedResponse.info);',
].join('\n');

const patchedBlock = [
  '            const response = await fetch(url, init);',
  '            if (!response.ok || !response.body) {',
  '                return response;',
  '            }',
  '            if (typeof response.body.tee !== \'function\') {',
  '                return response;',
  '            }',
  '            const [responseBodyForClient, responseBodyForCache] = response.body.tee();',
  '            const responseInfo = (0, _ResponseCache.getResponseInfo)(response);',
  '            try {',
  '                cachedResponse = await cache.set(cacheKey, {',
  '                    body: responseBodyForCache,',
  '                    info: responseInfo',
  '                });',
  '            } catch (error) {',
  '                await cache.remove(cacheKey);',
  '                throw error;',
  '            }',
  '            if (!cachedResponse) {',
  '                debug(`Failed to cache response for: ${url}`);',
  '                await cache.remove(cacheKey);',
  '            }',
  '            return new (_undici()).Response(responseBodyForClient, responseInfo);',
].join('\n');

function applyPatch() {
  if (!fs.existsSync(targetPath)) {
    console.warn(`[expo-cache-patch] Target file missing: ${targetPath}`);
    return;
  }

  const fileContents = fs.readFileSync(targetPath, 'utf8');
  if (fileContents.includes(patchedMarker)) {
    console.log('[expo-cache-patch] Already patched. Skipping.');
    return;
  }

  if (!fileContents.includes(originalBlock)) {
    console.warn('[expo-cache-patch] Expected snippet not found. No changes applied.');
    return;
  }

  const updated = fileContents.replace(originalBlock, patchedBlock);
  fs.writeFileSync(targetPath, updated, 'utf8');
  console.log('[expo-cache-patch] Expo CLI cache wrapper patched successfully.');
}

applyPatch();

