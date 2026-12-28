import QRCode from 'qrcode';

/**
 * QR untuk authenticator. Kunci dibuat & kode dicek di server (PATCH /api/member/2fa).
 */
export const twoFactorService = {
  /**
   * Generates a QR Code Data URL from an otpauth URI
   */
  generateQRCode: async (uri: string) => {
    try {
      return await QRCode.toDataURL(uri);
    } catch (err) {
      console.error('Failed to generate QR Code:', err);
      throw err;
    }
  },
};
