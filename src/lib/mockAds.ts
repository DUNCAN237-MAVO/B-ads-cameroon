export type AdStatus = "Active" | "Pending" | "Rejected";

export type Ad = {
  id: string;
  shopName: string;
  headline: string;
  description: string;
  image: string;
  city: string;
  views: number;
  clicks: number;
  whatsappClicks: number;
  budget: number;
  spent: number;
  status: AdStatus;
  whatsapp: string;
  target: string;
  location?: string;
  productPrice?: number;
  isDemo?: boolean;
};

type DemoListing = Pick<Ad, "id" | "shopName" | "headline" | "description" | "city" | "location" | "productPrice" | "budget"> & {
  imageId: string;
};

const stockPhoto = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`;

function demoAd(listing: DemoListing, index: number): Ad {
  return {
    ...listing,
    image: stockPhoto(listing.imageId),
    views: 940 + index * 137,
    clicks: 32 + index * 8,
    whatsappClicks: 16 + index * 5,
    spent: Math.round(listing.budget * (0.25 + (index % 4) * 0.12)),
    status: "Active",
    whatsapp: "237000000000",
    target: "All",
    isDemo: true,
  };
}

const demoListings: DemoListing[] = [
  { id: "demo-buea-01", shopName: "Molyko Thread House", headline: "Everyday looks with a fresh local touch", description: "Browse colourful outfits, easy-to-style basics and new arrivals selected for work, campus and weekends.", city: "Buea", location: "Molyko", productPrice: 12500, budget: 10000, imageId: "photo-1483985988355-763728e1935b" },
  { id: "demo-buea-02", shopName: "Mountain View Mobile", headline: "Smartphones and accessories, close by", description: "Explore Android phones, chargers, cases and screen protectors. Ask about available models before visiting.", city: "Buea", location: "Molyko", productPrice: 75000, budget: 20000, imageId: "photo-1511707171634-5f897ff02aa9" },
  { id: "demo-buea-03", shopName: "Summit Bowl Kitchen", headline: "Local lunch plates from 3,500 FCFA", description: "A homestyle menu with ndole, plantain and grilled favourites prepared fresh for lunch.", city: "Buea", location: "Buea Town", productPrice: 3500, budget: 5000, imageId: "photo-1517248135467-4c7edcad34c4" },
  { id: "demo-buea-04", shopName: "Orchid Studio Hair", headline: "Braids, trims and a little self-care", description: "Book a relaxed salon visit for braids, wash days and everyday styling. Appointments are recommended.", city: "Buea", location: "Great Soppo", productPrice: 12000, budget: 5000, imageId: "photo-1560066984-138dadb4c035" },
  { id: "demo-buea-05", shopName: "Green Ridge Home", headline: "Comfortable pieces for a calmer home", description: "Discover practical seating, side tables and home accents chosen for compact apartments and family spaces.", city: "Buea", location: "Molyko", productPrice: 90000, budget: 10000, imageId: "photo-1555041469-a586c61ea9bc" },
  { id: "demo-buea-06", shopName: "Campus Corner Books", headline: "Study supplies for the new term", description: "Find notebooks, revision guides, pens and selected school texts for students and families.", city: "Buea", location: "Molyko", productPrice: 6500, budget: 5000, imageId: "photo-1509062522246-3755977927d7" },
  { id: "demo-douala-01", shopName: "Akwa Streetwear Co.", headline: "Weekend sneakers and street-ready fits", description: "A rotating edit of casual shirts, denim and everyday trainers. Ask about sizes before you come through.", city: "Douala", location: "Akwa", productPrice: 18000, budget: 10000, imageId: "photo-1542291026-7eec264c27ff" },
  { id: "demo-douala-02", shopName: "Bonamoussadi Device Lab", headline: "Phones, cases and quick setup help", description: "Shop selected smartphones and everyday accessories with friendly help getting your new device started.", city: "Douala", location: "Bonamoussadi", productPrice: 85000, budget: 20000, imageId: "photo-1593359677879-a4bb92f829d1" },
  { id: "demo-douala-03", shopName: "Wouri Grill & Go", headline: "A satisfying plate for your lunch break", description: "Choose from grilled chicken, plantain and fresh sides, made to order for pickup around Akwa.", city: "Douala", location: "Akwa", productPrice: 4500, budget: 10000, imageId: "photo-1568901346375-23c9450c58cd" },
  { id: "demo-douala-04", shopName: "Bonapriso Glow Studio", headline: "A polished look for your next occasion", description: "Book a beauty appointment for simple, elegant styling and a calm studio experience.", city: "Douala", location: "Bonapriso", productPrice: 18000, budget: 5000, imageId: "photo-1522335789203-aabd1fc54bc9" },
  { id: "demo-douala-05", shopName: "Deido Sound & Screen", headline: "Upgrade your home entertainment", description: "Browse televisions, speakers and useful home electronics. Stock and delivery options may vary.", city: "Douala", location: "Deido", productPrice: 145000, budget: 20000, imageId: "photo-1496181133206-80ce9b88a853" },
  { id: "demo-douala-06", shopName: "Bali Home Market", headline: "Make more of your living space", description: "Find simple furniture and home pieces selected for apartments, family rooms and first homes.", city: "Douala", location: "Bali", productPrice: 125000, budget: 10000, imageId: "photo-1616486338812-3dadae4b4ace" },
  { id: "demo-yaounde-01", shopName: "Bastos Bloom Boutique", headline: "Colourful pieces for work and weekends", description: "Discover dresses, accessories and easy layers with a small-batch, mix-and-match feel.", city: "Yaounde", location: "Bastos", productPrice: 18500, budget: 10000, imageId: "photo-1445205170230-053b83016050" },
  { id: "demo-yaounde-02", shopName: "Mokolo Tech Corner", headline: "Laptops and essentials for getting things done", description: "Browse laptops, bags and practical accessories for school, office and home use.", city: "Yaounde", location: "Mokolo", productPrice: 225000, budget: 20000, imageId: "photo-1517336714731-489689fd1ca8" },
  { id: "demo-yaounde-03", shopName: "Mvan Kitchen Table", headline: "Fresh bowls and family favourites", description: "Comforting local plates with fresh sides, available for lunch pickup and easy takeaway.", city: "Yaounde", location: "Mvan", productPrice: 3000, budget: 5000, imageId: "photo-1546069901-ba9599a7e63c" },
  { id: "demo-yaounde-04", shopName: "Essos Curl & Care", headline: "Care for curls, coils and protective styles", description: "A friendly salon offering wash-day care, braids and protective styling by appointment.", city: "Yaounde", location: "Essos", productPrice: 10000, budget: 5000, imageId: "photo-1599351431202-1e0f0137899a" },
  { id: "demo-yaounde-05", shopName: "Centre Ville Camera & Co.", headline: "Capture your next big moment", description: "Explore beginner cameras and photo accessories for travel, school projects and family events.", city: "Yaounde", location: "Centre Ville", productPrice: 95000, budget: 20000, imageId: "photo-1526170375885-4d8ecf77b99f" },
  { id: "demo-yaounde-06", shopName: "Nlongkak Study Hub", headline: "Books and supplies for curious minds", description: "Pick up notebooks, reading books and classroom essentials for learners of different ages.", city: "Yaounde", location: "Nlongkak", productPrice: 7500, budget: 5000, imageId: "photo-1494438639946-1ebd1d20bf85" },
  { id: "demo-bamenda-01", shopName: "Up Station Fashion House", headline: "Smart casual staples for every day", description: "Shop shirts, dresses and thoughtful accessories for everyday plans and special occasions.", city: "Bamenda", location: "Up Station", productPrice: 14000, budget: 10000, imageId: "photo-1503342217505-b0a15ec3261c" },
  { id: "demo-bamenda-02", shopName: "Commercial Avenue Mobile", headline: "A handy stop for phones and add-ons", description: "Browse smartphones, power banks and protective accessories, with help choosing the right fit.", city: "Bamenda", location: "Commercial Avenue", productPrice: 72000, budget: 20000, imageId: "photo-1523275335684-37898b6baf30" },
  { id: "demo-bamenda-03", shopName: "Nkwen Pepper Pot", headline: "A warm local meal, ready when you are", description: "Freshly prepared soups, rice and plantain plates for a filling lunch or relaxed dinner.", city: "Bamenda", location: "Nkwen", productPrice: 3500, budget: 5000, imageId: "photo-1565299624946-b28f40a0ae38" },
  { id: "demo-bamenda-04", shopName: "City Chem Hair Lounge", headline: "Fresh braids and low-maintenance styles", description: "Book a neat, comfortable salon session for braids, styling and everyday hair care.", city: "Bamenda", location: "Commercial Avenue", productPrice: 8500, budget: 5000, imageId: "photo-1608248543803-ba4f8c70ae0b" },
  { id: "demo-bamenda-05", shopName: "Mile 4 Smart Living", headline: "Useful home upgrades, all in one place", description: "Discover lighting, small appliances and home essentials for a more comfortable space.", city: "Bamenda", location: "Mile 4", productPrice: 48000, budget: 10000, imageId: "photo-1556911220-bff31c812dba" },
  { id: "demo-bamenda-06", shopName: "Nkwen Learning Supplies", headline: "Get ready for class with the essentials", description: "Shop school bags, notebooks, pens and basic study supplies for the new term.", city: "Bamenda", location: "Nkwen", productPrice: 5500, budget: 5000, imageId: "photo-1427504494785-3a9ca7044f45" },
  { id: "demo-limbe-01", shopName: "Down Beach Ocean Basket", headline: "Fresh flavours for a seaside lunch", description: "Enjoy grilled fish, plantain and simple seasonal sides in a relaxed coastal-inspired setting.", city: "Limbe", location: "Down Beach", productPrice: 6500, budget: 10000, imageId: "photo-1519708227418-c8fd9a32b7a2" },
  { id: "demo-limbe-02", shopName: "Bota Sand & Sea Boutique", headline: "Easy coastal style for sunny days", description: "Lightweight outfits, sandals and accessories for beach days, travel and everyday wear.", city: "Limbe", location: "Bota", productPrice: 13500, budget: 10000, imageId: "photo-1548036328-c9fa89d128fa" },
  { id: "demo-limbe-03", shopName: "Mile 4 Phones & More", headline: "Everyday tech, with local help", description: "Find smartphones, headphones and charging accessories, with guidance before you buy.", city: "Limbe", location: "Mile 4", productPrice: 65000, budget: 20000, imageId: "photo-1598327105666-5b89351aff97" },
  { id: "demo-limbe-04", shopName: "Batoke Beauty Bar", headline: "A little refresh for your next outing", description: "Book a manicure, simple makeup look or relaxed beauty appointment with a local team.", city: "Limbe", location: "Batoke", productPrice: 8000, budget: 5000, imageId: "photo-1596462502278-27bfdc403348" },
  { id: "demo-limbe-05", shopName: "Limbe Seaside Décor", headline: "Bring a softer feel to your home", description: "Browse cushions, small tables and decor accents inspired by easy coastal living.", city: "Limbe", location: "Down Beach", productPrice: 28000, budget: 10000, imageId: "photo-1485955900006-10f4d324d411" },
  { id: "demo-limbe-06", shopName: "New Town Fresh Market", headline: "Fresh produce for the week's meals", description: "Pick up seasonal fruit, vegetables and pantry basics from a neighbourhood-style market.", city: "Limbe", location: "New Town", productPrice: 2500, budget: 5000, imageId: "photo-1542838132-92c53300491e" },
];

export const mockAds: Ad[] = demoListings.map(demoAd);

export const ADS_STORAGE_KEY = "bads_ads";
