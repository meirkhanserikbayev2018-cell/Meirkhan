import { PrismaClient, type Unit } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

type SeedProduct = {
  seller: "stroybaza" | "metall" | "les";
  category: string;
  sku: string;
  title: string;
  slug: string;
  brand?: string;
  description: string;
  image: string;
  unit: Unit;
  step?: number;
  packageInfo?: string;
  basePrice: number;
  tiers?: [number, number][];
  stock: number;
  weightKg: number;
  volumeM3: number;
  salesCount?: number;
  attrs: [string, string, string?][];
};

const categories: {
  name: string;
  slug: string;
  children: { name: string; slug: string; attrs: [string, string?][] }[];
}[] = [
  {
    name: "Общестроительные материалы",
    slug: "obshchestroitelnye",
    children: [
      {
        name: "Цемент и сухие смеси",
        slug: "cement-i-suhie-smesi",
        attrs: [["Марка прочности"], ["Фасовка", "кг"], ["Тип"], ["Расход"]],
      },
      {
        name: "Кирпич и блоки",
        slug: "kirpich-i-bloki",
        attrs: [["Марка прочности"], ["Размер", "мм"], ["Плотность"], ["Цвет"]],
      },
    ],
  },
  {
    name: "Металлопрокат",
    slug: "metalloprokat",
    children: [
      { name: "Арматура", slug: "armatura", attrs: [["Диаметр", "мм"], ["Класс"], ["Длина", "м"], ["ГОСТ"]] },
      {
        name: "Профильная труба",
        slug: "profilnaya-truba",
        attrs: [["Сечение", "мм"], ["Толщина стенки", "мм"], ["Длина", "м"], ["Марка стали"]],
      },
      { name: "Листовой прокат", slug: "listovoy-prokat", attrs: [["Толщина", "мм"], ["Размер", "мм"], ["Покрытие"]] },
    ],
  },
  {
    name: "Пиломатериалы",
    slug: "pilomaterialy",
    children: [
      {
        name: "Доска обрезная",
        slug: "doska-obreznaya",
        attrs: [["Толщина", "мм"], ["Ширина", "мм"], ["Длина", "м"], ["Порода"], ["Сорт"]],
      },
      { name: "Брус", slug: "brus", attrs: [["Сечение", "мм"], ["Длина", "м"], ["Порода"], ["Влажность"]] },
    ],
  },
  {
    name: "Отделочные материалы",
    slug: "otdelochnye",
    children: [
      {
        name: "Плитка и керамогранит",
        slug: "plitka-keramogranit",
        attrs: [["Размер", "мм"], ["Толщина", "мм"], ["Поверхность"], ["Класс износостойкости"]],
      },
      { name: "Гипсокартон", slug: "gipsokarton", attrs: [["Тип"], ["Толщина", "мм"], ["Размер", "мм"]] },
    ],
  },
];

