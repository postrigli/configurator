import React from 'react';

interface ComplexSystemModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: string;
}

const SALES_CHANNELS = [
  {
    label: 'Telegram-чат',
    href: 'https://t.me/ectoControl_sales',
    className: 'bg-[#229ED9] hover:bg-[#1c8cc2] text-white',
  },
  {
    label: 'Max-чат',
    href: 'https://max.ru/u/f9LHodD0cOJL8WsYywWto2HjW43SlRfdEbTr-9TZJ8cMd4yhd5VXLJrzWUY',
    className: 'bg-[#5B4BFF] hover:bg-[#493ae6] text-white',
  },
  {
    label: 'WhatsApp-чат',
    href: 'https://api.whatsapp.com/send?phone=74952152269',
    className: 'bg-[#25D366] hover:bg-[#1fb858] text-white',
  },
] as const;

export const ComplexSystemModal: React.FC<ComplexSystemModalProps> = ({ isOpen, onClose, reason }) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 no-print"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 text-left relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-ecto-dark hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex items-center gap-3 mb-4 pr-6">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-ecto-dark leading-snug">
            Сложная конфигурация системы
          </h3>
        </div>

        <p className="text-sm text-gray-600 leading-relaxed mb-3">
          Ваша конфигурация превышает стандартные лимиты онлайн-конфигуратора (до 3 блоков ectoControl v.4.0).
          Чтобы правильно подобрать оборудование, распределить линии и избежать ошибок при монтаже,
          обратитесь к нашим инженерам и менеджерам в отдел продаж — мы подготовим расчёт под ваш объект.
        </p>

        {reason && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 mb-4">
            {reason}
          </div>
        )}

        <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-4 mb-4 space-y-2 text-sm">
          <div className="font-semibold text-ecto-dark">Контакты отдела продаж</div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-700">
            <a href="tel:+74952152269" className="font-medium hover:text-ecto-gold transition-colors">
              +7 (495) 215-22-69
            </a>
            <a href="tel:88005552269" className="font-medium hover:text-ecto-gold transition-colors">
              8 (800) 555-22-69
            </a>
          </div>
          <div className="text-gray-600">
            Эл. почта:{' '}
            <a href="mailto:info@ectostroy.ru" className="font-medium text-ecto-dark hover:text-ecto-gold transition-colors">
              info@ectostroy.ru
            </a>
          </div>
          <div className="text-xs text-gray-500 pt-1 border-t border-gray-200/70">
            Режим работы: понедельник – пятница, с 9:00 до 19:00
          </div>
        </div>

        <div className="mb-5">
          <div className="text-xs font-medium text-gray-500 mb-2">Написать в мессенджер:</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SALES_CHANNELS.map((channel) => (
              <a
                key={channel.label}
                href={channel.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors shadow-sm ${channel.className}`}
              >
                {channel.label}
              </a>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full px-5 py-2.5 bg-ecto-dark hover:bg-black text-white font-semibold text-sm rounded-xl transition-colors"
        >
          Понятно
        </button>
      </div>
    </div>
  );
};
