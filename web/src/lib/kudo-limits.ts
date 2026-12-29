export const KUDO_LIMITS = { title: 100, body: 1000, nickname: 50, hashtags: 5, images: 5, imageBytes: 5 * 1024 * 1024 } as const;
export const KUDO_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
