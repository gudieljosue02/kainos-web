/*
 * Copy for the Kainos Medical site, in English and Spanish.
 * Every figure comes from the official content; nothing here is invented.
 * House rules for visible text: no em or en dashes as connectors, no middle
 * dots, no slashes in figures or sources, no bullet lists.
 */
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const dict = {
  en: {
    meta: {
      skip: "Skip to content",
    },
    nav: {
      problem: "The problem",
      alethia: "Alethia",
      capabilities: "Capabilities",
      market: "Market",
      contact: "Contact",
      cta: "For investors",
      langLabel: "Language",
      home: "Kainos Medical, home",
    },

    hero: {
      label: "Kainos Medical",
      ayer: {
        eyebrow: "Yesterday",
        statement: "There are more than half a million ultrasound machines like this one in hospitals around the world.",
        lede: "The image was always there. But in most emergency rooms, the doctor who sees the patient first is not a radiologist.",
        source: "WFUMB and WHO",
        cue: "Scroll and watch it come back to life",
      },
      hoy: {
        eyebrow: "Today",
        title: "The old ultrasound, reborn with AI.",
        lede: "Alethia connects to the ultrasound the hospital already owns and puts a specialist-level reading next to the doctor in under 100 milliseconds.",
        primary: "Request investor deck",
        secondary: "How it works",
      },
      description:
        "Animation: the camera pulls back from an older cart ultrasound in an exam room. A ribbon of blue particles leaves its screen and part of it draws a tablet, which comes into focus with Kainos AI activated: an automatic fetal head measurement, head circumference 28.4 cm and biparietal diameter 7.3 cm.",
    },

    problem: {
      eyebrow: "The problem",
      title: "The right doctor is rarely the first doctor.",
      body: "In emergency rooms and rural clinics across the world, the doctor on call is often a generalist, not a radiologist or sonographer. The equipment exists. The expertise does not.",
      stats: [
        { pre: "", value: "66", unit: "%", label: "Two in three people in the world live without real access to medical imaging.", source: "WHO" },
        { pre: "", value: "1.9", unit: "M", label: "Babies are stillborn every year, most from conditions an ultrasound could have detected in time.", source: "WHO and The Lancet" },
        { pre: "up to", value: "40", unit: "%", label: "Of trauma deaths are caused by hemorrhage no one managed to control in time.", source: "NIH" },
        { pre: "", value: "94", unit: "%", label: "Specialist-level accuracy already reached by AI reading medical images.", source: "Lancet Digital Health, 2021" },
      ],
      footnote:
        "Sources: WHO Maternal Mortality Fact Sheet (2023); Trends in Maternal Mortality 2000 to 2023 (WHO, UNFPA, UNICEF and World Bank); NIH StatPearls on hemorrhage control; Stengel and colleagues on FAST exam performance.",
    },

    alethia: {
      eyebrow: "Alethia",
      title: "Same machine. Different eyes.",
      body: "Alethia Kit sits between the ultrasound the hospital already owns and the clinician. A capture device reads its video output, a tablet running Alethia interprets it, and the annotated image comes back live, on screen, as the probe moves.",
      steps: [
        { n: "01", title: "Plug into what you have", body: "The capture module takes the VGA, DVI or composite output of virtually any ultrasound. No firmware integration and no manufacturer lock-in." },
        { n: "02", title: "Alethia reads the signal", body: "The model runs on the device itself, in under 100 milliseconds per frame. No cloud latency, and no patient data leaves the tablet." },
        { n: "03", title: "The clinician sees structure", body: "Organs, pathology, fetal measurements and free fluid appear live over the scan, each with a confidence indicator." },
      ],
      eco: {
        label: "Simulated B-mode ultrasound frame, FAST view of the right upper quadrant, with the free fluid detection traced by Alethia in cyan. Tap the image to grab the next frame.",
        caption: "Alethia live, under 100 ms",
        figcaption: "Read on the device, nothing leaves it",
        chrome: { sim: "SIMULATION", freq: "3.5 MHZ", gain: "GAIN 62 DB", depth: "DEPTH 14 CM", frozen: "FROZEN", fluid: "FREE FLUID", liver: "LIVER" },
      },
      kitTitle: "One box. Everything the hospital needs.",
      kit: [
        { k: "Tablet", body: "A rugged, medical-grade Windows tablet with battery backup and Alethia preinstalled. iOS, Android and macOS are coming." },
        { k: "Capture", body: "Reads the output of virtually any ultrasound built since 1995, at 60 frames per second, on common USB hardware." },
        { k: "Model", body: "A fine-tuned medical vision model with over-the-air updates. It fits the clinician's workflow and never replaces it." },
      ],
    },

    capabilities: {
      eyebrow: "Capabilities",
      title: "What Alethia sees.",
      body: "Trained and fine-tuned for the anatomies that matter in emergency and primary care: a focused model for what the doctor on call needs to read.",
      groups: [
        { label: "Abdominal", title: "Abdominal organs", tags: ["Liver echogenicity", "Kidney morphology", "Bladder volume", "Hydronephrosis", "Free fluid in Morison's pouch"] },
        { label: "Obstetrics", title: "Fetal development", tags: ["Gestational age", "BPD, HC, AC and FL biometry", "Heart rate", "Growth curves", "Presentation"] },
        { label: "Emergency", title: "FAST and pathology", tags: ["Pericardial window", "Perihepatic and perisplenic windows", "Pelvic free fluid", "Pathology flags", "Specialist referral alerts"] },
      ],
    },

    impact: {
      eyebrow: "Impact",
      title: "The Mobileye model, for medicine.",
      quote: "Mobileye did not replace the car. It added AI vision to the one you already owned. Alethia does the same with the ultrasound machines hospitals have already paid for: no new equipment, no capital budget, just a smarter machine.",
      stats: [
        { value: "30", unit: "x", label: "Cheaper than a new AI-enabled ultrasound system. The same intelligence for a fraction of the capital.", source: "GE Healthcare and Siemens Healthineers" },
        { value: "500", unit: "K+", label: "Legacy ultrasound machines worldwide eligible for Alethia. The hardware is already there.", source: "WFUMB and WHO" },
        { value: "10", unit: "M", label: "Health workers the world will be short of by 2030. AI assistance is becoming structural.", source: "WHO, 2023" },
      ],
    },

    market: {
      eyebrow: "Market",
      title: "At the edge of a generational market.",
      body: "Point-of-care ultrasound and AI-enabled imaging are converging. Alethia Kit ships with both.",
      stats: [
        { pre: "USD", value: "22.6", unit: "B", label: "AI in ultrasound imaging market by 2034, growing 26.6% a year.", source: "Fortune Business Insights" },
        { pre: "USD", value: "10.7", unit: "B", label: "Global ultrasound market by 2030, growing about 5.4% a year.", source: "Grand View Research" },
        { pre: "", value: "37", unit: "%", label: "Annual growth of the AI in healthcare market through 2030.", source: "Grand View Research" },
      ],
      compare: {
        aKey: "New AI-enabled ultrasound",
        aValue: "About 30x",
        aNote: "The capital of replacing the whole machine to get an assisted reading.",
        bKey: "Alethia Kit",
        bValue: "USD 4,500",
        bNote: "Plus USD 199 a month of software, on the machine already in the room.",
        source: "GE Healthcare and Siemens Healthineers",
      },
      whyTitle: "Why now",
      why: [
        "Legacy ultrasound is everywhere, and the installed base is already paid for.",
        "The diagnostic gap is widening faster than new sonographers can be trained.",
        "On-device medical AI is finally fast and affordable enough for standard tablets.",
        "Regulatory frameworks for AI-assisted diagnostic devices are maturing.",
      ],
    },

    model: {
      eyebrow: "Business model",
      title: "Six paths to market.",
      body: "Alethia reaches every buyer through a different door, from radiologists who validate the model to governments that deploy it at scale.",
      segments: [
        { label: "Validation", title: "Global radiologist network", body: "More than 50 radiologists receive Alethia free for life in exchange for validated cases. They sharpen the model; we build the evidence." },
        { label: "Core revenue", title: "Community clinics and hospitals", body: "USD 4,500 for the kit plus USD 199 a month of software. Clinics too small for a new AI ultrasound and too busy to go without one." },
        { label: "Education", title: "Medical schools and teaching hospitals", body: "Alethia guides students through probe placement and reading protocols step by step. Institutional licenses, billed yearly." },
        { label: "Government", title: "Ministries of health", body: "Bulk deployment in underserved regions. One procurement covers hundreds of clinics with no radiologist on staff." },
        { label: "Premium", title: "Oil platforms, military and disaster relief", body: "Remote settings with no imaging infrastructure and buyers who pay for reliability." },
        { label: "Platform", title: "Integrated teleradiology", body: "Uncertain cases route to a remote radiologist. Alethia earns per read, and every kit becomes a referral node." },
      ],
    },

    contact: {
      eyebrow: "Contact",
      title: "Talk to Kainos Medical.",
      body: "Investors, health systems and clinical partners: tell us who you are. We reply to every serious inquiry within 72 hours. Deck available under mutual NDA.",
      back: "Back to top",
      fields: { name: "Name", role: "Role", email: "Email", message: "Message" },
      placeholders: { name: "Your name", email: "name@fund.com", message: "What would you like to explore with Alethia" },
      roles: { investor: "Investor", clinician: "Clinician", partner: "Partner or health system", other: "Other" },
      submit: "Send message",
      submitting: "Sending",
      success: "Thank you. We will be in touch shortly.",
      errorRequired: "This field is required.",
      errorEmail: "Please enter a valid email.",
      replyNote: "We reply within 72 hours.",
    },

    footer: {
      tagline: "Bridging legacy imaging with intelligent diagnosis.",
      cta: "Request investor deck",
      disclaimer:
        "Alethia is a clinical decision-support system under development. Not yet cleared by any regulatory authority. Not for diagnostic use outside controlled pilot programs.",
      rights: "Kainos Medical. All rights reserved.",
      madeIn: "Designed and engineered in Latin America",
    },
  },

  es: {
    meta: {
      skip: "Saltar al contenido",
    },
    nav: {
      problem: "El problema",
      alethia: "Alethia",
      capabilities: "Capacidades",
      market: "Mercado",
      contact: "Contacto",
      cta: "Para inversores",
      langLabel: "Idioma",
      home: "Kainos Medical, inicio",
    },

    hero: {
      label: "Kainos Medical",
      ayer: {
        eyebrow: "Ayer",
        statement: "Hay más de medio millón de ultrasonidos como este en hospitales de todo el mundo.",
        lede: "La imagen siempre estuvo ahí. Pero en la mayoría de las salas de urgencias, quien recibe al paciente no es radiólogo.",
        source: "WFUMB y OMS",
        cue: "Desliza y mira cómo renace",
      },
      hoy: {
        eyebrow: "Hoy",
        title: "El ultrasonido renace con la inteligencia artificial.",
        lede: "Alethia se conecta al ultrasonido que el hospital ya tiene y pone una lectura de nivel especialista junto al médico en menos de 100 milisegundos.",
        primary: "Solicitar deck para inversores",
        secondary: "Cómo funciona",
      },
      description:
        "Animación: la cámara se aleja de un ultrasonido de carro de otra época en una sala de exploración. Una onda de partículas azules sale de su pantalla y parte de ella dibuja una tableta, que entra en foco con la IA de Kainos activada: una medición automática de la cabeza fetal, circunferencia cefálica de 28.4 cm y diámetro biparietal de 7.3 cm.",
    },

    problem: {
      eyebrow: "El problema",
      title: "El médico correcto rara vez está en la sala.",
      body: "En una sala de urgencias rural, quien enciende el ultrasonido casi nunca es radiólogo. Es el médico de turno, con un paciente delante y pocos minutos para decidir. El equipo suele estar ahí; los ojos entrenados para leerlo, no siempre.",
      stats: [
        { pre: "", value: "66", unit: "%", label: "Dos de cada tres personas en el mundo viven sin acceso real a la imagenología médica.", source: "OMS" },
        { pre: "", value: "1.9", unit: "M", label: "Bebés nacen sin vida cada año, la mayoría por condiciones que un ultrasonido a tiempo habría detectado.", source: "OMS y The Lancet" },
        { pre: "hasta", value: "40", unit: "%", label: "De las muertes por trauma se deben a hemorragias que nadie logró controlar a tiempo.", source: "NIH" },
        { pre: "", value: "94", unit: "%", label: "De precisión alcanza ya la IA al leer imágenes médicas, un desempeño comparable al de especialistas.", source: "Lancet Digital Health, 2021" },
      ],
      footnote:
        "Fuentes: WHO Maternal Mortality Fact Sheet (2023); Trends in Maternal Mortality 2000 a 2023 (WHO, UNFPA, UNICEF y World Bank); NIH StatPearls sobre control de hemorragias; Stengel y colaboradores sobre el desempeño del examen FAST.",
    },

    alethia: {
      eyebrow: "Alethia",
      title: "La misma máquina. Potenciada con la IA.",
      body: "Alethia Kit se conecta al ultrasonido que el hospital ya tiene. Una capturadora lee su salida de video, una tableta con Alethia la interpreta y la imagen anotada vuelve en vivo, en pantalla, mientras el médico explora.",
      steps: [
        { n: "01", title: "Conéctalo a lo que ya tienes", body: "El módulo toma la salida VGA, DVI o compuesta de prácticamente cualquier ultrasonido. Sin integración de firmware y sin depender del fabricante." },
        { n: "02", title: "Alethia lee la señal", body: "El modelo corre en el propio dispositivo, en menos de 100 milisegundos por imagen. Sin latencia de nube, y ningún dato del paciente sale de la tableta." },
        { n: "03", title: "El clínico ve estructura", body: "Órganos, patologías, mediciones fetales y líquido libre aparecen en vivo sobre la imagen, cada uno con su indicador de confianza." },
      ],
      eco: {
        label: "Simulación de un cuadro de ultrasonido en modo B, vista FAST del cuadrante superior derecho, con la detección de líquido libre trazada por Alethia en cian. Toca la imagen para capturar el siguiente cuadro.",
        caption: "Alethia en vivo, menos de 100 ms",
        figcaption: "Señal leída sin salir del dispositivo",
        chrome: { sim: "SIMULACION", freq: "3.5 MHZ", gain: "GAN 62 DB", depth: "PROF 14 CM", frozen: "CONGELADO", fluid: "LIQUIDO LIBRE", liver: "HIGADO" },
      },
      kitTitle: "Una caja. Todo lo que el hospital necesita.",
      kit: [
        { k: "Tableta", body: "Tableta Windows ruggedizada de grado médico, con respaldo de batería y Alethia preinstalada. Próximamente iOS, Android y macOS." },
        { k: "Captura", body: "Lee la salida de prácticamente cualquier ultrasonido fabricado desde 1995, a 60 cuadros por segundo, con hardware USB común." },
        { k: "Modelo", body: "Modelo de visión médica ajustado, con actualizaciones remotas. Se integra al flujo del clínico, nunca lo reemplaza." },
      ],
    },

    capabilities: {
      eyebrow: "Capacidades",
      title: "Lo que Alethia ve.",
      body: "Entrenada y ajustada sobre las anatomías que importan en urgencias y atención primaria: un modelo enfocado en lo que el médico de turno necesita leer.",
      groups: [
        { label: "Abdominal", title: "Órganos abdominales", tags: ["Ecogenicidad hepática", "Morfología renal", "Volumen vesical", "Hidronefrosis", "Líquido libre en el receso de Morison"] },
        { label: "Obstetricia", title: "Desarrollo fetal", tags: ["Edad gestacional", "Biometría DBP, CC, CA y LF", "Frecuencia cardíaca", "Curvas de crecimiento", "Presentación"] },
        { label: "Emergencia", title: "FAST y patología", tags: ["Ventana pericárdica", "Ventanas perihepática y periesplénica", "Líquido libre pélvico", "Alertas de patología", "Aviso a especialista"] },
      ],
    },

    impact: {
      eyebrow: "Impacto",
      title: "El modelo Mobileye, para la medicina.",
      quote: "Mobileye no reemplazó el vehículo. Le añadió visión de IA al que ya tenías. Alethia hace lo mismo con los ultrasonidos que los hospitales ya pagaron: sin equipo nuevo, sin presupuesto de capital, solo una máquina más inteligente.",
      stats: [
        { value: "30", unit: "x", label: "Más económico que un ultrasonido nuevo con IA. La misma inteligencia por una fracción del capital.", source: "GE Healthcare y Siemens Healthineers" },
        { value: "500", unit: "K+", label: "Ultrasonidos legacy en el mundo listos para Alethia. El hardware ya está ahí.", source: "WFUMB y OMS" },
        { value: "10", unit: "M", label: "Trabajadores de salud que le faltarán al mundo hacia 2030. La asistencia de IA se vuelve estructural.", source: "OMS, 2023" },
      ],
    },

    market: {
      eyebrow: "Mercado",
      title: "En el umbral de un mercado generacional.",
      body: "El ultrasonido en el punto de atención y la imagenología con IA están convergiendo. Alethia Kit llega con ambos.",
      stats: [
        { pre: "USD", value: "22.6", unit: "B", label: "Mercado de IA en ultrasonido hacia 2034, con un crecimiento anual del 26.6%.", source: "Fortune Business Insights" },
        { pre: "USD", value: "10.7", unit: "B", label: "Mercado global de ultrasonido hacia 2030, con un crecimiento anual cercano al 5.4%.", source: "Grand View Research" },
        { pre: "", value: "37", unit: "%", label: "Crecimiento anual del mercado de IA en salud hasta 2030.", source: "Grand View Research" },
      ],
      compare: {
        aKey: "Ultrasonido nuevo con IA",
        aValue: "Unas 30x",
        aNote: "El capital de reemplazar el equipo completo para obtener la lectura asistida.",
        bKey: "Alethia Kit",
        bValue: "USD 4,500",
        bNote: "Más USD 199 al mes de software, sobre el equipo que ya está en la sala.",
        source: "GE Healthcare y Siemens Healthineers",
      },
      whyTitle: "Por qué ahora",
      why: [
        "El ultrasonido antiguo está en todas partes, y la base instalada ya está pagada.",
        "La brecha diagnóstica crece más rápido de lo que se forman sonografistas.",
        "La IA médica en el dispositivo por fin es lo bastante rápida y barata para tabletas estándar.",
        "Los marcos regulatorios para dispositivos diagnósticos asistidos por IA están madurando.",
      ],
    },

    model: {
      eyebrow: "Modelo de negocio",
      title: "Seis vías al mercado.",
      body: "Alethia llega a cada comprador por una puerta distinta, desde los radiólogos que validan el modelo hasta los gobiernos que lo despliegan a escala.",
      segments: [
        { label: "Validación", title: "Red global de radiólogos", body: "Más de 50 radiólogos reciben Alethia gratis de por vida a cambio de casos validados. Ellos afinan el modelo; nosotros construimos la evidencia." },
        { label: "Ingreso principal", title: "Clínicas y hospitales comunitarios", body: "USD 4,500 por el kit más USD 199 al mes de software. Clínicas demasiado pequeñas para un ultrasonido nuevo con IA y demasiado ocupadas para prescindir de uno." },
        { label: "Educación", title: "Escuelas de medicina y hospitales escuela", body: "Alethia guía a los estudiantes en la colocación de la sonda y en los protocolos de lectura, paso a paso. Licencias institucionales anuales." },
        { label: "Gobierno", title: "Ministerios de salud", body: "Despliegue masivo en regiones sin cobertura. Un solo contrato cubre cientos de clínicas sin radiólogo disponible." },
        { label: "Premium", title: "Plataformas petroleras, militares y emergencias", body: "Entornos remotos sin infraestructura de imagen y compradores que pagan por confiabilidad." },
        { label: "Plataforma", title: "Telerradiología integrada", body: "Los casos inciertos pasan a un radiólogo remoto. Alethia cobra por lectura y cada kit se vuelve un nodo de referencia." },
      ],
    },

    contact: {
      eyebrow: "Contacto",
      title: "Habla con Kainos Medical.",
      body: "Inversores, sistemas de salud y socios clínicos: cuéntanos quién eres. Respondemos cada consulta seria en menos de 72 horas. Deck disponible bajo NDA mutuo.",
      back: "Volver al inicio",
      fields: { name: "Nombre", role: "Rol", email: "Correo", message: "Mensaje" },
      placeholders: { name: "Tu nombre", email: "nombre@fondo.com", message: "Qué te gustaría explorar con Alethia" },
      roles: { investor: "Inversor", clinician: "Clínico", partner: "Socio o sistema de salud", other: "Otro" },
      submit: "Enviar mensaje",
      submitting: "Enviando",
      success: "Gracias. Te contactaremos pronto.",
      errorRequired: "Este campo es obligatorio.",
      errorEmail: "Ingresa un correo válido.",
      replyNote: "Respondemos en menos de 72 horas.",
    },

    footer: {
      tagline: "Puente entre la imagenología antigua y el diagnóstico inteligente.",
      cta: "Solicitar deck para inversores",
      disclaimer:
        "Alethia es un sistema de apoyo a la decisión clínica en desarrollo. Aún no cuenta con autorización regulatoria. No apto para uso diagnóstico fuera de programas piloto controlados.",
      rights: "Kainos Medical. Todos los derechos reservados.",
      madeIn: "Diseñado y desarrollado en América Latina",
    },
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Dict = Widen<(typeof dict)["en"]>;

/* Both languages must keep the same shape. */
void (dict.es satisfies Dict);
