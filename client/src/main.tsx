import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { publicRoutes } from './Routes/index';

import { Provider } from './store/Provider';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import Messger from './Components/Messger/Messger'; // TODO(ts): import có sẵn nhưng không dùng trong main; giữ để không đổi hành vi, bỏ `.jsx` cho khớp Messger.tsx (U23)

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider>
            <Router>
                <Routes>
                    {publicRoutes.map((item, index) => {
                        return <Route key={index} path={item.path} element={item.component} />;
                    })}
                </Routes>
            </Router>
        </Provider>
    </StrictMode>,
);
