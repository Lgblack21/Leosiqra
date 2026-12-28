import { cloudflareApi } from '../cloudflare-api';
import { kirimSusulan } from '../offline/antrean';

export const attachmentService = {
  async link(attachmentId: string | null | undefined, transactionId: string | null | undefined) {
    if (!attachmentId || !transactionId) return;
    try {
      await kirimSusulan(transactionId, `/api/member/attachments/${attachmentId}/link`, 'POST', { transactionId });
    } catch (e) {
      console.warn('Lampiran struk tidak tertaut:', e);
    }
  },

  async list() {
    const res = await cloudflareApi<{ items: { id: string; transaction_id: string }[] }>('/api/member/attachments');
    return res.items;
  },

  url: (attachmentId: string) => `/api/member/attachments/${attachmentId}`,
};
