import type {
  Product,
  ProductCategorySlug,
  ProductColorOption,
  ProductVariantOption,
} from "@/features/products/types";

const ETB_PER_USD = 161.5;

const COLOR_HEX: Record<string, string> = {
  Black: "#18181B",
  Charcoal: "#3F3F46",
  Grey: "#71717A",
  Silver: "#D4D4D8",
  White: "#F4F4F5",
  Beige: "#C8B8A2",
  Sand: "#D6C7B2",
  Camel: "#B98B63",
  Brown: "#8B5A2B",
  Olive: "#5A6351",
  Navy: "#1E293B",
  "Natural Titanium": "#A1A1AA",
  "Black Titanium": "#18181B",
  "White Titanium": "#F4F4F5",
  "Titanium Gray": "#71717A",
  "Titanium Black": "#18181B",
  Midnight: "#18181B",
  Starlight: "#E4E4E7",
  "Space Gray": "#71717A",
  "Rose Gold": "#D6A89C",
  "Jet Black": "#18181B",
};

function toEtb(usd: number): number {
  return Math.round(usd * ETB_PER_USD * 100) / 100;
}

function buildVariants(
  slug: string,
  sizes: string[],
  colors: string[],
  outOfStockSizes: string[] = [],
): ProductVariantOption[] {
  const variants: ProductVariantOption[] = [];
  for (const color of colors) {
    for (const size of sizes) {
      const cleanColor = color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const cleanSize = size.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      variants.push({
        id: `${slug}-${cleanColor}-${cleanSize}`,
        size,
        color,
        sku: `${slug.slice(0, 6).toUpperCase()}-${color.slice(0, 3).toUpperCase()}-${size.replace(/[^a-z0-9]/gi, "").toUpperCase()}`,
        stockQuantity: outOfStockSizes.includes(size) ? 0 : 12,
      });
    }
  }
  return variants;
}

function makeColorOptions(colors: string[]): ProductColorOption[] {
  return colors.map((name) => ({
    name,
    hex: COLOR_HEX[name] ?? "#3F3F46",
  }));
}

interface CompactProductSpec {
  slug: string;
  name: string;
  brand: string;
  usd: number;
  compareUsd?: number;
  gender?: "women" | "men" | "unisex";
  image: string;
  extraImages?: string[];
  colors: string[];
  sizes: string[];
  outOfStockSizes?: string[];
  featured?: boolean;
  summary: string;
  material: string;
  specKey: string;
  specVal: string;
}

function expandSection(
  category: ProductCategorySlug,
  categoryLabel: string,
  tryOnSupported: boolean,
  items: CompactProductSpec[],
): Product[] {
  return items.map((item) => {
    const price = toEtb(item.usd);
    const compareAtPrice = item.compareUsd ? toEtb(item.compareUsd) : undefined;
    return {
      id: `prod-${item.slug}`,
      slug: item.slug,
      name: item.name,
      category,
      categoryLabel,
      gender: item.gender ?? "unisex",
      price,
      compareAtPrice,
      currency: "ETB",
      tryOnSupported,
      specifications: {
        Brand: item.brand,
        MSRP: `$${item.usd.toFixed(2)} USD (1 USD = ${ETB_PER_USD.toFixed(2)} ETB)`,
        Material: item.material,
        [item.specKey]: item.specVal,
      },
      description: item.summary,
      fit: tryOnSupported
        ? "Tailored studio sizing; true to size."
        : "Factory sealed retail unit with standard manufacturer warranty.",
      fabric: item.material,
      care: tryOnSupported
        ? "Follow care label instructions."
        : "1-year manufacturer hardware warranty.",
      featured: Boolean(item.featured),
      images: [item.image, ...(item.extraImages ?? [])],
      colors: makeColorOptions(item.colors),
      sizes: item.sizes,
      variants: buildVariants(
        item.slug,
        item.sizes,
        item.colors,
        item.outOfStockSizes,
      ),
    };
  });
}

