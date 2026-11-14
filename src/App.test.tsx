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

describe('優惠券及會員卡盤點指引', () => {
  it('將指引名稱顯示在卡片頂部，與第一條內容分開', () => {
    const markup = renderToStaticMarkup(<App />);
    const guidance = markup.match(/<div class="guidance guidance-coupon">([\s\S]*?)<\/div><div class="table-wrap">/)?.[1];

    expect(guidance).toBeDefined();
    expect(guidance).toContain('優惠券及會員卡盤點指引');
    expect(guidance).toContain('列印現存貨量報表，並記錄有關優惠券及會員的POS機數。');
    expect(guidance).not.toContain('POS機數。優惠券及會員卡盤點指引');
  });
});

describe('巡查基本資料', () => {
  it('以起訖時間選擇器及可重用的欄位建議輸入', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('type="time" aria-label="檢查開始時間"');
    expect(markup).toContain('type="time" aria-label="檢查結束時間"');
    expect(markup).toContain('list="suggestions-store"');
    expect(markup).toContain('list="suggestions-manager"');
    expect(markup).toContain('list="suggestions-auditor"');
    expect(markup).toContain('list="suggestions-staff"');
    expect(markup).toContain('<datalist id="suggestions-store">');
    expect(markup).toContain('<datalist id="suggestions-manager">');
    expect(markup).toContain('<datalist id="suggestions-auditor">');
    expect(markup).toContain('<datalist id="suggestions-staff">');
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

describe('雪櫃溫度記錄', () => {
  it('取消溫控模式及自動狀態，改為逐支溫度計手動判斷並提供單選類型', () => {
    const markup = renderToStaticMarkup(<App />);
    const card = markup.match(/<article class="fridge-card">([\s\S]*?)<\/article>/)?.[1];

    expect(card).toBeDefined();
    expect(card).not.toContain('溫控模式');
    expect(card).not.toContain('fridge-fail');
    expect(card).not.toContain('badge pass');
    expect(card).toContain('aria-label="外置溫度計是否合格"');
    expect(card).toContain('aria-label="內置溫度計是否合格"');
    expect(card).toContain('雪櫃類型（單選）');
    expect(card).toContain('role="group"');
    expect(card).toContain('aria-pressed="false"');
    expect(card).toContain('不銹鋼平台');
    expect(card).toContain('上下門不銹鋼');
    expect(card).toContain('四門不銹鋼');
    expect(card).toContain('迷你冰箱');
    expect(card).toContain('雪房');
    expect(card).toContain('不銹鋼低溫櫃');
    expect(card).toContain('單門低溫櫃');
  });
});
