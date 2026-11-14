import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('回收優惠券表格', () => {
  it('移除貨品編號欄及其輸入框，並保留後續欄位對齊', () => {
    const markup = renderToStaticMarkup(<App />);
    const table = markup.match(/<div class="table-wrap redeemed-table-wrap">([\s\S]*?)<\/table>/)?.[1];

    expect(table).toBeDefined();
    expect(table).not.toContain('<th>貨品編號</th>');
    expect(table).not.toContain('value="SRV0100"');
    expect(table).toContain('<th colSpan="2"></th>');
    expect(table).toContain('回收優惠券');
  });
});

describe('貨品盤點表', () => {
  it('名稱與編號預設為空白並可由使用者填寫', () => {
    const markup = renderToStaticMarkup(<App />);
    const table = markup.match(/第二部 — 貨品盤點表<\/strong><\/div>[\s\S]*?<table>([\s\S]*?)<\/table>/)?.[1];

    expect(table).toBeDefined();
    expect(table).not.toContain('歸白果粥');
    expect(table).not.toContain('A3511');
    expect(table).toContain('placeholder="貨品名稱"');
    expect(table).toContain('placeholder="貨品編號"');
    expect(table).toContain('aria-label="01 貨品名稱"');
    expect(table).toContain('aria-label="01 貨品編號"');
  });
});
