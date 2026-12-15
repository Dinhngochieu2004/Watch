import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { publicRoutes } from './Routes/index';

import { Provider } from './store/Provider';
import './App.css';
import { antdTheme } from './theme/antdTheme';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ConfigProvider theme={antdTheme} locale={viVN}>
            <Provider>
                <Router>
                    <Routes>
                        {publicRoutes.map((item, index) => {
                            return <Route key={index} path={item.path} element={item.component} />;
                        })}
                    </Routes>
                </Router>
            </Provider>
        </ConfigProvider>
    </StrictMode>,
);
