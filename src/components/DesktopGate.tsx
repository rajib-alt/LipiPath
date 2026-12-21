import { Monitor } from 'lucide-react';

export function DesktopGate() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12 text-center bg-[#F8F9FA] dark:bg-[#0B1114] text-slate-900 dark:text-slate-100">
      <div className="max-w-sm flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
          <Monitor className="w-6 h-6" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">LipiPath is for Desktop</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Learning Bangla (Bijoy) and English touch typing requires a physical keyboard and a wider screen. Please open this site on a laptop or desktop computer.
          </p>
          <p className="text-sm font-bangla text-slate-500 dark:text-slate-400 mt-1">
            বাংলা ও ইংরেজি টাইপিং অনুশীলনের জন্য অনুগ্রহ করে ডেস্কটপ বা ল্যাপটপ ব্যবহার করুন।
          </p>
        </div>
      </div>
    </div>
  );
}
