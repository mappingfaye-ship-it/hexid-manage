export type UserRole = 'admin' | 'manager' | 'technician' | 'collaborator';

export type Permission =
  | 'projects.view' | 'projects.create' | 'projects.edit' | 'projects.delete'
  | 'clients.view' | 'clients.create' | 'clients.edit' | 'clients.delete'
  | 'equipment.view' | 'equipment.create' | 'equipment.edit' | 'equipment.delete'
  | 'equipment.checkout' | 'equipment.return'
  | 'finance.view' | 'finance.edit' | 'finance.prices'
  | 'documents.view' | 'documents.upload' | 'documents.delete'
  | 'users.view' | 'users.manage'
  | 'messages.view' | 'messages.admin'
  | 'calendar.view' | 'calendar.edit'
  | 'requests.view' | 'requests.manage'
  | 'tasks.view' | 'tasks.manage'
  | 'settings.manage';

export interface UserPermissions {
  [key: string]: boolean;
}

export interface AppUser {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  photoURL?: string;
  role: UserRole;
  permissions: UserPermissions;
  phone?: string;
  function?: string;
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
  createdBy?: string;
}

export type ProjectStatus =
  | 'demande_recue'
  | 'en_etude'
  | 'devis_envoye'
  | 'en_attente'
  | 'confirme'
  | 'en_preparation'
  | 'en_cours'
  | 'termine'
  | 'annule';

