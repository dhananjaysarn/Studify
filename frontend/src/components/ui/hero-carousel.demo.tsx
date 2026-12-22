"use client"

import { HeroCarousel, type HeroCarouselItem } from "./hero-carousel";

const ART = (name: string) =>
  `https://images.unsplash.com/photo-${name}?auto=format&fit=crop&w=900&q=80`

const LOOKS: HeroCarouselItem[] = [
  {
    title: "Frontend Engineering Intern\nRazorpay",
    image: ART("1522071820081-009f0129c71c"),
    credit: "BY RAZORPAY",
    meta: ["SEP 18, 2026", "BANGALORE", "HYBRID"],
    accent: "#7b61ff",
  },
  {
    title: "Backend Developer Intern\nZoho Corporation",
    image: ART("1454165804606-c3d57bc86b40"),
    credit: "BY ZOHO",
    meta: ["SEP 25, 2026", "CHENNAI", "ON-SITE"],
    accent: "#ff4114",
  },
  {
    title: "National Merit Scholarship\nMinistry of Education",
    image: ART("1531538606174-0f90ff5dce83"),
    credit: "BY GOVT OF INDIA",
    meta: ["SEP 30, 2026", "NATIONAL", "REMOTE"],
    accent: "#00c8ff",
  },
  {
    title: "AICTE Pragati Scholarship\nTechnical Scheme",
    image: ART("1571260899304-425eee4c7efc"),
    credit: "BY AICTE",
    meta: ["OCT 15, 2026", "INDIA", "REMOTE"],
    accent: "#e5231b",
  },
  {
    title: "Google Summer of Code\nOpen Source",
    image: ART("1519389950473-47ba0277781c"),
    credit: "BY GOOGLE",
    meta: ["MAR 15, 2027", "GLOBAL", "REMOTE"],
    accent: "#2f7bff",
  },
  {
    title: "Microsoft Learn Student\nAmbassador Program",
    image: ART("1523050854058-8df90110c9f1"),
    credit: "BY MICROSOFT",
    meta: ["JAN 10, 2027", "GLOBAL", "REMOTE"],
    accent: "#ff2f9c",
  },
]

export default function HeroCarouselDemo() {
  return (
    <HeroCarousel
      items={LOOKS}
      defaultIndex={0}
      autoplay
      autoplayDelay={5000}
      brand="STUDIFY"
    />
  )
}