import { Product } from './types';
import { getEnvVar } from './env';

export const COLORS = {
  cream: '#fdfcf8',
  honey: '#d9a520', // From logo
  forest: '#1a4332', // From logo
  blue: '#219ebc',
  amber: '#fb8500',
  darkBrown: '#2a2a2a',
};

export const PRODUCTS: Product[] = [
  {
    id: 'h1',
    name: 'Cinnamon Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Warm cinnamon folded into slow-whipped raw honey. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/cinnamon-honey.jpg'
  },
  {
    id: 'h2',
    name: 'Chocolate Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Decadent premium dark cocoa blended with slow-churned raw honey. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/chocolate-honey.jpg'
  },
  {
    id: 'h3',
    name: 'Strawberry Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Sun-ripened strawberry essence creamed with velvety sweet honey. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/strawberry-honey.jpg'
  },
  {
    id: 'h4',
    name: 'Banana Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Rich, natural banana sweetness whipped with silky clover honey. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/banana-honey.jpg'
  },
  // {
  //   id: 'h5',
  //   name: 'Cherry Creamed Honey',
  //   price: '$10.00',
  //   priceNumber: 10.00,
  //   description: 'Ohio wild cherry sweet essence spun with deep whipped honey. 5oz jar.',
  //   category: 'hive',
  //   imageUrl: '/assets/cherry-honey.jpg'
  // },
  // {
  //   id: 'h6',
  //   name: 'Hot Honey Chilli Infusion',
  //   price: '$10.00',
  //   priceNumber: 10.00,
  //   description: 'Wildflower honey infused with dried heirloom chilis for a clean sweet kick. 5oz jar.',
  //   category: 'hive',
  //   imageUrl: '/assets/hot-honey.jpg'
  // },
  // {
  //   id: 'h7',
  //   name: 'Espresso Creamed Honey',
  //   price: '$10.00',
  //   priceNumber: 10.00,
  //   description: 'Dark-roasted premium espresso spun with slow-churned whipped honey. 5oz jar.',
  //   category: 'hive',
  //   imageUrl: '/assets/espresso-honey.jpg'
  // },
  {
    id: 'h8',
    name: 'Peanut Butter Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Organic peanut butter churned with smooth wildflower creamed honey. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/peanut-butter-honey.jpg'
  },
  {
    id: 'h9',
    name: 'Regular Creamed Honey',
    price: '$10.00',
    priceNumber: 10.00,
    description: 'Unfiltered wildflowers slowly whipped to a spreadable velvet finish. 5oz jar.',
    category: 'hive',
    imageUrl: '/assets/regular-honey.jpg'
  }
];

export const COMING_SOON_PRODUCTS: any[] = [];

export const INTRO_VIDEO = {
  id: 'YU3XNKGCLeg',
  title: 'Jessica Farms TV',
  description: 'Join us on our journey here in Norton, Ohio. Subscribe for the latest farm updates, educational tips, and behind-the-scenes moments from the apiary.'
};

export const CONFIG = {
  enableStore: true,
  enableStudio: getEnvVar('VITE_ENABLE_STUDIO') === 'true', // Default to false unless explicitly 'true'
  enablePlay: getEnvVar('VITE_ENABLE_PLAY') === 'true', // Default to false unless explicitly 'true'
  enableEducation: true,
};

export const HONEY_RECIPES = [
  {
    title: "Butterbean Honey Glazed Salmon",
    time: "20 mins",
    difficulty: "Easy",
    ingredients: ["2 Salmon fillets", "3 tbsp Butterbean Honey", "2 cloves minced garlic", "1 tbsp Soy sauce", "Lemon juice"],
    instructions: "Whisk honey, garlic, and soy sauce. Sear salmon for 4 mins, pour glaze over, and cook until caramelized."
  }
];

export interface Market {
  name: string;
  day: string;
  time: string;
  location: string;
  description?: string;
}

