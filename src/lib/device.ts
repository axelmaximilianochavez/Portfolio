/** A phone or tablet: the main pointer is a finger, not a mouse. Fixed at load. */
export const TOUCH = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
