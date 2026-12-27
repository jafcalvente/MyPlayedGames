import '@testing-library/jest-dom/vitest';

// jsdom does not implement HTMLDialogElement.showModal / close natively
if (typeof HTMLDialogElement !== 'undefined') {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
      if (returnValue !== undefined) this.returnValue = returnValue;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

// jsdom does not implement the Popover API natively
if (typeof HTMLElement !== 'undefined' && !('showPopover' in HTMLElement.prototype)) {
  const proto = HTMLElement.prototype as HTMLElement & {
    showPopover: () => void;
    hidePopover: () => void;
    togglePopover: (force?: boolean) => boolean;
  };
  proto.showPopover = function showPopover() {
    this.classList.add(':popover-open');
  };
  proto.hidePopover = function hidePopover() {
    this.classList.remove(':popover-open');
  };
  proto.togglePopover = function togglePopover(force?: boolean) {
    const open = force ?? !this.classList.contains(':popover-open');
    if (open) this.classList.add(':popover-open');
    else this.classList.remove(':popover-open');
    return open;
  };
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest?.('[popovertarget]') as HTMLElement | null;
    if (!trigger) return;
    const id = trigger.getAttribute('popovertarget');
    if (!id) return;
    const panel = document.getElementById(id) as (HTMLElement & { togglePopover?: () => void }) | null;
    panel?.togglePopover?.();
  });
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
