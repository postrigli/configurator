import React, { useState } from 'react';
import { AppState, CartItem } from '../../types';
import { buildWiring } from '../../wiring/model';
import { makePdfFile, savePdf, shareFile, downloadFile, pdfName } from '../savePdf';

export const useCartActions = (
  items: CartItem[],
  appState: AppState,
  customOrderNumber?: string,
) => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingWiring, setIsGeneratingWiring] = useState(false);
  const [readyFile, setReadyFile] = useState<File | null>(null);

  const deliver = async (file: File) => {
    if ((await savePdf(file)) === 'needs-tap') setReadyFile(file);
  };

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const [{ pdf }, { ensurePdfFonts }, { PrintLayout }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../pdfFonts'),
        import('../PrintLayout'),
      ]);
      await ensurePdfFonts();
      const blob = await pdf(
        <PrintLayout items={items} customOrderNumber={customOrderNumber} />,
      ).toBlob();
      await deliver(makePdfFile(blob, pdfName('ectoControl_configurator', customOrderNumber)));
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Произошла ошибка при создании PDF файла.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleDownloadWiring = async () => {
    try {
      setIsGeneratingWiring(true);
      const [{ pdf }, { ensurePdfFonts }, { WiringLayout }, { layoutWiring }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../pdfFonts'),
        import('../WiringLayout'),
        import('../../wiring/layout'),
      ]);
      await ensurePdfFonts();
      const model = buildWiring(appState, items);
      const layout = layoutWiring(model);
      const orderNumber =
        customOrderNumber && customOrderNumber.trim() !== '' ? customOrderNumber : 'б/н';
      const blob = await pdf(
        <WiringLayout model={model} layout={layout} orderNumber={orderNumber} />,
      ).toBlob();
      await deliver(
        makePdfFile(blob, pdfName('ectoControl_skhema_podklyucheniya', customOrderNumber)),
      );
    } catch (error) {
      console.error('Error generating wiring PDF:', error);
      alert('Произошла ошибка при создании схемы подключения.');
    } finally {
      setIsGeneratingWiring(false);
    }
  };

  const handleOrder = () => {
    const cartIds: string[] = [];
    items.forEach(item => {
      if (item.cartId) {
        for (let i = 0; i < item.quantity; i++) {
          cartIds.push(item.cartId);
        }
      }
    });

    if (cartIds.length > 0) {
      const url = `https://ectocontrol.ru/cart/?add=${cartIds.join(',')}`;
      window.open(url, '_blank');
    } else {
      alert('В корзине нет товаров для заказа через сайт.');
    }
  };

  const ReadyFileModal = readyFile ? (
    <div
      className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-[60] p-4"
      onClick={() => setReadyFile(null)}
    >
      <div
        className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="font-bold text-ecto-dark mb-1">Файл готов</div>
        <div className="text-sm text-gray-500 mb-4 break-all">{readyFile.name}</div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className="px-4 py-3 bg-ecto-gold text-white font-bold rounded-xl cursor-pointer"
            onClick={() => {
              const f = readyFile;
              setReadyFile(null);
              shareFile(f).catch(() => {});
            }}
          >
            Поделиться
          </button>
          <button
            type="button"
            className="px-4 py-3 border border-gray-200 rounded-xl font-semibold text-ecto-dark cursor-pointer"
            onClick={() => {
              const f = readyFile;
              setReadyFile(null);
              downloadFile(f);
            }}
          >
            Открыть
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return {
    isGeneratingPDF,
    isGeneratingWiring,
    handleDownloadPDF,
    handleDownloadWiring,
    handleOrder,
    ReadyFileModal,
  };
};
