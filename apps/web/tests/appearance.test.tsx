import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://127.0.0.1:5173' });
for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
  HTMLElement: dom.window.HTMLElement, MutationObserver: dom.window.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true })) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
}
let systemDark = false;
const listeners = new Set<() => void>();
Object.defineProperty(dom.window, 'matchMedia', { value: () => ({ get matches() { return systemDark; }, addEventListener: (_type: string, fn: () => void) => listeners.add(fn), removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn) }) });
const { render, cleanup, fireEvent, waitFor, act } = await import('@testing-library/react');
const { App } = await import('../src/App.js');
const { SessionStore } = await import('../src/lib/session.js');
const { ApiClient } = await import('../src/lib/api.js');

test('ajustes públicos conservan tema, siguen al sistema y presentan planes sin cobrar ni llamar a la API', async () => {
  let calls = 0;
  const session = new SessionStore(dom.window.sessionStorage);
  const client = new ApiClient(session, async () => { calls++; throw new Error('No debe contactar la API'); });
  const mount = () => render(<App session={session} client={client}/>);
  try {
    let view = mount();
    fireEvent.click(view.getByRole('button', { name: 'Ajustes y ayuda' }));
    fireEvent.click(view.getByRole('radio', { name: /Oscuro/ }));
    await waitFor(() => assert.equal(dom.window.document.documentElement.dataset.theme, 'dark'));
    assert.equal(dom.window.localStorage.getItem('marketnear.appearance.v1'), 'dark');
    assert.ok(view.getByRole('heading', { name: 'Impulso' }));
    assert.ok(view.getByText('Planes de pago · Próximamente'));
    assert.equal(view.queryByRole('button', { name: /comprar|pagar|suscribir/i }), null);
    cleanup(); view = mount();
    fireEvent.click(view.getByRole('button', { name: 'Ajustes y ayuda' }));
    assert.equal((view.getByRole('radio', { name: /Oscuro/ }) as HTMLInputElement).checked, true);
    fireEvent.click(view.getByRole('radio', { name: /Automático/ }));
    await act(async () => { systemDark = true; listeners.forEach(fn => fn()); });
    assert.equal(dom.window.document.documentElement.dataset.theme, 'dark');
    await act(async () => { systemDark = false; listeners.forEach(fn => fn()); });
    assert.equal(dom.window.document.documentElement.dataset.theme, 'light');
    assert.equal(calls, 0);
  } finally { cleanup(); dom.window.localStorage.clear(); }
});
