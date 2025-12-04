/**
 * Telemetry HUD Operations
 * 
 * Lazy-loads Telemetry HUD component for dev mode
 */

export async function getTelemetryHUD() {
  if (!__DEV__) {
    return null;
  }
  const module = await import('./components/TelemetryHUD');
  return module.TelemetryHUD;
}