const JACKETS: CompactProductSpec[] = [
  { slug: "everlane-utility-cotton-jacket", name: "Everlane Utility Cotton Jacket", brand: "Everlane", usd: 118, image: "/images/cargo-jacket.jpg", extraImages: ["/images/camel-overshirt.jpg"], colors: ["Sand", "Olive"], sizes: ["S", "M", "L", "XL"], featured: true, summary: "Clean chore-inspired utility jacket crafted from crisp organic cotton twill.", material: "100% Organic Cotton Twill", specKey: "Pockets", specVal: "Twin chest flap & welt pockets" },
  { slug: "patagonia-torrentshell-3l-jacket", name: "Patagonia Torrentshell 3L Jacket", brand: "Patagonia", usd: 179, image: "/images/bomber-jacket.jpg", colors: ["Black", "Navy", "Olive"], sizes: ["S", "M", "L", "XL"], summary: "3-layer H2No waterproof breathable shell made with 100% recycled nylon.", material: "Recycled Nylon Ripstop", specKey: "Waterproofing", specVal: "H2No Performance Standard 3L" },
  { slug: "arcteryx-atom-insulated-hoody-jacket", name: "Arc'teryx Atom Insulated Jacket", brand: "Arc'teryx", usd: 300, image: "/images/cargo-jacket.jpg", colors: ["Black", "Olive"], sizes: ["S", "M", "L", "XL"], summary: "Lightweight Coreloft insulated midlayer jacket built for alpine and city layering.", material: "Tyono 20 Nylon & Coreloft", specKey: "Insulation", specVal: "Coreloft Compact 60" },
  { slug: "north-face-nuptse-1996-jacket", name: "The North Face 1996 Retro Nuptse", brand: "The North Face", usd: 330, image: "/images/bomber-jacket.jpg", colors: ["Black", "Brown"], sizes: ["S", "M", "L", "XL"], summary: "Boxy 700-fill recycled down puffer jacket with stowable hood.", material: "Ripstop Nylon & 700-Fill Down", specKey: "Fill Power", specVal: "700-Fill Recycled Down" },
  { slug: "carhartt-detroit-duck-jacket", name: "Carhartt Blanket-Lined Detroit Jacket", brand: "Carhartt", usd: 129.99, image: "/images/camel-overshirt.jpg", colors: ["Brown", "Black"], sizes: ["S", "M", "L", "XL"], summary: "12-ounce heavyweight ring-spun cotton duck work jacket with corduroy collar.", material: "12oz Firm-Hand Cotton Duck", specKey: "Lining", specVal: "Striped acrylic-poly blanket" },
  { slug: "levis-trucker-denim-jacket", name: "Levi's Original Trucker Jacket", brand: "Levi's", usd: 98, image: "/images/cargo-jacket.jpg", colors: ["Navy", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Iconic button-front denim trucker jacket with pointed flap chest pockets.", material: "100% Non-Stretch Cotton Denim", specKey: "Closure", specVal: "Branded metal shank buttons" },
  { slug: "alpha-industries-ma1-bomber", name: "Alpha Industries MA-1 Flight Bomber", brand: "Alpha Industries", usd: 185, image: "/images/bomber-jacket.jpg", colors: ["Olive", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Authentic reversible flight nylon bomber jacket with utility sleeve pocket.", material: "100% Flight Nylon", specKey: "Lining", specVal: "Signature Emergency Orange" },
  { slug: "uniqlo-blocktech-parka-jacket", name: "Uniqlo BLOCKTECH Windproof Parka", brand: "Uniqlo", usd: 79.9, image: "/images/cargo-jacket.jpg", colors: ["Black", "Olive", "Beige"], sizes: ["S", "M", "L", "XL"], summary: "Seam-sealed breathable shell jacket engineered to block wind and light rain.", material: "3-Layer Polyester Laminate", specKey: "Protection", specVal: "Windproof & Water-Repellent" },
  { slug: "barbour-ashby-waxed-jacket", name: "Barbour Ashby Waxed Cotton Jacket", brand: "Barbour", usd: 415, image: "/images/camel-overshirt.jpg", colors: ["Olive", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Sylkoil waxed cotton field jacket with signature tartan lining and storm fly.", material: "6oz Sylkoil Waxed Cotton", specKey: "Collar", specVal: "Corduroy with throat latch" },
  { slug: "columbia-watertight-ii-jacket", name: "Columbia Watertight II Rain Jacket", brand: "Columbia", usd: 75, image: "/images/bomber-jacket.jpg", colors: ["Black", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Packable Omni-Tech seam-sealed rain shell for daily commutes.", material: "Omni-Tech Coated Nylon", specKey: "Packability", specVal: "Packs into hand pocket" },
  { slug: "patagonia-better-sweater-jacket", name: "Patagonia Better Sweater Fleece Jacket", brand: "Patagonia", usd: 159, image: "/images/cargo-jacket.jpg", colors: ["Grey", "Navy", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Sweater-knit recycled polyester fleece full-zip jacket with stand-up collar.", material: "100% Recycled Polyester Fleece", specKey: "Dye Process", specVal: "Low-impact solution dye" },
  { slug: "zara-suede-effect-bomber-jacket", name: "Zara Faux-Suede Bomber Jacket", brand: "Zara", usd: 89.9, image: "/images/camel-overshirt.jpg", colors: ["Camel", "Black"], sizes: ["S", "M", "L"], summary: "Soft brushed faux-suede bomber with rib-knit trim and welt pockets.", material: "Brushed Microsuede Polyester", specKey: "Trim", specVal: "Elasticized rib cuffs & hem" },
  { slug: "cos-cropped-wool-overshirt-jacket", name: "COS Boiled Wool Overshirt Jacket", brand: "COS", usd: 190, image: "/images/black-overcoat.jpg", colors: ["Black", "Charcoal"], sizes: ["S", "M", "L"], summary: "Minimalist boxy overshirt jacket tailored from dense boiled merino wool.", material: "100% RWS Boiled Wool", specKey: "Buttons", specVal: "Corozo nut front buttons" },
  { slug: "mango-quilted-liner-jacket", name: "Mango Diamond Quilted Liner Jacket", brand: "Mango", usd: 99.99, image: "/images/cargo-jacket.jpg", colors: ["Olive", "Beige"], sizes: ["S", "M", "L"], summary: "Lightweight onion-quilted transitional jacket with snap placket.", material: "Recycled Polyamide Ripstop", specKey: "Weight", specVal: "Ultralight transitional fill" },
  { slug: "nike-sportswear-windrunner-jacket", name: "Nike Sportswear Windrunner Jacket", brand: "Nike", usd: 110, image: "/images/bomber-jacket.jpg", colors: ["Black", "White"], sizes: ["S", "M", "L", "XL"], summary: "Heritage 26-degree chevron windbreaker with breathable mesh lining.", material: "100% Crinkle Woven Nylon", specKey: "Vents", specVal: "Back yoke ventilation" },
  { slug: "adidas-tiro-track-jacket", name: "Adidas Originals Firebird Track Jacket", brand: "Adidas", usd: 80, image: "/images/bomber-jacket.jpg", colors: ["Black", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Classic tricot track jacket with stand collar and signature 3-Stripes.", material: "100% Recycled Polyester Tricot", specKey: "Fit", specVal: "Relaxed athletic cut" },
  { slug: "jcrew-field-mechanic-jacket", name: "J.Crew Garment-Dyed Field Jacket", brand: "J.Crew", usd: 198, image: "/images/cargo-jacket.jpg", colors: ["Olive", "Camel"], sizes: ["S", "M", "L", "XL"], summary: "Washed cotton canvas field jacket with hidden hood and utility pockets.", material: "Heavyweight Cotton Canvas", specKey: "Hardware", specVal: "Antique brass zip & snaps" },
  { slug: "massimo-dutti-nappa-leather-jacket", name: "Massimo Dutti Nappa Leather Jacket", brand: "Massimo Dutti", usd: 399, image: "/images/black-overcoat.jpg", colors: ["Black", "Brown"], sizes: ["S", "M", "L"], summary: "Supple lambskin nappa leather minimalist zip jacket with satin lining.", material: "100% Lambskin Nappa Leather", specKey: "Collar", specVal: "Snap-tab mandarin collar" },
  { slug: "ralph-lauren-bayport-windbreaker", name: "Polo Ralph Lauren Cotton Windbreaker", brand: "Ralph Lauren", usd: 198, image: "/images/camel-overshirt.jpg", colors: ["Navy", "Beige"], sizes: ["S", "M", "L", "XL"], summary: "Garment-washed poplin windbreaker with buttoned throat tab.", material: "100% Combed Cotton Poplin", specKey: "Detail", specVal: "Signature embroidered pony" },
  { slug: "lululemon-sojourn-stretch-jacket", name: "Lululemon Sojourn Warpstreme Jacket", brand: "Lululemon", usd: 148, image: "/images/bomber-jacket.jpg", colors: ["Black", "Charcoal"], sizes: ["S", "M", "L", "XL"], summary: "Four-way stretch travel jacket with hidden zippered passport pockets.", material: "Warpstreme Technical Twill", specKey: "Feature", specVal: "Wrinkle-resistant travel build" },
];

const HOODIES: CompactProductSpec[] = [
  { slug: "uniqlo-sweat-pullover-hoodie", name: "Uniqlo Sweat Pullover Hoodie", brand: "Uniqlo", usd: 49.9, compareUsd: 60, image: "/images/charcoal-hoodie.jpg", colors: ["Charcoal", "Camel"], sizes: ["S", "M", "L", "XL"], featured: true, summary: "LifeWear heavyweight cotton fleece pullover hoodie with structured double-layer hood.", material: "100% Cotton French Terry", specKey: "Hood", specVal: "Double-lined structured hood" },
  { slug: "nike-club-fleece-pullover-hoodie", name: "Nike Sportswear Club Fleece Hoodie", brand: "Nike", usd: 65, image: "/images/charcoal-hoodie.jpg", colors: ["Charcoal", "Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Soft brushed-back fleece pullover hoodie with ribbed hem and cuffs.", material: "80% Cotton, 20% Polyester Fleece", specKey: "Interior", specVal: "Brushed soft-touch fleece" },
  { slug: "nike-tech-fleece-full-zip-hoodie", name: "Nike Tech Fleece Full-Zip Hoodie", brand: "Nike", usd: 130, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Smooth double-sided spacer fleece hoodie with bonded sleeve pocket.", material: "Tech Fleece Cotton Blend", specKey: "Pocket", specVal: "Signature taped zip sleeve pocket" },
  { slug: "champion-reverse-weave-hoodie", name: "Champion Reverse Weave Hoodie", brand: "Champion", usd: 70, image: "/images/charcoal-hoodie.jpg", colors: ["Grey", "Black", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Iconic 12oz cross-grain cut fleece hoodie engineered to resist vertical shrinkage.", material: "12oz Heavyweight Cotton Fleece", specKey: "Construction", specVal: "Ribbed side gusset panels" },
  { slug: "carhartt-rain-defender-hoodie", name: "Carhartt Rain Defender Paxton Hoodie", brand: "Carhartt", usd: 69.99, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Charcoal", "Brown"], sizes: ["S", "M", "L", "XL"], summary: "13-ounce heavyweight work hoodie with durable water-repellent finish.", material: "13oz Cotton-Poly Fleece (DWR)", specKey: "Finish", specVal: "Rain Defender water-repellent" },
  { slug: "everlane-felted-merino-hoodie", name: "Everlane Felted Merino Hoodie", brand: "Everlane", usd: 138, image: "/images/cream-polo.jpg", colors: ["Camel", "Charcoal"], sizes: ["S", "M", "L", "XL"], summary: "Elevated knit hoodie crafted from warm, non-itch boiled merino wool.", material: "100% Extra-Fine Merino Wool", specKey: "Gauge", specVal: "Midweight felted knit" },
  { slug: "reigning-champ-midweight-hoodie", name: "Reigning Champ Midweight Terry Hoodie", brand: "Reigning Champ", usd: 165, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Handcrafted Canadian 100% cotton French terry hoodie with flatlock seams.", material: "400gsm Midweight French Terry", specKey: "Seams", specVal: "Reinforced flatlock stitching" },
  { slug: "adidas-essentials-fleece-hoodie", name: "Adidas Essentials French Terry Hoodie", brand: "Adidas", usd: 60, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Everyday athletic pullover hoodie made with Better Cotton and recycled poly.", material: "70% Cotton, 30% Recycled Poly", specKey: "Fit", specVal: "Regular athletic fit" },
  { slug: "patagonia-uprisal-hoody", name: "Patagonia P-6 Logo Uprisal Hoody", brand: "Patagonia", usd: 89, image: "/images/charcoal-hoodie.jpg", colors: ["Grey", "Black", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "100% recycled knit fleece hoodie made from scrap fabric and bottles.", material: "100% Recycled Fleece Blend", specKey: "Certification", specVal: "Fair Trade Certified sewn" },
  { slug: "alo-yoga-accolade-hoodie", name: "Alo Yoga Accolade French Terry Hoodie", brand: "Alo Yoga", usd: 128, image: "/images/cream-polo.jpg", colors: ["Beige", "Black"], sizes: ["S", "M", "L"], summary: "Oversized studio-to-street French terry pullover with chrome logo.", material: "65% Cotton, 35% Polyester", specKey: "Silhouette", specVal: "Dropped-shoulder boxy cut" },
  { slug: "lululemon-steady-state-hoodie", name: "Lululemon Steady State Pullover Hoodie", brand: "Lululemon", usd: 128, image: "/images/charcoal-hoodie.jpg", colors: ["Charcoal", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Naturally breathable cotton-blend fleece with relaxed drape.", material: "70% Cotton, 30% Recycled Poly", specKey: "Pocket", specVal: "Hidden phone sleeve in pouch" },
  { slug: "cos-heavyweight-boxy-hoodie", name: "COS Heavyweight Organic Cotton Hoodie", brand: "COS", usd: 115, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Beige"], sizes: ["S", "M", "L"], summary: "Clean no-drawstring architectural hoodie in 480gsm organic loopback cotton.", material: "480gsm Organic Cotton", specKey: "Design", specVal: "Clean drawcord-free neckline" },
  { slug: "gap-vintage-soft-hoodie", name: "Gap VintageSoft Pullover Hoodie", brand: "Gap", usd: 59.95, image: "/images/charcoal-hoodie.jpg", colors: ["Grey", "Navy", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Garment-washed plush fleece hoodie for broken-in softness from day one.", material: "77% Cotton, 23% Polyester", specKey: "Wash", specVal: "Enzyme-washed soft handfeel" },
  { slug: "ralph-lauren-double-knit-hoodie", name: "Polo Ralph Lauren Double-Knit Hoodie", brand: "Ralph Lauren", usd: 148, image: "/images/cream-polo.jpg", colors: ["Navy", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Smooth cotton-blend double-knit pullover hoodie with metal aglets.", material: "66% Cotton, 34% Polyester", specKey: "Finish", specVal: "Smooth interlock exterior" },
  { slug: "calvin-klein-monogram-hoodie", name: "Calvin Klein Organic Cotton Hoodie", brand: "Calvin Klein", usd: 89.5, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "White"], sizes: ["S", "M", "L", "XL"], summary: "Clean monochrome pullover hoodie in transitional cotton terry.", material: "100% Transitional Organic Cotton", specKey: "Branding", specVal: "Tonal chest monogram" },
  { slug: "abercrombie-essential-popover-hoodie", name: "Abercrombie Essential Popover Hoodie", brand: "Abercrombie & Fitch", usd: 70, image: "/images/charcoal-hoodie.jpg", colors: ["Charcoal", "Camel", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Soft 370gsm fleece pullover with relaxed drop-shoulder proportions.", material: "70% Cotton, 30% Polyester", specKey: "Weight", specVal: "370gsm brushed fleece" },
  { slug: "under-armour-rival-fleece-hoodie", name: "Under Armour Rival Fleece Hoodie", brand: "Under Armour", usd: 55, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Ultra-soft midweight cotton-blend training hoodie with brushed interior.", material: "80% Cotton, 20% Polyester", specKey: "Warmth", specVal: "Brushed thermal interior" },
  { slug: "puma-essentials-big-logo-hoodie", name: "Puma Essentials Fleece Hoodie", brand: "Puma", usd: 50, image: "/images/charcoal-hoodie.jpg", colors: ["Black", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Classic jersey-lined hood pullover for everyday comfort.", material: "66% Cotton, 34% Polyester", specKey: "Lining", specVal: "100% Cotton jersey hood lining" },
  { slug: "tommy-hilfiger-relaxed-fleece-hoodie", name: "Tommy Hilfiger Relaxed Fleece Hoodie", brand: "Tommy Hilfiger", usd: 89.5, image: "/images/charcoal-hoodie.jpg", colors: ["Navy", "Grey"], sizes: ["S", "M", "L", "XL"], summary: "Preppy relaxed fleece pullover with embroidered flag detail.", material: "80% Organic Cotton, 20% Poly", specKey: "Fit", specVal: "Relaxed modern cut" },
  { slug: "vuori-coronado-full-zip-hoodie", name: "Vuori Coronado Zip Hoodie", brand: "Vuori", usd: 138, image: "/images/charcoal-hoodie.jpg", colors: ["Charcoal", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Four-way stretch DreamKnit performance zip hoodie with anti-odor finish.", material: "89% Recycled Poly, 11% Elastane", specKey: "Fabric Tech", specVal: "DreamKnit 4-way stretch" },
];

const CLOTHING: CompactProductSpec[] = [
  { slug: "everlane-dream-blazer", name: "Everlane The Dream Blazer", brand: "Everlane", usd: 168, gender: "women", image: "/images/solene-blazer.jpg", extraImages: ["/images/hero-camel-coat.jpg"], colors: ["Beige", "Camel", "Grey", "Black"], sizes: ["S", "M", "L", "XL"], outOfStockSizes: ["XL"], featured: true, summary: "Tailored from a double-knit cotton-modal blend that feels as soft as a sweatshirt while holding structured blazer lines.", material: "58% Organic Cotton, 38% Modal, 4% Elastane", specKey: "Fit", specVal: "Relaxed tailored drape" },
  { slug: "uniqlo-water-resistant-trench-coat", name: "Uniqlo Water-Resistant Trench Coat", brand: "Uniqlo", usd: 129.9, gender: "women", image: "/images/hero-camel-coat.jpg", colors: ["Camel", "Black"], sizes: ["S", "M", "L"], summary: "Classic double-breasted trench coat with water-repellent finish and waist belt.", material: "65% Cotton, 35% Polyester Twill", specKey: "Silhouette", specVal: "Longline belted trench" },
  { slug: "theory-clinton-wool-blazer", name: "Theory Clinton Good Wool Blazer", brand: "Theory", usd: 595, gender: "men", image: "/images/solene-blazer.jpg", colors: ["Charcoal", "Navy", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Precision-tailored two-button blazer crafted from traceable Australian merino wool.", material: "96% Virgin Wool, 4% Elastane", specKey: "Origin", specVal: "Traceable Good Wool" },
  { slug: "cos-double-faced-wool-overcoat", name: "COS Double-Faced Wool Overcoat", brand: "COS", usd: 350, gender: "women", image: "/images/black-overcoat.jpg", colors: ["Black", "Camel"], sizes: ["S", "M", "L"], summary: "Hand-finished double-faced wool overcoat with wide notched lapels.", material: "80% RWS Wool, 20% Recycled Polyamide", specKey: "Construction", specVal: "Unlined double-faced weave" },
  { slug: "jcrew-juliette-collarless-sweater-blazer", name: "J.Crew Juliette Collarless Blazer", brand: "J.Crew", usd: 168, gender: "women", image: "/images/solene-blazer.jpg", colors: ["Beige", "Black", "Camel"], sizes: ["S", "M", "L"], summary: "Relaxed open-front sweater-blazer in polished cotton-merino knit.", material: "35% Cotton, 35% Poly, 30% Merino", specKey: "Style", specVal: "Collarless open-front cardigan" },
  { slug: "uniqlo-extra-fine-merino-crewneck", name: "Uniqlo Extra Fine Merino Sweater", brand: "Uniqlo", usd: 49.9, gender: "unisex", image: "/images/cream-polo.jpg", colors: ["Beige", "Black", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "19.5-micron 100% merino wool fine-gauge crewneck knitwear.", material: "100% Extra-Fine Merino Wool", specKey: "Care", specVal: "Machine washable wool" },
  { slug: "everlane-cashmere-crewneck-sweater", name: "Everlane Grade-A Cashmere Crew", brand: "Everlane", usd: 148, gender: "women", image: "/images/cream-polo.jpg", colors: ["Beige", "Camel", "Black"], sizes: ["S", "M", "L"], summary: "Luxe recycled and Grade-A Mongolian cashmere crewneck sweater.", material: "100% Grade-A Cashmere", specKey: "Ply", specVal: "2-ply soft brushed knit" },
  { slug: "mango-double-breasted-wool-coat", name: "Mango Double-Breasted Wool Coat", brand: "Mango", usd: 229.99, gender: "women", image: "/images/hero-camel-coat.jpg", colors: ["Camel", "Black"], sizes: ["S", "M", "L"], summary: "Structured long wool-blend overcoat with horn-style buttons.", material: "75% Virgin Wool, 25% Polyamide", specKey: "Lapels", specVal: "Notched wide lapels" },
  { slug: "zara-linen-blend-tailored-blazer", name: "Zara Linen-Blend Tailored Blazer", brand: "Zara", usd: 119, gender: "women", image: "/images/solene-blazer.jpg", colors: ["Beige", "White"], sizes: ["S", "M", "L"], summary: "Breathable single-breasted summer blazer with structured shoulders.", material: "55% Linen, 45% Viscose", specKey: "Closure", specVal: "Single tortoiseshell button" },
  { slug: "massimo-dutti-wool-cashmere-overcoat", name: "Massimo Dutti Wool Cashmere Coat", brand: "Massimo Dutti", usd: 399, gender: "men", image: "/images/black-overcoat.jpg", colors: ["Black", "Camel"], sizes: ["S", "M", "L", "XL"], summary: "Italian-tailored wool and cashmere overcoat for sharp formal layering.", material: "90% Wool, 10% Cashmere", specKey: "Vent", specVal: "Single back vent" },
  { slug: "ralph-lauren-cable-knit-cotton-sweater", name: "Polo Ralph Lauren Cable-Knit Sweater", brand: "Ralph Lauren", usd: 168, gender: "unisex", image: "/images/cream-polo.jpg", colors: ["Beige", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Signature combed-cotton fisherman cable-knit crewneck sweater.", material: "100% Combed Cotton", specKey: "Knit", specVal: "Heritage cable stitch" },
  { slug: "banana-republic-italian-wool-blazer", name: "Banana Republic Italian Wool Blazer", brand: "Banana Republic", usd: 280, gender: "men", image: "/images/solene-blazer.jpg", colors: ["Charcoal", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Half-canvas tailored blazer woven in Italy by Tollegno 1900.", material: "100% Italian Virgin Wool", specKey: "Mill", specVal: "Tollegno 1900 Italy" },
  { slug: "cos-merino-knit-polo-shirt", name: "COS Fine-Knit Merino Polo", brand: "COS", usd: 115, gender: "men", image: "/images/cream-polo.jpg", colors: ["Beige", "Black"], sizes: ["S", "M", "L", "XL"], summary: "Open-collar knitted polo shirt in breathable fine-gauge merino.", material: "100% Merino Wool", specKey: "Collar", specVal: "Open resort knit collar" },
  { slug: "everlane-boxy-oxford-shirt", name: "Everlane Relaxed Organic Oxford Shirt", brand: "Everlane", usd: 88, gender: "unisex", image: "/images/cream-polo.jpg", colors: ["White", "Beige", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Crisp garment-washed organic cotton Oxford button-down.", material: "100% Organic Cotton Oxford", specKey: "Weave", specVal: "Washed heavy oxford" },
  { slug: "uniqlo-airism-cotton-oversized-tee", name: "Uniqlo U AIRism Oversized T-Shirt", brand: "Uniqlo", usd: 19.9, gender: "unisex", image: "/images/cream-polo.jpg", colors: ["White", "Black", "Beige"], sizes: ["S", "M", "L", "XL"], summary: "Smooth AIRism inner face with heavyweight cotton jersey exterior.", material: "53% Cotton, 47% AIRism Poly", specKey: "Fit", specVal: "Dropped shoulder boxy fit" },
  { slug: "jcrew-ludlow-linen-suit-blazer", name: "J.Crew Ludlow Irish Linen Blazer", brand: "J.Crew", usd: 348, gender: "men", image: "/images/solene-blazer.jpg", colors: ["Beige", "Navy"], sizes: ["S", "M", "L", "XL"], summary: "Unstructured warm-weather blazer woven from Baird McNutt Irish linen.", material: "100% Baird McNutt Irish Linen", specKey: "Lining", specVal: "Butterfly-lined back" },
  { slug: "theory-etiennette-tailored-blazer", name: "Theory Etiennette Single-Button Blazer", brand: "Theory", usd: 495, gender: "women", image: "/images/solene-blazer.jpg", colors: ["Black", "Beige"], sizes: ["S", "M", "L"], summary: "Peaked-lapel tailored blazer with cutaway front and sleek silhouette.", material: "96% Virgin Wool, 4% Elastane", specKey: "Lapels", specVal: "Sharp peak lapels" },
  { slug: "aritzia-babaton-slouch-coat", name: "Babaton The Slouch Wool Coat", brand: "Aritzia", usd: 350, gender: "women", image: "/images/hero-camel-coat.jpg", colors: ["Camel", "Black"], sizes: ["S", "M", "L"], summary: "Relaxed tailored Italian virgin wool coat rated to -20°C.", material: "100% Italian Virgin Wool", specKey: "Warmth", specVal: "Interlined for -20°C" },
  { slug: "club-monaco-textured-knit-cardigan", name: "Club Monaco Bouclé Knit Cardigan", brand: "Club Monaco", usd: 179.5, gender: "women", image: "/images/cream-polo.jpg", colors: ["Beige", "Camel"], sizes: ["S", "M", "L"], summary: "Textured cotton-alpaca cardigan with horn buttons.", material: "60% Cotton, 40% Alpaca Blend", specKey: "Texture", specVal: "Soft brushed bouclé" },
  { slug: "allsaints-brace-merino-turtleneck", name: "AllSaints Merino Rollneck Sweater", brand: "AllSaints", usd: 189, gender: "men", image: "/images/black-overcoat.jpg", colors: ["Black", "Charcoal"], sizes: ["S", "M", "L", "XL"], summary: "Slim-fitting fine-ribbed merino turtleneck ideal under overcoats.", material: "100% Extrafine Merino Wool", specKey: "Neckline", specVal: "Fold-over rib rollneck" },
];

const SMARTPHONES: CompactProductSpec[] = [
  { slug: "apple-iphone-16-pro", name: "Apple iPhone 16 Pro", brand: "Apple", usd: 999, image: "/images/iphone-16-pro.jpg", colors: ["Natural Titanium", "Black Titanium", "White Titanium"], sizes: ["128GB", "256GB", "512GB"], featured: true, summary: "Grade 5 Titanium flagship with A18 Pro chip, 6.3-inch 120Hz OLED, and 5x telephoto.", material: "Grade 5 Titanium & Ceramic Shield", specKey: "Chipset", specVal: "Apple A18 Pro (3nm)" },
  { slug: "apple-iphone-16-pro-max", name: "Apple iPhone 16 Pro Max", brand: "Apple", usd: 1199, image: "/images/iphone-16-pro.jpg", colors: ["Natural Titanium", "Black Titanium"], sizes: ["256GB", "512GB", "1TB"], summary: "6.9-inch Super Retina XDR OLED flagship with longest iPhone battery life.", material: "Grade 5 Titanium & Ceramic Shield", specKey: "Display", specVal: "6.9-inch 120Hz ProMotion OLED" },
  { slug: "apple-iphone-16", name: "Apple iPhone 16", brand: "Apple", usd: 799, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White"], sizes: ["128GB", "256GB", "512GB"], summary: "A18 chip, Camera Control button, and 48MP Fusion camera in aerospace aluminum.", material: "Aerospace-Grade Aluminum", specKey: "Chipset", specVal: "Apple A18 (3nm)" },
  { slug: "apple-iphone-15", name: "Apple iPhone 15", brand: "Apple", usd: 699, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White"], sizes: ["128GB", "256GB"], summary: "Dynamic Island, 48MP main camera, and USB-C charging in color-infused glass.", material: "Aluminum & Color-Infused Glass", specKey: "Port", specVal: "USB-C" },
  { slug: "samsung-galaxy-s24-ultra", name: "Samsung Galaxy S24 Ultra", brand: "Samsung", usd: 1299, image: "/images/galaxy-s24-ultra.jpg", colors: ["Titanium Gray", "Titanium Black"], sizes: ["256GB", "512GB", "1TB"], summary: "6.8-inch QHD+ AMOLED flagship with 200MP quad camera, Titanium frame, and S Pen.", material: "Titanium & Gorilla Armor", specKey: "Camera", specVal: "200MP Quad + Built-in S Pen" },
  { slug: "samsung-galaxy-s24-plus", name: "Samsung Galaxy S24+", brand: "Samsung", usd: 999.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Titanium Black", "Titanium Gray"], sizes: ["256GB", "512GB"], summary: "6.7-inch QHD+ 120Hz Dynamic AMOLED 2X with 12GB RAM and 4,900mAh battery.", material: "Armor Aluminum & Gorilla Glass Victus 2", specKey: "Display", specVal: "6.7-inch QHD+ 120Hz" },
  { slug: "samsung-galaxy-s24", name: "Samsung Galaxy S24", brand: "Samsung", usd: 799.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Black", "Grey"], sizes: ["128GB", "256GB"], summary: "Compact 6.2-inch 120Hz AMOLED flagship with Galaxy AI and triple camera.", material: "Armor Aluminum Frame", specKey: "Display", specVal: "6.2-inch FHD+ 120Hz" },
  { slug: "samsung-galaxy-z-fold6", name: "Samsung Galaxy Z Fold6", brand: "Samsung", usd: 1899.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Silver", "Black"], sizes: ["256GB", "512GB"], summary: "7.6-inch foldable Dynamic AMOLED workstation with Snapdragon 8 Gen 3.", material: "Enhanced Armor Aluminum", specKey: "Form Factor", specVal: "7.6-inch Dual-Screen Foldable" },
  { slug: "samsung-galaxy-z-flip6", name: "Samsung Galaxy Z Flip6", brand: "Samsung", usd: 1099.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Silver", "Black"], sizes: ["256GB", "512GB"], summary: "Pocketable clamshell foldable with 50MP main camera and FlexWindow.", material: "Armor Aluminum & Victus 2", specKey: "Battery", specVal: "4,000mAh Dual Battery" },
  { slug: "samsung-galaxy-a55-5g", name: "Samsung Galaxy A55 5G", brand: "Samsung", usd: 449, image: "/images/galaxy-s24-ultra.jpg", colors: ["Black", "Navy"], sizes: ["128GB", "256GB"], summary: "6.6-inch 120Hz Super AMOLED mid-range with metal frame and 5,000mAh battery.", material: "Brushed Metal Frame & Gorilla Glass", specKey: "Durability", specVal: "IP67 Water & Dust Resistant" },
  { slug: "google-pixel-9-pro", name: "Google Pixel 9 Pro", brand: "Google", usd: 999, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White", "Grey"], sizes: ["128GB", "256GB", "512GB"], summary: "6.3-inch Super Actua 120Hz LTPO OLED with Tensor G4 and 48MP 5x telephoto.", material: "Polished Aluminum & Victus 2", specKey: "Chipset", specVal: "Google Tensor G4, 16GB RAM" },
  { slug: "google-pixel-9-pro-xl", name: "Google Pixel 9 Pro XL", brand: "Google", usd: 1099, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White"], sizes: ["128GB", "256GB", "512GB"], summary: "6.8-inch Super Actua display with 45W fast charging and Gemini Nano.", material: "Aluminum & Matte Back Glass", specKey: "Display", specVal: "6.8-inch 3,000 nits LTPO OLED" },
  { slug: "google-pixel-9", name: "Google Pixel 9", brand: "Google", usd: 799, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White"], sizes: ["128GB", "256GB"], summary: "7 years of OS updates, Tensor G4, and 50MP + 48MP dual camera.", material: "Satin Metal Frame", specKey: "Updates", specVal: "7 Years OS & Security" },
  { slug: "google-pixel-8a", name: "Google Pixel 8a", brand: "Google", usd: 499, image: "/images/iphone-16-pro.jpg", colors: ["Black", "White"], sizes: ["128GB", "256GB"], summary: "6.1-inch 120Hz Actua OLED value flagship with Tensor G3 and 64MP camera.", material: "Matte Composite & Aluminum", specKey: "Camera", specVal: "64MP OIS + Magic Editor" },
  { slug: "oneplus-12-5g", name: "OnePlus 12 5G", brand: "OnePlus", usd: 799.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Black", "Olive"], sizes: ["256GB", "512GB"], summary: "Snapdragon 8 Gen 3, Hasselblad 4th-gen camera, and 5,400mAh 80W SuperVOOC.", material: "Aluminum & Gorilla Glass Victus 2", specKey: "Charging", specVal: "80W Wired + 50W Wireless" },
  { slug: "oneplus-12r-5g", name: "OnePlus 12R 5G", brand: "OnePlus", usd: 499.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Grey", "Navy"], sizes: ["128GB", "256GB"], summary: "120Hz LTPO4 ProXDR display with massive 5,500mAh battery.", material: "Aluminum Alloy Frame", specKey: "Battery", specVal: "5,500mAh + 80W Fast Charge" },
  { slug: "xiaomi-14-ultra", name: "Xiaomi 14 Ultra", brand: "Xiaomi", usd: 1199, image: "/images/galaxy-s24-ultra.jpg", colors: ["Black", "White"], sizes: ["512GB"], summary: "Leica Summilux 1-inch quad camera system with Snapdragon 8 Gen 3.", material: "Vegan Leather & Aluminum", specKey: "Optics", specVal: "Leica Quad 50MP 1-inch Sensor" },
  { slug: "nothing-phone-2", name: "Nothing Phone (2)", brand: "Nothing", usd: 599, image: "/images/iphone-16-pro.jpg", colors: ["Grey", "White"], sizes: ["256GB", "512GB"], summary: "Iconic transparent Glyph Interface with 6.7-inch LTPO OLED and Nothing OS.", material: "100% Recycled Aluminum", specKey: "Interface", specVal: "LED Glyph Interface" },
  { slug: "sony-xperia-1-vi", name: "Sony Xperia 1 VI", brand: "Sony", usd: 1399, image: "/images/galaxy-s24-ultra.jpg", colors: ["Black", "Silver"], sizes: ["256GB", "512GB"], summary: "Continuous optical telephoto zoom (85-170mm) with 3.5mm jack and microSD.", material: "Textured Glass & Aluminum", specKey: "Zoom", specVal: "True Optical 3.5x–7.1x Telephoto" },
  { slug: "motorola-razr-plus-2024", name: "Motorola Razr+ (2024)", brand: "Motorola", usd: 999.99, image: "/images/galaxy-s24-ultra.jpg", colors: ["Navy", "Black"], sizes: ["256GB"], summary: "4.0-inch edge-to-edge external pOLED cover display with 165Hz main screen.", material: "Vegan Leather & 6000 Aluminum", specKey: "Cover Screen", specVal: "4.0-inch 165Hz pOLED" },
];

const ELECTRONICS: CompactProductSpec[] = [
  { slug: "apple-macbook-air-13-m3", name: "Apple MacBook Air 13-inch (M3)", brand: "Apple", usd: 999, image: "/images/macbook-air-m3.jpg", colors: ["Midnight", "Space Gray", "Starlight"], sizes: ["256GB SSD", "512GB SSD"], featured: true, summary: "Ultra-thin 13.6-inch Liquid Retina laptop with Apple M3 chip and 16GB unified RAM.", material: "100% Recycled Aluminum", specKey: "Memory", specVal: "16GB Unified RAM, 18hr Battery" },
  { slug: "apple-macbook-air-15-m3", name: "Apple MacBook Air 15-inch (M3)", brand: "Apple", usd: 1299, image: "/images/macbook-air-m3.jpg", colors: ["Midnight", "Silver"], sizes: ["256GB SSD", "512GB SSD"], summary: "Expansive 15.3-inch Liquid Retina display with six-speaker spatial audio.", material: "100% Recycled Aluminum", specKey: "Display", specVal: "15.3-inch Liquid Retina" },
  { slug: "apple-macbook-pro-14-m4", name: "Apple MacBook Pro 14-inch (M4)", brand: "Apple", usd: 1599, image: "/images/macbook-air-m3.jpg", colors: ["Black", "Silver"], sizes: ["512GB SSD", "1TB SSD"], summary: "Liquid Retina XDR 120Hz ProMotion workstation with Apple M4 and 24hr battery.", material: "Anodized Aluminum", specKey: "Display", specVal: "14.2-inch 1600-nit XDR 120Hz" },
  { slug: "apple-ipad-pro-11-m4", name: "Apple iPad Pro 11-inch (M4)", brand: "Apple", usd: 999, image: "/images/macbook-air-m3.jpg", colors: ["Black", "Silver"], sizes: ["256GB", "512GB"], summary: "5.3mm thin Tandem OLED Ultra Retina XDR tablet powered by M4.", material: "Recycled Aluminum", specKey: "Display", specVal: "Tandem OLED Ultra Retina XDR" },
  { slug: "apple-ipad-air-11-m2", name: "Apple iPad Air 11-inch (M2)", brand: "Apple", usd: 599, image: "/images/macbook-air-m3.jpg", colors: ["Space Gray", "Starlight"], sizes: ["128GB", "256GB"], summary: "M2-powered Liquid Retina tablet supporting Apple Pencil Pro.", material: "Recycled Aluminum", specKey: "Chipset", specVal: "Apple M2, Landscape 12MP Cam" },
  { slug: "dell-xps-13-9345", name: "Dell XPS 13 (Snapdragon X Elite)", brand: "Dell", usd: 1299, image: "/images/macbook-air-m3.jpg", colors: ["Silver", "Charcoal"], sizes: ["512GB SSD", "1TB SSD"], summary: "CNC-machined aluminum ultrabook with InfinityEdge display and 27hr battery.", material: "CNC Machined Aluminum & Glass", specKey: "Processor", specVal: "Snapdragon X Elite 12-core" },
  { slug: "lenovo-thinkpad-x1-carbon-g12", name: "Lenovo ThinkPad X1 Carbon Gen 12", brand: "Lenovo", usd: 1549, image: "/images/macbook-air-m3.jpg", colors: ["Black"], sizes: ["512GB SSD", "1TB SSD"], summary: "1.09 kg carbon-fiber business flagship with Intel Core Ultra 7 and OLED option.", material: "Carbon Fiber & Magnesium Alloy", specKey: "Weight", specVal: "1.09 kg MIL-STD-810H" },
  { slug: "asus-rog-zephyrus-g14-2024", name: "ASUS ROG Zephyrus G14 OLED", brand: "ASUS", usd: 1599, image: "/images/macbook-air-m3.jpg", colors: ["Gray", "White"], sizes: ["1TB SSD"], summary: "14-inch 3K 120Hz Nebula OLED creator/gaming laptop with RTX 4060.", material: "CNC Milled Aluminum", specKey: "Graphics", specVal: "NVIDIA GeForce RTX 4060" },
  { slug: "hp-spectre-x360-14", name: "HP Spectre x360 14 2-in-1", brand: "HP", usd: 1499, image: "/images/macbook-air-m3.jpg", colors: ["Black", "Silver"], sizes: ["512GB SSD", "1TB SSD"], summary: "2.8K 120Hz OLED convertible laptop with 9MP AI webcam and stylus.", material: "CNC Recycled Aluminum", specKey: "Form Factor", specVal: "360° 2-in-1 OLED Touchscreen" },
  { slug: "microsoft-surface-laptop-7", name: "Microsoft Surface Laptop 7 (13.8\")", brand: "Microsoft", usd: 999.99, image: "/images/macbook-air-m3.jpg", colors: ["Black", "Silver"], sizes: ["256GB SSD", "512GB SSD"], summary: "Copilot+ PC with 120Hz PixelSense Flow touch display and 20hr battery.", material: "Anodized Aluminum", specKey: "Processor", specVal: "Snapdragon X Plus / Elite" },
  { slug: "samsung-galaxy-tab-s9", name: "Samsung Galaxy Tab S9", brand: "Samsung", usd: 799.99, image: "/images/macbook-air-m3.jpg", colors: ["Charcoal", "Beige"], sizes: ["128GB", "256GB"], summary: "11-inch Dynamic AMOLED 2X IP68 waterproof tablet with S Pen included.", material: "Armor Aluminum", specKey: "Rating", specVal: "IP68 Water & Dust Resistant" },
  { slug: "apple-mac-mini-m4", name: "Apple Mac mini (M4, 16GB)", brand: "Apple", usd: 599, image: "/images/macbook-air-m3.jpg", colors: ["Silver"], sizes: ["256GB SSD", "512GB SSD"], summary: "5x5-inch desktop powerhouse with M4 chip, 16GB RAM, and Thunderbolt 4.", material: "100% Recycled Aluminum", specKey: "Footprint", specVal: "5 x 5 x 2 inches" },
  { slug: "asus-zenbook-14-oled", name: "ASUS Zenbook 14 OLED", brand: "ASUS", usd: 1099, image: "/images/macbook-air-m3.jpg", colors: ["Navy", "Silver"], sizes: ["512GB SSD", "1TB SSD"], summary: "1.2 kg ultraportable with 3K 120Hz Lumina OLED and 75Wh battery.", material: "All-Metal Ultralight Chassis", specKey: "Battery", specVal: "75Wh up to 15 hours" },
  { slug: "nintendo-switch-oled", name: "Nintendo Switch OLED Model", brand: "Nintendo", usd: 349.99, image: "/images/macbook-air-m3.jpg", colors: ["White", "Black"], sizes: ["64GB"], summary: "7-inch vibrant OLED handheld & docked hybrid console with wide adjustable stand.", material: "Polycarbonate & Magnesium", specKey: "Screen", specVal: "7-inch 720p OLED" },
  { slug: "valve-steam-deck-oled", name: "Valve Steam Deck OLED (512GB)", brand: "Valve", usd: 549, image: "/images/macbook-air-m3.jpg", colors: ["Black"], sizes: ["512GB NVMe", "1TB NVMe"], summary: "7.4-inch 90Hz HDR OLED portable PC gaming handheld with 50Wh battery.", material: "Reinforced Composite", specKey: "Display", specVal: "7.4-inch 90Hz HDR OLED" },
  { slug: "amazon-kindle-paperwhite-2024", name: "Amazon Kindle Paperwhite (16GB)", brand: "Amazon", usd: 159.99, image: "/images/macbook-air-m3.jpg", colors: ["Black"], sizes: ["16GB"], summary: "7-inch glare-free 300 ppi e-reader with adjustable warm light and 12-week battery.", material: "Recycled Magnesium & Plastic", specKey: "Waterproof", specVal: "IPX8 + USB-C" },
  { slug: "lg-gram-16-ultralight", name: "LG gram 16 Ultralight Laptop", brand: "LG", usd: 1399, image: "/images/macbook-air-m3.jpg", colors: ["Black", "White"], sizes: ["512GB SSD", "1TB SSD"], summary: "16-inch WQXGA display weighing just 1.19 kg with 80Wh battery.", material: "Magnesium Alloy", specKey: "Weight", specVal: "1.19 kg (16-inch screen)" },
  { slug: "sony-playstation-5-slim", name: "Sony PlayStation 5 Slim (Disc)", brand: "Sony", usd: 499.99, image: "/images/macbook-air-m3.jpg", colors: ["White"], sizes: ["1TB SSD"], summary: "4K 120Hz gaming console with ultra-high-speed 1TB NVMe SSD and DualSense.", material: "Matte & Gloss Polymer", specKey: "Storage", specVal: "1TB Custom NVMe SSD" },
  { slug: "dji-mini-4-pro-drone", name: "DJI Mini 4 Pro Drone (RC-N2)", brand: "DJI", usd: 759, image: "/images/macbook-air-m3.jpg", colors: ["Grey"], sizes: ["Standard"], summary: "Under-249g foldable 4K/60fps HDR camera drone with omnidirectional obstacle sensing.", material: "Ultralight Composite", specKey: "Flight Time", specVal: "34 mins, 20km O4 Transmission" },
  { slug: "gopro-hero13-black", name: "GoPro HERO13 Black Action Camera", brand: "GoPro", usd: 399.99, image: "/images/macbook-air-m3.jpg", colors: ["Black"], sizes: ["Standard"], summary: "5.3K60 HyperSmooth 6.0 waterproof action camera with HB-Series lens detection.", material: "Ruggedized Polymer & Alloy", specKey: "Video", specVal: "5.3K60 / 4K120 HDR" },
];

const AUDIO: CompactProductSpec[] = [
  { slug: "sony-wh-1000xm5-headphones", name: "Sony WH-1000XM5 Wireless ANC", brand: "Sony", usd: 399.99, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Silver"], sizes: ["Standard"], featured: true, summary: "Industry-leading 8-mic dual-processor ANC headphones with 30-hour battery and LDAC.", material: "Soft-Fit Synthetic Leather", specKey: "Battery", specVal: "30 hrs ANC (3-min = 3 hrs)" },
  { slug: "apple-airpods-pro-2-usbc", name: "Apple AirPods Pro (2nd Gen, USB-C)", brand: "Apple", usd: 249, image: "/images/airpods-pro-2.jpg", colors: ["White"], sizes: ["USB-C"], summary: "H2 acoustic chip, 2x ANC, Adaptive Audio, and IP54 USB-C MagSafe case.", material: "Acoustic Polymer & Silicone", specKey: "Durability", specVal: "IP54 Earbuds & Case" },
  { slug: "apple-airpods-max-usbc", name: "Apple AirPods Max (USB-C)", brand: "Apple", usd: 549, image: "/images/sony-wh1000xm5.jpg", colors: ["Midnight", "Starlight"], sizes: ["Standard"], summary: "Over-ear studio headphones with anodized aluminum cups, H1 chips, and Spatial Audio.", material: "Anodized Aluminum & Knit Mesh", specKey: "Charging", specVal: "USB-C, 20hr ANC Battery" },
  { slug: "apple-airpods-4-anc", name: "Apple AirPods 4 with ANC", brand: "Apple", usd: 179, image: "/images/airpods-pro-2.jpg", colors: ["White"], sizes: ["USB-C"], summary: "Open-ear wireless earbuds with H2 chip, Active Noise Cancellation, and wireless case.", material: "Acoustic Polymer", specKey: "Chipset", specVal: "Apple H2" },
  { slug: "bose-quietcomfort-ultra-headphones", name: "Bose QuietComfort Ultra Headphones", brand: "Bose", usd: 429, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "White"], sizes: ["Standard"], summary: "CustomTune spatialized Immersive Audio with flagship Bose noise cancellation.", material: "Protein Leather & Aluminum", specKey: "Audio Mode", specVal: "Bose Immersive Spatial Audio" },
  { slug: "bose-quietcomfort-ultra-earbuds", name: "Bose QuietComfort Ultra Earbuds", brand: "Bose", usd: 299, image: "/images/airpods-pro-2.jpg", colors: ["Black", "White"], sizes: ["Standard"], summary: "World-class in-ear noise cancellation with CustomTune sound calibration.", material: "Silicone Stability Bands", specKey: "Rating", specVal: "IPX4 Sweat Resistant" },
  { slug: "sony-wf-1000xm5-earbuds", name: "Sony WF-1000XM5 Earbuds", brand: "Sony", usd: 299.99, image: "/images/airpods-pro-2.jpg", colors: ["Black", "Silver"], sizes: ["Standard"], summary: "Dynamic Driver X Hi-Res wireless earbuds with bone-conduction call clarity.", material: "Polyurethane Foam Tips", specKey: "Codecs", specVal: "LDAC, AAC, SBC" },
  { slug: "sennheiser-momentum-4-wireless", name: "Sennheiser MOMENTUM 4 Wireless", brand: "Sennheiser", usd: 379.95, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "White"], sizes: ["Standard"], summary: "42mm audiophile transducers paired with an unmatched 60-hour ANC battery.", material: "Fabric Headband & Leatherette", specKey: "Battery", specVal: "Up to 60 Hours with ANC" },
  { slug: "beats-studio-pro-wireless", name: "Beats Studio Pro Wireless", brand: "Beats", usd: 349.99, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Sand"], sizes: ["Standard"], summary: "Lossless USB-C DAC audio, Personalized Spatial Audio, and 40-hour battery.", material: "UltraPlush Engineered Leather", specKey: "Compatibility", specVal: "Apple & Android One-Touch" },
  { slug: "sonos-ace-wireless-headphones", name: "Sonos Ace Wireless Headphones", brand: "Sonos", usd: 449, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "White"], sizes: ["Standard"], summary: "Lossless Dolby Atmos spatial headphones with instant Sonos soundbar TV swap.", material: "Stainless Steel & Vegan Leather", specKey: "Home Theater", specVal: "TV Audio Swap with Arc/Beam" },
  { slug: "bowers-wilkins-px7-s2e", name: "Bowers & Wilkins Px7 S2e", brand: "Bowers & Wilkins", usd: 399, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Olive"], sizes: ["Standard"], summary: "24-bit DSP custom 40mm angled drivers tuned for audiophile detail.", material: "Woven Fabric & Memory Foam", specKey: "Audio", specVal: "24-bit DSP + aptX Adaptive" },
  { slug: "jbl-tour-one-m2", name: "JBL Tour One M2 ANC Headphones", brand: "JBL", usd: 299.95, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Beige"], sizes: ["Standard"], summary: "True Adaptive Noise Cancelling with 50-hour battery and Smart Ambient.", material: "Soft Leatherette", specKey: "Battery", specVal: "50 Hours (30h ANC)" },
  { slug: "marshall-major-v-headphones", name: "Marshall Major V Wireless", brand: "Marshall", usd: 149.99, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Brown"], sizes: ["Standard"], summary: "Iconic foldable on-ear rock headphones with 100+ hours of wireless playtime.", material: "Textured Vinyl & Brass", specKey: "Battery", specVal: "100+ Hours + Wireless Charge" },
  { slug: "jabra-elite-10-gen2", name: "Jabra Elite 10 Gen 2 Earbuds", brand: "Jabra", usd: 279.99, image: "/images/airpods-pro-2.jpg", colors: ["Black", "Grey"], sizes: ["Standard"], summary: "Dolby Atmos head tracking earbuds with LE Audio smart charging case.", material: "Semi-Open ComfortGel", specKey: "Durability", specVal: "IP57 Dust & Waterproof" },
  { slug: "samsung-galaxy-buds3-pro", name: "Samsung Galaxy Buds3 Pro", brand: "Samsung", usd: 249.99, image: "/images/airpods-pro-2.jpg", colors: ["Silver", "White"], sizes: ["Standard"], summary: "Dual-amp 2-way planar + dynamic speaker earbuds with Blade Lights.", material: "Matte Polymer", specKey: "Audio", specVal: "24-bit/96kHz Samsung Seamless" },
  { slug: "google-pixel-buds-pro-2", name: "Google Pixel Buds Pro 2", brand: "Google", usd: 229, image: "/images/airpods-pro-2.jpg", colors: ["White", "Black"], sizes: ["Standard"], summary: "Tensor A1 audio chip with Silent Seal 2.0 ANC and twist-to-adjust stabilizer.", material: "Lightweight Polymer", specKey: "Chipset", specVal: "Google Tensor A1" },
  { slug: "anker-soundcore-space-q45", name: "Soundcore Space Q45 ANC", brand: "Soundcore", usd: 149.99, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Navy"], sizes: ["Standard"], summary: "98% noise reduction adaptive ANC with LDAC and 50-hour travel battery.", material: "Aluminum Hinges & Memory Foam", specKey: "Battery", specVal: "50 Hours ANC" },
  { slug: "sonos-era-100-smart-speaker", name: "Sonos Era 100 Smart Speaker", brand: "Sonos", usd: 249, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "White"], sizes: ["Standard"], summary: "Dual-angled tweeters and midwoofer with Wi-Fi 6, Bluetooth, and Trueplay.", material: "Acoustic Polycarbonate Grille", specKey: "Connectivity", specVal: "Wi-Fi 6, AirPlay 2, BT 5.0" },
  { slug: "jbl-charge-5-portable-speaker", name: "JBL Charge 5 Portable Speaker", brand: "JBL", usd: 179.95, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Navy"], sizes: ["Standard"], summary: "IP67 waterproof rugged Bluetooth speaker with built-in 20hr powerbank.", material: "Rugged Fabric & Rubber", specKey: "Battery", specVal: "20 Hours + USB Powerbank" },
  { slug: "bose-soundlink-flex-2nd-gen", name: "Bose SoundLink Flex (2nd Gen)", brand: "Bose", usd: 149, image: "/images/sony-wh1000xm5.jpg", colors: ["Black", "Olive"], sizes: ["Standard"], summary: "IP67 floating outdoor Bluetooth speaker with PositionIQ auto-orientation.", material: "Powder-Coated Steel & Silicone", specKey: "Rating", specVal: "IP67 Waterproof (Floats)" },
];

const ACCESSORIES: CompactProductSpec[] = [
  { slug: "apple-watch-series-10-gps", name: "Apple Watch Series 10 (GPS)", brand: "Apple", usd: 399, image: "/images/apple-watch-s10.jpg", colors: ["Jet Black", "Silver", "Rose Gold"], sizes: ["42mm", "46mm"], summary: "9.7mm thin wide-angle OLED smartwatch with S10 SiP, ECG, and 50m water resistance.", material: "100% Recycled Aluminum", specKey: "Charging", specVal: "80% in ~30 mins, 64GB" },
  { slug: "apple-watch-ultra-2", name: "Apple Watch Ultra 2 (GPS + Cellular)", brand: "Apple", usd: 799, image: "/images/apple-watch-s10.jpg", colors: ["Natural Titanium", "Black Titanium"], sizes: ["49mm"], summary: "49mm aerospace titanium adventure watch with 3,000-nit sapphire display.", material: "Grade 5 Titanium & Sapphire", specKey: "Battery", specVal: "Up to 36 hrs (72h Low Power)" },
  { slug: "samsung-galaxy-watch-7", name: "Samsung Galaxy Watch 7", brand: "Samsung", usd: 299.99, image: "/images/apple-watch-s10.jpg", colors: ["Olive", "Silver"], sizes: ["40mm", "44mm"], summary: "3nm Exynos W1000 BioActive sensor smartwatch with dual-frequency GPS.", material: "Armor Aluminum & Sapphire", specKey: "GPS", specVal: "Dual-Frequency L1+L5 GPS" },
  { slug: "garmin-fenix-8-amoled", name: "Garmin fēnix 8 AMOLED (47mm)", brand: "Garmin", usd: 1099.99, image: "/images/apple-watch-s10.jpg", colors: ["Black", "Titanium Gray"], sizes: ["47mm"], summary: "Multi-sport dive-rated GPS watch with 16-day AMOLED battery and LED flashlight.", material: "Titanium Bezel & Sapphire", specKey: "Battery", specVal: "Up to 16 Days Smartwatch" },
  { slug: "seiko-5-sports-automatic", name: "Seiko 5 Sports SRPD Automatic", brand: "Seiko", usd: 295, image: "/images/apple-watch-s10.jpg", colors: ["Black", "Navy"], sizes: ["42.5mm"], summary: "24-jewel Caliber 4R36 automatic mechanical watch with exhibition caseback.", material: "316L Stainless Steel & Hardlex", specKey: "Movement", specVal: "4R36 Automatic (41hr Reserve)" },
  { slug: "tissot-prx-powermatic-80", name: "Tissot PRX Powermatic 80", brand: "Tissot", usd: 725, image: "/images/apple-watch-s10.jpg", colors: ["Navy", "Black"], sizes: ["40mm"], summary: "Swiss-made integrated-bracelet automatic watch with 80-hour power reserve.", material: "316L Steel & Sapphire Crystal", specKey: "Origin", specVal: "Swiss Made Automatic" },
  { slug: "casio-g-shock-ga2100", name: "Casio G-Shock GA-2100 CasiOak", brand: "Casio", usd: 99, image: "/images/apple-watch-s10.jpg", colors: ["Black", "Grey"], sizes: ["45mm"], summary: "Carbon Core Guard octagonal shock-resistant watch with 200m water resistance.", material: "Carbon-Reinforced Resin", specKey: "Resistance", specVal: "200m Water + Shock Resistant" },
  { slug: "bellroy-classic-backpack-20l", name: "Bellroy Classic Backpack (20L)", brand: "Bellroy", usd: 149, image: "/images/cargo-jacket.jpg", colors: ["Black", "Olive"], sizes: ["20L"], summary: "Recycled woven everyday carry backpack with padded 16-inch laptop sleeve.", material: "100% Recycled Dura Nylon", specKey: "Capacity", specVal: "20L (16\" Laptop Sleeve)" },
  { slug: "peak-design-everyday-backpack-20l", name: "Peak Design Everyday Backpack 20L", brand: "Peak Design", usd: 279.95, image: "/images/cargo-jacket.jpg", colors: ["Charcoal", "Black"], sizes: ["20L"], summary: "Weatherproof 400D recycled shell with MagLatch and FlexFold dividers.", material: "400D Recycled Nylon Canvas", specKey: "Access", specVal: "Dual-side & MagLatch top" },
  { slug: "herschel-little-america-backpack", name: "Herschel Little America Backpack", brand: "Herschel", usd: 120, image: "/images/cargo-jacket.jpg", colors: ["Black", "Navy"], sizes: ["30L"], summary: "EcoSystem recycled fabric mountaineering pack with magnetic strap closures.", material: "100% Recycled Post-Consumer Poly", specKey: "Laptop", specVal: "Fleece-lined 16\" sleeve" },
  { slug: "tumi-alpha-bravo-navigation-pack", name: "TUMI Alpha Bravo Navigation Backpack", brand: "TUMI", usd: 495, image: "/images/cargo-jacket.jpg", colors: ["Black", "Navy"], sizes: ["Expandable"], summary: "Ballistic nylon business travel backpack with zip expansion and tracer.", material: "FXT Ballistic Nylon", specKey: "Feature", specVal: "Add-a-Bag luggage sleeve" },
  { slug: "ray-ban-original-wayfarer", name: "Ray-Ban Original Wayfarer Classic", brand: "Ray-Ban", usd: 180, image: "/images/apple-watch-s10.jpg", colors: ["Black", "Brown"], sizes: ["50mm", "54mm"], summary: "Iconic acetate frame sunglasses with G-15 crystal UV400 lenses.", material: "Italian Acetate & Crystal Glass", specKey: "Protection", specVal: "100% UVA/UVB Crystal Lens" },
  { slug: "persol-po0649-sunglasses", name: "Persol PO0649 Handcrafted Sunglasses", brand: "Persol", usd: 340, image: "/images/apple-watch-s10.jpg", colors: ["Brown", "Black"], sizes: ["54mm"], summary: "Handcrafted in Italy with patented Meflecto flexible stem system.", material: "Acetate & Barberini Glass", specKey: "Origin", specVal: "Handcrafted in Italy" },
  { slug: "apple-magsafe-charger-25w", name: "Apple MagSafe Charger (25W, 2m)", brand: "Apple", usd: 49, image: "/images/airpods-pro-2.jpg", colors: ["Silver"], sizes: ["2m USB-C"], summary: "Fast wireless charging up to 25W for iPhone 16 and Qi2 devices.", material: "Braided Cable & Aluminum", specKey: "Output", specVal: "Up to 25W Magnetic Fast Charge" },
  { slug: "anker-prime-20000-powerbank", name: "Anker Prime 20,000mAh (200W)", brand: "Anker", usd: 129.99, image: "/images/macbook-air-m3.jpg", colors: ["Black"], sizes: ["20,000mAh"], summary: "Dual 100W USB-C PD laptop power bank with real-time OLED wattage display.", material: "Anodized Polycarbonate", specKey: "Output", specVal: "200W Total Dual USB-C" },
  { slug: "apple-airtag-4-pack", name: "Apple AirTag (4-Pack)", brand: "Apple", usd: 99, image: "/images/airpods-pro-2.jpg", colors: ["Silver"], sizes: ["4-Pack"], summary: "Precision Finding item trackers powered by U1 Ultra Wideband and Find My.", material: "Precision-Etched Stainless Steel", specKey: "Battery", specVal: "1+ Year Replaceable CR2032" },
  { slug: "ridge-titanium-wallet", name: "The Ridge Titanium Slim Wallet", brand: "The Ridge", usd: 125, image: "/images/apple-watch-s10.jpg", colors: ["Titanium Gray", "Black"], sizes: ["Standard"], summary: "RFID-blocking minimalist metal wallet holding 1–12 cards with cash strap.", material: "Grade 5 Titanium", specKey: "Capacity", specVal: "1–12 Cards, RFID Blocking" },
  { slug: "bellroy-hide-seek-leather-wallet", name: "Bellroy Hide & Seek Leather Wallet", brand: "Bellroy", usd: 89, image: "/images/apple-watch-s10.jpg", colors: ["Brown", "Black"], sizes: ["Standard"], summary: "Slim full-grain eco-tanned leather bifold with hidden flat-bill section.", material: "LWG Gold-Rated Leather", specKey: "Protection", specVal: "RFID Protected Lining" },
  { slug: "nomad-horween-leather-iphone-case", name: "Nomad Modern Leather Case (iPhone 16 Pro)", brand: "Nomad", usd: 50, image: "/images/iphone-16-pro.jpg", colors: ["Brown", "Black"], sizes: ["iPhone 16 Pro"], summary: "Full-grain Horween leather MagSafe case that develops a rich patina.", material: "Horween Vegetable-Tanned Leather", specKey: "Protection", specVal: "8ft Drop Protection + MagSafe" },
  { slug: "logitech-mx-master-3s-mouse", name: "Logitech MX Master 3S Wireless Mouse", brand: "Logitech", usd: 99.99, image: "/images/macbook-air-m3.jpg", colors: ["Charcoal", "Grey"], sizes: ["Standard"], summary: "8,000 DPI Darkfield glass-tracking ergonomic mouse with MagSpeed wheel.", material: "Textured Silicone & Steel Wheel", specKey: "Battery", specVal: "70 Days USB-C Rechargeable" },
];

export const ALL_CATALOG_PRODUCTS: Product[] = [
  ...expandSection("jackets", "Jackets", true, JACKETS),
  ...expandSection("hoodies", "Hoodies", true, HOODIES),
  ...expandSection("clothing", "Clothing", true, CLOTHING),
  ...expandSection("smartphones", "Smartphones", false, SMARTPHONES),
  ...expandSection("electronics", "Electronics", false, ELECTRONICS),
  ...expandSection("audio", "Audio", false, AUDIO),
  ...expandSection("accessories", "Accessories", false, ACCESSORIES),
];
