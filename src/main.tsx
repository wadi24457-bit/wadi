window.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); (window as any).__bip = e; window.dispatchEvent(new Event('bipready')); });
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(<App />);
