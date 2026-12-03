export interface User {
  id: string;
  phone_number: string;
  email?: string;
  role: "ADMIN" | "ARTISAN" | "CLIENT";
  verification_status: "PENDING" | "VERIFIED" | "CERTIFIED";
  is_active: boolean;
  is_phone_verified: boolean;
  created_at: string;
  updated_at: string;
}
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AuthResponse {
  access_token?: string;
  refresh_token?: string;
  user: User;
}

export interface DashboardStats {
  totalClients: number;
  totalArtisans: number;
  pendingVerifications: number;
  totalReviews: number;
}

export interface VerificationDocumentPage {
  id: string;
  document_id: string;
  file_url: string;
  object_key?: string;
  page_role: "FRONT" | "BACK" | "MAIN" | "EXTRA";
  page_order: number;
  created_at: string;
}

export interface VerificationDocument {
  id: string;
  user_id: string;
  document_type: string;
  file_url: string;
  object_key?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejection_reason?: string;
  reviewed_by?: string;
  submitted_at: string;
  updated_at: string;
  user?: User;
  pages?: VerificationDocumentPage[];
}

export interface ArtisanProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  business_name: string;
  city: string;
  commune: string;
  whatsapp_number: string;
  bio?: string;
  rating_avg: number;
  total_reviews: number;
  is_available: boolean;
  created_at: string;
  user?: User;
  category?: { id: string; name: string };
  subcategory?: { id: string; name: string };
}

export interface AnalyticsData {
  period: string;
  totalSearches: number;
  totalProfileViews: number;
  totalContacts: number;
  recentLogins: number;
}

export interface ClientProfile {
  id: string;
  first_name: string;
  last_name: string;
  city: string;
  commune: string;
  created_at: string;
  user: {
    id: string;
    phone_number: string;
    is_active: boolean;
    is_phone_verified: boolean;
    verification_status: string;
  };
}

export interface ReviewRecord {
  id: string;
  rating: number;
  comment: string;
  artisan_reply?: string | null;
  artisan_reply_at?: string | null;
  created_at: string;
  client: {
    id: string;
    first_name: string;
    last_name: string;
  };
  artisan: {
    id: string;
    first_name: string;
    last_name: string;
    business_name: string;
  };
}

export interface ActivityLog {
  _id: string;
  actorId: string;
  action:
    | "SEARCH"
    | "PROFILE_VIEW"
    | "CONTACT_CLICK"
    | "LOGIN"
    | "REGISTRATION"
    | "VERIFICATION_SUBMITTED"
    | "VERIFICATION_REVIEWED"
    | "REVIEW_CREATED"
    | "REVIEW_REPLIED"
    | "REVIEW_DELETED";
  targetId?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}
