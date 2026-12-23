export const adTemplates = [
  { id: "restaurant", title: "Restaurant", category: "Food", description: "Warm food spot promo with a menu-ready layout", accent: "#d68d59", icon: "🍲" },
  { id: "boutique", title: "Boutique", category: "Fashion", description: "New arrivals and style drops for your customers", accent: "#c5a3ff", icon: "✦" },
  { id: "hair-salon", title: "Hair Salon", category: "Beauty", description: "Showcase a fresh look and appointment offer", accent: "#e5aa82", icon: "✂" },
  { id: "barbershop", title: "Barbershop", category: "Beauty", description: "Clean cuts, sharp fades and walk-in hours", accent: "#98b5a2", icon: "▤" },
  { id: "phone-shop", title: "Phone Shop", category: "Electronics", description: "Feature devices, accessories and a clear price", accent: "#8bb7d5", icon: "▣" },
  { id: "bakery", title: "Bakery", category: "Food", description: "Fresh bakes and daily specials in a bright frame", accent: "#d5ad72", icon: "♨" },
  { id: "hotel", title: "Hotel", category: "Travel", description: "Rooms, amenities and booking details at a glance", accent: "#99a6d9", icon: "⌂" },
  { id: "gym", title: "Gym", category: "Fitness", description: "Promote memberships, classes and personal training", accent: "#a2b17b", icon: "↗" },
  { id: "makeup-artist", title: "Makeup Artist", category: "Beauty", description: "A polished portfolio card for your next booking", accent: "#d897b2", icon: "✧" },
  { id: "real-estate", title: "Real Estate", category: "Property", description: "Highlight a property, location and viewing details", accent: "#9bb6a8", icon: "⌂" },
  { id: "church-event", title: "Church Event", category: "Events", description: "Share event details and invite your community", accent: "#c0a2da", icon: "✝" },
  { id: "music-promo", title: "Music Promo", category: "Entertainment", description: "Announce a release, show or listening party", accent: "#e2a56b", icon: "♫" },
] as const;

export type AdTemplate = (typeof adTemplates)[number];

export type AdProject = {
  id: string;
  name: string;
  templateId: string;
  ratio: "9:16" | "1:1" | "16:9";
  businessName: string;
  offer: string;
  price: string;
  location: string;
  whatsapp: string;
  caption: string;
  sticker: string;
  filter: string;
  transition: string;
  duration: number;
  updatedAt: string;
};

export function makeAdScripts(input: {
  businessName: string;
  sells: string;
  price: string;
  location: string;
  whatsapp: string;
}) {
  const business = input.businessName.trim() || "Your business";
  const product = input.sells.trim() || "our latest offer";
  const price = input.price.trim();
  const location = input.location.trim() || "Cameroon";
  const number = input.whatsapp.trim();
  const priceText = price ? ` from ${price} FCFA` : "";
  const contact = number ? ` WhatsApp ${number} to order.` : " Send us a message to order.";
  return [
    {
      script: `${business} is bringing you ${product}${priceText}, right here in ${location}.${contact}`,
      caption: `Discover ${product}${priceText} at ${business}. Find us in ${location}.`,
      hashtags: "#BAdsCameroon #ShopLocal #MadeInCameroon",
    },
    {
      script: `Looking for ${product}? ${business} in ${location} has you covered.${contact}`,
      caption: `Your next favourite is closer than you think. Visit ${business} in ${location}.`,
      hashtags: "#DiscoverCameroon #LocalBusiness #Cameroon",
    },
    {
      script: `Good news, ${location}! ${business} is now featuring ${product}${priceText}.${contact}`,
      caption: `A new reason to shop local. ${business} — ${location}.`,
      hashtags: "#BAds #SupportLocal #CameroonBusiness",
    },
  ];
}
