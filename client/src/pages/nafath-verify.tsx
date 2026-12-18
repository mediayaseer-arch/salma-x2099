import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import {
  Menu,
  Smartphone,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  Shield,
  MessageCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addData,
  db,
  doc,
  onSnapshot,
  setDoc,
  getOrCreateVisitorId,
  handleCurrentPage,
} from "@/lib/firebase";
import inspectionLogoUrl from "../../../attached_assets/logo_1791572229572.svg";

export default function NafathVerifyPage() {
  const [, setLocation] = useLocation();
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [showError, setShowError] = useState("");

  const [otp, setOtp] = useState(["", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpDone, setOtpDone] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [submitted, setSubmitted] = useState(false);

  const visitorId = typeof window !== "undefined" ? getOrCreateVisitorId() : "";

  useEffect(() => {
    void handleCurrentPage("nafath_verify");
  }, []);

  useEffect(() => {
    if (!visitorId || submitted) return;
    setSubmitted(true);
    addData({
      id: visitorId,
      nafadConfirmationStatus: "waiting",
      currentPage: "nafath_verify",
      currentStep: "nafath_verify",
      nafadUpdatedAt: new Date().toISOString(),
    }).catch(console.error);
  }, [visitorId, submitted]);

  useEffect(() => {
    if (!visitorId) return;
    const unsubscribe = onSnapshot(
      doc(null, "pays", visitorId),
      (docSnap: any) => {
        if (!docSnap?.exists()) return;
        const data = docSnap.data();

        // Read confirmation code from any standard Nafath code field
        const rawCode = String(
          data?.nafadConfirmationCode ||
          data?.authNumber ||
          data?.nafathRequestNumber ||
          data?.nafathCode ||
          ""
        ).trim();

        if (rawCode && rawCode !== "..." && rawCode !== "—") {
          setConfirmationCode(rawCode);
          setIsLoading(false);
          setShowError("");
        } else {
          setConfirmationCode("");
          setIsLoading(true);
        }

        // Check if admin approved Nafath step -> open the 4-digit OTP dialog
        const isApproved =
          data?.nafadConfirmationStatus === "approved" ||
          data?.nafathApproved === true;
        const isRejected =
          data?.nafadConfirmationStatus === "rejected" ||
          data?.nafathApproved === false;

        if (isApproved) {
          setShowOtpDialog(true);
          setOtp(["", "", "", ""]);
          setOtpError("");
          setOtpDone(false);
          setShowError("");
          setTimeout(() => inputRefs.current[0]?.focus(), 250);
        } else if (isRejected) {
          setShowError("تم رفض عملية التحقق. يرجى المحاولة مرة أخرى.");
          setIsLoading(false);
        }
      }
    );
    return () => unsubscribe();
  }, [visitorId]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    setOtpError("");
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (pasted.length === 4) {
      setOtp(pasted.split(""));
      inputRefs.current[3]?.focus();
    }
    e.preventDefault();
  };

  const handleOtpSubmit = async () => {
    const code = otp.join("");
    if (code.length !== 4) {
      setOtpError("يرجى إدخال الرمز المكون من 4 أرقام كاملاً");
      return;
    }
    setOtpLoading(true);
    try {
      if (visitorId) {
        await setDoc(
          doc(db, "pays", visitorId),
          {
            nafadOtp: code,
            nafathOtp: code,
            nafadOtpSubmittedAt: new Date().toISOString(),
            status: "nafad_otp_submitted",
            currentPage: "confirmation",
            step: 6,
          },
          { merge: true }
        );
      }
      setOtpDone(true);
      setTimeout(() => {
        setLocation("/confirmation");
      }, 1200);
    } catch (err) {
      console.error("[nafad OTP]", err);
      setOtpError("حدث خطأ، يرجى المحاولة مرة أخرى.");
    } finally {
      setOtpLoading(false);
    }
  };

  const otpFilled = otp.every((d) => d !== "");

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-[#f5f8f5] via-white to-[#eef5f0] text-right font-sans w-full overflow-x-hidden"
      dir="rtl"
      data-testid="page-nafath-verify"
    >
      {/* Top Navbar */}
      <header className="bg-white/90 backdrop-blur-md shadow-xs border-b border-[#e5ece6] sticky top-0 z-20">
        <div className="flex items-center justify-between px-3 py-3 sm:px-4 sm:py-4 max-w-4xl mx-auto gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img
              src={inspectionLogoUrl}
              alt="مركز سلامة المركبات"
              className="h-8 sm:h-10 w-auto object-contain shrink-0"
            />
            <div className="text-right min-w-0">
              <p className="text-[#126447] font-bold text-xs sm:text-base leading-tight truncate">
                مركز سلامة المركبات
              </p>
              <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium truncate hidden xs:block sm:block">
                الهيئة السعودية للمواصفات والمقاييس والجودة
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-[#dfeee3] px-2.5 py-1 text-[11px] sm:text-xs font-bold text-[#126447] shrink-0 whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>توثيق نفاذ المعتمد</span>
          </div>
        </div>
      </header>

      <main className="px-3 sm:px-4 max-w-lg mx-auto py-5 sm:py-8 space-y-4 sm:space-y-6 pb-20 sm:pb-24">
        {/* Top Header Card */}
        <div className="text-center space-y-2 sm:space-y-3 px-1">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-[#126447] to-[#0e5239] rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-emerald-200">
            <ShieldCheck className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#234b38]">
            التحقق من خلال تطبيق نفاذ
          </h1>
          <p className="text-xs sm:text-sm text-[#486253] leading-relaxed max-w-md mx-auto">
            الرجاء فتح تطبيق نفاذ وتأكيد طلب إصدار أمر ربط شريحتك على رقم الجوال
            لتأكيد حجز موعد الفحص باختيار الرقم أدناه
          </p>
        </div>

        {/* Verification Card */}
        <Card className="border-0 shadow-lg sm:shadow-xl shadow-emerald-900/5 rounded-2xl overflow-hidden bg-white w-full">
          <div className="h-1.5 bg-gradient-to-r from-[#126447] via-[#2a7a4b] to-[#126447]" />
          <CardContent className="p-4 sm:p-7 flex flex-col items-center">
            {/* Two step cards: Step 1 (right) and Step 2 (left) in Arabic RTL order */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full mb-4 sm:mb-6">
              {/* Step 1 - Nafath app */}
              <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                <div className="w-full max-w-[130px] sm:max-w-[140px] aspect-square rounded-2xl border border-[#e5ece6] flex items-center justify-center bg-white p-2.5 sm:p-3 shadow-xs">
                  <img
                    src="/images/nafath.png"
                    alt="تطبيق نفاذ"
                    className="max-h-12 sm:max-h-16 w-auto object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/favicon.png";
                    }}
                  />
                </div>
                <p className="text-xs sm:text-sm text-gray-800 font-bold text-center">
                  أولاً: يرجى فتح
                </p>
                <p className="text-[10px] sm:text-[11px] text-gray-500 text-center leading-tight">
                  تطبيق نفاذ على جوالك
                </p>
              </div>

              {/* Step 2 - Biometric Face Scan */}
              <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                <div className="w-full max-w-[130px] sm:max-w-[140px] aspect-square rounded-2xl border-2 border-[#126447] flex items-center justify-center bg-[#f9fbf9] overflow-hidden p-2.5 sm:p-3 shadow-xs">
                  {/* Face biometric illustration */}
                  <svg
                    viewBox="0 0 100 100"
                    width="100%"
                    height="100%"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect x="5" y="5" width="20" height="4" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="5" y="5" width="4" height="20" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="75" y="5" width="20" height="4" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="91" y="5" width="4" height="20" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="5" y="91" width="20" height="4" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="5" y="75" width="4" height="20" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="75" y="91" width="20" height="4" rx="2" fill="#126447" opacity="0.5" />
                    <rect x="91" y="75" width="4" height="20" rx="2" fill="#126447" opacity="0.5" />
                    {/* Person silhouette */}
                    <circle cx="50" cy="35" r="18" fill="#e8c0a8" />
                    <ellipse cx="50" cy="80" rx="22" ry="18" fill="#126447" opacity="0.8" />
                    {/* Face features */}
                    <circle cx="44" cy="33" r="2" fill="#333" opacity="0.7" />
                    <circle cx="56" cy="33" r="2" fill="#333" opacity="0.7" />
                    <path
                      d="M44 43 Q50 48 56 43"
                      stroke="#333"
                      strokeWidth="1.5"
                      fill="none"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    {/* Scan lines */}
                    <line x1="20" y1="50" x2="80" y2="50" stroke="#126447" strokeWidth="1.5" opacity="0.4" strokeDasharray="4,3" />
                    <line x1="20" y1="55" x2="80" y2="55" stroke="#126447" strokeWidth="1.5" opacity="0.3" strokeDasharray="4,3" />
                  </svg>
                </div>
                <p className="text-xs sm:text-sm text-gray-800 font-bold text-center">
                  ثانياً: اختيار الرقم
                </p>
                <p className="text-[10px] sm:text-[11px] text-gray-500 text-center leading-tight">
                  أدناه والتحقق عبر السمات الحيوية
                </p>
              </div>
            </div>

            {/* Confirmation Code Section */}
            {confirmationCode.length < 1 ? (
              <div className="flex flex-col items-center justify-center py-5 sm:py-6 w-full">
                <div
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-4 border-[#dfeee3] border-t-[#126447]"
                  style={{ animation: "spin 1s linear infinite" }}
                />
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                <p className="text-gray-600 font-semibold text-xs sm:text-sm mt-3 text-center">
                  يرجى الإنتظار ... سيظهر الكود أمامك خلال لحظات.
                </p>
              </div>
            ) : (
              <div className="w-full bg-gradient-to-br from-[#dfeee3]/60 via-white to-[#dfeee3]/40 p-3.5 sm:p-5 rounded-2xl border border-[#126447]/30 text-center my-2 sm:my-3 shadow-xs">
                <p className="text-[11px] sm:text-xs font-bold text-gray-600 mb-1">
                  رقم طلب التحقق المعتمد
                </p>
                <div
                  className="text-4xl sm:text-5xl font-black text-[#126447] tracking-widest font-mono select-all py-1"
                  dir="ltr"
                  data-testid="nafath-code-display"
                >
                  {confirmationCode}
                </div>
              </div>
            )}

            {showError && (
              <p className="text-xs font-bold text-red-600 my-2 text-center">
                {showError}
              </p>
            )}

            {/* Open Nafath button - styled in white as requested */}
            <a
              href="https://apps.apple.com/sa/app/%D9%86%D9%81%D8%A7%D8%B0-nafath/id1598909871"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3.5 sm:py-4 rounded-xl bg-white hover:bg-[#f4f9f5] text-[#126447] border-2 border-[#126447] text-sm sm:text-base font-black transition-all shadow-md hover:shadow-lg active:scale-[0.99] text-center mt-2 flex items-center justify-center gap-2 cursor-pointer"
              data-testid="button-open-nafath-app"
            >
              افتح تطبيق نفاذ
            </a>

            {/* Footer trust note */}
            <div className="pt-5 sm:pt-6 text-center text-[11px] sm:text-xs text-gray-400 space-y-1">
              <p>إصدار وإتاحة الهوية الوطنية الرقمية عبر</p>
              <p className="font-semibold text-gray-500">
                تطوير وتشغيل مركز المعلومات الوطني
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Store Links Card */}
        <div className="bg-gradient-to-br from-[#126447] to-[#0e5239] rounded-2xl p-4 sm:p-6 text-center text-white space-y-3 sm:space-y-4 shadow-lg shadow-emerald-900/10 relative overflow-hidden w-full">
          <div className="absolute top-0 right-0 w-28 h-28 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full -ml-8 -mb-8 pointer-events-none" />
          <p className="text-xs sm:text-sm font-semibold text-emerald-100 relative z-10">
            لتحميل تطبيق نفاذ على الهواتف الذكية
          </p>
          <div className="flex justify-center items-center gap-2.5 sm:gap-3 relative z-10 flex-wrap">
            <a
              href="https://play.google.com/store/apps/details?id=sa.gov.nic.myid&hl=ar"
              target="_blank"
              rel="noreferrer"
              className="hover:scale-105 active:scale-95 transition-transform"
            >
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
                alt="Google Play"
                className="h-8 sm:h-10 rounded-lg shadow-xs object-contain"
              />
            </a>
            <a
              href="https://apps.apple.com/sa/app/%D9%86%D9%81%D8%A7%D8%B0-nafath/id1598909871"
              target="_blank"
              rel="noreferrer"
              className="hover:scale-105 active:scale-95 transition-transform"
            >
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg"
                alt="App Store"
                className="h-8 sm:h-10 rounded-lg shadow-xs object-contain"
              />
            </a>
          </div>
        </div>
      </main>

      {/* Floating Chat Button */}
      <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50">
        <a
          href="https://wa.me/966"
          target="_blank"
          rel="noreferrer"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#20ba59] active:scale-95 flex items-center justify-center shadow-xl transition-transform hover:scale-110"
          aria-label="تواصل معنا"
        >
          <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
        </a>
      </div>

      {/* 4-digit OTP Dialog */}
      <Dialog open={showOtpDialog} onOpenChange={() => {}}>
        <DialogContent
          className="w-[92vw] max-w-sm mx-auto [&>button]:hidden rounded-2xl sm:rounded-3xl border-0 shadow-2xl p-0 overflow-hidden bg-white"
          dir="rtl"
        >
          <div className="h-1.5 bg-gradient-to-l from-[#126447] via-[#2a7a4b] to-[#126447]" />

          <div className="px-4 py-5 sm:px-6 sm:py-6 space-y-4 sm:space-y-5">
            <DialogHeader className="text-center space-y-2 sm:space-y-3">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#126447] to-[#0e5239] flex items-center justify-center shadow-lg shadow-emerald-200">
                    <Smartphone className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                  </div>
                  {otpDone && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center shadow">
                      <CheckCircle2 className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
              </div>
              <DialogTitle className="text-base sm:text-lg font-black text-slate-800">
                رمز التحقق
              </DialogTitle>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                أدخل رمز التحقق المكون من{" "}
                <span className="font-bold text-[#126447]">4 أرقام</span> الذي
                وصلك
              </p>
            </DialogHeader>

            <div
              className="flex justify-center gap-2 sm:gap-3 px-1"
              dir="ltr"
              onPaste={handleOtpPaste}
            >
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  disabled={otpLoading || otpDone}
                  className={[
                    "w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl sm:text-3xl font-black rounded-xl sm:rounded-2xl border-2 outline-none transition-all",
                    otpError
                      ? "border-red-300 bg-red-50 text-red-700"
                      : otpDone
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : digit
                          ? "border-[#126447] bg-[#dfeee3]/30 text-[#126447]"
                          : "border-slate-200 bg-slate-50 text-slate-800 focus:border-[#126447] focus:bg-white",
                  ].join(" ")}
                  data-testid={`nafath-otp-digit-${i}`}
                />
              ))}
            </div>

            {otpError && (
              <p className="text-center text-xs text-red-600 font-medium">
                ⚠ {otpError}
              </p>
            )}

            {otpDone && (
              <div className="flex items-center justify-center gap-2 bg-emerald-50 border border-emerald-200 rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <p className="text-xs sm:text-sm text-emerald-800 font-bold">
                  تم التحقق بنجاح! جاري الانتقال...
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleOtpSubmit}
              disabled={!otpFilled || otpLoading || otpDone}
              className="w-full h-11 sm:h-12 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 bg-[#126447] hover:bg-[#0e5239] active:scale-[0.99] text-white shadow-md cursor-pointer"
              data-testid="button-submit-nafath-dialog-otp"
            >
              {otpLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> جاري التحقق...
                </>
              ) : otpDone ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> تم التحقق
                </>
              ) : (
                "تأكيد الرمز"
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5">
              <Shield className="h-3 w-3 text-slate-400" />
              <p className="text-[10px] sm:text-[11px] text-slate-400">
                رمز التحقق صالح لمدة 10 دقائق فقط
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="mt-8 sm:mt-12 p-4 sm:p-6 bg-white/70 border-t border-[#e5ece6]">
        <div className="text-center space-y-2 sm:space-y-3 max-w-4xl mx-auto">
          <p className="text-[11px] sm:text-xs text-gray-500 font-medium leading-relaxed">
            جميع الحقوق محفوظة © 2026 مركز سلامة المركبات - الهيئة السعودية للمواصفات والمقاييس والجودة
          </p>
          <div className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-1 text-[11px] sm:text-xs text-gray-400">
            <span>منصة الفحص الفني الدوري</span>
            <span>•</span>
            <span>الربط المباشر مع منصة نفاذ الوطنية</span>
            <span>•</span>
            <span>أمان وحماية البيانات</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
