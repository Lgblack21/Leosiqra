import QRCode from 'qrcode';

export const twoFactorService = {
  generateQRCode: async (uri: string) => {
    try {
      return await QRCode.toDataURL(uri);
    } catch (err) {
      console.error('Failed to generate QR Code:', err);
      throw err;
    }
  },
};
