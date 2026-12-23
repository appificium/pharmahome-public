// Classe terapeutica dal codice ATC (Anatomical Therapeutic Chemical),
// classificazione OMS / WHO Collaborating Centre for Drug Statistics
// Methodology (https://www.whocc.no/atc_ddd_index/). Nomi italiani dei
// gruppi come usati da AIFA, nomi inglesi ufficiali OMS (con brevi
// glosse esplicative dove l'italiano le ha) e traduzione russa secondo
// la terminologia ATC russa. Tabella statica livelli 1-2 completi e
// livello 3 per i sottogruppi più comuni in ambito domestico: serve a
// precompilare "a cosa serve" nel form, sempre modificabile dall'utente.
// Non è un'indicazione terapeutica ufficiale: per quella vale il
// foglietto illustrativo.

export type AtcLanguage = 'it' | 'en' | 'ru';

// Ogni voce deve avere tutte e tre le lingue: il tipo lo impone.
type LocalizedName = Record<AtcLanguage, string>;

const ATC_LEVEL_1: Record<string, LocalizedName> = {
  A: { it: 'Apparato gastrointestinale e metabolismo', en: 'Alimentary tract and metabolism', ru: 'Пищеварительный тракт и обмен веществ' },
  B: { it: 'Sangue e organi emopoietici', en: 'Blood and blood forming organs', ru: 'Кровь и кроветворные органы' },
  C: { it: 'Sistema cardiovascolare', en: 'Cardiovascular system', ru: 'Сердечно-сосудистая система' },
  D: { it: 'Dermatologici', en: 'Dermatologicals', ru: 'Дерматологические препараты' },
  G: { it: 'Sistema genito-urinario e ormoni sessuali', en: 'Genito urinary system and sex hormones', ru: 'Мочеполовая система и половые гормоны' },
  H: { it: 'Preparati ormonali sistemici', en: 'Systemic hormonal preparations, excl. sex hormones and insulins', ru: 'Гормональные препараты системного действия, исключая половые гормоны и инсулины' },
  J: { it: 'Antimicrobici per uso sistemico', en: 'Antiinfectives for systemic use', ru: 'Противомикробные препараты системного действия' },
  L: { it: 'Antineoplastici e immunomodulatori', en: 'Antineoplastic and immunomodulating agents', ru: 'Противоопухолевые препараты и иммуномодуляторы' },
  M: { it: 'Sistema muscolo-scheletrico', en: 'Musculo-skeletal system', ru: 'Костно-мышечная система' },
  N: { it: 'Sistema nervoso', en: 'Nervous system', ru: 'Нервная система' },
  P: { it: 'Antiparassitari, insetticidi e repellenti', en: 'Antiparasitic products, insecticides and repellents', ru: 'Противопаразитарные препараты, инсектициды и репелленты' },
  R: { it: 'Sistema respiratorio', en: 'Respiratory system', ru: 'Дыхательная система' },
  S: { it: 'Organi di senso', en: 'Sensory organs', ru: 'Органы чувств' },
  V: { it: 'Vari', en: 'Various', ru: 'Прочие препараты' },
};

