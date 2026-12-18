import { copyText } from '../core/clipboard.js';
import { el } from '../core/dom.js';
import { showToast } from '../core/toast.js';
import { pagerText } from '../domain/format.js';

export function createToolbar({ onHome, onPrev, onNext }) {
  const home = el('button', { type: 'button', class: 'toolbar__button toolbar__button--home', onclick: onHome }, [
    el('span', { class: 'toolbar__dir', text: '目录' }),
    el('span', { class: 'toolbar__chapter', text: '全书目录' }),
  ]);

  const prev = el('button', {
    type: 'button',
    class: 'toolbar__button',
    onclick: () => {
      const docId = prev.dataset.docId;
      if (docId) onPrev(docId);
    },
  }, [
    el('span', { class: 'toolbar__dir' }),
    el('span', { class: 'toolbar__chapter' }),
  ]);

  const next = el('button', {
    type: 'button',
    class: 'toolbar__button',
    onclick: () => {
      const docId = next.dataset.docId;
      if (docId) onNext(docId);
    },
  }, [
    el('span', { class: 'toolbar__dir' }),
    el('span', { class: 'toolbar__chapter' }),
  ]);

  const copy = el('button', {
    type: 'button',
    class: 'toolbar__button toolbar__button--copy',
    'aria-label': '复制当前页面链接',
    onclick: async () => showToast((await copyText(window.location.href)) ? '链接已复制' : '复制失败，请手动复制地址栏链接'),
  }, [
    el('span', { class: 'toolbar__dir', text: '链接' }),
    el('span', { class: 'toolbar__chapter', text: '复制本页链接' }),
  ]);

  function setButton(button, doc, direction) {
    const text = pagerText(doc, direction);
    button.disabled = !doc;
    button.dataset.docId = doc?.id ?? '';
    button.querySelector('.toolbar__dir').textContent = text.dir;
    button.querySelector('.toolbar__chapter').textContent = text.label;
    button.setAttribute('aria-label', text.aria);
  }

  return {
    el: el('div', { class: 'chapter-bar' }, [
      el('nav', { class: 'toolbar', 'aria-label': '文档导航' }, [home, prev, next, copy]),
    ]),
    update({ prev: prevDoc, next: nextDoc }) {
      setButton(prev, prevDoc, 'prev');
      setButton(next, nextDoc, 'next');
    },
  };
}