export interface Project {
  id: string;
  reference: string;
  name: string;
  description?: string;
  type?: string;
  status: ProjectStatus;
  clientId?: string;
  clientName?: string;
  clientCompany?: string;
  clientContact?: string;
  clientPhone?: string;
  clientEmail?: string;
  locationName?: string;
  locationAddress?: string;
  locationGeo?: { lat: number; lng: number };
  accessInfo?: string;
  specialInstructions?: string;
  dateStart?: string;
  dateEnd?: string;
  timeStart?: string;
  timeEnd?: string;
  installTime?: string;
  dismantleTime?: string;
  rehearsals?: string;
  teamIds: string[];
  responsibleId?: string;
  equipmentItems: ProjectEquipmentItem[];
  documentIds: string[];
  totalPrice?: number;
  deposit?: number;
  payments?: Payment[];
  balance?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface ProjectEquipmentItem {
  equipmentId: string;
  name: string;
  quantity: number;
  owner?: string;
  notes?: string;
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  method?: string;
  note?: string;
}

export interface Client {
  id: string;
  name: string;
  company?: string;
  address?: string;
  phone?: string;
  email?: string;
  contacts: Contact[];
  notes?: string;
  projectIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  role?: string;
  phone?: string;
  email?: string;
}

export type EquipmentCategory =
  | 'videoprojecteurs'
  | 'objectifs'
  | 'ordinateurs'
  | 'cables'
  | 'sonorisation'
  | 'eclairage'
  | 'structures'
  | 'accessoires'
  | 'reseaux'
  | 'autres';

export type EquipmentOwnership = 'hexid' | 'loaned' | 'rented' | 'provided';

export type EquipmentCondition = 'excellent' | 'good' | 'fair' | 'damaged' | 'out_of_service';

export interface Equipment {
  id: string;
  name: string;
  reference: string;
  category: EquipmentCategory;
  quantity: number;
  availableQuantity: number;
  condition: EquipmentCondition;
  ownership: EquipmentOwnership;
  ownerName?: string;
  value?: number;
  serialNumber?: string;
  description?: string;
  photoURL?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentMovement {
  id: string;
  projectId: string;
  projectName: string;
  projectReference: string;
  type: 'checkout' | 'return';
  items: {
    equipmentId: string;
    name: string;
    quantity: number;
    unloaded: boolean;
    reloaded: boolean;
    missing?: boolean;
    damaged?: boolean;
    notes?: string;
  }[];
  responsibleId: string;
  responsibleName: string;
  date: string;
  observations?: string;
  validated: boolean;
  createdAt: string;
}

export interface Request {
  id: string;
  requesterName: string;
  company?: string;
  email?: string;
  phone?: string;
  description: string;
  type?: string;
  desiredDate?: string;
  location?: string;
  estimatedBudget?: number;
  attachments?: string[];
  status: 'new' | 'in_progress' | 'converted' | 'rejected';
  convertedProjectId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: string;
  end: string;
  allDay?: boolean;
  projectId?: string;
  location?: string;
  memberIds: string[];
  type: 'prestation' | 'rehearsal' | 'meeting' | 'install' | 'dismantle' | 'other';
  color?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  assigneeId?: string;
  projectId?: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'in_progress' | 'waiting' | 'done';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface DocumentMeta {
  id: string;
  name: string;
  category: 'devis' | 'contrat' | 'facture' | 'plan' | 'photo' | 'technique' | 'materiel' | 'interne' | 'autre';
  storagePath: string;
  url?: string;
  mimeType?: string;
  size?: number;
  projectId?: string;
  clientId?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  projectId?: string;
  type: 'income' | 'expense';
  category?: string;
  amount: number;
  date: string;
  description?: string;
  createdAt: string;
  createdBy: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export type ConversationType = 'public' | 'group' | 'direct';

export interface Conversation {
  id: string;
  type: ConversationType;
  name?: string;
  description?: string;
  imageURL?: string;
  memberIds: string[];
  adminIds: string[];
  lastMessage?: {
    text: string;
    senderId: string;
    senderName: string;
    createdAt: string;
  };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  text: string;
  attachments?: { name: string; url: string; mimeType: string }[];
  replyToId?: string;
  reactions?: { [emoji: string]: string[] };
  edited?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Provider {
  id: string;
  name: string;
  company?: string;
  phone?: string;
  email?: string;
  specialty?: string;
  notes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt: string;
}

export const DEFAULT_PERMISSIONS: Record<UserRole, UserPermissions> = {
  admin: {
    'projects.view': true, 'projects.create': true, 'projects.edit': true, 'projects.delete': true,
    'clients.view': true, 'clients.create': true, 'clients.edit': true, 'clients.delete': true,
    'equipment.view': true, 'equipment.create': true, 'equipment.edit': true, 'equipment.delete': true,
    'equipment.checkout': true, 'equipment.return': true,
    'finance.view': true, 'finance.edit': true, 'finance.prices': true,
    'documents.view': true, 'documents.upload': true, 'documents.delete': true,
    'users.view': true, 'users.manage': true,
    'messages.view': true, 'messages.admin': true,
    'calendar.view': true, 'calendar.edit': true,
    'requests.view': true, 'requests.manage': true,
    'tasks.view': true, 'tasks.manage': true,
    'settings.manage': true,
  },
  manager: {
    'projects.view': true, 'projects.create': true, 'projects.edit': true, 'projects.delete': false,
    'clients.view': true, 'clients.create': true, 'clients.edit': true, 'clients.delete': false,
    'equipment.view': true, 'equipment.create': true, 'equipment.edit': true, 'equipment.delete': false,
    'equipment.checkout': true, 'equipment.return': true,
    'finance.view': true, 'finance.edit': true, 'finance.prices': true,
    'documents.view': true, 'documents.upload': true, 'documents.delete': false,
    'users.view': true, 'users.manage': false,
    'messages.view': true, 'messages.admin': true,
    'calendar.view': true, 'calendar.edit': true,
    'requests.view': true, 'requests.manage': true,
    'tasks.view': true, 'tasks.manage': true,
    'settings.manage': false,
  },
  technician: {
    'projects.view': true, 'projects.create': false, 'projects.edit': true, 'projects.delete': false,
    'clients.view': true, 'clients.create': false, 'clients.edit': false, 'clients.delete': false,
    'equipment.view': true, 'equipment.create': false, 'equipment.edit': true, 'equipment.delete': false,
    'equipment.checkout': true, 'equipment.return': true,
    'finance.view': false, 'finance.edit': false, 'finance.prices': false,
    'documents.view': true, 'documents.upload': true, 'documents.delete': false,
    'users.view': true, 'users.manage': false,
    'messages.view': true, 'messages.admin': false,
    'calendar.view': true, 'calendar.edit': true,
    'requests.view': true, 'requests.manage': false,
    'tasks.view': true, 'tasks.manage': true,
    'settings.manage': false,
  },
  collaborator: {
    'projects.view': true, 'projects.create': false, 'projects.edit': false, 'projects.delete': false,
    'clients.view': true, 'clients.create': false, 'clients.edit': false, 'clients.delete': false,
    'equipment.view': true, 'equipment.create': false, 'equipment.edit': false, 'equipment.delete': false,
    'equipment.checkout': false, 'equipment.return': false,
    'finance.view': false, 'finance.edit': false, 'finance.prices': false,
    'documents.view': true, 'documents.upload': false, 'documents.delete': false,
    'users.view': true, 'users.manage': false,
    'messages.view': true, 'messages.admin': false,
    'calendar.view': true, 'calendar.edit': false,
    'requests.view': true, 'requests.manage': false,
    'tasks.view': true, 'tasks.manage': false,
    'settings.manage': false,
  },
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  demande_recue: 'Demande reçue',
  en_etude: 'En étude',
  devis_envoye: 'Devis envoyé',
  en_attente: 'En attente',
  confirme: 'Confirmé',
  en_preparation: 'En préparation',
  en_cours: 'En cours',
  termine: 'Terminé',
  annule: 'Annulé',
};

export const EQUIPMENT_CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  videoprojecteurs: 'Vidéoprojecteurs',
  objectifs: 'Objectifs',
  ordinateurs: 'Ordinateurs',
  cables: 'Câbles',
  sonorisation: 'Sonorisation',
  eclairage: 'Éclairage',
  structures: 'Structures',
  accessoires: 'Accessoires',
  reseaux: 'Réseaux',
  autres: 'Autres',
};
