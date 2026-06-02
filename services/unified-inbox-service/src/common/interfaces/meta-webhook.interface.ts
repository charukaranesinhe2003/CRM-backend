export interface MetaEntryMessagingItem {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number;
  message?: { text?: string; attachments?: any[] };
}

export interface MetaWebhookEvent {
  id: string;
  time: number;
  messaging: MetaEntryMessagingItem[];
}

export interface MetaWebhookBody {
  object: string;
  entry: MetaWebhookEvent[];
}
