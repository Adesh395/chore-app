import React, { createContext, useContext, useReducer, useEffect, useState } from 'react';
import { loadState, saveState } from '../utils/storage';

const INITIAL = { members: [], chores: [], completions: {} };

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function reducer(state, action) {
  switch (action.type) {

    case 'LOAD':
      return action.payload;

    // ── Members ──────────────────────────────────────────────────────────────
    case 'ADD_MEMBER':
      return { ...state, members: [...state.members, { id: uid(), ...action.payload }] };

    case 'REMOVE_MEMBER': {
      const id = action.payload;
      return {
        ...state,
        members: state.members.filter(m => m.id !== id),
        chores:  state.chores.map(c => ({
          ...c,
          assignees: (c.assignees || []).filter(a => a !== id),
        })),
      };
    }

    // ── Chores ───────────────────────────────────────────────────────────────
    case 'ADD_CHORE':
      return { ...state, chores: [...state.chores, { id: uid(), ...action.payload }] };

    case 'UPDATE_CHORE':
      return {
        ...state,
        chores: state.chores.map(c =>
          c.id === action.payload.id ? { ...c, ...action.payload } : c,
        ),
      };

    case 'DELETE_CHORE': {
      const id = action.payload;
      const completions = { ...state.completions };
      Object.keys(completions).forEach(k => {
        if (k.startsWith(id + '-')) delete completions[k];
      });
      return { ...state, chores: state.chores.filter(c => c.id !== id), completions };
    }

    // ── Completions ──────────────────────────────────────────────────────────
    case 'TOGGLE_COMPLETE': {
      const { key, done } = action.payload;
      const completions = { ...state.completions };
      if (done) completions[key] = true;
      else delete completions[key];
      return { ...state, completions };
    }

    default:
      return state;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [ready, setReady]  = useState(false);

  // Load persisted state once on mount
  useEffect(() => {
    loadState().then(saved => {
      if (saved) dispatch({ type: 'LOAD', payload: saved });
      setReady(true);
    });
  }, []);

  // Persist on every change (after initial load)
  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  if (!ready) return null;

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
