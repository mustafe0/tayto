/** Extract only numeric quota information; never expose Google's raw error payload. */
export function quotaMessage(payload: unknown) {
  const error = payload && typeof payload === 'object' && 'error' in payload ? payload.error : null;
  const message = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : '';
  const match = /retry in (?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i.exec(message);
  const seconds = match ? Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0) : 0;
  const limit = /limit:\s*(\d+) requests per day/i.exec(message)?.[1];
  const wait = seconds > 0 ? ` Isku day ${Math.ceil(seconds / 60)} daqiiqo kadib.` : ' Fadlan isku day mar dambe.';
  return { seconds, message: limit
    ? `Xadka Google ee ${Number(limit)} cod maalintii ayaa dhammaaday.${wait} Milkiiluhu wuxuu kordhin karaa xadka Google. Muunadaha hore weli waa la dhageysan karaa.`
    : `Google ayaa hadda xaddiday cod samaynta.${wait} Muunadaha hore weli waa la dhageysan karaa.` };
}