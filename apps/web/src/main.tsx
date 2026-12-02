import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import './styles.css';
import './material.css';
import './marketplace.css';
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);

import './refresh.css';
