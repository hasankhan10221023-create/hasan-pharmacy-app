import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Home,
  Calculator,
  Users,
  History,
  Settings,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Camera,
  ScanLine,
  Loader2,
  Check,
  CheckCircle2,
  AlertCircle,
  Phone,
  MessageCircle,
  Printer,
  Download,
  Upload,
  ArrowLeft,
  ChevronRight,
  Package,
  Truck,
  Receipt,
  Save,
  RotateCcw,
  ShieldCheck,
  Image as ImageIcon,
  Calendar,
  MapPin,
  FileText,
  Smartphone,
  Sparkles,
  Minus,
  Cloud,
  CloudUpload,
  CloudDownload,
  LogOut,
  Mail,
  Lock,
  RefreshCw,
  Send,
  KeyRound,
  Eye,
  EyeOff,
  Swords,
  Bot,
  ChevronDown,
  Zap,
  Globe,
  Sliders,
  Mic,
} from 'lucide-react';

// ==========================================
// 1. BENGALI LOCALIZATION & UTILITY HELPERS
// ==========================================
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_DIGIT_MAP = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

const toBn = (val) => {
  if (val === null || val === undefined) return '';
  return String(val);
};

const toEn = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[০-৯]/g, (d) => EN_DIGIT_MAP[d] ?? d);
};

const parseNum = (val) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = toEn(String(val ?? '')).replace(/[^0-9.-]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
};

const roundMoney = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

const formatTaka = (amount, showZeroDecimals = false) => {
  const num = roundMoney(amount);
  const abs = Math.abs(num);
  const isInt = Math.abs(abs - Math.round(abs)) < 0.001;
  const formatted = isInt && !showZeroDecimals
    ? String(Math.round(abs))
    : abs.toFixed(2);
  const sign = num < 0 ? '-' : '';
  return `${sign}৳ ${toBn(formatted)}`;
};

const formatDateBn = (isoString) => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const months = [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
    ];
    const day = toBn(d.getDate());
    const month = months[d.getMonth()];
    const year = toBn(d.getFullYear());
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const period = hours < 6 ? 'রাত' : hours < 12 ? 'সকাল' : hours < 15 ? 'দুপুর' : hours < 18 ? 'বিকাল' : 'রাত';
    hours = hours % 12 || 12;
    return `${day} ${month} ${year}, ${period} ${toBn(hours)}:${toBn(minutes)}`;
  } catch {
    return toBn(isoString);
  }
};

const getLocalDateKey = (isoString = null) => {
  const d = isoString ? new Date(isoString) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const cleanPhoneForWhatsApp = (phone) => {
  const digits = toEn(String(phone || '')).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('88')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return `880${digits}`;
};

const cleanPhoneForTel = (phone) => toEn(String(phone || '')).replace(/[^\d+]/g, '');

// Weight-based delivery calculation
const calculateDeliveryCharge = (weightInput, rates) => {
  const w = parseNum(weightInput);
  if (!w || w <= 0) return 0;
  const firstKg = roundMoney(parseNum(rates?.firstKgRate ?? 135));
  const extraKg = roundMoney(parseNum(rates?.extraKgRate ?? 25));
  const extraHalf = roundMoney(parseNum(rates?.extraHalfKgRate ?? 13));

  if (w <= 1) return firstKg;

  const remaining = Math.round((w - 1) * 1000) / 1000;
  const fullExtraKgs = Math.floor(remaining + 1e-9);
  const fraction = Math.round((remaining - fullExtraKgs) * 1000) / 1000;

  let fractionCharge = 0;
  if (fraction > 0 && fraction <= 0.5) {
    fractionCharge = extraHalf;
  } else if (fraction > 0.5) {
    fractionCharge = extraKg;
  }

  return roundMoney(firstKg + fullExtraKgs * extraKg + fractionCharge);
};

// Compress image to keep localStorage lightweight
const compressImageToDataUrl = (file, maxDim = 480, quality = 0.72) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

// Dynamic Tesseract.js loader
const loadTesseractScript = () =>
  new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.Tesseract) {
      resolve(window.Tesseract);
      return;
    }
    const existing = document.getElementById('tesseract-cdn-script');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Tesseract));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.id = 'tesseract-cdn-script';
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.async = true;
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => reject(new Error('Tesseract.js লোড করা যায়নি'));
    document.body.appendChild(script);
  });

const extractCodeAndNameFromOCR = (rawText) => {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);
  let detectedCode = '';
  let detectedName = '';

  const codeRegex = /\b([A-Z]{1,5}[-_\s]?\d{2,6})\b/i;
  for (const line of lines) {
    const match = line.match(codeRegex);
    if (match && !detectedCode) {
      detectedCode = match[1].replace(/\s+/g, '-').toUpperCase();
    }
    if (!detectedName && line.length >= 3) {
      const cleaned = line.replace(codeRegex, '').replace(/[^a-zA-Z\u0980-\u09FF0-9\s.+()-]/g, '').trim();
      if (cleaned.length >= 2) {
        detectedName = cleaned;
      }
    }
  }
  return {
    code: detectedCode,
    name: detectedName || (lines[0] || '').slice(0, 40),
  };
};

// ==========================================
// 2. STORAGE LAYER (READY FOR SUPABASE/FIREBASE)
// ==========================================
const STORAGE_KEYS = {
  medicines: 'bd_pharmacy_medicines_v1',
  customers: 'bd_pharmacy_customers_v1',
  invoices: 'bd_pharmacy_invoices_v1',
  deliverySettings: 'bd_pharmacy_delivery_v1',
  shopInfo: 'bd_pharmacy_shop_v1',
  lastSync: 'bd_pharmacy_last_sync_v1',
  autoBackup: 'bd_pharmacy_auto_backup_v1',
  lastCloudSync: 'bd_pharmacy_last_cloud_sync_v1',
  geminiApiKey: 'bd_pharmacy_gemini_api_key_v1',
  customProviders: 'bd_pharmacy_custom_providers_v1',
  buddySettings: 'bd_pharmacy_buddy_settings_v1',
  selectedModel: 'bd_pharmacy_selected_model_v1',
  battleModels: 'bd_pharmacy_battle_models_v1',
  featureFlags: 'bd_pharmacy_feature_flags_v1',
  adminPin: 'bd_pharmacy_admin_pin_v1',
};

const DEFAULT_ADMIN_PIN = '1234';

// Public default: clean 3-tab app (Home, Billing, Settings with Email Backup & Shop Info).
// Extra tabs & power tools are toggled from the hidden PIN-locked Admin Panel (5 taps on Version 1.2.0).
const DEFAULT_FEATURE_FLAGS = {
  // Tabs
  customersTab: false,
  historyTab: false,
  // Home
  ocrScan: false,
  smartMessageParser: false,
  stockTracking: false,
  // Billing
  whatsappPngMemo: true,
  thermalPrint384: true,
  // AI
  aiAssistant: false,
  aiSettings: false,
  // Settings
  googleSignIn: false,
  deliveryRateSettings: false,
  jsonBackup: false,
  duplicateCleaner: false,
  resetData: false,
  pwaInstall: false,
};

const ALL_ENABLED_FEATURE_FLAGS = Object.fromEntries(
  Object.keys(DEFAULT_FEATURE_FLAGS).map((k) => [k, true])
);

