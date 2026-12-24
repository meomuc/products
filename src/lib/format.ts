const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

export const formatSize = (bytes: number) => `${decimal.format(bytes / 1024 / 1024)} MB`;

/** `2026-10-14` → `14/10/2026`, không phụ thuộc múi giờ. */
export const formatDate = (isoDate: string) => isoDate.slice(0, 10).split('-').reverse().join('/');

export const formatCount = (value: number) => decimal.format(value);
