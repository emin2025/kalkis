import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';

import { startApp } from './app/shell';
import { createViews } from './app/views';

const root = document.getElementById('app');
if (!root) throw new Error('Uygulama kökü (#app) bulunamadı.');

startApp(root, createViews());
