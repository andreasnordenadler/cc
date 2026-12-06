export type AccountSoloStartSelection = {
  targetId: string;
  activeId: string | null;
  activeStartedAt: string | null;
  isSessionCurrent?: () => boolean;
};

type Confirmation = {
  cancel: () => void;
  confirm: () => Promise<void> | undefined;
};

function sameSelection(current: AccountSoloStartSelection | null, selection: AccountSoloStartSelection) {
  return current?.targetId === selection.targetId && current.activeId === selection.activeId
    && current.activeStartedAt === selection.activeStartedAt && current.isSessionCurrent === selection.isSessionCurrent;
}

// Native Alert callbacks may arrive after a detail closes, its account/run
// changes, or the same button is pressed twice. Bind each to one selection.
export function createAccountSoloStartConfirmation() {
  let current: AccountSoloStartSelection | null = null;
  let pending: symbol | null = null;
  let sending = false;

  function close() {
    current = null;
    pending = null;
  }

  function select(selection: AccountSoloStartSelection) {
    if (!sameSelection(current, selection)) {
      pending = null;
      current = selection;
    }
  }

  function request(expected: AccountSoloStartSelection, start: () => Promise<void>, showConfirmation: (actions: Confirmation) => void) {
    const selection = current;
    if (!selection || !sameSelection(selection, expected) || sending || pending || selection.activeId === selection.targetId || selection.isSessionCurrent?.() === false) return;

    function dispatch() {
      if (current !== selection || sending || selection!.isSessionCurrent?.() === false) return;
      sending = true;
      return (async () => {
        try { await start(); }
        finally { sending = false; }
      })();
    }

    if (!selection.activeId) return dispatch();

    const token = Symbol("account solo replacement");
    pending = token;
    const cancel = () => { if (pending === token) pending = null; };
    const confirm = () => {
      if (pending !== token) return;
      pending = null;
      return dispatch();
    };
    try { showConfirmation({ cancel, confirm }); }
    catch (error) { cancel(); throw error; }
  }

  return { close, select, request };
}
