export const SITE = {
  title: 'Sản phẩm của meomuc',
  description: 'Phần mềm miễn phí cho Windows: tải bản mới nhất và xem thay đổi của từng phiên bản.',
} as const;

/** Danh mục cho bộ lọc. Sản phẩm chỉ nhận một trong các mã này. */
export const CATEGORIES = {
  tool: 'Công cụ',
  utility: 'Tiện ích',
} as const;

/** Chủ repo được phép. Link tải không thể bị trỏ sang tài khoản khác. */
export const ALLOWED_OWNERS = ['meomuc'] as const;

export const RANKING_WEIGHTS = { downloads: 5, visits: 1 } as const;

export const MEDIA_LIMITS = { image: 500 * 1024, video: 10 * 1024 * 1024 } as const;

/** Mã site GoatCounter (phần trước `.goatcounter.com`). `null` = chưa đo lượt truy cập. */
export const GOATCOUNTER_CODE: string | null = null;
