/**
 * Seed data used by the mock service layer until the backend is ready.
 * Adding a doctor / city / clinic here (later: via Admin Panel) needs no screen changes.
 */
import type {
  Article,
  City,
  Clinic,
  Coupon,
  Doctor,
  HealthTip,
  Offer,
  Product,
  ProductCategory,
} from './types';

export const cities: City[] = [
  { id: 'pune', name: 'Pune', state: 'Maharashtra' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra' },
  { id: 'nashik', name: 'Nashik', state: 'Maharashtra' },
  { id: 'nagpur', name: 'Nagpur', state: 'Maharashtra' },
];

export const clinics: Clinic[] = [
  { id: 'c-pune-fc', cityId: 'pune', name: 'URJA Ayurveda Clinic, FC Road', address: '2nd Floor, Shree Plaza, FC Road, Shivajinagar, Pune 411005', phone: '+91 20 4000 1100', lat: 18.5246, lng: 73.8418 },
  { id: 'c-pune-kothrud', cityId: 'pune', name: 'URJA Wellness Centre, Kothrud', address: 'Plot 14, Karve Road, Kothrud, Pune 411038', phone: '+91 20 4000 1200', lat: 18.5074, lng: 73.8077 },
  { id: 'c-mumbai-dadar', cityId: 'mumbai', name: 'URJA Ayurveda Clinic, Dadar', address: '101 Kohinoor Square, NC Kelkar Road, Dadar West, Mumbai 400028', phone: '+91 22 4000 2100', lat: 19.0178, lng: 72.8478 },
  { id: 'c-mumbai-andheri', cityId: 'mumbai', name: 'URJA Clinic, Andheri', address: 'Shop 5, Veera Desai Road, Andheri West, Mumbai 400053', phone: '+91 22 4000 2200', lat: 19.1364, lng: 72.8296 },
  { id: 'c-nashik-cg', cityId: 'nashik', name: 'URJA Ayurveda, College Road', address: 'Near BYK College, College Road, Nashik 422005', phone: '+91 253 400 3100', lat: 20.0059, lng: 73.7623 },
  { id: 'c-nagpur-dh', cityId: 'nagpur', name: 'URJA Clinic, Dharampeth', address: 'West High Court Road, Dharampeth, Nagpur 440010', phone: '+91 712 400 4100', lat: 21.1385, lng: 79.0617 },
];

export const doctors: Doctor[] = [
  {
    id: 'd1',
    name: 'Dr. Anjali Deshpande',
    qualification: 'BAMS, MD (Kayachikitsa)',
    experienceYears: 14,
    specialization: 'Sexual Wellness & Infertility',
    languages: ['English', 'Marathi', 'Hindi'],
    about: 'Specialist in Ayurvedic management of sexual health, PCOS and infertility for men and women. Known for a compassionate, confidential approach.',
    rating: 4.8,
    reviewCount: 412,
    fees: { offline: 600, online: 500 },
    onlineAvailable: true,
    offlineAvailable: true,
    onlineSchedule: { days: [1, 2, 3, 4, 5, 6], start: '14:00', end: '17:00' },
    schedules: [
      { clinicId: 'c-pune-fc', visitingDays: [1, 3, 5], morning: { start: '10:00', end: '13:00' }, evening: { start: '17:30', end: '20:30' } },
      { clinicId: 'c-mumbai-dadar', visitingDays: [6], morning: { start: '10:30', end: '14:00' } },
    ],
    slotMinutes: 20,
  },
  {
    id: 'd2',
    name: 'Dr. Rajesh Kulkarni',
    qualification: 'BAMS, MD (Panchakarma)',
    experienceYears: 22,
    specialization: 'Panchakarma & Joint Care',
    languages: ['Marathi', 'Hindi', 'English'],
    about: 'Senior Panchakarma physician treating arthritis, back pain and lifestyle disorders through detoxification and rejuvenation therapies.',
    rating: 4.9,
    reviewCount: 683,
    fees: { offline: 800, online: 700 },
    onlineAvailable: true,
    offlineAvailable: true,
    onlineSchedule: { days: [2, 4], start: '18:00', end: '20:00' },
    schedules: [
      { clinicId: 'c-pune-kothrud', visitingDays: [1, 2, 3, 4, 5], morning: { start: '09:30', end: '13:30' } },
      { clinicId: 'c-nashik-cg', visitingDays: [6], morning: { start: '10:00', end: '13:00' }, evening: { start: '16:00', end: '19:00' } },
    ],
    slotMinutes: 30,
  },
  {
    id: 'd3',
    name: 'Dr. Sameer Joshi',
    qualification: 'BAMS, PGDHM',
    experienceYears: 9,
    specialization: "Men's Health & Vitality",
    languages: ['Hindi', 'English', 'Marathi'],
    about: "Focuses on men's sexual health, stress, sleep and vitality using classical Rasayana therapy, with strict privacy.",
    rating: 4.7,
    reviewCount: 298,
    fees: { offline: 500, online: 400 },
    onlineAvailable: true,
    offlineAvailable: true,
    onlineSchedule: { days: [0, 1, 2, 3, 4, 5, 6], start: '20:00', end: '22:00' },
    schedules: [
      { clinicId: 'c-mumbai-andheri', visitingDays: [1, 2, 4, 5], evening: { start: '17:00', end: '21:00' } },
    ],
    slotMinutes: 20,
  },
  {
    id: 'd4',
    name: 'Dr. Meera Patil',
    qualification: 'BAMS, MS (Prasuti Tantra)',
    experienceYears: 12,
    specialization: "Women's Health & Gynaecology",
    languages: ['Marathi', 'English'],
    about: 'Ayurvedic gynaecologist for menstrual health, menopause, pregnancy care and postnatal recovery.',
    rating: 4.8,
    reviewCount: 356,
    fees: { offline: 600, online: 500 },
    onlineAvailable: true,
    offlineAvailable: true,
    onlineSchedule: { days: [1, 3, 5], start: '11:00', end: '13:00' },
    schedules: [
      { clinicId: 'c-nagpur-dh', visitingDays: [2, 4, 6], morning: { start: '10:00', end: '13:00' }, evening: { start: '17:00', end: '19:30' } },
    ],
    slotMinutes: 20,
  },
  {
    id: 'd5',
    name: 'Dr. Vikram Rao',
    qualification: 'BAMS, MD (Dravyaguna)',
    experienceYears: 17,
    specialization: 'Digestive & Metabolic Disorders',
    languages: ['English', 'Hindi'],
    about: 'Treats acidity, IBS, diabetes and thyroid imbalance with diet-first Ayurvedic protocols.',
    rating: 4.6,
    reviewCount: 221,
    fees: { offline: 700, online: 600 },
    onlineAvailable: true,
    offlineAvailable: false,
    onlineSchedule: { days: [1, 2, 3, 4, 5], start: '09:00', end: '12:00' },
    schedules: [],
    slotMinutes: 20,
  },
  {
    id: 'd6',
    name: 'Dr. Pooja Shinde',
    qualification: 'BAMS, Cert. Ayurvedic Dermatology',
    experienceYears: 7,
    specialization: 'Skin, Hair & Personal Care',
    languages: ['Marathi', 'Hindi', 'English'],
    about: 'Helps with acne, hair fall, pigmentation and eczema through internal medicine and natural topical care.',
    rating: 4.7,
    reviewCount: 189,
    fees: { offline: 500, online: 400 },
    onlineAvailable: false,
    offlineAvailable: true,
    schedules: [
      { clinicId: 'c-pune-fc', visitingDays: [2, 4, 6], evening: { start: '16:00', end: '20:00' } },
      { clinicId: 'c-nashik-cg', visitingDays: [0], morning: { start: '10:00', end: '13:00' } },
    ],
    slotMinutes: 15,
  },
];

export const categories: ProductCategory[] = [
  { id: 'medicines', name: 'Ayurvedic Medicines', icon: 'leaf', tint: '#E3F0E8' },
  { id: 'sexual-wellness', name: 'Sexual Wellness', icon: 'heart-pulse', tint: '#FBE8E6' },
  { id: 'wellness', name: 'Health & Wellness', icon: 'spa', tint: '#FBF1DE' },
  { id: 'personal-care', name: 'Personal Care', icon: 'face-woman-shimmer', tint: '#E8EEF9' },
  { id: 'packages', name: 'Special Packages', icon: 'gift', tint: '#F1E7F6' },
];

const r = (id: string, author: string, rating: number, comment: string, date: string) => ({ id, author, rating, comment, date });

export const products: Product[] = [
  {
    id: 'p1', name: 'Ashwagandha Gold Capsules', categoryId: 'medicines',
    shortDescription: 'Stress relief, strength & stamina', price: 449, mrp: 599, size: '60 capsules',
    description: 'KSM-grade Ashwagandha root extract standardised to 5% withanolides. Supports a calm mind, restful sleep and natural strength.',
    benefits: ['Reduces stress & anxiety', 'Improves sleep quality', 'Supports muscle strength'],
    usage: '1 capsule twice daily after meals with warm milk or water, or as directed by your physician.',
    ingredients: ['Ashwagandha (Withania somnifera) root extract 500 mg'],
    rating: 4.6, reviewCount: 1280, icon: 'leaf', tint: '#E3F0E8', inStock: true, tags: ['bestseller', 'stress'],
    reviews: [r('r1', 'Amit K.', 5, 'Sleeping much better after 3 weeks.', '2026-10-12'), r('r2', 'Sneha P.', 4, 'Good quality, mild taste.', '2026-09-28')],
  },
  {
    id: 'p2', name: 'Triphala Churna', categoryId: 'medicines',
    shortDescription: 'Gentle daily digestive cleanse', price: 199, mrp: 240, size: '200 g',
    description: 'Classical blend of Amalaki, Bibhitaki and Haritaki for regular bowel movement and gut health.',
    benefits: ['Relieves constipation', 'Supports digestion', 'Rich in antioxidants'],
    usage: '1 teaspoon with warm water at bedtime.',
    ingredients: ['Amalaki', 'Bibhitaki', 'Haritaki'],
    rating: 4.5, reviewCount: 940, icon: 'sprout', tint: '#EAF2DF', inStock: true, tags: ['digestion'],
    reviews: [r('r3', 'Ramesh S.', 5, 'Works gently, no cramps.', '2026-10-02')],
  },
  {
    id: 'p3', name: 'Shilajit Vitality Resin', categoryId: 'sexual-wellness',
    shortDescription: "Men's energy & performance", price: 899, mrp: 1199, size: '20 g',
    description: 'Purified Himalayan Shilajit resin with fulvic acid to support energy, stamina and healthy testosterone levels.',
    benefits: ['Boosts stamina', 'Supports vitality', 'Rich in minerals'],
    usage: 'Pea-sized portion dissolved in warm milk once daily.',
    ingredients: ['Purified Shilajit (Asphaltum) 100%'],
    rating: 4.4, reviewCount: 612, icon: 'fire', tint: '#FBE8E6', inStock: true, tags: ['men', 'bestseller'], discreet: true,
    reviews: [r('r4', 'Anonymous', 4, 'Noticeable energy boost. Discreet packaging was appreciated.', '2026-10-20')],
  },
  {
    id: 'p4', name: 'Shatavari Women’s Balance', categoryId: 'sexual-wellness',
    shortDescription: 'Hormonal balance & intimate wellness', price: 399, mrp: 499, size: '60 tablets',
    description: 'Shatavari root formulation for menstrual comfort, hormonal balance and women’s vitality.',
    benefits: ['Supports hormonal balance', 'Eases menstrual discomfort', 'Nourishes reproductive health'],
    usage: '2 tablets twice daily after meals.',
    ingredients: ['Shatavari (Asparagus racemosus) extract'],
    rating: 4.6, reviewCount: 430, icon: 'flower', tint: '#FCE9F1', inStock: true, tags: ['women'], discreet: true,
    reviews: [r('r5', 'Priya M.', 5, 'Helped with cramps noticeably.', '2026-09-15')],
  },
  {
    id: 'p5', name: 'Chyawanprash Rasayana', categoryId: 'wellness',
    shortDescription: 'Immunity for the whole family', price: 349, mrp: 399, size: '500 g',
    description: 'Traditional Amla-based jam with 40+ herbs to strengthen immunity and energy through the seasons.',
    benefits: ['Builds immunity', 'Supports respiratory health', 'Natural energy'],
    usage: '1–2 teaspoons daily with milk.',
    ingredients: ['Amla', 'Ghee', 'Honey', 'Pippali', 'Ashwagandha', '40+ herbs'],
    rating: 4.7, reviewCount: 2210, icon: 'pot-mix', tint: '#FBF1DE', inStock: true, tags: ['immunity', 'family'],
    reviews: [r('r6', 'Kavita D.', 5, 'Kids love it.', '2026-11-01')],
  },
  {
    id: 'p6', name: 'Giloy Immunity Juice', categoryId: 'wellness',
    shortDescription: 'Fever-season immunity support', price: 229, mrp: 280, size: '500 ml',
    description: 'Cold-pressed Giloy (Guduchi) stem juice, sugar-free.',
    benefits: ['Supports immunity', 'Detoxifying', 'Sugar-free'],
    usage: '20 ml with equal water on an empty stomach.',
    ingredients: ['Giloy (Tinospora cordifolia) stem juice'],
    rating: 4.3, reviewCount: 510, icon: 'bottle-tonic', tint: '#E3F0E8', inStock: false, tags: ['immunity'],
    reviews: [],
  },
  {
    id: 'p7', name: 'Kumkumadi Face Oil', categoryId: 'personal-care',
    shortDescription: 'Radiance & even skin tone', price: 549, mrp: 699, size: '30 ml',
    description: 'Saffron-infused classical oil for glowing skin and reduced pigmentation.',
    benefits: ['Brightens skin', 'Reduces dark spots', 'Deeply nourishing'],
    usage: '3–4 drops massaged on clean face at night.',
    ingredients: ['Kesar (Saffron)', 'Manjistha', 'Sandalwood', 'Sesame oil'],
    rating: 4.6, reviewCount: 780, icon: 'water', tint: '#E8EEF9', inStock: true, tags: ['skin'],
    reviews: [r('r7', 'Neha R.', 5, 'Visible glow in 2 weeks.', '2026-10-08')],
  },
  {
    id: 'p8', name: 'Bhringraj Hair Oil', categoryId: 'personal-care',
    shortDescription: 'Reduces hair fall', price: 299, mrp: 350, size: '200 ml',
    description: 'Bhringraj, Amla and Brahmi in coconut base to strengthen roots and reduce hair fall.',
    benefits: ['Reduces hair fall', 'Promotes growth', 'Cooling effect'],
    usage: 'Massage into scalp, leave 1 hour or overnight.',
    ingredients: ['Bhringraj', 'Amla', 'Brahmi', 'Coconut oil'],
    rating: 4.5, reviewCount: 1022, icon: 'hair-dryer', tint: '#E8EEF9', inStock: true, tags: ['hair'],
    reviews: [],
  },
  {
    id: 'p9', name: 'Couple’s Vitality Kit', categoryId: 'packages',
    shortDescription: 'Shilajit + Shatavari + Ashwagandha', price: 1499, mrp: 2297, size: '3 products',
    description: 'A curated 30-day wellness package for couples, combining our most trusted vitality formulations.',
    benefits: ['Save 35%', 'Doctor-curated', 'Discreet packaging'],
    usage: 'Follow individual product instructions.',
    ingredients: ['See individual products'],
    rating: 4.7, reviewCount: 204, icon: 'gift', tint: '#F1E7F6', inStock: true, isCombo: true, comboItemIds: ['p3', 'p4', 'p1'], tags: ['combo'], discreet: true,
    reviews: [],
  },
  {
    id: 'p10', name: 'Immunity Family Pack', categoryId: 'packages',
    shortDescription: 'Chyawanprash + Giloy + Triphala', price: 699, mrp: 919, size: '3 products',
    description: 'Seasonal immunity bundle for the whole family.',
    benefits: ['Save 24%', 'Whole-family use'],
    usage: 'Follow individual product instructions.',
    ingredients: ['See individual products'],
    rating: 4.6, reviewCount: 156, icon: 'package-variant', tint: '#F1E7F6', inStock: true, isCombo: true, comboItemIds: ['p5', 'p6', 'p2'], tags: ['combo', 'immunity'],
    reviews: [],
  },
];

export const coupons: Coupon[] = [
  { code: 'URJA10', description: '10% off on orders above ₹499 (max ₹200)', type: 'percent', value: 10, minOrder: 499, maxDiscount: 200 },
  { code: 'WELCOME100', description: '₹100 off your first order above ₹699', type: 'flat', value: 100, minOrder: 699 },
  { code: 'DIWALI25', description: 'Festival offer: 25% off above ₹1499 (max ₹500)', type: 'percent', value: 25, minOrder: 1499, maxDiscount: 500 },
];

export const offers: Offer[] = [
  { id: 'o1', title: 'Festival Wellness Sale', subtitle: 'Up to 25% off with DIWALI25', code: 'DIWALI25', tint: '#C8902E' },
  { id: 'o2', title: 'First consultation', subtitle: 'Online consult from ₹400', tint: '#1F5A43' },
  { id: 'o3', title: 'Welcome offer', subtitle: '₹100 off with WELCOME100', code: 'WELCOME100', tint: '#7A4E1D' },
];

export const healthTips: HealthTip[] = [
  { id: 't1', category: 'daily', icon: 'cup-water', title: 'Start with warm water', body: 'A glass of warm water on waking kindles Agni (digestive fire) and helps clear Ama (toxins).' },
  { id: 't2', category: 'diet', icon: 'food-apple', title: 'Eat your largest meal at noon', body: 'Digestion is strongest when the sun is highest. Keep dinners light and early.' },
  { id: 't3', category: 'yoga', icon: 'meditation', title: '10 minutes of Pranayama', body: 'Anulom Vilom calms the nervous system and balances Vata dosha.' },
  { id: 't4', category: 'lifestyle', icon: 'weather-night', title: 'Sleep before 10:30 pm', body: 'Kapha time (6–10 pm) makes falling asleep easier; staying up late aggravates Pitta.' },
  { id: 't5', category: 'treatment', icon: 'oil', title: 'Abhyanga self-massage', body: 'Warm sesame oil massage before bathing nourishes skin and calms the mind.' },
  { id: 't6', category: 'doctor-advice', icon: 'stethoscope', title: 'Do not self-medicate', body: 'Herbs are powerful. Consult a qualified Ayurvedic doctor for dosage, especially with existing conditions.' },
];

export const articles: Article[] = [
  { id: 'a1', topic: 'male', readMinutes: 4, title: 'Understanding erectile concerns', summary: 'Common causes, lifestyle factors and when to see a doctor.', body: 'Occasional difficulty is common and often linked to stress, sleep, diabetes, blood pressure or habits like smoking. Ayurveda views vitality through Shukra dhatu and recommends Rasayana therapy, regular exercise and a balanced diet. If concerns persist beyond a few weeks, a confidential consultation helps identify the root cause.' },
  { id: 'a2', topic: 'female', readMinutes: 5, title: 'PCOS: an Ayurvedic perspective', summary: 'Diet, movement and herbs that support hormonal balance.', body: 'PCOS is a metabolic and hormonal condition. Ayurvedic management focuses on balancing Kapha and Vata through regular meals, reducing refined sugar, daily movement and herbs like Shatavari under medical guidance.' },
  { id: 'a3', topic: 'awareness', readMinutes: 3, title: 'Talking about sexual health without stigma', summary: 'Why open, private conversations lead to better outcomes.', body: 'Sexual health is part of overall health. Early consultation prevents complications and anxiety. All URJA consultations are private and records are confidential.' },
  { id: 'a4', topic: 'general', readMinutes: 4, title: 'Stress and intimacy', summary: 'How chronic stress affects libido and what helps.', body: 'Elevated cortisol affects hormones and desire. Sleep hygiene, pranayama, and adaptogens like Ashwagandha may help; discuss with your doctor.' },
];

export const mythsFacts = [
  { myth: 'Sexual problems only affect older people.', fact: 'They can affect any age; stress and lifestyle are common causes in young adults.' },
  { myth: 'Ayurvedic products work instantly.', fact: 'Most Rasayana therapies act gradually over weeks and work best with diet and lifestyle changes.' },
  { myth: 'Herbal means no side effects.', fact: 'Herbs can interact with medicines. Always take them under a doctor’s guidance.' },
];

export const faqs = [
  { q: 'Are my consultations confidential?', a: 'Yes. Medical records are encrypted and visible only to you and your consulting doctor.' },
  { q: 'How do online consultations work?', a: 'At your slot time, open the appointment and tap “Join consultation” to start a video, audio or chat session.' },
  { q: 'Can I reschedule an appointment?', a: 'Yes, up to 2 hours before the slot from My Appointments.' },
  { q: 'Is packaging discreet?', a: 'Sexual wellness orders are shipped in plain packaging with no product names on the outside.' },
  { q: 'What is the refund policy?', a: 'Cancelled prepaid appointments are refunded to the source within 5–7 working days. Unopened products can be returned within 7 days.' },
];

export const latestUpdates = [
  { id: 'u1', title: 'New clinic in Nagpur', body: 'Dr. Meera Patil now consults at Dharampeth, Tue/Thu/Sat.', icon: 'hospital-building' },
  { id: 'u2', title: 'Evening online slots', body: "Dr. Sameer Joshi is available online daily 8–10 pm for men's health.", icon: 'video' },
];

export const supportContacts = {
  phone: '+911800000000',
  whatsapp: '911800000000',
  email: 'support@urja.example',
};
