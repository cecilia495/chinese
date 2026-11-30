import type { SupportLanguage } from "@/lib/support-language";

const labels: Record<string, readonly [string, string, string, string, string]> = {
  "L1-identity": ["Personal information and introductions", "Informations personnelles et présentations", "Личные данные и знакомство", "المعلومات الشخصية والتعريف بالنفس", "Datos personales y presentaciones"],
  "L1-relations": ["Greetings and forms of address", "Salutations et formules d’adresse", "Приветствия и обращения", "التحية وصيغ المخاطبة", "Saludos y formas de tratamiento"],
  "L1-family": ["Family members", "Membres de la famille", "Члены семьи", "أفراد الأسرة", "Miembros de la familia"],
  "L1-routine": ["Dates, time and daily routine", "Dates, heures et routine", "Даты, время и распорядок дня", "التواريخ والوقت والروتين اليومي", "Fechas, horas y rutina diaria"],
  "L1-food": ["Food, drinks and dining", "Aliments, boissons et repas", "Еда, напитки и приём пищи", "الطعام والشراب وتناول الوجبات", "Comida, bebidas y comidas"],
  "L1-shopping": ["Products and prices", "Produits et prix", "Товары и цены", "السلع والأسعار", "Productos y precios"],
  "L1-housing": ["Locations and objects", "Lieux et objets", "Места и предметы", "الأماكن والأشياء", "Lugares y objetos"],
  "L1-travel": ["Getting around", "Les déplacements", "Повседневные поездки", "التنقل اليومي", "Desplazamientos cotidianos"],
  "L1-health": ["Feeling ill and visiting a doctor", "Être malade et consulter", "Болезнь и визит к врачу", "المرض وزيارة الطبيب", "Enfermedad y visita al médico"],
  "L1-education": ["Learning Chinese and school", "Apprendre le chinois et l’école", "Изучение китайского и школа", "تعلّم الصينية والمدرسة", "Aprender chino y la escuela"],
  "L1-career": ["Jobs and work information", "Métiers et informations sur le travail", "Профессии и сведения о работе", "المهن ومعلومات العمل", "Profesiones e información laboral"],
  "L1-leisure": ["Leisure and likes", "Loisirs et goûts", "Досуг и предпочтения", "الترفيه وما نحب", "Ocio y gustos"],
  "L1-nature": ["Weather", "Météo", "Погода", "الطقس", "El tiempo"],
  "L1-culture": ["Chinese food and etiquette", "La cuisine chinoise et les bonnes manières", "Китайская кухня и этикет", "الطعام الصيني وآداب المائدة", "Comida china y buenos modales"],
};

export function hsk1TopicTitle(id: string, original: string, language: SupportLanguage) {
  const index = ["en", "fr", "ru", "ar", "es"].indexOf(language);
  return labels[id]?.[index] ?? original;
}
