import { createContext, useContext } from 'react';

/** Closes the eyes of every figure below it, whatever its condition. */
export const RestingContext = createContext(false);

export const useAsleep = () => useContext(RestingContext);