const ATC_LEVEL_2: Record<string, LocalizedName> = {
  A01: { it: 'Preparati stomatologici', en: 'Stomatological preparations', ru: 'Стоматологические препараты' },
  A02: { it: 'Farmaci per disturbi da acidità gastrica', en: 'Drugs for acid related disorders', ru: 'Препараты для лечения заболеваний, связанных с нарушением кислотности' },
  A03: { it: 'Farmaci per disturbi gastrointestinali funzionali', en: 'Drugs for functional gastrointestinal disorders', ru: 'Препараты для лечения функциональных расстройств желудочно-кишечного тракта' },
  A04: { it: 'Antiemetici e antinausea', en: 'Antiemetics and antinauseants', ru: 'Противорвотные препараты' },
  A05: { it: 'Terapia biliare ed epatica', en: 'Bile and liver therapy', ru: 'Препараты для лечения заболеваний печени и желчевыводящих путей' },
  A06: { it: 'Lassativi', en: 'Drugs for constipation', ru: 'Слабительные препараты' },
  A07: { it: 'Antidiarroici e antinfiammatori intestinali', en: 'Antidiarrheals, intestinal antiinflammatory/antiinfective agents', ru: 'Противодиарейные, кишечные противовоспалительные и противомикробные препараты' },
  A08: { it: 'Preparati contro l’obesità', en: 'Antiobesity preparations, excl. diet products', ru: 'Препараты для лечения ожирения' },
  A09: { it: 'Digestivi, inclusi gli enzimi', en: 'Digestives, incl. enzymes', ru: 'Препараты, способствующие пищеварению, включая ферменты' },
  A10: { it: 'Farmaci per il diabete', en: 'Drugs used in diabetes', ru: 'Препараты для лечения сахарного диабета' },
  A11: { it: 'Vitamine', en: 'Vitamins', ru: 'Витамины' },
  A12: { it: 'Integratori minerali', en: 'Mineral supplements', ru: 'Минеральные добавки' },
  A13: { it: 'Tonici', en: 'Tonics', ru: 'Тонизирующие препараты' },
  A14: { it: 'Agenti anabolizzanti sistemici', en: 'Anabolic agents for systemic use', ru: 'Анаболические препараты системного действия' },
  A15: { it: 'Stimolanti dell’appetito', en: 'Appetite stimulants', ru: 'Стимуляторы аппетита' },
  A16: { it: 'Altri farmaci dell’apparato gastrointestinale e del metabolismo', en: 'Other alimentary tract and metabolism products', ru: 'Прочие препараты для лечения заболеваний желудочно-кишечного тракта и нарушений обмена веществ' },
  B01: { it: 'Antitrombotici', en: 'Antithrombotic agents', ru: 'Антитромботические средства' },
  B02: { it: 'Antiemorragici', en: 'Antihemorrhagics', ru: 'Гемостатические средства' },
  B03: { it: 'Preparati antianemici', en: 'Antianemic preparations', ru: 'Антианемические препараты' },
  B05: { it: 'Sostituti del sangue e soluzioni perfusionali', en: 'Blood substitutes and perfusion solutions', ru: 'Кровезаменители и перфузионные растворы' },
  B06: { it: 'Altri agenti ematologici', en: 'Other hematological agents', ru: 'Прочие гематологические препараты' },
  C01: { it: 'Terapia cardiaca', en: 'Cardiac therapy', ru: 'Препараты для лечения заболеваний сердца' },
  C02: { it: 'Antiipertensivi', en: 'Antihypertensives', ru: 'Антигипертензивные препараты' },
  C03: { it: 'Diuretici', en: 'Diuretics', ru: 'Диуретики' },
  C04: { it: 'Vasodilatatori periferici', en: 'Peripheral vasodilators', ru: 'Периферические вазодилататоры' },
  C05: { it: 'Vasoprotettori', en: 'Vasoprotectives', ru: 'Ангиопротекторы' },
  C07: { it: 'Betabloccanti', en: 'Beta blocking agents', ru: 'Бета-адреноблокаторы' },
  C08: { it: 'Calcioantagonisti', en: 'Calcium channel blockers', ru: 'Блокаторы кальциевых каналов' },
  C09: { it: 'Farmaci attivi sul sistema renina-angiotensina', en: 'Agents acting on the renin-angiotensin system', ru: 'Препараты, влияющие на ренин-ангиотензиновую систему' },
  C10: { it: 'Farmaci ipolipemizzanti', en: 'Lipid modifying agents', ru: 'Гиполипидемические препараты' },
  D01: { it: 'Antimicotici per uso dermatologico', en: 'Antifungals for dermatological use', ru: 'Противогрибковые препараты для лечения заболеваний кожи' },
  D02: { it: 'Emollienti e protettivi', en: 'Emollients and protectives', ru: 'Смягчающие и защитные средства' },
  D03: { it: 'Preparati per il trattamento di ferite e ulcere', en: 'Preparations for treatment of wounds and ulcers', ru: 'Препараты для лечения ран и язв' },
  D04: { it: 'Antipruriginosi, inclusi antistaminici e anestetici locali', en: 'Antipruritics, incl. antihistamines, anesthetics, etc.', ru: 'Противозудные препараты, включая антигистаминные и местные анестетики' },
  D05: { it: 'Antipsoriasici', en: 'Antipsoriatics', ru: 'Противопсориазные препараты' },
  D06: { it: 'Antibiotici e chemioterapici per uso dermatologico', en: 'Antibiotics and chemotherapeutics for dermatological use', ru: 'Антибиотики и химиотерапевтические препараты для лечения заболеваний кожи' },
  D07: { it: 'Corticosteroidi dermatologici', en: 'Corticosteroids, dermatological preparations', ru: 'Кортикостероиды для лечения заболеваний кожи' },
  D08: { it: 'Antisettici e disinfettanti', en: 'Antiseptics and disinfectants', ru: 'Антисептики и дезинфицирующие средства' },
  D09: { it: 'Medicazioni', en: 'Medicated dressings', ru: 'Лечебные повязки' },
  D10: { it: 'Preparati antiacne', en: 'Anti-acne preparations', ru: 'Препараты для лечения акне' },
  D11: { it: 'Altri preparati dermatologici', en: 'Other dermatological preparations', ru: 'Прочие дерматологические препараты' },
  G01: { it: 'Antinfettivi e antisettici ginecologici', en: 'Gynecological antiinfectives and antiseptics', ru: 'Противомикробные препараты и антисептики для лечения гинекологических заболеваний' },
  G02: { it: 'Altri ginecologici', en: 'Other gynecologicals', ru: 'Прочие препараты для лечения гинекологических заболеваний' },
  G03: { it: 'Ormoni sessuali e modulatori del sistema genitale', en: 'Sex hormones and modulators of the genital system', ru: 'Половые гормоны и модуляторы половой системы' },
  G04: { it: 'Farmaci urologici', en: 'Urologicals', ru: 'Препараты для лечения урологических заболеваний' },
  H01: { it: 'Ormoni ipofisari e ipotalamici', en: 'Pituitary and hypothalamic hormones and analogues', ru: 'Гормоны гипофиза и гипоталамуса и их аналоги' },
  H02: { it: 'Corticosteroidi sistemici', en: 'Corticosteroids for systemic use', ru: 'Кортикостероиды системного действия' },
  H03: { it: 'Terapia tiroidea', en: 'Thyroid therapy', ru: 'Препараты для лечения заболеваний щитовидной железы' },
  H04: { it: 'Ormoni pancreatici', en: 'Pancreatic hormones', ru: 'Гормоны поджелудочной железы' },
  H05: { it: 'Farmaci per l’omeostasi del calcio', en: 'Calcium homeostasis', ru: 'Препараты, регулирующие обмен кальция' },
  J01: { it: 'Antibatterici per uso sistemico (antibiotici)', en: 'Antibacterials for systemic use (antibiotics)', ru: 'Антибактериальные препараты системного действия (антибиотики)' },
  J02: { it: 'Antimicotici per uso sistemico', en: 'Antimycotics for systemic use', ru: 'Противогрибковые препараты системного действия' },
  J04: { it: 'Antimicobatterici', en: 'Antimycobacterials', ru: 'Препараты, активные в отношении микобактерий' },
  J05: { it: 'Antivirali per uso sistemico', en: 'Antivirals for systemic use', ru: 'Противовирусные препараты системного действия' },
  J06: { it: 'Sieri immuni e immunoglobuline', en: 'Immune sera and immunoglobulins', ru: 'Иммунные сыворотки и иммуноглобулины' },
  J07: { it: 'Vaccini', en: 'Vaccines', ru: 'Вакцины' },
  L01: { it: 'Antineoplastici', en: 'Antineoplastic agents', ru: 'Противоопухолевые препараты' },
  L02: { it: 'Terapia endocrina antitumorale', en: 'Endocrine therapy', ru: 'Противоопухолевые гормональные препараты' },
  L03: { it: 'Immunostimolanti', en: 'Immunostimulants', ru: 'Иммуностимуляторы' },
  L04: { it: 'Immunosoppressori', en: 'Immunosuppressants', ru: 'Иммунодепрессанты' },
  M01: { it: 'Antinfiammatori e antireumatici', en: 'Antiinflammatory and antirheumatic products', ru: 'Противовоспалительные и противоревматические препараты' },
  M02: { it: 'Prodotti topici per dolori articolari e muscolari', en: 'Topical products for joint and muscular pain', ru: 'Препараты для местного применения при суставной и мышечной боли' },
  M03: { it: 'Miorilassanti', en: 'Muscle relaxants', ru: 'Миорелаксанты' },
  M04: { it: 'Antigottosi', en: 'Antigout preparations', ru: 'Противоподагрические препараты' },
  M05: { it: 'Farmaci per le malattie delle ossa', en: 'Drugs for treatment of bone diseases', ru: 'Препараты для лечения заболеваний костей' },
  M09: { it: 'Altri farmaci del sistema muscolo-scheletrico', en: 'Other drugs for disorders of the musculo-skeletal system', ru: 'Прочие препараты для лечения заболеваний костно-мышечной системы' },
  N01: { it: 'Anestetici', en: 'Anesthetics', ru: 'Анестетики' },
  N02: { it: 'Analgesici', en: 'Analgesics', ru: 'Анальгетики' },
  N03: { it: 'Antiepilettici', en: 'Antiepileptics', ru: 'Противоэпилептические препараты' },
  N04: { it: 'Antiparkinsoniani', en: 'Anti-parkinson drugs', ru: 'Противопаркинсонические препараты' },
  N05: { it: 'Psicolettici', en: 'Psycholeptics', ru: 'Психолептики' },
  N06: { it: 'Psicoanalettici', en: 'Psychoanaleptics', ru: 'Психоаналептики' },
  N07: { it: 'Altri farmaci del sistema nervoso', en: 'Other nervous system drugs', ru: 'Прочие препараты для лечения заболеваний нервной системы' },
  P01: { it: 'Antiprotozoari', en: 'Antiprotozoals', ru: 'Противопротозойные препараты' },
  P02: { it: 'Antielmintici', en: 'Anthelmintics', ru: 'Антигельминтные препараты' },
  P03: { it: 'Ectoparassiticidi, inclusi scabicidi e insetticidi', en: 'Ectoparasiticides, incl. scabicides, insecticides and repellents', ru: 'Эктопаразитициды, включая противочесоточные, инсектицидные препараты и репелленты' },
  R01: { it: 'Preparati nasali', en: 'Nasal preparations', ru: 'Препараты для лечения заболеваний носа' },
  R02: { it: 'Preparati per la gola', en: 'Throat preparations', ru: 'Препараты для лечения заболеваний горла' },
  R03: { it: 'Farmaci per le malattie ostruttive delle vie respiratorie', en: 'Drugs for obstructive airway diseases', ru: 'Препараты для лечения обструктивных заболеваний дыхательных путей' },
  R05: { it: 'Preparati per tosse e raffreddore', en: 'Cough and cold preparations', ru: 'Противокашлевые препараты и средства от простуды' },
  R06: { it: 'Antistaminici per uso sistemico', en: 'Antihistamines for systemic use', ru: 'Антигистаминные препараты системного действия' },
  R07: { it: 'Altri preparati per il sistema respiratorio', en: 'Other respiratory system products', ru: 'Прочие препараты для лечения заболеваний дыхательной системы' },
  S01: { it: 'Oftalmologici', en: 'Ophthalmologicals', ru: 'Офтальмологические препараты' },
  S02: { it: 'Otologici', en: 'Otologicals', ru: 'Отологические препараты' },
  S03: { it: 'Preparati oftalmologici e otologici', en: 'Ophthalmological and otological preparations', ru: 'Офтальмологические и отологические препараты' },
  V01: { it: 'Allergeni', en: 'Allergens', ru: 'Аллергены' },
  V03: { it: 'Tutti gli altri prodotti terapeutici', en: 'All other therapeutic products', ru: 'Прочие терапевтические средства' },
  V04: { it: 'Diagnostici', en: 'Diagnostic agents', ru: 'Диагностические средства' },
  V06: { it: 'Nutrienti generali', en: 'General nutrients', ru: 'Питательные средства' },
  V07: { it: 'Altri prodotti non terapeutici', en: 'All other non-therapeutic products', ru: 'Прочие нетерапевтические средства' },
  V08: { it: 'Mezzi di contrasto', en: 'Contrast media', ru: 'Рентгеноконтрастные средства' },
  V09: { it: 'Radiofarmaci diagnostici', en: 'Diagnostic radiopharmaceuticals', ru: 'Диагностические радиофармацевтические препараты' },
  V10: { it: 'Radiofarmaci terapeutici', en: 'Therapeutic radiopharmaceuticals', ru: 'Терапевтические радиофармацевтические препараты' },
};

