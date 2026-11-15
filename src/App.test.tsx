import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import App, { Records } from './App';
import TemplateConfig from './TemplateConfig';
import type { AuditRecord } from './reportRecords';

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

describe('模板配置中心盤點項目', () => {
  it('以模板配置的盤點項目清單渲染現金表格', () => {
    const markup = renderToStaticMarkup(<App />);
    const rows = markup.match(/<div class="table-wrap cash-table-wrap">([\s\S]*?)<\/table>/)?.[1];

    expect(rows).toBeDefined();
    expect(rows?.match(/<th>P1 \(\$\)<\/th>/g)).toHaveLength(3);
    expect(rows?.match(/<th>P2 \(\$\)<\/th>/g)).toHaveLength(3);
    expect(rows).toContain('placeholder="P1 ($)"');
    expect(rows).toContain('placeholder="P2 ($)"');
    expect(rows).toContain('placeholder="夾萬 ($)"');
    expect(rows).toContain('placeholder="單據 ($)"');
    expect(rows).toContain('記錄實盤收銀機現金');
    expect(rows).toContain('信用卡單(VISA及MASTER)');
    expect(rows).toContain('應有銀頭');
    expect(rows).toContain('應有夾萬零用現金');
    expect(rows?.match(/<tr/g)).toHaveLength(6);
  });

  it('銀頭與夾萬項目分行顯示，並將兩項輸入、差異和原因合併排列', () => {
    const markup = renderToStaticMarkup(<App />);
    const table = markup.match(/<div class="table-wrap cash-table-wrap">([\s\S]*?)<\/table>/)?.[1];
    const bodyRows = table?.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1].match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? [];
    const floatRow = bodyRows.find((row) => row.includes('應有銀頭'));
    const safeRow = bodyRows.find((row) => row.includes('應有夾萬零用現金'));

    expect(floatRow).toBeDefined();
    expect(safeRow).toBeDefined();
    expect(floatRow).toMatch(/<td[^>]*rowSpan="2"[^>]*><span class="fixed-amount">\$3,000<\/span><\/td>/);
    expect(floatRow).toMatch(/<td[^>]*colSpan="2"[^>]*rowSpan="2"[^>]*class="muted-cell cash-shared-na">N\/A<\/td>/);
    expect(floatRow).not.toContain('placeholder="銀頭 ($)"');
    expect(floatRow).not.toContain('<input type="number" value=""/>');
    expect(floatRow).not.toContain('銀頭：');
    expect(floatRow).not.toContain('夾萬：');
    expect(floatRow).toContain('placeholder="P1 ($)"');
    expect(floatRow).toContain('placeholder="P2 ($)"');
    expect(floatRow).toContain('placeholder="夾萬 ($)"');
    expect(floatRow).toContain('placeholder="單據 ($)"');
    expect(floatRow).toContain('class="cash-multi-differences"');
    expect(floatRow).toContain('<td rowSpan="2"><input value=""/></td>');
    expect(safeRow).not.toContain('fixed-amount');
    expect(safeRow).not.toContain('muted-cell">N/A');
    expect(safeRow).not.toContain('cash-multi-inputs');
    expect(safeRow).not.toContain('cash-multi-differences');
  });

  it('提供三類盤點項目的名稱/編號編輯和新增刪除控制', () => {
    const markup = renderToStaticMarkup(<TemplateConfig
      types={[]}
      setTypes={() => {}}
      newType=""
      setNewType={() => {}}
      notify={() => {}}
      cashItems={[{ id: 'cash', label: '現金項目' }]}
      setCashItems={() => {}}
      onAddCashItem={() => {}}
      onRemoveCashItem={() => {}}
      coupons={[{ name: '會員卡', code: 'EE0001' }]}
      redeemed={[{ name: '回收券', code: 'SRV0001' }]}
      onAddCoupon={() => {}}
      onAddRedeemed={() => {}}
      onRemoveCoupon={() => {}}
      onRemoveRedeemed={() => {}}
      onChangeCoupon={() => {}}
      onChangeRedeemed={() => {}}
    />);

    expect(markup).toContain('現金盤點項目');
    expect(markup).toContain('現金項目');
    expect(markup).toContain('優惠券及會員卡項目');
    expect(markup).toContain('會員卡');
    expect(markup).toContain('EE0001');
    expect(markup).toContain('回收優惠券項目');
    expect(markup).toContain('回收券');
    expect(markup).toContain('SRV0001');
    expect(markup).toContain('新增現金盤點項目');
    expect(markup).toContain('新增優惠券及會員卡項目');
    expect(markup).toContain('新增回收優惠券項目');
    expect(markup).toContain('刪除現金盤點項目 1');
    expect(markup).toContain('刪除優惠券及會員卡項目 1');
    expect(markup).toContain('刪除回收優惠券項目 1');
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

describe('異常提示', () => {
  it('不顯示需要跟進的橫幅提示', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).not.toContain('需要跟進');
    expect(markup).not.toContain('查看異常');
    expect(markup).not.toContain('處待處理異常');
    expect(markup).not.toContain('項異常待處理');
    expect(markup).not.toContain('請完成原因說明後提交');
    expect(markup).not.toContain('目前沒有異常');
  });
});

describe('巡查頁面標題', () => {
  it('標題置中並移除上方兩行小字', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('class="hero audit-hero"');
    expect(markup).toContain('門舖突擊巡查');
    expect(markup).not.toContain('STORE SURPRISE AUDIT');
    expect(markup).not.toContain('連鎖門店審計');
  });
});