export const MARKET_SCHEDULE: Market[] = [
  

  {
    "name": "Tack Swap & Craft Show",
    "day": "Sat, Jan 9",
    "time": "9 AM – 2 PM",
    "location": "Wayne County Fairgrounds Event Center, 199 Vanover St, Wooster, OH 44691",
    "description": "Join Jessica Farms at the Tack Swap & Craft Show and discover our locally produced raw honey, handcrafted creamed honey, and signature hot honey. Enjoy local vendors, crafts, food, raffles, and more!"
  },
  {
    "name": "Great Northern Mall Vendor Market",
    "day": "Sun, Jan 10",
    "time": "TBD",
    "location": "Great Northern Mall, 4954 Great Northern Blvd, North Olmsted, OH 44070",
    "description": "Join Jessica Farms at Great Northern Mall and shop our locally produced raw wildflower honey, handcrafted flavored creamed honey, and signature hot honey alongside a variety of local vendors and small businesses!"
  },
  {
    "name": "Canton Farmers Market: Winterfest",
    "day": "Sat, Jan 16",
    "time": "10 AM – 1 PM",
    "location": "Canton Museum of Art, 1001 Market Ave N, Canton, OH 44702",
    "description": "Warm up your winter with locally produced raw honey, handcrafted creamed honey, and our signature hot honey at Canton's indoor farmers market."
  },
  {
    "name": "Belden Village Mall Valentine's Market",
    "day": "Sat, Feb 6",
    "time": "11 AM – 8 PM",
    "location": "Belden Village Mall, 4230 Belden Village St NW, Canton, OH 44718",
    "description": "Find something sweet for your Valentine! Shop our locally produced raw honey, handcrafted creamed honey, signature hot honey, and specialty honey gifts at Belden Village Mall."
  },
  {
    "name": "Belden Village Mall Valentine's Market",
    "day": "Sun, Feb 7",
    "time": "11 AM – 6 PM",
    "location": "Belden Village Mall, 4230 Belden Village St NW, Canton, OH 44718",
    "description": "Celebrate Valentine's Day with Jessica Farms! Discover our delicious honey varieties and unique honey gifts while shopping with local vendors and small businesses."
  },
  {
    "name": "Canton Farmers Market: Art for All",
    "day": "Sat, Feb 20",
    "time": "10 AM – 1 PM",
    "location": "Canton Museum of Art, 1001 Market Ave N, Canton, OH 44702",
    "description": "Celebrate local creativity and agriculture at the Canton Museum of Art. Stop by our booth to discover your new favorite honey flavor!"
  },
  {
    "name": "Oddmall: Expedition Elsewhere",
    "day": "Sat, Mar 6",
    "time": "TBD",
    "location": "Wayne County Fairgrounds, Wooster, OH",
    "description": "Explore over 150 vendors, unique art, oddities, cosplay, games, and entertainment! Stop by our booth for raw honey, hot honey, and specialty creamed honey. Free admission and parking!"
  },
  {
    "name": "Oddmall: Expedition Elsewhere",
    "day": "Sun, Mar 7",
    "time": "TBD",
    "location": "Wayne County Fairgrounds, Wooster, OH",
    "description": "Join us for day two of Oddmall! Discover unusual treasures, enjoy live entertainment, and explore our delicious selection of specialty honey products. Free admission and parking!"
  },
  {
    "name": "Canton Farmers Market: Spring Fest",
    "day": "Sat, Mar 20",
    "time": "10 AM – 1 PM",
    "location": "Canton Museum of Art, 1001 Market Ave N, Canton, OH 44702",
    "description": "Welcome spring with local farmers, artisans, and delicious handcrafted honey. Come talk bees and explore our specialty honey flavors!"
  },
  {
    "name": "Canton Farmers Market: Taste of Downtown",
    "day": "Sat, Apr 17",
    "time": "10 AM – 1 PM",
    "location": "Canton Museum of Art, 1001 Market Ave N, Canton, OH 44702",
    "description": "Experience the flavors of downtown Canton! Discover our locally produced raw honey, gourmet creamed honeys, and signature hot honey."
  },
  {
    "name": "Wonder Fest",
    "day": "Sat, Apr 24",
    "time": "10 AM – 4 PM",
    "location": "The Common Ground, 220 N State Rd, Medina, OH 44256",
    "description": "Celebrate imagination, curiosity, and the unexpected at Wonder Fest! Explore unique artisan vendors and discover Jessica Farms' locally produced raw honey, handcrafted creamed honey, and signature hot honey."
  },
  {
    "name": "Canton Farmers Market: Let's Grow!",
    "day": "Sat, May 15",
    "time": "10 AM – 1 PM",
    "location": "Canton Museum of Art, 1001 Market Ave N, Canton, OH 44702",
    "description": "Celebrate the growing season with local farmers and producers. Stock up on your favorite honey and learn about the incredible world of honeybees!"
  }


];

