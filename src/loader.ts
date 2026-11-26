export function loadScript(src: string, timeoutMs = 30000): Promise<void> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src="' + src + '"]');
        if (existing) { resolve(); return; }
        const el = document.createElement('script');
        el.src = src;
        el.async = true;
        const timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
        el.onload = () => { clearTimeout(timer); resolve(); };
        el.onerror = () => { clearTimeout(timer); reject(new Error('load failed')); };
        document.head.appendChild(el);
    });
}

export async function loadTesseract(): Promise<any> {
    const w = window as any;
    if (w.Tesseract) return w.Tesseract;
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js', 60000);
    return (window as any).Tesseract;
}

export async function loadPdfjs(): Promise<any> {
    const w = window as any;
    if (w.pdfjsLib) return w.pdfjsLib;
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 60000);
    const lib = (window as any).pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    return lib;
}
