export type TemplateStatus = 'active' | 'roadmap';

export interface TemplateFieldSchema {
  key: string;
  label: string;
  group: string;
  type?: 'text' | 'textarea' | 'date' | 'number' | 'select';
  required?: boolean;
}

export interface TemplateDefinition {
  id: string;
  name: string;
  code: string;
  targetSheet: string;
  category: 'Kiểm tra an toàn' | 'Xử lý vi phạm' | 'Quản lý cơ sở';
  status: TemplateStatus;
  description: string;
  fields: TemplateFieldSchema[];
}
