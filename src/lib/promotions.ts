export interface DistrictShipping {
  name: string;
  zone: 'inner' | 'mid' | 'outer';
  fee: number;
}

export const HCMC_DISTRICTS: DistrictShipping[] = [
  { name: 'Quận 1', zone: 'inner', fee: 22000 },
  { name: 'Quận 3', zone: 'inner', fee: 22000 },
  { name: 'Quận 4', zone: 'inner', fee: 25000 },
  { name: 'Quận 5', zone: 'inner', fee: 25000 },
  { name: 'Quận 10', zone: 'inner', fee: 22000 },
  { name: 'Quận Phú Nhuận', zone: 'inner', fee: 22000 },
  { name: 'Quận Bình Thạnh', zone: 'inner', fee: 22000 },
  { name: 'Quận Tân Bình', zone: 'inner', fee: 25000 },
  { name: 'Quận 6', zone: 'mid', fee: 28000 },
  { name: 'Quận 7', zone: 'mid', fee: 28000 },
  { name: 'Quận 8', zone: 'mid', fee: 30000 },
  { name: 'Quận 11', zone: 'mid', fee: 28000 },
  { name: 'Quận Gò Vấp', zone: 'mid', fee: 28000 },
  { name: 'Quận Tân Phú', zone: 'mid', fee: 28000 },
  { name: 'TP. Thủ Đức', zone: 'mid', fee: 32000 },
  { name: 'Quận 12', zone: 'outer', fee: 35000 },
  { name: 'Quận Bình Tân', zone: 'outer', fee: 35000 },
  { name: 'Huyện Bình Chánh', zone: 'outer', fee: 38000 },
  { name: 'Huyện Nhà Bè', zone: 'outer', fee: 38000 },
  { name: 'Huyện Hóc Môn', zone: 'outer', fee: 40000 },
];

export const DELIVERY_SLOTS = [
  'Sáng 09:00 – 12:00',
  'Chiều 13:30 – 17:00',
  'Tối 17:30 – 20:30',
] as const;

export const ORDER_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  new: { label: 'Đơn mới', color: '#0044CC', bg: '#EBF2FF' },
  confirmed: { label: 'Đã xác nhận', color: '#7C4A03', bg: '#FFF3D6' },
  preparing: { label: 'Đang chuẩn bị bếp', color: '#9A3412', bg: '#FFEDD5' },
  delivering: { label: 'Đang giao lạnh', color: '#1E40AF', bg: '#DBEAFE' },
  completed: { label: 'Hoàn tất', color: '#166534', bg: '#DCFCE7' },
  cancelled: { label: 'Đã huỷ', color: '#991B1B', bg: '#FEE2E2' },
};

export const PAYMENT_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  unpaid: { label: 'Chưa thanh toán', color: '#6B4E3D', bg: '#F5EFEA' },
  pending_transfer: { label: 'Chờ kiểm tra CK', color: '#9A3412', bg: '#FFEDD5' },
  paid: { label: 'Đã thanh toán', color: '#166534', bg: '#DCFCE7' },
};

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${Number.isInteger(kg) ? kg : kg.toFixed(2).replace(/\.?0+$/, '')} kg`;
  }
  return `${grams} g`;
}

export interface WeightBonusInfo {
  totalGrams: number;
  currentGift: string | null;
  nextTierGrams: number | null;
  nextTierLabel: string | null;
  gramsToNextTier: number;
  progressPercent: number;
}

/**
 * Tự động tính ưu đãi theo kg:
 * - Mua từ 5 kg: Tặng 500 g ức gà viên
 * - Mua từ 9 kg: Tặng 1 kg ức gà viên
 */
export function calculateWeightBonus(totalGrams: number): WeightBonusInfo {
  const TIER_1 = 5000;
  const TIER_2 = 9000;

  if (totalGrams >= TIER_2) {
    return {
      totalGrams,
      currentGift: 'Tặng miễn phí 1 kg ức gà viên (đạt mốc 9 kg)',
      nextTierGrams: null,
      nextTierLabel: null,
      gramsToNextTier: 0,
      progressPercent: 100,
    };
  }

  if (totalGrams >= TIER_1) {
    return {
      totalGrams,
      currentGift: 'Tặng miễn phí 500 g ức gà viên (đạt mốc 5 kg)',
      nextTierGrams: TIER_2,
      nextTierLabel: 'tặng 1 kg',
      gramsToNextTier: TIER_2 - totalGrams,
      progressPercent: Math.min(100, Math.round((totalGrams / TIER_2) * 100)),
    };
  }

  return {
    totalGrams,
    currentGift: null,
    nextTierGrams: TIER_1,
    nextTierLabel: 'tặng 500 g',
    gramsToNextTier: TIER_1 - totalGrams,
    progressPercent: Math.min(100, Math.round((totalGrams / TIER_1) * 100)),
  };
}

export function calculateShippingFee(
  districtName: string,
  subtotal: number,
  freeShipThreshold: number
): number {
  if (subtotal >= freeShipThreshold) return 0;
  const found = HCMC_DISTRICTS.find((d) => d.name === districtName);
  return found ? found.fee : 28000;
}

export function buildVietQrUrl(params: {
  bankId: string;
  accountNo: string;
  accountName: string;
  amount: number;
  orderCode: string;
}): string {
  const addInfo = encodeURIComponent(`VIENGATRON ${params.orderCode}`);
  const accountName = encodeURIComponent(params.accountName);
  return `https://img.vietqr.io/image/${params.bankId}-${params.accountNo}-compact2.png?amount=${Math.round(
    params.amount
  )}&addInfo=${addInfo}&accountName=${accountName}`;
}
