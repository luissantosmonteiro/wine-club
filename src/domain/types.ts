export type WineType = "red" | "white" | "rosé" | "sparkling" | "fruit" | "fortified";

export type Style =
  | "sparkling" | "light-white" | "rich-white" | "aromatic-white" | "rosé"
  | "light-red" | "medium-red" | "full-red" | "dessert";

export interface Wine {
  id: string;
  name: string;
  producer: string;
  year: number | null;
  type: WineType | null;
  region: string;
  regionBase: string;
  country: string;
  style: Style | null;
  varieties: string[];
  clubRating: number | null;
  vivino: { url: string | null; rating: number | null; count: number | null; scope: string | null };
}

export interface ClubEvent {
  id: string;
  date: string; // YYYY-MM-DD
  host: string | null; // members are initials everywhere
  theme: string;
  home: string | null; // whose home it was, or null for a public place
  location: string;
  attendees: string[]; // host included
  wines: string[]; // wine ids, serving order
  photos: string[];
}

export interface Variety {
  id: string;
  name: string;
  color?: "red" | "white" | "rosé";
  aka?: string;
  origin?: string;
  regions?: string;
  skin?: string;
  flavours?: string;
  about?: string;
  profile?: Record<string, string>;
  source?: string;
}

export interface Club {
  updated: string;
  events: ClubEvent[];
  wines: Wine[];
  varieties: Variety[];
}
