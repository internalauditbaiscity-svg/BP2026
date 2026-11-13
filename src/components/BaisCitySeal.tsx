import React, { useState } from 'react';

const OFFICIAL_BAIS_CITY_SEAL_SRC = '/assets/aistudio/Bais_City_Seal_05efb48a.png';

interface BaisCitySealProps {
  variant?: 'login' | 'header';
  className?: string;
}

export const BaisCitySeal: React.FC<BaisCitySealProps> = ({
  variant = 'header',
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  const frameClasses =
    variant === 'login'
      ? 'w-20 h-20 rounded-full overflow-hidden border border-white/80 shadow-lg mx-auto mb-3 shrink-0 flex items-center justify-center'
      : 'w-10 h-10 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs shrink-0 flex items-center justify-center';

  if (hasError) {
    return (
      <div
        className={`${frameClasses} bg-gradient-to-br from-blue-950 to-slate-900 text-amber-300 font-black select-none ${className}`}
        role="img"
        aria-label="Official Seal of Bais City, Negros Oriental"
      >
        <div className="text-center leading-none">
          <span className={variant === 'login' ? 'text-xs tracking-wider block' : 'text-[9px] tracking-wider block'}>
            BAIS
          </span>
          {variant === 'login' && (
            <span className="text-[9px] text-amber-100/80 font-bold tracking-widest mt-0.5 block">
              OFFICIAL SEAL
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${frameClasses} bg-white p-0.5 ${className}`}>
      <img
        src={OFFICIAL_BAIS_CITY_SEAL_SRC}
        alt="Official Seal of Bais City, Negros Oriental"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
};
