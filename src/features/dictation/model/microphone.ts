export async function microphonePermission(): Promise<PermissionState | 'unknown'> {
  try {
    return (await navigator.permissions.query({name:'microphone' as PermissionName})).state;
  } catch { return 'unknown'; }
}

export async function openMicrophonePermissionPage() {
  await chrome.tabs.create({url:chrome.runtime.getURL('index.html?permission=1'),active:true});
}

export function microphoneError(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone access was not granted. Use Enable microphone, then allow access in the extension tab. If blocked, open Chrome extension Site settings and allow Microphone.';
  }
  if (name === 'NotFoundError') return 'No microphone found. Connect a microphone and try again.';
  if (name === 'NotReadableError') return 'Microphone is unavailable. Check Windows microphone privacy settings or close other recording apps.';
  return error instanceof Error ? error.message : 'Could not start microphone';
}
