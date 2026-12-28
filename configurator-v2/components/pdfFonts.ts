import { Font } from '@react-pdf/renderer';

let fontsPromise: Promise<void> | null = null;

/**
 * Registers Cyrillic Roboto fonts for @react-pdf/renderer once per session.
 * Checks local server fonts first and falls back to CDN if unreachable.
 */
export const ensurePdfFonts = (): Promise<void> => {
  if (fontsPromise) return fontsPromise;

  fontsPromise = (async () => {
    const regularPrimary = '/download/images_resized/fonts/Roboto-Regular.ttf';
    const regularFallback = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Regular.ttf';
    const mediumPrimary = '/download/images_resized/fonts/Roboto-Medium.ttf';
    const mediumFallback = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Medium.ttf';

    let regularSrc = regularPrimary;
    let mediumSrc = mediumPrimary;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(regularPrimary, { method: 'HEAD', signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) {
        regularSrc = regularFallback;
        mediumSrc = mediumFallback;
      }
    } catch (e) {
      console.warn('ectoControl local font file is unavailable, falling back to CDN:', e);
      regularSrc = regularFallback;
      mediumSrc = mediumFallback;
    }

    Font.register({
      family: 'Roboto',
      fonts: [
        { src: regularSrc, fontWeight: 'normal' },
        { src: mediumSrc, fontWeight: 'bold' },
      ],
    });
  })();

  return fontsPromise;
};
