import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';
import './styles/form.css';
import './features/checklist/checklist.css';
import './features/flightlog/flightlog.css';
import './features/fleet/fleet.css';
import './features/home/home.css';

import { startApp } from './app/shell';
import { createStores } from './app/stores';
import { createViews } from './app/views';

const root = document.getElementById('app');
if (!root) throw new Error('Uygulama kökü (#app) bulunamadı.');

startApp(root, createViews(createStores()));
