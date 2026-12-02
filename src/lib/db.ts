import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  CouponRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
  StoreSettings,
} from './types';

interface SqliteStatement {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): unknown;
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

interface MemoryStore {
  products: Product[];
  orders: OrderRecord[];
  settings: StoreSettings;
  coupons: CouponRecord[];
}

declare global {
  // eslint-disable-next-line no-var
  var __vgtDb: SqliteDatabase | null | undefined;
  // eslint-disable-next-line no-var
  var __vgtMemory: MemoryStore | undefined;
}

const DEFAULT_SETTINGS: StoreSettings = {
  announcement:
    '100% thịt gà tươi không chất bảo quản · Giao lạnh TP.HCM · Freeship đơn từ 500.000đ · Mua 5kg tặng 500g',
  hotline: '093 810 4576',
  facebookUrl: 'https://www.facebook.com/viengatron.healthy',
  messengerUrl: 'https://m.me/viengatron.healthy',
  freeShipThreshold: 500000,
  bankId: 'VCB',
  bankName: 'Vietcombank',
  accountNo: '1028889999',
  accountName: 'VIEN GA TRON HEALTHY',
};

const SEED_PRODUCTS: Omit<Product, 'isActive'>[] = [
  // ===== 5 VỊ ỨC GÀ VIÊN =====
  {
    id: 'ga-vien-tieu-toi',
    category: 'balls',
    name: 'Ức Gà Viên Tiêu Đen Tỏi Phi',
    tagline: 'Mềm dai mọng nước, thơm tiêu đen rang mới',
    description:
      'Quết từ 100% ức gà tươi không pha bột độn, không chất bảo quản. Thơm nồng tiêu đen và tỏi phi ít dầu, dễ ăn mỗi ngày với cơm gạo lứt, salad hoặc bún trộn.',
    flavorColor: '#134BC4',
    badge: 'Bán chạy',
    imageUrl: '/img/balls-classic.jpg',
    variants: [
      { id: '300g', label: '300 g', weightGrams: 300, price: 75000 },
      { id: '500g', label: '500 g', weightGrams: 500, price: 119000 },
      { id: '1kg', label: '1 kg', weightGrams: 1000, price: 229000, compareAtPrice: 245000 },
    ],
    macros: { serving: '100 g', calories: 138, protein: 24, carbs: 3.5, fat: 2.8 },
    ingredients:
      'Ức gà tươi (92%), hành tím, tỏi phi, tiêu đen Phú Quốc, muối hồng Himalaya, đường ăn kiêng.',
    pairingTips:
      'Hâm 2 phút lò vi sóng hoặc 5 phút nồi chiên không dầu 170°C. Rất hợp với cơm gạo lứt & sốt mè rang.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 1,
  },
  {
    id: 'ga-vien-la-chanh',
    category: 'balls',
    name: 'Ức Gà Viên Lá Chanh Sả Ớt',
    tagline: 'Đậm vị Việt, thơm dịu lá chanh không ngán',
    description:
      'Công thức riêng dành cho người ăn eat clean nhưng vẫn nhớ hương vị cơm nhà. Lá chanh xắt nhuyễn hòa quyện sả băm giúp viên gà tròn thơm lừng ngay khi mở túi.',
    flavorColor: '#16A34A',
    badge: 'Yêu thích',
    imageUrl: '/img/balls-spicy.jpg',
    variants: [
      { id: '300g', label: '300 g', weightGrams: 300, price: 79000 },
      { id: '500g', label: '500 g', weightGrams: 500, price: 125000 },
      { id: '1kg', label: '1 kg', weightGrams: 1000, price: 239000, compareAtPrice: 255000 },
    ],
    macros: { serving: '100 g', calories: 136, protein: 23.5, carbs: 4, fat: 2.5 },
    ingredients:
      'Ức gà tươi (90%), lá chanh non, sả băm, ớt sừng bỏ hạt, muối hồng, nước mắm nhĩ ít natri.',
    pairingTips: 'Chấm kèm tương ớt ít calo hoặc ăn cùng bún gạo lứt, dưa leo và rau thơm.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 2,
  },
  {
    id: 'ga-vien-nam-huong',
    category: 'balls',
    name: 'Ức Gà Viên Nấm Hương Bắp Ngọt',
    tagline: 'Thanh ngọt tự nhiên, giòn sần sật vui miệng',
    description:
      'Kết hợp ức gà tươi quết mịn cùng nấm hương rừng thơm bùi và hạt bắp Mỹ ngọt tự nhiên. Hoàn toàn không cay — phù hợp cho cả gia đình, dân văn phòng và gymer.',
    flavorColor: '#D97706',
    badge: null,
    imageUrl: '/img/balls-herb.jpg',
    variants: [
      { id: '300g', label: '300 g', weightGrams: 300, price: 79000 },
      { id: '500g', label: '500 g', weightGrams: 500, price: 125000 },
      { id: '1kg', label: '1 kg', weightGrams: 1000, price: 239000, compareAtPrice: 255000 },
    ],
    macros: { serving: '100 g', calories: 142, protein: 22.5, carbs: 6.2, fat: 2.6 },
    ingredients: 'Ức gà tươi (87%), nấm hương tươi, bắp ngọt, cà rốt hạt lựu, muối hồng, tiêu trắng.',
    pairingTips: 'Thả nồi canh rau củ, nấu mì soba hoặc áp chảo sơ 2 mặt không cần dầu.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 3,
  },
  {
    id: 'ga-vien-tu-xuyen',
    category: 'balls',
    name: 'Ức Gà Viên Ớt Khói Tứ Xuyên',
    tagline: 'Cay tê kích vị, đốt năng lượng bữa tập',
    description:
      'Dành cho team ghiền vị đậm đà: ớt bột paprika hun khói kết hợp chút tiêu Tứ Xuyên cay tê nhẹ, ăn không bị ngán ngay cả trong giai đoạn siết cân dài ngày.',
    flavorColor: '#DC2626',
    badge: 'Cay nhẹ',
    imageUrl: '/img/balls-spicy.jpg',
    variants: [
      { id: '300g', label: '300 g', weightGrams: 300, price: 79000 },
      { id: '500g', label: '500 g', weightGrams: 500, price: 125000 },
      { id: '1kg', label: '1 kg', weightGrams: 1000, price: 239000, compareAtPrice: 255000 },
    ],
    macros: { serving: '100 g', calories: 140, protein: 23.8, carbs: 4.1, fat: 2.9 },
    ingredients: 'Ức gà tươi (90%), ớt paprika hun khói, hoa tiêu, tỏi nướng, gừng tươi, muối hồng.',
    pairingTips: 'Ăn kèm salad bơ, khoai lang nướng hoặc bánh mì nguyên cám kẹp rau giòn.',
    spiceLevel: 2,
    stockStatus: 'in_stock',
    sortOrder: 4,
  },
  {
    id: 'ga-vien-pho-mai',
    category: 'balls',
    name: 'Ức Gà Viên Phô Mai Thảo Mộc',
    tagline: 'Béo nhẹ thanh đạm, thơm mùi lá oregano',
    description:
      'Điểm xuyết phô mai tách béo (low-fat mozzarella) và thảo mộc Ý bên trong lớp ức gà mềm mọng. Giải tỏa cơn thèm vị béo mà vẫn giữ macro gọn đẹp.',
    flavorColor: '#7C3AED',
    badge: 'Mới',
    imageUrl: '/img/balls-herb.jpg',
    variants: [
      { id: '300g', label: '300 g', weightGrams: 300, price: 85000 },
      { id: '500g', label: '500 g', weightGrams: 500, price: 135000 },
      { id: '1kg', label: '1 kg', weightGrams: 1000, price: 255000, compareAtPrice: 270000 },
    ],
    macros: { serving: '100 g', calories: 158, protein: 24.5, carbs: 3.8, fat: 4.9 },
    ingredients: 'Ức gà tươi (86%), phô mai ít béo, lá oregano, hương thảo, tỏi bột, muối hồng.',
    pairingTips: 'Quay nồi chiên không dầu 4 phút 175°C để lớp ngoài xém nhẹ, bên trong tan thơm.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 5,
  },

  // ===== COMBO THỬ ĐỦ VỊ =====
  {
    id: 'combo-5-vi-1500g',
    category: 'combo',
    name: 'Combo Thử Đủ 5 Vị Ức Gà Viên (1,5 kg)',
    tagline: '5 túi × 300 g · Đổi vị trọn tuần không trùng lặp',
    description:
      'Trọn bộ cả 5 vị ức gà viên bán chạy nhất: Tiêu Đen Tỏi Phi, Lá Chanh Sả Ớt, Nấm Hương Bắp Ngọt, Ớt Khói Tứ Xuyên và Phô Mai Thảo Mộc. Lựa chọn hoàn hảo cho lần đầu đặt thử.',
    flavorColor: '#134BC4',
    badge: 'Tiết kiệm',
    imageUrl: '/img/combo-mealprep.jpg',
    variants: [
      {
        id: '1500g',
        label: '5 túi × 300 g (1,5 kg)',
        weightGrams: 1500,
        price: 369000,
        compareAtPrice: 397000,
      },
      {
        id: '2500g',
        label: '5 túi × 500 g (2,5 kg)',
        weightGrams: 2500,
        price: 589000,
        compareAtPrice: 629000,
      },
    ],
    macros: { serving: '100 g', calories: 142, protein: 23.7, carbs: 4.3, fat: 3.1 },
    ingredients: 'Gồm đủ 5 vị ức gà viên đóng túi hút chân không riêng từng vị, ghi rõ hạn dùng.',
    pairingTips:
      'Trữ ngăn đông 30 ngày, mỗi tối chuyển 1 túi xuống ngăn mát để hôm sau hâm 2 phút ăn liền.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 10,
  },
  {
    id: 'combo-meal-prep-5kg',
    category: 'combo',
    name: 'Combo Gymer 5 kg (+ Tặng 500 g Miễn Phí)',
    tagline: 'Tự động mở khoá quà tặng 500 g · Freeship TP.HCM',
    description:
      'Gói trữ tủ cho người tập luyện nghiêm túc hoặc nhóm văn phòng đặt chung. Gồm 10 túi 500 g đủ 5 vị (có thể ghi chú đổi tỷ lệ vị theo sở thích) + tự động tặng thêm 500 g.',
    flavorColor: '#EA580C',
    badge: 'Tặng 500g',
    imageUrl: '/img/combo-mealprep.jpg',
    variants: [
      {
        id: '5kg',
        label: '10 túi × 500 g (5 kg)',
        weightGrams: 5000,
        price: 1120000,
        compareAtPrice: 1210000,
      },
      {
        id: '9kg',
        label: '18 túi × 500 g (9 kg · Tặng 1 kg)',
        weightGrams: 9000,
        price: 1980000,
        compareAtPrice: 2178000,
      },
    ],
    macros: { serving: '100 g', calories: 142, protein: 23.7, carbs: 4.3, fat: 3.1 },
    ingredients: '100% thịt gà tươi chọn lọc, không chất bảo quản, chia túi 500g tiện rã đông.',
    pairingTips: 'Ghi chú ở bước thanh toán nếu bạn muốn chọn riêng vị yêu thích hoặc vị quà tặng.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 11,
  },
  {
    id: 'combo-sous-vide-7-vi',
    category: 'combo',
    name: 'Combo Trải Nghiệm Đủ 7 Vị Sous-vide',
    tagline: '7 túi × 150 g (cân sống) · ~31 g protein mỗi túi',
    description:
      'Thử trọn bộ 7 hương vị ức gà nấu chậm nhiệt độ chuẩn 63°C: mềm mọng từng thớ thịt, đã nấu chín sẵn. Xé túi ăn mát cùng salad hoặc hâm ấm 90 giây với cơm/mì.',
    flavorColor: '#134BC4',
    badge: 'Best Seller',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      {
        id: '7packs',
        label: '7 túi × 150 g (1,05 kg)',
        weightGrams: 1050,
        price: 269000,
        compareAtPrice: 288000,
      },
      {
        id: '14packs',
        label: '14 túi × 150 g (2,1 kg)',
        weightGrams: 2100,
        price: 519000,
        compareAtPrice: 576000,
      },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 168, protein: 31, carbs: 2.2, fat: 3.1 },
    ingredients: '7 túi ức gà phi-lê nguyên miếng nấu chậm chân không đủ 7 vị đặc trưng.',
    pairingTips: 'Cắt lát mỏng xếp lên salad, bánh mì sourdough hoặc trộn mì Ý nguyên cám.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 12,
  },

  // ===== 7 VỊ ỨC GÀ NẤU CHẬM SOUS-VIDE (150 g/túi) =====
  {
    id: 'sous-thao-moc',
    category: 'sous_vide',
    name: 'Sous-vide Thảo Mộc Địa Trung Hải',
    tagline: '150 g/túi · Hương thảo, húng tây, dầu olive dịu nhẹ',
    description:
      'Ức gà nguyên miếng ướp thảo mộc tươi 12 giờ rồi nấu chậm ở 63°C giúp giữ trọn độ ẩm tự nhiên. Thớ thịt mềm mượt, thơm thanh mát cực hợp ăn salad.',
    flavorColor: '#15803D',
    badge: 'Bán chạy',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 39000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 185000, compareAtPrice: 195000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 359000, compareAtPrice: 390000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 165, protein: 31, carbs: 1.5, fat: 3.2 },
    ingredients:
      'Ức gà tươi nguyên miếng (150g cân sống), hương thảo, thyme, oregano, dầu olive extra virgin, muối hồng.',
    pairingTips:
      'Ngâm túi trong nước nóng 60°C trong 3 phút hoặc cắt lát ăn lạnh trực tiếp trên salad.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 20,
  },
  {
    id: 'sous-tieu-den',
    category: 'sous_vide',
    name: 'Sous-vide Tiêu Đen Phú Quốc',
    tagline: '150 g/túi · Thơm cay ấm, chuẩn gu cổ điển',
    description:
      'Hạt tiêu đen Phú Quốc giã dập ướp thấm sâu từng thớ ức gà nấu chậm. Mọng nước, đậm đà vừa phải, ăn cùng cơm trắng hay khoai lang đều bắt vị.',
    flavorColor: '#3B1707',
    badge: null,
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 39000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 185000, compareAtPrice: 195000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 359000, compareAtPrice: 390000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 162, protein: 31.5, carbs: 1.2, fat: 2.8 },
    ingredients: 'Ức gà tươi nguyên miếng (150g cân sống), tiêu đen Phú Quốc, tỏi tươi, muối hồng.',
    pairingTips: 'Áp chảo nóng không dầu 30 giây mỗi mặt để tạo lớp vỏ thơm rồi cắt lát dày.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 21,
  },
  {
    id: 'sous-teriyaki',
    category: 'sous_vide',
    name: 'Sous-vide Teriyaki Mật Ong',
    tagline: '150 g/túi · Mặn ngọt hài hòa kiểu Nhật, ít đường',
    description:
      'Sốt teriyaki tự nấu giảm 60% đường kết hợp mật ong nguyên chất và gừng tươi. Mềm mọng óng ánh, cực kỳ đưa cơm cho bữa trưa văn phòng.',
    flavorColor: '#B45309',
    badge: 'Yêu thích',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 42000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 199000, compareAtPrice: 210000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 385000, compareAtPrice: 420000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 178, protein: 30.5, carbs: 5.5, fat: 3.0 },
    ingredients:
      'Ức gà tươi nguyên miếng (150g cân sống), nước tương Nhật ít muối, mật ong, gừng, mè trắng.',
    pairingTips: 'Rưới luôn phần nước sốt mọng trong túi lên cơm gạo lứt và bông cải xanh luộc.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 22,
  },
  {
    id: 'sous-chanh-day',
    category: 'sous_vide',
    name: 'Sous-vide Chanh Tỏi Bơ Nhẹ',
    tagline: '150 g/túi · Chua thanh dịu nhẹ, thơm vỏ chanh vàng',
    description:
      'Vị tươi mát từ vỏ chanh vàng bào mịn và tỏi nướng dịu. Ăn vào mùa nóng Sài Gòn cực kỳ nhẹ bụng mà vẫn đủ 31g protein sạch.',
    flavorColor: '#CA8A04',
    badge: null,
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 42000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 199000, compareAtPrice: 210000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 385000, compareAtPrice: 420000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 169, protein: 31, carbs: 2.1, fat: 3.4 },
    ingredients:
      'Ức gà tươi nguyên miếng (150g cân sống), nước cốt & vỏ chanh vàng, tỏi nướng, ngò tây, muối hồng.',
    pairingTips: 'Tuyệt vời khi ăn kèm mì Ý nguyên cám, măng tây hoặc salad rau củ giòn.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 23,
  },
  {
    id: 'sous-paprika',
    category: 'sous_vide',
    name: 'Sous-vide Ớt Khói Paprika',
    tagline: '150 g/túi · Hương khói Tây Ban Nha đậm đà',
    description:
      'Tẩm ướp bột ớt paprika hun khói tự nhiên, thì là Ai Cập (cumin) và tỏi rang. Màu đỏ hổ phách đẹp mắt, cay nhẹ ấm bụng, bùng nổ vị giác.',
    flavorColor: '#DC2626',
    badge: 'Cay nhẹ',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 42000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 199000, compareAtPrice: 210000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 385000, compareAtPrice: 420000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 168, protein: 31, carbs: 2.4, fat: 3.1 },
    ingredients:
      'Ức gà tươi nguyên miếng (150g cân sống), ớt paprika hun khói, cumin, ớt khô nhẹ, muối hồng.',
    pairingTips: 'Cuốn bánh tortilla nguyên cám kèm bơ nghiền, xà lách và cà chua bi.',
    spiceLevel: 2,
    stockStatus: 'in_stock',
    sortOrder: 24,
  },
  {
    id: 'sous-mu-tat',
    category: 'sous_vide',
    name: 'Sous-vide Mù Tạt Vàng Mật Ong',
    tagline: '150 g/túi · Thơm nồng nhẹ kiểu Âu, mềm mọng',
    description:
      'Mù tạt vàng nguyên hạt Dijon kết hợp mật ong hoa rừng tạo nên vị béo chua thanh rất riêng, không hăng nồng, ăn lạnh hay nóng đều ngon.',
    flavorColor: '#EA580C',
    badge: 'Mới',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 42000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 199000, compareAtPrice: 210000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 385000, compareAtPrice: 420000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 175, protein: 30.8, carbs: 4.1, fat: 3.5 },
    ingredients:
      'Ức gà tươi nguyên miếng (150g cân sống), mù tạt vàng nguyên hạt, mật ong, giấm táo, muối hồng.',
    pairingTips: 'Cắt lát kẹp bánh mì đen cùng xà lách rocket và trứng luộc.',
    spiceLevel: 1,
    stockStatus: 'in_stock',
    sortOrder: 25,
  },
  {
    id: 'sous-nguyen-vi',
    category: 'sous_vide',
    name: 'Sous-vide Nguyên Vị Muối Hồng',
    tagline: '150 g/túi · Siêu sạch, chuẩn siết cơ thi đấu',
    description:
      'Chỉ ức gà tươi chọn lọc và chút muối hồng Himalaya — tối giản gia vị để bạn tự do phối với mọi loại sốt yêu thích hoặc kiểm soát chặt natri khi siết cân.',
    flavorColor: '#134BC4',
    badge: 'Siết cân',
    imageUrl: '/img/sous-vide-hero.jpg',
    variants: [
      { id: '1pack', label: '1 túi (150 g)', weightGrams: 150, price: 37000 },
      { id: '5packs', label: '5 túi (750 g)', weightGrams: 750, price: 175000, compareAtPrice: 185000 },
      { id: '10packs', label: '10 túi (1,5 kg)', weightGrams: 1500, price: 339000, compareAtPrice: 370000 },
    ],
    macros: { serving: '1 túi (150 g sống)', calories: 156, protein: 32, carbs: 0.4, fat: 2.5 },
    ingredients: 'Ức gà tươi nguyên miếng (150g cân sống), muối hồng Himalaya.',
    pairingTips: 'Xé sợi trộn gỏi, làm sandwich buổi sáng hoặc chấm muối tiêu chanh.',
    spiceLevel: 0,
    stockStatus: 'in_stock',
    sortOrder: 26,
  },
];

