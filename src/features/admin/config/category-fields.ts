export interface CategoryDynamicField {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
}

export interface CategoryFormProfile {
  slug: string;
  label: string;
  tryOnDefault: boolean;
  variantSizeLabel: string;
  variantSizePlaceholder: string;
  variantColorLabel: string;
  variantColorPlaceholder: string;
  defaultImage: string;
  fields: CategoryDynamicField[];
}

export const CATEGORY_FORM_PROFILES: Record<string, CategoryFormProfile> = {
  jackets: {
    slug: "jackets",
    label: "Jackets",
    tryOnDefault: true,
    variantSizeLabel: "Size",
    variantSizePlaceholder: "S / M / L / XL",
    variantColorLabel: "Color",
    variantColorPlaceholder: "Olive / Black",
    defaultImage: "/images/cargo-jacket.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Everlane, Patagonia", required: true },
      { key: "Material", label: "Material / Shell", placeholder: "e.g., 100% Organic Cotton Twill", required: true },
      { key: "Fit", label: "Fit", placeholder: "e.g., Regular tailored utility fit", required: true },
      { key: "Care", label: "Care Instructions", placeholder: "e.g., Machine wash cold", required: true },
    ],
  },
  hoodies: {
    slug: "hoodies",
    label: "Hoodies",
    tryOnDefault: true,
    variantSizeLabel: "Size",
    variantSizePlaceholder: "S / M / L / XL",
    variantColorLabel: "Color",
    variantColorPlaceholder: "Charcoal / Camel",
    defaultImage: "/images/charcoal-hoodie.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Uniqlo, Champion", required: true },
      { key: "Material", label: "Fleece / Fabric", placeholder: "e.g., 460gsm Organic Loopback Cotton", required: true },
      { key: "Fit", label: "Fit", placeholder: "e.g., Relaxed boxy fit", required: true },
      { key: "Care", label: "Care Instructions", placeholder: "e.g., Wash cold inside out", required: true },
    ],
  },
  clothing: {
    slug: "clothing",
    label: "Clothing",
    tryOnDefault: true,
    variantSizeLabel: "Size",
    variantSizePlaceholder: "S / M / L / XL",
    variantColorLabel: "Color",
    variantColorPlaceholder: "Beige / Black",
    defaultImage: "/images/solene-blazer.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Everlane, COS, Theory", required: true },
      { key: "Material", label: "Fabric Composition", placeholder: "e.g., 58% Organic Cotton, 38% Modal", required: true },
      { key: "Fit", label: "Fit / Silhouette", placeholder: "e.g., Relaxed tailored drape", required: true },
      { key: "Care", label: "Care Instructions", placeholder: "e.g., Dry clean or gentle cold wash", required: true },
    ],
  },
  smartphones: {
    slug: "smartphones",
    label: "Smartphones",
    tryOnDefault: false,
    variantSizeLabel: "Storage",
    variantSizePlaceholder: "128GB / 256GB / 512GB",
    variantColorLabel: "Finish",
    variantColorPlaceholder: "Natural Titanium / Black",
    defaultImage: "/images/iphone-16-pro.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Apple, Samsung, Google", required: true },
      { key: "Display", label: "Display", placeholder: "e.g., 6.3-inch 120Hz LTPO OLED", required: true },
      { key: "Chipset", label: "Processor / RAM", placeholder: "e.g., Apple A18 Pro, 8GB RAM", required: true },
      { key: "Camera", label: "Camera System", placeholder: "e.g., 48MP Triple + 5x Telephoto", required: true },
      { key: "Battery", label: "Battery & Charging", placeholder: "e.g., 3,582 mAh, USB-C & MagSafe", required: true },
    ],
  },
  electronics: {
    slug: "electronics",
    label: "Electronics",
    tryOnDefault: false,
    variantSizeLabel: "Configuration",
    variantSizePlaceholder: "256GB SSD / 512GB SSD",
    variantColorLabel: "Color / Finish",
    variantColorPlaceholder: "Midnight / Silver",
    defaultImage: "/images/macbook-air-m3.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Apple, Dell, Lenovo", required: true },
      { key: "Processor", label: "Processor", placeholder: "e.g., Apple M3 8-core CPU", required: true },
      { key: "Memory", label: "Memory (RAM)", placeholder: "e.g., 16GB Unified RAM", required: true },
      { key: "Display", label: "Display", placeholder: "e.g., 13.6-inch Liquid Retina", required: true },
      { key: "Battery", label: "Battery & Ports", placeholder: "e.g., Up to 18 hrs, 2x Thunderbolt", required: true },
    ],
  },
  audio: {
    slug: "audio",
    label: "Audio",
    tryOnDefault: false,
    variantSizeLabel: "Edition",
    variantSizePlaceholder: "Standard / USB-C",
    variantColorLabel: "Color",
    variantColorPlaceholder: "Matte Black / Silver",
    defaultImage: "/images/sony-wh1000xm5.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Sony, Apple, Bose", required: true },
      { key: "Drivers", label: "Drivers / Chip", placeholder: "e.g., 30mm Dynamic + QN1", required: true },
      { key: "NoiseCancelling", label: "Noise Cancellation", placeholder: "e.g., 8-Mic Adaptive ANC", required: true },
      { key: "Battery", label: "Battery Life", placeholder: "e.g., 30 hrs with ANC", required: true },
      { key: "Connectivity", label: "Connectivity", placeholder: "e.g., Bluetooth 5.2 Multipoint, LDAC", required: true },
    ],
  },
  accessories: {
    slug: "accessories",
    label: "Accessories",
    tryOnDefault: false,
    variantSizeLabel: "Size / Model",
    variantSizePlaceholder: "42mm / 20L / Standard",
    variantColorLabel: "Color / Material",
    variantColorPlaceholder: "Jet Black / Titanium",
    defaultImage: "/images/apple-watch-s10.jpg",
    fields: [
      { key: "Brand", label: "Brand", placeholder: "e.g., Apple, Seiko, Bellroy", required: true },
      { key: "Material", label: "Material / Build", placeholder: "e.g., Grade 5 Titanium / Leather", required: true },
      { key: "Dimensions", label: "Dimensions / Capacity", placeholder: "e.g., 42mm case / 20L", required: true },
      { key: "Feature", label: "Key Feature / Warranty", placeholder: "e.g., 50m Water Resistant, 1-yr warranty", required: true },
    ],
  },
};

export function getCategoryFormProfile(slug: string): CategoryFormProfile {
  return CATEGORY_FORM_PROFILES[slug] ?? CATEGORY_FORM_PROFILES.clothing!;
}
