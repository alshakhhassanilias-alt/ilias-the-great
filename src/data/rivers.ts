/**
 * Rivers that cross a border: [river, the country upstream, the country downstream]. Worked out from the map's own river
 * courses (features.json, Natural Earth), with English names; the few that the data draws backwards were put right.
 */
export const RIVERS: [string, string, string][] = [
  ['Tigris', 'Turkey', 'Iraq'], ['Euphrates', 'Turkey', 'Syria'], ['Euphrates', 'Syria', 'Iraq'], ['Nile', 'Ethiopia', 'Sudan'], ['Nile', 'Ethiopia', 'Egypt'], ['Nile', 'Sudan', 'Egypt'],
  ['White Nile', 'Uganda', 'S. Sudan'], ['White Nile', 'S. Sudan', 'Sudan'], ['Amu Darya', 'Tajikistan', 'Uzbekistan'], ['Amu Darya', 'Tajikistan', 'Turkmenistan'], ['Amu Darya', 'Afghanistan', 'Uzbekistan'], ['Amu Darya', 'Uzbekistan', 'Turkmenistan'],
  ['Syr Darya', 'Kyrgyzstan', 'Uzbekistan'], ['Syr Darya', 'Tajikistan', 'Uzbekistan'], ['Syr Darya', 'Uzbekistan', 'Kazakhstan'], ['Irtysh', 'China', 'Kazakhstan'], ['Irtysh', 'Kazakhstan', 'Russia'], ['Selenga', 'Mongolia', 'Russia'],
  ['Brahmaputra', 'China', 'India'], ['Brahmaputra', 'India', 'Bangladesh'], ['Ganges', 'India', 'Bangladesh'], ['Ganges', 'Nepal', 'India'], ['Indus', 'India', 'Pakistan'], ['Chenab', 'India', 'Pakistan'], ['Kabul River', 'Afghanistan', 'Pakistan'], ['Helmand', 'Afghanistan', 'Iran'],
  ['Mekong', 'China', 'Laos'], ['Mekong', 'China', 'Thailand'], ['Mekong', 'Laos', 'Thailand'], ['Mekong', 'Laos', 'Cambodia'], ['Mekong', 'Cambodia', 'Vietnam'], ['Salween', 'China', 'Myanmar'], ['Red River', 'China', 'Vietnam'],
  ['Jordan', 'Lebanon', 'Israel'], ['Jordan', 'Israel', 'Jordan'], ['Danube', 'Slovakia', 'Hungary'], ['Danube', 'Hungary', 'Serbia'], ['Danube', 'Serbia', 'Romania'], ['Dniester', 'Ukraine', 'Moldova'], ['Dnipro', 'Belarus', 'Ukraine'], ['Daugava', 'Belarus', 'Latvia'], ['Tisza', 'Hungary', 'Serbia'],
  ['Tagus', 'Spain', 'Portugal'], ['Douro', 'Spain', 'Portugal'], ['Kura', 'Georgia', 'Azerbaijan'], ['Aras', 'Turkey', 'Armenia'], ['Niger', 'Guinea', 'Mali'], ['Niger', 'Mali', 'Niger'], ['Niger', 'Niger', 'Nigeria'], ['Benue', 'Cameroon', 'Nigeria'], ['Volta', 'Burkina Faso', 'Ghana'],
  ['Senegal', 'Mali', 'Mauritania'], ['Senegal', 'Mali', 'Senegal'], ['Chari', 'Central African Rep.', 'Chad'], ['Jubba', 'Ethiopia', 'Somalia'], ['Setit', 'Ethiopia', 'Eritrea'], ['Zambezi', 'Zambia', 'Zimbabwe'], ['Zambezi', 'Zimbabwe', 'Mozambique'], ['Limpopo', 'South Africa', 'Mozambique'], ['Limpopo', 'Zimbabwe', 'Mozambique'],
  ['Orange River', 'Lesotho', 'South Africa'], ['Orange River', 'South Africa', 'Namibia'], ['Okavango', 'Angola', 'Namibia'], ['Okavango', 'Namibia', 'Botswana'], ['Shire', 'Malawi', 'Mozambique'], ['Kasai', 'Angola', 'Dem. Rep. Congo'],
  ['Paraná', 'Brazil', 'Paraguay'], ['Paraná', 'Brazil', 'Argentina'], ['Paraná', 'Paraguay', 'Argentina'], ['Uruguay River', 'Brazil', 'Uruguay'], ['Pilcomayo', 'Bolivia', 'Paraguay'], ['Pilcomayo', 'Bolivia', 'Argentina'], ['Madre de Dios', 'Peru', 'Bolivia'], ['San Juan', 'Nicaragua', 'Costa Rica'], ['Usumacinta', 'Guatemala', 'Mexico'],
  ['Colorado', 'United States of America', 'Mexico'], ['Columbia', 'Canada', 'United States of America'], ['Coco', 'Honduras', 'Nicaragua'], ['Meta', 'Colombia', 'Venezuela'],
];