const SEED_COUPONS: CouponRecord[] = [
  {
    code: 'WELCOME10',
    description: 'Giảm 10% cho đơn từ 250.000đ',
    discountType: 'percent',
    discountValue: 10,
    minOrder: 250000,
    isActive: true,
  },
  {
    code: 'GIAM25K',
    description: 'Giảm ngay 25.000đ cho đơn từ 300.000đ',
    discountType: 'fixed',
    discountValue: 25000,
    minOrder: 300000,
    isActive: true,
  },
];

function createSeedOrders(): OrderRecord[] {
  const now = new Date().toISOString();
  const sampleDate = now.slice(0, 10);
  return [
    {
      id: crypto.randomUUID(),
      orderCode: 'VGT-261202-1042',
      customerName: 'Nguyễn Minh Khôi',
      customerPhone: '0908123456',
      customerEmail: 'khoi.nguyen@example.com',
      district: 'Quận Bình Thạnh',
      address: '125 Điện Biên Phủ, Phường 15',
      deliveryDate: sampleDate,
      deliverySlot: 'Chiều 13:30 – 17:00',
      paymentMethod: 'vietqr',
      paymentStatus: 'paid',
      status: 'preparing',
      couponCode: 'WELCOME10',
      subtotal: 638000,
      discountAmount: 63800,
      shippingFee: 0,
      totalAmount: 574200,
      totalWeightGrams: 2550,
      bonusGiftText: null,
      note: 'Giao tới sảnh bảo vệ gọi mình xuống nhận nhé.',
      items: [
        {
          productId: 'combo-5-vi-1500g',
          variantId: '1500g',
          name: 'Combo Thử Đủ 5 Vị Ức Gà Viên (1,5 kg)',
          variantLabel: '5 túi × 300 g (1,5 kg)',
          price: 369000,
          weightGrams: 1500,
          quantity: 1,
          imageUrl: '/img/combo-mealprep.jpg',
          category: 'combo',
        },
        {
          productId: 'combo-sous-vide-7-vi',
          variantId: '7packs',
          name: 'Combo Trải Nghiệm Đủ 7 Vị Sous-vide',
          variantLabel: '7 túi × 150 g (1,05 kg)',
          price: 269000,
          weightGrams: 1050,
          quantity: 1,
          imageUrl: '/img/sous-vide-hero.jpg',
          category: 'combo',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      orderCode: 'VGT-261202-1088',
      customerName: 'Trần Thảo Vy',
      customerPhone: '0932888999',
      customerEmail: '',
      district: 'Quận 1',
      address: '42 Nguyễn Huệ, Phường Bến Nghé',
      deliveryDate: sampleDate,
      deliverySlot: 'Tối 17:30 – 20:30',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      status: 'new',
      couponCode: null,
      subtotal: 1120000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 1120000,
      totalWeightGrams: 5000,
      bonusGiftText: 'Tặng miễn phí 500 g ức gà viên (đạt mốc 5 kg)',
      note: 'Tặng mình 500g vị Lá Chanh Sả Ớt nha shop.',
      items: [
        {
          productId: 'combo-meal-prep-5kg',
          variantId: '5kg',
          name: 'Combo Gymer 5 kg (+ Tặng 500 g Miễn Phí)',
          variantLabel: '10 túi × 500 g (5 kg)',
          price: 1120000,
          weightGrams: 5000,
          quantity: 1,
          imageUrl: '/img/combo-mealprep.jpg',
          category: 'combo',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function getMemoryStore(): MemoryStore {
  if (!global.__vgtMemory) {
    global.__vgtMemory = {
      products: SEED_PRODUCTS.map((p) => ({ ...p, isActive: true })),
      orders: createSeedOrders(),
      settings: { ...DEFAULT_SETTINGS },
      coupons: SEED_COUPONS.map((c) => ({ ...c })),
    };
  }
  return global.__vgtMemory;
}

function resolveWritableDbPath(): string {
  const localDir = path.join(process.cwd(), 'data');
  try {
    fs.mkdirSync(localDir, { recursive: true });
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, 'store.db');
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'vgt-healthy-data');
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, 'store.db');
  }
}

function initSqliteDb(): SqliteDatabase | null {
  try {
    // Load node:sqlite dynamically so serverless Node 20/22 environments fall back cleanly
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sqliteMod = Function('return require("node:sqlite")')() as {
      DatabaseSync: new (filePath: string) => SqliteDatabase;
    };
    const dbPath = resolveWritableDbPath();
    const db = new sqliteMod.DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');

    db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        name TEXT NOT NULL,
        tagline TEXT NOT NULL,
        description TEXT NOT NULL,
        flavor_color TEXT NOT NULL,
        badge TEXT,
        image_url TEXT NOT NULL,
        variants_json TEXT NOT NULL,
        macros_json TEXT NOT NULL,
        ingredients TEXT NOT NULL,
        pairing_tips TEXT NOT NULL,
        spice_level INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        stock_status TEXT NOT NULL DEFAULT 'in_stock',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_code TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_email TEXT NOT NULL DEFAULT '',
        district TEXT NOT NULL,
        address TEXT NOT NULL,
        delivery_date TEXT NOT NULL,
        delivery_slot TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT NOT NULL DEFAULT 'unpaid',
        status TEXT NOT NULL DEFAULT 'new',
        coupon_code TEXT,
        subtotal INTEGER NOT NULL,
        discount_amount INTEGER NOT NULL DEFAULT 0,
        shipping_fee INTEGER NOT NULL DEFAULT 0,
        total_amount INTEGER NOT NULL,
        total_weight_grams INTEGER NOT NULL,
        bonus_gift_text TEXT,
        note TEXT NOT NULL DEFAULT '',
        items_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS store_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS coupons (
        code TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        discount_type TEXT NOT NULL,
        discount_value INTEGER NOT NULL,
        min_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );
    `);

    const now = new Date().toISOString();
    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
    if (countRow.cnt === 0) {
      const insertProduct = db.prepare(`
        INSERT INTO products (
          id, category, name, tagline, description, flavor_color, badge, image_url,
          variants_json, macros_json, ingredients, pairing_tips, spice_level,
          is_active, stock_status, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
      `);
      for (const p of SEED_PRODUCTS) {
        insertProduct.run(
          p.id,
          p.category,
          p.name,
          p.tagline,
          p.description,
          p.flavorColor,
          p.badge,
          p.imageUrl,
          JSON.stringify(p.variants),
          JSON.stringify(p.macros),
          p.ingredients,
          p.pairingTips,
          p.spiceLevel,
          p.stockStatus,
          p.sortOrder,
          now,
          now
        );
      }
    }

    const insertSetting = db.prepare(
      'INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)'
    );
    for (const [key, val] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(key, String(val));
    }

    const insertCoupon = db.prepare(`
      INSERT OR IGNORE INTO coupons (code, description, discount_type, discount_value, min_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const c of SEED_COUPONS) {
      insertCoupon.run(
        c.code,
        c.description,
        c.discountType,
        c.discountValue,
        c.minOrder,
        c.isActive ? 1 : 0
      );
    }

    const orderCount = db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as { cnt: number };
    if (orderCount.cnt === 0) {
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          id, order_code, customer_name, customer_phone, customer_email, district, address,
          delivery_date, delivery_slot, payment_method, payment_status, status, coupon_code,
          subtotal, discount_amount, shipping_fee, total_amount, total_weight_grams,
          bonus_gift_text, note, items_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const o of createSeedOrders()) {
        insertOrder.run(
          o.id,
          o.orderCode,
          o.customerName,
          o.customerPhone,
          o.customerEmail,
          o.district,
          o.address,
          o.deliveryDate,
          o.deliverySlot,
          o.paymentMethod,
          o.paymentStatus,
          o.status,
          o.couponCode,
          o.subtotal,
          o.discountAmount,
          o.shippingFee,
          o.totalAmount,
          o.totalWeightGrams,
          o.bonusGiftText,
          o.note,
          JSON.stringify(o.items),
          o.createdAt,
          o.updatedAt
        );
      }
    }

    return db;
  } catch {
    return null;
  }
}

export function getDb(): SqliteDatabase | null {
  if (global.__vgtDb === undefined) {
    global.__vgtDb = initSqliteDb();
  }
  return global.__vgtDb;
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    category: row.category as ProductCategory,
    name: String(row.name),
    tagline: String(row.tagline),
    description: String(row.description),
    flavorColor: String(row.flavor_color),
    badge: row.badge ? String(row.badge) : null,
    imageUrl: String(row.image_url),
    variants: JSON.parse(String(row.variants_json)),
    macros: JSON.parse(String(row.macros_json)),
    ingredients: String(row.ingredients),
    pairingTips: String(row.pairing_tips),
    spiceLevel: Number(row.spice_level),
    isActive: Number(row.is_active) === 1,
    stockStatus: row.stock_status as Product['stockStatus'],
    sortOrder: Number(row.sort_order),
  };
}

function mapOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email || ''),
    district: String(row.district),
    address: String(row.address),
    deliveryDate: String(row.delivery_date),
    deliverySlot: String(row.delivery_slot),
    paymentMethod: row.payment_method as OrderRecord['paymentMethod'],
    paymentStatus: row.payment_status as PaymentStatus,
    status: row.status as OrderStatus,
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    shippingFee: Number(row.shipping_fee),
    totalAmount: Number(row.total_amount),
    totalWeightGrams: Number(row.total_weight_grams),
    bonusGiftText: row.bonus_gift_text ? String(row.bonus_gift_text) : null,
    note: String(row.note || ''),
    items: JSON.parse(String(row.items_json)),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listProducts(includeInactive = false): Product[] {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    return [...store.products]
      .filter((p) => includeInactive || p.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
  const rows = includeInactive
    ? (db.prepare('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC').all() as Record<
        string,
        unknown
      >[])
    : (db
        .prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC')
        .all() as Record<string, unknown>[]);
  return rows.map(mapProduct);
}

export function getProductById(id: string): Product | null {
  const db = getDb();
  if (!db) {
    return getMemoryStore().products.find((p) => p.id === id) || null;
  }
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapProduct(row) : null;
}

export function upsertProduct(product: Product): Product {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const idx = store.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) store.products[idx] = product;
    else store.products.push(product);
    return product;
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO products (
      id, category, name, tagline, description, flavor_color, badge, image_url,
      variants_json, macros_json, ingredients, pairing_tips, spice_level,
      is_active, stock_status, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category = excluded.category,
      name = excluded.name,
      tagline = excluded.tagline,
      description = excluded.description,
      flavor_color = excluded.flavor_color,
      badge = excluded.badge,
      image_url = excluded.image_url,
      variants_json = excluded.variants_json,
      macros_json = excluded.macros_json,
      ingredients = excluded.ingredients,
      pairing_tips = excluded.pairing_tips,
      spice_level = excluded.spice_level,
      is_active = excluded.is_active,
      stock_status = excluded.stock_status,
      sort_order = excluded.sort_order,
      updated_at = excluded.updated_at
  `).run(
    product.id,
    product.category,
    product.name,
    product.tagline,
    product.description,
    product.flavorColor,
    product.badge,
    product.imageUrl,
    JSON.stringify(product.variants),
    JSON.stringify(product.macros),
    product.ingredients,
    product.pairingTips,
    product.spiceLevel,
    product.isActive ? 1 : 0,
    product.stockStatus,
    product.sortOrder,
    now,
    now
  );
  return getProductById(product.id)!;
}

export function deleteProduct(id: string): void {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    store.products = store.products.filter((p) => p.id !== id);
    return;
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
}

export function getSettings(): StoreSettings {
  const db = getDb();
  if (!db) {
    return { ...getMemoryStore().settings };
  }
  const rows = db.prepare('SELECT key, value FROM store_settings').all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    announcement: map.announcement ?? DEFAULT_SETTINGS.announcement,
    hotline: map.hotline ?? DEFAULT_SETTINGS.hotline,
    facebookUrl: map.facebookUrl ?? DEFAULT_SETTINGS.facebookUrl,
    messengerUrl: map.messengerUrl ?? DEFAULT_SETTINGS.messengerUrl,
    freeShipThreshold: Number(map.freeShipThreshold ?? DEFAULT_SETTINGS.freeShipThreshold),
    bankId: map.bankId ?? DEFAULT_SETTINGS.bankId,
    bankName: map.bankName ?? DEFAULT_SETTINGS.bankName,
    accountNo: map.accountNo ?? DEFAULT_SETTINGS.accountNo,
    accountName: map.accountName ?? DEFAULT_SETTINGS.accountName,
  };
}

export function updateSettings(partial: Partial<StoreSettings>): StoreSettings {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    store.settings = { ...store.settings, ...partial };
    return { ...store.settings };
  }
  const stmt = db.prepare(
    'INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const [k, v] of Object.entries(partial)) {
    if (v !== undefined) stmt.run(k, String(v));
  }
  return getSettings();
}

export function getCoupon(code: string): CouponRecord | null {
  const db = getDb();
  if (!db) {
    const clean = code.trim().toUpperCase();
    return (
      getMemoryStore().coupons.find((c) => c.isActive && c.code.toUpperCase() === clean) || null
    );
  }
  const row = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1')
    .get(code.trim()) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    code: String(row.code),
    description: String(row.description),
    discountType: row.discount_type as CouponRecord['discountType'],
    discountValue: Number(row.discount_value),
    minOrder: Number(row.min_order),
    isActive: Number(row.is_active) === 1,
  };
}

export function createOrder(
  input: Omit<OrderRecord, 'id' | 'orderCode' | 'createdAt' | 'updatedAt'>
): OrderRecord {
  const id = crypto.randomUUID();
  const now = new Date();
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  const orderCode = `VGT-${ymd}-${rand}`;
  const iso = now.toISOString();

  const db = getDb();
  if (!db) {
    const order: OrderRecord = {
      ...input,
      id,
      orderCode,
      createdAt: iso,
      updatedAt: iso,
    };
    getMemoryStore().orders.unshift(order);
    return order;
  }

  db.prepare(`
    INSERT INTO orders (
      id, order_code, customer_name, customer_phone, customer_email, district, address,
      delivery_date, delivery_slot, payment_method, payment_status, status, coupon_code,
      subtotal, discount_amount, shipping_fee, total_amount, total_weight_grams,
      bonus_gift_text, note, items_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    orderCode,
    input.customerName,
    input.customerPhone,
    input.customerEmail,
    input.district,
    input.address,
    input.deliveryDate,
    input.deliverySlot,
    input.paymentMethod,
    input.paymentStatus,
    input.status,
    input.couponCode,
    input.subtotal,
    input.discountAmount,
    input.shippingFee,
    input.totalAmount,
    input.totalWeightGrams,
    input.bonusGiftText,
    input.note,
    JSON.stringify(input.items),
    iso,
    iso
  );

  return getOrderByCode(orderCode)!;
}

export function getOrderByCode(orderCode: string): OrderRecord | null {
  const db = getDb();
  if (!db) {
    const clean = orderCode.trim().toUpperCase();
    return (
      getMemoryStore().orders.find((o) => o.orderCode.toUpperCase() === clean) || null
    );
  }
  const row = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)')
    .get(orderCode.trim()) as Record<string, unknown> | undefined;
  return row ? mapOrder(row) : null;
}

export function findOrdersByPhoneOrCode(query: string): OrderRecord[] {
  const clean = query.trim();
  const normalizedPhone = clean.replace(/\s+/g, '');
  const db = getDb();
  if (!db) {
    return getMemoryStore()
      .orders.filter(
        (o) =>
          o.orderCode.toUpperCase() === clean.toUpperCase() ||
          o.customerPhone.replace(/\s+/g, '') === normalizedPhone
      )
      .slice(0, 10);
  }
  const rows = db
    .prepare(
      `SELECT * FROM orders
       WHERE UPPER(order_code) = UPPER(?)
          OR REPLACE(customer_phone, ' ', '') = ?
       ORDER BY created_at DESC
       LIMIT 10`
    )
    .all(clean, normalizedPhone) as Record<string, unknown>[];
  return rows.map(mapOrder);
}

export function listOrders(statusFilter?: string, search?: string): OrderRecord[] {
  const db = getDb();
  if (!db) {
    const q = (search || '').trim().toLowerCase();
    return getMemoryStore().orders.filter((o) => {
      if (statusFilter && statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (
        q &&
        !(
          o.orderCode.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          o.district.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params: string[] = [];

  if (statusFilter && statusFilter !== 'all') {
    sql += ' AND status = ?';
    params.push(statusFilter);
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    sql += ' AND (order_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR district LIKE ?)';
    params.push(q, q, q, q);
  }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapOrder);
}

export function updateOrderStatus(
  id: string,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }
): OrderRecord | null {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const found = store.orders.find((o) => o.id === id);
    if (!found) return null;
    if (updates.status) found.status = updates.status;
    if (updates.paymentStatus) found.paymentStatus = updates.paymentStatus;
    if (updates.note !== undefined) found.note = updates.note;
    found.updatedAt = new Date().toISOString();
    return found;
  }
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE orders
    SET status = ?, payment_status = ?, note = ?, updated_at = ?
    WHERE id = ?
  `).run(
    updates.status ?? String(existing.status),
    updates.paymentStatus ?? String(existing.payment_status),
    updates.note !== undefined ? updates.note : String(existing.note || ''),
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
  return mapOrder(updated);
}

export function getDashboardStats() {
  const db = getDb();
  if (!db) {
    const orders = getMemoryStore().orders;
    return {
      totalOrders: orders.length,
      newOrders: orders.filter((o) => o.status === 'new').length,
      activeOrders: orders.filter((o) =>
        ['confirmed', 'preparing', 'delivering'].includes(o.status)
      ).length,
      completedOrders: orders.filter((o) => o.status === 'completed').length,
      grossRevenue: orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((s, o) => s + o.totalAmount, 0),
      totalWeightGrams: orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((s, o) => s + o.totalWeightGrams, 0),
    };
  }
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as newOrders,
        SUM(CASE WHEN status IN ('confirmed', 'preparing', 'delivering') THEN 1 ELSE 0 END) as activeOrders,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completedOrders,
        SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END) as grossRevenue,
        SUM(CASE WHEN status != 'cancelled' THEN total_weight_grams ELSE 0 END) as totalWeightGrams
       FROM orders`
    )
    .get() as Record<string, number | null>;

  return {
    totalOrders: Number(totals.totalOrders || 0),
    newOrders: Number(totals.newOrders || 0),
    activeOrders: Number(totals.activeOrders || 0),
    completedOrders: Number(totals.completedOrders || 0),
    grossRevenue: Number(totals.grossRevenue || 0),
    totalWeightGrams: Number(totals.totalWeightGrams || 0),
  };
}
