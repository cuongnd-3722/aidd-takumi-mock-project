import type { AwardSlug } from "@/lib/award-slug";

export type AwardContent = { slug: AwardSlug; image: string; valueCount: 1 | 2 };

export const AWARDS: AwardContent[] = [
  { slug: "top-talent", image: "/assets/awards/top-talent.png", valueCount: 1 },
  { slug: "top-project", image: "/assets/awards/top-project.png", valueCount: 1 },
  { slug: "top-project-leader", image: "/assets/awards/top-project-leader.png", valueCount: 1 },
  { slug: "best-manager", image: "/assets/awards/best-manager.png", valueCount: 1 },
  { slug: "signature-2025-creator", image: "/assets/awards/signature-2025-creator.png", valueCount: 2 },
  { slug: "mvp", image: "/assets/awards/mvp.png", valueCount: 1 },
];
