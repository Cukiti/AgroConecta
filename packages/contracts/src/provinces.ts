export const dominicanProvinces = [
  'Azua',
  'Bahoruco',
  'Barahona',
  'Dajabón',
  'Distrito Nacional',
  'Duarte',
  'El Seibo',
  'Elías Piña',
  'Espaillat',
  'Hato Mayor',
  'Hermanas Mirabal',
  'Independencia',
  'La Altagracia',
  'La Romana',
  'La Vega',
  'María Trinidad Sánchez',
  'Monseñor Nouel',
  'Monte Cristi',
  'Monte Plata',
  'Pedernales',
  'Peravia',
  'Puerto Plata',
  'Samaná',
  'San Cristóbal',
  'San José de Ocoa',
  'San Juan',
  'San Pedro de Macorís',
  'Sánchez Ramírez',
  'Santiago',
  'Santiago Rodríguez',
  'Santo Domingo',
  'Valverde',
] as const;

export function normalizePlace(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const provinceNames = dominicanProvinces
  .map((name) => ({ name, normalized: normalizePlace(name) }))
  .sort((a, b) => b.normalized.length - a.normalized.length);

// Oficina Nacional de Estadística, División Territorial 2021, códigos municipales.
// https://www.one.gob.do/publicaciones/2021/division-territorial-2021/
const municipalityNames = {
  "Independencia": ["Jimaní", "Duvergé", "La Descubierta", "Postrer Río", "Cristóbal", "Mella"],
  "La Altagracia": ["Higüey", "San Rafael del Yuma"],
  "La Romana": ["Guaymate", "Villa Hermosa"],
  "La Vega": ["Constanza", "Jarabacoa", "Jima Abajo"],
  "María Trinidad Sánchez": ["Nagua", "Cabrera", "El Factor", "Río San Juan"],
  "Monte Cristi": ["Castañuelas", "Guayubín", "Las Matas de Santa Cruz", "Pepillo Salcedo", "Manzanillo", "Villa Vásquez", "Montecristi"],
  "Pedernales": ["Oviedo"],
  "Peravia": ["Baní", "Nizao", "Matanzas"],
  "Puerto Plata": ["Altamira", "Guananico", "Imbert", "Los Hidalgos", "Luperón", "Sosúa", "Villa Isabela", "Villa Montellano"],
  "Hermanas Mirabal": ["Salcedo", "Tenares", "Villa Tapia"],
  "Samaná": ["Sánchez", "Las Terrenas"],
  "San Cristóbal": ["Sabana Grande de Palenque", "Bajos de Haina", "Cambita Garabitos", "Villa Altagracia", "Yaguate", "San Gregorio de Nigua", "Los Cacaos"],
  "San Juan": ["Bohechío", "El Cercado", "Juan de Herrera", "Las Matas de Farfán", "Vallejuelo"],
  "San Pedro de Macorís": ["Los Llanos", "Ramón Santana", "Consuelo", "Quisqueya", "Guayacanes"],
  "Sánchez Ramírez": ["Cotuí", "Cevicos", "Fantino", "La Mata"],
  "Santiago": ["Bisonó", "Jánico", "Licey al Medio", "San José de las Matas", "Tamboril", "Villa González", "Puñal", "Sabana Iglesia", "Baitoa"],
  "Santiago Rodríguez": ["San Ignacio de Sabaneta", "Villa Los Almácigos", "Monción"],
  "Valverde": ["Mao", "Esperanza", "Laguna Salada"],
  "Monseñor Nouel": ["Bonao", "Maimón", "Piedra Blanca"],
  "Monte Plata": ["Bayaguana", "Sabana Grande de Boyá", "Yamasá", "Peralvillo"],
  "Hato Mayor": ["Sabana de la Mar", "El Valle"],
  "San José de Ocoa": ["Sabana Larga", "Rancho Arriba"],
  "Santo Domingo": ["Santo Domingo Este", "Santo Domingo Oeste", "Santo Domingo Norte", "Boca Chica", "San Antonio de Guerra", "Los Alcarrizos", "Pedro Brand"],
  "Distrito Nacional": ["Santo Domingo de Guzmán"],
  "Azua": ["Las Charcas", "Las Yayas de Viajama", "Padre Las Casas", "Peralta", "Sabana Yegua", "Pueblo Viejo", "Tábara Arriba", "Guayabal", "Estebanía"],
  "Bahoruco": ["Neiba", "Galván", "Tamayo", "Villa Jaragua", "Los Ríos", "Baoruco"],
  "Barahona": ["Cabral", "Enriquillo", "Paraíso", "Vicente Noble", "El Peñón", "La Ciénaga", "Fundación", "Las Salinas", "Polo", "Jaquimeyes"],
  "Dajabón": ["Loma de Cabrera", "Partido", "Restauración", "El Pino"],
  "Duarte": ["San Francisco de Macorís", "Arenoso", "Castillo", "Pimentel", "Villa Riva", "Las Guáranas", "Eugenio María de Hostos"],
  "Elías Piña": ["Comendador", "Bánica", "El Llano", "Hondo Valle", "Pedro Santana", "Juan Santiago"],
  "El Seibo": ["Miches"],
  "Espaillat": ["Moca", "Cayetano Germosén", "Gaspar Hernández", "Jamao al Norte", "San Víctor"],
} as const;

const provinceByPlace = new Map<string, (typeof dominicanProvinces)[number]>();
for (const province of dominicanProvinces) {
  provinceByPlace.set(normalizePlace(province), province);
  for (const place of municipalityNames[province]) provinceByPlace.set(normalizePlace(place), province);
}

export function provinceForLocation(value: string) {
  const normalized = normalizePlace(value);
  const exact = provinceByPlace.get(normalized);
  if (exact) return exact;
  for (const part of value.split(/[,;/\n]+/).reverse()) {
    const province = provinceByPlace.get(normalizePlace(part));
    if (province) return province;
  }
  const location = ` ${normalized} `;
  return provinceNames.find(({ normalized }) => location.includes(` ${normalized} `))?.name;
}

export function matchesProducerFilters(
  producer: { businessName: string; location: string },
  filters: { q?: string; province?: string },
) {
  return (!filters.q || normalizePlace(producer.businessName).includes(normalizePlace(filters.q))) &&
    (!filters.province || provinceForLocation(producer.location) === filters.province);
}
