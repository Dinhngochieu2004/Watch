import { createContext } from 'react';
import type { StoreValue } from '../types/store';

// TODO(ts): khi bật strict, đổi thành StoreValue | undefined
const Context = createContext<StoreValue>(undefined);

export default Context;
