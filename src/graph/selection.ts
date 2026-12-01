import {createContext, useContext} from 'react';

// Selects a node (and clears any node/edge selection). Provided by App, which
// owns the graph state.
export const SelectionContext = createContext<(id: string) => void>(() => {});

export const useSelectNode = () => useContext(SelectionContext);
