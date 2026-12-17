/**
 * Shared domain types for the school finance portal.
 * Kept in one place so pages and hooks never redefine them.
 */

export type Page =
  | "dashboard"
  | "siswa"
  | "pembayaran"
  | "laporan"
  | "pengaturan"
  | "profil"
  | "bendahara"
  | "log"
  | "pemeliharaan"
  | "akun";

export type Student = {
  id: string;
  name: string;
  className: string;
  paid: number[];
  sppArrears?: number;
  nonSppArrears?: number;
  sppUnpaidCount?: number;
  sppTotalCount?: number;
  /** Detail tagihan non-SPP yang masih menunggak, untuk dicetak pada laporan. */
  nonSppBillDetails?: {
    position: string;
    amountDue: number;
    amountPaid: number;
    remaining: number;
  }[];
  nisn: string;
  dbId?: number;
  classLevelId?: number;
};

export type Transaction = {
  id: string;
  student: string;
  detail: string;
  date: string;
  amount: number;
  status: string;
  /** Metode pembayaran: Tunai / Transfer / QRIS. */
  paymentMethod?: string;
  /** ISO timestamp of when the payment was recorded; drives the month filter. */
  paidAt?: string;
  /** Present on report rows, which join the student's class. */
  className?: string;
};

export type Profile = {
  school: string;
  foundation: string;
  address: string;
  phone: string;
  email: string;
  /** Website sekolah (opsional, disembunyikan jika kosong). */
  website?: string;
  note: string;
  logo: string;
  favicon: string;
  themePrimary: string;
  themeAccent: string;
  /** Fixed bank account printed on receipts and reports (never a VA). */
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  /** Nama dan jabatan penandatangan laporan (diambil dari pengaturan sekolah). */
  signatoryName?: string | null;
  signatoryTitle?: string | null;
  /** Receipt layout template (optional, defaults to `standard`). */
  receipt_template?: string;
};

export type NoticeTone = "amber" | "green" | "blue" | "coral";

export type Notice = {
  id: string;
  tone: NoticeTone;
  icon: "wallet" | "alert" | "users" | "check" | "clock";
  title: string;
  body: string;
  time: string;
  target: Page;
};

/** Which overlay dialog is currently open. */
export type ModalKind = "payment" | "student" | "receipt" | null;

/** Non-SPP fee position with its per-class amount. */
export type Cost = { name: string; type: string; amount: number };
