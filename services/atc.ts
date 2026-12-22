// Classe terapeutica dal codice ATC (Anatomical Therapeutic Chemical),
// classificazione OMS / WHO Collaborating Centre for Drug Statistics
// Methodology (https://www.whocc.no/atc_ddd_index/), nomi italiani dei
// gruppi come usati da AIFA. Tabella statica livelli 1-2 completi e
// livello 3 per i sottogruppi più comuni in ambito domestico: serve a
// precompilare "a cosa serve" nel form, sempre modificabile dall'utente.
// Non è un'indicazione terapeutica ufficiale: per quella vale il
// foglietto illustrativo AIFA.

const ATC_LEVEL_1: Record<string, string> = {
  A: 'Apparato gastrointestinale e metabolismo',
  B: 'Sangue e organi emopoietici',
  C: 'Sistema cardiovascolare',
  D: 'Dermatologici',
  G: 'Sistema genito-urinario e ormoni sessuali',
  H: 'Preparati ormonali sistemici',
  J: 'Antimicrobici per uso sistemico',
  L: 'Antineoplastici e immunomodulatori',
  M: 'Sistema muscolo-scheletrico',
  N: 'Sistema nervoso',
  P: 'Antiparassitari, insetticidi e repellenti',
  R: 'Sistema respiratorio',
  S: 'Organi di senso',
  V: 'Vari',
};

const ATC_LEVEL_2: Record<string, string> = {
  A01: 'Preparati stomatologici',
  A02: 'Farmaci per disturbi da acidità gastrica',
  A03: 'Farmaci per disturbi gastrointestinali funzionali',
  A04: 'Antiemetici e antinausea',
  A05: 'Terapia biliare ed epatica',
  A06: 'Lassativi',
  A07: 'Antidiarroici e antinfiammatori intestinali',
  A08: 'Preparati contro l’obesità',
  A09: 'Digestivi, inclusi gli enzimi',
  A10: 'Farmaci per il diabete',
  A11: 'Vitamine',
  A12: 'Integratori minerali',
  A13: 'Tonici',
  A14: 'Agenti anabolizzanti sistemici',
  A15: 'Stimolanti dell’appetito',
  A16: 'Altri farmaci dell’apparato gastrointestinale e del metabolismo',
  B01: 'Antitrombotici',
  B02: 'Antiemorragici',
  B03: 'Preparati antianemici',
  B05: 'Sostituti del sangue e soluzioni perfusionali',
  B06: 'Altri agenti ematologici',
  C01: 'Terapia cardiaca',
  C02: 'Antiipertensivi',
  C03: 'Diuretici',
  C04: 'Vasodilatatori periferici',
  C05: 'Vasoprotettori',
  C07: 'Betabloccanti',
  C08: 'Calcioantagonisti',
  C09: 'Farmaci attivi sul sistema renina-angiotensina',
  C10: 'Farmaci ipolipemizzanti',
  D01: 'Antimicotici per uso dermatologico',
  D02: 'Emollienti e protettivi',
  D03: 'Preparati per il trattamento di ferite e ulcere',
  D04: 'Antipruriginosi, inclusi antistaminici e anestetici locali',
  D05: 'Antipsoriasici',
  D06: 'Antibiotici e chemioterapici per uso dermatologico',
  D07: 'Corticosteroidi dermatologici',
  D08: 'Antisettici e disinfettanti',
  D09: 'Medicazioni',
  D10: 'Preparati antiacne',
  D11: 'Altri preparati dermatologici',
  G01: 'Antinfettivi e antisettici ginecologici',
  G02: 'Altri ginecologici',
  G03: 'Ormoni sessuali e modulatori del sistema genitale',
  G04: 'Farmaci urologici',
  H01: 'Ormoni ipofisari e ipotalamici',
  H02: 'Corticosteroidi sistemici',
  H03: 'Terapia tiroidea',
  H04: 'Ormoni pancreatici',
  H05: 'Farmaci per l’omeostasi del calcio',
  J01: 'Antibatterici per uso sistemico (antibiotici)',
  J02: 'Antimicotici per uso sistemico',
  J04: 'Antimicobatterici',
  J05: 'Antivirali per uso sistemico',
  J06: 'Sieri immuni e immunoglobuline',
  J07: 'Vaccini',
  L01: 'Antineoplastici',
  L02: 'Terapia endocrina antitumorale',
  L03: 'Immunostimolanti',
  L04: 'Immunosoppressori',
  M01: 'Antinfiammatori e antireumatici',
  M02: 'Prodotti topici per dolori articolari e muscolari',
  M03: 'Miorilassanti',
  M04: 'Antigottosi',
  M05: 'Farmaci per le malattie delle ossa',
  M09: 'Altri farmaci del sistema muscolo-scheletrico',
  N01: 'Anestetici',
  N02: 'Analgesici',
  N03: 'Antiepilettici',
  N04: 'Antiparkinsoniani',
  N05: 'Psicolettici',
  N06: 'Psicoanalettici',
  N07: 'Altri farmaci del sistema nervoso',
  P01: 'Antiprotozoari',
  P02: 'Antielmintici',
  P03: 'Ectoparassiticidi, inclusi scabicidi e insetticidi',
  R01: 'Preparati nasali',
  R02: 'Preparati per la gola',
  R03: 'Farmaci per le malattie ostruttive delle vie respiratorie',
  R05: 'Preparati per tosse e raffreddore',
  R06: 'Antistaminici per uso sistemico',
  R07: 'Altri preparati per il sistema respiratorio',
  S01: 'Oftalmologici',
  S02: 'Otologici',
  S03: 'Preparati oftalmologici e otologici',
  V01: 'Allergeni',
  V03: 'Tutti gli altri prodotti terapeutici',
  V04: 'Diagnostici',
  V06: 'Nutrienti generali',
  V07: 'Altri prodotti non terapeutici',
  V08: 'Mezzi di contrasto',
  V09: 'Radiofarmaci diagnostici',
  V10: 'Radiofarmaci terapeutici',
};