export const HOT_HONEY_PRODUCT: Product = {
  id: 'hot-honey',
  name: 'Jessica Farms Hot Honey',
  price: '$14',
  priceNumber: 14.00,
  description: '12 oz jar. Made with real honey, habanero & ghost peppers. Sweet heat with a serious kick.',
  category: 'hive',
  imageUrl: '/assets/hothoneypromo2.jpg'
};

export const HOT_HONEY_HOLIDAY_BUNDLE: Product = {
  id: 'hot-honey-holiday-bundle',
  name: 'Hot Honey Holiday Bundle (3-Pack)',
  price: '$39.99',
  priceNumber: 39.99,
  description: 'Limited-time holiday 3-pack of 12 oz Jessica Farms Hot Honey squeeze bottles. Made in Ohio with wildflower honey, habanero & ghost peppers. Free Shipping included.',
  category: 'hive',
  imageUrl: '/assets/holiday-hot-honey-bundle.jpg'
};


export const HAMETOWN_HONEY_PRODUCT: Product = {
  id: 'hametown-honey',
  name: 'Hametown Honey',
  price: '$14.00',
  priceNumber: 14.00,
  description: '100% pure, raw, unfiltered local honey harvested from our own honeybees in Hametown, Ohio. Sold in 1 lb bottles with limited seasonal availability.',
  category: 'hive',
  imageUrl: '/assets/honey-jar.jpg'
};

export interface PartnershipLocation {
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  mapUrl: string;
  websiteUrl: string;
}

export interface RestaurantPartnershipConfig {
  enabled: boolean;
  partnerName: string;
  eyebrow: string;
  headline: string;
  branding: string;
  description: string;
  statement: string;
  pizzaImageUrl: string;
  productImageUrl: string;
  locations: PartnershipLocation[];
}

export const UPPER_CRUST_PARTNERSHIP_CONFIG: RestaurantPartnershipConfig = {
  // Partnership disabled / removed from active display
  enabled: false,
  partnerName: "The Upper Crust",
  eyebrow: "EXCITING LOCAL PARTNERSHIP",
  headline: "Local Honey. Legendary Pizza.",
  branding: "JESSICA FARMS × THE UPPER CRUST",
  description: "We're bringing the sweet heat to The Upper Crust! Our signature Jessica Farms Hot Honey is now featured at all three locations — adding a delicious kick to your favorite pizza. And the best part? You can pick up a bottle right at the restaurant to enjoy at home!",
  statement: "Enjoy it on your pizza. Take a bottle home.",
  pizzaImageUrl: "/assets/hot-honey-pizza.jpg",
  productImageUrl: "/assets/hot-honey.jpg",
  locations: [
    {
      id: "barberton",
      name: "The Upper Crust — Barberton / Norton",
      area: "Barberton / Norton",
      address: "1378 Wooster Rd W, Barberton, OH 44203",
      phone: "(330) 825-9000",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=1378+Wooster+Rd+W+Barberton+OH+44203",
      websiteUrl: "https://uppercrustoh.com"
    },
    {
      id: "akron",
      name: "The Upper Crust — Akron",
      area: "Akron / Highland Square",
      address: "835 W Market St, Akron, OH 44303",
      phone: "(330) 510-3030",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=835+West+Market+St+Akron+OH+44303",
      websiteUrl: "https://uppercrustoh.com"
    },
    {
      id: "green",
      name: "The Upper Crust — Green",
      area: "Green / Uniontown",
      address: "3333 Massillon Rd, Green, OH 44685",
      phone: "(330) 572-0777",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=3333+Massillon+Rd+Green+OH+44685",
      websiteUrl: "https://uppercrustoh.com"
    }
  ]
};


