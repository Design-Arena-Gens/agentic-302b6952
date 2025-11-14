export type AgentInput = {
  messages: { role: 'user' | 'assistant'; content: string }[];
  language: 'en' | 'af';
  uploads?: { name: string; size: number; type: string }[];
};

function detectLanguageOverride(text: string): 'en' | 'af' | null {
  const lower = text.toLowerCase();
  const afHints = ['asb', 'hallo', 'goeie', 'kwotasie', 'bespreek', 'herstel', 'polis', 'versekering', 'wa', 'motor', 'spuitverf', 'roes'];
  const enHints = ['quote', 'booking', 'repair', 'insurance', 'paint', 'rust', 'car'];
  const afScore = afHints.filter(w => lower.includes(w)).length;
  const enScore = enHints.filter(w => lower.includes(w)).length;
  if (afScore >= 2 && afScore > enScore) return 'af';
  if (enScore >= 2 && enScore > afScore) return 'en';
  return null;
}

function t(lang: 'en' | 'af', en: string, af: string) {
  return lang === 'en' ? en : af;
}

function extractSlots(history: string) {
  const makeMatch = history.match(/(toyota|vw|volkswagen|ford|bmw|mercedes|audi|hyundai|kia|nissan|mazda|isuzu|renault|mini|suzuki|haval|chery|gwm)/i);
  const yearMatch = history.match(/\b(19|20)\d{2}\b/);
  const modelMatch = history.match(/(corolla|golf|ranger|3 series|c-class|a3|i10|picanto|np200|cx-5|d-max|clio|jimny)/i);
  const damageMatch = history.match(/(dent|scratch|bumper|fender|door|bonnet|hood|boot|tailgate|quarter|chassis|rust|paint|respray)/i);
  const jobMatch = history.match(/(job|ref|reference)\s*#?\s*([a-z0-9-]{4,})/i);
  const surnameMatch = history.match(/surname\s*:?\s*([a-z'-]{2,})/i);
  const phoneMatch = history.match(/(\+?\d[\d\s-]{7,}\d)/);
  return {
    make: makeMatch?.[1],
    model: modelMatch?.[1],
    year: yearMatch?.[0],
    damage: damageMatch?.[1],
    jobRef: jobMatch?.[2],
    surname: surnameMatch?.[1],
    phone: phoneMatch?.[1]
  };
}

const mockJobs: Record<string, { surname: string; status: string; etaDays: number }>= {
  'AB1234': { surname: 'Smith', status: 'In paint preparation', etaDays: 2 },
  'DJ-5678': { surname: 'Naidoo', status: 'Awaiting parts delivery', etaDays: 4 },
  'WIP-9012': { surname: 'De Jongh', status: 'Panel beating in progress', etaDays: 3 }
};

function handleServices(lang: 'en'|'af') {
  return t(lang,
    "We offer panel beating, spray painting, dent removal, chassis straightening, rust repair, polishing, and insurance claims assistance. Would you like a quote or to make a booking?",
    "Ons bied paneelklop, spuitverf, duikverwydering, raamreguitmaak, roesherstel, poleer en hulp met versekeringseise. Wil jy ?n kwotasie h? of ?n bespreking maak?");
}

function handleEstimate(history: string, lang: 'en'|'af', uploads?: {name:string;size:number;type:string}[]) {
  const slots = extractSlots(history);
  const missing: string[] = [];
  if (!slots.make) missing.push(t(lang,'make (e.g. Toyota)','fabrikaat (bv. Toyota)'));
  if (!slots.model) missing.push(t(lang,'model (e.g. Corolla)','model (bv. Corolla)'));
  if (!slots.year) missing.push(t(lang,'year','jaar'));
  if (!slots.damage) missing.push(t(lang,'damage area/type','beskadigde area/tipe'));
  const photosAttached = uploads && uploads.length > 0;

  if (missing.length > 0 || !photosAttached) {
    const ask = t(lang,
      `To give a ballpark estimate, please share your ${missing.join(', ')}. You can also add a few clear photos (close-up and 45? angle).`,
      `Om ?n ruwe skatting te gee, deel asseblief jou ${missing.join(', ')}. Jy kan ook ?n paar duidelike foto?s byvoeg (naby en 45? hoek).`
    );
    return ask;
  }

  // Simple heuristic pricing bands
  const base = 120; // labour unit
  const damage = slots.damage?.toLowerCase() ?? '';
  let range: [number, number] = [base, base + 180];
  if (/(bumper|fender|door|bonnet|hood|boot|tailgate|quarter)/.test(damage)) range = [220, 650];
  if (/dent|scratch/.test(damage)) range = [90, 280];
  if (/chassis/.test(damage)) range = [600, 1500];
  if (/rust|respray|paint/.test(damage)) range = [300, 1200];

  const en = `Thanks! Based on a ${slots.year ?? ''} ${slots.make ?? ''} ${slots.model ?? ''} with ${slots.damage}, a typical repair is approximately R${range[0]}?R${range[1]} ex VAT. For an exact quote we?ll do a quick in-person assessment. Would you like to book a slot?`;
  const af = `Dankie! Vir ?n ${slots.year ?? ''} ${slots.make ?? ''} ${slots.model ?? ''} met ${slots.damage}, is ?n tipiese herstel ongeveer R${range[0]}?R${range[1]} ex BTW. Vir ?n presiese kwotasie doen ons ?n vinnige assessering by ons perseel. Wil jy ?n tyd bespreek?`;
  return t(lang, en, af);
}

function handleBooking(history: string, lang: 'en'|'af') {
  const slots = extractSlots(history);
  const missing: string[] = [];
  if (!slots.make) missing.push(t(lang,'make','fabrikaat'));
  if (!slots.model) missing.push(t(lang,'model','model'));
  if (!slots.year) missing.push(t(lang,'year','jaar'));
  if (!slots.phone) missing.push(t(lang,'contact number','kontaknommer'));
  if (missing.length > 0) {
    return t(lang,
      `Great ? to book an assessment, please share your ${missing.join(', ')} and your preferred day (Mon?Fri). We?ll confirm availability.`,
      `Goed ? om te bespreek, deel asseblief jou ${missing.join(', ')} en jou verkose dag (Ma?Vr). Ons bevestig beskikbaarheid.`
    );
  }
  return t(lang,
    `Thanks! I?ve pencilled you in. We?ll SMS/WhatsApp your confirmation shortly. Please bring your ID and, if applicable, insurance details.`,
    `Dankie! Ek het jou tentatief geboek. Ons stuur gou jou bevestiging per SMS/WhatsApp. Bring asb. jou ID en, indien van toepassing, versekering besonderhede.`
  );
}

function handleStatus(history: string, lang: 'en'|'af') {
  const { jobRef, surname } = extractSlots(history);
  if (!jobRef || !surname) {
    return t(lang,
      'To check a job, please share your job/reference number and surname (e.g. Job AB1234, surname Smith).',
      'Om ?n werk na te gaan, deel asseblief jou werk/verwysingsnommer en van (bv. Job AB1234, van Smith).'
    );
  }
  const job = mockJobs[jobRef.toUpperCase()];
  if (!job || job.surname.toLowerCase() !== surname.toLowerCase()) {
    return t(lang,
      'Sorry, I could not find that job with the provided surname. Please double-check the reference number and spelling.',
      'Jammer, ek kon nie daardie werk vind met die gegewe van nie. Kontroleer asseblief die verwysingsnommer en spelling.'
    );
  }
  return t(lang,
    `Status: ${job.status}. Estimated ${job.etaDays} working day(s) remaining. We?ll notify you if parts arrive sooner.`,
    `Status: ${job.status}. Geskat ${job.etaDays} werksdag(e) oor. Ons laat weet as onderdele vroe?r aankom.`
  );
}

function handleTips(lang: 'en'|'af') {
  const en = [
    'Avoid harsh washes for 7 days after paint; hand-wash only.',
    'Use pH-neutral shampoo and microfiber cloths to prevent swirls.',
    'Apply a paint sealant/ceramic after 30 days for added protection.',
    'Remove bird droppings and sap promptly to prevent etching.'
  ];
  const af = [
    'Vermy strawwe was vir 7 dae na spuitwerk; handwas slegs.',
    'Gebruik pH-neutrale sjampoe en mikrofiberdoeke om skrape te verhoed.',
    'Wend ?n verfse?l/keramiek na 30 dae aan vir ekstra beskerming.',
    'Verwyder vo?lmis en hars vinnig om ets te voorkom.'
  ];
  const list = lang === 'en' ? en : af;
  return list.map((t, i) => `? ${t}`).join('\n');
}

export function generateAgentReply(input: AgentInput): string {
  const lastUser = [...input.messages].reverse().find(m => m.role === 'user');
  const userText = lastUser?.content ?? '';
  const lang = detectLanguageOverride(userText) ?? input.language ?? 'en';

  const textLower = userText.toLowerCase();
  const historyText = input.messages.map(m => m.content).join('\n');

  if (!userText) {
    return t(lang,
      'How can I assist you today? I can help with quotes, bookings, repair status, or general service questions.',
      'Hoe kan ek jou vandag help? Ek kan met kwotasies, besprekings, werkstatus of algemene vrae help.'
    );
  }

  // Intent routing
  if (/(quote|estimate|price|cost|kwotasie|skatting|prys)/.test(textLower)) {
    return handleEstimate(historyText, lang, input.uploads);
  }
  if (/(book|booking|schedule|bespreek|afspraak)/.test(textLower)) {
    return handleBooking(historyText, lang);
  }
  if (/(status|update|progress|job|reference|ref|werk|status|vordering)/.test(textLower)) {
    return handleStatus(historyText, lang);
  }
  if (/(service|do you (do|offer)|panel beat|spray|paint|dent|rust|polish|versekering|spuitverf|paneel|roes|poleer)/.test(textLower)) {
    return handleServices(lang);
  }
  if (/(tip|care|maintain|protect|sealan|ceramic|advies|wenk|onderhoud)/.test(textLower)) {
    return handleTips(lang);
  }
  if (/(hello|hi|good day|hallo|goeie)/.test(textLower)) {
    return t(lang,
      "Hello! How can I help ? a quote, booking, status update, or info about our services?",
      "Hallo! Hoe kan ek help ? ?n kwotasie, bespreking, statusopdatering, of inligting oor ons dienste?"
    );
  }

  // Default helpful response
  return t(lang,
    "I?m here to help with quotes, bookings, job updates, and service questions (panel beating, spray painting, dent removal, rust repair, polishing, insurance assistance). You can also attach photos for better estimates.",
    "Ek help met kwotasies, besprekings, werkopdaterings en vrae oor dienste (paneelklop, spuitverf, duikverwydering, roesherstel, poleer, versekering). Jy kan ook foto?s byvoeg vir beter skattings."
  );
}
