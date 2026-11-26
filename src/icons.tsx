import React from 'react';

const PATHS: Record<string, string> = {
    home: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6',
    translate: 'M4 5h9M8.5 3v2c0 4-2.5 7-5 8.5M6 8c1 2.5 3.5 5 6.5 6M11 21l4.5-10L20 21m-7.5-3h6',
    mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4m-3 0h6',
    doc: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5m-5 4h5',
    book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5',
    star: 'm12 3 2.7 5.6 6.3.9-4.5 4.3 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9z',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 3',
    gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8 3.5-.1 1 2 1.5-2 3.4-2.3-1-1.7 1.5L15.4 21H8.6l-.5-2.6-1.7-1.5-2.3 1-2-3.4 2-1.5a8 8 0 0 1 0-2l-2-1.5 2-3.4 2.3 1L8.6 5.6 9.1 3h5.8l.5 2.6 1.7 1.5 2.3-1 2 3.4-2 1.5z',
    swap: 'M7 4 3 8l4 4M3 8h14m4 8-4-4m4 4-4 4m4-4H7',
    speaker: 'M4 9v6h4l5 4V5L8 9H4zm12.5-.5a4.5 4.5 0 0 1 0 7M19 5.5a8.5 8.5 0 0 1 0 13',
    copy: 'M9 9h11v12H9zM5 15H4V3h11v1',
    share: 'M12 3v12m0-12L8 7m4-4 4 4M5 12v9h14v-9',
    trash: 'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    x: 'M6 6l12 12M18 6 6 18',
    check: 'm5 12 5 5 9-11',
    moon: 'M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z',
    sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5v2m0 16v2M3 12H1m22 0h-2M5 5 3.6 3.6M20.4 20.4 19 19M5 19l-1.4 1.4M20.4 3.6 19 5',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-9 9h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
    spark: 'M12 2v6m0 8v6M2 12h6m8 0h6m-5-7-4 4m-2 6-4 4m14 0-4-4m-2-6L19 5',
    camera: 'M4 8h3l2-3h6l2 3h3v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-7 8-7s8 3 8 7',
    play: 'M8 5v14l11-7z',
    pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
};

export function Icon({ name, size = 20, filled = false }: { name: keyof typeof PATHS | string; size?: number; filled?: boolean }) {
    return <svg className="tr-icon" width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name] || ''} /></svg>;
}
