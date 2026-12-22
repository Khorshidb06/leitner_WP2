import { useRef, useState } from 'react';
import type { AppData } from '../types';
import { validateImportedJson } from '../storage/storage';

interface SettingsPageProps {
  data: AppData;
  onToggleTestMode: (enabled: boolean) => void;
  onImportData: (imported: AppData) => void;
  onResetAllData: () => void;
}

export function SettingsPage({
  data,
  onToggleTestMode,
  onImportData,
  onResetAllData,
}: SettingsPageProps) {
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const exportPayload: AppData = {
      decks: data.decks,
      cards: data.cards,
      activeSession: null,
      settings: data.settings,
    };

    const jsonString = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leitner-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback({
      type: 'success',
      text: 'فایل پشتیبان JSON با موفقیت دانلود شد.',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isImporting) return;

    setFeedback(null);
    setIsImporting(true);

    try {
      //await new Promise((resolve) => setTimeout(resolve, 1500)); // موقت برای تست
      const text = await file.text();
      const result = validateImportedJson(text);

      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }

      if (data.decks.length > 0 || data.cards.length > 0) {
        const confirmed = window.confirm(
          `فایل معتبر است (${result.data.decks.length} مجموعه و ${result.data.cards.length} کارت). داده‌های فعلی جایگزین شوند؟`
        );
        if (!confirmed) return;
      }

      onImportData(result.data);
      setFeedback({
        type: 'success',
        text: `بازیابی انجام شد: ${result.data.decks.length} مجموعه و ${result.data.cards.length} کارت بارگذاری شدند.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'خطا در خواندن فایل انتخاب‌شده.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = () => {
    const confirmed = window.confirm(
      'آیا مطمئن هستید؟ تمام مجموعه‌ها و کارت‌ها برای همیشه پاک می‌شوند.'
    );
    if (!confirmed) return;

    onResetAllData();
    setFeedback({
      type: 'success',
      text: 'تمام داده‌های برنامه بازنشانی شدند.',
    });
  };

  return (
    <section className="study-wrapper">
      <h2>تنظیمات</h2>

      {feedback && (
        <p className={feedback.type === 'error' ? 'error-msg' : 'success-msg'}>
          {feedback.text}
        </p>
      )}

      {isImporting && (
        <p className="loading-msg" role="status">
          در حال خواندن و بررسی فایل...
        </p>
      )}

      <div className="settings-stack">
        <div className="card-box">
          <h3>زمان‌بندی مرور</h3>
          <p className="meta" style={{ marginBottom: '12px' }}>
            برای تست سریع جابه‌جایی کارت‌ها بین جعبه‌های ۱ تا ۵ می‌توانید فاصله مرور
            را از «روز» به «دقیقه» تغییر دهید.
          </p>

          <label className="toggle-card">
            <div>
              <div className="toggle-title">حالت تست سریع (دقیقه‌ای)</div>
              <div className="meta">
                فاصله جعبه‌ها: ۱، ۲، ۴، ۸ و ۱۶ دقیقه به‌جای روز
              </div>
            </div>
            <span className="switch">
              <input
                type="checkbox"
                checked={data.settings.testModeMinutes}
                onChange={(e) => onToggleTestMode(e.target.checked)}
              />
              <span className="slider" />
            </span>
          </label>
        </div>

        <div className="card-box">
          <h3>پشتیبان‌گیری و انتقال داده (JSON)</h3>
          <p className="meta">
            از مجموعه‌ها و کارت‌های خود خروجی JSON بگیرید یا فایل پشتیبان قبلی را
            بازیابی کنید.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            disabled={isImporting}
            style={{ display: 'none' }}
          />

          <div className="actions">
            <button onClick={handleExportJson} disabled={isImporting}>
              دانلود پشتیبان (Export)
            </button>
            <button
              className="secondary"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
            >
              {isImporting ? 'در حال بررسی فایل...' : 'بازیابی از فایل (Import)'}
            </button>
          </div>
        </div>


        <div className="card-box">
          <h3>بازنشانی داده‌ها</h3>
          <p className="meta">
            پاک کردن کامل تمام مجموعه‌ها، کارت‌ها و جلسه فعال از حافظه مرورگر.
          </p>
          <div className="actions">
            <button className="danger" onClick={handleReset}>
              حذف همه داده‌ها
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}