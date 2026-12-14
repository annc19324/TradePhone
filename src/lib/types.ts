export type UserRole = "admin" | "user";

export type TradeType = "sell" | "trade" | "both";
export type PhoneStatus = "available" | "reserved" | "sold";

export interface PublicUser {
  id: number;
  username: string | null;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

export interface PhoneImageItem {
  id: number;
  imageId: string;
  url: string;
  sortOrder: number;
  isCover: boolean;
}

export interface PhoneListing {
  id: number;
  title: string;
  brand: string;
  price: number;
  tradeType: TradeType;
  tradeNote: string | null;
  condition: string;
  storage: string | null;
  ram: string | null;
  color: string | null;
  batteryHealth: string | null;
  warranty: string | null;
  accessories: string | null;
  description: string | null;
  status: PhoneStatus;
  featured: boolean;
  coverImageUrl: string | null;
  images: PhoneImageItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  id: number;
  userId: number;
  phoneId: number | null;
  subject: string | null;
  lastMessageAt: string;
  createdAt: string;
  lastMessageText: string | null;
  lastMessageHasImage: boolean;
  lastSenderRole: UserRole | null;
  unreadCount: number;
  customer: {
    id: number;
    fullName: string;
    email: string;
    phone: string;
  };
  phone: {
    id: number;
    title: string;
    price: number;
    status: PhoneStatus;
    coverImageUrl: string | null;
  } | null;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  senderName: string;
  senderRole: UserRole;
  content: string;
  imageUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalPhones: number;
  availablePhones: number;
  reservedPhones: number;
  soldPhones: number;
  totalUsers: number;
  totalConversations: number;
  unreadMessages: number;
}
