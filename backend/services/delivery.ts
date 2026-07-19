// backend/services/delivery.ts
// Notification/delivery service skeleton to support WhatsApp and SMS adapters

export interface DeliveryAdapter {
  name: string;
  sendPhoneSMS(
    phone: string,
    message: string,
  ): Promise<{ success: boolean; id?: string }>;
  sendWhatsApp(
    phone: string,
    message: string,
  ): Promise<{ success: boolean; id?: string }>;
}

const adapters = new Map<string, DeliveryAdapter>();

export function registerDeliveryAdapter(adapter: DeliveryAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listDeliveryAdapters() {
  return Array.from(adapters.keys());
}

// Mock adapter
export const MockDeliveryAdapter: DeliveryAdapter = {
  name: "mock_delivery",
  sendPhoneSMS(phone, message) {
    console.log("[MockDelivery] SMS to", phone, message);
    return {
      success: true,
      id: `sms-${Math.random().toString(36).slice(2, 8)}`,
    };
  },
  sendWhatsApp(phone, message) {
    console.log("[MockDelivery] WhatsApp to", phone, message);
    return {
      success: true,
      id: `wa-${Math.random().toString(36).slice(2, 8)}`,
    };
  },
};

registerDeliveryAdapter(MockDeliveryAdapter);

export default {
  registerDeliveryAdapter,
  listDeliveryAdapters,
  MockDeliveryAdapter,
};