const products: SeedProduct[] = [
  // ── Цемент и сухие смеси ─────────────────────────────
  {
    seller: "stroybaza",
    category: "cement-i-suhie-smesi",
    sku: "CEM-M500-50",
    title: "Цемент М500 Д0 (ЦЕМ I 42,5Н), 50 кг",
    slug: "cement-m500-d0-50kg",
    brand: "Шымкентцемент",
    description:
      "Портландцемент без минеральных добавок для ответственных конструкций: фундаменты, монолитные перекрытия, ЖБИ. Высокая ранняя прочность.",
    image: "/images/products/bag.svg",
    unit: "BAG",
    packageInfo: "1 мешок = 50 кг",
    basePrice: 2500,
    tiers: [
      [20, 2300],
      [100, 2100],
    ],
    stock: 840,
    weightKg: 50,
    volumeM3: 0.036,
    salesCount: 412,
    attrs: [
      ["Марка прочности", "М500"],
      ["Фасовка", "50", "кг"],
      ["Тип", "ЦЕМ I 42,5Н (ПЦ 500-Д0)"],
      ["ГОСТ", "31108-2020"],
    ],
  },
  {
    seller: "stroybaza",
    category: "cement-i-suhie-smesi",
    sku: "CEM-M400-50",
    title: "Цемент М400 Д20 (ЦЕМ II/А-Ш 32,5Б), 50 кг",
    slug: "cement-m400-d20-50kg",
    brand: "Standard Cement",
    description: "Универсальный цемент для кладочных и штукатурных растворов, стяжек и бетона классов до B20.",
    image: "/images/products/bag.svg",
    unit: "BAG",
    packageInfo: "1 мешок = 50 кг",
    basePrice: 2200,
    tiers: [
      [20, 2050],
      [100, 1900],
    ],
    stock: 1200,
    weightKg: 50,
    volumeM3: 0.036,
    salesCount: 380,
    attrs: [
      ["Марка прочности", "М400"],
      ["Фасовка", "50", "кг"],
      ["Тип", "ЦЕМ II/А-Ш 32,5Б (ПЦ 400-Д20)"],
    ],
  },
  {
    seller: "stroybaza",
    category: "cement-i-suhie-smesi",
    sku: "KN-ROT-30",
    title: "Штукатурка гипсовая Knauf Ротбанд, 30 кг",
    slug: "knauf-rotband-30kg",
    brand: "Knauf",
    description:
      "Универсальная гипсовая штукатурка для ручного нанесения на стены и потолки в помещениях с нормальной влажностью.",
    image: "/images/products/bag.svg",
    unit: "BAG",
    packageInfo: "1 мешок = 30 кг",
    basePrice: 3900,
    tiers: [
      [10, 3700],
      [50, 3500],
    ],
    stock: 260,
    weightKg: 30,
    volumeM3: 0.028,
    salesCount: 295,
    attrs: [
      ["Фасовка", "30", "кг"],
      ["Тип", "Гипсовая штукатурка"],
      ["Расход", "8,5 кг/м² при слое 10 мм"],
    ],
  },
  {
    seller: "les",
    category: "cement-i-suhie-smesi",
    sku: "PB-M300-40",
    title: "Пескобетон М300, 40 кг",
    slug: "peskobeton-m300-40kg",
    brand: "Bergauf",
    description: "Сухая смесь для устройства стяжек толщиной от 30 мм, бетонирования отмосток и дорожек.",
    image: "/images/products/bag.svg",
    unit: "BAG",
    packageInfo: "1 мешок = 40 кг",
    basePrice: 1650,
    tiers: [
      [30, 1550],
      [120, 1450],
    ],
    stock: 500,
    weightKg: 40,
    volumeM3: 0.028,
    salesCount: 150,
    attrs: [
      ["Марка прочности", "М300"],
      ["Фасовка", "40", "кг"],
      ["Тип", "Пескобетон"],
      ["Расход", "20 кг/м² при слое 10 мм"],
    ],
  },
  // ── Кирпич и блоки ──────────────────────────────────
  {
    seller: "stroybaza",
    category: "kirpich-i-bloki",
    sku: "BR-M150-RYAD",
    title: "Кирпич керамический рядовой полнотелый М150",
    slug: "kirpich-ryadovoy-polnotelyy-m150",
    brand: "Кирпичный завод «Акжар»",
    description: "Одинарный полнотелый кирпич для несущих стен, цоколей и фундаментов. Морозостойкость F50.",
    image: "/images/products/brick.svg",
    unit: "PIECE",
    basePrice: 95,
    tiers: [
      [1000, 88],
      [5000, 82],
    ],
    stock: 24000,
    weightKg: 3.6,
    volumeM3: 0.00195,
    salesCount: 520,
    attrs: [
      ["Марка прочности", "М150"],
      ["Размер", "250×120×65", "мм"],
      ["Цвет", "Красный"],
      ["Морозостойкость", "F50"],
    ],
  },
  {
    seller: "stroybaza",
    category: "kirpich-i-bloki",
    sku: "BR-FACE-PAL",
    title: "Кирпич облицовочный пустотелый М150, паллета 480 шт",
    slug: "kirpich-oblicovochnyy-m150-palleta",
    brand: "Кирпичный завод «Акжар»",
    description: "Лицевой кирпич для фасадов. Отгружается целыми паллетами по 480 шт, разгрузка манипулятором.",
    image: "/images/products/brick.svg",
    unit: "PALLET",
    packageInfo: "1 паллета = 480 шт",
    basePrice: 62000,
    tiers: [[10, 59000]],
    stock: 35,
    weightKg: 1250,
    volumeM3: 1.25,
    salesCount: 64,
    attrs: [
      ["Марка прочности", "М150"],
      ["Размер", "250×120×65", "мм"],
      ["Цвет", "Терракотовый"],
    ],
  },
  {
    seller: "stroybaza",
    category: "kirpich-i-bloki",
    sku: "GB-D500-600",
    title: "Газоблок D500 600×300×200 мм",
    slug: "gazoblok-d500-600x300x200",
    brand: "AEROC",
    description:
      "Автоклавный газобетонный блок для наружных и внутренних стен. Продаётся кратно паллете (1,8 м³ = 50 блоков).",
    image: "/images/products/block.svg",
    unit: "M3",
    step: 1.8,
    packageInfo: "1 паллета = 1,8 м³ (50 шт)",
    basePrice: 24500,
    tiers: [
      [9, 23500],
      [36, 22500],
    ],
    stock: 180,
    weightKg: 600,
    volumeM3: 1,
    salesCount: 210,
    attrs: [
      ["Плотность", "D500"],
      ["Марка прочности", "B2,5"],
      ["Размер", "600×300×200", "мм"],
    ],
  },
  // ── Арматура ────────────────────────────────────────
  {
    seller: "metall",
    category: "armatura",
    sku: "AR-A500-12",
    title: "Арматура А500С Ø12 мм, хлыст 11,7 м",
    slug: "armatura-a500s-12mm",
    brand: "KSP Steel",
    description: "Арматура периодического профиля для армирования фундаментов, плит и стен. Продаётся кратно хлысту.",
    image: "/images/products/rebar.svg",
    unit: "LM",
    step: 11.7,
    packageInfo: "1 хлыст = 11,7 м (10,4 кг)",
    basePrice: 520,
    tiers: [
      [585, 495],
      [2340, 470],
    ],
    stock: 35000,
    weightKg: 0.888,
    volumeM3: 0.00015,
    salesCount: 470,
    attrs: [
      ["Диаметр", "12", "мм"],
      ["Класс", "А500С"],
      ["Длина", "11,7", "м"],
      ["ГОСТ", "34028-2016"],
    ],
  },
  {
    seller: "metall",
    category: "armatura",
    sku: "AR-A500-10",
    title: "Арматура А500С Ø10 мм, хлыст 11,7 м",
    slug: "armatura-a500s-10mm",
    brand: "KSP Steel",
    description: "Арматура периодического профиля Ø10 мм. Продаётся кратно хлысту 11,7 м.",
    image: "/images/products/rebar.svg",
    unit: "LM",
    step: 11.7,
    packageInfo: "1 хлыст = 11,7 м (7,2 кг)",
    basePrice: 370,
    tiers: [
      [585, 350],
      [2340, 335],
    ],
    stock: 28000,
    weightKg: 0.617,
    volumeM3: 0.0001,
    salesCount: 330,
    attrs: [
      ["Диаметр", "10", "мм"],
      ["Класс", "А500С"],
      ["Длина", "11,7", "м"],
      ["ГОСТ", "34028-2016"],
    ],
  },
  {
    seller: "metall",
    category: "armatura",
    sku: "AR-A240-8-T",
    title: "Арматура гладкая А240 Ø8 мм в бухтах",
    slug: "armatura-a240-8mm-buhta",
    brand: "ArcelorMittal Temirtau",
    description: "Гладкая арматура (катанка) для хомутов, кладочных сеток и вспомогательного армирования. Продажа от 0,5 т.",
    image: "/images/products/coil.svg",
    unit: "T",
    step: 0.5,
    packageInfo: "1 бухта ≈ 0,5 т",
    basePrice: 415000,
    tiers: [[5, 398000]],
    stock: 40,
    weightKg: 1000,
    volumeM3: 0.3,
    salesCount: 75,
    attrs: [
      ["Диаметр", "8", "мм"],
      ["Класс", "А240"],
      ["Поставка", "Бухта"],
    ],
  },
  // ── Профильная труба / лист ─────────────────────────
  {
    seller: "metall",
    category: "profilnaya-truba",
    sku: "PT-40x20x2",
    title: "Труба профильная 40×20×2 мм, 6 м",
    slug: "truba-profilnaya-40x20x2",
    brand: "Алматинский трубный завод",
    description: "Электросварная прямоугольная труба для каркасов, заборов, навесов. Продаётся кратно 6 м.",
    image: "/images/products/pipe.svg",
    unit: "LM",
    step: 6,
    packageInfo: "1 труба = 6 м",
    basePrice: 790,
    tiers: [
      [120, 750],
      [600, 715],
    ],
    stock: 9000,
    weightKg: 1.7,
    volumeM3: 0.0008,
    salesCount: 260,
    attrs: [
      ["Сечение", "40×20", "мм"],
      ["Толщина стенки", "2", "мм"],
      ["Длина", "6", "м"],
      ["Марка стали", "Ст3сп"],
    ],
  },
  {
    seller: "metall",
    category: "profilnaya-truba",
    sku: "PT-60x60x3",
    title: "Труба профильная 60×60×3 мм, 6 м",
    slug: "truba-profilnaya-60x60x3",
    brand: "Алматинский трубный завод",
    description: "Квадратная труба для несущих каркасов, стоек и ферм.",
    image: "/images/products/pipe.svg",
    unit: "LM",
    step: 6,
    packageInfo: "1 труба = 6 м",
    basePrice: 2250,
    tiers: [[120, 2120]],
    stock: 3600,
    weightKg: 5.2,
    volumeM3: 0.0036,
    salesCount: 140,
    attrs: [
      ["Сечение", "60×60", "мм"],
      ["Толщина стенки", "3", "мм"],
      ["Длина", "6", "м"],
      ["Марка стали", "Ст3сп"],
    ],
  },
  {
    seller: "metall",
    category: "listovoy-prokat",
    sku: "LST-ZN-05",
    title: "Лист оцинкованный 0,5 мм, 1250×2500 мм",
    slug: "list-ocinkovannyy-05mm",
    brand: "ArcelorMittal Temirtau",
    description: "Гладкий оцинкованный лист для кровельных примыканий, отливов, воздуховодов.",
    image: "/images/products/sheet.svg",
    unit: "PIECE",
    basePrice: 9800,
    tiers: [
      [20, 9300],
      [100, 8900],
    ],
    stock: 640,
    weightKg: 12.3,
    volumeM3: 0.0016,
    salesCount: 118,
    attrs: [
      ["Толщина", "0,5", "мм"],
      ["Размер", "1250×2500", "мм"],
      ["Покрытие", "Цинк 120 г/м²"],
    ],
  },
  // ── Пиломатериалы ───────────────────────────────────
  {
    seller: "les",
    category: "doska-obreznaya",
    sku: "DO-50x150-6",
    title: "Доска обрезная 50×150×6000 мм, сосна, 1 сорт",
    slug: "doska-obreznaya-50x150x6000",
    brand: "ЛесПромСнаб",
    description: "Доска естественной влажности для стропильных систем, перекрытий, опалубки. Продаётся кратно одной доске.",
    image: "/images/products/board.svg",
    unit: "M3",
    step: 0.045,
    packageInfo: "1 доска = 0,045 м³",
    basePrice: 115000,
    tiers: [
      [4.5, 108000],
      [13.5, 102000],
    ],
    stock: 60,
    weightKg: 600,
    volumeM3: 1,
    salesCount: 305,
    attrs: [
      ["Толщина", "50", "мм"],
      ["Ширина", "150", "мм"],
      ["Длина", "6", "м"],
      ["Порода", "Сосна"],
      ["Сорт", "1"],
    ],
  },
  {
    seller: "les",
    category: "doska-obreznaya",
    sku: "DO-25x150-6",
    title: "Доска обрезная 25×150×6000 мм, сосна, 2 сорт",
    slug: "doska-obreznaya-25x150x6000",
    brand: "ЛесПромСнаб",
    description: "Доска для обрешётки, черновых полов и опалубки.",
    image: "/images/products/board.svg",
    unit: "M3",
    step: 0.0225,
    packageInfo: "1 доска = 0,0225 м³",
    basePrice: 98000,
    tiers: [[4.5, 92000]],
    stock: 35,
    weightKg: 600,
    volumeM3: 1,
    salesCount: 190,
    attrs: [
      ["Толщина", "25", "мм"],
      ["Ширина", "150", "мм"],
      ["Длина", "6", "м"],
      ["Порода", "Сосна"],
      ["Сорт", "2"],
    ],
  },
  {
    seller: "les",
    category: "brus",
    sku: "BRS-150-6",
    title: "Брус 150×150×6000 мм, сосна",
    slug: "brus-150x150x6000",
    brand: "ЛесПромСнаб",
    description: "Строительный брус для каркасных домов, бань, несущих конструкций.",
    image: "/images/products/beam.svg",
    unit: "M3",
    step: 0.135,
    packageInfo: "1 брус = 0,135 м³",
    basePrice: 118000,
    tiers: [[5.4, 111000]],
    stock: 42,
    weightKg: 600,
    volumeM3: 1,
    salesCount: 170,
    attrs: [
      ["Сечение", "150×150", "мм"],
      ["Длина", "6", "м"],
      ["Порода", "Сосна"],
      ["Влажность", "Естественная"],
    ],
  },
  {
    seller: "les",
    category: "brus",
    sku: "BRS-100-6",
    title: "Брус 100×100×6000 мм, сосна, камерной сушки",
    slug: "brus-100x100x6000-sushka",
    brand: "ЛесПромСнаб",
    description: "Сухой брус (влажность 12–14%) для каркасов, лаг и столярных работ.",
    image: "/images/products/beam.svg",
    unit: "M3",
    step: 0.06,
    packageInfo: "1 брус = 0,06 м³",
    basePrice: 142000,
    stock: 0,
    weightKg: 500,
    volumeM3: 1,
    salesCount: 88,
    attrs: [
      ["Сечение", "100×100", "мм"],
      ["Длина", "6", "м"],
      ["Порода", "Сосна"],
      ["Влажность", "Камерная сушка 12–14%"],
    ],
  },
  // ── Отделочные ─────────────────────────────────────
  {
    seller: "stroybaza",
    category: "plitka-keramogranit",
    sku: "KG-6060-GR",
    title: "Керамогранит 60×60 см «Бетон» серый матовый",
    slug: "keramogranit-60x60-beton-seryy",
    brand: "Kerama Marazzi",
    description: "Ректифицированный керамогранит для пола и стен в жилых и коммерческих помещениях.",
    image: "/images/products/tile.svg",
    unit: "M2",
    step: 1.44,
    packageInfo: "1 упаковка = 1,44 м² (4 шт)",
    basePrice: 6900,
    tiers: [
      [50, 6500],
      [200, 6100],
    ],
    stock: 860,
    weightKg: 20.5,
    volumeM3: 0.011,
    salesCount: 240,
    attrs: [
      ["Размер", "600×600", "мм"],
      ["Толщина", "9", "мм"],
      ["Поверхность", "Матовая"],
      ["Класс износостойкости", "PEI 4"],
    ],
  },
  {
    seller: "stroybaza",
    category: "plitka-keramogranit",
    sku: "PL-3060-WH",
    title: "Плитка настенная 30×60 см белая глянцевая",
    slug: "plitka-nastennaya-30x60-belaya",
    brand: "Cersanit",
    description: "Облицовочная плитка для ванных комнат и кухонь.",
    image: "/images/products/tile.svg",
    unit: "M2",
    step: 1.08,
    packageInfo: "1 упаковка = 1,08 м² (6 шт)",
    basePrice: 4300,
    tiers: [[40, 4000]],
    stock: 420,
    weightKg: 15,
    volumeM3: 0.009,
    salesCount: 160,
    attrs: [
      ["Размер", "300×600", "мм"],
      ["Толщина", "8", "мм"],
      ["Поверхность", "Глянцевая"],
    ],
  },
  {
    seller: "stroybaza",
    category: "gipsokarton",
    sku: "GKL-125",
    title: "Гипсокартон Knauf ГКЛ 12,5 мм, 1200×2500 мм",
    slug: "gipsokarton-knauf-gkl-125",
    brand: "Knauf",
    description: "Стандартный гипсокартонный лист для перегородок и облицовки стен в сухих помещениях.",
    image: "/images/products/drywall.svg",
    unit: "PIECE",
    basePrice: 3200,
    tiers: [
      [50, 3050],
      [200, 2900],
    ],
    stock: 1500,
    weightKg: 27,
    volumeM3: 0.0375,
    salesCount: 350,
    attrs: [
      ["Тип", "ГКЛ"],
      ["Толщина", "12,5", "мм"],
      ["Размер", "1200×2500", "мм"],
    ],
  },
  {
    seller: "les",
    category: "gipsokarton",
    sku: "GKLV-125",
    title: "Гипсокартон влагостойкий ГКЛВ 12,5 мм, 1200×2500 мм",
    slug: "gipsokarton-gklv-125",
    brand: "Volma",
    description: "Влагостойкий лист для ванных комнат, кухонь и санузлов. Поставка под заказ 3–5 дней.",
    image: "/images/products/drywall.svg",
    unit: "PIECE",
    basePrice: 3850,
    tiers: [[50, 3650]],
    stock: 0,
    weightKg: 28,
    volumeM3: 0.0375,
    salesCount: 95,
    attrs: [
      ["Тип", "ГКЛВ"],
      ["Толщина", "12,5", "мм"],
      ["Размер", "1200×2500", "мм"],
    ],
  },
];

