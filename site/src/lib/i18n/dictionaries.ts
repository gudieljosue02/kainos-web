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
    nav: {
      skip: "Skip to content",
      label: "Main",
      problem: "The problem",
      alethia: "Alethia",
      market: "Market",
      cta: "For investors",
      langLabel: "Language",
    },
    hero: {
      then: {
        title: "More than half a million ultrasound machines like this one.",
        lede: "The image was always there. But in most emergency rooms, the doctor who sees the patient first is not a radiologist.",
      },
      now: {
        title: "The old ultrasound, reborn with AI.",
        lede: "Alethia connects to the machine the hospital already owns and helps the doctor read the image, live.",
        primary: "Request the deck",
        secondary: "How it works",
      },
      tablet: "Tablet with Alethia activated: automatic measurement of the fetal head",
      cue: "Scroll to see the change",
    },
    problem: {
      title: "The right doctor is rarely the first doctor.",
      lede: "In a rural emergency room, whoever turns on the ultrasound is almost never a radiologist. It is the doctor on call, with a patient waiting and only minutes to decide.",
      stats: [
        { pre: "", value: "66", unit: "%", label: "Of the people in the world live without real access to medical imaging.", source: "WHO" },
        { pre: "", value: "1.9", unit: "M", label: "Babies are stillborn every year.", source: "WHO and The Lancet" },
        { pre: "up to", value: "40", unit: "%", label: "Of trauma deaths are caused by hemorrhage no one managed to control in time.", source: "NIH" },
      ],
    },
    how: {
      title: "The same machine. Powered by AI.",
      screen: "Alethia screen with the annotated image",
      raw: "Original ultrasound image, without annotations",
      captions: ["Original ultrasound signal", "Alethia reading the signal", "Image annotated by Alethia"],
      steps: [
        { tag: "Step 1 of 3", title: "Plug into what you have", body: "The module takes the video output of virtually any ultrasound. No new machine and no dependence on the manufacturer." },
        { tag: "Step 2 of 3", title: "Alethia reads the signal", body: "The model runs on the tablet itself. No patient data leaves the device." },
        { tag: "Step 3 of 3", title: "The doctor sees the structure", body: "Organs, fetal measurements and free fluid appear over the image, each with a confidence indicator." },
      ],
    },
    sees: {
      title: "What Alethia sees.",
      lede: "A model focused on what the doctor on call needs to read.",
      cards: [
        { title: "Abdominal organs", body: "Liver, kidneys, bladder and free fluid in Morison's pouch." },
        { title: "Fetal development", body: "Gestational age, biometry, heart rate and growth curves." },
        { title: "Emergency", body: "FAST exam, pericardial window, pathology alerts and specialist referral." },
      ],
      note: "The outlines are illustrative. They are not clinical results from Alethia.",
    },
    statement:
      "Mobileye did not replace the car. It added vision to the one you already owned. Alethia does the same with the ultrasound machines hospitals have already paid for.",
    market: {
      title: "A market that already bought the hardware.",
      other: { key: "New ultrasound with AI", value: "About 30x", body: "Replacing the whole machine to get an assisted reading." },
      kit: { key: "Alethia Kit", value: "USD 4,500", body: "Plus USD 199 a month of software, on the machine already in the room." },
      source: "Compared with GE Healthcare and Siemens Healthineers",
      stats: [
        { pre: "", value: "500", unit: "K+", label: "Ultrasound machines worldwide ready for Alethia.", source: "WFUMB and WHO" },
        { pre: "USD", value: "22.6", unit: "B", label: "AI in ultrasound market by 2034, growing 26.6% a year.", source: "Fortune Business Insights" },
        { pre: "", value: "10", unit: "M", label: "Health workers the world will be short of by 2030.", source: "WHO, 2023" },
      ],
    },
    routes: {
      title: "Six paths to market.",
      items: [
        { tag: "Validation", title: "Global radiologist network", body: "They validate cases and sharpen the model in exchange for access to Alethia." },
        { tag: "Core revenue", title: "Community clinics and hospitals", body: "Too small for a new machine with AI, too busy to go without one." },
        { tag: "Education", title: "Medical schools", body: "It guides students through probe placement and reading. Yearly licenses." },
        { tag: "Government", title: "Ministries of health", body: "One contract covers hundreds of clinics with no radiologist available." },
        { tag: "Premium", title: "Platforms, military and emergencies", body: "Remote settings that pay for reliability." },
        { tag: "Platform", title: "Integrated teleradiology", body: "Uncertain cases go to a remote radiologist. Alethia earns per read." },
      ],
    },
    contact: {
      title: "Talk to Kainos Medical.",
      lede: "Investors, health systems and clinical partners: tell us who you are. Deck available under mutual NDA.",
      fields: { name: "Name", role: "Role", email: "Email", message: "Message" },
      emailHint: "name@fund.com",
      roles: { investor: "Investor", clinician: "Clinician", partner: "Partner or health system", other: "Other" },
      submit: "Send message",
      pending: "Preview version: this form does not send messages yet.",
      notSent: "Your details are fine, but the message was not sent. This preview is not connected to an inbox yet.",
      errorRequired: "This field is required.",
      errorEmail: "Please enter a valid email.",
    },
    footer: {
      tagline: "Alethia, artificial intelligence for ultrasound.",
      disclaimer:
        "Alethia is a clinical decision-support system under development. Not yet cleared by any regulatory authority. Not for diagnostic use outside controlled pilot programs.",
      credits: {
        photos: "Photos:",
        voluson: "by Kitmondo LAB,",
        edited: ", cropped and retouched. Ultrasound images",
        abdominal: "abdominal",
        and: "and",
        emergency: "emergency",
        author: "by Drahreg01,",
        marks: ", cropped and with outlines added. GE and Voluson are trademarks of their owners, who do not endorse or sponsor Kainos.",
      },
    },
  },

  es: {
    nav: {
      skip: "Saltar al contenido",
      label: "Principal",
      problem: "El problema",
      alethia: "Alethia",
      market: "Mercado",
      cta: "Para inversores",
      langLabel: "Idioma",
    },
    hero: {
      then: {
        title: "Hay más de medio millón de ultrasonidos como este.",
        lede: "La imagen siempre estuvo ahí. Pero en la mayoría de las salas de urgencias, quien recibe al paciente no es radiólogo.",
      },
      now: {
        title: "El ultrasonido renace con la inteligencia artificial.",
        lede: "Alethia se conecta al equipo que el hospital ya tiene y ayuda al médico a leer la imagen, en vivo.",
        primary: "Solicitar el deck",
        secondary: "Cómo funciona",
      },
      tablet: "Tablet con Alethia activada: medición automática de la cabeza fetal",
      cue: "Desliza para ver el cambio",
    },
    problem: {
      title: "El médico correcto rara vez está en la sala.",
      lede: "En una sala de urgencias rural, quien enciende el ultrasonido casi nunca es radiólogo. Es el médico de turno, con un paciente delante y pocos minutos para decidir.",
      stats: [
        { pre: "", value: "66", unit: "%", label: "De las personas del mundo viven sin acceso real a la imagenología médica.", source: "OMS" },
        { pre: "", value: "1.9", unit: "M", label: "De bebés nacen sin vida cada año.", source: "OMS y The Lancet" },
        { pre: "hasta", value: "40", unit: "%", label: "De las muertes por trauma se deben a hemorragias que nadie logró controlar a tiempo.", source: "NIH" },
      ],
    },
    how: {
      title: "La misma máquina. Potenciada con la IA.",
      screen: "Pantalla de Alethia con la imagen anotada",
      raw: "Imagen original del ultrasonido, sin anotar",
      captions: ["Señal original del ultrasonido", "Alethia leyendo la señal", "Imagen anotada por Alethia"],
      steps: [
        { tag: "Paso 1 de 3", title: "Conéctalo a lo que ya tienes", body: "El módulo toma la salida de video de prácticamente cualquier ultrasonido. Sin cambiar el equipo y sin depender del fabricante." },
        { tag: "Paso 2 de 3", title: "Alethia lee la señal", body: "El modelo corre en la propia tablet. Ningún dato del paciente sale del dispositivo." },
        { tag: "Paso 3 de 3", title: "El médico ve la estructura", body: "Órganos, mediciones fetales y líquido libre aparecen sobre la imagen, cada uno con su indicador de confianza." },
      ],
    },
    sees: {
      title: "Lo que Alethia ve.",
      lede: "Un modelo enfocado en lo que el médico de turno necesita leer.",
      cards: [
        { title: "Órganos abdominales", body: "Hígado, riñones, vejiga y líquido libre en el receso de Morison." },
        { title: "Desarrollo fetal", body: "Edad gestacional, biometría, frecuencia cardíaca y curvas de crecimiento." },
        { title: "Emergencia", body: "Examen FAST, ventana pericárdica, alertas de patología y aviso a especialista." },
      ],
      note: "Los contornos son ilustrativos. No son resultados clínicos de Alethia.",
    },
    statement:
      "Mobileye no reemplazó el vehículo. Le añadió visión al que ya tenías. Alethia hace lo mismo con los ultrasonidos que los hospitales ya pagaron.",
    market: {
      title: "Un mercado que ya compró el hardware.",
      other: { key: "Ultrasonido nuevo con IA", value: "Unas 30x", body: "Reemplazar el equipo completo para obtener la lectura asistida." },
      kit: { key: "Alethia Kit", value: "USD 4,500", body: "Más USD 199 al mes de software, sobre el equipo que ya está en la sala." },
      source: "Comparación con GE Healthcare y Siemens Healthineers",
      stats: [
        { pre: "", value: "500", unit: "K+", label: "Ultrasonidos en el mundo listos para Alethia.", source: "WFUMB y OMS" },
        { pre: "USD", value: "22.6", unit: "B", label: "Mercado de IA en ultrasonido hacia 2034, con un crecimiento anual del 26.6%.", source: "Fortune Business Insights" },
        { pre: "", value: "10", unit: "M", label: "Trabajadores de salud que le faltarán al mundo hacia 2030.", source: "OMS, 2023" },
      ],
    },
    routes: {
      title: "Seis vías al mercado.",
      items: [
        { tag: "Validación", title: "Red global de radiólogos", body: "Validan casos y afinan el modelo a cambio de acceso a Alethia." },
        { tag: "Ingreso principal", title: "Clínicas y hospitales comunitarios", body: "Demasiado pequeños para un equipo nuevo con IA, demasiado ocupados para prescindir de uno." },
        { tag: "Educación", title: "Escuelas de medicina", body: "Guía a los estudiantes en la colocación de la sonda y la lectura. Licencias anuales." },
        { tag: "Gobierno", title: "Ministerios de salud", body: "Un solo contrato cubre cientos de clínicas sin radiólogo disponible." },
        { tag: "Premium", title: "Plataformas, militares y emergencias", body: "Entornos remotos que pagan por confiabilidad." },
        { tag: "Plataforma", title: "Telerradiología integrada", body: "Los casos inciertos pasan a un radiólogo remoto. Alethia cobra por lectura." },
      ],
    },
    contact: {
      title: "Habla con Kainos Medical.",
      lede: "Inversores, sistemas de salud y socios clínicos: cuéntanos quién eres. Deck disponible bajo NDA mutuo.",
      fields: { name: "Nombre", role: "Rol", email: "Correo", message: "Mensaje" },
      emailHint: "nombre@fondo.com",
      roles: { investor: "Inversor", clinician: "Clínico", partner: "Socio o sistema de salud", other: "Otro" },
      submit: "Enviar mensaje",
      pending: "Versión de vista previa: este formulario todavía no envía mensajes.",
      notSent: "Tus datos están bien, pero el mensaje no se envió. Esta vista previa todavía no está conectada a un correo.",
      errorRequired: "Este campo es obligatorio.",
      errorEmail: "Ingresa un correo válido.",
    },
    footer: {
      tagline: "Alethia, inteligencia artificial para ultrasonido.",
      disclaimer:
        "Alethia es un sistema de apoyo a la decisión clínica en desarrollo. Aún no cuenta con autorización regulatoria. No apto para uso diagnóstico fuera de programas piloto controlados.",
      credits: {
        photos: "Fotos:",
        voluson: "de Kitmondo LAB,",
        edited: ", recortada y retocada. Ultrasonidos",
        abdominal: "abdominal",
        and: "y",
        emergency: "de emergencia",
        author: "de Drahreg01,",
        marks: ", recortados y con contornos añadidos. GE y Voluson son marcas de sus dueños, que no respaldan ni patrocinan a Kainos.",
      },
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
