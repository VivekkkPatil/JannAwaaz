/**
 * Shared Type Definitions for Community Hero App
 */

export enum IssueCategory {
  POTHOLE = "Potholes & Roads",
  WATER_LEAKAGE = "Water & Sewage",
  STREETLIGHT = "Streetlights & Electricity",
  WASTE_MANAGEMENT = "Waste & Sanitation",
  PUBLIC_INFRASTUCTURE = "Parks & Public Spaces",
  TRAFFIC_SAFETY = "Traffic & Road Safety",
  FLOODING_DRAINAGE = "Flooding & Waterlogging",
  ILLEGAL_CONSTRUCTION = "Illegal Construction",
  NOISE_ENCROACHMENTS = "Noise & Encroachments",
  TREE_FALLING = "Dangerous Trees & Foliage",
  AIR_QUALITY = "Air Quality & Construction Dust",
  OTHER = "Other Local Issues"
}

export enum IssueStatus {
  REPORTED = "Reported",
  VERIFIED = "Verified",
  IN_PROGRESS = "In Progress",
  RESOLVED = "Resolved",
  FLAGGED = "Flagged"
}

export interface Verification {
  userId: string;
  userName: string;
  type: "verify" | "flag";
  comment?: string;
  timestamp: string;
}

export interface Resolution {
  resolvedBy: string;
  notes: string;
  imageUrl?: string;
  timestamp: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  severity: "Low" | "Medium" | "High";
  latitude: number;
  longitude: number;
  reportedBy: string;
  reportedAt: string;
  updatedAt: string;
  imageUrl?: string;
  verificationCount: number;
  flagCount: number;
  verifications: Verification[];
  resolution?: Resolution;
  aiSuggestedPlan?: string;
  aiCategorizationConfidence?: number;
}

export interface CitizenHero {
  id: string;
  name: string;
  points: number;
  level: string;
  reportsCount: number;
  verificationsCount: number;
  badge: string;
}

export interface PredictiveInsight {
  hotspots: {
    areaName: string;
    latitude: number;
    longitude: number;
    category: IssueCategory;
    density: "High" | "Medium";
    recommendation: string;
  }[];
  generalAnalysis: string;
  budgetImpactEstimate: string;
}

export interface BMCPrediction {
  id: string;
  riskLevel: "Critical" | "High" | "Medium" | "Low";
  probability: number;
  predictedIssueType: string;
  area: string;
  latitude: number;
  longitude: number;
  timeframe: string;
  triggeringCitizenIssues?: { id: string; title: string; category: string }[];
  triggeringHistoricalIssues?: { id: string; type: string; address: string; description: string }[];
  consequences: string;
  preventiveActionPlan: string[];
  estimatedPreventiveBudget: string;
  isNewsBased?: boolean;
  newsSources?: { title: string; url: string; date?: string; summary?: string; platform?: string }[];
}

export function getIssueImageUrl(imageUrl?: string, category?: string): string {
  if (!imageUrl || imageUrl === "none" || imageUrl.trim() === "") {
    return "";
  }

  const potholeImg = "https://images.unsplash.com/photo-1599740831119-94b150980af4?auto=format&fit=crop&w=600&q=80"; // Cracked road asphalt
  const waterImg = "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=600&q=80"; // Water drain / sewer flood
  const lightImg = "https://images.unsplash.com/photo-1542382156909-9ae37b3f56fd?auto=format&fit=crop&w=600&q=80"; // Streetlight glowing
  const wasteImg = "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=600&q=80"; // Overfilled garbage bins
  const parkImg = "https://images.unsplash.com/photo-1596487661555-d6d764cc7f3c?auto=format&fit=crop&w=600&q=80"; // Parks & Public Spaces
  const trafficImg = "https://images.unsplash.com/photo-1506015391300-4802dc74de2e?auto=format&fit=crop&w=600&q=80"; // Traffic congestion
  const fallbackImg = "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=600&q=80";

  // Check if the current URL has one of the bad/incorrect placeholder IDs
  const isBadOrBroken = 
    imageUrl.includes("1515162305285-0293e4767cc2") || // old pothole (wrong: church roof)
    imageUrl.includes("1508873696983-2df519f0397e") || // old water (broken)
    imageUrl.includes("1517059224940-d4af9eec41b7") || // old streetlight (wrong: desk)
    imageUrl.includes("1530587191325-3db32d826c18") || // old waste (wrong/hospital-like)
    imageUrl.includes("1596567181723-ba791e6e068e");    // old traffic (wrong)

  if (imageUrl.startsWith("data:image")) {
    return imageUrl;
  }

  if (imageUrl.trim().startsWith("http") && !isBadOrBroken) {
    return imageUrl;
  }
  
  // Default fallbacks based on category
  switch (category) {
    case "Potholes & Roads":
    case "Pothole":
      return potholeImg;
    case "Water & Sewage":
    case "Water Leakage":
      return waterImg;
    case "Streetlights & Electricity":
    case "Streetlight":
      return lightImg;
    case "Waste & Sanitation":
    case "Waste Management":
      return wasteImg;
    case "Parks & Public Spaces":
    case "Public Infrastructure":
      return parkImg;
    case "Traffic & Road Safety":
    case "Traffic Safety":
      return trafficImg;
    default:
      return fallbackImg;
  }
}


