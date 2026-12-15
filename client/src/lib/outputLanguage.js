import { useSyncExternalStore } from "react";

import { DEFAULT_LANGUAGE, getLanguage } from "../data/languages";

/**
 * Tiny global store for the "AI reply language" shared by all modules.
 *
 * A store (rather than React context) keeps every module header and the
 * composer in sync instantly, survives navigation, and persists the choice
 * in localStorage without any extra provider wiring.
 */
const STORAGE_KEY = "ladora.output-language";

const readInitial = () => {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;

  try {
    return getLanguage(window.localStorage.getItem(STORAGE_KEY)).code;
  } catch {
    return DEFAULT_LANGUAGE;
  }
};

let current = readInitial();
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getOutputLanguage = () => current;

export const setOutputLanguage = (value) => {
  const next = getLanguage(value).code;
  if (next === current) return;

  current = next;

  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage may be blocked; the in-memory choice still applies */
  }

  listeners.forEach((listener) => listener());
};

export const useOutputLanguage = () =>
  useSyncExternalStore(subscribe, getOutputLanguage, () => DEFAULT_LANGUAGE);
