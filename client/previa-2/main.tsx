import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import PreviewApp from './App';
import './styles.css';
import './readability.css';
import './brand.css';

const root = document.getElementById('preview-root');
if (!root) throw new Error('Entrada da prévia não encontrada.');
createRoot(root).render(<StrictMode><PreviewApp /></StrictMode>);