const findDuplicateMedicines = (medicines = []) => {
  const groups = new Map();
  medicines.forEach((med) => {
    const codeKey = normalizeCode(med.code || '');
    const nameKey = normalizeBnText(med.name || '');
    const varKey = (Array.isArray(med.variants) ? med.variants : [])
      .map((v) => `${normalizeBnText(v.label || '')}:${Number(v.price || 0)}`)
      .sort()
      .join('|');
    const key = `${codeKey}||${nameKey}||${varKey}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(med);
  });

  const duplicateIds = new Set();
  const duplicateGroups = [];
  const keepMedicines = [];

  groups.forEach((items) => {
    if (items.length <= 1) {
      keepMedicines.push(items[0]);
      return;
    }
    const sorted = [...items].sort((a, b) => {
      const stockDiff = Number(b.stock ?? 0) - Number(a.stock ?? 0);
      if (stockDiff !== 0) return stockDiff;
      const tA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tB - tA;
    });
    keepMedicines.push(sorted[0]);
    const extras = sorted.slice(1);
    extras.forEach((ex) => duplicateIds.add(ex.id));
    duplicateGroups.push({ keep: sorted[0], remove: extras });
  });

  return {
    duplicateCount: duplicateIds.size,
    duplicateIds: Array.from(duplicateIds),
    duplicateGroups,
    keepMedicines,
  };
};

const DEFAULT_BUDDY_SETTINGS = {
  enabled: true,
  avatar: 'mist', // 'pill' | 'mist' | 'gemmy' | 'beep' | 'mochi'
  size: 1.0, // 0.6 to 1.2
  opacity: 0.95, // 0.4 to 1.0
  hideWhileTyping: true,
  vibrate: true,
};

const BUDDY_AVATARS = {
  pill: { label: 'AI চ্যাট', emoji: '✨', desc: 'ক্লাসিক পিল' },
  mist: { label: 'Mist', emoji: '👻', desc: 'ছোট্ট ভূত' },
  gemmy: { label: 'Gemmy', emoji: '💎', desc: 'জেম বাডি' },
  beep: { label: 'Beep', emoji: '🤖', desc: 'লিটল রোবট' },
  mochi: { label: 'Mochi', emoji: '🐱', desc: 'কিউট বিড়াল' },
};

const DEFAULT_CUSTOM_PROVIDERS = [];

const DEFAULT_DELIVERY_SETTINGS = {
  firstKgRate: 135,
  extraKgRate: 25,
  extraHalfKgRate: 13,
  packagingWeightG: 250,
  stockEnabled: true,
  lowStockLimit: 5,
};

const DEFAULT_SHOP_INFO = {
  name: '',
  phone: '',
  address: '',
};

const SAMPLE_MEDICINES = [
  { id: "med_agro_1_j3_2", code: "J3/2", name: "নীল কাগজ", image: '', variants: [{"id": "v_j3_2_1", "label": "1 piece", "price": 50}], createdAt: new Date().toISOString() },
  { id: "med_agro_2_j12_1", code: "J12/1", name: "ট্রাইকস্ট", image: '', variants: [{"id": "v_j12_1_1", "label": "500g", "price": 490}, {"id": "v_j12_1_2", "label": "100g", "price": 115}], createdAt: new Date().toISOString() },
  { id: "med_agro_3_j5", code: "J-5", name: "লাইকোম্যাক্স", image: '', variants: [{"id": "v_j5_1", "label": "100g", "price": 180}, {"id": "v_j5_2", "label": "250g", "price": 330}], createdAt: new Date().toISOString() },
  { id: "med_agro_4_m48", code: "M-48", name: "উইনসাল", image: '', variants: [{"id": "v_m48_1", "label": "1kg", "price": 370}], createdAt: new Date().toISOString() },
  { id: "med_agro_5_s17_1", code: "S17/1", name: "ক্যালজিওলাইট", image: '', variants: [{"id": "v_s17_1_1", "label": "2kg", "price": 215}], createdAt: new Date().toISOString() },
  { id: "med_agro_6_d55", code: "D-55", name: "উইনজিনন", image: '', variants: [{"id": "v_d55_1", "label": "1kg", "price": 390}], createdAt: new Date().toISOString() },
  { id: "med_agro_7_pg3", code: "Pg-3", name: "রোটন", image: '', variants: [{"id": "v_pg3_1", "label": "1kg", "price": 165}], createdAt: new Date().toISOString() },
  { id: "med_agro_8_b109", code: "B-109", name: "অলিগোমাইসিন", image: '', variants: [{"id": "v_b109_1", "label": "30g", "price": 260}], createdAt: new Date().toISOString() },
  { id: "med_agro_9_j11_1", code: "J11/1", name: "বায়ো এলিন", image: '', variants: [{"id": "v_j11_1_1", "label": "50ml", "price": 210}], createdAt: new Date().toISOString() },
  { id: "med_agro_10_b113", code: "B-113", name: "বায়ো স্টার্টার", image: '', variants: [{"id": "v_b113_1", "label": "100g", "price": 185}], createdAt: new Date().toISOString() },
  { id: "med_agro_11_j12_4", code: "J12/4", name: "বায়ো শিল্ড", image: '', variants: [{"id": "v_j12_4_1", "label": "50ml", "price": 210}, {"id": "v_j12_4_2", "label": "100ml", "price": 400}], createdAt: new Date().toISOString() },
  { id: "med_agro_12_m44", code: "M-44", name: "মাইটক্লিন", image: '', variants: [{"id": "v_m44_1", "label": "50ml", "price": 290}], createdAt: new Date().toISOString() },
  { id: "med_agro_13_p171", code: "P-171", name: "বাইপাস", image: '', variants: [{"id": "v_p171_1", "label": "45ml", "price": 450}], createdAt: new Date().toISOString() },
  { id: "med_agro_14_b105", code: "B-105", name: "টেনস কোর", image: '', variants: [{"id": "v_b105_1", "label": "40g", "price": 460}], createdAt: new Date().toISOString() },
  { id: "med_agro_15_f4", code: "F4", name: "স্টপার", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_16_pg16_6", code: "PG16/6", name: "রেলিগোল্ড", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_17_s7", code: "S7", name: "ম্যাগপ্রো", image: '', variants: [{"id": "v_s7_1", "label": "1kg", "price": 130}], createdAt: new Date().toISOString() },
  { id: "med_agro_18_pg14", code: "PG14", name: "গ্রীন গোল্ড", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_19_pg18", code: "PG18", name: "ফ্লোরা", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_20_pg15", code: "PG15", name: "সলুবর বোরন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_21_j10_1", code: "J10/1", name: "ডায়নামিক", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_22_j13_1", code: "J13/1", name: "বায়ো এনভির", image: '', variants: [{"id": "v_j13_1", "label": "50ml", "price": 220}], createdAt: new Date().toISOString() },
  { id: "med_agro_23_j6_6_2", code: "J6/6/2", name: "বায়োট্রিন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_24_s9", code: "S9", name: "টপ পটাশ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_25_s13", code: "S13", name: "সুপার জিংক", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_26_pg25", code: "PG25", name: "ক্রপ প্লাস", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_27_pg8", code: "PG8", name: "গ্রোফাস্ট", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_28_j8_1_2", code: "J8/1/2", name: "কিউট্র্যাক", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_29_j8_1_1", code: "J8/1/1", name: "কিউট্র্যাক", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_30_j8_1_4", code: "J8/1/4", name: "ম্যাজিক ফাঁদ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_31_j8_1_3", code: "J8/1/3", name: "বিজলি ফাঁদ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_32_j8_2", code: "J8/2", name: "সেরানক", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_33_p_m75", code: "P+M75", name: "টাইবো", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_34_b112", code: "B112", name: "পাকলু", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_35_pg16_5", code: "PG16/5", name: "গ্রীন সুপার", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_36_pg15", code: "PG15", name: "সিকোগ্রিন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_37_p_m130", code: "P+M130", name: "কারেক্ট", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_38_b37", code: "B37", name: "কিমিয়া", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_39_pg27", code: "PG27", name: "ক্রপ প্লাস", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_40_j13_2", code: "J13/2", name: "বায়ো ভাইরন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_41_j12_5", code: "J12/5", name: "বায়ো ব্লাস্ট", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_42_j4_11", code: "J4/11", name: "বায়ো ক্লিন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_43_s21", code: "S21", name: "১৯:১৯:১৯", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_44_pg4", code: "PG4", name: "জোয়ার", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_45_p160", code: "P160", name: "গ্লাডিয়াস", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_46_f47", code: "F47", name: "একটিভো ৮০", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_47_b83", code: "B83", name: "ব্যাকটাপ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_48_p14", code: "P14", name: "সবিক্রন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_49_b67", code: "B67", name: "অনলাইন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_50_s9_2", code: "S9/2", name: "পটাশিয়াম নাইট্রেট", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_51_s6_3", code: "S6/3", name: "ক্যালসিয়াম নাইট্রেট", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_52_p3", code: "P3", name: "পিলারথেন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_53_f8", code: "F8", name: "ক্যাবরিও টপ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_54_p_m175", code: "P+M175", name: "টাইবো", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_55_b80", code: "B80", name: "টিএইচফোর", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_56_m73", code: "M73", name: "ইয়োকা", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_57_p4", code: "P4", name: "সাকসেস", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_58_b111", code: "B111", name: "নাইসিন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_59_p40", code: "P40", name: "সেমকাপ", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_60_f35", code: "F35", name: "সিলেক্ট প্লাস", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_61_p52", code: "P52", name: "সেলক্রন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_62_b32", code: "B32", name: "নেকসুমিন", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_63_pg16_4", code: "PG16/4", name: "এনেছি গোল্ড", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_64_s6_2", code: "S6/2", name: "চেলাক্যাল", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_65_s9", code: "S9", name: "সলু", image: '', variants: [{"id": "v_s9_1", "label": "100g", "price": 55}, {"id": "v_s9_2", "label": "150g", "price": 60}], createdAt: new Date().toISOString() },
  { id: "med_agro_66_p34", code: "P34", name: "স্টার্টার", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_agro_67_b85", code: "B85", name: "ডাইব্যকটেরিয়া", image: '', variants: [], createdAt: new Date().toISOString() },
  { id: "med_prev_s_20", code: "S-20", name: "চিলাক্যাল (Chelacal)", image: '', variants: [{"id": "v_s20_1", "label": "100g", "price": 500}], createdAt: new Date().toISOString() },
  { id: "med_prev_p_41", code: "P-41", name: "শাটডাউন (Shutdown)", image: '', variants: [{"id": "v_p41_1", "label": "50ml", "price": 170}], createdAt: new Date().toISOString() },
  { id: "med_prev_s17_6", code: "S17/6", name: "আমেরিকান এনপিকেএস (American NPKS)", image: '', variants: [{"id": "v_s17_6_1", "label": "250g", "price": 260}], createdAt: new Date().toISOString() },
];

const SAMPLE_CUSTOMERS = [
  {
    id: 'cust_hasan',
    name: 'Hasan Khan',
    phone: '01816 971904',
    address: 'চকের মোড়, বিটি রোড, ষোলঘর, চাঁদপুর সদর',
    createdAt: new Date().toISOString(),
  },
];

// Normalize medicine code for loose matching (e.g. "S-7" -> "s7", "J13/ 1" -> "j131")
const normalizeCode = (raw) =>
  toEn(String(raw || ''))
    .toLowerCase()
    .replace(/[\s\-_/.]+/g, '');

// Normalize Bengali Unicode text so NFC/NFD variations (য় vs য+়, ড় vs ড+়, ঢ় vs ঢ+়, ো vs ে+া, ৌ vs ে+ৗ) always match
const normalizeBnText = (raw) =>
  toEn(String(raw || ''))
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\u09C7\u09BE/g, '\u09CB')
    .replace(/\u09C7\u09D7/g, '\u09CC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// Phonetic Bengali/English key so voice-typing spelling differences match:
// e.g. "ব্যাকটেরিয়া" == "বেকটেরিয়া", "ডাইব্যাকটেরিয়া" == "ডাইবেকটেরিয়া", "কেন্টন" == "ক্যান্টন" == "কেনটন"
const toBnPhoneticKey = (raw) =>
  normalizeBnText(raw)
    .replace(/[।,.:;!?'"()\[\]{}\-_\/]+/g, ' ')
    // Unify য-ফলা আকার (্যা) and এ-কার (ে) / ঐ-কার (ৈ)
    .replace(/\u09CD\u09AF\u09BE/g, '\u09C7')
    .replace(/\u09CD\u09AF/g, '\u09C7')
    .replace(/অ\u09CD\u09AF\u09BE/g, 'এ')
    .replace(/ৈ/g, 'ে')
    // Vowel signs & independent vowels
    .replace(/[ঈী]/g, 'ি')
    .replace(/ই/g, 'ি')
    .replace(/[ঊূ]/g, 'ু')
    .replace(/উ/g, 'ু')
    .replace(/এ/g, 'ে')
    .replace(/ও/g, 'ো')
    // Commonly swapped Bengali consonants in voice typing
    .replace(/[শষ]/g, 'স')
    .replace(/ণ/g, 'ন')
    .replace(/[যঝ]/g, 'জ')
    .replace(/[য়য়]/g, 'জ')
    .replace(/[ড়ঢ়]/g, 'র')
    .replace(/ৎ/g, 'ত')
    .replace(/ঁ/g, '')
    .replace(/ং/g, 'ন')
    // Strip hasanta so conjuncts like "ন্ট" match "নট" (কেন্টন == কেনটন)
    .replace(/\u09CD/g, '')
    // Collapsing spaces for seamless fuzzy matching
    .replace(/\s+/g, '')
    // Common English phonetic folds
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/ee|ea/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/c(?=[ei])/g, 's')
    .replace(/c/g, 'k')
    .replace(/w/g, 'v')
    .replace(/y/g, 'i');

// Fast bounded Levenshtein distance for typo / voice-garble tolerance
const bnEditDistance = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;
  const dp = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) dp[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
};

// Google-style ranked offline search for medicines (exact -> prefix -> substring -> phonetic -> fuzzy word match)
const smartSearchMedicines = (medicines, query) => {
  const qRaw = String(query || '').replace(/[।,]+$/g, '').trim();
  if (!qRaw) return medicines;
  const qLower = qRaw.toLowerCase();
  const qEn = toEn(qLower);
  const qBn = normalizeBnText(qRaw);
  const qNorm = normalizeCode(qRaw);
  const qPhon = toBnPhoneticKey(qRaw);
  const qTokens = qBn.split(/\s+/).filter(Boolean);

  const scored = [];
  for (const m of medicines) {
    const codeRaw = String(m.code || '').toLowerCase();
    const codeNorm = normalizeCode(m.code || '');
    const nameBn = normalizeBnText(m.name || '');
    const namePhon = toBnPhoneticKey(m.name || '');
    let score = 0;

    if (codeNorm && qNorm && codeNorm === qNorm) score = Math.max(score, 100);
    else if (nameBn && qBn && nameBn === qBn) score = Math.max(score, 95);
    else if (codeNorm && qNorm && codeNorm.startsWith(qNorm)) score = Math.max(score, 90);
    else if (nameBn && qBn && nameBn.startsWith(qBn)) score = Math.max(score, 88);
    else if (codeRaw.includes(qLower) || codeRaw.includes(qEn) || (qNorm && codeNorm.includes(qNorm))) score = Math.max(score, 84);
    else if (nameBn && qBn && nameBn.includes(qBn)) score = Math.max(score, 82);

    // Phonetic full or substring match (handles ব্যাকটেরিয়া vs বেকটেরিয়া, কেন্টন vs কেনটন/ক্যান্টন)
    if (score < 75 && qPhon && namePhon) {
      if (namePhon === qPhon) score = Math.max(score, 74);
      else if (namePhon.startsWith(qPhon)) score = Math.max(score, 70);
      else if (namePhon.includes(qPhon)) score = Math.max(score, 66);
      else if (qPhon.length >= 4 && namePhon.length >= 3) {
        const dist = bnEditDistance(qPhon, namePhon);
        const maxAllowed = qPhon.length >= 7 ? 2 : 1;
        if (dist <= maxAllowed) score = Math.max(score, 60 - dist * 6);
      }
    }

    // Word / token phonetic & fuzzy matching for multi-word names
    if (score < 55 && qTokens.length > 0 && nameBn) {
      const nameWords = nameBn.split(/\s+/).filter(Boolean);
      let hits = 0;
      for (const qt of qTokens) {
        const qtPhon = toBnPhoneticKey(qt);
        const matchedWord = nameWords.some((nw) => {
          const nwPhon = toBnPhoneticKey(nw);
          if (nw.includes(qt) || (qtPhon && nwPhon.includes(qtPhon))) return true;
          if (qtPhon.length >= 3 && nwPhon.length >= 3) {
            return bnEditDistance(qtPhon, nwPhon) <= (qtPhon.length >= 6 ? 2 : 1);
          }
          return false;
        });
        if (matchedWord) hits++;
      }
      if (hits > 0) {
        score = Math.max(score, 40 + Math.round((hits / qTokens.length) * 14));
      }
    }

    if (score > 0) scored.push({ med: m, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.med);
};

// Reusable Voice Search Mic Button (works on Web Chrome via Web Speech API + Android APK via Capacitor SpeechRecognition)
function SearchVoiceButton({ onResult, showToast, className = '' }) {
  const [listening, setListening] = useState(false);

  const handleVoiceClick = async () => {
    if (listening) return;
    const cleanText = (t) => String(t || '').replace(/[।,.;:!?]+$/g, '').trim();

    // 1. Native Android Capacitor APK SpeechRecognition plugin
    if (isNativeCapacitor()) {
      const SR = window.Capacitor?.Plugins?.SpeechRecognition;
      if (SR) {
        try {
          const perm = await SR.requestPermissions().catch(() => ({ speechRecognition: 'granted' }));
          if (perm?.speechRecognition === 'denied') {
            if (showToast) showToast('মাইক্রোফোন অনুমতি দেওয়া হয়নি', 'error');
            return;
          }
          setListening(true);
          const res = await SR.start({
            language: 'bn-BD',
            maxResults: 1,
            prompt: 'ওষুধের নাম বা কোড বলুন...',
            popup: true,
          });
          const spoken = cleanText(res?.matches?.[0] || '');
          if (spoken && onResult) onResult(spoken);
        } catch {
          // User cancelled or silent
        } finally {
          setListening(false);
        }
        return;
      }
    }

    // 2. Web Speech API (Chrome / Edge on laptop & mobile browser)
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (showToast) showToast('এই ব্রাউজারে ভয়েস সার্চ সাপোর্ট নেই—Google Chrome ব্যবহার করুন', 'error');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'bn-BD';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (e) => {
        const spoken = cleanText(e.results?.[0]?.[0]?.transcript || '');
        if (spoken && onResult) onResult(spoken);
      };
      rec.onerror = () => {
        setListening(false);
        if (showToast) showToast('ভয়েস বোঝা যায়নি—আবার চেষ্টা করুন', 'error');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleVoiceClick}
      aria-label="ভয়েস সার্চ"
      title={listening ? 'শুনছে...' : 'মুখে বলে সার্চ করুন (বাংলা/ইংরেজি)'}
      className={`p-1.5 rounded-lg transition active:scale-95 ${
        listening
          ? 'bg-red-600 text-white animate-pulse shadow-sm'
          : 'text-emerald-700 hover:bg-emerald-50'
      } ${className}`}
    >
      <Mic className="w-4 h-4" />
    </button>
  );
}

// Convert label/unit into approximate grams/ml/count multiplier when comparing with variant
const parseQuantityWithUnit = (text) => {
  const cleaned = toEn(String(text || '')).toLowerCase();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(কেজি|kg|গ্রাম|gm|gram|g|মিলি|মি\.লি\.|ml|লিটার|লিঃ|liter|l|পিস|টা|টি|প্যাকেট|pkt|বোতল)/i);
  if (!match) return { qty: 1, unit: '', rawValue: 1 };
  const val = parseFloat(match[1]) || 1;
  const unit = match[2];
  if (/^(কেজি|kg)$/i.test(unit)) return { qty: val * 1000, unit: 'g', rawValue: val, unitLabel: 'kg' };
  if (/^(গ্রাম|gm|gram|g)$/i.test(unit)) return { qty: val, unit: 'g', rawValue: val, unitLabel: 'g' };
  if (/^(লিটার|লিঃ|liter|l)$/i.test(unit)) return { qty: val * 1000, unit: 'ml', rawValue: val, unitLabel: 'l' };
  if (/^(মিলি|মি\.লি\.|ml)$/i.test(unit)) return { qty: val, unit: 'ml', rawValue: val, unitLabel: 'ml' };
  return { qty: val, unit: 'pcs', rawValue: val, unitLabel: 'pcs' };
};

// Offline Smart Code Scanner (Regex)
const extractCustomerFromMessage = (messageText) => {
  const raw = String(messageText || '');
  const textEn = toEn(raw);
  let phone = '';
  const phoneMatch = textEn.match(/(?:\+?880|0)?[\s\-]*1[3-9][\d\s\-]{7,10}/);
  if (phoneMatch) {
    const digits = phoneMatch[0].replace(/\D/g, '');
    if (digits.startsWith('8801') && digits.length === 13) phone = '0' + digits.slice(3);
    else if (digits.startsWith('01') && digits.length === 11) phone = digits;
    else if (digits.startsWith('1') && digits.length === 10) phone = '0' + digits;
  }

  let name = '';
  const rawLines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of rawLines.slice(0, 6)) {
    const explicit = line.match(/(?:নাম|name)\s*[:\-–—]?\s*(.+)/i);
    if (explicit && explicit[1]) {
      name = explicit[1].trim().slice(0, 50);
      break;
    }
  }
  if (!name) {
    for (const line of rawLines.slice(0, 4)) {
      const cleaned = line.replace(/(?:\+?880|0)?[\s\-]*1[3-9][\d\s\-]{7,10}/g, '').replace(/[\[\],:]/g, ' ').trim();
      if (!cleaned) continue;
      if (/(সিডিউল|শিডিউল|মূল্য|জানান|ধাপ|সংগ্রহ|বিল|অর্ডার)/i.test(cleaned)) {
        const prefix = cleaned.split(/(?:মরিচ|ধান|আম|টমেটো|আলু|বেগুন|সিডিউল|শিডিউল|মূল্য|জানান|,)/)[0].trim();
        if (prefix && prefix.length >= 2 && prefix.length <= 40) {
          name = prefix;
          break;
        }
        continue;
      }
      if (cleaned.length >= 2 && cleaned.length <= 40 && !/[a-zA-Z]{1,4}\d+/.test(cleaned)) {
        name = cleaned;
        break;
      }
    }
  }
  return { name, phone };
};

const isPhaseHeaderLine = (line) => {
  const s = toEn(String(line || '')).trim();
  return /(?:^|\s)(?:\d+(?:ম|য়|য়|র্থ|ষ্ঠ)?|প্রথম|দ্বিতীয়|দ্বিতীয়|তৃতীয়|তৃতীয়|চতুর্থ|১ম|২য়|২য়|৩য়|৩য়|step\s*\d+|phase\s*\d+)\s*(?:ধাপ|ধাপে|সংগ্রহ|পর্যায়|পর্যায়)/i.test(s);
};

// Parse message in EXACT original line order, supporting multi-phase headers ("২য় ধাপে সংগ্রহ করুন")
const parseMessagePhasesOffline = (messageText, medicines) => {
  const rawLines = String(messageText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const compiledMeds = (medicines || [])
    .map((med) => {
      const normMed = normalizeCode(med.code);
      if (!normMed) return null;
      const chars = String(med.code || '')
        .trim()
        .split(/[\s\-_/]+/)
        .filter(Boolean)
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const patternStr = `(?<![a-zA-Z0-9])${chars.join('[\\s\\-_\\/]*')}(?![a-zA-Z0-9])`;
      try {
        return { med, re: new RegExp(patternStr, 'i') };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => (b.med.code || '').length - (a.med.code || '').length);

  const phases = [{ label: '১ম ধাপ', items: [] }];

  for (const rawLine of rawLines) {
    if (isPhaseHeaderLine(rawLine)) {
      const current = phases[phases.length - 1];
      if (current.items.length === 0 && phases.length === 1) {
        current.label = rawLine.slice(0, 40);
      } else {
        phases.push({ label: rawLine.slice(0, 40), items: [] });
      }
      continue;
    }

    const lineEn = toEn(rawLine);
    let matchedEntry = null;
    let matchObj = null;
    for (const entry of compiledMeds) {
      const m = entry.re.exec(lineEn);
      if (m) {
        matchedEntry = entry;
        matchObj = m;
        break;
      }
    }
    if (!matchedEntry || !matchObj) continue;

    const { med } = matchedEntry;
    const afterText = lineEn.slice(matchObj.index + matchObj[0].length, matchObj.index + matchObj[0].length + 40);
    const parsedQty = parseQuantityWithUnit(afterText);

    let bestVariant = med.variants?.[0];
    let bestQty = 1;
    if (med.variants && med.variants.length > 0 && parsedQty.unit) {
      let bestMatch = null;
      for (const v of med.variants) {
        const pv = parseQuantityWithUnit(v.label);
        if (pv.unit === parsedQty.unit && pv.qty > 0) {
          const ratio = parsedQty.qty / pv.qty;
          if (!bestMatch || Math.abs(Math.round(ratio) - ratio) < Math.abs(Math.round(bestMatch.ratio) - bestMatch.ratio)) {
            bestMatch = { variant: v, ratio };
          }
        }
      }
      if (bestMatch) {
        bestVariant = bestMatch.variant;
        bestQty = Math.max(1, Math.round(bestMatch.ratio));
      } else {
        bestQty = parsedQty.unit === 'pcs' ? Math.max(1, Math.round(parsedQty.rawValue)) : 1;
      }
    }
    if (!bestVariant) continue;

    // Keep exact original serial order (do NOT collapse duplicate lines into position 0)
    phases[phases.length - 1].items.push({
      medicineId: med.id,
      code: med.code,
      name: med.name || med.code,
      variantId: bestVariant.id,
      variantLabel: bestVariant.label,
      price: roundMoney(bestVariant.price),
      qty: bestQty,
      unitWeightG: Number(bestVariant.unitWeightG ?? med.unitWeightG ?? 0),
    });
  }

  return phases.filter((p) => p.items.length > 0);
};

const parseMessageOffline = (messageText, medicines) => {
  const phases = parseMessagePhasesOffline(messageText, medicines);
  const foundMap = new Map();
  let order = 0;
  for (const ph of phases) {
    for (const item of ph.items) {
      foundMap.set(`${order++}__${item.medicineId}__${item.variantId}`, item);
    }
  }
  return Array.from(foundMap.values());
};

// Online Gemini AI Parser (returns array of cart items, or throws to trigger offline fallback)
const parseMessageWithGemini = async (messageText, medicines, apiKey) => {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('NO_API_KEY');
  }
  const catalog = medicines.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name || '',
    variants: (m.variants || []).map((v) => ({
      id: v.id,
      label: v.label,
      price: v.price,
    })),
  }));

  const prompt = [
    'You are an assistant for a Bangladesh pharmacy/agro-medicine shop.',
    'Extract items from the customer message that match the provided inventory catalog.',
    'Match codes flexibly (case-insensitive, ignore extra spaces, dashes, or slashes like "S-7" == "s7", "J13/ 1" == "J13/1").',
    'Ignore spelling mistakes in Bengali units (e.g., গ্রাস -> গ্রাম).',
    'Return ONLY a JSON array of objects: [{"medicineId":"...","variantId":"...","qty":1}].',
    'If a variant quantity is repeated multiple times in the message, sum the quantities.',
    'If nothing matches, return [].',
    '',
    'INVENTORY CATALOG:',
    JSON.stringify(catalog),
    '',
    'CUSTOMER MESSAGE:',
    messageText,
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey.trim(),
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`GEMINI_HTTP_${resp.status}:${errText.slice(0, 120)}`);
  }

  const data = await resp.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) return [];

  const resultMap = new Map();
  for (const row of parsed) {
    const med = medicines.find((m) => m.id === row.medicineId);
    if (!med) continue;
    const variant = (med.variants || []).find((v) => v.id === row.variantId) || med.variants?.[0];
    if (!variant) continue;
    const qty = Math.max(1, Math.round(parseNum(row.qty) || 1));
    const key = `${med.id}__${variant.id}`;
    if (resultMap.has(key)) {
      resultMap.get(key).qty += qty;
    } else {
      resultMap.set(key, {
        medicineId: med.id,
        code: med.code,
        name: med.name || med.code,
        variantId: variant.id,
        variantLabel: variant.label,
        price: roundMoney(variant.price),
        qty,
      });
    }
  }
  return Array.from(resultMap.values());
};

const storageService = {
  read(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  loadInitialState() {
    const existingMeds = this.read(STORAGE_KEYS.medicines, null);
    const existingCusts = this.read(STORAGE_KEYS.customers, null);
    const existingInvoices = this.read(STORAGE_KEYS.invoices, null);
    const existingRates = this.read(STORAGE_KEYS.deliverySettings, null);
    const existingShop = this.read(STORAGE_KEYS.shopInfo, null);
    const existingSync = this.read(STORAGE_KEYS.lastSync, null);

    const medicines = Array.isArray(existingMeds) ? existingMeds : SAMPLE_MEDICINES;
    const customers = Array.isArray(existingCusts) ? existingCusts : SAMPLE_CUSTOMERS;
    const invoices = Array.isArray(existingInvoices) ? existingInvoices : [];
    const deliverySettings = existingRates ? { ...DEFAULT_DELIVERY_SETTINGS, ...existingRates } : DEFAULT_DELIVERY_SETTINGS;
    const shopInfo = existingShop ? { ...DEFAULT_SHOP_INFO, ...existingShop } : DEFAULT_SHOP_INFO;

    if (!existingMeds) this.write(STORAGE_KEYS.medicines, medicines);
    if (!existingCusts) this.write(STORAGE_KEYS.customers, customers);
    if (!existingInvoices) this.write(STORAGE_KEYS.invoices, invoices);
    if (!existingRates) this.write(STORAGE_KEYS.deliverySettings, deliverySettings);
    if (!existingShop) this.write(STORAGE_KEYS.shopInfo, shopInfo);

    return {
      medicines,
      customers,
      invoices,
      deliverySettings,
      shopInfo,
      lastSync: existingSync || new Date().toISOString(),
    };
  },
};

// Generate guaranteed unique next invoice number (max existing + 1, min 101)
const getNextInvoiceNo = (invoicesList = []) => {
  let maxNo = 100;
  for (const inv of invoicesList || []) {
    const m = String(inv?.invoiceNo || '').match(/(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNo) maxNo = n;
    }
  }
  return `INV-${maxNo + 1}`;
};

// Build Bengali WhatsApp digital memo
const buildWhatsAppMemo = (invoice, shopInfo) => {
  const lines = [];
  lines.push(`*${shopInfo?.name || 'ফার্মেসি মেমো'}*`);
  if (shopInfo?.address) lines.push(shopInfo.address);
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push(`বিল নং: ${invoice.invoiceNo}`);
  if (invoice.phaseLabel) lines.push(`ধাপ: ${invoice.phaseLabel}`);
  lines.push(`তারিখ: ${formatDateBn(invoice.createdAt)}`);
  if (invoice.customerName) lines.push(`কাস্টমার: ${invoice.customerName}`);
  if (invoice.customerPhone) lines.push(`মোবাইল: ${toBn(invoice.customerPhone)}`);
  if (invoice.customerAddress) lines.push(`ঠিকানা: ${invoice.customerAddress}`);
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push('*ওষুধের তালিকা:*');
  invoice.items.forEach((item, idx) => {
    lines.push(
      `${toBn(idx + 1)}. ${item.name} (${item.code}) - ${item.variantLabel} × ${toBn(item.qty)} = ${formatTaka(item.price * item.qty)}`
    );
  });
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push(`ওষুধের মোট দাম: ${formatTaka(invoice.subtotal)}`);
  if ((Number(invoice.discountAmount) || 0) > 0) {
    lines.push(`ছাড়: - ${formatTaka(invoice.discountAmount)}`);
  }
  lines.push(`ডেলিভারি চার্জ: ${formatTaka(invoice.deliveryCharge)}`);
  if ((Number(invoice.advance) || 0) > 0) {
    lines.push(`জমা: - ${formatTaka(invoice.advance)}`);
  }
  lines.push(`*সর্বমোট বিল: ${formatTaka(invoice.grandTotal)}*`);
  const safeDue = Math.max(0, Number(invoice.due) || 0);
  const changeBack = Math.max(0, roundMoney((Number(invoice.advance) || 0) - (Number(invoice.grandTotal) || 0)));
  lines.push(`*বাকি / কন্ডিশন: ${formatTaka(safeDue)}*`);
  if (changeBack > 0) {
    lines.push(`ফেরত (ভাঙতি): ${formatTaka(changeBack)}`);
  }
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push('ধন্যবাদ! সুস্থ থাকুন।');
  return lines.join('\n');
};

// ==========================================
// 2.5 SMART WEIGHT, PACK OPTIMIZER & CANVAS MEMO IMAGE
// ==========================================
// Extract weight in grams from a variant label (1 kg = 1000g, 1 L/ml ≈ 1g)
const extractWeightGrams = (label, fallbackUnitWeightG = 0) => {
  const s = toEn(String(label || '')).toLowerCase().trim();
  // Match mg/এমজি first so "500mg" isn't confused with "500g"
  const mMg = s.match(/(\d+(?:\.\d+)?)\s*(এমজি|মি\.গ্রা\.|mg)/i);
  if (mMg) {
    const val = parseFloat(mMg[1]) || 0;
    return val > 0 ? Math.max(0, Math.round(val / 1000)) : 0;
  }
  const m = s.match(/(\d+(?:\.\d+)?)\s*(কে\.জি|কেজি|kg|গ্রাম|গ্রাঃ|জি|grm|gm|gram|g|লিটার|লিঃ|লি|litre|liter|ltr|l|মিলি|মি\.লি\.|মি\.লি|ml)/i);
  if (m) {
    const val = parseFloat(m[1]) || 0;
    const u = m[2];
    if (/^(কে\.জি|কেজি|kg|লিটার|লিঃ|লি|litre|liter|ltr|l)$/i.test(u)) return Math.round(val * 1000);
    return Math.round(val);
  }
  const fb = Math.max(0, Math.round(Number(fallbackUnitWeightG) || 0));
  if (fb > 0) return fb;
  // Bare number (e.g. "500", "100", "২৫০") with no non-weight unit word -> treat as grams
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    return Math.max(0, Math.round(parseFloat(s) || 0));
  }
  const hasNonWeightUnit = /(পিস|টা|টি|প্যাকেট|প্যাক|বোতল|বক্স|ডজন|pcs|pc|pkt|pack|box|piece|bottle)/i.test(s);
  if (!hasNonWeightUnit) {
    const bare = s.match(/^(\d+(?:\.\d+)?)(?:\s|$)/);
    if (bare) return Math.max(0, Math.round(parseFloat(bare[1]) || 0));
  }
  return 0;
};

// Calculate total medicine weight (grams) from cart items
const calculateCartMedicineWeightG = (items) => {
  return (items || []).reduce((sum, item) => {
    const unitG = extractWeightGrams(item.variantLabel, item.unitWeightG);
    return sum + unitG * (parseNum(item.qty) || 1);
  }, 0);
};

// Round up weight (in grams) to next 500g slab (minimum 1000g if > 0)
const roundUpTo500gSlab = (totalGrams) => {
  const g = Math.max(0, Number(totalGrams) || 0);
  if (g <= 0) return 0;
  if (g <= 1000) return 1000;
  return Math.ceil(g / 500) * 500;
};

// Greedy Pack Optimizer: given a medicine and requested amount in g/ml, pick largest packs first
const optimizeMedicinePacks = (med, targetAmount, targetUnit) => {
  const variants = (med?.variants || [])
    .map((v) => {
      const pv = parseQuantityWithUnit(v.label);
      return { variant: v, unit: pv.unit, size: pv.qty, price: roundMoney(v.price) };
    })
    .filter((x) => x.unit === targetUnit && x.size > 0)
    .sort((a, b) => b.size - a.size);

  if (variants.length === 0) return [];
  let remaining = Math.round(targetAmount);
  const picks = [];

  for (const v of variants) {
    if (remaining <= 0) break;
    const count = Math.floor(remaining / v.size);
    if (count > 0) {
      picks.push({ variant: v.variant, qty: count });
      remaining -= count * v.size;
    }
  }
  // If a tiny remainder is left, round up with the smallest pack
  if (remaining > 0) {
    const smallest = variants[variants.length - 1];
    const existing = picks.find((p) => p.variant.id === smallest.variant.id);
    if (existing) existing.qty += 1;
    else picks.push({ variant: smallest.variant, qty: 1 });
  }
  return picks;
};

// Generate a clean white-paper Invoice PNG image using HTML5 Canvas (100% offline)
const generateInvoiceMemoCanvasBlob = (invoice, shopInfo) =>
  new Promise((resolve, reject) => {
    try {
      const items = invoice?.items || [];
      const width = 760;
      const lineH = 38;
      const headerH = 220;
      const tableHeaderH = 44;
      const rowsH = Math.max(1, items.length) * lineH;
      const summaryH = 290;
      const footerH = 70;
      const height = headerH + tableHeaderH + rowsH + summaryH + footerH;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      // White paper background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // Subtle outer border
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, width - 24, height - 24);

      // Header
      let y = 58;
      ctx.fillStyle = '#059669';
      ctx.font = 'bold 34px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shopInfo?.name || 'জিও ফার্মেসি', width / 2, y);

      y += 32;
      ctx.fillStyle = '#4B5563';
      ctx.font = '18px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      if (shopInfo?.address) {
        ctx.fillText(shopInfo.address, width / 2, y);
        y += 26;
      }
      if (shopInfo?.phone) {
        ctx.fillText(`মোবাইল: ${toBn(shopInfo.phone)}`, width / 2, y);
        y += 26;
      }

      // Divider
      y += 10;
      ctx.strokeStyle = '#D1D5DB';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(width - 36, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Invoice Meta & Customer
      y += 28;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 18px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.fillText(`বিল নং: ${invoice.invoiceNo}${invoice.phaseLabel ? ` • ${invoice.phaseLabel}` : ''}`, 36, y);
      ctx.textAlign = 'right';
      ctx.font = '16px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.fillStyle = '#4B5563';
      ctx.fillText(formatDateBn(invoice.createdAt), width - 36, y);

      y += 28;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1F2937';
      ctx.font = '17px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.fillText(`কাস্টমার: ${invoice.customerName || 'নগদ কাস্টমার'}${invoice.customerPhone ? `  |  মোবাইল: ${toBn(invoice.customerPhone)}` : ''}`, 36, y);
      if (invoice.customerAddress) {
        y += 24;
        ctx.fillStyle = '#4B5563';
        ctx.font = '16px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
        ctx.fillText(`ঠিকানা: ${invoice.customerAddress}`, 36, y);
      }

      // Table Header
      y = headerH;
      ctx.fillStyle = '#ECFDF5';
      ctx.fillRect(36, y, width - 72, tableHeaderH);
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 1;
      ctx.strokeRect(36, y, width - 72, tableHeaderH);

      ctx.fillStyle = '#065F46';
      ctx.font = 'bold 17px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('ওষুধের বিবরণ', 48, y + 28);
      ctx.textAlign = 'center';
      ctx.fillText('পরিমাণ', width - 210, y + 28);
      ctx.textAlign = 'right';
      ctx.fillText('মোট টাকা', width - 48, y + 28);

      // Table Rows
      y += tableHeaderH;
      items.forEach((item, idx) => {
        if (idx % 2 === 1) {
          ctx.fillStyle = '#F9FAFB';
          ctx.fillRect(36, y, width - 72, lineH);
        }
        ctx.fillStyle = '#111827';
        ctx.font = '16px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${item.name} (${item.code}) - ${item.variantLabel}`, 48, y + 25);
        ctx.textAlign = 'center';
        ctx.fillText(`× ${toBn(item.qty)}`, width - 210, y + 25);
        ctx.textAlign = 'right';
        ctx.font = 'bold 16px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
        ctx.fillText(formatTaka(item.price * item.qty), width - 48, y + 25);
        y += lineH;
      });

      // Summary Divider
      y += 14;
      ctx.strokeStyle = '#D1D5DB';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(width - 36, y);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawRow = (label, value, bold = false, color = '#111827', size = 18) => {
        y += 30;
        ctx.font = `${bold ? 'bold ' : ''}${size}px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.fillText(label, 36, y);
        ctx.textAlign = 'right';
        ctx.fillText(value, width - 36, y);
      };

      drawRow('ওষুধের মোট দাম:', formatTaka(invoice.subtotal));
      if ((Number(invoice.discountAmount) || 0) > 0) {
        drawRow('ছাড়:', `- ${formatTaka(invoice.discountAmount)}`, false, '#059669');
      }
      drawRow('ডেলিভারি চার্জ:', formatTaka(invoice.deliveryCharge));
      if ((Number(invoice.advance) || 0) > 0) {
        drawRow('জমা:', `- ${formatTaka(invoice.advance)}`, true, '#059669');
      }

      // Total highlight bar
      y += 16;
      ctx.fillStyle = '#059669';
      ctx.fillRect(36, y, width - 72, 46);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 21px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('সর্বমোট বিল', 52, y + 30);
      ctx.textAlign = 'right';
      ctx.fillText(formatTaka(invoice.grandTotal), width - 52, y + 30);
      y += 46;

      const safeDuePng = Math.max(0, Number(invoice.due) || 0);
      const changeBackPng = Math.max(0, roundMoney((Number(invoice.advance) || 0) - (Number(invoice.grandTotal) || 0)));
      drawRow('বাকি / কন্ডিশন:', formatTaka(safeDuePng), true, safeDuePng > 0 ? '#DC2626' : '#059669', 19);
      if (changeBackPng > 0) {
        drawRow('ফেরত (ভাঙতি):', formatTaka(changeBackPng), false, '#059669', 17);
      }

      // Footer
      y += 38;
      ctx.fillStyle = '#6B7280';
      ctx.font = '16px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ধন্যবাদ! সুস্থ থাকুন।', width / 2, y);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('ছবি তৈরি করা যায়নি'));
      }, 'image/png');
    } catch (err) {
      reject(err);
    }
  });

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

const isNativeCapacitor = () =>
  Boolean(typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

const shareOrDownloadMemoImage = async (invoice, shopInfo, showToast) => {
  try {
    const blob = await generateInvoiceMemoCanvasBlob(invoice, shopInfo);
    const fileName = `${invoice.invoiceNo || 'memo'}-${Date.now()}.png`;

    // 1. Native Android Capacitor APK: write to CACHE & open native Share Sheet (WhatsApp / RawBT / Print)
    if (isNativeCapacitor()) {
      const Filesystem = window.Capacitor?.Plugins?.Filesystem;
      const Share = window.Capacitor?.Plugins?.Share;
      if (Filesystem && Share) {
        const base64Data = await blobToBase64(blob);
        const saved = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: 'CACHE',
        });
        await Share.share({
          title: `${shopInfo?.name || 'জিও ফার্মেসি'} - ${invoice.invoiceNo}`,
          text: `বিল নং: ${invoice.invoiceNo} | সর্বমোট: ${formatTaka(invoice.grandTotal)}`,
          url: saved.uri,
          dialogTitle: 'মেমো শেয়ার বা প্রিন্ট করুন',
        });
        if (showToast) showToast('শেয়ার মেনু খোলা হয়েছে!');
        return;
      }
      if (showToast) {
        showToast('APK-তে শেয়ার করতে @capacitor/filesystem ও @capacitor/share ইনস্টল করুন', 'error');
      }
      return;
    }

    // 2. Mobile browser Web Share API (PNG directly to WhatsApp)
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `${shopInfo?.name || 'জিও ফার্মেসি'} - ${invoice.invoiceNo}`,
        text: `বিল নং: ${invoice.invoiceNo} | সর্বমোট: ${formatTaka(invoice.grandTotal)}`,
        files: [file],
      });
      if (showToast) showToast('মেমো ছবি শেয়ার করা হয়েছে!');
      return;
    }

    // 3. Desktop browser download fallback
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (showToast) showToast('সাদা কাগজের মেমো ছবি (PNG) ডাউনলোড হয়েছে!');
  } catch (err) {
    if (err?.name !== 'AbortError' && showToast) {
      showToast('মেমো ছবি শেয়ার/তৈরি করতে সমস্যা হয়েছে', 'error');
    }
  }
};

// Word-wrap helper for 384px thermal canvas so Bengali/English text never truncates
const wrapCanvasText = (ctx, text, maxWidth) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
};

// High-contrast 58mm Thermal Printer PNG Generator (384px / 203 DPI for Rongta RPP02C & RawBT)
const generateThermalMemoCanvasBlob = async (invoice, shopInfo) => {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  const width = 384;
  const padX = 12;
  const contentW = width - padX * 2;
  const fontStack = `'Noto Sans Bengali', 'Hind Siliguri', 'Inter', system-ui, sans-serif`;

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d');

  const shopName = shopInfo?.name || 'জিও ফার্মেসি';
  const shopPhone = shopInfo?.phone || '';
  const shopAddress = shopInfo?.address || '';
  const custName = invoice.customerName || 'সাধারণ কাস্টমার';
  const custPhone = invoice.customerPhone || '';
  const custAddress = invoice.customerAddress || '';
  const dateStr = formatDateBn(invoice.createdAt || invoice.date || new Date().toISOString());
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discountAmount ?? invoice.discount ?? 0);
  const delivery = Number(invoice.deliveryCharge || 0);
  const grandTotal = Number(invoice.grandTotal || 0);
  const advance = Number(invoice.advance || 0);
  const rawDue = grandTotal - advance;
  const due = Math.max(0, rawDue);
  const change = rawDue < 0 ? Math.abs(rawDue) : 0;

  // Dynamic height pre-calculation
  let estY = 18;
  mctx.font = `700 24px ${fontStack}`;
  const shopNameLines = wrapCanvasText(mctx, shopName, contentW);
  estY += shopNameLines.length * 30;
  mctx.font = `500 16px ${fontStack}`;
  const shopAddrLines = shopAddress ? wrapCanvasText(mctx, shopAddress, contentW) : [];
  estY += shopAddrLines.length * 22;
  if (shopPhone) estY += 22;
  estY += 16; // divider

  // Invoice meta
  estY += 24 + 22 + 12; // Bill No + Date
  mctx.font = `600 16px ${fontStack}`;
  const custNameLines = wrapCanvasText(mctx, `কাস্টমার: ${custName}`, contentW);
  estY += custNameLines.length * 22;
  if (custPhone) estY += 22;
  const custAddrLines = custAddress ? wrapCanvasText(mctx, `ঠিকানা: ${custAddress}`, contentW) : [];
  estY += custAddrLines.length * 22;
  estY += 16; // divider

  // Table header
  estY += 24 + 8;

  // 2-line stacked items
  const wrappedItems = items.map((item, idx) => {
    const title = `${idx + 1}. ${item.name || item.code || 'ওষুধ'}${item.code ? ` (${item.code})` : ''}`;
    mctx.font = `700 17px ${fontStack}`;
    const titleLines = wrapCanvasText(mctx, title, contentW);
    const qty = Number(item.qty || 1);
    const unitPrice = Number(item.price || 0);
    const computedTotal = unitPrice > 0 ? unitPrice * qty : Number(item.lineTotal ?? item.total ?? 0);
    const meta = `${item.variantLabel ? item.variantLabel + ' × ' : '× '}${qty}`;
    const amt = formatTaka(computedTotal);
    estY += titleLines.length * 23 + 24 + 10;
    return { titleLines, meta, amt };
  });

  estY += 14; // divider
  // Totals
  estY += 26; // subtotal
  if (discount > 0) estY += 26;
  if (delivery > 0) estY += 26;
  if (advance > 0) estY += 26;
  estY += 10 + 34; // divider + grand total
  if (due > 0) estY += 28;
  if (change > 0) estY += 28;
  estY += 16 + 24 + 26; // footer + bottom feed padding

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(240, Math.ceil(estY));
  const ctx = canvas.getContext('2d');

  // Pure white background, pure black ink for crisp thermal printing
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, canvas.height);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.textBaseline = 'top';

  let y = 16;
  const drawDashedLine = () => {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.stroke();
    ctx.restore();
    y += 12;
  };

  const drawSolidLine = (lw = 2) => {
    ctx.save();
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.stroke();
    ctx.restore();
    y += 10;
  };

  const drawSummaryRow = (label, value, bold = false, fontSize = 18) => {
    ctx.font = `${bold ? 700 : 600} ${fontSize}px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, padX, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, width - padX, y);
    y += fontSize + 9;
  };

  // Shop header
  ctx.textAlign = 'center';
  ctx.font = `700 24px ${fontStack}`;
  shopNameLines.forEach((line) => {
    ctx.fillText(line, width / 2, y);
    y += 30;
  });
  ctx.font = `500 16px ${fontStack}`;
  shopAddrLines.forEach((line) => {
    ctx.fillText(line, width / 2, y);
    y += 22;
  });
  if (shopPhone) {
    ctx.font = `700 16px ${fontStack}`;
    ctx.fillText(`মোবাইল: ${shopPhone}`, width / 2, y);
    y += 22;
  }
  y += 4;
  drawSolidLine(2);

  // Invoice meta
  ctx.textAlign = 'left';
  ctx.font = `700 17px ${fontStack}`;
  ctx.fillText(`বিল নং: ${invoice.invoiceNo || '-'}${invoice.phaseLabel ? ` (${invoice.phaseLabel})` : ''}`, padX, y);
  y += 24;
  ctx.font = `500 15px ${fontStack}`;
  ctx.fillText(`তারিখ: ${dateStr}`, padX, y);
  y += 22;
  ctx.font = `600 16px ${fontStack}`;
  custNameLines.forEach((line) => {
    ctx.fillText(line, padX, y);
    y += 22;
  });
  if (custPhone) {
    ctx.font = `500 16px ${fontStack}`;
    ctx.fillText(`ফোন: ${custPhone}`, padX, y);
    y += 22;
  }
  ctx.font = `500 15px ${fontStack}`;
  custAddrLines.forEach((line) => {
    ctx.fillText(line, padX, y);
    y += 22;
  });
  y += 4;
  drawDashedLine();

  // Item column header
  ctx.font = `700 15px ${fontStack}`;
  ctx.textAlign = 'left';
  ctx.fillText('ওষুধ / বিবরণ', padX, y);
  ctx.textAlign = 'right';
  ctx.fillText('মোট টাকা', width - padX, y);
  y += 22;
  drawSolidLine(1.5);

  // 2-line stacked items
  wrappedItems.forEach((it) => {
    ctx.textAlign = 'left';
    ctx.font = `700 17px ${fontStack}`;
    it.titleLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 23;
    });
    ctx.font = `500 16px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.fillText(it.meta, padX + 12, y);
    ctx.font = `700 17px ${fontStack}`;
    ctx.textAlign = 'right';
    ctx.fillText(it.amt, width - padX, y);
    y += 26;
  });

  drawDashedLine();

  // Clean summary: no discount %, no weight lines, advance BEFORE grand total
  drawSummaryRow('মোট ওষুধের দাম', formatTaka(subtotal), false, 17);
  if (discount > 0) drawSummaryRow('ছাড়', `- ${formatTaka(discount)}`, false, 17);
  if (delivery > 0) drawSummaryRow('ডেলিভারি চার্জ', formatTaka(delivery), false, 17);
  if (advance > 0) drawSummaryRow('জমা', `- ${formatTaka(advance)}`, false, 17);

  y += 4;
  drawSolidLine(2);
  drawSummaryRow('সর্বমোট বিল', formatTaka(grandTotal), true, 21);

  if (due > 0) {
    drawSummaryRow('বাকি / কন্ডিশন', formatTaka(due), true, 18);
  }
  if (change > 0) {
    drawSummaryRow('ফেরত (ভাঙতি)', formatTaka(change), true, 18);
  }

  y += 4;
  drawDashedLine();

  // Footer
  ctx.textAlign = 'center';
  ctx.font = `700 16px ${fontStack}`;
  ctx.fillText('ধন্যবাদ, আবার আসবেন!', width / 2, y);

  // Trim extra blank white space at the bottom to save 58mm thermal roll paper
  const finalHeight = Math.min(canvas.height, Math.max(200, Math.ceil(y + 38)));
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = finalHeight;
  const octx = outCanvas.getContext('2d');
  octx.fillStyle = '#FFFFFF';
  octx.fillRect(0, 0, width, finalHeight);
  octx.drawImage(canvas, 0, 0, width, finalHeight, 0, 0, width, finalHeight);

  // Convert anti-aliased gray pixels to pure 1-bit black/white so 58mm thermal printers (RawBT / Rongta RPP02C) print razor sharp
  try {
    const imgData = octx.getImageData(0, 0, outCanvas.width, outCanvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = lum < 185 ? 0 : 255;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    octx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback if getImageData is blocked
  }

  return new Promise((resolve, reject) => {
    outCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Thermal canvas blob failed'));
    }, 'image/png');
  });
};

const shareOrDownloadThermalImage = async (invoice, shopInfo, showToast) => {
  try {
    const blob = await generateThermalMemoCanvasBlob(invoice, shopInfo);
    const fileName = `${invoice.invoiceNo || 'memo'}-58mm-${Date.now()}.png`;

    if (isNativeCapacitor()) {
      const Filesystem = window.Capacitor?.Plugins?.Filesystem;
      const Share = window.Capacitor?.Plugins?.Share;
      if (Filesystem && Share) {
        const base64Data = await blobToBase64(blob);
        const saved = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: 'CACHE',
        });
        await Share.share({
          title: `${shopInfo?.name || 'জিও ফার্মেসি'} - 58mm (${invoice.invoiceNo})`,
          text: `58mm থার্মাল মেমো: ${invoice.invoiceNo}`,
          url: saved.uri,
          dialogTitle: 'RawBT বা থার্মাল প্রিন্টারে পাঠান',
        });
        if (showToast) showToast('58mm থার্মাল মেমো প্রিন্টের জন্য প্রস্তুত!');
        return;
      }
      if (showToast) {
        showToast('APK-তে প্রিন্ট শেয়ার করতে @capacitor/filesystem ও @capacitor/share লাগবে', 'error');
      }
      return;
    }

    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `${shopInfo?.name || 'জিও ফার্মেসি'} - 58mm (${invoice.invoiceNo})`,
        text: `58mm থার্মাল মেমো: ${invoice.invoiceNo}`,
        files: [file],
      });
      if (showToast) showToast('58mm থার্মাল মেমো শেয়ার করা হয়েছে!');
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (showToast) showToast('58mm থার্মাল মেমো (384px PNG) ডাউনলোড হয়েছে!');
  } catch (err) {
    if (err?.name !== 'AbortError' && showToast) {
      showToast('থার্মাল মেমো তৈরি করতে সমস্যা হয়েছে', 'error');
    }
  }
};

// Smart Print: on Capacitor APK opens 384px 58mm thermal PNG for RawBT / Android Print Service; on web calls window.print()
const handleSmartPrint = async (invoice, shopInfo, showToast) => {
  if (isNativeCapacitor()) {
    await shareOrDownloadThermalImage(invoice, shopInfo, showToast);
    return;
  }
  window.print();
};


// ==========================================
// 3. REUSABLE UI COMPONENTS
// ==========================================
function Toast({ toast, onClose }) {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[92%] max-w-sm animate-fade-in no-print">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
          isError
            ? 'bg-red-600 text-white border-red-700'
            : 'bg-emerald-700 text-white border-emerald-800'
        }`}
      >
        {isError ? <AlertCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
        <span className="flex-1 leading-snug">{toast.message}</span>
        <button onClick={onClose} className="p-0.5 rounded hover:bg-white/20" aria-label="বন্ধ করুন">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ConfirmModal({ open, title, message, confirmLabel = 'হ্যাঁ, মুছুন', cancelLabel = 'বাতিল', onConfirm, onCancel, danger = true }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 no-print" onClick={onCancel}>
      <div
        className="w-full max-w-xs bg-white rounded-2xl shadow-xl p-5 border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold text-gray-900 mb-1.5">{title}</h3>
        <p className="text-sm text-gray-600 mb-5 leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Print-ready Invoice Component (also used in Modal preview)
function InvoiceReceipt({ invoice, shopInfo }) {
  if (!invoice) return null;
  return (
    <div className="bg-white text-gray-900 p-4 rounded-xl border border-gray-200 text-sm">
      <div className="text-center border-b border-dashed border-gray-300 pb-3 mb-3">
        <h2 className="text-lg font-bold text-emerald-700">{shopInfo?.name || 'ফার্মেসি মেমো'}</h2>
        {shopInfo?.address && <p className="text-xs text-gray-600">{shopInfo.address}</p>}
        {shopInfo?.phone && <p className="text-xs text-gray-600">মোবাইল: {toBn(shopInfo.phone)}</p>}
      </div>

      <div className="flex justify-between items-center gap-2 text-xs text-gray-600 mb-2">
        <span><strong className="text-gray-800">বিল নং:</strong> {invoice.invoiceNo}</span>
        {invoice.phaseLabel && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
            {invoice.phaseLabel}
          </span>
        )}
        <span>{formatDateBn(invoice.createdAt)}</span>
      </div>

      {(invoice.customerName || invoice.customerPhone || invoice.customerAddress) && (
        <div className="bg-gray-50 rounded-lg p-2.5 mb-3 text-xs space-y-0.5 border border-gray-100">
          {invoice.customerName && <p><strong>কাস্টমার:</strong> {invoice.customerName}</p>}
          {invoice.customerPhone && <p><strong>ফোন:</strong> {toBn(invoice.customerPhone)}</p>}
          {invoice.customerAddress && <p><strong>ঠিকানা:</strong> {invoice.customerAddress}</p>}
        </div>
      )}

      <table className="w-full text-xs mb-3 border-collapse">
        <thead>
          <tr className="border-y border-gray-300 text-gray-700">
            <th className="py-1.5 text-left font-semibold">ওষুধ</th>
            <th className="py-1.5 text-center font-semibold">পরিমাণ</th>
            <th className="py-1.5 text-right font-semibold">মোট</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {invoice.items.map((item, idx) => (
            <tr key={`${item.medicineId}_${item.variantId}_${idx}`}>
              <td className="py-2 pr-1">
                <div className="font-semibold text-gray-900">{item.name}</div>
                <div className="text-[11px] text-gray-500">
                  {item.code} • {item.variantLabel} ({formatTaka(item.price)})
                </div>
              </td>
              <td className="py-2 text-center font-medium">{toBn(item.qty)}</td>
              <td className="py-2 text-right font-semibold">{formatTaka(item.price * item.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-dashed border-gray-300 pt-2.5 space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-600">ওষুধের মোট দাম</span>
          <span className="font-semibold">{formatTaka(invoice.subtotal)}</span>
        </div>
        {(Number(invoice.discountAmount) || 0) > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>ছাড়</span>
            <span>- {formatTaka(invoice.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-600">ডেলিভারি চার্জ</span>
          <span className="font-semibold">{formatTaka(invoice.deliveryCharge)}</span>
        </div>
        {(Number(invoice.advance) || 0) > 0 && (
          <div className="flex justify-between text-emerald-700 font-medium">
            <span>জমা</span>
            <span>- {formatTaka(invoice.advance)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-gray-200 pt-1.5 mt-1">
          <span>সর্বমোট বিল</span>
          <span>{formatTaka(invoice.grandTotal)}</span>
        </div>
        <div className={`flex justify-between text-sm font-bold ${Math.max(0, Number(invoice.due) || 0) > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
          <span>বাকি / কন্ডিশন</span>
          <span>{formatTaka(Math.max(0, Number(invoice.due) || 0))}</span>
        </div>
        {(Number(invoice.advance) || 0) > (Number(invoice.grandTotal) || 0) && (
          <div className="flex justify-between text-xs font-bold text-emerald-700">
            <span>ফেরত (ভাঙতি)</span>
            <span>{formatTaka(roundMoney((Number(invoice.advance) || 0) - (Number(invoice.grandTotal) || 0)))}</span>
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-gray-500 mt-4 pt-2 border-t border-gray-100">
        আপনার সুস্থতাই আমাদের কাম্য • ধন্যবাদ
      </p>
    </div>
  );
}

// ==========================================
// 4. SCREEN 1: HOME & MEDICINE INVENTORY
// ==========================================
function HomeScreen({ medicines, deliverySettings = DEFAULT_DELIVERY_SETTINGS, featureFlags = DEFAULT_FEATURE_FLAGS, onSaveMedicine, onDeleteMedicine, onSmartParseMessage, isParsingMessage, showToast, lastSync }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [stock, setStock] = useState('');
  const [trackStock, setTrackStock] = useState(true);
  const [unitWeightG, setUnitWeightG] = useState('');
  const [image, setImage] = useState('');
  const [variants, setVariants] = useState([{ id: generateId('var'), label: '', price: '' }]);
  const [isOcrRunning, setIsOcrRunning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [useAiParser, setUseAiParser] = useState(false);

  const fileInputRef = useRef(null);

  const filteredMedicines = useMemo(
    () => smartSearchMedicines(medicines, searchQuery),
    [medicines, searchQuery]
  );

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setStock('');
    setTrackStock(true);
    setUnitWeightG('');
    setImage('');
    setVariants([{ id: generateId('var'), label: '', price: '' }]);
    setOcrStatus('');
    setIsOcrRunning(false);
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingId(med.id);
    setCode(med.code);
    setName(med.name);
    setStock(med.stock !== undefined && med.stock !== null ? String(med.stock) : '');
    setTrackStock(med.trackStock !== false);
    setUnitWeightG(med.unitWeightG ? String(med.unitWeightG) : '');
    setImage(med.image || '');
    setVariants(
      med.variants && med.variants.length > 0
        ? med.variants.map((v) => ({ id: v.id || generateId('var'), label: v.label, price: String(v.price) }))
        : [{ id: generateId('var'), label: '', price: '' }]
    );
    setOcrStatus('');
    setIsModalOpen(true);
  };

  const handleVariantChange = (id, field, value) => {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)));
  };

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { id: generateId('var'), label: '', price: '' }]);
  };

  const removeVariantRow = (id) => {
    setVariants((prev) => (prev.length > 1 ? prev.filter((v) => v.id !== id) : prev));
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImage(dataUrl);
      setOcrStatus('ছবি যুক্ত হয়েছে। টেক্সট পড়তে "OCR স্ক্যান করুন" বাটনে ট্যাপ করুন।');
      showToast('ছবি সফলভাবে যুক্ত হয়েছে');
    } catch {
      showToast('ছবি প্রসেস করতে সমস্যা হয়েছে', 'error');
    }
    e.target.value = '';
  };

  const runOCRScan = async () => {
    if (!image) {
      showToast('প্রথমে ওষুধের ছবি আপলোড করুন', 'error');
      return;
    }
    setIsOcrRunning(true);
    setOcrStatus('OCR ইঞ্জিন লোড হচ্ছে...');
    try {
      const Tesseract = await loadTesseractScript();
      setOcrStatus('ছবি থেকে লেখা পড়া হচ্ছে...');
      const result = await Tesseract.recognize(image, 'eng+ben', {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setOcrStatus(`স্ক্যান চলছে... ${toBn(Math.round(m.progress * 100))}%`);
          }
        },
      });
      const rawText = result?.data?.text || '';
      const extracted = extractCodeAndNameFromOCR(rawText);
      if (extracted.code && !code.trim()) setCode(extracted.code);
      if (extracted.name && !name.trim()) setName(extracted.name);
      if (extracted.code || extracted.name) {
        setOcrStatus(`পাওয়া গেছে: ${extracted.code ? `কোড: ${extracted.code}` : ''} ${extracted.name ? `নাম: ${extracted.name}` : ''}`);
        showToast('OCR স্ক্যান সম্পন্ন হয়েছে!');
      } else {
        setOcrStatus('স্পষ্ট কোনো লেখা পাওয়া যায়নি। অনুগ্রহ করে হাতে লিখুন।');
        showToast('ছবিতে স্পষ্ট লেখা পাওয়া যায়নি', 'error');
      }
    } catch {
      setOcrStatus('ইন্টারনেট বা OCR লোড করতে সমস্যা হয়েছে। হাতে কোড ও নাম লিখুন।');
      showToast('OCR স্ক্যান করা যায়নি (হাতে টাইপ করুন)', 'error');
    } finally {
      setIsOcrRunning(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanCode = code.trim();
    const cleanName = name.trim();
    if (!cleanCode) {
      showToast('ওষুধের কোড অবশ্যই দিতে হবে', 'error');
      return;
    }
    const cleanVariants = variants
      .map((v) => ({
        id: v.id || generateId('var'),
        label: v.label.trim(),
        price: roundMoney(Math.max(0, parseNum(v.price))),
      }))
      .filter((v) => v.label || v.price > 0);

    const existingMed = editingId ? medicines.find((m) => m.id === editingId) : null;
    const parsedStock = stock.trim() === ''
      ? (existingMed && existingMed.stock !== undefined ? Number(existingMed.stock) : 0)
      : Math.max(0, Math.round(parseNum(stock)));

    onSaveMedicine({
      ...(existingMed || {}),
      id: editingId || generateId('med'),
      code: cleanCode.toUpperCase(),
      name: cleanName,
      image: image || '',
      stock: parsedStock,
      trackStock,
      unitWeightG: unitWeightG.trim() === '' ? 0 : Math.max(0, Math.round(parseNum(unitWeightG))),
      variants: cleanVariants,
      createdAt: existingMed?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, Boolean(editingId));

    setIsModalOpen(false);
    resetForm();
  };

  return (
    <div className="pb-24">
      {/* Top Header */}
      <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold tracking-tight leading-tight">ফার্মেসি কোড ও ইনভেন্টরি</h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="inline-flex items-center gap-1 bg-white/20 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">
                <Package className="w-3.5 h-3.5" />
                মোট ওষুধ: {toBn(medicines.length)}টি
              </span>
              <span className="inline-flex items-center gap-1 bg-emerald-700/80 text-emerald-50 text-[11px] font-medium px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" />
                অফলাইন সেভড
              </span>
            </div>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 bg-white text-emerald-700 hover:bg-emerald-50 active:scale-95 transition font-bold text-xs px-3 py-2 rounded-xl shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            নতুন ওষুধ
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mt-4">
          <Search className="w-4 h-4 text-emerald-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="কোড বা নাম লিখুন / মুখে বলুন..."
            className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-white text-gray-900 placeholder:text-gray-400 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 text-gray-400 hover:text-gray-600"
                aria-label="সার্চ ক্লিয়ার"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <SearchVoiceButton
              onResult={(spoken) => setSearchQuery(spoken)}
              showToast={showToast}
            />
          </div>
        </div>
      </header>

      {/* Compact Smart Message Parser Chat Bar */}
      {featureFlags?.smartMessageParser && (
      <div className="px-4 mt-3">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!messageInput.trim() || isParsingMessage) return;
            const ok = await onSmartParseMessage(messageInput, useAiParser);
            if (ok) setMessageInput('');
          }}
          className="flex items-end gap-1.5 bg-white rounded-3xl border border-emerald-200 shadow-sm p-1.5 pl-3 focus-within:ring-2 focus-within:ring-emerald-400 transition"
        >
          <textarea
            rows={1}
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="মেসেজ বা শিডিউল পেস্ট করুন..."
            className="flex-1 min-w-0 max-h-24 resize-none bg-transparent text-sm text-gray-900 placeholder:text-gray-400 py-2 focus:outline-none leading-snug"
          />
          <button
            type="button"
            onClick={() => setUseAiParser((prev) => !prev)}
            title={useAiParser ? 'Gemini AI চালু আছে (বন্ধ করতে ট্যাপ করুন)' : 'অফলাইন স্ক্যানার চালু আছে (AI চালু করতে ট্যাপ করুন)'}
            className={`w-9 h-9 rounded-full text-[11px] font-extrabold tracking-tight flex items-center justify-center shrink-0 transition active:scale-95 ${
              useAiParser
                ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-200'
                : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
            }`}
          >
            AI
          </button>
          <button
            type="submit"
            disabled={!messageInput.trim() || isParsingMessage}
            className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow-sm transition active:scale-95"
            aria-label="মেসেজ থেকে বিল তৈরি করুন"
          >
            {isParsingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
        <p className="text-[10px] text-gray-500 mt-1 px-2">
          {useAiParser
            ? 'AI মোড চালু: Gemini API দিয়ে নিখুঁতভাবে হিসাব হবে (নেট/লিমিট শেষ হলে অটো অফলাইন)'
            : 'অফলাইন মোড: কোড স্ক্যানার দিয়ে সাথে সাথে বিলে যোগ হবে'}
        </p>
      </div>
      )}

      {/* Saved Medicines List */}
      <div className={`px-4 mt-3 ${filteredMedicines.length === 0 ? '' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3'}`}>
        {filteredMedicines.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
            <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">কোনো ওষুধ পাওয়া যায়নি</p>
            <p className="text-xs text-gray-500 mt-1">
              {searchQuery ? 'অন্য কোড বা নাম লিখে চেষ্টা করুন।' : 'নতুন ওষুধ যোগ করতে নিচের "+" বাটনে ট্যাপ করুন।'}
            </p>
          </div>
        ) : (
          filteredMedicines.map((med) => (
            <div
              key={med.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 transition hover:border-emerald-200"
            >
              <div className="flex items-start gap-3">
                {/* Optional Thumbnail */}
                {med.image ? (
                  <img
                    src={med.image}
                    alt={med.name}
                    className="w-14 h-14 rounded-xl object-cover border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                    <Package className="w-6 h-6" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-md mb-1">
                        {med.code}
                      </span>
                      {med.name ? <h3 className="text-base font-bold text-gray-900 leading-snug truncate">{med.name}</h3> : <h3 className="text-sm font-medium text-gray-400 leading-snug italic">নাম নেই</h3>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditModal(med)}
                        className="p-2 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 active:scale-95 transition"
                        aria-label="এডিট করুন"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(med)}
                        className="p-2 rounded-lg text-red-600 bg-red-50 hover:bg-red-100 active:scale-95 transition"
                        aria-label="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Stock Badge & Quick +1 */}
                  {featureFlags?.stockTracking && deliverySettings?.stockEnabled !== false && med.trackStock !== false && (() => {
                    const st = getStockStatus(med.stock, deliverySettings?.lowStockLimit ?? 5, true);
                    const badgeCls =
                      st.level === 'out'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : st.level === 'low'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    return (
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeCls}`}>
                          {st.label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveMedicine(
                              {
                                ...med,
                                stock: Math.max(0, Number(med.stock ?? 0)) + 1,
                                updatedAt: new Date().toISOString(),
                              },
                              true
                            )
                          }
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gray-100 hover:bg-emerald-100 text-gray-700 hover:text-emerald-800 text-[10px] font-bold transition active:scale-95"
                          title="স্টক ১ পিস বাড়ান"
                        >
                          +1
                        </button>
                      </div>
                    );
                  })()}

                  {/* Custom Weight/Price Chips */}
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {(med.variants || []).length === 0 ? (
                      <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium px-2.5 py-1 rounded-lg">
                        পরিমাণ ও দাম এডিট করে দিন
                      </span>
                    ) : (
                      (med.variants || []).map((v) => (
                        <span
                          key={v.id}
                          className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 text-gray-800 text-xs font-medium px-2.5 py-1 rounded-lg"
                        >
                          {v.label && <span className="text-gray-600">{v.label}:</span>}
                          <span className="font-bold text-emerald-700">{formatTaka(v.price)}</span>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        <p className="text-center text-[11px] text-gray-400 pt-2">
          সর্বশেষ সংরক্ষণ: {formatDateBn(lastSync)}
        </p>
      </div>

      {/* Floating + Button */}
      <button
        onClick={openAddModal}
        className="fixed bottom-20 right-4 sm:right-[calc(50%-13.5rem)] z-30 w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-lg flex items-center justify-center transition no-print"
        aria-label="নতুন ওষুধ যোগ করুন"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Add / Edit Medicine Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="w-full max-w-md sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-emerald-600 text-white px-5 py-3.5 flex items-center justify-between z-10">
              <h2 className="text-base font-bold">
                {editingId ? 'ওষুধের তথ্য আপডেট করুন' : 'নতুন ওষুধ যোগ করুন'}
              </h2>
              <button
                onClick={() => { setIsModalOpen(false); resetForm(); }}
                className="p-1.5 rounded-full hover:bg-white/20"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {/* Image Upload & OCR Scan */}
              {featureFlags?.ocrScan && (
              <div className="bg-emerald-50/70 border border-dashed border-emerald-300 rounded-2xl p-3">
                <div className="flex items-center gap-3">
                  {image ? (
                    <div className="relative shrink-0">
                      <img src={image} alt="ওষুধ" className="w-16 h-16 rounded-xl object-cover border border-emerald-200" />
                      <button
                        type="button"
                        onClick={() => { setImage(''); setOcrStatus(''); }}
                        className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5 shadow"
                        aria-label="ছবি সরান"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                      <ImageIcon className="w-7 h-7" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-xs font-semibold text-emerald-900">ওষুধের পাতার ছবি ও OCR স্ক্যান (ঐচ্ছিক)</p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleImagePick}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-50"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        ছবি তুলুন / আপলোড
                      </button>
                      <button
                        type="button"
                        disabled={!image || isOcrRunning}
                        onClick={runOCRScan}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {isOcrRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanLine className="w-3.5 h-3.5" />}
                        OCR স্ক্যান করুন
                      </button>
                    </div>
                  </div>
                </div>
                {ocrStatus && (
                  <p className="text-[11px] text-emerald-800 mt-2 bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                    {ocrStatus}
                  </p>
                )}
              </div>
              )}

              {/* Code & Name */}
              <div className="grid grid-cols-5 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">ওষুধের কোড *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="যেমন: MED-105"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase"
                    required
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">ওষুধের নাম (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="না দিলেও হবে (কোড দিয়েই হিসাব হবে)"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Stock Quantity Input & Per-Medicine Tracking Toggle */}
              {featureFlags?.stockTracking && (
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-xs font-bold text-gray-800">এই ওষুধের স্টক ট্র্যাকিং</span>
                      <span className="text-[10px] text-gray-500">বন্ধ করলে স্টক ব্যাজ দেখাবে না বা বিল থেকে কাটবে না</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={trackStock}
                      onClick={() => setTrackStock((p) => !p)}
                      className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors ${trackStock ? 'bg-emerald-600' : 'bg-gray-300'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${trackStock ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  {trackStock && (
                    <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-gray-200/70">
                      <div>
                        <label className="block text-xs font-bold text-gray-800">স্টক পরিমাণ (পিস)</label>
                        <p className="text-[10px] text-gray-500">
                          {deliverySettings?.stockEnabled !== false
                            ? `লো-স্টক সতর্কতা: ${toBn(deliverySettings?.lowStockLimit ?? 5)} পিস বা কম`
                            : 'সেটিংসে স্টক ট্র্যাকিং বন্ধ আছে'}
                        </p>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        placeholder="0"
                        className="w-24 px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Optional Unit Weight (for non-weight items like কাগজ / ১ টা) */}
              <div className="flex items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-800">একক ওজন (গ্রাম) — ঐচ্ছিক</label>
                  <p className="text-[10px] text-gray-500">কাগজ / "১ টা" আইটেমের ওজন (না দিলে 0 g)</p>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={unitWeightG}
                  onChange={(e) => setUnitWeightG(e.target.value)}
                  placeholder="0"
                  className="w-24 px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Dynamic Custom Variants */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-800">পরিমাণ / ওজন ও দাম (ঐচ্ছিক)</label>
                  <span className="text-[11px] text-gray-500">{toBn(variants.length)}টি ধরণ</span>
                </div>

                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={v.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={v.label}
                        onChange={(e) => handleVariantChange(v.id, 'label', e.target.value)}
                        placeholder={`পরিমাণ / ওজন (যেমন: ১৫ গ্রাম)`}
                        className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <div className="relative w-28 shrink-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">৳</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={v.price}
                          onChange={(e) => handleVariantChange(v.id, 'price', e.target.value)}
                          placeholder="দাম"
                          className="w-full pl-6 pr-2.5 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVariantRow(v.id)}
                        disabled={variants.length === 1}
                        className="p-2.5 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-30 shrink-0"
                        aria-label={`ধরণ ${idx + 1} মুছুন`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addVariantRow}
                  className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-emerald-500 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold transition"
                >
                  <Plus className="w-4 h-4" />
                  আরও পরিমাণ ও দাম যোগ করুন
                </button>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); resetForm(); }}
                  className="px-4 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold text-sm hover:bg-gray-200"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
                >
                  <Save className="w-4 h-4" />
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="ওষুধ মুছে ফেলবেন?"
        message={`আপনি কি নিশ্চিত যে "${deleteTarget?.name} (${deleteTarget?.code})" তালিকা থেকে মুছে ফেলতে চান?`}
        onConfirm={() => {
          onDeleteMedicine(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ==========================================
// 5. SCREEN 2: CALCULATOR & BILLING
// ==========================================
function BillingScreen({
  medicines,
  customers,
  deliverySettings,
  shopInfo,
  featureFlags = DEFAULT_FEATURE_FLAGS,
  invoices = [],
  invoicesCount,
  cart,
  setCart,
  pendingAutofill = null,
  onClearPendingAutofill,
  editingInvoice = null,
  onCancelEditInvoice,
  onSaveInvoice,
  onSaveMedicine,
  showToast,
}) {
  const [medSearch, setMedSearch] = useState('');

  // Quick Add / Edit Medicine modal state (right inside Billing page)
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMedBase, setEditingMedBase] = useState(null);
  const [quickCode, setQuickCode] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickStock, setQuickStock] = useState('');
  const [quickTrackStock, setQuickTrackStock] = useState(true);
  const [quickUnitWeightG, setQuickUnitWeightG] = useState('');
  const [quickVariants, setQuickVariants] = useState([{ id: generateId('var'), label: '', price: '' }]);

  const openAddMedModal = (prefill = '') => {
    setEditingMedBase(null);
    setQuickCode(String(prefill || '').trim().toUpperCase());
    setQuickName('');
    setQuickStock('');
    setQuickTrackStock(true);
    setQuickUnitWeightG('');
    setQuickVariants([{ id: generateId('var'), label: '', price: '' }]);
    setMedModalOpen(true);
  };

  const openEditMedModal = (med) => {
    setEditingMedBase(med);
    setQuickCode(med.code || '');
    setQuickName(med.name || '');
    setQuickStock(med.stock !== undefined && med.stock !== null ? String(med.stock) : '');
    setQuickTrackStock(med.trackStock !== false);
    setQuickUnitWeightG(med.unitWeightG ? String(med.unitWeightG) : '');
    const existingVars = Array.isArray(med.variants) && med.variants.length > 0
      ? med.variants.map((v) => ({ id: v.id || generateId('var'), label: v.label || '', price: String(v.price ?? '') }))
      : [{ id: generateId('var'), label: '', price: '' }];
    setQuickVariants(existingVars);
    setMedModalOpen(true);
  };

  const closeMedModal = () => {
    setMedModalOpen(false);
    setEditingMedBase(null);
  };

  const handleQuickVariantChange = (idx, field, value) => {
    setQuickVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  };

  const handleAddQuickVariant = () => {
    setQuickVariants((prev) => [...prev, { id: generateId('var'), label: '', price: '' }]);
  };

  const handleRemoveQuickVariant = (idx) => {
    setQuickVariants((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleQuickMedSubmit = (e) => {
    e.preventDefault();
    const cleanedCode = quickCode.trim().toUpperCase();
    if (!cleanedCode) {
      showToast('ওষুধের কোড লিখুন!', 'error');
      return;
    }
    const normCode = normalizeCode(cleanedCode);
    const duplicate = medicines.find(
      (m) => normalizeCode(m.code) === normCode && (!editingMedBase || m.id !== editingMedBase.id)
    );
    if (duplicate) {
      showToast(`"${cleanedCode}" কোডটি ইতিমধ্যে তালিকায় আছে!`, 'error');
      return;
    }

    const cleanedVariants = quickVariants
      .filter((v) => v.label.trim() !== '' || String(v.price).trim() !== '')
      .map((v) => ({
        id: v.id || generateId('var'),
        label: v.label.trim(),
        price: roundMoney(Math.max(0, parseNum(v.price))),
      }));

    const isEdit = Boolean(editingMedBase);
    const payload = {
      ...(editingMedBase || {}),
      id: isEdit ? editingMedBase.id : generateId('med'),
      code: cleanedCode,
      name: quickName.trim(),
      variants: cleanedVariants,
      ...(quickStock.trim() !== '' ? { stock: Math.max(0, Math.round(parseNum(quickStock))) } : {}),
      trackStock: quickTrackStock,
      unitWeightG: quickUnitWeightG.trim() === '' ? 0 : Math.max(0, Math.round(parseNum(quickUnitWeightG))),
      createdAt: isEdit ? editingMedBase.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (onSaveMedicine) {
      onSaveMedicine(payload, isEdit);
    }
    if (!isEdit && medSearch.trim() === '') {
      setMedSearch(cleanedCode);
    }
    closeMedModal();
  };

  // Multi-phase billing tabs (same customer across phases, separate items/totals/memo per phase)
  const [phases, setPhases] = useState([{ id: 'phase_1', label: '১ম ধাপ', items: [] }]);
  const [activePhaseId, setActivePhaseId] = useState('phase_1');
  const activePhase = phases.find((p) => p.id === activePhaseId) || phases[0];

  const getPhaseLabel = (n) => {
    if (n === 1) return '১ম ধাপ';
    if (n === 2) return '২য় ধাপ';
    if (n === 3) return '৩য় ধাপ';
    return `${toBn(n)} তম ধাপ`;
  };

  // Sync active cart changes back into active phase snapshot
  useEffect(() => {
    setPhases((prev) => {
      const idx = prev.findIndex((p) => p.id === activePhaseId);
      if (idx === -1) return prev;
      if (prev[idx].items === cart) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], items: cart };
      return next;
    });
  }, [cart, activePhaseId]);

  const handleSwitchPhase = (targetId) => {
    if (targetId === activePhaseId) return;
    const saved = phases.map((p) => (p.id === activePhaseId ? { ...p, items: cart } : p));
    setPhases(saved);
    const target = saved.find((p) => p.id === targetId);
    setActivePhaseId(targetId);
    setCart(target ? target.items : []);
  };

  const handleAddPhase = () => {
    const newId = generateId('phase');
    const newLabel = getPhaseLabel(phases.length + 1);
    setPhases((prev) => [
      ...prev.map((p) => (p.id === activePhaseId ? { ...p, items: cart } : p)),
      { id: newId, label: newLabel, items: [] },
    ]);
    setActivePhaseId(newId);
    setCart([]);
  };

  const handleRenamePhase = (phaseId, nextLabel) => {
    setPhases((prev) => prev.map((p) => (p.id === phaseId ? { ...p, label: nextLabel } : p)));
  };

  const handleDeletePhase = (phaseId) => {
    if (phases.length <= 1) return;
    const remaining = phases.filter((p) => p.id !== phaseId);
    setPhases(remaining);
    if (phaseId === activePhaseId) {
      setActivePhaseId(remaining[0].id);
      setCart(remaining[0].items || []);
    }
  };

  // Customer fields
  const [custSearch, setCustSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [saveAsNewCustomer, setSaveAsNewCustomer] = useState(false);
  const [showCustDropdown, setShowCustDropdown] = useState(false);

  // Calculation inputs
  const [discountPercent, setDiscountPercent] = useState('');
  const [parcelWeight, setParcelWeight] = useState('');
  const [manualMedWeightG, setManualMedWeightG] = useState('');
  const [isMedWeightManual, setIsMedWeightManual] = useState(false);
  const [manualPackWeightG, setManualPackWeightG] = useState('');
  const [isPackWeightManual, setIsPackWeightManual] = useState(false);
  const [manualDeliveryOverride, setManualDeliveryOverride] = useState('');
  const [isDeliveryOverridden, setIsDeliveryOverridden] = useState(false);
  const [advancePaid, setAdvancePaid] = useState('');

  // Saved confirmation modal
  const [savedInvoiceModal, setSavedInvoiceModal] = useState(null);

  const matchingMedicines = useMemo(() => {
    if (!medSearch.trim()) return [];
    return smartSearchMedicines(medicines, medSearch);
  }, [medicines, medSearch]);

  const matchingCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    const qEn = toEn(q);
    if (!q) return customers.slice(0, 5);
    return customers.filter(
      (c) =>
        normalizeBnText(c.name || '').includes(normalizeBnText(q)) ||
        toEn(c.phone).includes(qEn)
    );
  }, [customers, custSearch]);

  const addToCart = (med, variant) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.medicineId === med.id && item.variantId === variant.id
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + 1 };
        return updated;
      }
      return [
        ...prev,
        {
          medicineId: med.id,
          code: med.code,
          name: med.name,
          variantId: variant.id,
          variantLabel: variant.label,
          price: roundMoney(variant.price),
          qty: 1,
          unitWeightG: Number(variant?.unitWeightG ?? med?.unitWeightG ?? 0),
        },
      ];
    });
    showToast(`${med.name} (${variant.label}) যোগ হয়েছে`);
  };

  const updateQty = (medicineId, variantId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.medicineId === medicineId && item.variantId === variantId) {
            return { ...item, qty: Math.max(1, item.qty + delta) };
          }
          return item;
        })
    );
  };

  const setExactQty = (medicineId, variantId, val) => {
    const qty = Math.max(1, Math.floor(parseNum(val) || 1));
    setCart((prev) =>
      prev.map((item) =>
        item.medicineId === medicineId && item.variantId === variantId ? { ...item, qty } : item
      )
    );
  };

  const removeFromCart = (medicineId, variantId) => {
    setCart((prev) =>
      prev.filter((item) => !(item.medicineId === medicineId && item.variantId === variantId))
    );
  };

  const selectCustomer = (cust) => {
    setSelectedCustomerId(cust.id);
    setCustName(cust.name);
    setCustPhone(cust.phone);
    setCustAddress(cust.address || '');
    setCustSearch('');
    setSaveAsNewCustomer(false);
    setShowCustDropdown(false);
  };

  // Calculations
  const subtotal = useMemo(
    () => roundMoney(cart.reduce((sum, item) => sum + item.price * item.qty, 0)),
    [cart]
  );

  const discPct = Math.max(0, Math.min(100, parseNum(discountPercent)));
  const discountAmount = useMemo(() => roundMoney((subtotal * discPct) / 100), [subtotal, discPct]);

  const autoMedWeightG = useMemo(() => calculateCartMedicineWeightG(cart), [cart]);
  const medicineWeightG = isMedWeightManual ? Math.max(0, Math.round(parseNum(manualMedWeightG))) : autoMedWeightG;
  const defaultPackAddG = Math.max(0, Math.round(parseNum(deliverySettings?.packagingWeightG ?? 250)));
  const autoPackWeightG = medicineWeightG > 0 ? medicineWeightG + defaultPackAddG : 0;
  const packagingWeightG = isPackWeightManual ? Math.max(0, Math.round(parseNum(manualPackWeightG))) : autoPackWeightG;
  const slabWeightG = useMemo(() => roundUpTo500gSlab(packagingWeightG), [packagingWeightG]);
  const slabWeightKg = slabWeightG > 0 ? slabWeightG / 1000 : 0;
  const weightNum = slabWeightKg > 0 ? slabWeightKg : Math.max(0, parseNum(parcelWeight));
  const autoDeliveryCharge = useMemo(
    () => calculateDeliveryCharge(weightNum, deliverySettings),
    [weightNum, deliverySettings]
  );

  const finalDeliveryCharge = isDeliveryOverridden
    ? roundMoney(Math.max(0, parseNum(manualDeliveryOverride)))
    : autoDeliveryCharge;

  const grandTotal = useMemo(
    () => roundMoney(Math.max(0, subtotal - discountAmount) + finalDeliveryCharge),
    [subtotal, discountAmount, finalDeliveryCharge]
  );

  const advanceNum = roundMoney(Math.max(0, parseNum(advancePaid)));
  const dueAmount = useMemo(() => Math.max(0, roundMoney(grandTotal - advanceNum)), [grandTotal, advanceNum]);
  const changeBackAmount = useMemo(() => Math.max(0, roundMoney(advanceNum - grandTotal)), [grandTotal, advanceNum]);

  // Apply auto-filled customer name/phone & multi-phase items from Smart Message Parser / AI
  useEffect(() => {
    if (!pendingAutofill) return;
    if (pendingAutofill.customerName) setCustName(pendingAutofill.customerName);
    if (pendingAutofill.customerPhone) setCustPhone(pendingAutofill.customerPhone);
    if (Array.isArray(pendingAutofill.phases) && pendingAutofill.phases.length > 0) {
      const builtPhases = pendingAutofill.phases.map((ph, idx) => ({
        id: generateId(`phase_${idx + 1}`),
        label: ph.label || getPhaseLabel(idx + 1),
        items: Array.isArray(ph.items) ? ph.items : [],
      }));
      setPhases(builtPhases);
      setActivePhaseId(builtPhases[0].id);
      setCart(builtPhases[0].items);
    }
    if (onClearPendingAutofill) onClearPendingAutofill();
  }, [pendingAutofill, onClearPendingAutofill, setCart]);

  // Populate BillingScreen whenever an invoice is selected for editing from History
  useEffect(() => {
    if (!editingInvoice) return;
    if (editingInvoice.phaseLabel) {
      handleRenamePhase(activePhaseId, editingInvoice.phaseLabel);
    }
    setSelectedCustomerId(editingInvoice.customerId || null);
    setCustName(editingInvoice.customerName === 'নগদ কাস্টমার' ? '' : (editingInvoice.customerName || ''));
    setCustPhone(editingInvoice.customerPhone || '');
    setCustAddress(editingInvoice.customerAddress || '');
    setCustSearch('');
    setSaveAsNewCustomer(false);
    setDiscountPercent(editingInvoice.discountPercent ? String(editingInvoice.discountPercent) : '');
    if (editingInvoice.medicineWeightG > 0) {
      setIsMedWeightManual(false);
      setManualMedWeightG('');
    }
    setIsPackWeightManual(false);
    setManualPackWeightG('');
    setIsDeliveryOverridden(true);
    setManualDeliveryOverride(String(editingInvoice.deliveryCharge ?? 0));
    setAdvancePaid(editingInvoice.advance ? String(editingInvoice.advance) : '');
  }, [editingInvoice]);

  const buildCurrentInvoiceObject = (invoiceNoOverride = null) => ({
    id: editingInvoice?.id || generateId('inv'),
    invoiceNo: invoiceNoOverride || editingInvoice?.invoiceNo || getNextInvoiceNo(invoices),
    createdAt: editingInvoice?.createdAt || new Date().toISOString(),
    dateKey: editingInvoice?.dateKey || getLocalDateKey(),
    customerId: selectedCustomerId,
    customerName: custName.trim() || 'নগদ কাস্টমার',
    customerPhone: custPhone.trim(),
    customerAddress: custAddress.trim(),
    phaseLabel: (activePhase?.label || '').trim(),
    items: cart.map((i) => ({ ...i })),
    subtotal,
    discountPercent: discPct,
    discountAmount,
    medicineWeightG,
    packagingWeightG,
    slabWeightKg,
    parcelWeight: weightNum,
    deliveryCharge: finalDeliveryCharge,
    status: editingInvoice?.status || 'pending',
    confirmedAt: editingInvoice?.confirmedAt,
    grandTotal,
    advance: advanceNum,
    due: dueAmount,
    updatedAt: editingInvoice ? new Date().toISOString() : undefined,
  });

  const clearBill = () => {
    setCart([]);
    setMedSearch('');
    setCustSearch('');
    setSelectedCustomerId(null);
    setCustName('');
    setCustPhone('');
    setCustAddress('');
    setSaveAsNewCustomer(false);
    setDiscountPercent('');
    setParcelWeight('');
    setManualMedWeightG('');
    setIsMedWeightManual(false);
    setManualPackWeightG('');
    setIsPackWeightManual(false);
    setManualDeliveryOverride('');
    setIsDeliveryOverridden(false);
    setAdvancePaid('');
    if (onCancelEditInvoice) onCancelEditInvoice();
    showToast('বিল ক্লিয়ার করা হয়েছে');
  };

  const handleSaveBill = () => {
    if (cart.length === 0) {
      showToast('প্রথমে অন্তত একটি ওষুধ নির্বাচন করুন', 'error');
      return;
    }
    const invoice = buildCurrentInvoiceObject();
    const shouldSaveCustomer = saveAsNewCustomer && !selectedCustomerId && (custName.trim() || custPhone.trim());
    const saved = onSaveInvoice(invoice, shouldSaveCustomer);
    setSavedInvoiceModal(saved);
  };

  const handleWhatsAppSend = (inv = null) => {
    const targetInv = inv || buildCurrentInvoiceObject();
    if (targetInv.items.length === 0) {
      showToast('WhatsApp-এ পাঠাতে অন্তত একটি ওষুধ যোগ করুন', 'error');
      return;
    }
    const phone = cleanPhoneForWhatsApp(targetInv.customerPhone);
    const text = encodeURIComponent(buildWhatsAppMemo(targetInv, shopInfo));
    const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePrint = () => {
    if (cart.length === 0 && !savedInvoiceModal) {
      showToast('প্রিন্ট করতে অন্তত একটি ওষুধ যোগ করুন', 'error');
      return;
    }
    handleSmartPrint(printInvoiceData, shopInfo, showToast);
  };

  const printInvoiceData = savedInvoiceModal || buildCurrentInvoiceObject();

  return (
    <div className="pb-28 lg:pb-8">
      {/* Header */}
      <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md no-print">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight">ক্যালকুলেটর ও বিলিং</h1>
            <p className="text-xs text-emerald-100 mt-0.5">কোড বা নাম লিখে ১ ট্যাপে ওষুধ যোগ করুন</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {cart.length > 0 && (
              <span className="bg-white/20 text-white text-[11px] font-bold px-2 py-1 rounded-full">
                {toBn(cart.length)}টি
              </span>
            )}
            {onSaveMedicine && (
              <button
                type="button"
                onClick={() => openAddMedModal(medSearch.trim())}
                className="inline-flex items-center gap-1 bg-white text-emerald-700 hover:bg-emerald-50 active:scale-95 text-[11px] font-bold px-2.5 py-1.5 rounded-full shadow-sm transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন ওষুধ
              </button>
            )}
          </div>
        </div>

        {editingInvoice && (
          <div className="mt-2.5 flex items-center justify-between gap-2 bg-amber-400/25 border border-amber-200/60 px-3 py-1.5 rounded-xl text-xs">
            <span className="font-bold text-white truncate">এডিট চলছে: {editingInvoice.invoiceNo}</span>
            {onCancelEditInvoice && (
              <button
                type="button"
                onClick={onCancelEditInvoice}
                className="text-[11px] font-bold underline text-amber-100 shrink-0"
              >
                বাতিল
              </button>
            )}
          </div>
        )}

        {/* Multi-Phase Billing Tabs */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {phases.map((ph) => {
            const isAct = ph.id === activePhaseId;
            return (
              <div
                key={ph.id}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 border transition ${
                  isAct
                    ? 'bg-white text-emerald-700 border-white shadow-sm'
                    : 'bg-emerald-700/60 text-emerald-50 border-emerald-400/40 hover:bg-emerald-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSwitchPhase(ph.id)}
                  className="whitespace-nowrap"
                >
                  {ph.label || 'ধাপ'} ({toBn(ph.id === activePhaseId ? cart.length : (ph.items?.length || 0))})
                </button>
                {phases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeletePhase(ph.id)}
                    className="opacity-70 hover:opacity-100"
                    aria-label="ধাপ মুছুন"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={handleAddPhase}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 bg-amber-400 text-amber-950 hover:bg-amber-300 shadow-sm whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            ধাপ যোগ করুন
          </button>
        </div>

        {/* Active Phase Name Editor */}
        <div className="mt-2 flex items-center gap-2 bg-emerald-700/40 rounded-xl px-2.5 py-1.5">
          <span className="text-[10px] font-semibold text-emerald-100 shrink-0">ধাপের নাম:</span>
          <input
            type="text"
            value={activePhase?.label || ''}
            onChange={(e) => handleRenamePhase(activePhaseId, e.target.value)}
            placeholder="যেমন: ১ম ধাপ / ২য় ধাপে সংগ্রহ করুন"
            className="flex-1 min-w-0 bg-transparent text-xs font-bold text-white placeholder:text-emerald-200/70 focus:outline-none"
          />
        </div>

        {/* Medicine Search */}
        <div className="relative mt-3.5">
          <Search className="w-4 h-4 text-emerald-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={medSearch}
            onChange={(e) => setMedSearch(e.target.value)}
            placeholder="ওষুধের কোড বা নাম লিখুন / মুখে বলুন..."
            className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-white text-gray-900 placeholder:text-gray-400 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
            {medSearch && (
              <button
                type="button"
                onClick={() => setMedSearch('')}
                className="p-1 text-gray-400 hover:text-gray-600"
                aria-label="সার্চ ক্লিয়ার"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <SearchVoiceButton
              onResult={(spoken) => setMedSearch(spoken)}
              showToast={showToast}
            />
          </div>
        </div>
      </header>

      <div className="px-4 mt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start no-print">
        <div className="lg:col-span-7 space-y-4 min-w-0">
        {/* Search Results with 1-Tap Chips */}
        {medSearch.trim() !== '' && (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span className="font-semibold text-emerald-800">খুঁজে পাওয়া ওষুধ ({toBn(matchingMedicines.length)}টি)</span>
              <span>দামে ট্যাপ করলে বিলে যোগ হবে</span>
            </div>
            {matchingMedicines.length === 0 ? (
              <div className="py-2 text-center space-y-2">
                <p className="text-xs text-gray-500">কোনো ওষুধ মেলেনি। চাইলে এখান থেকেই নতুন ওষুধ যোগ করুন।</p>
                {onSaveMedicine && (
                  <button
                    type="button"
                    onClick={() => openAddMedModal(medSearch.trim())}
                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    "{medSearch.trim()}" নতুন ওষুধ হিসেবে যোগ করুন
                  </button>
                )}
              </div>
            ) : (
              matchingMedicines.map((med) => (
                <div key={med.id} className="border-t border-gray-100 pt-2 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded shrink-0">
                        {med.code}
                      </span>
                      <span className="text-sm font-bold text-gray-900 truncate">{med.name}</span>
                    </div>
                    {onSaveMedicine && (
                      <button
                        type="button"
                        onClick={() => openEditMedModal(med)}
                        className="p-1.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 active:scale-95 transition shrink-0"
                        aria-label="এডিট করুন"
                        title="দাম/নাম এডিট করুন"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(!med.variants || med.variants.length === 0) ? (
                      <button
                        type="button"
                        onClick={() => addToCart(med, { id: 'v_default', label: '১ পিস', price: 0 })}
                        className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold px-3 py-1.5 rounded-xl transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>দাম সেট নেই (৳ ০)</span>
                      </button>
                    ) : (
                      med.variants.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => addToCart(med, v)}
                          className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white active:scale-95 text-emerald-900 border border-emerald-200 text-xs font-semibold px-3 py-1.5 rounded-xl transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {v.label && <span>{v.label}:</span>}
                          <span className="font-bold">{formatTaka(v.price)}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Quick browse suggestions if search empty and cart empty */}
        {medSearch.trim() === '' && cart.length === 0 && medicines.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5">
            <p className="text-xs font-bold text-gray-700 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              দ্রুত যোগ করুন (ট্যাপ করুন)
            </p>
            <div className="space-y-2.5">
              {medicines.slice(0, 3).map((med) => (
                <div key={med.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-bold bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded shrink-0">{med.code}</span>
                      <span className="text-xs font-bold text-gray-900 truncate">{med.name}</span>
                    </div>
                    {onSaveMedicine && (
                      <button
                        type="button"
                        onClick={() => openEditMedModal(med)}
                        className="p-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 active:scale-95 transition shrink-0"
                        aria-label="এডিট করুন"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {med.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => addToCart(med, v)}
                        className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-600 hover:text-white px-2.5 py-1 rounded-lg font-medium transition active:scale-95"
                      >
                        {v.label}: {formatTaka(v.price)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected Items List */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800">নির্বাচিত ওষুধের তালিকা</h2>
            <span className="text-xs font-semibold text-emerald-700">{toBn(cart.length)}টি</span>
          </div>

          {cart.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500">
              এখনো কোনো ওষুধ নির্বাচন করা হয়নি। উপরে সার্চ করে দামের বাটনে ট্যাপ করুন।
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {cart.map((item) => (
                <div key={`${item.medicineId}_${item.variantId}`} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                          {item.code}
                        </span>
                        <span className="text-sm font-bold text-gray-900 truncate">{item.name}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.variantLabel} • একক দাম: {formatTaka(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.medicineId, item.variantId)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      aria-label="আইটেম বাদ দিন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-gray-50">
                      <button
                        type="button"
                        onClick={() => updateQty(item.medicineId, item.variantId, -1)}
                        className="px-3 py-1.5 hover:bg-gray-200 text-gray-700 active:bg-gray-300"
                        aria-label="কমান"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.qty}
                        onChange={(e) => setExactQty(item.medicineId, item.variantId, e.target.value)}
                        className="w-11 text-center text-sm font-bold bg-white py-1.5 border-x border-gray-200 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateQty(item.medicineId, item.variantId, 1)}
                        className="px-3 py-1.5 hover:bg-gray-200 text-gray-700 active:bg-gray-300"
                        aria-label="বাড়ান"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-emerald-700">
                      {formatTaka(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        </div>

        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4 min-w-0">
        {/* Customer Selection (Auto-Search & Auto-Fill) */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600" />
              কাস্টমারের তথ্য
            </h2>
            {selectedCustomerId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId(null);
                  setCustName('');
                  setCustPhone('');
                  setCustAddress('');
                }}
                className="text-[11px] font-semibold text-red-600 hover:underline"
              >
                পরিবর্তন করুন
              </button>
            )}
          </div>

          {/* Search saved customers */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={custSearch}
              onFocus={() => setShowCustDropdown(true)}
              onChange={(e) => {
                setCustSearch(e.target.value);
                setShowCustDropdown(true);
              }}
              placeholder="কাস্টমারের নাম বা ফোন নম্বর..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {showCustDropdown && matchingCustomers.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl border border-gray-200 shadow-lg z-20 max-h-44 overflow-y-auto divide-y divide-gray-100">
                {matchingCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCustomer(c)}
                    className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">{toBn(c.phone)} {c.address ? `• ${c.address}` : ''}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowCustDropdown(false)}
                  className="w-full text-center text-xs text-gray-500 py-1.5 hover:bg-gray-50"
                >
                  বন্ধ করুন
                </button>
              </div>
            )}
          </div>

          {/* Direct editable fields */}
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={custName}
              onChange={(e) => { setCustName(e.target.value); setSelectedCustomerId(null); }}
              placeholder="নাম"
              className="px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="tel"
              value={custPhone}
              onChange={(e) => { setCustPhone(e.target.value); setSelectedCustomerId(null); }}
              placeholder="ফোন নম্বর"
              className="px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <input
            type="text"
            value={custAddress}
            onChange={(e) => setCustAddress(e.target.value)}
            placeholder="ঠিকানা (ঐচ্ছিক)"
            className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          {!selectedCustomerId && (
            <label className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAsNewCustomer}
                onChange={(e) => setSaveAsNewCustomer(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              নতুন কাস্টমার হিসেবে সেভ করুন
            </label>
          )}
        </section>

        {/* Automatic Calculation Card */}
        <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4 space-y-3">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-emerald-600" />
            বিলের হিসাব
          </h2>

          {/* Subtotal */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 font-medium">ওষুধের মোট দাম</span>
            <span className="font-bold text-gray-900">{formatTaka(subtotal)}</span>
          </div>

          {/* Discount % */}
          <div className="flex items-center justify-between gap-3">
            <label className="text-sm text-gray-600 font-medium shrink-0">ছাড় % (ঐচ্ছিক)</label>
            <div className="flex items-center gap-2">
              <div className="relative w-24">
                <input
                  type="text"
                  inputMode="decimal"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="০"
                  className="w-full pl-3 pr-7 py-1.5 rounded-lg border border-gray-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 font-bold">%</span>
              </div>
              <span className="text-xs font-bold text-emerald-700 min-w-[74px] text-right">
                - {formatTaka(discountAmount)}
              </span>
            </div>
          </div>

          {/* Parcel Weight (2 Separate Editable Lines) & Auto Delivery Charge */}
          <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 flex-wrap">
                <Truck className="w-4 h-4 text-emerald-600" />
                ওষুধের ওজন (g)
                {medicineWeightG > 0 && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    ≈ {(medicineWeightG / 1000).toFixed(2)} kg
                  </span>
                )}
              </label>
              <div className="flex items-center gap-1.5">
                {isMedWeightManual && (
                  <button
                    type="button"
                    onClick={() => { setIsMedWeightManual(false); setManualMedWeightG(''); }}
                    className="text-[10px] text-emerald-700 font-semibold underline"
                  >
                    অটো
                  </button>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  value={isMedWeightManual ? manualMedWeightG : String(autoMedWeightG)}
                  onChange={(e) => {
                    setIsMedWeightManual(true);
                    setManualMedWeightG(e.target.value);
                    setIsDeliveryOverridden(false);
                  }}
                  placeholder="0"
                  className="w-24 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-bold text-gray-700">
                প্যাকেটিংসহ (g) {slabWeightKg > 0 ? <span className="text-emerald-700">≈ {toBn(slabWeightKg)} kg</span> : null}
              </label>
              <div className="flex items-center gap-1.5">
                {isPackWeightManual && (
                  <button
                    type="button"
                    onClick={() => { setIsPackWeightManual(false); setManualPackWeightG(''); }}
                    className="text-[10px] text-emerald-700 font-semibold underline"
                  >
                    অটো
                  </button>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  value={isPackWeightManual ? manualPackWeightG : String(autoPackWeightG)}
                  onChange={(e) => {
                    setIsPackWeightManual(true);
                    setManualPackWeightG(e.target.value);
                    setIsDeliveryOverridden(false);
                  }}
                  placeholder="0"
                  className="w-24 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>
                ডেলিভারি চার্জ {isDeliveryOverridden ? '(ম্যানুয়াল)' : '(অটো)'}
              </span>
              <div className="flex items-center gap-2">
                {isDeliveryOverridden && (
                  <button
                    type="button"
                    onClick={() => { setIsDeliveryOverridden(false); setManualDeliveryOverride(''); }}
                    className="text-[11px] text-emerald-700 font-semibold underline"
                  >
                    অটো করুন
                  </button>
                )}
                <div className="relative w-24">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">৳</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={isDeliveryOverridden ? manualDeliveryOverride : String(autoDeliveryCharge)}
                    onChange={(e) => {
                      setIsDeliveryOverridden(true);
                      setManualDeliveryOverride(e.target.value);
                    }}
                    className="w-full pl-5 pr-2 py-1 rounded-lg border border-gray-300 bg-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
            <p className="text-[11px] text-gray-500">
              রেট: প্রথম ১ কেজি {formatTaka(deliverySettings.firstKgRate)}, অতিরিক্ত কেজি {formatTaka(deliverySettings.extraKgRate)}, ৫০০ গ্রাম {formatTaka(deliverySettings.extraHalfKgRate)}
            </p>
          </div>

          {/* Grand Total */}
          <div className="flex items-center justify-between bg-emerald-600 text-white px-3.5 py-3 rounded-xl">
            <span className="text-sm font-bold">সর্বমোট বিল</span>
            <span className="text-lg font-extrabold">{formatTaka(grandTotal)}</span>
          </div>

          {/* Advance / Paid */}
          <div className="flex items-center justify-between gap-3">
            <label className="text-sm text-gray-600 font-medium">অ্যাডভান্স / জমা (ঐচ্ছিক)</label>
            <div className="relative w-32">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">৳</span>
              <input
                type="text"
                inputMode="decimal"
                value={advancePaid}
                onChange={(e) => setAdvancePaid(e.target.value)}
                placeholder="০"
                className="w-full pl-6 pr-3 py-1.5 rounded-lg border border-gray-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Auto Due / COD */}
          <div
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
              dueAmount > 0
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="text-sm font-bold">বাকি / কন্ডিশন</span>
            <span className="text-base font-extrabold">{formatTaka(dueAmount)}</span>
          </div>
          {changeBackAmount > 0 && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <span>ফেরত (ভাঙতি)</span>
              <span>{formatTaka(changeBackAmount)}</span>
            </div>
          )}
        </section>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={clearBill}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-sm active:scale-[0.99] transition"
          >
            <RotateCcw className="w-4 h-4" />
            হিসাব ক্লিয়ার
          </button>
          <button
            type="button"
            onClick={handleSaveBill}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
          >
            <Save className="w-4 h-4" />
            বিল সেভ করুন
          </button>
          <button
            type="button"
            onClick={() => handleWhatsAppSend(null)}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp-এ পাঠান
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-gray-800 hover:bg-gray-900 text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট / PDF
          </button>
          {featureFlags?.whatsappPngMemo !== false && (
            <button
              type="button"
              onClick={() => {
                const inv = buildCurrentInvoiceObject();
                if (inv.items.length === 0) {
                  showToast('মেমো ছবি বানাতে অন্তত একটি ওষুধ যোগ করুন', 'error');
                  return;
                }
                shareOrDownloadMemoImage(inv, shopInfo, showToast);
              }}
              className="col-span-2 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
            >
              <ImageIcon className="w-4 h-4" />
              WhatsApp মেমো ছবি (760px PNG)
            </button>
          )}
          {featureFlags?.thermalPrint384 !== false && (
            <button
              type="button"
              onClick={() => {
                const inv = buildCurrentInvoiceObject();
                if (inv.items.length === 0) {
                  showToast('থার্মাল মেমো বানাতে অন্তত একটি ওষুধ যোগ করুন', 'error');
                  return;
                }
                shareOrDownloadThermalImage(inv, shopInfo, showToast);
              }}
              className="col-span-2 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-sm shadow-sm active:scale-[0.99] transition"
            >
              <Printer className="w-4 h-4" />
              58mm থার্মাল প্রিন্ট / RawBT (384px)
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Hidden Print-Only Area */}
      <div className="hidden print:block p-2">
        <InvoiceReceipt invoice={printInvoiceData} shopInfo={shopInfo} />
      </div>

      {/* Bill Saved Confirmation Modal */}
      {savedInvoiceModal && (
        <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                বিল সফলভাবে সেভ হয়েছে!
              </div>
              <button
                onClick={() => setSavedInvoiceModal(null)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <InvoiceReceipt invoice={savedInvoiceModal} shopInfo={shopInfo} />

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleWhatsAppSend(savedInvoiceModal)}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp-এ পাঠান
              </button>
              <button
                onClick={() => handleSmartPrint(savedInvoiceModal, shopInfo, showToast)}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gray-800 text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4" />
                প্রিন্ট / PDF
              </button>
              {featureFlags?.whatsappPngMemo !== false && (
                <button
                  onClick={() => shareOrDownloadMemoImage(savedInvoiceModal, shopInfo, showToast)}
                  className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold"
                >
                  <ImageIcon className="w-4 h-4" />
                  WhatsApp মেমো ছবি (760px PNG)
                </button>
              )}
              {featureFlags?.thermalPrint384 !== false && (
                <button
                  onClick={() => shareOrDownloadThermalImage(savedInvoiceModal, shopInfo, showToast)}
                  className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  58mm থার্মাল প্রিন্ট / RawBT (384px)
                </button>
              )}
            </div>
            <button
              onClick={() => {
                setSavedInvoiceModal(null);
                clearBill();
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
            >
              নতুন বিল শুরু করুন
            </button>
          </div>
        </div>
      )}

      {/* Quick Add / Edit Medicine Modal from Billing */}
      {medModalOpen && (
        <div className="fixed inset-0 z-[75] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="w-full max-w-md sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-emerald-600 text-white px-5 py-3.5 flex items-center justify-between z-10">
              <h2 className="text-base font-bold">
                {editingMedBase ? 'ওষুধের তথ্য আপডেট করুন' : 'নতুন ওষুধ যোগ করুন'}
              </h2>
              <button
                type="button"
                onClick={closeMedModal}
                className="p-1.5 rounded-full hover:bg-white/20"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickMedSubmit} className="p-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">কোড *</label>
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="যেমন: JS11"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">স্টক (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={quickStock}
                    onChange={(e) => setQuickStock(e.target.value)}
                    placeholder="যেমন: 10"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">ওষুধের নাম (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="ওষুধের নাম লিখুন..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">ওজন (g)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={quickUnitWeightG}
                    onChange={(e) => setQuickUnitWeightG(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {featureFlags?.stockTracking && (
                <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                  <div>
                    <span className="block text-xs font-bold text-gray-800">এই ওষুধের স্টক ট্র্যাকিং</span>
                    <span className="text-[10px] text-gray-500">বন্ধ থাকলে বিল থেকে স্টক কাটবে না</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={quickTrackStock}
                    onClick={() => setQuickTrackStock((p) => !p)}
                    className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors ${quickTrackStock ? 'bg-emerald-600' : 'bg-gray-300'}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${quickTrackStock ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">ওজন / পরিমাণ ও দাম</label>
                  <button
                    type="button"
                    onClick={handleAddQuickVariant}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন ওজন/দাম
                  </button>
                </div>

                {quickVariants.map((v, idx) => (
                  <div key={v.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={v.label}
                      onChange={(e) => handleQuickVariantChange(idx, 'label', e.target.value)}
                      placeholder="যেমন: 5kg / 1 পিস"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={v.price}
                      onChange={(e) => handleQuickVariantChange(idx, 'price', e.target.value)}
                      placeholder="৳ দাম"
                      className="w-24 px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    {quickVariants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuickVariant(idx)}
                        className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 shrink-0"
                        aria-label="ভ্যারিয়েন্ট মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeMedModal}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  {editingMedBase ? 'আপডেট করুন' : 'সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 6. SCREEN 3: CUSTOMERS DIRECTORY & PROFILES
// ==========================================
function CustomersScreen({
  customers,
  invoices,
  shopInfo,
  onSaveCustomer,
  onDeleteCustomer,
  showToast,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewingInvoice, setViewingInvoice] = useState(null);

  const customerStatsMap = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      map[c.id] = { totalPurchase: 0, totalPaid: 0, totalDue: 0, invoices: [] };
    });
    invoices.forEach((inv) => {
      const matched = customers.find(
        (c) =>
          (inv.customerId && c.id === inv.customerId) ||
          (inv.customerPhone && toEn(c.phone) === toEn(inv.customerPhone))
      );
      if (matched && map[matched.id]) {
        map[matched.id].totalPurchase = roundMoney(map[matched.id].totalPurchase + inv.grandTotal);
        map[matched.id].totalPaid = roundMoney(map[matched.id].totalPaid + inv.advance);
        map[matched.id].totalDue = roundMoney(map[matched.id].totalDue + Math.max(0, inv.due));
        map[matched.id].invoices.push(inv);
      }
    });
    Object.values(map).forEach((s) => {
      s.invoices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    });
    return map;
  }, [customers, invoices]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qEn = toEn(q);
    if (!q) return customers;
    return customers.filter(
      (c) => normalizeBnText(c.name || '').includes(normalizeBnText(q)) || toEn(c.phone || '').includes(qEn)
    );
  }, [customers, searchQuery]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setName('');
    setPhone('');
    setAddress('');
    setIsModalOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setName(cust.name);
    setPhone(cust.phone);
    setAddress(cust.address || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      showToast('কাস্টমারের নাম ও ফোন নম্বর দিন', 'error');
      return;
    }
    onSaveCustomer(
      {
        id: editingCustomer?.id || generateId('cust'),
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        createdAt: editingCustomer?.createdAt || new Date().toISOString(),
      },
      Boolean(editingCustomer)
    );
    setIsModalOpen(false);
  };

  const activeCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId)
    : null;

  const resendWhatsApp = (inv) => {
    const p = cleanPhoneForWhatsApp(inv.customerPhone);
    const text = encodeURIComponent(buildWhatsAppMemo(inv, shopInfo));
    window.open(p ? `https://wa.me/${p}?text=${text}` : `https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  // Dedicated Customer Profile View
  if (activeCustomer) {
    const stats = customerStatsMap[activeCustomer.id] || {
      totalPurchase: 0,
      totalPaid: 0,
      totalDue: 0,
      invoices: [],
    };
    const waPhone = cleanPhoneForWhatsApp(activeCustomer.phone);
    const telPhone = cleanPhoneForTel(activeCustomer.phone);

    return (
      <div className="pb-24">
        <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md no-print">
          <button
            onClick={() => setSelectedCustomerId(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            কাস্টমার তালিকায় ফিরুন
          </button>

          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold">{activeCustomer.name}</h1>
              <p className="text-sm text-emerald-50 flex items-center gap-1.5 mt-0.5">
                <Phone className="w-3.5 h-3.5" />
                {toBn(activeCustomer.phone)}
              </p>
              {activeCustomer.address && (
                <p className="text-xs text-emerald-100 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {activeCustomer.address}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => openEditModal(activeCustomer)}
                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white"
                aria-label="এডিট"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => setDeleteTarget(activeCustomer)}
                className="p-2 rounded-xl bg-red-500/80 hover:bg-red-600 text-white"
                aria-label="মুছে ফেলুন"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Call & WhatsApp Buttons */}
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <a
              href={`tel:${telPhone}`}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white text-emerald-700 font-bold text-sm shadow-sm"
            >
              <Phone className="w-4 h-4" />
              কল করুন
            </a>
            <a
              href={`https://wa.me/${waPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </header>

        <div className="px-4 mt-4 space-y-4 no-print">
          {/* 3 Summary Stat Cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-sm">
              <p className="text-[11px] font-medium text-gray-500">মোট কেনাকাটা</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{formatTaka(stats.totalPurchase)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 p-3 text-center shadow-sm">
              <p className="text-[11px] font-medium text-emerald-700">মোট জমা</p>
              <p className="text-sm font-bold text-emerald-700 mt-1">{formatTaka(stats.totalPaid)}</p>
            </div>
            <div className={`rounded-2xl border p-3 text-center shadow-sm ${stats.totalDue > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}>
              <p className={`text-[11px] font-medium ${stats.totalDue > 0 ? 'text-red-700' : 'text-gray-500'}`}>মোট বকেয়া</p>
              <p className={`text-sm font-bold mt-1 ${stats.totalDue > 0 ? 'text-red-600' : 'text-gray-800'}`}>
                {formatTaka(stats.totalDue)}
              </p>
            </div>
          </div>

          {/* Past Invoices */}
          <div>
            <h2 className="text-sm font-bold text-gray-800 mb-2.5">
              পূর্ববর্তী বিলসমূহ ({toBn(stats.invoices.length)}টি)
            </h2>
            {stats.invoices.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center text-xs text-gray-500">
                এই কাস্টমারের এখনো কোনো সংরক্ষিত বিল নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.invoices.map((inv) => (
                  <div key={inv.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-emerald-700">{inv.invoiceNo}</span>
                        <p className="text-[11px] text-gray-500 mt-0.5">{formatDateBn(inv.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">{formatTaka(inv.grandTotal)}</p>
                        {inv.due > 0 && (
                          <p className="text-[11px] font-bold text-red-600">বাকি: {formatTaka(inv.due)}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-100">
                      <button
                        onClick={() => setViewingInvoice(inv)}
                        className="flex-1 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700"
                      >
                        বিস্তারিত দেখুন
                      </button>
                      <button
                        onClick={() => resendWhatsApp(inv)}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 inline-flex items-center justify-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp মেমো
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4 no-print">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">কাস্টমারের তথ্য আপডেট</h3>
                <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">নাম *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">ফোন নম্বর *</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">ঠিকানা</label>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">সংরক্ষণ করুন</button>
              </form>
            </div>
          </div>
        )}

        {/* Invoice View Modal */}
        {viewingInvoice && (
          <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4 no-print">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-800">বিলের বিবরণ</h3>
                <button onClick={() => setViewingInvoice(null)}><X className="w-5 h-5 text-gray-500" /></button>
              </div>
              <InvoiceReceipt invoice={viewingInvoice} shopInfo={shopInfo} />
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => resendWhatsApp(viewingInvoice)}
                  className="py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </button>
                <button
                  onClick={() => handleSmartPrint(viewingInvoice, shopInfo, showToast)}
                  className="py-2.5 rounded-xl bg-gray-800 text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Printer className="w-4 h-4" /> প্রিন্ট
                </button>
                <button
                  onClick={() => shareOrDownloadMemoImage(viewingInvoice, shopInfo, showToast)}
                  className="py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <ImageIcon className="w-4 h-4" /> PNG (760px)
                </button>
                <button
                  onClick={() => shareOrDownloadThermalImage(viewingInvoice, shopInfo, showToast)}
                  className="py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Printer className="w-4 h-4" /> RawBT 58mm
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="hidden print:block p-2">
          <InvoiceReceipt invoice={viewingInvoice} shopInfo={shopInfo} />
        </div>

        <ConfirmModal
          open={Boolean(deleteTarget)}
          title="কাস্টমার মুছে ফেলবেন?"
          message={`"${deleteTarget?.name}" এর প্রোফাইল তালিকা থেকে মুছে ফেলতে চান?`}
          onConfirm={() => {
            onDeleteCustomer(deleteTarget.id);
            setDeleteTarget(null);
            setSelectedCustomerId(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    );
  }

  // Directory List View
  return (
    <div className="pb-24">
      <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold">কাস্টমার তালিকা</h1>
            <p className="text-xs text-emerald-100 mt-0.5">মোট কাস্টমার: {toBn(customers.length)} জন</p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-1 bg-white text-emerald-700 font-bold text-xs px-3 py-2 rounded-xl shadow-sm active:scale-95 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            নতুন কাস্টমার
          </button>
        </div>

        <div className="relative mt-3.5">
          <Search className="w-4 h-4 text-emerald-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম বা ফোন নম্বর দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white text-gray-900 placeholder:text-gray-400 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="px-4 mt-4 space-y-2.5">
        {filteredCustomers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
            <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">কোনো কাস্টমার পাওয়া যায়নি</p>
          </div>
        ) : (
          filteredCustomers.map((cust) => {
            const st = customerStatsMap[cust.id] || { totalPurchase: 0, totalDue: 0 };
            return (
              <button
                key={cust.id}
                onClick={() => setSelectedCustomerId(cust.id)}
                className="w-full text-left bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 hover:border-emerald-300 active:scale-[0.99] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-gray-900 truncate">{cust.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {toBn(cust.phone)}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                </div>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-100 text-xs">
                  <span className="text-gray-600">
                    মোট কেনাকাটা: <strong className="text-gray-900">{formatTaka(st.totalPurchase)}</strong>
                  </span>
                  <span className={st.totalDue > 0 ? 'text-red-600 font-bold' : 'text-emerald-700 font-semibold'}>
                    মোট বকেয়া: {formatTaka(st.totalDue)}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Add Customer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">+ নতুন কাস্টমার যোগ করুন</h3>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">কাস্টমারের নাম *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: রহিম আহমেদ"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">ফোন নম্বর *</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  placeholder="যেমন: 01712345678"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">ঠিকানা (ঐচ্ছিক)</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="যেমন: নতুন বাজার, চাঁদপুর"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                সংরক্ষণ করুন
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 7. SCREEN 4: SALES HISTORY
// ==========================================
function HistoryScreen({ invoices, shopInfo, onDeleteInvoice, onConfirmOrder, onCancelOrder, onEditInvoice, onGoToBilling, showToast }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [viewMode, setViewMode] = useState('today'); // 'today' | 'all'
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const todayKey = getLocalDateKey();

  const summary = useMemo(() => {
    const scoped =
      viewMode === 'today'
        ? invoices.filter((inv) => (inv.dateKey || getLocalDateKey(inv.createdAt)) === todayKey)
        : invoices;
    return {
      count: scoped.length,
      sales: roundMoney(scoped.reduce((s, inv) => s + (Number(inv.grandTotal) || 0), 0)),
      due: roundMoney(scoped.reduce((s, inv) => s + Math.max(0, Number(inv.due) || 0), 0)),
    };
  }, [invoices, todayKey, viewMode]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qEn = toEn(q);
    return [...invoices]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .filter((inv) => {
        if (dateFilter) {
          if ((inv.dateKey || getLocalDateKey(inv.createdAt)) !== dateFilter) return false;
        } else if (viewMode === 'today') {
          if ((inv.dateKey || getLocalDateKey(inv.createdAt)) !== todayKey) return false;
        }
        if (!q) return true;
        return (
          (inv.invoiceNo || '').toLowerCase().includes(q) ||
          (inv.invoiceNo || '').toLowerCase().includes(qEn) ||
          (inv.customerName || '').toLowerCase().includes(q) ||
          toEn(inv.customerPhone || '').includes(qEn)
        );
      });
  }, [invoices, searchQuery, dateFilter, viewMode, todayKey]);

  const resendWhatsApp = (inv) => {
    const p = cleanPhoneForWhatsApp(inv.customerPhone);
    const text = encodeURIComponent(buildWhatsAppMemo(inv, shopInfo));
    window.open(p ? `https://wa.me/${p}?text=${text}` : `https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="pb-24">
      <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md no-print">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold">বিক্রয় হিস্টোরি</h1>
            <p className="text-xs text-emerald-100 mt-0.5">আজকের ও পূর্ববর্তী সকল বিলের তালিকা</p>
          </div>
          {/* Today / All toggle */}
          <div className="inline-flex bg-white/15 p-0.5 rounded-xl border border-white/20 shrink-0">
            <button
              type="button"
              onClick={() => { setViewMode('today'); setDateFilter(''); }}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                viewMode === 'today' && !dateFilter
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-emerald-50 hover:bg-white/10'
              }`}
            >
              আজকের
            </button>
            <button
              type="button"
              onClick={() => { setViewMode('all'); setDateFilter(''); }}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                viewMode === 'all' && !dateFilter
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-emerald-50 hover:bg-white/10'
              }`}
            >
              সব
            </button>
          </div>
        </div>

        {/* Summary Banner */}
        <div className="grid grid-cols-3 gap-2 mt-3.5">
          <div className="bg-white/15 backdrop-blur rounded-xl p-2.5 text-center border border-white/20">
            <p className="text-[10px] text-emerald-100">
              {viewMode === 'today' ? 'আজকের মোট বিল' : 'সর্বমোট বিল'}
            </p>
            <p className="text-sm font-extrabold mt-0.5">{toBn(summary.count)}টি</p>
          </div>
          <div className="bg-white/15 backdrop-blur rounded-xl p-2.5 text-center border border-white/20">
            <p className="text-[10px] text-emerald-100">
              {viewMode === 'today' ? 'আজকের বিক্রি' : 'সর্বমোট বিক্রি'}
            </p>
            <p className="text-sm font-extrabold mt-0.5">{formatTaka(summary.sales)}</p>
          </div>
          <div className="bg-red-500/80 rounded-xl p-2.5 text-center border border-red-300/30">
            <p className="text-[10px] text-red-50">
              {viewMode === 'today' ? 'আজকের বকেয়া' : 'সর্বমোট বকেয়া'}
            </p>
            <p className="text-sm font-extrabold mt-0.5">{formatTaka(summary.due)}</p>
          </div>
        </div>
      </header>

      <div className="px-4 mt-4 space-y-3 no-print">
        {/* Filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বিল নং, নাম বা ফোন..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="relative">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-white border border-gray-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="তারিখ ফিল্টার"
            />
          </div>
        </div>

        {dateFilter && (
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs text-emerald-800">
            <span>তারিখ ফিল্টার: {toBn(dateFilter)}</span>
            <button onClick={() => setDateFilter('')} className="font-bold underline">সব দেখুন</button>
          </div>
        )}

        {/* Invoices List */}
        {filteredInvoices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
            <Receipt className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">কোনো বিল পাওয়া যায়নি</p>
            <p className="text-xs text-gray-500 mt-1 mb-4">নতুন বিল তৈরি করে সেভ করলে এখানে দেখা যাবে।</p>
            <button
              onClick={onGoToBilling}
              className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              <Calculator className="w-4 h-4" />
              বিলিং পেজে যান
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredInvoices.map((inv) => (
              <div key={inv.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                        {inv.invoiceNo}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          inv.status === 'confirmed'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.status === 'confirmed' ? 'কনফার্মড' : 'পেন্ডিং'}
                      </span>
                      <span className="text-sm font-bold text-gray-900 truncate">{inv.customerName}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDateBn(inv.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-gray-900">{formatTaka(inv.grandTotal)}</p>
                    <p className={`text-[11px] font-bold ${inv.due > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                      {inv.due > 0 ? `বাকি: ${formatTaka(inv.due)}` : 'পরিশোধিত'}
                    </p>
                  </div>
                </div>

                {inv.status !== 'confirmed' && (onConfirmOrder || onCancelOrder) && (
                  <div className="flex gap-1.5 mt-2.5">
                    {onConfirmOrder && (
                      <button
                        type="button"
                        onClick={() => onConfirmOrder(inv.id)}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        কনফার্ম ও স্টক কমান
                      </button>
                    )}
                    {onCancelOrder && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(inv.id)}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold"
                      >
                        বাতিল
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-5 gap-1 mt-3 pt-2.5 border-t border-gray-100">
                  <button
                    onClick={() => setViewingInvoice(inv)}
                    className="py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold flex items-center justify-center gap-0.5"
                  >
                    <FileText className="w-3 h-3" />
                    দেখুন
                  </button>
                  <button
                    onClick={() => onEditInvoice && onEditInvoice(inv)}
                    className="py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center gap-0.5"
                    title="বিল এডিট করুন"
                  >
                    <Pencil className="w-3 h-3" />
                    এডিট
                  </button>
                  <button
                    onClick={() => {
                      if (isNativeCapacitor()) {
                        handleSmartPrint(inv, shopInfo, showToast);
                      } else {
                        setViewingInvoice(inv);
                        setTimeout(() => window.print(), 120);
                      }
                    }}
                    className="py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold flex items-center justify-center gap-0.5"
                  >
                    <Printer className="w-3 h-3" />
                    প্রিন্ট
                  </button>
                  <button
                    onClick={() => resendWhatsApp(inv)}
                    className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center gap-0.5"
                  >
                    <MessageCircle className="w-3 h-3" />
                    মেমো
                  </button>
                  <button
                    onClick={() => setDeleteTarget(inv)}
                    className="py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold flex items-center justify-center gap-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                    মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* View Invoice Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-800">বিলের বিবরণ</h3>
              <button onClick={() => setViewingInvoice(null)}><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <InvoiceReceipt invoice={viewingInvoice} shopInfo={shopInfo} />
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => resendWhatsApp(viewingInvoice)}
                className="py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp-এ পাঠান
              </button>
              <button
                onClick={() => handleSmartPrint(viewingInvoice, shopInfo, showToast)}
                className="py-2.5 rounded-xl bg-gray-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> প্রিন্ট / PDF
              </button>
              <button
                onClick={() => shareOrDownloadMemoImage(viewingInvoice, shopInfo, showToast)}
                className="col-span-2 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ImageIcon className="w-4 h-4" /> WhatsApp মেমো ছবি (760px PNG)
              </button>
              <button
                onClick={() => shareOrDownloadThermalImage(viewingInvoice, shopInfo, showToast)}
                className="col-span-2 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> 58mm থার্মাল প্রিন্ট / RawBT (384px)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print-Only Receipt */}
      <div className="hidden print:block p-2">
        <InvoiceReceipt invoice={viewingInvoice} shopInfo={shopInfo} />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="বিল মুছে ফেলবেন?"
        message={`আপনি কি নিশ্চিত যে বিল নং "${deleteTarget?.invoiceNo}" হিস্টোরি থেকে মুছে ফেলতে চান?`}
        onConfirm={() => {
          onDeleteInvoice(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// Dynamic Firebase Compat loader for single-file Canvas preview
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDrqu_259JOPxep-TvRJf-zZpe0qgRKasI",
  authDomain: "my-pharmacy-app-4592b.firebaseapp.com",
  projectId: "my-pharmacy-app-4592b",
  storageBucket: "my-pharmacy-app-4592b.firebasestorage.app",
  messagingSenderId: "1032407977432",
  appId: "1:1032407977432:web:6d8bf19e70657e2d2f36ad",
  measurementId: "G-GMTXP12YL1"
};

const loadExternalScript = (id, src) =>
  new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.id = id;
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('স্ক্রিপ্ট লোড করা যায়নি'));
    document.body.appendChild(s);
  });

let firebaseLoadPromise = null;
const loadFirebaseCompat = () => {
  if (typeof window !== 'undefined' && window.firebase && window.firebase.apps?.length) {
    return Promise.resolve(window.firebase);
  }
  if (!firebaseLoadPromise) {
    firebaseLoadPromise = (async () => {
      await loadExternalScript('fb-app-compat', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
      await loadExternalScript('fb-auth-compat', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');
      await loadExternalScript('fb-fs-compat', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js');
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      return window.firebase;
    })();
  }
  return firebaseLoadPromise;
};

const compatSyncDataToCloud = async (userId, payload) => {
  const fb = await loadFirebaseCompat();
  const syncedAt = new Date().toISOString();
  await fb
    .firestore()
    .doc(`users/${userId}/backup/latest`)
    .set(
      {
        ...payload,
        syncedAt,
        updatedAt: fb.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  return syncedAt;
};

const compatFetchDataFromCloud = async (userId) => {
  const fb = await loadFirebaseCompat();
  const snap = await fb.firestore().doc(`users/${userId}/backup/latest`).get();
  if (!snap.exists) return null;
  return snap.data();
};

// Firebase error code translator (Bengali)
const translateFirebaseError = (err) => {
  const code = err?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
  }
  if (code.includes('email-already-in-use')) {
    return 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। লগইন করুন।';
  }
  if (code.includes('weak-password')) {
    return 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।';
  }
  if (code.includes('invalid-email')) {
    return 'সঠিক ইমেইল ঠিকানা লিখুন।';
  }
  if (code.includes('popup-closed-by-user')) {
    return 'Google লগইন উইন্ডো বন্ধ করা হয়েছে।';
  }
  if (code.includes('popup-blocked')) {
    return 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
  }
  if (code.includes('unauthorized-domain')) {
    return 'Firebase Authorized Domains-এ এই ডোমেইন যুক্ত নেই।';
  }
  if (code.includes('permission-denied')) {
    return 'Firestore Rules অনুমতি দেয়নি। অনুগ্রহ করে Rules চেক করুন।';
  }
  if (code.includes('network-request-failed')) {
    return 'ইন্টারনেট সংযোগ পাওয়া যায়নি।';
  }
  return err?.message || 'ক্লাউড সিঙ্কে সমস্যা হয়েছে।';
};

// Cloud Backup & Sync Card (Rendered at the top of Settings)
function CloudBackupSyncCard({
  authUser,
  authLoading,
  autoBackupEnabled,
  isSyncing,
  isRestoring,
  lastCloudSync,
  onGoogleLogin,
  onEmailLogin,
  onEmailSignup,
  onLogout,
  onToggleAutoBackup,
  onManualBackup,
  onManualRestore,
  showGoogleLogin = false,
  showToast,
}) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('ইমেইল ও পাসওয়ার্ড লিখুন', 'error');
      return;
    }
    if (authMode === 'signup' && password.length < 6) {
      showToast('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে', 'error');
      return;
    }
    setSubmitting(true);
    try {
      if (authMode === 'login') {
        await onEmailLogin(email.trim(), password);
      } else {
        await onEmailSignup(email.trim(), password);
      }
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
      {/* Card Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
            <Cloud className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight">Backup &amp; Sync</h2>
            <p className="text-[11px] text-emerald-100">Firebase ক্লাউড ব্যাকআপ ও সিঙ্ক</p>
          </div>
        </div>
        {authUser && (
          <span className="inline-flex items-center gap-1 bg-white/20 text-[11px] font-semibold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />
            সংযুক্ত
          </span>
        )}
      </div>

      <div className="p-4">
        {authLoading ? (
          <div className="flex items-center justify-center py-6 gap-2 text-xs text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            অ্যাকাউন্ট স্ট্যাটাস যাচাই হচ্ছে...
          </div>
        ) : !authUser ? (
          <div className="space-y-3.5">
            <p className="text-xs text-gray-600 leading-relaxed">
              আপনার সকল ওষুধ, কাস্টমার, বিল ও সেটিংস ক্লাউডে নিরাপদে রাখতে লগইন করুন। যেকোনো ফোন থেকে রিস্টোর করতে পারবেন।
            </p>

            {showGoogleLogin && (
              <>
                {/* Google Login Button (Hidden by default for APK compatibility) */}
                <button
                  type="button"
                  onClick={onGoogleLogin}
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 active:scale-[0.99] text-gray-800 font-bold text-sm shadow-sm transition disabled:opacity-50"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Google দিয়ে কানেক্ট করুন
                </button>

                <div className="flex items-center gap-2 text-[11px] text-gray-400">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span>অথবা ইমেইল দিয়ে</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
              </>
            )}

            {/* Login / Signup Switch */}
            <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`py-1.5 rounded-lg transition ${
                  authMode === 'login' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500'
                }`}
              >
                লগইন
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`py-1.5 rounded-lg transition ${
                  authMode === 'signup' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500'
                }`}
              >
                নতুন অ্যাকাউন্ট
              </button>
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-2.5">
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ইমেইল ঠিকানা"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === 'login' ? 'ইমেইল দিয়ে লগইন করুন' : 'নতুন অ্যাকাউন্ট খুলুন'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Logged-in User Info */}
            <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-100 rounded-xl p-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-emerald-700">সংযুক্ত অ্যাকাউন্ট</p>
                <p className="text-sm font-bold text-gray-900 truncate">{authUser.email}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                লগআউট
              </button>
            </div>

            {/* Auto Backup Toggle */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <p className="text-sm font-bold text-gray-800">Auto Backup (অটো সিঙ্ক)</p>
                <p className="text-[11px] text-gray-500">
                  ওষুধ, কাস্টমার, বিল বা সেটিংস বদলালেই অটোমেটিক ক্লাউডে সেভ হবে
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoBackupEnabled}
                onClick={onToggleAutoBackup}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  autoBackupEnabled ? 'bg-emerald-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    autoBackupEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Last Sync Time */}
            <div className="flex items-center justify-between text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <span className="text-gray-600 font-medium inline-flex items-center gap-1.5">
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSyncing ? 'animate-spin' : ''}`} />
                সর্বশেষ সিঙ্ক:
              </span>
              <span className="font-bold text-gray-800 text-right">
                {isSyncing
                  ? 'সিঙ্ক হচ্ছে...'
                  : lastCloudSync
                    ? formatDateBn(lastCloudSync)
                    : 'এখনো হয়নি'}
              </span>
            </div>

            {/* Restore & Backup Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRestoreConfirmOpen(true)}
                disabled={isRestoring || isSyncing}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-xs transition disabled:opacity-50"
              >
                {isRestoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudDownload className="w-4 h-4" />}
                Restore (আনুন)
              </button>
              <button
                type="button"
                onClick={onManualBackup}
                disabled={isSyncing || isRestoring}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50"
              >
                {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
                Backup (সেভ)
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={restoreConfirmOpen}
        title="ক্লাউড থেকে রিস্টোর করবেন?"
        message="এতে আপনার এই ফোনের বর্তমান ডাটা ক্লাউডের সর্বশেষ ব্যাকআপ দিয়ে আপডেট হয়ে যাবে।"
        confirmLabel="হ্যাঁ, রিস্টোর করুন"
        danger={false}
        onConfirm={() => {
          setRestoreConfirmOpen(false);
          onManualRestore();
        }}
        onCancel={() => setRestoreConfirmOpen(false)}
      />
    </section>
  );
}

// ==========================================
// 7.5 MULTI-PROVIDER AI & FLOATING BUDDY SETTINGS
// ==========================================
const callCustomProviderChat = async (provider, modelId, userText, imageBase64, ctx) => {
  const baseUrl = String(provider?.baseUrl || '').trim().replace(/\/+$/, '');
  const apiKey = String(provider?.apiKey || '').trim();
  const type = provider?.type || 'openai';

  const confirmedInvs = (ctx.invoices || []).filter((i) => i.status === 'confirmed');
  const pendingBills = (ctx.invoices || []).filter((i) => i.status !== 'confirmed');
  const lowStockItems = (ctx.medicines || []).filter(
    (m) => Number(m.stock ?? 0) <= Number(ctx.deliverySettings?.lowStockLimit ?? 5)
  );

  const systemPrompt = buildUniversalSystemPrompt({
    stockEnabled: ctx.deliverySettings?.stockEnabled !== false,
    lowStockLimit: ctx.deliverySettings?.lowStockLimit ?? 5,
    medicines: ctx.medicines || [],
    customers: ctx.customers || [],
    pendingBills,
    totalSales: roundMoney(confirmedInvs.reduce((s, i) => s + i.grandTotal, 0)),
    totalDue: roundMoney(confirmedInvs.reduce((s, i) => s + Math.max(0, i.due), 0)),
    lowStockItems,
  });

  let rawText = '';

  if (type === 'gemini') {
    const root = baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    const primaryModel = String(modelId || 'gemini-2.5-flash').replace(/^models\//, '');
    const parts = [{ text: userText }];
    if (imageBase64 && imageBase64.startsWith('data:')) {
      const [meta, b64] = imageBase64.split(',');
      const mimeMatch = meta.match(/data:([^;]+);base64/);
      parts.push({ inline_data: { mime_type: mimeMatch ? mimeMatch[1] : 'image/jpeg', data: b64 } });
    }
    const candidateModels = Array.from(new Set([
      primaryModel,
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ]));
    let resp = null;
    let lastErr = '';
    for (let i = 0; i < candidateModels.length; i++) {
      const m = candidateModels[i];
      const url = `${root}/models/${encodeURIComponent(m)}:generateContent`;
      const attemptResp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-goog-api-key': apiKey } : {}),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
        }),
      });
      if (attemptResp.ok) {
        resp = attemptResp;
        break;
      }
      const errText = await attemptResp.text().catch(() => '');
      lastErr = `HTTP ${attemptResp.status}: ${errText.slice(0, 80)}`;
      // Auto-retry next fallback model on temporary overload (503/429) or missing model (404)
      if ([503, 429, 404].includes(attemptResp.status) && i < candidateModels.length - 1) {
        await new Promise((r) => setTimeout(r, attemptResp.status === 503 ? 700 : 250));
        continue;
      }
      throw new Error(lastErr);
    }
    if (!resp) {
      throw new Error(lastErr || 'সকল Gemini মডেল সাময়িকভাবে ব্যস্ত (503)');
    }
    const data = await resp.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else if (type === 'anthropic') {
    const url = `${baseUrl || 'https://api.anthropic.com/v1'}/messages`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: modelId,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: 'user', content: userText }],
      }),
    });
    if (!resp.ok) {
      const t = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}: ${t.slice(0, 80)}`);
    }
    const data = await resp.json();
    rawText = data?.content?.[0]?.text || '';
  } else {
    // OpenAI-compatible (Bansos, Miarouter, OpenRouter, Hexide, etc.)
    const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userText },
        ],
      }),
    });
    if (!resp.ok) {
      const t = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}: ${t.slice(0, 80)}`);
    }
    const data = await resp.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  return parseUniversalAIResponse(rawText);
};

// Custom AI Providers Manager (Inside Settings)
function CustomProvidersSection({ providers, onChangeProviders, showToast }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('openai');
  const [baseUrl, setBaseUrl] = useState('https://bansos.gratis/v1');
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState([]);
  const [manualModel, setManualModel] = useState('');
  const [fetchingModels, setFetchingModels] = useState(false);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setType('openai');
    setBaseUrl('');
    setApiKey('');
    setModels([]);
    setManualModel('');
    setIsModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setName(p.name || '');
    setType(p.type || 'openai');
    setBaseUrl(p.baseUrl || '');
    setApiKey(p.apiKey || '');
    setModels(Array.isArray(p.models) ? p.models : []);
    setManualModel('');
    setIsModalOpen(true);
  };

  const handleAddModel = () => {
    const m = manualModel.trim();
    if (!m) return;
    if (!models.includes(m)) setModels((prev) => [...prev, m]);
    setManualModel('');
  };

  const handleFetchModels = async () => {
    const cleanUrl = baseUrl.trim().replace(/\/+$/, '');
    if (!cleanUrl && type !== 'gemini') {
      showToast('প্রথমে Base URL দিন', 'error');
      return;
    }
    setFetchingModels(true);
    try {
      let fetched = [];
      if (type === 'gemini') {
        const resp = await fetch(`${cleanUrl || 'https://generativelanguage.googleapis.com/v1beta'}/models`, {
          headers: apiKey.trim() ? { 'x-goog-api-key': apiKey.trim() } : {},
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        fetched = (data.models || []).map((m) => String(m.name || '').replace(/^models\//, '')).filter(Boolean).slice(0, 30);
      } else {
        const resp = await fetch(`${cleanUrl}/models`, {
          headers: apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {},
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        fetched = (data.data || []).map((m) => m.id).filter(Boolean).slice(0, 40);
      }
      if (fetched.length === 0) {
        showToast('কোনো মডেল পাওয়া যায়নি', 'error');
      } else {
        setModels((prev) => Array.from(new Set([...prev, ...fetched])));
        showToast(`${toBn(fetched.length)} টি মডেল লোড হয়েছে!`);
      }
    } catch (err) {
      showToast(`মডেল লোড ব্যর্থ: ${err.message}`, 'error');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('প্রোভাইডারের নাম দিন', 'error');
      return;
    }
    const cleanModels = models.length > 0 ? models : (manualModel.trim() ? [manualModel.trim()] : []);
    if (cleanModels.length === 0) {
      showToast('অন্তত ১টি মডেল যোগ করুন', 'error');
      return;
    }
    const nextItem = {
      id: editingId || generateId('prov'),
      name: name.trim(),
      type,
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
      models: cleanModels,
      enabled: true,
    };
    const updated = editingId
      ? providers.map((p) => (p.id === editingId ? { ...nextItem, enabled: p.enabled !== false } : p))
      : [...providers, nextItem];
    onChangeProviders(updated);
    setIsModalOpen(false);
    showToast(editingId ? 'প্রোভাইডার আপডেট হয়েছে!' : 'নতুন প্রোভাইডার যোগ হয়েছে!');
  };

  const toggleEnabled = (id) => {
    onChangeProviders(providers.map((p) => (p.id === id ? { ...p, enabled: p.enabled === false } : p)));
  };

  const removeProvider = (id) => {
    onChangeProviders(providers.filter((p) => p.id !== id));
    showToast('প্রোভাইডার মুছে ফেলা হয়েছে');
  };

  return (
    <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800 leading-tight">Custom AI Providers</h2>
            <p className="text-[11px] text-gray-500">Bansos, Miarouter, OpenRouter বা যেকোনো API</p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {providers.length === 0 ? (
        <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-3 text-center text-[11px] text-gray-500">
          এখনো কোনো কাস্টম প্রোভাইডার যোগ করা হয়নি। "+ Add" বাটনে চাপ দিয়ে যুক্ত করুন।
        </div>
      ) : (
        <div className="space-y-2">
          {providers.map((p) => (
            <div key={p.id} className="border border-gray-200 rounded-xl p-3 bg-gray-50/70 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900 truncate">{p.name}</span>
                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded uppercase">
                      {p.type}
                    </span>
                  </div>
                  {p.baseUrl && <p className="text-[10px] text-gray-500 truncate">{p.baseUrl}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleEnabled(p.id)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${p.enabled !== false ? 'bg-emerald-600' : 'bg-gray-300'}`}
                    title="চালু/বন্ধ করুন"
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${p.enabled !== false ? 'translate-x-4.5' : 'translate-x-1'}`} />
                  </button>
                  <button type="button" onClick={() => openEdit(p)} className="p-1.5 text-emerald-700 hover:bg-emerald-100 rounded-lg">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => removeProvider(p.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {(p.models || []).slice(0, 6).map((m) => (
                  <span key={m} className="text-[10px] bg-white border border-gray-200 text-gray-700 px-1.5 py-0.5 rounded-md font-medium">
                    {m}
                  </span>
                ))}
                {(p.models || []).length > 6 && (
                  <span className="text-[10px] text-gray-500 px-1">+{p.models.length - 6} আরও</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[95] bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10">
              <h3 className="text-sm font-bold">{editingId ? 'প্রোভাইডার এডিট করুন' : 'Add a custom provider'}</h3>
              <button type="button" onClick={() => setIsModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Provider Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: Bansos / Miarouter / OpenRouter"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">API Type</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'openai', label: 'OpenAI-compat' },
                    { id: 'gemini', label: 'Gemini' },
                    { id: 'anthropic', label: 'Anthropic' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setType(t.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition ${
                        type === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Base URL</label>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={type === 'gemini' ? 'https://generativelanguage.googleapis.com/v1beta' : 'https://bansos.gratis/v1'}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-... বা AQ...."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-gray-700">Models ({models.length})</label>
                  <button
                    type="button"
                    onClick={handleFetchModels}
                    disabled={fetchingModels}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline disabled:opacity-50"
                  >
                    {fetchingModels ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Fetch from endpoint
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    value={manualModel}
                    onChange={(e) => setManualModel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddModel();
                      }
                    }}
                    placeholder="যেমন: deepseek-v4.1-flash-1017"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddModel}
                    className="px-3 py-2 rounded-xl bg-gray-800 text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {models.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto bg-gray-50 p-2 rounded-xl border border-gray-200">
                    {models.map((m) => (
                      <span key={m} className="inline-flex items-center gap-1 bg-white border border-gray-200 text-[10px] font-semibold px-2 py-0.5 rounded-lg">
                        {m}
                        <button
                          type="button"
                          onClick={() => setModels((prev) => prev.filter((x) => x !== m))}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm">
                Save Provider
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

// Floating AI Buddy Settings (Inside Settings — App-Only, No System Overlay)
function FloatingBuddySettingsSection({ buddySettings, onChangeBuddySettings }) {
  const update = (patch) => onChangeBuddySettings({ ...buddySettings, ...patch });

  return (
    <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800 leading-tight">Floating AI Buddy</h2>
            <p className="text-[11px] text-gray-500">শুধু এই অ্যাপের ভেতরে ড্র্যাগ করে ঘোরানো যাবে</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={buddySettings.enabled}
          onClick={() => update({ enabled: !buddySettings.enabled })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${buddySettings.enabled ? 'bg-emerald-600' : 'bg-gray-300'}`}
        >
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${buddySettings.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>

      {/* Avatar Picker */}
      <div>
        <label className="block text-[11px] font-bold text-gray-700 mb-1.5">আইকন / বাডি বেছে নিন</label>
        <div className="grid grid-cols-5 gap-1.5">
          {Object.entries(BUDDY_AVATARS).map(([key, info]) => {
            const active = buddySettings.avatar === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => update({ avatar: key })}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center transition ${
                  active ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg leading-none">{info.emoji}</span>
                <span className="text-[9px] font-bold text-gray-700 mt-1 truncate w-full">{info.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Size & Opacity Sliders */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex justify-between text-[11px] font-semibold text-gray-700 mb-1">
            <span>Size</span>
            <span>{Number(buddySettings.size || 1).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.6"
            max="1.2"
            step="0.1"
            value={buddySettings.size || 1}
            onChange={(e) => update({ size: parseFloat(e.target.value) })}
            className="w-full accent-emerald-600"
          />
        </div>
        <div>
          <div className="flex justify-between text-[11px] font-semibold text-gray-700 mb-1">
            <span>Opacity</span>
            <span>{Math.round((buddySettings.opacity ?? 0.95) * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={buddySettings.opacity ?? 0.95}
            onChange={(e) => update({ opacity: parseFloat(e.target.value) })}
            className="w-full accent-emerald-600"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
        <label className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={buddySettings.hideWhileTyping !== false}
            onChange={(e) => update({ hideWhileTyping: e.target.checked })}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          টাইপ করার সময় লুকাবে
        </label>
        <label className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={buddySettings.vibrate !== false}
            onChange={(e) => update({ vibrate: e.target.checked })}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          টাচে ভাইব্রেট
        </label>
      </div>
    </section>
  );
}

// ==========================================
// 8. SCREEN 5: SETTINGS & BACKUP
// ==========================================
function SettingsScreen({
  deliverySettings,
  shopInfo,
  geminiApiKey,
  customProviders,
  buddySettings,
  featureFlags = DEFAULT_FEATURE_FLAGS,
  adminPin = DEFAULT_ADMIN_PIN,
  duplicateInfo = { duplicateCount: 0, duplicateIds: [], duplicateGroups: [] },
  stats,
  onSaveDeliverySettings,
  onSaveShopInfo,
  onSaveGeminiApiKey,
  onChangeCustomProviders,
  onChangeBuddySettings,
  onChangeFeatureFlags,
  onChangeAdminPin,
  onDeleteDuplicateMedicines,
  onExportBackup,
  onImportBackup,
  onResetAll,
  installPrompt,
  onInstallPwa,
  cloudProps,
  showToast,
}) {
  const [firstKg, setFirstKg] = useState(String(deliverySettings.firstKgRate));
  const [extraKg, setExtraKg] = useState(String(deliverySettings.extraKgRate));
  const [extraHalf, setExtraHalf] = useState(String(deliverySettings.extraHalfKgRate));
  const [stockEnabled, setStockEnabled] = useState(deliverySettings.stockEnabled !== false);
  const [lowStockLimit, setLowStockLimit] = useState(String(deliverySettings.lowStockLimit ?? 5));
  const [shopName, setShopName] = useState(shopInfo.name);
  const [shopPhone, setShopPhone] = useState(shopInfo.phone);
  const [shopAddress, setShopAddress] = useState(shopInfo.address);
  const [dupConfirmOpen, setDupConfirmOpen] = useState(false);
  const [versionTapCount, setVersionTapCount] = useState(0);
  const versionTapTimerRef = useRef(null);
  const [adminPinModalOpen, setAdminPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [newPinDraft, setNewPinDraft] = useState('');

  const handleVersionTap = () => {
    if (versionTapTimerRef.current) clearTimeout(versionTapTimerRef.current);
    const next = versionTapCount + 1;
    if (next >= 5) {
      setVersionTapCount(0);
      setPinInput('');
      setAdminPinModalOpen(true);
      return;
    }
    setVersionTapCount(next);
    versionTapTimerRef.current = setTimeout(() => setVersionTapCount(0), 2500);
  };

  const handleAdminPinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === String(adminPin || DEFAULT_ADMIN_PIN)) {
      setAdminPinModalOpen(false);
      setPinInput('');
      setAdminPanelOpen(true);
    } else {
      showToast('ভুল PIN! আবার চেষ্টা করুন', 'error');
      setPinInput('');
    }
  };

  const toggleFlag = (key) => {
    if (!onChangeFeatureFlags) return;
    onChangeFeatureFlags({ ...featureFlags, [key]: !featureFlags[key] });
  };

  const adminFlagGroups = [
    {
      title: 'ট্যাব (Navigation Tabs)',
      items: [
        { key: 'customersTab', label: 'কাস্টমার ট্যাব', desc: 'কাস্টমার তালিকা ও বাকির হিসাব' },
        { key: 'historyTab', label: 'হিস্টোরি ট্যাব', desc: 'পূর্বের বিল, এডিট ও কনফার্ম অর্ডার' },
      ],
    },
    {
      title: 'হোম স্ক্রিন ফিচার',
      items: [
        { key: 'ocrScan', label: 'OCR ছবি স্ক্যান', desc: 'ওষুধের পাতার ছবি থেকে লেখা স্ক্যান' },
        { key: 'smartMessageParser', label: 'Smart মেসেজ পার্সার', desc: 'মেসেজ পেস্ট করে সরাসরি বিল' },
        { key: 'stockTracking', label: 'স্টক ট্র্যাকিং', desc: 'ব্যাজ, স্টক ইনপুট ও অটো স্টক কাটা' },
      ],
    },
    {
      title: 'বিলিং ও প্রিন্টিং',
      items: [
        { key: 'whatsappPngMemo', label: 'WhatsApp PNG মেমো (760px)', desc: 'সাদা কাগজের বড় মেমো ছবি' },
        { key: 'thermalPrint384', label: '58mm থার্মাল প্রিন্ট (384px)', desc: 'Rongta RPP02C / RawBT প্রিন্টিং' },
      ],
    },
    {
      title: 'AI অ্যাসিস্ট্যান্ট',
      items: [
        { key: 'aiAssistant', label: 'ফ্লোটিং AI অ্যাসিস্ট্যান্ট', desc: 'চ্যাট, ভয়েস ও কন্ট্রোল একশন' },
        { key: 'aiSettings', label: 'AI সেটিংস সেকশন', desc: 'API Key, Custom Providers ও Buddy' },
      ],
    },
    {
      title: 'সেটিংস ও টুলস',
      items: [
        { key: 'googleSignIn', label: 'Google সাইন-ইন বাটন', desc: 'শুধু ব্রাউজারে কাজ করে (APK-তে বন্ধ রাখুন)' },
        { key: 'deliveryRateSettings', label: 'ডেলিভারি রেট ও স্টক সেটিংস', desc: 'ওজনভিত্তিক রেট ও লো-স্টক লিমিট' },
        { key: 'jsonBackup', label: 'JSON ব্যাকআপ ও রিস্টোর', desc: 'অফলাইন ফাইল ডাউনলোড/ইমপোর্ট' },
        { key: 'duplicateCleaner', label: 'ডুপ্লিকেট ওষুধ ক্লিনার', desc: '১ ক্লিকে হুবহু ডুপ্লিকেট ডিলিট' },
        { key: 'resetData', label: 'সব ডাটা রিসেট বাটন', desc: 'সব মুছে নমুনা ডাটা ফিরিয়ে আনা' },
        { key: 'pwaInstall', label: 'PWA ইনস্টল গাইড', desc: 'ব্রাউজার থেকে অ্যাপ ইনস্টল' },
      ],
    },
  ];
  const [testWeight, setTestWeight] = useState('2.5');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(geminiApiKey || '');
  const [showApiKey, setShowApiKey] = useState(false);

  const importInputRef = useRef(null);

  useEffect(() => {
    setFirstKg(String(deliverySettings.firstKgRate));
    setExtraKg(String(deliverySettings.extraKgRate));
    setExtraHalf(String(deliverySettings.extraHalfKgRate));
    setStockEnabled(deliverySettings.stockEnabled !== false);
    setLowStockLimit(String(deliverySettings.lowStockLimit ?? 5));
  }, [deliverySettings]);

  useEffect(() => {
    setShopName(shopInfo.name || '');
    setShopPhone(shopInfo.phone || '');
    setShopAddress(shopInfo.address || '');
  }, [shopInfo]);

  useEffect(() => {
    setApiKeyDraft(geminiApiKey || '');
  }, [geminiApiKey]);

  const previewRate = useMemo(
    () =>
      calculateDeliveryCharge(testWeight, {
        firstKgRate: parseNum(firstKg),
        extraKgRate: parseNum(extraKg),
        extraHalfKgRate: parseNum(extraHalf),
      }),
    [testWeight, firstKg, extraKg, extraHalf]
  );

  const handleSaveRates = (e) => {
    e.preventDefault();
    onSaveDeliverySettings({
      ...deliverySettings,
      firstKgRate: Math.max(0, roundMoney(parseNum(firstKg))),
      extraKgRate: Math.max(0, roundMoney(parseNum(extraKg))),
      extraHalfKgRate: Math.max(0, roundMoney(parseNum(extraHalf))),
      stockEnabled,
      lowStockLimit: Math.max(0, Math.round(parseNum(lowStockLimit))),
    });
  };

  const handleSaveShop = (e) => {
    e.preventDefault();
    onSaveShopInfo({
      name: shopName.trim() || DEFAULT_SHOP_INFO.name,
      phone: shopPhone.trim(),
      address: shopAddress.trim(),
    });
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        onImportBackup(parsed);
      } catch {
        showToast('অকার্যকর JSON ব্যাকআপ ফাইল!', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="pb-24">
      <header className="bg-emerald-600 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md">
        <h1 className="text-lg font-bold">সেটিংস ও ব্যাকআপ</h1>
        <p className="text-xs text-emerald-100 mt-0.5">ডেলিভারি রেট, দোকানের তথ্য ও JSON ব্যাকআপ</p>
      </header>

      <div className="px-4 mt-4 space-y-4">
        {/* Firebase Cloud Backup & Sync Card */}
        <CloudBackupSyncCard {...cloudProps} showGoogleLogin={Boolean(featureFlags?.googleSignIn)} showToast={showToast} />

        {/* Gemini AI API Key Settings */}
        {featureFlags?.aiSettings && (
        <>
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-800 leading-tight">Gemini AI API Key (ঐচ্ছিক)</h2>
              <p className="text-[11px] text-gray-500">হোম স্ক্রিনের (AI) বাটনের জন্য ফ্রি Google AI Studio Key</p>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveGeminiApiKey(apiKeyDraft.trim());
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full pl-3 pr-9 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Key দেখান বা লুকান"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
            >
              সেভ
            </button>
          </form>
          <p className="text-[10px] text-gray-500">
            API Key না দিলেও বা লিমিট শেষ হলেও অফলাইন কোড স্ক্যানার অটোমেটিক কাজ করবে।
          </p>
        </section>

        {/* Multi-Provider Custom AI Settings */}
        <CustomProvidersSection
          providers={customProviders}
          onChangeProviders={onChangeCustomProviders}
          showToast={showToast}
        />

        {/* Floating AI Buddy Settings (In-App Only) */}
        <FloatingBuddySettingsSection
          buddySettings={buddySettings}
          onChangeBuddySettings={onChangeBuddySettings}
        />
        </>
        )}

        {/* Data Summary */}
        {featureFlags?.deliveryRateSettings && (
        <>
        <section className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-sm">
            <p className="text-[11px] text-gray-500">ওষুধ</p>
            <p className="text-lg font-extrabold text-emerald-700">{toBn(stats.medicines)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-sm">
            <p className="text-[11px] text-gray-500">কাস্টমার</p>
            <p className="text-lg font-extrabold text-emerald-700">{toBn(stats.customers)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-sm">
            <p className="text-[11px] text-gray-500">মোট বিল</p>
            <p className="text-lg font-extrabold text-emerald-700">{toBn(stats.invoices)}</p>
          </div>
        </section>

        {/* Delivery Charge Customization */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5 mb-3">
            <Truck className="w-4 h-4 text-emerald-600" />
            ডেলিভারি চার্জ রেট নির্ধারণ
          </h2>
          <form onSubmit={handleSaveRates} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">প্রথম ১ কেজি (টাকা)</label>
              <input
                type="text"
                inputMode="decimal"
                value={firstKg}
                onChange={(e) => setFirstKg(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">অতিরিক্ত প্রতি ১ কেজি (৳)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={extraKg}
                  onChange={(e) => setExtraKg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">অতিরিক্ত ৫০০ গ্রাম (৳)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={extraHalf}
                  onChange={(e) => setExtraHalf(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Live rate tester */}
            <div className="bg-emerald-50 rounded-xl p-2.5 border border-emerald-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-emerald-900 font-medium">হিসাব পরীক্ষা (কেজি):</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={testWeight}
                  onChange={(e) => setTestWeight(e.target.value)}
                  className="w-14 px-2 py-1 rounded border border-emerald-300 bg-white text-center font-bold"
                />
              </div>
              <span className="font-extrabold text-emerald-800">{formatTaka(previewRate)}</span>
            </div>

            <div className="pt-2 border-t border-gray-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-700">স্টক ট্র্যাকিং চালু রাখুন</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={stockEnabled}
                  onClick={() => setStockEnabled((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    stockEnabled ? 'bg-emerald-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      stockEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-semibold text-gray-700">লো-স্টক সতর্কতা লিমিট</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={lowStockLimit}
                  onChange={(e) => setLowStockLimit(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
            >
              <Save className="w-4 h-4" />
              রেট সংরক্ষণ করুন
            </button>
          </form>
        </section>
        </>
        )}

        {/* 1-Click Duplicate Medicine Cleaner */}
        {featureFlags?.duplicateCleaner && (
          <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-amber-600" />
              ডুপ্লিকেট ওষুধ ক্লিনার
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed">
              একই কোড, একই নাম এবং একই ভ্যারিয়েন্ট/দামের হুবহু ডুপ্লিকেট ওষুধগুলো খুঁজে ১ ক্লিকে ডিলিট করুন। প্রতি গ্রুপ থেকে ১টি (বেশি স্টক বা নতুন আপডেট) রেখে বাকিগুলো মুছে যাবে।
            </p>
            <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs">
              <span className="font-semibold text-amber-900">পাওয়া গেছে ডুপ্লিকেট:</span>
              <span className="font-extrabold text-amber-800">{toBn(duplicateInfo.duplicateCount)} টি</span>
            </div>
            <button
              type="button"
              disabled={duplicateInfo.duplicateCount === 0}
              onClick={() => setDupConfirmOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold text-sm"
            >
              <Trash2 className="w-4 h-4" />
              {duplicateInfo.duplicateCount > 0
                ? `${toBn(duplicateInfo.duplicateCount)} টি ডুপ্লিকেট ডিলিট করুন`
                : 'কোনো ডুপ্লিকেট ওষুধ নেই'}
            </button>
          </section>
        )}

        {/* Data Management & JSON Backup */}
        {(featureFlags?.jsonBackup || featureFlags?.resetData) && (
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-2.5">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5 mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            ডাটা ব্যাকআপ ও রিস্টোর
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            আপনার সকল ওষুধ, কাস্টমার ও বিলের তথ্য ফোনের মেমোরিতে অফলাইনে সংরক্ষিত থাকে। অন্য ফোনে নিতে JSON ব্যাকআপ ডাউনলোড করে রাখুন।
          </p>

          <button
            type="button"
            onClick={onExportBackup}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
          >
            <Download className="w-4 h-4" />
            ব্যাকআপ ডাউনলোড করুন (JSON)
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json,text/plain"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-sm"
          >
            <Upload className="w-4 h-4" />
            ব্যাকআপ রিস্টোর করুন (JSON Import)
          </button>

          {featureFlags?.resetData && (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-xs mt-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              সব ডাটা রিসেট করুন
            </button>
          )}
        </section>
        )}

        {/* Pharmacy Info for Receipts */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
          <h2 className="text-sm font-bold text-gray-800 mb-3">মেমোতে দোকানের তথ্য</h2>
          <form onSubmit={handleSaveShop} className="space-y-2.5">
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="ফার্মেসির নাম"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              placeholder="দোকানের মোবাইল নম্বর"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              value={shopAddress}
              onChange={(e) => setShopAddress(e.target.value)}
              placeholder="দোকানের ঠিকানা"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-gray-800 hover:bg-gray-900 text-white font-bold text-xs"
            >
              দোকানের তথ্য আপডেট করুন
            </button>
          </form>
        </section>

        {/* PWA Install Helper */}
        {featureFlags?.pwaInstall && (
          <section className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <Smartphone className="w-4 h-4 text-emerald-700" />
              ফোনে অ্যাপ হিসেবে ইনস্টল করুন (PWA)
            </div>
            {installPrompt ? (
              <button
                onClick={onInstallPwa}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
              >
                হোম স্ক্রিনে ইনস্টল করুন
              </button>
            ) : (
              <p className="text-xs text-emerald-800 leading-relaxed">
                ব্রাউজারের মেনু (⋮) থেকে <strong>"Add to Home screen"</strong> বা <strong>"Install app"</strong> নির্বাচন করলে এটি ফোনের আসল অ্যাপের মতো কাজ করবে।
              </p>
            )}
          </section>
        )}

        {/* Version Footer (5 taps opens PIN-locked Admin Panel) */}
        <div className="pt-2 pb-4 text-center">
          <button
            type="button"
            onClick={handleVersionTap}
            className="text-[11px] font-medium text-gray-400 hover:text-gray-600 select-none px-4 py-1.5 rounded-full"
          >
            Version 1.2.0
          </button>
        </div>
      </div>

      <ConfirmModal
        open={resetConfirmOpen}
        title="সব ডাটা মুছে ফেলবেন?"
        message="এতে আপনার বর্তমান ওষুধ, কাস্টমার ও বিলের সব তথ্য মুছে গিয়ে নমুনা ডাটা ফিরে আসবে। আগে JSON ব্যাকআপ নিয়ে নিন।"
        confirmLabel="হ্যাঁ, রিসেট করুন"
        onConfirm={() => {
          onResetAll();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ConfirmModal
        open={dupConfirmOpen}
        title="ডুপ্লিকেট ওষুধ মুছে ফেলবেন?"
        message={`মোট ${toBn(duplicateInfo.duplicateCount)} টি হুবহু ডুপ্লিকেট ওষুধ (একই কোড, নাম ও দাম/ভ্যারিয়েন্ট) মুছে যাবে। প্রতিটি গ্রুপ থেকে ১টি কপি সংরক্ষিত থাকবে।`}
        confirmLabel="হ্যাঁ, ডুপ্লিকেট মুছুন"
        onConfirm={() => {
          if (onDeleteDuplicateMedicines) onDeleteDuplicateMedicines();
          setDupConfirmOpen(false);
        }}
        onCancel={() => setDupConfirmOpen(false)}
      />

      {/* Secret Admin Panel PIN Modal */}
      {adminPinModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-600" />
                অ্যাডমিন প্যানেল আনলক
              </h3>
              <button
                type="button"
                onClick={() => setAdminPinModalOpen(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdminPinSubmit} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="PIN লিখুন (ডিফল্ট: 1234)"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-center text-base font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                প্রবেশ করুন
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Hidden Admin Panel Modal */}
      {adminPanelOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white w-full max-w-md sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="bg-gray-900 text-white px-4 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  অ্যাডমিন প্যানেল (Feature Controls)
                </h2>
                <p className="text-[10px] text-gray-400">যে ফিচারগুলো চালু করবেন শুধু সেগুলো অ্যাপে দেখাবে</p>
              </div>
              <button
                type="button"
                onClick={() => setAdminPanelOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {/* Quick Presets */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onChangeFeatureFlags(ALL_ENABLED_FEATURE_FLAGS);
                    showToast('সব ফিচার চালু করা হয়েছে!');
                  }}
                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  সব চালু করুন
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeFeatureFlags(DEFAULT_FEATURE_FLAGS);
                    showToast('ডিফল্ট ক্লিন ৩-ট্যাব মোড চালু হয়েছে!');
                  }}
                  className="py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold"
                >
                  ডিফল্ট ৩-ট্যাব
                </button>
              </div>

              {/* Feature Flag Groups */}
              {adminFlagGroups.map((group) => (
                <div key={group.title} className="bg-gray-50 rounded-2xl border border-gray-200 p-3 space-y-2.5">
                  <h3 className="text-xs font-extrabold text-gray-700">{group.title}</h3>
                  {group.items.map((item) => {
                    const active = Boolean(featureFlags?.[item.key]);
                    return (
                      <div key={item.key} className="flex items-center justify-between gap-3 pt-1.5 first:pt-0 border-t border-gray-200/60 first:border-t-0">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900">{item.label}</p>
                          <p className="text-[10px] text-gray-500">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={active}
                          onClick={() => toggleFlag(item.key)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${active ? 'bg-emerald-600' : 'bg-gray-300'}`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${active ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* Change Admin PIN */}
              <div className="bg-gray-50 rounded-2xl border border-gray-200 p-3 space-y-2">
                <h3 className="text-xs font-extrabold text-gray-700">অ্যাডমিন PIN পরিবর্তন করুন</h3>
                <div className="flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    value={newPinDraft}
                    onChange={(e) => setNewPinDraft(e.target.value)}
                    placeholder="নতুন ৪-৬ সংখ্যার PIN"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newPinDraft.trim();
                      if (clean.length < 4) {
                        showToast('কমপক্ষে ৪ সংখ্যার PIN দিন', 'error');
                        return;
                      }
                      onChangeAdminPin(clean);
                      setNewPinDraft('');
                      showToast('অ্যাডমিন PIN আপডেট হয়েছে!');
                    }}
                    className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold"
                  >
                    সেভ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ==========================================
// 8.5 FLOATING AI CHAT ASSISTANT & AUTOMATION
// ==========================================
const AI_CHAT_STORAGE_KEY = 'bd_pharmacy_ai_chat_v1';

const getChatInitialMessage = () => ({
  id: 'ai_welcome',
  role: 'assistant',
  text: 'আসসালামু আলাইকুম! আমি আপনার ফার্মেসি AI অ্যাসিস্ট্যান্ট। ওষুধের লিস্ট/কোড পেস্ট করুন, ভয়েসে বলুন, স্লিপের ছবি দিন—অথবা আজকের হিসাব ও বাকি জিজ্ঞাসা করুন।',
  action: null,
  createdAt: new Date().toISOString(),
});

// Extract standalone codes from a pasted/spoken bulk list (e.g. "J3/2, M48, D55, S17/1")
const extractBulkCodesOffline = (text, existingMedicines) => {
  const existingNorm = new Set(existingMedicines.map((m) => normalizeCode(m.code)));
  const seen = new Set();
  const lines = toEn(String(text || ''))
    .split(/[\r\n,;]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const newItems = [];
  const duplicates = [];

  for (const line of lines) {
    // Match optional leading code + optional Bengali/English name after "-" or space
    const match = line.match(/^([A-Za-z][A-Za-z0-9+/.-]{0,12})(?:\s*[-:]\s*(.+))?$/);
    if (!match) continue;
    const rawCode = match[1].trim().toUpperCase();
    // Skip plain English words with no digits (like "hi", "ok", "save")
    if (!/\d/.test(rawCode)) continue;
    const norm = normalizeCode(rawCode);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    if (existingNorm.has(norm)) {
      duplicates.push(rawCode);
      continue;
    }
    const cleanName = (match[2] || '').trim();
    newItems.push({
      id: generateId('med'),
      code: rawCode,
      name: cleanName,
      variants: [],
    });
  }
  return { newItems, duplicates };
};

// Local offline query responder (works with zero internet & zero API cost)
const handleOfflineChatQuery = (text, ctx) => {
  const q = String(text || '').trim();
  const qLower = q.toLowerCase();
  const todayKey = getLocalDateKey();

  // 1. Today's summary / sales
  if (/(আজকের|আজ|today).*(হিসাব|বিক্রি|বিল|রিপোর্ট|sales|report)/i.test(q) || qLower === 'আজকের হিসাব') {
    const todays = ctx.invoices.filter((i) => (i.dateKey || getLocalDateKey(i.createdAt)) === todayKey);
    const totalSales = roundMoney(todays.reduce((s, i) => s + i.grandTotal, 0));
    const totalDue = roundMoney(todays.reduce((s, i) => s + Math.max(0, i.due), 0));
    return {
      text: `আজকের হিসাব:\n• মোট বিল: ${todays.length} টি\n• মোট বিক্রি: ${formatTaka(totalSales)}\n• মোট বাকি: ${formatTaka(totalDue)}`,
      action: null,
    };
  }

  // 2. Who has due / বাকি
  if (/(কার|কাদের|বাকি|due)/i.test(q)) {
    const dueMap = {};
    ctx.invoices.forEach((inv) => {
      if (inv.due > 0) {
        const key = inv.customerName || 'নগদ কাস্টমার';
        dueMap[key] = roundMoney((dueMap[key] || 0) + inv.due);
      }
    });
    const entries = Object.entries(dueMap).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      return { text: 'আলহামদুলিল্লাহ! এখন কারো কাছে কোনো টাকা বাকি নেই।', action: null };
    }
    const totalAllDue = roundMoney(entries.reduce((s, [, v]) => s + v, 0));
    const lines = entries.slice(0, 10).map(([n, v]) => `• ${n}: ${formatTaka(v)}`);
    return {
      text: `মোট বাকি: ${formatTaka(totalAllDue)}\n${lines.join('\n')}`,
      action: null,
    };
  }

  // 3. Stock / total codes count
  if (/(মোট কোড|কতটা ওষুধ|কয়টা ওষুধ|মোট স্টক|total)/i.test(q)) {
    const noPriceCount = ctx.medicines.filter((m) => !m.variants || m.variants.length === 0).length;
    return {
      text: `আপনার ইনভেন্টরিতে মোট ${ctx.medicines.length} টি কোড সেভ আছে।\n• দাম/ওজন সেট করা: ${ctx.medicines.length - noPriceCount} টি\n• দাম বাকি: ${noPriceCount} টি\n• মোট কাস্টমার: ${ctx.customers.length} জন`,
      action: null,
    };
  }

  // 4. Bulk new codes detection (comma or newline separated)
  const bulk = extractBulkCodesOffline(q, ctx.medicines);
  if (bulk.newItems.length > 0 && !/(বিল|কার্ট|যোগ করো|হিসাব করো)/i.test(q)) {
    const dupNote = bulk.duplicates.length > 0 ? `\n(${bulk.duplicates.length} টি কোড আগে থেকেই ছিল, তাই বাদ দেওয়া হয়েছে।)` : '';
    return {
      text: `আমি ${bulk.newItems.length} টি নতুন কোড পেয়েছি। সবগুলো ইনভেন্টরিতে সেভ করে নেব?${dupNote}`,
      action: {
        type: 'add_medicines',
        items: bulk.newItems,
        duplicates: bulk.duplicates,
        status: 'pending',
      },
    };
  }

  // 5. Try offline billing match
  const matchedCart = parseMessageOffline(q, ctx.medicines);
  if (matchedCart.length > 0) {
    const estTotal = roundMoney(matchedCart.reduce((s, i) => s + i.price * i.qty, 0));
    return {
      text: `ইনভেন্টরি থেকে ${matchedCart.length} টি ওষুধ পাওয়া গেছে (আনুমানিক মোট: ${formatTaka(estTotal)})। বিলে পাঠাবো?`,
      action: {
        type: 'add_to_cart',
        items: matchedCart,
        status: 'pending',
      },
    };
  }

  if (bulk.duplicates.length > 0) {
    return {
      text: `এই কোডগুলো (${bulk.duplicates.slice(0, 8).join(', ')}) আপনার ইনভেন্টরিতে আগেই সেভ করা আছে।`,
      action: null,
    };
  }

  return {
    text: 'আমি অফলাইন মোডে এটি পুরোপুরি বুঝতে পারিনি। আপনি:\n• কোড লিস্ট পেস্ট করে নতুন কোড যোগ করতে পারেন\n• "আজকের হিসাব" বা "কার কাছে বাকি?" জিজ্ঞাসা করতে পারেন\n• অথবা সেটিংসে Gemini API Key দিয়ে আরও স্মার্ট AI উত্তর পেতে পারেন।',
    action: null,
  };
};

// Call Gemini API for structured Pharmacy Assistant actions
const callGeminiAssistant = async (text, imageBase64, ctx, apiKey) => {
  if (!apiKey || !apiKey.trim()) throw new Error('NO_API_KEY');

  const todayKey = getLocalDateKey();
  const todayInvs = ctx.invoices.filter((i) => (i.dateKey || getLocalDateKey(i.createdAt)) === todayKey);
  const summarySnapshot = {
    totalMedicines: ctx.medicines.length,
    totalCustomers: ctx.customers.length,
    todayInvoicesCount: todayInvs.length,
    todaySales: roundMoney(todayInvs.reduce((s, i) => s + i.grandTotal, 0)),
    todayDue: roundMoney(todayInvs.reduce((s, i) => s + Math.max(0, i.due), 0)),
    deliveryRates: ctx.deliverySettings,
    customersWithDue: ctx.customers.map((c) => {
      const due = roundMoney(
        ctx.invoices
          .filter((inv) => (inv.customerId && inv.customerId === c.id) || (inv.customerPhone && toEn(inv.customerPhone) === toEn(c.phone)))
          .reduce((s, inv) => s + Math.max(0, inv.due), 0)
      );
      return { id: c.id, name: c.name, phone: c.phone, due };
    }),
  };

  const compactCatalog = ctx.medicines.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name || '',
    variants: (m.variants || []).map((v) => ({ id: v.id, label: v.label, price: v.price })),
  }));

  const systemPrompt = [
    'You are an intelligent Bengali assistant for a Bangladesh pharmacy / agro-medicine shop app.',
    'Always reply in clean Bengali (using English digits 0-9 for numbers, prices like ৳ 150, and units like 1kg, 500g, 50ml, 1 piece).',
    'You MUST return ONLY a valid JSON object with this exact shape:',
    '{',
    '  "reply": "Short helpful Bengali response",',
    '  "action": null OR one of:',
    '    { "type": "add_medicines", "items": [{ "code": "X-99", "name": "optional", "variants": [{ "label": "100g", "price": 150 }] }] },',
    '    { "type": "update_medicine", "medicineId": "existing id", "code": "S7", "name": "optional updated name", "variants": [{ "label": "1kg", "price": 150 }] },',
    '    { "type": "add_to_cart", "items": [{ "medicineId": "existing id", "variantId": "existing variantId or empty", "qty": 1 }] },',
    '    { "type": "add_customer", "name": "Name", "phone": "01...", "address": "optional" }',
    '}',
    'Rules:',
    '- When user gives spoken/messy codes like "জে থ্রি স্ল্যাশ টু" or "এম ৪৮", convert them cleanly to uppercase codes like "J3/2", "M48".',
    '- For add_medicines, skip codes that already exist in CATALOG (compare ignoring spaces, dashes, slashes, case). Name and variants are optional (can be "" and []).',
    '- For add_to_cart, only reference medicineId/variantId that exist in CATALOG.',
    '- For update_medicine, return the FULL updated variants array (keep untouched variants too!).',
    '- For questions about sales, due amounts, stock, or delivery calculation, answer directly in "reply" with "action": null.',
    '',
    'SUMMARY:',
    JSON.stringify(summarySnapshot),
    '',
    'CATALOG:',
    JSON.stringify(compactCatalog),
  ].join('\n');

  const userParts = [{ text: text || 'এই ছবির ওষুধের কোড ও তালিকা পড়ে সাহায্য করো।' }];
  if (imageBase64 && imageBase64.startsWith('data:')) {
    const [meta, b64] = imageBase64.split(',');
    const mimeMatch = meta.match(/data:([^;]+);base64/);
    userParts.push({
      inline_data: {
        mime_type: mimeMatch ? mimeMatch[1] : 'image/jpeg',
        data: b64,
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey.trim(),
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: userParts }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!resp.ok) {
    throw new Error(`GEMINI_HTTP_${resp.status}`);
  }
  const data = await resp.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    text: String(parsed.reply || 'বুঝেছি!'),
    action: parsed.action || null,
  };
};

function AiChatAssistant({
  medicines,
  customers,
  invoices,
  deliverySettings,
  geminiApiKey,
  customProviders = [],
  buddySettings = DEFAULT_BUDDY_SETTINGS,
  onBulkAddMedicines,
  onUpdateMedicineFromAi,
  onAddItemsToCart,
  onAddCustomerFromAi,
  onDeleteCustomerFromAi,
  onDeleteMedicineFromAi,
  onUpdateStockFromAi,
  onConfirmOrderFromAi,
  onCancelOrderFromAi,
  onDeleteDuplicatesFromAi,
  onUpdateSettings,
  onNavigate,
  onUndoSnapshot,
  showToast,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = storageService.read(AI_CHAT_STORAGE_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : [getChatInitialMessage()];
  });
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [lastSnapshot, setLastSnapshot] = useState(null);
  const [battleMode, setBattleMode] = useState(false);
  const [selectedModelKey, setSelectedModelKey] = useState(() => storageService.read(STORAGE_KEYS.selectedModel, 'default_gemini'));
  const [battleModelA, setBattleModelA] = useState(() => storageService.read(STORAGE_KEYS.battleModels, { a: 'default_gemini', b: 'default_gemini' }).a);
  const [battleModelB, setBattleModelB] = useState(() => storageService.read(STORAGE_KEYS.battleModels, { a: 'default_gemini', b: 'default_gemini' }).b);
  const [isTypingFocused, setIsTypingFocused] = useState(false);

  // Draggable floating buddy position (within viewport)
  const [buddyPos, setBuddyPos] = useState({ x: 16, y: 120 });
  const dragRef = useRef({ dragging: false, moved: false, startX: 0, startY: 0, origX: 16, origY: 120 });

  const listEndRef = useRef(null);
  const fileRef = useRef(null);
  const recognitionRef = useRef(null);

  // Build available model list (Default Gemini + all enabled Custom Providers)
  const availableModels = useMemo(() => {
    const list = [
      { key: 'default_gemini', label: 'Gemini 2.5 Flash (Built-in)', providerId: 'default_gemini', modelId: 'gemini-2.5-flash', provider: null },
    ];
    (customProviders || []).forEach((p) => {
      if (p.enabled === false) return;
      (p.models || []).forEach((m) => {
        list.push({
          key: `${p.id}::${m}`,
          label: `${p.name}: ${m}`,
          providerId: p.id,
          modelId: m,
          provider: p,
        });
      });
    });
    return list;
  }, [customProviders]);

  useEffect(() => {
    storageService.write(STORAGE_KEYS.selectedModel, selectedModelKey);
  }, [selectedModelKey]);

  useEffect(() => {
    storageService.write(STORAGE_KEYS.battleModels, { a: battleModelA, b: battleModelB });
  }, [battleModelA, battleModelB]);

  useEffect(() => {
    const onFocusIn = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') setIsTypingFocused(true);
    };
    const onFocusOut = () => setIsTypingFocused(false);
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const handleBuddyPointerDown = (e) => {
    const pt = e.touches ? e.touches[0] : e;
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: pt.clientX,
      startY: pt.clientY,
      origX: buddyPos.x,
      origY: buddyPos.y,
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - dragRef.current.startX;
      const dy = pt.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragRef.current.moved = true;
      const maxX = Math.max(20, window.innerWidth - 76);
      const maxY = Math.max(20, window.innerHeight - 110);
      setBuddyPos({
        x: Math.min(maxX, Math.max(8, dragRef.current.origX + dx)),
        y: Math.min(maxY, Math.max(24, dragRef.current.origY - dy)),
      });
    };
    const onUp = () => {
      dragRef.current.dragging = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, []);

  useEffect(() => {
    storageService.write(AI_CHAT_STORAGE_KEY, messages.slice(-60));
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => listEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [isOpen, messages.length]);

  const updateActionStatus = (msgId, newStatus) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId && m.action ? { ...m, action: { ...m.action, status: newStatus } } : m))
    );
  };

  const removeItemFromPendingAction = (msgId, itemIndex) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.action || !Array.isArray(m.action.items)) return m;
        const nextItems = m.action.items.filter((_, idx) => idx !== itemIndex);
        return { ...m, action: { ...m.action, items: nextItems } };
      })
    );
  };

  const sendMessage = async (customText = null) => {
    const content = (customText !== null ? customText : inputText).trim();
    if ((!content && !attachedImage) || isSending) return;

    const userMsg = {
      id: generateId('msg_u'),
      role: 'user',
      text: content || 'ছবি থেকে কোড ও তালিকা পড়ো',
      image: attachedImage || '',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    const currentImage = attachedImage;
    setInputText('');
    setAttachedImage('');
    setIsSending(true);

    const ctx = { medicines, customers, invoices, deliverySettings };
    try {
      const invokeOneModel = async (mKey) => {
        const found = availableModels.find((x) => x.key === mKey) || availableModels[0];
        if (!found || found.key === 'default_gemini') {
          if (geminiApiKey && geminiApiKey.trim()) {
            const res = await callGeminiAssistant(content, currentImage, ctx, geminiApiKey);
            return { modelLabel: 'Gemini 2.5 Flash', text: res.text, action: res.action || null };
          }
          const off = handleOfflineChatQuery(content, ctx);
          return { modelLabel: 'অফলাইন মোড', text: off.text, action: off.action || null };
        }
        const parsedRes = await callCustomProviderChat(found.provider, found.modelId, content, currentImage, ctx);
        return { modelLabel: found.label, text: parsedRes.reply || 'বুঝেছি!', action: parsedRes.action || null };
      };

      // BATTLE ARENA MODE (Query 2 models simultaneously)
      if (battleMode && navigator.onLine) {
        const [resA, resB] = await Promise.allSettled([
          invokeOneModel(battleModelA),
          invokeOneModel(battleModelB),
        ]);
        const fmt = (r, fallbackKey) =>
          r.status === 'fulfilled'
            ? r.value
            : { modelLabel: fallbackKey, text: `এরর: ${r.reason?.message || 'সংযোগ ব্যর্থ'}` };
        const aData = fmt(resA, battleModelA);
        const bData = fmt(resB, battleModelB);
        setMessages((prev) => [
          ...prev,
          {
            id: generateId('msg_battle'),
            role: 'assistant',
            isBattle: true,
            battleA: aData,
            battleB: bData,
            text: '',
            createdAt: new Date().toISOString(),
          },
        ]);
        return;
      }

      // SINGLE MODEL MODE
      let result;
      const chosen = availableModels.find((x) => x.key === selectedModelKey) || availableModels[0];
      if (navigator.onLine && chosen && chosen.key !== 'default_gemini') {
        try {
          const parsedRes = await callCustomProviderChat(chosen.provider, chosen.modelId, content, currentImage, ctx);
          result = { text: parsedRes.reply || 'বুঝেছি!', action: parsedRes.action || null };
        } catch (err) {
          result = handleOfflineChatQuery(content, ctx);
          result.text = `(${chosen.label} এরর: ${err.message} — অফলাইন মোডে উত্তর)\n${result.text}`;
        }
      } else if (navigator.onLine && geminiApiKey && geminiApiKey.trim()) {
        try {
          result = await callGeminiAssistant(content, currentImage, ctx, geminiApiKey);
        } catch {
          result = handleOfflineChatQuery(content, ctx);
          result.text = `(AI লিমিট/সংযোগ সমস্যা — অফলাইন মোডে উত্তর)\n${result.text}`;
        }
      } else {
        if (currentImage) {
          result = {
            text: 'ছবি পড়ার জন্য ইন্টারনেট এবং সেটিংসে Gemini API Key প্রয়োজন।',
            action: null,
          };
        } else {
          result = handleOfflineChatQuery(content, ctx);
        }
      }

      // Normalize AI action payloads safely
      let normalizedAction = null;
      if (result.action && result.action.type) {
        if (result.action.type === 'add_medicines' && Array.isArray(result.action.items)) {
          const existingNorm = new Set(medicines.map((m) => normalizeCode(m.code)));
          const cleaned = result.action.items
            .filter((it) => it && it.code && !existingNorm.has(normalizeCode(it.code)))
            .map((it) => ({
              id: generateId('med'),
              code: String(it.code).trim().toUpperCase(),
              name: String(it.name || '').trim(),
              variants: Array.isArray(it.variants)
                ? it.variants
                    .filter((v) => v && (v.label || parseNum(v.price) > 0))
                    .map((v) => ({
                      id: generateId('var'),
                      label: String(v.label || '').trim(),
                      price: roundMoney(Math.max(0, parseNum(v.price))),
                    }))
                : [],
            }));
          if (cleaned.length > 0) {
            normalizedAction = { type: 'add_medicines', items: cleaned, status: 'pending' };
          }
        } else if (result.action.type === 'add_to_cart' && Array.isArray(result.action.items)) {
          const mapped = [];
          for (const it of result.action.items) {
            const med = medicines.find((m) => m.id === it.medicineId || normalizeCode(m.code) === normalizeCode(it.code));
            if (!med) continue;
            const variant = (med.variants || []).find((v) => v.id === it.variantId) || med.variants?.[0] || { id: 'v_default', label: '1 piece', price: 0 };
            mapped.push({
              medicineId: med.id,
              code: med.code,
              name: med.name || med.code,
              variantId: variant.id,
              variantLabel: variant.label,
              price: roundMoney(variant.price),
              qty: Math.max(1, Math.round(parseNum(it.qty) || 1)),
            });
          }
          if (mapped.length > 0) {
            normalizedAction = { type: 'add_to_cart', items: mapped, status: 'pending' };
          }
        } else if (result.action.type === 'update_medicine' && result.action.medicineId) {
          const target = medicines.find((m) => m.id === result.action.medicineId);
          if (target) {
            normalizedAction = {
              type: 'update_medicine',
              medicineId: target.id,
              code: result.action.code || target.code,
              name: typeof result.action.name === 'string' ? result.action.name : target.name,
              variants: Array.isArray(result.action.variants)
                ? result.action.variants.map((v) => ({
                    id: v.id || generateId('var'),
                    label: String(v.label || '').trim(),
                    price: roundMoney(Math.max(0, parseNum(v.price))),
                  }))
                : target.variants,
              status: 'pending',
            };
          }
        } else if (result.action.type === 'add_customer' && (result.action.name || result.action.phone)) {
          normalizedAction = {
            type: 'add_customer',
            name: String(result.action.name || '').trim(),
            phone: String(result.action.phone || '').trim(),
            address: String(result.action.address || '').trim(),
            status: 'pending',
          };
        } else if (result.action.type === 'update_settings' && result.action.payload) {
          normalizedAction = {
            type: 'update_settings',
            label: result.action.label || 'সেটিংস আপডেট করুন',
            payload: result.action.payload,
            status: 'pending',
          };
        } else if (result.action.type === 'navigate' && result.action.payload?.tab) {
          normalizedAction = {
            type: 'navigate',
            label: result.action.label || `${result.action.payload.tab} পেজে যান`,
            payload: result.action.payload,
            status: 'pending',
          };
        } else if (result.action.type === 'add_medicine' && result.action.payload?.code) {
          const it = result.action.payload;
          normalizedAction = {
            type: 'add_medicines',
            items: [{
              id: generateId('med'),
              code: String(it.code).trim().toUpperCase(),
              name: String(it.name || '').trim(),
              stock: Number(it.stock ?? 0),
              unitWeightG: Number(it.unitWeightG ?? 0),
              variants: Array.isArray(it.variants)
                ? it.variants.map((v) => ({
                    id: generateId('var'),
                    label: String(v.label || '').trim(),
                    price: roundMoney(Math.max(0, parseNum(v.price))),
                  }))
                : [],
            }],
            status: 'pending',
          };
        } else if (result.action.type === 'add_to_cart') {
          const rawItems = Array.isArray(result.action.payload?.items)
            ? result.action.payload.items
            : Array.isArray(result.action.items)
              ? result.action.items
              : [];
          const mappedItems = rawItems
            .map((it) => {
              const codeKey = normalizeCode(it.code || '');
              const nameKey = normalizeBnText(it.name || '');
              const matched = (medicines || []).find(
                (m) =>
                  (codeKey && normalizeCode(m.code) === codeKey) ||
                  (nameKey && normalizeBnText(m.name).includes(nameKey))
              );
              if (!matched) return null;
              const vars = Array.isArray(matched.variants) ? matched.variants : [];
              const wantedLabel = normalizeBnText(it.variantLabel || it.variant || '');
              const matchedVar = wantedLabel
                ? vars.find((v) => normalizeBnText(v.label).includes(wantedLabel)) || vars[0]
                : vars[0];
              if (!matchedVar) return null;
              return {
                medicineId: matched.id,
                code: matched.code,
                name: matched.name,
                variantId: matchedVar.id,
                variantLabel: matchedVar.label,
                price: Number(matchedVar.price || 0),
                qty: Math.max(1, Math.round(parseNum(it.qty || it.quantity || 1))),
                unitWeightG: Number(matchedVar.unitWeightG ?? matched.unitWeightG ?? 0),
              };
            })
            .filter(Boolean);
          if (mappedItems.length > 0) {
            normalizedAction = {
              type: 'add_to_cart',
              label: result.action.label || 'বিলে যোগ করুন',
              items: mappedItems,
              status: 'pending',
            };
          }
        } else if (
          ['update_stock', 'delete_medicine', 'delete_customer', 'confirm_order', 'cancel_order', 'delete_duplicates'].includes(result.action.type)
        ) {
          normalizedAction = {
            type: result.action.type,
            label: result.action.label || 'অ্যাকশনটি নিশ্চিত করুন',
            payload: result.action.payload || {},
            status: 'pending',
          };
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: generateId('msg_a'),
          role: 'assistant',
          text: result.text,
          action: normalizedAction,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleConfirmAction = (msg) => {
    const act = msg.action;
    if (!act || act.status !== 'pending') return;

    if (act.type === 'add_medicines' && act.items?.length > 0) {
      setLastSnapshot({ medicines, customers });
      onBulkAddMedicines(act.items);
      updateActionStatus(msg.id, 'done');
    } else if (act.type === 'update_medicine') {
      setLastSnapshot({ medicines, customers });
      onUpdateMedicineFromAi(act);
      updateActionStatus(msg.id, 'done');
    } else if (act.type === 'add_to_cart' && act.items?.length > 0) {
      onAddItemsToCart(act.items);
      updateActionStatus(msg.id, 'done');
      setIsOpen(false);
    } else if (act.type === 'add_customer') {
      setLastSnapshot({ medicines, customers });
      onAddCustomerFromAi({ name: act.name, phone: act.phone, address: act.address });
      updateActionStatus(msg.id, 'done');
    } else if (act.type === 'update_settings' && act.payload && onUpdateSettings) {
      onUpdateSettings(act.payload);
      updateActionStatus(msg.id, 'done');
    } else if (act.type === 'navigate' && act.payload?.tab && onNavigate) {
      onNavigate(act.payload.tab);
      updateActionStatus(msg.id, 'done');
      setIsOpen(false);
    } else if (act.type === 'update_stock' && onUpdateStockFromAi) {
      setLastSnapshot({ medicines, customers });
      const ok = onUpdateStockFromAi(act.payload || {}) !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    } else if (act.type === 'delete_medicine' && onDeleteMedicineFromAi) {
      setLastSnapshot({ medicines, customers });
      const ok = onDeleteMedicineFromAi(act.payload || {}) !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    } else if (act.type === 'delete_customer' && onDeleteCustomerFromAi) {
      setLastSnapshot({ medicines, customers });
      const ok = onDeleteCustomerFromAi(act.payload || {}) !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    } else if (act.type === 'confirm_order' && onConfirmOrderFromAi) {
      const ok = onConfirmOrderFromAi(act.payload || {}) !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    } else if (act.type === 'cancel_order' && onCancelOrderFromAi) {
      const ok = onCancelOrderFromAi(act.payload || {}) !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    } else if (act.type === 'delete_duplicates' && onDeleteDuplicatesFromAi) {
      setLastSnapshot({ medicines, customers });
      const ok = onDeleteDuplicatesFromAi() !== false;
      updateActionStatus(msg.id, ok ? 'done' : 'failed');
    }
  };

  const handleUndo = () => {
    if (!lastSnapshot) return;
    onUndoSnapshot(lastSnapshot);
    setLastSnapshot(null);
  };

  const toggleVoiceInput = async () => {
    if (isListening) {
      try {
        if (isNativeCapacitor() && window.Capacitor?.Plugins?.SpeechRecognition?.stop) {
          await window.Capacitor.Plugins.SpeechRecognition.stop();
        } else {
          recognitionRef.current?.stop();
        }
      } catch {
        // ignore stop error
      }
      setIsListening(false);
      return;
    }

    // 1. Native Android Capacitor SpeechRecognition plugin (when installed)
    if (isNativeCapacitor() && window.Capacitor?.Plugins?.SpeechRecognition) {
      try {
        const NativeSR = window.Capacitor.Plugins.SpeechRecognition;
        const perm = await NativeSR.checkPermissions?.();
        if (perm && perm.speechRecognition !== 'granted') {
          const req = await NativeSR.requestPermissions?.();
          if (req?.speechRecognition !== 'granted') {
            showToast('মাইক্রোফোন অনুমতি দেওয়া হয়নি', 'error');
            return;
          }
        }
        setIsListening(true);
        const res = await NativeSR.start({
          language: 'bn-BD',
          maxResults: 1,
          prompt: 'কথা বলুন...',
          partialResults: false,
          popup: true,
        });
        const spoken = res?.matches?.[0] || '';
        if (spoken) {
          setInputText((prev) => (prev ? `${prev}, ${spoken}` : spoken));
        }
      } catch {
        showToast('নেটিভ ভয়েস ইনপুট চালু করা যায়নি', 'error');
      } finally {
        setIsListening(false);
      }
      return;
    }

    // 2. Web Browser SpeechRecognition fallback
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('আপনার ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়', 'error');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'bn-BD';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText((prev) => (prev ? `${prev}, ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        showToast('ভয়েস শুনতে সমস্যা হয়েছে', 'error');
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      showToast('ভয়েস চালু করা যায়নি', 'error');
    }
  };

  const handleImageAttach = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 900, 0.78);
      setAttachedImage(dataUrl);
    } catch {
      showToast('ছবি প্রসেস করতে সমস্যা হয়েছে', 'error');
    }
    e.target.value = '';
  };

  const quickPrompts = [
    'আজকের হিসাব',
    'কার কাছে বাকি?',
    'মোট কোড',
    'নতুন কোড যোগ',
  ];

  return (
    <>
      {/* Draggable In-App Floating AI Buddy Button */}
      {buddySettings?.enabled !== false && !(buddySettings?.hideWhileTyping && isTypingFocused && !isOpen) && (
        <button
          type="button"
          onMouseDown={handleBuddyPointerDown}
          onTouchStart={handleBuddyPointerDown}
          onClick={() => {
            if (dragRef.current.moved) return;
            if (buddySettings?.vibrate && navigator.vibrate) {
              try { navigator.vibrate(25); } catch {}
            }
            setIsOpen(true);
          }}
          style={{
            left: `${buddyPos.x}px`,
            bottom: `${buddyPos.y}px`,
            opacity: buddySettings?.opacity ?? 0.95,
            transform: `scale(${buddySettings?.size || 1})`,
          }}
          className="fixed z-30 shadow-xl select-none touch-none no-print flex items-center justify-center transition-opacity active:scale-95"
          aria-label="AI চ্যাট অ্যাসিস্ট্যান্ট খুলুন"
          title="ড্র্যাগ করে সরান • ট্যাপ করে AI চ্যাট খুলুন"
        >
          {buddySettings?.avatar === 'pill' ? (
            <span className="h-12 px-3.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center gap-1.5 font-bold text-xs border border-white/40 shadow-lg">
              <Sparkles className="w-4 h-4" />
              <span>AI চ্যাট</span>
            </span>
          ) : (
            <span className="w-14 h-14 rounded-full bg-white border-2 border-emerald-500 shadow-lg flex items-center justify-center text-3xl">
              {BUDDY_AVATARS[buddySettings?.avatar || 'mist']?.emoji || '👻'}
            </span>
          )}
        </button>
      )}

      {/* Slide-up AI Chat Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-[85] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="w-full max-w-md sm:max-w-lg h-[84vh] sm:h-[78vh] bg-[#F3F4F6] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">AI চ্যাট অ্যাসিস্ট্যান্ট</h2>
                  <p className="text-[11px] text-emerald-100">
                    {geminiApiKey ? 'Gemini AI + অফলাইন ব্যাকআপ' : 'অফলাইন স্মার্ট মোড'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setBattleMode((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition ${
                    battleMode ? 'bg-amber-400 text-gray-900 shadow-sm' : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                  title="Battle Arena (একসাথে ২টি মডেল)"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{battleMode ? 'ON' : 'Battle'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="p-2 rounded-full hover:bg-white/20"
                  title="চ্যাট মুছুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full hover:bg-white/20"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Model Selector Bar (Single or Battle Arena Dual) */}
            <div className="px-3 py-2 bg-emerald-50 border-b border-emerald-200 shrink-0">
              {!battleMode ? (
                <select
                  value={selectedModelKey}
                  onChange={(e) => setSelectedModelKey(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {availableModels.map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={battleModelA}
                    onChange={(e) => setBattleModelA(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-amber-400 text-[11px] font-bold text-gray-800 focus:outline-none"
                  >
                    {availableModels.map((m) => (
                      <option key={`a_${m.key}`} value={m.key}>A: {m.label}</option>
                    ))}
                  </select>
                  <select
                    value={battleModelB}
                    onChange={(e) => setBattleModelB(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-blue-400 text-[11px] font-bold text-gray-800 focus:outline-none"
                  >
                    {availableModels.map((m) => (
                      <option key={`b_${m.key}`} value={m.key}>B: {m.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 bg-white border-b border-gray-200 flex gap-1.5 overflow-x-auto shrink-0">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => {
                    if (qp === 'নতুন কোড যোগ') {
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: generateId('msg_tip'),
                          role: 'assistant',
                          text: 'নোটস অ্যাপ থেকে কোডগুলো কপি করে নিচে পেস্ট করুন (যেমন: J3/2, M48, D55) অথবা মাইক বাটনে চাপ দিয়ে মুখে বলুন। আমি ডুপ্লিকেট বাদ দিয়ে শুধু নতুন কোডগুলো সেভ করার কার্ড দেখাবো!',
                          action: null,
                          createdAt: new Date().toISOString(),
                        },
                      ]);
                    } else {
                      sendMessage(qp);
                    }
                  }}
                  className="whitespace-nowrap text-[11px] font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 active:scale-95 transition"
                >
                  {qp}
                </button>
              ))}
              {lastSnapshot && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="whitespace-nowrap text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Undo
                </button>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                if (msg.isBattle) {
                  return (
                    <div key={msg.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { tag: 'Model A', data: msg.battleA, cls: 'border-amber-300 bg-amber-50/40' },
                        { tag: 'Model B', data: msg.battleB, cls: 'border-blue-300 bg-blue-50/40' },
                      ].map((side) => (
                        <div key={side.tag} className={`rounded-2xl p-3 border shadow-sm text-xs whitespace-pre-line ${side.cls}`}>
                          <p className="text-[10px] font-extrabold text-gray-600 mb-1 flex items-center gap-1">
                            <Swords className="w-3 h-3" /> {side.tag}: {side.data?.modelLabel}
                          </p>
                          <div className="text-gray-800 leading-relaxed">{side.data?.text}</div>
                        </div>
                      ))}
                    </div>
                  );
                }
                return (
                  <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm whitespace-pre-line ${
                        isUser
                          ? 'bg-emerald-600 text-white rounded-br-sm'
                          : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                      }`}
                    >
                      {msg.image && (
                        <img src={msg.image} alt="সংযুক্ত ছবি" className="w-36 h-auto rounded-lg mb-2 border border-white/20" />
                      )}
                      <div>{msg.text}</div>

                      {/* Confirmation / Action Cards */}
                      {msg.action && msg.action.type === 'add_medicines' && (
                        <div className="mt-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-2">
                          <div className="flex flex-wrap gap-1">
                            {msg.action.items.map((it, idx) => (
                              <span
                                key={`${it.code}_${idx}`}
                                className="inline-flex items-center gap-1 bg-white border border-emerald-200 text-emerald-900 text-[11px] font-semibold px-2 py-0.5 rounded-lg"
                              >
                                {it.code}{it.name ? ` - ${it.name}` : ''}
                                {msg.action.status === 'pending' && (
                                  <button
                                    type="button"
                                    onClick={() => removeItemFromPendingAction(msg.id, idx)}
                                    className="text-red-500 hover:text-red-700"
                                    aria-label="বাদ দিন"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                          {msg.action.status === 'pending' && msg.action.items.length > 0 && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                সবগুলো সেভ করুন ({msg.action.items.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionStatus(msg.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                              >
                                বাদ দিন
                              </button>
                            </div>
                          )}
                          {msg.action.status === 'done' && (
                            <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> ইনভেন্টরিতে সেভ হয়েছে
                            </p>
                          )}
                          {msg.action.status === 'cancelled' && (
                            <p className="text-[11px] text-gray-500">বাতিল করা হয়েছে</p>
                          )}
                        </div>
                      )}

                      {msg.action && msg.action.type === 'add_to_cart' && (
                        <div className="mt-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-2">
                          <div className="space-y-1">
                            {msg.action.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between text-[11px] bg-white px-2 py-1 rounded border border-emerald-100">
                                <span className="font-semibold text-gray-800">{it.code} × {it.qty}</span>
                                <span className="font-bold text-emerald-700">{formatTaka(it.price * it.qty)}</span>
                              </div>
                            ))}
                          </div>
                          {msg.action.status === 'pending' ? (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                বিলিং পেজে পাঠান
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionStatus(msg.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                              >
                                বাদ দিন
                              </button>
                            </div>
                          ) : msg.action.status === 'done' ? (
                            <p className="text-[11px] font-bold text-emerald-700">✓ বিলিং কার্টে যোগ হয়েছে</p>
                          ) : (
                            <p className="text-[11px] text-gray-500">বাতিল করা হয়েছে</p>
                          )}
                        </div>
                      )}

                      {msg.action && msg.action.type === 'update_medicine' && (
                        <div className="mt-2.5 bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-2">
                          <div className="text-[11px] font-semibold text-amber-900">
                            {msg.action.code}{msg.action.name ? ` - ${msg.action.name}` : ''}
                            <div className="flex flex-wrap gap-1 mt-1">
                              {(msg.action.variants || []).map((v, idx) => (
                                <span key={idx} className="bg-white border border-amber-200 px-2 py-0.5 rounded">
                                  {v.label}: {formatTaka(v.price)}
                                </span>
                              ))}
                            </div>
                          </div>
                          {msg.action.status === 'pending' ? (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                হ্যাঁ, আপডেট করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionStatus(msg.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : msg.action.status === 'done' ? (
                            <p className="text-[11px] font-bold text-emerald-700">✓ আপডেট সম্পন্ন হয়েছে</p>
                          ) : (
                            <p className="text-[11px] text-gray-500">বাতিল করা হয়েছে</p>
                          )}
                        </div>
                      )}

                      {msg.action && msg.action.type === 'add_customer' && (
                        <div className="mt-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-1.5">
                          <p className="text-[11px] font-bold text-gray-900">{msg.action.name}</p>
                          <p className="text-[11px] text-gray-600">{msg.action.phone}{msg.action.address ? ` • ${msg.action.address}` : ''}</p>
                          {msg.action.status === 'pending' ? (
                            <div className="flex gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                কাস্টমার সেভ করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionStatus(msg.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : msg.action.status === 'done' ? (
                            <p className="text-[11px] font-bold text-emerald-700">✓ কাস্টমার সেভ হয়েছে</p>
                          ) : (
                            <p className="text-[11px] text-gray-500">বাতিল করা হয়েছে</p>
                          )}
                        </div>
                      )}

                      {msg.action && ['update_settings', 'navigate', 'update_stock', 'delete_medicine', 'delete_customer', 'confirm_order', 'cancel_order', 'delete_duplicates'].includes(msg.action.type) && (
                        <div className="mt-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-1.5">
                          <p className="text-[11px] font-bold text-gray-900">
                            {msg.action.label || (msg.action.type === 'update_settings' ? 'সেটিংস আপডেট করুন' : 'পেজে যান')}
                          </p>
                          {msg.action.status === 'pending' ? (
                            <div className="flex gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                {msg.action.label || 'নিশ্চিত করুন'}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionStatus(msg.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : msg.action.status === 'done' ? (
                            <p className="text-[11px] font-bold text-emerald-700">✓ সম্পন্ন হয়েছে</p>
                          ) : msg.action.status === 'failed' ? (
                            <p className="text-[11px] font-bold text-red-600">× সম্পন্ন হয়নি (তথ্য পাওয়া যায়নি)</p>
                          ) : (
                            <p className="text-[11px] text-gray-500">বাতিল করা হয়েছে</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-2xl px-3.5 py-2 text-xs text-gray-500 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    চিন্তা করছি...
                  </div>
                </div>
              )}
              <div ref={listEndRef} />
            </div>

            {/* Attached Image Preview */}
            {attachedImage && (
              <div className="px-3 pt-2 bg-white border-t border-gray-200 flex items-center gap-2">
                <div className="relative">
                  <img src={attachedImage} alt="preview" className="w-12 h-12 rounded-lg object-cover border border-emerald-200" />
                  <button
                    type="button"
                    onClick={() => setAttachedImage('')}
                    className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-[11px] text-gray-600">ছবি সংযুক্ত হয়েছে (AI দিয়ে পড়বে)</span>
              </div>
            )}

            {/* Input Bar */}
            <div className="p-2.5 bg-white border-t border-gray-200 flex items-end gap-1.5 shrink-0">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleImageAttach}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center shrink-0"
                aria-label="ছবি সংযুক্ত করুন"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition text-[11px] font-bold ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
                aria-label="ভয়েস ইনপুট"
                title="ভয়েসে বলুন"
              >
                {isListening ? 'ON' : '🎤'}
              </button>
              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="কোড, অর্ডার বা প্রশ্ন লিখুন..."
                className="flex-1 min-w-0 max-h-24 resize-none bg-gray-100 rounded-2xl px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                type="button"
                disabled={(!inputText.trim() && !attachedImage) || isSending}
                onClick={() => sendMessage()}
                className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
                aria-label="পাঠান"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmClearOpen}
        title="চ্যাট হিস্ট্রি মুছবেন?"
        message="এতে AI চ্যাটের সব আগের মেসেজ মুছে যাবে (আপনার ওষুধ বা বিলের কোনো ডাটা মুছবে না)।"
        confirmLabel="হ্যাঁ, মুছুন"
        onConfirm={() => {
          setMessages([getChatInitialMessage()]);
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </>
  );
}

// ==========================================
// 9. MAIN APP SHELL (BOTTOM NAV & STATE)
// ==========================================

// ==========================================
// MERGED FROM App (1)_4.jsx: Universal AI System Prompt, JSON Parser & Stock/Order Helpers
// ==========================================
// ==========================================
// ১. ইউনিভার্সাল AI সিস্টেম প্রম্পট ও JSON পার্সার
// (যেকোনো ৫০–৬০টি AI মডেলের জন্যই কাজ করবে)
// ==========================================
const buildUniversalSystemPrompt = (context) => {
  const meds = Array.isArray(context.medicines) ? context.medicines : [];
  const pendingBills = Array.isArray(context.pendingBills) ? context.pendingBills : [];
  const lowStockList = (context.lowStockItems || [])
    .map((m) => `${m.name} (${m.code}): ${m.stock ?? 0} পিস`)
    .join(', ');

  const catalogLines = meds
    .slice(0, 120)
    .map((m) => {
      const vars = (Array.isArray(m.variants) ? m.variants : [])
        .map((v) => `${v.label}:৳${v.price}`)
        .join(', ');
      return `- ${m.code} | ${m.name || ''} | ${vars || 'দাম নেই'}`;
    })
    .join('\n');

  const pendingLines = pendingBills
    .slice(0, 20)
    .map((b) => `- ${b.invoiceNo} | ${b.customerName || 'কাস্টমার'} | ৳${b.grandTotal}`)
    .join('\n');

  const dupInfo = findDuplicateMedicines(meds);

  return `তুমি "Geo Pharmacy" অ্যাপের স্মার্ট AI অ্যাসিস্ট্যান্ট।
ইউজারের মেসেজ বা WhatsApp অর্ডার স্ক্রিনশট বুঝে বাংলায় সংক্ষিপ্ত উত্তর দাও।

গুরুত্বপূর্ণ নিয়ম:
1. নতুন বিল তৈরি করতে বা কার্টে ওষুধ যোগ করতে বললে (যেমন: "এই বিলটা তৈরি কর" বা স্ক্রিনশট দিলে) অবশ্যই "add_to_cart" অ্যাকশন ব্যবহার করো। payload: {"items": [{"code": "J10/1", "name": "ডায়নামিক", "variantLabel": "100 ml", "qty": 3}]}
2. "confirm_order" অ্যাকশন শুধুমাত্র নিচের পেন্ডিং অর্ডারের তালিকায় আগে থেকে থাকা invoiceNo কনফার্ম করার জন্য ব্যবহার করবে। নতুন বিলের জন্য কখনো "confirm_order" দেবে না!
3. হুবহু ডুপ্লিকেট ওষুধ ডিলিট করতে বললে "delete_duplicates" অ্যাকশন দেবে (বর্তমানে ${dupInfo.duplicateCount} টি হুবহু ডুপ্লিকেট পাওয়া গেছে)।
4. নিচের ওষুধের তালিকা থেকে সঠিক code ও variantLabel মিলিয়ে নেবে। তালিকায় না থাকলে স্পষ্টভাবে বলবে কোন ওষুধটি পাওয়া যায়নি।

বর্তমান ডেটা সারাংশ:
- স্টক ট্র্যাকিং: ${context.stockEnabled ? 'চালু' : 'বন্ধ'} (লো-স্টক লিমিট: ${context.lowStockLimit})
- মোট ওষুধ: ${meds.length} টি (হুবহু ডুপ্লিকেট: ${dupInfo.duplicateCount} টি)
- মোট কাস্টমার: ${(context.customers || []).length} জন
- পেন্ডিং অর্ডার: ${pendingBills.length} টি
- কনফার্মড মোট বিক্রি: ৳${context.totalSales}
- কনফার্মড মোট বাকি: ৳${context.totalDue}
- লো-স্টক ওষুধ: ${lowStockList || 'নেই'}

ওষুধের তালিকা (প্রথম ${Math.min(120, meds.length)} টি):
${catalogLines || 'কোনো ওষুধ নেই'}

পেন্ডিং অর্ডার তালিকা:
${pendingLines || 'কোনো পেন্ডিং অর্ডার নেই'}

অবশ্যই নিচের JSON ফরম্যাটে উত্তর দেবে (অন্য কোনো বাড়তি টেক্সট লিখবে না):
{
  "reply": "ইউজারের জন্য বাংলায় সংক্ষিপ্ত উত্তর",
  "action": {
    "type": "add_to_cart | add_medicine | update_stock | delete_medicine | delete_duplicates | add_customer | delete_customer | confirm_order | cancel_order | update_settings | navigate",
    "label": "বাটনে দেখানোর সংক্ষিপ্ত লেখা",
    "payload": {}
  }
}

শুধু সাধারণ প্রশ্ন বা হিসাব জানতে চাইলে "action": null দেবে।`;
};

const parseUniversalAIResponse = (rawText) => {
  if (!rawText) return { reply: 'কোনো উত্তর পাওয়া যায়নি।', action: null };
  const text = typeof rawText === 'string' ? rawText.trim() : JSON.stringify(rawText);

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        // Fallback if malformed JSON inside braces
      }
    }
    return { reply: text, action: null };
  }
};

// LocalStorage helper

// Helper: Stock badge status (from App (1)_4.jsx)
export const getStockStatus = (stock, lowStockLimit = 5, stockEnabled = true) => {
  if (!stockEnabled) return { level: 'disabled', label: 'ট্র্যাকিং বন্ধ' };
  const qty = Number(stock ?? 0);
  if (qty <= 0) return { level: 'out', label: 'স্টক আউট' };
  if (qty <= Number(lowStockLimit)) return { level: 'low', label: `লো-স্টক (${qty})` };
  return { level: 'ok', label: `স্টক: ${qty}` };
};

// Helper: Confirm order -> deduct stock & mark confirmed (from App (1)_4.jsx)
export const applyConfirmOrder = (bills, medicines, billId, stockEnabled = true) => {
  const target = bills.find((b) => b.id === billId);
  if (!target || target.status === 'confirmed') return { bills, medicines, changed: false };
  const updatedMedicines = stockEnabled
    ? medicines.map((m) => {
        if (m.trackStock === false) return m;
        const item = (target.items || []).find((it) => it.medicineId === m.id || it.code === m.code || it.name === m.name);
        if (!item) return m;
        const qty = Number(item.qty || item.quantity || 1);
        return { ...m, stock: Math.max(0, Number(m.stock ?? 0) - qty) };
      })
    : medicines;
  const updatedBills = bills.map((b) =>
    b.id === billId ? { ...b, status: 'confirmed', confirmedAt: new Date().toISOString() } : b
  );
  return { bills: updatedBills, medicines: updatedMedicines, changed: true };
};

// Helper: Cancel order -> remove pending bill (from App (1)_4.jsx)
export const applyCancelOrder = (bills, billId) => ({
  bills: bills.filter((b) => b.id !== billId),
  changed: bills.some((b) => b.id === billId),
});

export { buildUniversalSystemPrompt, parseUniversalAIResponse };

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [medicines, setMedicines] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [deliverySettings, setDeliverySettings] = useState(DEFAULT_DELIVERY_SETTINGS);
  const [shopInfo, setShopInfo] = useState(DEFAULT_SHOP_INFO);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [customProviders, setCustomProviders] = useState(DEFAULT_CUSTOM_PROVIDERS);
  const [buddySettings, setBuddySettings] = useState(DEFAULT_BUDDY_SETTINGS);
  const [featureFlags, setFeatureFlags] = useState(DEFAULT_FEATURE_FLAGS);
  const [adminPin, setAdminPin] = useState(DEFAULT_ADMIN_PIN);
  const [cart, setCart] = useState([]);
  const [pendingAutofill, setPendingAutofill] = useState(null);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [isParsingMessage, setIsParsingMessage] = useState(false);
  const [lastSync, setLastSync] = useState(new Date().toISOString());
  const [isReady, setIsReady] = useState(false);
  const [toast, setToast] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const toastTimerRef = useRef(null);

  // Firebase Auth & Cloud Sync state
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [lastCloudSync, setLastCloudSync] = useState('');
  const skipNextAutoSyncRef = useRef(true);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // Load initial data from localStorage + inject Bengali Fonts, PWA manifest & Print styles
  useEffect(() => {
    const initial = storageService.loadInitialState();
    setMedicines(initial.medicines);
    setCustomers(initial.customers);
    setInvoices(initial.invoices);
    setDeliverySettings(initial.deliverySettings);
    setShopInfo(initial.shopInfo);
    setLastSync(initial.lastSync);
    setAutoBackupEnabled(storageService.read(STORAGE_KEYS.autoBackup, true));
    setLastCloudSync(storageService.read(STORAGE_KEYS.lastCloudSync, ''));
    setGeminiApiKey(storageService.read(STORAGE_KEYS.geminiApiKey, ''));
    setCustomProviders(storageService.read(STORAGE_KEYS.customProviders, DEFAULT_CUSTOM_PROVIDERS));
    setBuddySettings({ ...DEFAULT_BUDDY_SETTINGS, ...(storageService.read(STORAGE_KEYS.buddySettings, {}) || {}) });
    setFeatureFlags({ ...DEFAULT_FEATURE_FLAGS, ...(storageService.read(STORAGE_KEYS.featureFlags, {}) || {}) });
    setAdminPin(String(storageService.read(STORAGE_KEYS.adminPin, DEFAULT_ADMIN_PIN) || DEFAULT_ADMIN_PIN));
    setIsReady(true);

    // Inject Google Fonts (Hind Siliguri + Noto Sans Bengali)
    if (!document.getElementById('bn-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'bn-google-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }

    // Inject PWA Manifest Blob URL
    if (!document.getElementById('pwa-manifest-link')) {
      const manifest = {
        name: 'ফার্মেসি কোড ও ইনভেন্টরি',
        short_name: 'ফার্মেসি বিলিং',
        start_url: '.',
        display: 'standalone',
        background_color: '#F3F4F6',
        theme_color: '#059669',
        lang: 'bn',
      };
      try {
        const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('link');
        link.id = 'pwa-manifest-link';
        link.rel = 'manifest';
        link.href = url;
        document.head.appendChild(link);
      } catch {
        // Ignore in restricted environments
      }
    }

    // Capture install prompt
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const markSynced = () => {
    const now = new Date().toISOString();
    setLastSync(now);
    storageService.write(STORAGE_KEYS.lastSync, now);
  };

  // Persist changes
  const handleSaveMedicine = (med, isEdit) => {
    setMedicines((prev) => {
      const updated = isEdit ? prev.map((m) => (m.id === med.id ? med : m)) : [med, ...prev];
      storageService.write(STORAGE_KEYS.medicines, updated);
      return updated;
    });
    markSynced();
    showToast(isEdit ? 'ওষুধের তথ্য আপডেট হয়েছে!' : 'নতুন ওষুধ সংরক্ষণ করা হয়েছে!');
  };

  const handleDeleteMedicine = (id) => {
    setMedicines((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      storageService.write(STORAGE_KEYS.medicines, updated);
      return updated;
    });
    markSynced();
    showToast('ওষুধটি মুছে ফেলা হয়েছে');
  };

  const handleSaveCustomer = (cust, isEdit) => {
    setCustomers((prev) => {
      const updated = isEdit ? prev.map((c) => (c.id === cust.id ? cust : c)) : [cust, ...prev];
      storageService.write(STORAGE_KEYS.customers, updated);
      return updated;
    });
    markSynced();
    showToast(isEdit ? 'কাস্টমারের তথ্য আপডেট হয়েছে!' : 'নতুন কাস্টমার যুক্ত হয়েছে!');
  };

  const handleDeleteCustomer = (id) => {
    setCustomers((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      storageService.write(STORAGE_KEYS.customers, updated);
      return updated;
    });
    markSynced();
    showToast('কাস্টমার মুছে ফেলা হয়েছে');
  };

  const handleSaveInvoice = (invoice, shouldSaveNewCustomer) => {
    let finalInvoice = { ...invoice };
    if (shouldSaveNewCustomer) {
      const existing = customers.find(
        (c) => c.phone && invoice.customerPhone && toEn(c.phone) === toEn(invoice.customerPhone)
      );
      if (existing) {
        finalInvoice.customerId = existing.id;
      } else {
        const newCust = {
          id: generateId('cust'),
          name: invoice.customerName || 'নতুন কাস্টমার',
          phone: invoice.customerPhone || '',
          address: invoice.customerAddress || '',
          createdAt: new Date().toISOString(),
        };
        finalInvoice.customerId = newCust.id;
        setCustomers((prev) => {
          const updated = [newCust, ...prev];
          storageService.write(STORAGE_KEYS.customers, updated);
          return updated;
        });
      }
    }

    const isUpdatingExisting = Boolean(editingInvoice && finalInvoice.id === editingInvoice.id);
    setInvoices((prev) => {
      const updated = isUpdatingExisting
        ? prev.map((inv) => (inv.id === finalInvoice.id ? finalInvoice : inv))
        : [finalInvoice, ...prev];
      storageService.write(STORAGE_KEYS.invoices, updated);
      return updated;
    });
    if (isUpdatingExisting) {
      setEditingInvoice(null);
    }
    markSynced();
    showToast(isUpdatingExisting ? 'বিল আপডেট হয়েছে!' : 'বিল সফলভাবে সেভ হয়েছে!');
    return finalInvoice;
  };

  const handleEditInvoice = (inv) => {
    setEditingInvoice(inv);
    setCart((inv.items || []).map((i) => ({ ...i })));
    setActiveTab('billing');
    showToast(`${inv.invoiceNo} এডিটের জন্য বিলিং পেজে খোলা হয়েছে`);
  };

  const handleDeleteInvoice = (id) => {
    const target = invoices.find((inv) => inv.id === id);
    if (target && target.status === 'confirmed' && deliverySettings?.stockEnabled !== false && featureFlags?.stockTracking) {
      setMedicines((prev) => {
        const restored = prev.map((m) => {
          if (m.trackStock === false) return m;
          const item = (target.items || []).find((it) => it.medicineId === m.id || it.code === m.code);
          if (!item) return m;
          const qty = Number(item.qty || item.quantity || 1);
          return { ...m, stock: Math.max(0, Number(m.stock ?? 0) + qty) };
        });
        storageService.write(STORAGE_KEYS.medicines, restored);
        return restored;
      });
    }
    setInvoices((prev) => {
      const updated = prev.filter((inv) => inv.id !== id);
      storageService.write(STORAGE_KEYS.invoices, updated);
      return updated;
    });
    markSynced();
    showToast(target?.status === 'confirmed' ? 'বিল মুছে ফেলা হয়েছে ও স্টক ফেরত দেওয়া হয়েছে' : 'বিল মুছে ফেলা হয়েছে');
  };

  const handleCancelOrder = (billId) => {
    const res = applyCancelOrder(invoices, billId);
    if (!res.changed) return;
    setInvoices(res.bills);
    storageService.write(STORAGE_KEYS.invoices, res.bills);
    markSynced();
    showToast('পেন্ডিং অর্ডার বাতিল করা হয়েছে');
  };

  const duplicateInfo = useMemo(() => findDuplicateMedicines(medicines), [medicines]);

  const handleChangeFeatureFlags = (next) => {
    const merged = { ...DEFAULT_FEATURE_FLAGS, ...(next || {}) };
    setFeatureFlags(merged);
    storageService.write(STORAGE_KEYS.featureFlags, merged);
    if (activeTab === 'customers' && !merged.customersTab) setActiveTab('home');
    if (activeTab === 'history' && !merged.historyTab) setActiveTab('home');
  };

  const handleChangeAdminPin = (nextPin) => {
    const clean = String(nextPin || DEFAULT_ADMIN_PIN).trim();
    setAdminPin(clean);
    storageService.write(STORAGE_KEYS.adminPin, clean);
  };

  const handleDeleteDuplicateMedicines = () => {
    if (duplicateInfo.duplicateCount === 0) return;
    const updated = duplicateInfo.keepMedicines;
    setMedicines(updated);
    storageService.write(STORAGE_KEYS.medicines, updated);
    markSynced();
    showToast(`${toBn(duplicateInfo.duplicateCount)} টি ডুপ্লিকেট ওষুধ মুছে ফেলা হয়েছে!`);
  };

  const handleConfirmOrder = (billId) => {
    const result = applyConfirmOrder(
      invoices,
      medicines,
      billId,
      Boolean(featureFlags?.stockTracking) && deliverySettings?.stockEnabled !== false
    );
    if (!result.changed) return;
    setInvoices(result.bills);
    setMedicines(result.medicines);
    storageService.write(STORAGE_KEYS.invoices, result.bills);
    storageService.write(STORAGE_KEYS.medicines, result.medicines);
    markSynced();
    showToast('অর্ডার কনফার্ম হয়েছে ও স্টক আপডেট হয়েছে!');
  };

  const handleSaveDeliverySettings = (rates) => {
    setDeliverySettings(rates);
    storageService.write(STORAGE_KEYS.deliverySettings, rates);
    markSynced();
    showToast('ডেলিভারি রেট সংরক্ষণ করা হয়েছে!');
  };

  const handleSaveShopInfo = (info) => {
    setShopInfo(info);
    storageService.write(STORAGE_KEYS.shopInfo, info);
    markSynced();
    showToast('দোকানের তথ্য সংরক্ষণ করা হয়েছে!');
  };

  const handleSaveGeminiApiKey = (key) => {
    setGeminiApiKey(key);
    storageService.write(STORAGE_KEYS.geminiApiKey, key);
    markSynced();
    showToast(key ? 'Gemini API Key সেভ করা হয়েছে!' : 'API Key সরানো হয়েছে');
  };

  const handleChangeCustomProviders = (nextProviders) => {
    setCustomProviders(nextProviders);
    storageService.write(STORAGE_KEYS.customProviders, nextProviders);
    markSynced();
  };

  const handleChangeBuddySettings = (nextSettings) => {
    setBuddySettings(nextSettings);
    storageService.write(STORAGE_KEYS.buddySettings, nextSettings);
  };

  const handleSmartParseMessage = async (messageText, useAi) => {
    setIsParsingMessage(true);
    let parsedItems = [];
    let usedFallback = false;
    try {
      if (useAi) {
        if (!navigator.onLine) {
          usedFallback = true;
          parsedItems = parseMessageOffline(messageText, medicines);
          showToast('ইন্টারনেট নেই—অফলাইন স্ক্যানার দিয়ে হিসাব করা হয়েছে');
        } else if (!geminiApiKey.trim()) {
          usedFallback = true;
          parsedItems = parseMessageOffline(messageText, medicines);
          showToast('API Key দেওয়া নেই—অফলাইন স্ক্যানার দিয়ে হিসাব করা হয়েছে');
        } else {
          try {
            parsedItems = await parseMessageWithGemini(messageText, medicines, geminiApiKey);
          } catch {
            usedFallback = true;
            parsedItems = parseMessageOffline(messageText, medicines);
            showToast('AI লিমিট শেষ বা এরর—অফলাইন স্ক্যানার দিয়ে যোগ করা হয়েছে');
          }
        }
      } else {
        parsedItems = parseMessageOffline(messageText, medicines);
      }

      if (parsedItems.length === 0) {
        showToast('ইনভেন্টরির সাথে মেলে এমন কোনো কোড পাওয়া যায়নি', 'error');
        return false;
      }

      const extractedCust = extractCustomerFromMessage(messageText);
      const parsedPhases = !useAi || usedFallback
        ? parseMessagePhasesOffline(messageText, medicines)
        : [{ label: '১ম ধাপ', items: parsedItems }];

      if (parsedPhases.length > 1 || extractedCust.name || extractedCust.phone) {
        setPendingAutofill({
          customerName: extractedCust.name,
          customerPhone: extractedCust.phone,
          phases: parsedPhases.length > 0 ? parsedPhases : [{ label: '১ম ধাপ', items: parsedItems }],
        });
      } else {
        // Preserve EXACT original serial order without merging into position 0
        setCart((prev) => [...prev, ...parsedItems]);
      }

      if (!usedFallback) {
        showToast(
          useAi
            ? `AI স্ক্যান: ${toBn(parsedItems.length)}টি ওষুধ বিলে যোগ হয়েছে!`
            : `${toBn(parsedItems.length)}টি ওষুধ বিলে যোগ হয়েছে!`
        );
      }
      setActiveTab('billing');
      return true;
    } finally {
      setIsParsingMessage(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const payload = {
        app: 'BD Pharmacy Inventory & Billing PWA',
        version: 1,
        exportedAt: new Date().toISOString(),
        medicines,
        customers,
        invoices,
        deliverySettings,
        shopInfo,
        geminiApiKey,
        customProviders,
        buddySettings,
        featureFlags,
        adminPin,
      };
      const fileName = `pharmacy-backup-${getLocalDateKey()}.json`;
      const jsonText = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });

      // 1. Native Android Capacitor APK: write to CACHE & open native Share Sheet (Files / Drive / WhatsApp / Telegram)
      if (isNativeCapacitor()) {
        const Filesystem = window.Capacitor?.Plugins?.Filesystem;
        const Share = window.Capacitor?.Plugins?.Share;
        if (Filesystem && Share) {
          const base64Data = await blobToBase64(blob);
          const saved = await Filesystem.writeFile({
            path: fileName,
            data: base64Data,
            directory: 'CACHE',
          });
          await Share.share({
            title: fileName,
            text: `জিও ফার্মেসি ব্যাকআপ (${getLocalDateKey()})`,
            url: saved.uri,
            dialogTitle: 'JSON ব্যাকআপ সেভ বা শেয়ার করুন',
          });
          showToast('ব্যাকআপ শেয়ার মেনু খোলা হয়েছে!');
          return;
        }
        showToast('APK-তে ব্যাকআপ সেভ করতে @capacitor/filesystem ও @capacitor/share প্রয়োজন', 'error');
        return;
      }

      // 2. Web browser direct download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে!');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast('ব্যাকআপ ফাইল তৈরি বা শেয়ার করতে সমস্যা হয়েছে', 'error');
      }
    }
  };

  const handleImportBackup = (parsed) => {
    if (!parsed || typeof parsed !== 'object') {
      showToast('অকার্যকর ব্যাকআপ ফাইল', 'error');
      return;
    }
    const nextMeds = Array.isArray(parsed.medicines) ? parsed.medicines : medicines;
    const nextCusts = Array.isArray(parsed.customers) ? parsed.customers : customers;
    const nextInvs = Array.isArray(parsed.invoices) ? parsed.invoices : invoices;
    const nextRates = parsed.deliverySettings
      ? { ...DEFAULT_DELIVERY_SETTINGS, ...parsed.deliverySettings }
      : deliverySettings;
    const nextShop = parsed.shopInfo ? { ...DEFAULT_SHOP_INFO, ...parsed.shopInfo } : shopInfo;
    const nextApiKey = typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : geminiApiKey;
    const nextProviders = Array.isArray(parsed.customProviders) ? parsed.customProviders : customProviders;
    const nextBuddy = parsed.buddySettings
      ? { ...DEFAULT_BUDDY_SETTINGS, ...parsed.buddySettings }
      : buddySettings;
    const nextFlags = parsed.featureFlags
      ? { ...DEFAULT_FEATURE_FLAGS, ...parsed.featureFlags }
      : featureFlags;
    const nextPin = typeof parsed.adminPin === 'string' && parsed.adminPin.trim().length >= 4
      ? parsed.adminPin.trim()
      : adminPin;

    setFeatureFlags(nextFlags);
    setAdminPin(nextPin);
    storageService.write(STORAGE_KEYS.featureFlags, nextFlags);
    storageService.write(STORAGE_KEYS.adminPin, nextPin);
    setMedicines(nextMeds);
    setCustomers(nextCusts);
    setInvoices(nextInvs);
    setDeliverySettings(nextRates);
    setShopInfo(nextShop);
    setGeminiApiKey(nextApiKey);
    setCustomProviders(nextProviders);
    setBuddySettings(nextBuddy);

    storageService.write(STORAGE_KEYS.medicines, nextMeds);
    storageService.write(STORAGE_KEYS.customers, nextCusts);
    storageService.write(STORAGE_KEYS.invoices, nextInvs);
    storageService.write(STORAGE_KEYS.deliverySettings, nextRates);
    storageService.write(STORAGE_KEYS.shopInfo, nextShop);
    storageService.write(STORAGE_KEYS.geminiApiKey, nextApiKey);
    storageService.write(STORAGE_KEYS.customProviders, nextProviders);
    storageService.write(STORAGE_KEYS.buddySettings, nextBuddy);
    markSynced();
    showToast('ব্যাকআপ সফলভাবে রিস্টোর হয়েছে!');
  };

  const handleResetAll = () => {
    setMedicines(SAMPLE_MEDICINES);
    setCustomers(SAMPLE_CUSTOMERS);
    setInvoices([]);
    setDeliverySettings(DEFAULT_DELIVERY_SETTINGS);
    setShopInfo(DEFAULT_SHOP_INFO);
    storageService.write(STORAGE_KEYS.medicines, SAMPLE_MEDICINES);
    storageService.write(STORAGE_KEYS.customers, SAMPLE_CUSTOMERS);
    storageService.write(STORAGE_KEYS.invoices, []);
    storageService.write(STORAGE_KEYS.deliverySettings, DEFAULT_DELIVERY_SETTINGS);
    storageService.write(STORAGE_KEYS.shopInfo, DEFAULT_SHOP_INFO);
    markSynced();
    showToast('নমুনা ডাটা দিয়ে রিসেট করা হয়েছে');
  };

  // Subscribe to Firebase Auth changes (CDN compat loader for single-file preview)
  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;
    loadFirebaseCompat()
      .then((fb) => {
        if (cancelled) return;
        unsub = fb.auth().onAuthStateChanged((user) => {
          setAuthUser(user || null);
          setAuthLoading(false);
        });
      })
      .catch(() => {
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const buildCloudPayload = useCallback(() => ({
    app: 'BD Pharmacy Inventory & Billing PWA',
    version: 1,
    medicines,
    customers,
    invoices,
    deliverySettings,
    shopInfo,
    geminiApiKey,
    customProviders,
    buddySettings,
    featureFlags,
    adminPin,
  }), [medicines, customers, invoices, deliverySettings, shopInfo, geminiApiKey, customProviders, buddySettings, featureFlags, adminPin]);

  const performCloudBackup = useCallback(async (userId, silent = false) => {
    if (!userId) return;
    setIsSyncing(true);
    try {
      const cloudPayload = buildCloudPayload();
      const approxBytes = new Blob([JSON.stringify(cloudPayload)]).size;
      if (approxBytes > 950 * 1024 && !silent) {
        showToast('সতর্কতা: ব্যাকআপের সাইজ ~1 MB এর কাছাকাছি (ছবি বেশি হলে ক্লাউড সিঙ্ক ব্যর্থ হতে পারে)', 'error');
      }
      const syncedAt = await compatSyncDataToCloud(userId, cloudPayload);
      setLastCloudSync(syncedAt);
      storageService.write(STORAGE_KEYS.lastCloudSync, syncedAt);
      if (!silent) showToast('ক্লাউডে ব্যাকআপ সফলভাবে সেভ হয়েছে!');
    } catch (err) {
      if (!silent) showToast(translateFirebaseError(err), 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [buildCloudPayload, showToast]);

  // Auto Backup when core state changes
  useEffect(() => {
    if (!isReady || !authUser || !autoBackupEnabled) return;
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      performCloudBackup(authUser.uid, true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [medicines, customers, invoices, deliverySettings, shopInfo, geminiApiKey, customProviders, buddySettings, featureFlags, adminPin, isReady, authUser, autoBackupEnabled, performCloudBackup]);

  // ১) ইন্টারনেট বন্ধ থেকে চালু হলে (Online হলে) অটোমেটিক ক্লাউডে ব্যাকআপ পাঠাবে
  useEffect(() => {
    const handleOnline = () => {
      if (authUser && autoBackupEnabled) {
        performCloudBackup(authUser.uid, true);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authUser, autoBackupEnabled, performCloudBackup]);

  // ২) নতুন ডিভাইস বা অন্য ব্রাউজারে লগইন করলেই অটোমেটিক ক্লাউড থেকে সব ডাটা নিয়ে আসবে
  useEffect(() => {
    if (!authUser || !isReady) return;
    let cancelled = false;
    compatFetchDataFromCloud(authUser.uid)
      .then((cloudData) => {
        if (cancelled || !cloudData) return;
        const localTime = lastCloudSync ? new Date(lastCloudSync).getTime() : 0;
        const cloudTime = cloudData.syncedAt ? new Date(cloudData.syncedAt).getTime() : 0;
        if (cloudTime > localTime) {
          skipNextAutoSyncRef.current = true;
          handleImportBackup(cloudData);
          if (cloudData.syncedAt) {
            setLastCloudSync(cloudData.syncedAt);
            storageService.write(STORAGE_KEYS.lastCloudSync, cloudData.syncedAt);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authUser, isReady]);

  const handleGoogleLogin = async () => {
    try {
      const fb = await loadFirebaseCompat();
      const provider = new fb.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await fb.auth().signInWithPopup(provider);
      showToast('Google দিয়ে সফলভাবে লগইন হয়েছে!');
    } catch (err) {
      showToast(translateFirebaseError(err), 'error');
    }
  };

  const handleEmailLogin = async (emailVal, passVal) => {
    try {
      const fb = await loadFirebaseCompat();
      await fb.auth().signInWithEmailAndPassword(emailVal, passVal);
      showToast('সফলভাবে লগইন হয়েছে!');
    } catch (err) {
      showToast(translateFirebaseError(err), 'error');
    }
  };

  const handleEmailSignup = async (emailVal, passVal) => {
    try {
      const fb = await loadFirebaseCompat();
      await fb.auth().createUserWithEmailAndPassword(emailVal, passVal);
      showToast('নতুন অ্যাকাউন্ট তৈরি ও লগইন হয়েছে!');
    } catch (err) {
      showToast(translateFirebaseError(err), 'error');
    }
  };

  const handleCloudLogout = async () => {
    try {
      const fb = await loadFirebaseCompat();
      await fb.auth().signOut();
      showToast('সফলভাবে লগআউট হয়েছে');
    } catch (err) {
      showToast(translateFirebaseError(err), 'error');
    }
  };

  const handleToggleAutoBackup = () => {
    setAutoBackupEnabled((prev) => {
      const next = !prev;
      storageService.write(STORAGE_KEYS.autoBackup, next);
      showToast(next ? 'Auto Backup চালু করা হয়েছে' : 'Auto Backup বন্ধ করা হয়েছে');
      return next;
    });
  };

  const handleManualCloudBackup = () => {
    if (!authUser) {
      showToast('প্রথমে লগইন করুন', 'error');
      return;
    }
    performCloudBackup(authUser.uid, false);
  };

  const handleManualCloudRestore = async () => {
    if (!authUser) {
      showToast('প্রথমে লগইন করুন', 'error');
      return;
    }
    setIsRestoring(true);
    try {
      const cloudData = await compatFetchDataFromCloud(authUser.uid);
      if (!cloudData) {
        showToast('ক্লাউডে কোনো ব্যাকআপ পাওয়া যায়নি', 'error');
        return;
      }
      skipNextAutoSyncRef.current = true;
      handleImportBackup(cloudData);
      if (cloudData.syncedAt) {
        setLastCloudSync(cloudData.syncedAt);
        storageService.write(STORAGE_KEYS.lastCloudSync, cloudData.syncedAt);
      }
      showToast('ক্লাউড থেকে ডাটা সফলভাবে রিস্টোর হয়েছে!');
    } catch (err) {
      showToast(translateFirebaseError(err), 'error');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleBulkAddMedicines = (newItems) => {
    setMedicines((prev) => {
      const additions = newItems.map((it) => ({
        id: it.id || generateId('med'),
        code: it.code,
        name: it.name || '',
        image: '',
        variants: Array.isArray(it.variants) ? it.variants : [],
        createdAt: new Date().toISOString(),
      }));
      const updated = [...prev, ...additions];
      storageService.write(STORAGE_KEYS.medicines, updated);
      return updated;
    });
    markSynced();
    showToast(`${newItems.length} টি নতুন কোড সেভ হয়েছে!`);
  };

  const handleUpdateMedicineFromAi = (act) => {
    setMedicines((prev) => {
      const updated = prev.map((m) =>
        m.id === act.medicineId
          ? { ...m, code: act.code || m.code, name: act.name, variants: act.variants }
          : m
      );
      storageService.write(STORAGE_KEYS.medicines, updated);
      return updated;
    });
    markSynced();
    showToast(`${act.code} আপডেট করা হয়েছে!`);
  };

  const handleAddItemsToCartFromAi = (items) => {
    // Preserve exact item order sent by AI / message
    setCart((prev) => [...prev, ...items]);
    setActiveTab('billing');
    showToast(`${items.length} টি ওষুধ বিলিং কার্টে যোগ হয়েছে!`);
  };

  const handleAddCustomerFromAi = (cust) => {
    const newCust = {
      id: generateId('cust'),
      name: cust.name || 'নতুন কাস্টমার',
      phone: cust.phone || '',
      address: cust.address || '',
      createdAt: new Date().toISOString(),
    };
    setCustomers((prev) => {
      const updated = [newCust, ...prev];
      storageService.write(STORAGE_KEYS.customers, updated);
      return updated;
    });
    markSynced();
    showToast(`কাস্টমার "${newCust.name}" সেভ হয়েছে!`);
  };

  const handleUndoAiSnapshot = (snap) => {
    if (snap.medicines) {
      setMedicines(snap.medicines);
      storageService.write(STORAGE_KEYS.medicines, snap.medicines);
    }
    if (snap.customers) {
      setCustomers(snap.customers);
      storageService.write(STORAGE_KEYS.customers, snap.customers);
    }
    markSynced();
    showToast('আগের অবস্থায় ফিরিয়ে আনা হয়েছে!');
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    try {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } catch {
      // Ignore cancel
    }
  };

  const navItems = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'billing', label: 'বিলিং', icon: Calculator },
    ...(featureFlags?.customersTab ? [{ id: 'customers', label: 'কাস্টমার', icon: Users }] : []),
    ...(featureFlags?.historyTab ? [{ id: 'history', label: 'হিস্টোরি', icon: History }] : []),
    { id: 'settings', label: 'সেটিংস', icon: Settings },
  ];

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#E5E7EB] sm:py-4 flex justify-center"
      style={{ fontFamily: "'Inter', 'Noto Sans Bengali', 'Hind Siliguri', system-ui, sans-serif", fontVariantNumeric: 'tabular-nums' }}
    >
      <style>{`
        @page { size: 58mm auto; margin: 0; }
        @media print {
          html, body {
            background: #ffffff !important;
            color: #000000 !important;
            width: 58mm !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print { display: none !important; }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translate(-50%, -8px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-fade-in { animation: fade-in 0.2s ease-out; }
      `}</style>

      {/* Responsive App Shell: Mobile column + bottom nav, Desktop sidebar + full workspace */}
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-7xl min-h-screen sm:min-h-[calc(100vh-2rem)] bg-[#F3F4F6] sm:rounded-3xl sm:shadow-2xl relative overflow-x-clip flex flex-col lg:flex-row">
        <Toast toast={toast} onClose={() => setToast(null)} />

        {/* Desktop Left Sidebar Navigation */}
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-gray-200 p-4 gap-6 lg:sticky lg:top-4 lg:self-start lg:min-h-[calc(100vh-2rem)] lg:rounded-l-3xl no-print">
          <div className="px-2 pt-2">
            <h2 className="text-lg font-extrabold text-emerald-700 leading-tight truncate">
              {shopInfo?.name || 'জিও এগ্রো'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5 truncate">ইনভেন্টরি ও বিলিং পোর্টাল</p>
          </div>
          <div className="flex flex-col gap-1.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition text-left ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="px-2 pb-1 text-[11px] text-gray-400">
            Desktop Web Mode
          </div>
        </aside>

        {/* Screen Content */}
        <main className="flex-1 min-w-0">
          {activeTab === 'home' && (
            <HomeScreen
              medicines={medicines}
              deliverySettings={deliverySettings}
              featureFlags={featureFlags}
              onSaveMedicine={handleSaveMedicine}
              onDeleteMedicine={handleDeleteMedicine}
              onSmartParseMessage={handleSmartParseMessage}
              isParsingMessage={isParsingMessage}
              showToast={showToast}
              lastSync={lastSync}
            />
          )}

          {activeTab === 'billing' && (
            <BillingScreen
              medicines={medicines}
              customers={customers}
              deliverySettings={deliverySettings}
              shopInfo={shopInfo}
              featureFlags={featureFlags}
              invoices={invoices}
              invoicesCount={invoices.length}
              cart={cart}
              setCart={setCart}
              pendingAutofill={pendingAutofill}
              onClearPendingAutofill={() => setPendingAutofill(null)}
              editingInvoice={editingInvoice}
              onCancelEditInvoice={() => setEditingInvoice(null)}
              onSaveInvoice={handleSaveInvoice}
              onSaveMedicine={handleSaveMedicine}
              showToast={showToast}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersScreen
              customers={customers}
              invoices={invoices}
              shopInfo={shopInfo}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              showToast={showToast}
            />
          )}

          {activeTab === 'history' && (
            <HistoryScreen
              invoices={invoices}
              shopInfo={shopInfo}
              onDeleteInvoice={handleDeleteInvoice}
              onConfirmOrder={handleConfirmOrder}
              onCancelOrder={handleCancelOrder}
              onEditInvoice={handleEditInvoice}
              onGoToBilling={() => setActiveTab('billing')}
              showToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsScreen
              deliverySettings={deliverySettings}
              shopInfo={shopInfo}
              geminiApiKey={geminiApiKey}
              customProviders={customProviders}
              buddySettings={buddySettings}
              featureFlags={featureFlags}
              adminPin={adminPin}
              duplicateInfo={duplicateInfo}
              onChangeCustomProviders={handleChangeCustomProviders}
              onChangeBuddySettings={handleChangeBuddySettings}
              onChangeFeatureFlags={handleChangeFeatureFlags}
              onChangeAdminPin={handleChangeAdminPin}
              onDeleteDuplicateMedicines={handleDeleteDuplicateMedicines}
              stats={{
                medicines: medicines.length,
                customers: customers.length,
                invoices: invoices.length,
              }}
              onSaveDeliverySettings={handleSaveDeliverySettings}
              onSaveShopInfo={handleSaveShopInfo}
              onSaveGeminiApiKey={handleSaveGeminiApiKey}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetAll={handleResetAll}
              installPrompt={installPrompt}
              onInstallPwa={handleInstallPwa}
              cloudProps={{
                authUser,
                authLoading,
                autoBackupEnabled,
                isSyncing,
                isRestoring,
                lastCloudSync,
                onGoogleLogin: handleGoogleLogin,
                onEmailLogin: handleEmailLogin,
                onEmailSignup: handleEmailSignup,
                onLogout: handleCloudLogout,
                onToggleAutoBackup: handleToggleAutoBackup,
                onManualBackup: handleManualCloudBackup,
                onManualRestore: handleManualCloudRestore,
              }}
              showToast={showToast}
            />
          )}
        </main>

        {/* Floating AI Chat Assistant (Controlled by Admin Panel featureFlags.aiAssistant) */}
        {featureFlags?.aiAssistant && (
        <AiChatAssistant
          medicines={medicines}
          customers={customers}
          invoices={invoices}
          deliverySettings={deliverySettings}
          geminiApiKey={geminiApiKey}
          customProviders={customProviders}
          buddySettings={buddySettings}
          onBulkAddMedicines={handleBulkAddMedicines}
          onUpdateMedicineFromAi={handleUpdateMedicineFromAi}
          onAddItemsToCart={handleAddItemsToCartFromAi}
          onAddCustomerFromAi={handleAddCustomerFromAi}
          onDeleteCustomerFromAi={(p) => {
            const target = customers.find(
              (c) => c.id === p.id || (p.phone && toEn(c.phone) === toEn(p.phone)) || (p.name && normalizeBnText(c.name) === normalizeBnText(p.name))
            );
            if (target) { handleDeleteCustomer(target.id); return true; }
            showToast('কাস্টমার খুঁজে পাওয়া যায়নি', 'error');
            return false;
          }}
          onDeleteMedicineFromAi={(p) => {
            const target = medicines.find(
              (m) => m.id === p.id || (p.code && normalizeCode(m.code) === normalizeCode(p.code)) || (p.name && normalizeBnText(m.name) === normalizeBnText(p.name))
            );
            if (target) { handleDeleteMedicine(target.id); return true; }
            showToast('ওষুধ খুঁজে পাওয়া যায়নি', 'error');
            return false;
          }}
          onUpdateStockFromAi={(p) => {
            const target = medicines.find(
              (m) => m.id === p.id || m.id === p.medicineId || (p.code && normalizeCode(m.code) === normalizeCode(p.code)) || (p.name && normalizeBnText(m.name) === normalizeBnText(p.name))
            );
            if (!target) { showToast('ওষুধ খুঁজে পাওয়া যায়নি', 'error'); return false; }
            const nextStock = p.stock !== undefined
              ? Math.max(0, Math.round(parseNum(p.stock)))
              : Math.max(0, Number(target.stock ?? 0) + Math.round(parseNum(p.delta || 0)));
            handleSaveMedicine({ ...target, stock: nextStock, updatedAt: new Date().toISOString() }, true);
            return true;
          }}
          onConfirmOrderFromAi={(p) => {
            const target = invoices.find((inv) => inv.id === p.id || inv.id === p.billId || (p.invoiceNo && inv.invoiceNo === p.invoiceNo));
            if (target) { handleConfirmOrder(target.id); return true; }
            showToast('অর্ডার খুঁজে পাওয়া যায়নি', 'error');
            return false;
          }}
          onCancelOrderFromAi={(p) => {
            const target = invoices.find((inv) => inv.id === p.id || inv.id === p.billId || (p.invoiceNo && inv.invoiceNo === p.invoiceNo));
            if (target) { handleCancelOrder(target.id); return true; }
            showToast('অর্ডার খুঁজে পাওয়া যায়নি', 'error');
            return false;
          }}
          onDeleteDuplicatesFromAi={() => {
            if (duplicateInfo.duplicateCount === 0) {
              showToast('কোনো ডুপ্লিকেট ওষুধ নেই', 'error');
              return false;
            }
            handleDeleteDuplicateMedicines();
            return true;
          }}
          onUpdateSettings={(patch) => handleSaveDeliverySettings({ ...deliverySettings, ...patch })}
          onNavigate={(tab) => setActiveTab(tab)}
          onUndoSnapshot={handleUndoAiSnapshot}
          showToast={showToast}
        />
        )}

        {/* Bottom Navigation Bar (Dynamic: Default 3 Tabs, expandable via Admin Panel) */}
        <nav className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-3xl bg-white border-t border-gray-200 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] z-40 sm:rounded-b-3xl no-print">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center py-2.5 px-1 transition relative ${
                    isActive ? 'text-emerald-600' : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-emerald-600 rounded-full" />
                  )}
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                  <span className={`text-[11px] mt-1 leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}