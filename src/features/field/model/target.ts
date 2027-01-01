export type Target = { tabId: number; id: string; kind: string };

type FieldMessage = { type: 'tiny-lock'; id: string } | { type: 'tiny-check' };
const ACCESS_ERROR = 'This tab is not connected. Click the TinyDictate toolbar icon on this website, then select a writable text field.';

function isSupportedUrl(url?: string) {
  return !url || /^https?:\/\//i.test(url) && !/^https:\/\/chromewebstore\.google\.com\//i.test(url) && !/^https:\/\/chrome\.google\.com\/webstore/i.test(url);
}
async function sendWithReconnect(tab: { id: number; url?: string }, message: FieldMessage) {
  if (!isSupportedUrl(tab.url)) throw new Error('Open a regular website (HTTP or HTTPS). Chrome internal pages and the Chrome Web Store are unsupported.');
  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch {
    // activeTab grants only the current invited origin. Chrome enforces that
    // grant here; no broad host permissions are requested to restore a script.
    try {
      await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});
      return await chrome.tabs.sendMessage(tab.id, message);
    } catch {
      throw new Error(ACCESS_ERROR);
    }
  }
}

export async function activeTarget(tabId?: number): Promise<Target> {
  const [tab]: {id?:number;url?:string}[] = tabId === undefined
    ? await chrome.tabs.query({active:true,currentWindow:true})
    : [{id:tabId}];
  if (tab?.id === undefined) throw new Error('No active browser tab.');
  const id = crypto.randomUUID();
  const response = await sendWithReconnect({id:tab.id,url:tab.url},{type:'tiny-lock',id});
  if (!response?.ok) throw new Error(response?.error ?? 'Select a writable text field.');
  return {tabId:tab.id,id,kind:response.kind};
}
export async function checkTarget(tabId: number, url?: string) {
  const response = await sendWithReconnect({id:tabId,url},{type:'tiny-check'});
  return !!response?.available;
}
export async function updateTarget(target: Target, text: string) {
  const result = await chrome.tabs.sendMessage(target.tabId,{type:'tiny-update',id:target.id,text});
  if (!result?.ok) throw new Error(result?.error ?? 'Selected field is no longer available.');
}
export async function releaseTarget(target: Target) {
  try { await chrome.tabs.sendMessage(target.tabId,{type:'tiny-release',id:target.id}); }
  catch { /* Navigated or closed tab. */ }
}
