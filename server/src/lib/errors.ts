/* Bentuk galat yang seragam untuk seluruh API.

   Satu amplop supaya js/api.js di sisi klien tidak perlu menebak-nebak:

     { error: "pesan untuk ditampilkan", fields?: { email: "..." } }

   `fields` sengaja ada. Halaman-halaman di situs ini sudah punya Validator yang
   bisa menempelkan pesan galat tepat di bawah isian yang salah; dengan bentuk
   ini galat dari server bisa memakai jalur yang sama persis, jadi kesalahan
   yang cuma bisa diketahui server ("email sudah terdaftar") muncul di tempat
   yang sama dengan kesalahan yang ketahuan di peramban. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>
  ) {
    super(message);
  }
}

export const galat = (status: number, pesan: string, fields?: Record<string, string>) =>
  new HttpError(status, pesan, fields);

/* Express 5 sudah meneruskan promise yang ditolak ke penangan galat, tapi
   pembungkus ini membuat maksudnya terbaca di tiap rute. */
export const bungkus =
  <T extends (...a: any[]) => Promise<any>>(fn: T) =>
  (req: any, res: any, next: any) =>
    Promise.resolve(fn(req, res, next)).catch(next);
