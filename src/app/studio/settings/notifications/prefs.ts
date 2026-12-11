export interface NotificationPrefs {
  inquiryEmail: boolean;
  paymentEmail: boolean;
  reviewEmail: boolean;
  deliveryEmail: boolean;
  reminderEmail: boolean;
  whatsapp: boolean;
}

export const DEFAULT_PREFS: NotificationPrefs = {
  inquiryEmail: true,
  paymentEmail: true,
  reviewEmail: true,
  deliveryEmail: true,
  reminderEmail: true,
  whatsapp: false,
};
