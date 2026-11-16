import { useContext } from 'react';
import Context from '../store/Context';
import type { StoreValue } from '../types/store';
export const useStore = (): StoreValue => {
    const dataUser = useContext(Context);
    return dataUser;
};
