export type FormCategory =
  | 'Recertification'
  | 'Leasing & Intake'
  | 'HUD / TRACS'
  | 'LIHTC / CHFA'
  | 'Public Housing / HCV'
  | 'Indian Housing (ONAP)'
  | 'VAWA & Fair Housing'
  | 'Legal & Statutory Notices'
  | 'Maintenance & Vendor';

export type FormTemplateStatus = 'ACTIVE' | 'PLACEHOLDER_MONDAY' | 'DRAFT';

export type FormDispatchTrigger =
  | 'annual_recert'
  | 'interim_recert'
  | 'move_in'
  | 'unit_transfer'
  | 'move_out'
  | 'notice'
  | 'manual';

export interface FormFieldSchema {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox';
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface FormTemplate {
  id: string;
  code: string;
  title: string;
  category: FormCategory;
  sourceModule: string;
  programs: string[];
  description: string;
  requiresTenantSignature: boolean;
  requiresManagerSignature: boolean;
  triggers: FormDispatchTrigger[];
  status: FormTemplateStatus;
  versionTag: string;
  fileName: string | null;
  sizeBytes: number;
  contentPreview: string;
  uploadedAt?: string;
  fields: FormFieldSchema[];
  notes?: string;
}

export type SignaturePacketStatus =
  | 'SENT_TO_TENANT'
  | 'TENANT_SIGNED'
  | 'COUNTERSIGNED'
  | 'DECLINED';

export interface TenantFormPacket {
  packetId: string;
  formId: string;
  formCode: string;
  formTitle: string;
  category: FormCategory;
  trigger: FormDispatchTrigger;
  tenantEmail: string;
  tenantName: string;
  unitNumber: string;
  propertyName: string;
  dueDate: string;
  sentByAgent: string;
  agentReason: string;
  sentAt: string;
  status: SignaturePacketStatus;
  fieldValues: Record<string, string>;
  tenantSignatureName?: string;
  tenantSignedAt?: string;
  tenantConsentAccepted: boolean;
  managerSignatureName?: string;
  managerCountersignedAt?: string;
  sha256Hash: string;
}

export interface FormsLibrarySnapshot {
  templates: FormTemplate[];
  packets: TenantFormPacket[];
  updatedAt: string;
}