describe('品牌名稱', () => {
  it('在導覽列顯示 PatrolFlow', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('<div class="brand-name">PatrolFlow</div>');
  });
});

describe('字體大小與表單導航', () => {
  it('提供字體大小選項，並為每個側邊導航項目提供對應錨點', () => {
    const markup = renderToStaticMarkup(<App />);
    const targets = [
      'basic-info',
      'cash-count',
      'coupon-inventory',
      'redeemed-inventory',
      'product-inventory',
      'follow-up',
      'fridge-temperature',
    ];

    expect(markup).toContain('aria-label="字體大小"');
    expect(markup).toMatch(/<option value="normal"[^>]*>標準（100%）<\/option>/);
    expect(markup).toMatch(/<option value="large"[^>]*>較大（115%）<\/option>/);
    expect(markup).toMatch(/<option value="larger"[^>]*>特大（130%）<\/option>/);
    expect(markup).toContain('aria-label="巡查表單導航"');
    for (const target of targets) {
      expect(markup).toContain(`href="#${target}"`);
      expect(markup).toContain(`id="${target}"`);
    }
  });

  it('按比例調整所有明確設定的文字大小，並在iPad寬度改用橫向分區導航', () => {
    const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

    expect(styles).toContain('.app-shell[data-text-size="large"]{--text-scale:1.15}');
    expect(styles).toContain('.app-shell[data-text-size="larger"]{--text-scale:1.3}');
    expect(styles).toContain('font-size:calc(10px * var(--text-scale,1))');
    expect(styles).toContain('@media(max-width:900px){.audit-layout{display:block');
  });
});

describe('差異顯示樣式', () => {
  it('不以紅色背景或文字強調差異項目', () => {
    const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

    expect(styles).toMatch(/\.issue-row\{background:transparent!important\}/);
    expect(styles).toMatch(/\.diff\.bad\{background:transparent;color:#526d7a!important;padding:0;border-radius:0\}/);
  });
});

describe('歷史巡查報告列表', () => {
  it('顯示指定的欄位並呈現已提交報告', () => {
    const record: AuditRecord = {
      id: 'report-1',
      store: '414-美孚',
      date: '2026-11-14',
      auditor: 'Minky',
      manager: '陳店長',
      inspectionTime: '09:00 至 10:00',
      staffOnDuty: '阿明 / 3人',
      count: 1,
      status: '已完成',
      payload: {
        metadata: { template_code: 'STORE_SURPRISE_AUDIT', version: '2026.11', created_at: '2026-11-14T00:00:00.000Z' },
        audit_report: { store_code: '414-美孚', audit_date: '2026-11-14', store_manager: '陳店長', auditor_name: 'Minky', audit_time_range: '09:00 至 10:00', staff_on_duty: '阿明 / 3人', anomaly_count: 1, status: 'SUBMITTED' },
        sections: {},
      },
    };
    const markup = renderToStaticMarkup(<Records records={[record, { ...record, id: 'report-2', status: '草稿' }]} error="" filter="" setFilter={() => {}} onSelect={() => {}} />);

    expect(markup).toContain('<th>分店名稱</th><th>巡查日期</th><th>分店負責人</th><th>巡查員姓名</th><th>檢查時間</th><th>當值負責人及人數</th><th>狀態</th><th>操作</th>');
    expect(markup).toContain('2026-11-14');
    expect(markup).toContain('414-美孚');
    expect(markup).toContain('Minky');
    expect(markup).toContain('陳店長');
    expect(markup).toContain('09:00 至 10:00');
    expect(markup).toContain('阿明 / 3人');
    expect(markup).toContain('已完成');
    expect(markup).toContain('草稿');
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
