'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calculator, X, Zap } from 'lucide-react';

export function ProteinQuizModal() {
  const [open, setOpen] = useState(false);
  const [weightKg, setWeightKg] = useState(65);
  const [goal, setGoal] = useState<'cut' | 'maintain' | 'bulk'>('cut');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const raf = requestAnimationFrame(() => {
        if (!dialog.open) dialog.showModal();
      });
      return () => cancelAnimationFrame(raf);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const multiplier = goal === 'cut' ? 2.0 : goal === 'bulk' ? 1.9 : 1.5;
  const targetGrams = Math.round(weightKg * multiplier);
  const sousPacksPerDay = Math.max(1, Math.round((targetGrams * 0.45) / 31));
  const meatballGramsPerDay = Math.round(((targetGrams * 0.45) / 24) * 100);

  return (
    <>
      <button
        type="button"
        className="floating-quiz-pill"
        onClick={() => setOpen(true)}
      >
        <Zap size={16} color="var(--amber)" />
        <span>Bạn ăn đủ Protein chưa?</span>
      </button>

      <dialog
        ref={dialogRef}
        className="modal-dialog"
        style={{ width: 'min(540px, calc(100vw - 24px))' }}
        aria-labelledby="protein-quiz-title"
        closedby="any"
        onClose={() => setOpen(false)}
      >
        <div className="dialog-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calculator size={22} color="var(--brand-blue)" />
            <h1 id="protein-quiz-title" className="dialog-title">
              Tính nhanh Protein mỗi ngày
            </h1>
          </div>
          <form method="dialog">
            <button
              type="button"
              className="dialog-close"
              aria-label="Đóng bảng tính protein"
              autoFocus
              onClick={() => dialogRef.current?.close()}
            >
              <X size={20} />
            </button>
          </form>
        </div>

        <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="field">
            <label htmlFor="quiz-weight">Cân nặng hiện tại của bạn: {weightKg} kg</label>
            <input
              id="quiz-weight"
              type="range"
              min={40}
              max={120}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              style={{ border: 0, padding: 0, accentColor: 'var(--brand-blue)' }}
            />
          </div>

          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: 8 }}>
              Mục tiêu tập luyện & ăn uống:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { id: 'cut', label: 'Giảm mỡ · Siết cơ' },
                { id: 'maintain', label: 'Eat clean · Giữ dáng' },
                { id: 'bulk', label: 'Tăng cơ · Tập nặng' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`variant-pill ${goal === opt.id ? 'active' : ''}`}
                  style={{ padding: '10px 8px', textAlign: 'center' }}
                  onClick={() => setGoal(opt.id as 'cut' | 'maintain' | 'bulk')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              background: 'var(--cream)',
              border: '2px solid var(--ink)',
              padding: 16,
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
              GỢI Ý MỤC TIÊU PROTEIN MỖI NGÀY
            </div>
            <div
              className="display-font"
              style={{ fontSize: '2.6rem', fontWeight: 800, color: 'var(--brand-blue)', marginBlock: 4 }}
            >
              ~{targetGrams} g Protein / ngày
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink)' }}>
              Chỉ cần khoảng <strong>{sousPacksPerDay} túi ức gà nấu chậm Sous-vide</strong> (31g protein/túi) hoặc{' '}
              <strong>{meatballGramsPerDay} g ức gà viên</strong> mỗi ngày là đã đáp ứng gần một nửa lượng đạm sạch của bạn — không tốn công sơ chế!
            </p>
          </div>

          <a
            href="#menu"
            className="btn btn-primary btn-full"
            onClick={() => setOpen(false)}
          >
            Chọn món & Combo chuẩn bữa ăn ngay
          </a>
        </div>
      </dialog>
    </>
  );
}
