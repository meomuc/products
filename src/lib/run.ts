import { execFile } from 'node:child_process';

export type Run = (command: string, args: string[]) => Promise<{ code: number; output: string }>;

/** Chạy lệnh không qua shell. Thành công trả stdout; lỗi trả cả stderr. Không tìm thấy lệnh là mã 127. */
export const runCommand: Run = (command, args) =>
  new Promise((done) => {
    execFile(command, args, { windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
      // 127 chỉ dành cho "không tìm thấy lệnh"; bị ngắt (hết giờ, tín hiệu) là lỗi thường.
      const code = !error ? 0 : typeof error.code === 'number' ? error.code : error.code === 'ENOENT' ? 127 : 1;
      done({ code, output: code === 0 ? stdout : `${stdout}${stderr}` });
    });
  });
