import React, {createContext, useContext, useReducer, useLayoutEffect, useRef} from 'react';
import reducer from './reducer';
import {Alert} from 'react-native';
import {restoreGame, saveGame} from './savedGame';

const store = createContext({});
const {Provider} = store;

export function StateProvider({children}) {
    const [state, dispatch] = useReducer(reducer, undefined, restoreGame);
    const warned = useRef(false);
    useLayoutEffect(() => {
        try {
            saveGame(state);
            warned.current = false;
        } catch {
            if (!warned.current) Alert.alert("Game could not be saved", "Check available storage before closing the app.");
            warned.current = true;
        }
    }, [state.players, state.settings]);
    return <Provider value={{state, dispatch}}>{children}</Provider>;
}

export function useStore() {
    return useContext(store);
}
