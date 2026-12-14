export function shareMessage(names: string, url: string, draft: boolean): string {
  const lead = draft
    ? `မိသားစုအတွက် မူကြမ်း ဖိတ်စာပါ။ ${names}`
    : names;
  return `${lead}\n${url}`;
}

export function viberShareUrl(text: string): string {
  return `viber://forward?text=${encodeURIComponent(text)}`;
}

export function messengerShareUrl(url: string): string {
  const appId = import.meta.env.VITE_FACEBOOK_APP_ID;
  if (appId) {
    return `https://www.facebook.com/dialog/send?app_id=${encodeURIComponent(appId)}&link=${encodeURIComponent(url)}&redirect_uri=${encodeURIComponent(url)}`;
  }
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function whatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
