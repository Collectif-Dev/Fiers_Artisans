export type AdminRealtimeEventType =
  | 'VERIFICATION_SUBMITTED'
  | 'VERIFICATION_REVIEWED'
  | 'ARTISAN_REGISTERED'
  | 'CLIENT_REGISTERED'
  | 'ARTISAN_UPDATED'
  | 'CLIENT_UPDATED'
  | 'REVIEW_CREATED'
  | 'REVIEW_REPLIED'
  | 'REVIEW_DELETED'
  | 'ACTIVITY_LOGGED';

export interface AdminRealtimeEvent<
  TPayload extends Record<string, unknown> = Record<string, unknown>,
> {
  type: AdminRealtimeEventType;
  timestamp: string;
  payload?: TPayload;
}
