import { toast } from 'sonner';

export type ToastTone = 'success' | 'notice' | 'warning' | 'error';

export function notify(tone: ToastTone, text: string, highlight?: string): void {
  const message = highlight ? `${highlight} ${text}` : text;
  const duration = tone === 'error' ? 7000 : 4000;

  if (tone === 'success') {
    toast.success(message, { duration });
  } else if (tone === 'error') {
    toast.error(message, { duration });
  } else if (tone === 'warning') {
    toast.warning(message, { duration });
  } else {
    toast.info(message, { duration });
  }
}
