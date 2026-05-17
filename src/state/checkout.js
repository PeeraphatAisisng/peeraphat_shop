const STORAGE_KEY = 'novastock_checkout_v1';

const defaultState = {
  step: 0,
  promoCode: '',
  appliedPromo: null,
  form: {
    name: '',
    robloxUser: '',
    channel: 'discord',
    note: '',
  },
};

function load() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState, form: { ...defaultState.form } };
    return { ...defaultState, ...JSON.parse(raw), form: { ...defaultState.form, ...JSON.parse(raw).form } };
  } catch {
    return { ...defaultState, form: { ...defaultState.form } };
  }
}

export function createCheckoutStore() {
  let state = load();
  const listeners = new Set();

  function persist() {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    listeners.forEach(fn => fn(state));
  }

  return {
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },

    get() {
      return { ...state, form: { ...state.form } };
    },

    setStep(step) {
      state = { ...state, step: Math.max(0, Math.min(2, step)) };
      persist();
    },

    next() {
      this.setStep(state.step + 1);
    },

    prev() {
      this.setStep(state.step - 1);
    },

    updateForm(patch) {
      state = { ...state, form: { ...state.form, ...patch } };
      persist();
    },

    setPromoCode(code) {
      state = { ...state, promoCode: code?.trim().toUpperCase() ?? '', appliedPromo: null };
      persist();
    },

    setAppliedPromo(promo) {
      state = { ...state, appliedPromo: promo };
      persist();
    },

    reset() {
      state = { ...defaultState, form: { ...defaultState.form } };
      persist();
    },
  };
}