// Livello 3 (sottogruppo terapeutico/farmacologico) per le classi più
// frequenti nell'armadietto di casa; per le altre vale il livello 2.
const ATC_LEVEL_3: Record<string, string> = {
  A02A: 'Antiacidi',
  A02B: 'Farmaci per ulcera peptica e reflusso gastroesofageo',
  A03A: 'Farmaci per disturbi gastrointestinali funzionali',
  A03F: 'Procinetici',
  A04A: 'Antiemetici e antinausea',
  A06A: 'Lassativi',
  A07A: 'Antinfettivi intestinali',
  A07D: 'Antipropulsivi (antidiarroici)',
  A07E: 'Antinfiammatori intestinali',
  A07F: 'Microrganismi antidiarroici',
  A07X: 'Altri antidiarroici',
  A10A: 'Insuline e analoghi',
  A10B: 'Ipoglicemizzanti orali e altri farmaci per il diabete',
  A11A: 'Polivitaminici',
  A11C: 'Vitamina A e D',
  A11D: 'Vitamina B1',
  A11E: 'Complesso vitaminico B',
  A11G: 'Vitamina C',
  A11H: 'Altre vitamine',
  A12A: 'Calcio',
  A12B: 'Potassio',
  A12C: 'Altri integratori minerali',
  B01A: 'Antitrombotici',
  B03A: 'Preparati a base di ferro',
  B03B: 'Vitamina B12 e acido folico',
  C01A: 'Glicosidi cardiaci',
  C01B: 'Antiaritmici',
  C01D: 'Vasodilatatori usati nelle malattie cardiache',
  C01E: 'Altri preparati cardiaci',
  C03A: 'Diuretici tiazidici',
  C03C: 'Diuretici dell’ansa',
  C03D: 'Diuretici risparmiatori di potassio',
  C05A: 'Antiemorroidali per uso topico',
  C05B: 'Terapia antivaricosa',
  C05C: 'Capillaroprotettori',
  C07A: 'Betabloccanti',
  C08C: 'Calcioantagonisti selettivi vascolari',
  C08D: 'Calcioantagonisti selettivi cardiaci',
  C09A: 'ACE-inibitori',
  C09C: 'Antagonisti dell’angiotensina II (sartani)',
  C09D: 'Antagonisti dell’angiotensina II in associazione',
  C10A: 'Farmaci ipolipemizzanti',
  C10B: 'Farmaci ipolipemizzanti in associazione',
  D01A: 'Antimicotici topici',
  D01B: 'Antimicotici sistemici dermatologici',
  D06A: 'Antibiotici topici',
  D07A: 'Corticosteroidi topici',
  D07B: 'Corticosteroidi topici con antisettici',
  D07C: 'Corticosteroidi topici con antibiotici',
  D08A: 'Antisettici e disinfettanti',
  D10A: 'Preparati antiacne topici',
  G01A: 'Antinfettivi e antisettici ginecologici',
  G03A: 'Contraccettivi ormonali sistemici',
  G03C: 'Estrogeni',
  G03D: 'Progestinici',
  G04B: 'Farmaci urologici',
  G04C: 'Farmaci per l’ipertrofia prostatica benigna',
  H02A: 'Corticosteroidi sistemici',
  H03A: 'Preparati tiroidei',
  H03B: 'Antitiroidei',
  J01A: 'Antibiotici tetracicline',
  J01C: 'Antibiotici penicilline',
  J01D: 'Antibiotici cefalosporine e altri beta-lattamici',
  J01E: 'Antibiotici sulfonamidi e trimetoprim',
  J01F: 'Antibiotici macrolidi e simili',
  J01G: 'Antibiotici aminoglicosidi',
  J01M: 'Antibiotici chinoloni',
  J01X: 'Altri antibiotici',
  J02A: 'Antimicotici per uso sistemico',
  J05A: 'Antivirali ad azione diretta',
  L04A: 'Immunosoppressori',
  M01A: 'Antinfiammatori non steroidei (FANS)',
  M01C: 'Antireumatici specifici',
  M02A: 'Prodotti topici per dolori articolari e muscolari',
  M03B: 'Miorilassanti ad azione centrale',
  M04A: 'Antigottosi',
  M05B: 'Farmaci per le malattie delle ossa',
  N01A: 'Anestetici generali',
  N01B: 'Anestetici locali',
  N02A: 'Analgesici oppioidi',
  N02B: 'Analgesici e antipiretici',
  N02C: 'Preparati antiemicrania',
  N03A: 'Antiepilettici',
  N04A: 'Anticolinergici antiparkinsoniani',
  N04B: 'Dopaminergici antiparkinsoniani',
  N05A: 'Antipsicotici',
  N05B: 'Ansiolitici',
  N05C: 'Ipnotici e sedativi',
  N06A: 'Antidepressivi',
  N06B: 'Psicostimolanti e nootropi',
  N06D: 'Farmaci contro la demenza',
  N07B: 'Farmaci per le dipendenze',
  N07C: 'Antivertiginosi',
  P02C: 'Antielmintici',
  P03A: 'Ectoparassiticidi',
  R01A: 'Decongestionanti e altri preparati nasali topici',
  R01B: 'Decongestionanti nasali sistemici',
  R02A: 'Preparati per la gola',
  R03A: 'Adrenergici per inalazione (asma e BPCO)',
  R03B: 'Altri farmaci per malattie ostruttive, inalatori',
  R03C: 'Adrenergici sistemici (asma e BPCO)',
  R03D: 'Altri farmaci sistemici per malattie ostruttive',
  R05C: 'Espettoranti e mucolitici',
  R05D: 'Sedativi della tosse',
  R05F: 'Sedativi della tosse con espettoranti',
  R06A: 'Antistaminici per uso sistemico',
  S01A: 'Antinfettivi oftalmici',
  S01B: 'Antinfiammatori oftalmici',
  S01C: 'Antinfiammatori e antinfettivi oftalmici',
  S01E: 'Antiglaucoma e miotici',
  S01F: 'Midriatici e cicloplegici',
  S01G: 'Decongestionanti e antiallergici oftalmici',
  S01H: 'Anestetici locali oftalmici',
  S01X: 'Altri oftalmologici',
  S02A: 'Antinfettivi otologici',
  S02B: 'Corticosteroidi otologici',
  S02C: 'Corticosteroidi e antinfettivi otologici',
  S02D: 'Altri otologici',
};