async function main() {
  console.log("Очистка БД…");
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.priceTier.deleteMany();
  await db.productAttribute.deleteMany();
  await db.product.deleteMany();
  await db.categoryAttribute.deleteMany();
  await db.category.deleteMany({ where: { parentId: { not: null } } });
  await db.category.deleteMany();
  await db.sellerProfile.deleteMany();
  await db.user.deleteMany();

  console.log("Пользователи…");
  const hash = (p: string) => bcrypt.hashSync(p, 10);

  await db.user.create({
    data: { email: "admin@stroymarket.kz", name: "Администратор", passwordHash: hash("admin123"), role: "admin" },
  });
  const buyer = await db.user.create({
    data: {
      email: "buyer@example.kz",
      name: "Ержан Прорабов",
      phone: "+7 701 123 45 67",
      passwordHash: hash("buyer123"),
      role: "buyer",
    },
  });

  const sellerData = {
    stroybaza: {
      email: "stroybaza@example.kz",
      name: "Айгуль Сейтказиева",
      profile: {
        companyName: "ТОО «СтройБаза Алматы»",
        city: "Алматы",
        warehouseAddress: "г. Алматы, ул. Бекмаханова, 93, склад №4",
        workingHours: "Пн–Сб 08:00–19:00, Вс 09:00–15:00",
        phone: "+7 727 300 10 20",
        description: "Общестроительные и отделочные материалы с собственного склада. Доставка по Алматы и области.",
        minOrderAmount: 20000,
        isVerified: true,
      },
    },
    metall: {
      email: "metall@example.kz",
      name: "Дмитрий Ковалёв",
      profile: {
        companyName: "ТОО «МеталлТорг Астана»",
        city: "Астана",
        warehouseAddress: "г. Астана, промзона «Өндіріс», ул. Тлендиева, 15",
        workingHours: "Пн–Пт 08:30–18:00, Сб 09:00–14:00",
        phone: "+7 717 255 40 40",
        description: "Металлопрокат со склада: арматура, профильная труба, листовой прокат. Резка в размер.",
        minOrderAmount: 50000,
        isVerified: true,
      },
    },
    les: {
      email: "les@example.kz",
      name: "Нурлан Абенов",
      profile: {
        companyName: "ИП «ЛесПромСнаб»",
        city: "Алматы",
        warehouseAddress: "г. Алматы, Илийский тракт, 42/1",
        workingHours: "Пн–Сб 09:00–18:00",
        phone: "+7 707 555 77 11",
        description: "Пиломатериалы из сосны и ели: доска, брус. Сухие смеси и гипсокартон.",
        minOrderAmount: 0,
        isVerified: false,
      },
    },
  } as const;

  const sellerIds: Record<string, string> = {};
  for (const [key, s] of Object.entries(sellerData)) {
    const u = await db.user.create({
      data: {
        email: s.email,
        name: s.name,
        passwordHash: hash("seller123"),
        role: "seller",
        seller: { create: { ...s.profile } },
      },
      include: { seller: true },
    });
    sellerIds[key] = u.seller!.id;
  }

  console.log("Категории…");
  const catIds: Record<string, string> = {};
  for (const [i, top] of categories.entries()) {
    const parent = await db.category.create({ data: { name: top.name, slug: top.slug, sortOrder: i } });
    for (const [j, child] of top.children.entries()) {
      const c = await db.category.create({
        data: {
          name: child.name,
          slug: child.slug,
          parentId: parent.id,
          sortOrder: j,
          attributes: {
            create: child.attrs.map(([name, unit], k) => ({ name, unit, sortOrder: k })),
          },
        },
      });
      catIds[child.slug] = c.id;
    }
  }

  console.log("Товары…");
  const created: Record<string, { id: string; p: SeedProduct }> = {};
  for (const p of products) {
    const row = await db.product.create({
      data: {
        sellerId: sellerIds[p.seller],
        categoryId: catIds[p.category],
        sku: p.sku,
        title: p.title,
        slug: p.slug,
        brand: p.brand,
        description: p.description,
        images: [p.image],
        unit: p.unit,
        stepQuantity: p.step ?? 1,
        packageInfo: p.packageInfo,
        basePrice: p.basePrice,
        stockQuantity: p.stock,
        weightKg: p.weightKg,
        volumeM3: p.volumeM3,
        salesCount: p.salesCount ?? 0,
        moderationStatus: "APPROVED",
        priceTiers: { create: (p.tiers ?? []).map(([minQuantity, price]) => ({ minQuantity, price })) },
        attributes: { create: p.attrs.map(([name, value, unit]) => ({ name, value, unit })) },
      },
    });
    created[p.sku] = { id: row.id, p };
  }

  console.log("Тестовые заказы…");
  const mkItem = (sku: string, quantity: number, unitPrice: number) => {
    const { id, p } = created[sku];
    return {
      productId: id,
      titleSnapshot: p.title,
      skuSnapshot: p.sku,
      unitSnapshot: p.unit,
      quantity,
      unitPrice,
      totalPrice: Math.round(quantity * unitPrice * 100) / 100,
      weightKg: p.weightKg * quantity,
      volumeM3: p.volumeM3 * quantity,
    };
  };
  const orders = [
    {
      seller: "stroybaza",
      status: "COMPLETED" as const,
      deliveryType: "delivery" as const,
      vehicleType: "FLATBED" as const,
      items: [mkItem("CEM-M500-50", 40, 2300), mkItem("GKL-125", 30, 3200)],
      daysAgo: 12,
    },
    {
      seller: "metall",
      status: "CONFIRMED" as const,
      deliveryType: "pickup" as const,
      vehicleType: null,
      items: [mkItem("AR-A500-12", 702, 495)],
      daysAgo: 2,
      sellerComment: "Резку в размер можем сделать на месте, +5 000 ₸.",
    },
  ];
  for (const o of orders) {
    const totalAmount = o.items.reduce((s, i) => s + i.totalPrice, 0);
    await db.order.create({
      data: {
        checkoutId: `seed-${o.seller}`,
        buyerId: buyer.id,
        sellerId: sellerIds[o.seller],
        status: o.status,
        contactName: buyer.name,
        contactPhone: buyer.phone!,
        companyName: "ТОО «Прораб-Строй»",
        deliveryType: o.deliveryType,
        deliveryAddress: o.deliveryType === "delivery" ? "г. Алматы, мкр. Шугыла, ЖК «Жана Куат», участок 12" : null,
        vehicleType: o.vehicleType,
        paymentMethod: "INVOICE",
        totalAmount,
        totalWeightKg: o.items.reduce((s, i) => s + i.weightKg, 0),
        totalVolumeM3: o.items.reduce((s, i) => s + i.volumeM3, 0),
        sellerComment: o.sellerComment,
        createdAt: new Date(Date.now() - o.daysAgo * 86400000),
        items: { create: o.items },
      },
    });
  }

  console.log(`Готово: ${products.length} товаров, ${Object.keys(catIds).length} подкатегорий, 3 поставщика.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
