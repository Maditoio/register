export interface Visitor {
  cardNumber: string;
  name: string;
  phoneNumber: string;
  reasonForVisit: string;
  numberOfChildren?: number;
  timestamp: Date;
  exitTime?: Date;
}

export const VISIT_REASONS = [
  { value: 'Collections', label: 'Collections / Collectes' },
  { value: 'Passport Application', label: 'Passport Application / Demande de Passeport' },
  { value: 'Service Enquiries', label: 'Service Enquiries / Demandes de Renseignements' },
  { value: 'Visa Application', label: 'Visa Application / Demande de Visa' },
  { value: 'Document Certification', label: 'Document Certification / Certification de Documents' },
  { value: 'General Consultation', label: 'General Consultation / Consultation Générale' },
  { value: 'Other', label: 'Other / Autre' }
] as const;

export type VisitReason = typeof VISIT_REASONS[number]['value'];