// Livello 3 (sottogruppo terapeutico/farmacologico) per le classi più
// frequenti nell'armadietto di casa; per le altre vale il livello 2.
const ATC_LEVEL_3: Record<string, LocalizedName> = {
  A02A: { it: 'Antiacidi', en: 'Antacids', ru: 'Антациды' },
  A02B: { it: 'Farmaci per ulcera peptica e reflusso gastroesofageo', en: 'Drugs for peptic ulcer and gastro-oesophageal reflux disease (GORD)', ru: 'Препараты для лечения язвенной болезни и гастроэзофагеальной рефлюксной болезни' },
  A03A: { it: 'Farmaci per disturbi gastrointestinali funzionali', en: 'Drugs for functional gastrointestinal disorders', ru: 'Препараты для лечения функциональных расстройств желудочно-кишечного тракта' },
  A03F: { it: 'Procinetici', en: 'Propulsives', ru: 'Стимуляторы моторики желудочно-кишечного тракта (прокинетики)' },
  A04A: { it: 'Antiemetici e antinausea', en: 'Antiemetics and antinauseants', ru: 'Противорвотные препараты' },
  A06A: { it: 'Lassativi', en: 'Drugs for constipation', ru: 'Слабительные препараты' },
  A07A: { it: 'Antinfettivi intestinali', en: 'Intestinal antiinfectives', ru: 'Кишечные противомикробные препараты' },
  A07D: { it: 'Antipropulsivi (antidiarroici)', en: 'Antipropulsives', ru: 'Препараты, угнетающие моторику кишечника (противодиарейные)' },
  A07E: { it: 'Antinfiammatori intestinali', en: 'Intestinal antiinflammatory agents', ru: 'Кишечные противовоспалительные препараты' },
  A07F: { it: 'Microrganismi antidiarroici', en: 'Antidiarrheal micro-organisms', ru: 'Противодиарейные микроорганизмы' },
  A07X: { it: 'Altri antidiarroici', en: 'Other antidiarrheals', ru: 'Прочие противодиарейные препараты' },
  A10A: { it: 'Insuline e analoghi', en: 'Insulins and analogues', ru: 'Инсулины и их аналоги' },
  A10B: { it: 'Ipoglicemizzanti orali e altri farmaci per il diabete', en: 'Blood glucose lowering drugs, excl. insulins', ru: 'Гипогликемические препараты, кроме инсулинов' },
  A11A: { it: 'Polivitaminici', en: 'Multivitamins, combinations', ru: 'Поливитамины' },
  A11C: { it: 'Vitamina A e D', en: 'Vitamin A and D, incl. combinations of the two', ru: 'Витамины A и D' },
  A11D: { it: 'Vitamina B1', en: 'Vitamin B1, plain and in combination with vitamin B6 and B12', ru: 'Витамин B1' },
  A11E: { it: 'Complesso vitaminico B', en: 'Vitamin B-complex, incl. combinations', ru: 'Витамины группы B' },
  A11G: { it: 'Vitamina C', en: 'Ascorbic acid (vitamin C), incl. combinations', ru: 'Витамин C (аскорбиновая кислота)' },
  A11H: { it: 'Altre vitamine', en: 'Other plain vitamin preparations', ru: 'Прочие витаминные препараты' },
  A12A: { it: 'Calcio', en: 'Calcium', ru: 'Препараты кальция' },
  A12B: { it: 'Potassio', en: 'Potassium', ru: 'Препараты калия' },
  A12C: { it: 'Altri integratori minerali', en: 'Other mineral supplements', ru: 'Прочие минеральные добавки' },
  B01A: { it: 'Antitrombotici', en: 'Antithrombotic agents', ru: 'Антитромботические средства' },
  B03A: { it: 'Preparati a base di ferro', en: 'Iron preparations', ru: 'Препараты железа' },
  B03B: { it: 'Vitamina B12 e acido folico', en: 'Vitamin B12 and folic acid', ru: 'Витамин B12 и фолиевая кислота' },
  C01A: { it: 'Glicosidi cardiaci', en: 'Cardiac glycosides', ru: 'Сердечные гликозиды' },
  C01B: { it: 'Antiaritmici', en: 'Antiarrhythmics, class I and III', ru: 'Антиаритмические препараты' },
  C01D: { it: 'Vasodilatatori usati nelle malattie cardiache', en: 'Vasodilators used in cardiac diseases', ru: 'Вазодилататоры для лечения заболеваний сердца' },
  C01E: { it: 'Altri preparati cardiaci', en: 'Other cardiac preparations', ru: 'Прочие препараты для лечения заболеваний сердца' },
  C03A: { it: 'Diuretici tiazidici', en: 'Low-ceiling diuretics, thiazides', ru: 'Тиазидные диуретики' },
  C03C: { it: 'Diuretici dell’ansa', en: 'High-ceiling diuretics', ru: 'Петлевые диуретики' },
  C03D: { it: 'Diuretici risparmiatori di potassio', en: 'Potassium-sparing agents', ru: 'Калийсберегающие диуретики' },
  C05A: { it: 'Antiemorroidali per uso topico', en: 'Antihemorrhoidals for topical use', ru: 'Антигеморроидальные препараты для местного применения' },
  C05B: { it: 'Terapia antivaricosa', en: 'Antivaricose therapy', ru: 'Препараты для лечения варикозного расширения вен' },
  C05C: { it: 'Capillaroprotettori', en: 'Capillary stabilising agents', ru: 'Капилляростабилизирующие средства' },
  C07A: { it: 'Betabloccanti', en: 'Beta blocking agents', ru: 'Бета-адреноблокаторы' },
  C08C: { it: 'Calcioantagonisti selettivi vascolari', en: 'Selective calcium channel blockers with mainly vascular effects', ru: 'Селективные блокаторы кальциевых каналов с преимущественным действием на сосуды' },
  C08D: { it: 'Calcioantagonisti selettivi cardiaci', en: 'Selective calcium channel blockers with direct cardiac effects', ru: 'Селективные блокаторы кальциевых каналов с прямым действием на сердце' },
  C09A: { it: 'ACE-inibitori', en: 'ACE inhibitors, plain', ru: 'Ингибиторы АПФ' },
  C09C: { it: 'Antagonisti dell’angiotensina II (sartani)', en: 'Angiotensin II receptor blockers (ARBs), plain', ru: 'Блокаторы рецепторов ангиотензина II (сартаны)' },
  C09D: { it: 'Antagonisti dell’angiotensina II in associazione', en: 'Angiotensin II receptor blockers (ARBs), combinations', ru: 'Блокаторы рецепторов ангиотензина II (сартаны) в комбинациях' },
  C10A: { it: 'Farmaci ipolipemizzanti', en: 'Lipid modifying agents, plain', ru: 'Гиполипидемические препараты' },
  C10B: { it: 'Farmaci ipolipemizzanti in associazione', en: 'Lipid modifying agents, combinations', ru: 'Гиполипидемические препараты в комбинациях' },
  D01A: { it: 'Antimicotici topici', en: 'Antifungals for topical use', ru: 'Противогрибковые препараты для местного применения' },
  D01B: { it: 'Antimicotici sistemici dermatologici', en: 'Antifungals for systemic use (dermatological)', ru: 'Противогрибковые препараты системного действия (дерматологические)' },
  D06A: { it: 'Antibiotici topici', en: 'Antibiotics for topical use', ru: 'Антибиотики для местного применения' },
  D07A: { it: 'Corticosteroidi topici', en: 'Corticosteroids, plain', ru: 'Кортикостероиды для местного применения' },
  D07B: { it: 'Corticosteroidi topici con antisettici', en: 'Corticosteroids, combinations with antiseptics', ru: 'Кортикостероиды в комбинации с антисептиками' },
  D07C: { it: 'Corticosteroidi topici con antibiotici', en: 'Corticosteroids, combinations with antibiotics', ru: 'Кортикостероиды в комбинации с антибиотиками' },
  D08A: { it: 'Antisettici e disinfettanti', en: 'Antiseptics and disinfectants', ru: 'Антисептики и дезинфицирующие средства' },
  D10A: { it: 'Preparati antiacne topici', en: 'Anti-acne preparations for topical use', ru: 'Препараты для местного лечения акне' },
  G01A: { it: 'Antinfettivi e antisettici ginecologici', en: 'Antiinfectives and antiseptics, excl. combinations with corticosteroids', ru: 'Противомикробные препараты и антисептики для лечения гинекологических заболеваний' },
  G03A: { it: 'Contraccettivi ormonali sistemici', en: 'Hormonal contraceptives for systemic use', ru: 'Гормональные контрацептивы системного действия' },
  G03C: { it: 'Estrogeni', en: 'Estrogens', ru: 'Эстрогены' },
  G03D: { it: 'Progestinici', en: 'Progestogens', ru: 'Гестагены' },
  G04B: { it: 'Farmaci urologici', en: 'Urologicals', ru: 'Препараты для лечения урологических заболеваний' },
  G04C: { it: 'Farmaci per l’ipertrofia prostatica benigna', en: 'Drugs used in benign prostatic hypertrophy', ru: 'Препараты для лечения доброкачественной гиперплазии предстательной железы' },
  H02A: { it: 'Corticosteroidi sistemici', en: 'Corticosteroids for systemic use, plain', ru: 'Кортикостероиды системного действия' },
  H03A: { it: 'Preparati tiroidei', en: 'Thyroid preparations', ru: 'Препараты гормонов щитовидной железы' },
  H03B: { it: 'Antitiroidei', en: 'Antithyroid preparations', ru: 'Антитиреоидные препараты' },
  J01A: { it: 'Antibiotici tetracicline', en: 'Tetracyclines', ru: 'Антибиотики-тетрациклины' },
  J01C: { it: 'Antibiotici penicilline', en: 'Beta-lactam antibacterials, penicillins', ru: 'Антибиотики-пенициллины' },
  J01D: { it: 'Antibiotici cefalosporine e altri beta-lattamici', en: 'Other beta-lactam antibacterials', ru: 'Цефалоспорины и другие бета-лактамные антибиотики' },
  J01E: { it: 'Antibiotici sulfonamidi e trimetoprim', en: 'Sulfonamides and trimethoprim', ru: 'Сульфаниламиды и триметоприм' },
  J01F: { it: 'Antibiotici macrolidi e simili', en: 'Macrolides, lincosamides and streptogramins', ru: 'Макролиды и родственные антибиотики' },
  J01G: { it: 'Antibiotici aminoglicosidi', en: 'Aminoglycoside antibacterials', ru: 'Антибиотики-аминогликозиды' },
  J01M: { it: 'Antibiotici chinoloni', en: 'Quinolone antibacterials', ru: 'Антибиотики-хинолоны' },
  J01X: { it: 'Altri antibiotici', en: 'Other antibacterials', ru: 'Прочие антибиотики' },
  J02A: { it: 'Antimicotici per uso sistemico', en: 'Antimycotics for systemic use', ru: 'Противогрибковые препараты системного действия' },
  J05A: { it: 'Antivirali ad azione diretta', en: 'Direct acting antivirals', ru: 'Противовирусные препараты прямого действия' },
  L04A: { it: 'Immunosoppressori', en: 'Immunosuppressants', ru: 'Иммунодепрессанты' },
  M01A: { it: 'Antinfiammatori non steroidei (FANS)', en: 'Antiinflammatory and antirheumatic products, non-steroids (NSAIDs)', ru: 'Нестероидные противовоспалительные препараты (НПВП)' },
  M01C: { it: 'Antireumatici specifici', en: 'Specific antirheumatic agents', ru: 'Специфические противоревматические препараты' },
  M02A: { it: 'Prodotti topici per dolori articolari e muscolari', en: 'Topical products for joint and muscular pain', ru: 'Препараты для местного применения при суставной и мышечной боли' },
  M03B: { it: 'Miorilassanti ad azione centrale', en: 'Muscle relaxants, centrally acting agents', ru: 'Миорелаксанты центрального действия' },
  M04A: { it: 'Antigottosi', en: 'Antigout preparations', ru: 'Противоподагрические препараты' },
  M05B: { it: 'Farmaci per le malattie delle ossa', en: 'Drugs affecting bone structure and mineralization', ru: 'Препараты, влияющие на структуру и минерализацию костной ткани' },
  N01A: { it: 'Anestetici generali', en: 'Anesthetics, general', ru: 'Общие анестетики' },
  N01B: { it: 'Anestetici locali', en: 'Anesthetics, local', ru: 'Местные анестетики' },
  N02A: { it: 'Analgesici oppioidi', en: 'Opioids', ru: 'Опиоидные анальгетики' },
  N02B: { it: 'Analgesici e antipiretici', en: 'Other analgesics and antipyretics', ru: 'Анальгетики и жаропонижающие препараты' },
  N02C: { it: 'Preparati antiemicrania', en: 'Antimigraine preparations', ru: 'Противомигренозные препараты' },
  N03A: { it: 'Antiepilettici', en: 'Antiepileptics', ru: 'Противоэпилептические препараты' },
  N04A: { it: 'Anticolinergici antiparkinsoniani', en: 'Anticholinergic agents', ru: 'Антихолинергические противопаркинсонические препараты' },
  N04B: { it: 'Dopaminergici antiparkinsoniani', en: 'Dopaminergic agents', ru: 'Дофаминергические противопаркинсонические препараты' },
  N05A: { it: 'Antipsicotici', en: 'Antipsychotics', ru: 'Антипсихотические препараты' },
  N05B: { it: 'Ansiolitici', en: 'Anxiolytics', ru: 'Анксиолитики' },
  N05C: { it: 'Ipnotici e sedativi', en: 'Hypnotics and sedatives', ru: 'Снотворные и седативные препараты' },
  N06A: { it: 'Antidepressivi', en: 'Antidepressants', ru: 'Антидепрессанты' },
  N06B: { it: 'Psicostimolanti e nootropi', en: 'Psychostimulants, agents used for ADHD and nootropics', ru: 'Психостимуляторы и ноотропные препараты' },
  N06D: { it: 'Farmaci contro la demenza', en: 'Anti-dementia drugs', ru: 'Препараты для лечения деменции' },
  N07B: { it: 'Farmaci per le dipendenze', en: 'Drugs used in addictive disorders', ru: 'Препараты для лечения зависимостей' },
  N07C: { it: 'Antivertiginosi', en: 'Antivertigo preparations', ru: 'Препараты для лечения головокружения' },
  P02C: { it: 'Antielmintici', en: 'Antinematodal agents', ru: 'Антигельминтные препараты' },
  P03A: { it: 'Ectoparassiticidi', en: 'Ectoparasiticides, incl. scabicides', ru: 'Эктопаразитициды, включая противочесоточные препараты' },
  R01A: { it: 'Decongestionanti e altri preparati nasali topici', en: 'Decongestants and other nasal preparations for topical use', ru: 'Противоотечные и другие назальные препараты для местного применения' },
  R01B: { it: 'Decongestionanti nasali sistemici', en: 'Nasal decongestants for systemic use', ru: 'Противоотечные назальные препараты системного действия' },
  R02A: { it: 'Preparati per la gola', en: 'Throat preparations', ru: 'Препараты для лечения заболеваний горла' },
  R03A: { it: 'Adrenergici per inalazione (asma e BPCO)', en: 'Adrenergics, inhalants (asthma and COPD)', ru: 'Адренергические препараты для ингаляций (астма и ХОБЛ)' },
  R03B: { it: 'Altri farmaci per malattie ostruttive, inalatori', en: 'Other drugs for obstructive airway diseases, inhalants', ru: 'Другие ингаляционные препараты для лечения обструктивных заболеваний дыхательных путей' },
  R03C: { it: 'Adrenergici sistemici (asma e BPCO)', en: 'Adrenergics for systemic use (asthma and COPD)', ru: 'Адренергические препараты системного действия (астма и ХОБЛ)' },
  R03D: { it: 'Altri farmaci sistemici per malattie ostruttive', en: 'Other systemic drugs for obstructive airway diseases', ru: 'Другие препараты системного действия для лечения обструктивных заболеваний дыхательных путей' },
  R05C: { it: 'Espettoranti e mucolitici', en: 'Expectorants, excl. combinations with cough suppressants', ru: 'Отхаркивающие препараты (муколитики)' },
  R05D: { it: 'Sedativi della tosse', en: 'Cough suppressants, excl. combinations with expectorants', ru: 'Противокашлевые препараты' },
  R05F: { it: 'Sedativi della tosse con espettoranti', en: 'Cough suppressants and expectorants, combinations', ru: 'Противокашлевые препараты в комбинации с отхаркивающими' },
  R06A: { it: 'Antistaminici per uso sistemico', en: 'Antihistamines for systemic use', ru: 'Антигистаминные препараты системного действия' },
  S01A: { it: 'Antinfettivi oftalmici', en: 'Antiinfectives (ophthalmic)', ru: 'Противомикробные офтальмологические препараты' },
  S01B: { it: 'Antinfiammatori oftalmici', en: 'Antiinflammatory agents (ophthalmic)', ru: 'Противовоспалительные офтальмологические препараты' },
  S01C: { it: 'Antinfiammatori e antinfettivi oftalmici', en: 'Antiinflammatory agents and antiinfectives in combination (ophthalmic)', ru: 'Противовоспалительные и противомикробные офтальмологические препараты' },
  S01E: { it: 'Antiglaucoma e miotici', en: 'Antiglaucoma preparations and miotics', ru: 'Противоглаукомные препараты и миотики' },
  S01F: { it: 'Midriatici e cicloplegici', en: 'Mydriatics and cycloplegics', ru: 'Мидриатики и циклоплегики' },
  S01G: { it: 'Decongestionanti e antiallergici oftalmici', en: 'Decongestants and antiallergics (ophthalmic)', ru: 'Противоотечные и противоаллергические офтальмологические препараты' },
  S01H: { it: 'Anestetici locali oftalmici', en: 'Local anesthetics (ophthalmic)', ru: 'Офтальмологические местные анестетики' },
  S01X: { it: 'Altri oftalmologici', en: 'Other ophthalmologicals', ru: 'Прочие офтальмологические препараты' },
  S02A: { it: 'Antinfettivi otologici', en: 'Antiinfectives (otic)', ru: 'Противомикробные отологические препараты' },
  S02B: { it: 'Corticosteroidi otologici', en: 'Corticosteroids (otic)', ru: 'Отологические кортикостероиды' },
  S02C: { it: 'Corticosteroidi e antinfettivi otologici', en: 'Corticosteroids and antiinfectives in combination (otic)', ru: 'Отологические кортикостероиды в комбинации с противомикробными препаратами' },
  S02D: { it: 'Altri otologici', en: 'Other otologicals', ru: 'Прочие отологические препараты' },
};

/**
 * Classe terapeutica dal codice ATC (es. "N02BE01" → "Other analgesics
 * and antipyretics"), nella lingua richiesta ('en' di default, come il
 * default dell'app). Usa il livello più specifico presente in tabella
 * (3, poi 2, poi 1). undefined se il codice è assente o non
 * riconosciuto. Valori di lingua con regione (es. 'it-IT' da i18next)
 * sono normalizzati alla lingua base; lingue non supportate → 'en'.
 */
export function atcTherapeuticClass(
  codiceAtc?: string | null,
  language: AtcLanguage = 'en',
): string | undefined {
  if (!codiceAtc) return undefined;
  const code = codiceAtc.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]/.test(code)) return undefined;
  const base = String(language).slice(0, 2).toLowerCase();
  const lang: AtcLanguage = base === 'it' || base === 'ru' ? base : 'en';
  const entry =
    ATC_LEVEL_3[code.slice(0, 4)] ??
    ATC_LEVEL_2[code.slice(0, 3)] ??
    ATC_LEVEL_1[code.slice(0, 1)];
  return entry?.[lang];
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
