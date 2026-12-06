/**
 * Help videos: short how-to guides for using the app.
 * `videoUrl` is empty until the URJA team records each video; until then the screen shows
 * the written steps and a "Try it now" shortcut. Add a URL (YouTube or hosted MP4) to enable playback.
 */
export type HelpTopic = 'appointments' | 'consultations' | 'store' | 'records';

export type HelpVideo = {
  id: string;
  topic: HelpTopic;
  icon: string;
  title: string;
  summary: string;
  steps: string[];
  tryHref: string;
  tryLabel: string;
  videoUrl?: string;
};

export const helpTopics: { id: HelpTopic; label: string }[] = [
  { id: 'appointments', label: 'Appointments' },
  { id: 'consultations', label: 'Online consults' },
  { id: 'store', label: 'Products & orders' },
  { id: 'records', label: 'Records & payments' },
];

export const helpVideos: HelpVideo[] = [
  {
    id: 'book-appointment',
    topic: 'appointments',
    icon: 'calendar-plus',
    title: 'How to book a doctor appointment',
    summary: 'Choose a doctor, pick online or clinic visit, select a slot and pay.',
    steps: [
      'Open Consult, or tap the + button at the bottom.',
      'Choose a doctor and select Online or Offline (clinic visit).',
      'For a clinic visit, choose your city and clinic.',
      'Pick a date and an available time slot.',
      'Select the patient, add your concern (optional) and choose a payment method.',
      'Tap Confirm Booking. You get a confirmation by SMS and WhatsApp.',
    ],
    tryHref: '/doctors',
    tryLabel: 'Find a doctor',
  },
  {
    id: 'reschedule-cancel',
    topic: 'appointments',
    icon: 'calendar-edit',
    title: 'How to reschedule or cancel',
    summary: 'Change the date or time, or cancel and get your refund.',
    steps: [
      'Open the menu and tap My Appointments.',
      'Under Upcoming, tap Reschedule to choose a new date and time.',
      'Or tap Cancel. Paid online bookings are refunded to the original payment method in 5–7 working days.',
    ],
    tryHref: '/appointments',
    tryLabel: 'My appointments',
  },
  {
    id: 'join-consult',
    topic: 'consultations',
    icon: 'video-outline',
    title: 'How to join an online consultation',
    summary: 'Join your video, audio or chat consult at the booked time.',
    steps: [
      'A few minutes before your slot, open My Appointments.',
      'Tap your online appointment, then Join consultation.',
      'Allow camera and microphone when asked. You can switch to audio or chat any time.',
      'Share reports from your Health Records during the consult if the doctor asks.',
    ],
    tryHref: '/appointments',
    tryLabel: 'My appointments',
  },
  {
    id: 'order-products',
    topic: 'store',
    icon: 'cart-outline',
    title: 'How to order Ayurvedic products',
    summary: 'Find products, add them to your cart and check out.',
    steps: [
      'Tap Products in the bottom bar.',
      'Search or pick a category, then tap Add to cart or Buy Now.',
      'Open the cart, apply a coupon if you have one, and tap Proceed to Pay.',
      'Choose your delivery address and payment method to place the order.',
      'Track the order from Menu → My Orders.',
    ],
    tryHref: '/shop',
    tryLabel: 'Open products',
  },
  {
    id: 'returns',
    topic: 'store',
    icon: 'keyboard-return',
    title: 'How to return an order',
    summary: 'Request a return for unopened items within 7 days of delivery.',
    steps: ['Open Menu → My Orders and tap the delivered order.', 'Tap Request return and confirm.', 'A pickup is scheduled and the refund follows after pickup.'],
    tryHref: '/orders',
    tryLabel: 'My orders',
  },
  {
    id: 'health-records',
    topic: 'records',
    icon: 'file-document-outline',
    title: 'How to upload and view health records',
    summary: 'Keep prescriptions and lab reports in one private place.',
    steps: [
      'Open the menu and tap Health Records.',
      'Your prescriptions from URJA doctors appear here automatically.',
      'Tap Upload medical report to add a lab report or scan.',
      'Only you and the doctors you consult can see your records.',
    ],
    tryHref: '/records',
    tryLabel: 'Health records',
  },
  {
    id: 'payments',
    topic: 'records',
    icon: 'receipt-text-outline',
    title: 'Payments, refunds and receipts',
    summary: 'See every payment and download receipts.',
    steps: ['Open Profile → Payment history.', 'Tap a payment to see its receipt.', 'Refunds show here once processed.'],
    tryHref: '/payment-history',
    tryLabel: 'Payment history',
  },
];
