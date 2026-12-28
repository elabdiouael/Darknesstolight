"use client";

// Ramz d kol tasnif (m3a d-denya dyalo f ../Denya)
import React from "react";
import { AlarmClock, BookOpen, CloudRain, Droplets, Gem, Gift, HandHeart, Heart, HeartPulse, House, Moon, MoonStar, Mountain, Plane, ShieldCheck, Sparkles, Sunrise, Sunset } from "lucide-react";
import { CategoryIcon } from "@/lib/adhkar";

export const CATEGORY_ICONS: Record<CategoryIcon, React.ElementType> = {
  sunrise: Sunrise, sunset: Sunset, prayer: HandHeart, moon: Moon, alarm: AlarmClock, repent: Droplets,
  sparkle: Sparkles, heart: Heart, book: BookOpen, shield: ShieldCheck, home: House,
  plane: Plane, rain: CloudRain, crescent: MoonStar, pulse: HeartPulse, gift: Gift, gem: Gem, mountain: Mountain,
};