/**
 * Classe terapeutica italiana dal codice ATC (es. "N02BE01" →
 * "Analgesici e antipiretici"). Usa il livello più specifico presente
 * in tabella (3, poi 2, poi 1). undefined se il codice è assente o
 * non riconosciuto.
 */
export function atcTherapeuticClass(codiceAtc?: string | null): string | undefined {
  if (!codiceAtc) return undefined;
  const code = codiceAtc.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]/.test(code)) return undefined;
  return (
    ATC_LEVEL_3[code.slice(0, 4)] ??
    ATC_LEVEL_2[code.slice(0, 3)] ??
    ATC_LEVEL_1[code.slice(0, 1)]
  );
}

/**
 * URL foglietto illustrativo sicuro da aprire: solo HTTPS su domini
 * AIFA (aifa.gov.it / agenziafarmaco.gov.it e sottodomini). Qualsiasi
 * altro valore dal catalogo viene scartato.
 */
export function safeLeafletUrl(linkFi?: string | null): string | undefined {
  if (!linkFi) return undefined;
  try {
    const url = new URL(linkFi.trim());
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    const allowed =
      host === 'aifa.gov.it' || host.endsWith('.aifa.gov.it') ||
      host === 'agenziafarmaco.gov.it' || host.endsWith('.agenziafarmaco.gov.it') ||
      host === 'ema.europa.eu' || host.endsWith('.ema.europa.eu') ||
      host === 'fda.gov' || host.endsWith('.fda.gov') ||
      host === 'dailymed.nlm.nih.gov';
    return allowed ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
