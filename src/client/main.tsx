import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles.css';
import './styles/portal.css';
import { App } from './App.tsx';

const rootEl = document.getElementById('app');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
