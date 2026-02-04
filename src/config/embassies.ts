export interface EmbassyConfig {
  id: string;
  name: string;
  country: string;
  code: string; // Unique identifier like 'drc', 'kenya', 'nigeria'
}

export const EMBASSIES: EmbassyConfig[] = [
  { id: 'drc', name: 'Democratic Republic of Congo Embassy', country: 'DRC', code: 'drc' },
  { id: 'kenya', name: 'Kenya Embassy', country: 'Kenya', code: 'kenya' },
  { id: 'nigeria', name: 'Nigeria Embassy', country: 'Nigeria', code: 'nigeria' },
  { id: 'ghana', name: 'Ghana Embassy', country: 'Ghana', code: 'ghana' },
  { id: 'tanzania', name: 'Tanzania Embassy', country: 'Tanzania', code: 'tanzania' },
  { id: 'uganda', name: 'Uganda Embassy', country: 'Uganda', code: 'uganda' },
  { id: 'zambia', name: 'Zambia Embassy', country: 'Zambia', code: 'zambia' },
  { id: 'zimbabwe', name: 'Zimbabwe Embassy', country: 'Zimbabwe', code: 'zimbabwe' },
  { id: 'ethiopia', name: 'Ethiopia Embassy', country: 'Ethiopia', code: 'ethiopia' },
  { id: 'rwanda', name: 'Rwanda Embassy', country: 'Rwanda', code: 'rwanda' },
];

// Get embassy from localStorage (no default - user must select)
export const getCurrentEmbassy = (): string => {
  return localStorage.getItem('embassyCode') || '';
};

export const setCurrentEmbassy = (code: string): void => {
  localStorage.setItem('embassyCode', code);
};

export const getEmbassyConfig = (code: string): EmbassyConfig | undefined => {
  return EMBASSIES.find(e => e.code === code);
};
