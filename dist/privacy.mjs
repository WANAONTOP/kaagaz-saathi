// Used after browser recognition or local OCR and before any transcript readback.
// Spelled-out secrets and personal names cannot be detected reliably.
export function redactNumbers(text) {
  return String(text)
    .replace(/(?:\+91[ .-]?)?(?<!\p{Nd})\p{Nd}(?:[ -]?\p{Nd}){9,}(?!\p{Nd})/gu, '••••')
    .replace(/((?:bank account|account (?:number|no\.?)|a\/c|खाता संख्या|வங்கிக் கணக்கு எண்|অ্যাকাউন্ট নম্বর)\s*(?:is\s+)?[:=-]?\s*)\p{Nd}(?:[ -]?\p{Nd}){3,}/giu, '$1••••')
    .replace(/((?:\botp\b|one[ -]time (?:password|code)|verification code|pin code|ओटीपी|ओ टी पी|ஓடிபி|ওটিপি)\s*(?:(?:is|hai|है)\s*)?[:=-]?\s*)\p{Nd}(?:[ -]?\p{Nd}){3,7}(?!\p{Nd})/giu, '$1••••')
    .replace(/(?<!\p{Nd})\p{Nd}{4,8}(?=\s*(?:(?:is (?:my |the )?)?otp\b|ओटीपी|ஓடிபி|ওটিপি))/giu, '••••');
}
