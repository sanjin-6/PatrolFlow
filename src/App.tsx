import { useEffect, useMemo, useState } from 'react';
import { formatTimeRange, getSubmitBlockReason, hasTemperatureFailure, isTimeRangeValid, type TemperatureStatus } from './auditRules';
import { checkDatabaseConnection, fetchAuditRecords, saveAuditDraft, submitAuditReport, type AuditRecord } from './reportRecords';
import TemplateConfig from './TemplateConfig';

type Row = { code: string; name: string; a: string; b: string; c: string; reason: string };
type RedeemedRow = Row & { posP1: string; posP2: string; actualP1: string; actualP2: string };
type Cash = { pos1: string; actual1: string; pos2: string; actual2: string; electronicPos1: string; electronicActual1: string; electronicPos2: string; electronicActual2: string; floatA: string; floatC: string; safeA: string; safeP1: string; safeP2: string; safeCashbox: string; safeReceipt: string; reason: string };
type Fridge = { id: number; location: string; asset: string; type: string; outside: string; outsideStatus: TemperatureStatus; inside: string; insideStatus: TemperatureStatus; note: string };
type SuggestionField = 'store' | 'manager' | 'auditor' | 'staff';
type FieldSuggestions = Record<SuggestionField, string[]>;
type BasicInfo = { store: string; date: string; manager: string; auditor: string; timeStart: string; timeEnd: string; staff: string };
type CashTemplateItem = { id: string; label: string };
type CustomCashRow = { id: string; posP1: string; posP2: string; actualP1: string; actualP2: string; reason: string };

const initialCoupons = [
  ['EE0135', '自家 Club 會員卡(張)'], ['EE0183', '草本禮物卡'], ['EE0185', '草本禮物卡(不連卡套)'], ['EE4140', '自家 Club會員卡(張)-附屬版'], ['EE4377', '熊貓版會員卡'], ['EE4391', '2025年版會員卡'], ['EE4405', '自家 Club 鑽石會員卡連卡套'], ['V0100', '(新)原味滴雞精禮卡'], ['V0101', '鴻福堂健康餐套票(1套10張)'], ['V0298', '$100 現金禮券(張)'], ['V0336', '自家喜慶禮券'], ['V0480', '$20 贈券'], ['V0650', '滴虱目魚精禮卡(5包裝)'], ['V0703', '[舖]$50囍字版結婚禮卡'], ['V0871', '自家湯套票'], ['V0872', '自家涼茶套票'], ['V0878', '原味滴雞精禮卡'], ['V0936', '喜慶禮券(熊貓版24)'], ['V0974', '藥製龜苓膏套票'], ['V1011', '鮑魚粽券 26(張)'], ['V1012', '中山粽券 26(張)'], ['V1013', '黑松露粽券 26(張)'], ['V1014', '陳皮豆沙粽券 26(張)'], ['V1015', '五穀豚肉粽券 26(張)'], ['V1016', '牛肝菌素粽券 26(張)'], ['V1017', '梅菜紹興粽券 26(張)']
];
const initialRedeemed = [['SRV0100', '(新)原味滴雞精禮卡回收'], ['SRV0101', '鴻福堂健康餐套票(1套10張)回收'], ['SRV0259', '自家豬腳薑醋禮券回收'], ['SRV0325', '新龜苓膏券回收(BPD)'], ['SRV0327', '新自家湯回收券(BPD)'], ['SRV0328', '新鮮製飲品回收券(BPD)'], ['SRV0336', '自家喜慶禮券回收'], ['SRV0410', '[Retail]個人版-自家喜慶禮券(張)回收'], ['SRV0411', '[BPD]個人版-自家喜慶禮券(張)回收'], ['SRV0477', '$50 禮卡傳統版券回收'], ['SRV0481', '$10贈券回收'], ['SRV0511', '$20禮卡傳統版券回收'], ['SRV0513', '[Retail]$50 個人版結婚禮卡回收'], ['SRV0529', 'BPD-$50禮券(一本11張)回收'], ['SRV0650', '滴虱目魚精禮卡(5包裝)回收'], ['SRV0703', '$50 囍字版結婚禮卡回收'], ['SRV0829', 'BPD-杞子醬汁燒賣套票10張1本(回收)'], ['SRV0871', '自家湯套票回收'], ['SRV0872', '自家涼茶套票回收'], ['SRV0878', '原味滴雞精禮卡回收'], ['SRV0936', '喜慶禮券(熊貓版24)回收'], ['SRV0974', '藥製龜苓膏套票回收'], ['SRV0943', 'BPD-$50 禮券(伊利沙伯醫院)回收']];
const products = Array.from({ length: 5 }, () => ['', '']);
const fridgeTypes = ['雙趟門', '掩門', '開口', '單門', '不銹鋼', '不銹鋼平台', '上下門不銹鋼', '四門不銹鋼', '雪糕櫃', '迷你雪櫃', '迷你冰箱', '雪房', '不銹鋼低溫櫃', '單門低溫櫃', '蛋糕櫃', '其他'];
const initialCashItems: CashTemplateItem[] = [
  { id: 'cash', label: '記錄實盤收銀機現金 及 交易款項報表中現金的結存金額（如不相符，寫出差異原因）' },
  { id: 'electronic', label: '記錄實盤信用卡單(VISA及MASTER)、支付寶、微信及外賣速遞平台(FOOD PANDA、DELIVEROO及美團)的收款記錄 及 交易款項報表結存金額' },
  { id: 'float', label: '取得財務記錄門店應有銀頭 及 門店實際持有數量（如不相符，寫出差異原因）' },
  { id: 'safe', label: '取得財務記錄門店應有夾萬零用現金 及 門店實際持有數量（如不相符，寫出差異原因）' }
];
const today = new Date().toISOString().slice(0, 10);
const makeRows = (items: string[][]): Row[] => items.map(([code, name]) => ({ code, name, a: '', b: '', c: '', reason: '' }));
const makeRedeemedRows = (items: string[][]): RedeemedRow[] => items.map(([code, name]) => ({ code, name, a: '', b: '', c: '', reason: '', posP1: '', posP2: '', actualP1: '', actualP2: '' }));
const num = (value: string) => Number.parseFloat(value) || 0;
const diff = (row: Row) => num(row.b) + num(row.c) - num(row.a);
const emptyFieldSuggestions = (): FieldSuggestions => ({ store: [], manager: [], auditor: [], staff: [] });
const suggestionsStorageKey = 'patrolflow_field_suggestions';
const fontSizeStorageKey = 'patrolflow_font_size';
type FontSizeChoice = 'normal' | 'large' | 'larger';

function isFontSizeChoice(value: string): value is FontSizeChoice {
  return value === 'normal' || value === 'large' || value === 'larger';
}

function getInitialFontSize(): FontSizeChoice {
  if (typeof window === 'undefined') return 'normal';
  const saved = window.localStorage.getItem(fontSizeStorageKey);
  return saved && isFontSizeChoice(saved) ? saved : 'normal';
}

function isFieldSuggestions(value: unknown): value is FieldSuggestions {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<Record<SuggestionField, unknown>>;
  return (['store', 'manager', 'auditor', 'staff'] as const).every((key) => Array.isArray(record[key]) && record[key].every((item) => typeof item === 'string'));
}

function Guidance({ children, open, onToggle, tone = 'teal', title = '操作指引' }: { children: React.ReactNode; open: boolean; onToggle: () => void; tone?: string; title?: string }) {
  return <div className={`guidance guidance-${tone}`}><div className="guidance-head"><span>ⓘ {title}</span><button onClick={onToggle}>{open ? '收起' : '展開'}⌃</button></div>{open && <div className="guidance-body">{children}</div>}</div>;
}
function Section({ title, eyebrow, children, action, id }: { title: string; eyebrow?: string; children: React.ReactNode; action?: React.ReactNode; id?: string }) {
  const hasHeading = Boolean(title || eyebrow || action);
  return <section id={id} className="panel">{hasHeading && <div className="section-title">{(eyebrow || title) && <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}{title && <h2>{title}</h2>}</div>}{action}</div>}{children}</section>;
}
function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) { return <label className={wide ? 'field wide' : 'field'}><span>{label}</span>{children}</label>; }
function Input(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} />; }
function SuggestedInput({ field, suggestions, onRemember, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { field: SuggestionField; suggestions: string[]; onRemember: (field: SuggestionField, value: string) => void }) {
  const listId = `suggestions-${field}`;
  return <><Input {...props} list={listId} onBlur={(event) => onRemember(field, event.currentTarget.value)} /><datalist id={listId}>{suggestions.map((value) => <option key={value} value={value} />)}</datalist></>;
}

export default function App() {
  const [view, setView] = useState<'audit' | 'records' | 'config'>('audit');
  const [fontSize, setFontSize] = useState<FontSizeChoice>(getInitialFontSize);
  const [guide, setGuide] = useState<Record<string, boolean>>({ header: true, cash: true, coupon: true, redeemed: true, product: true, fridge: true });
  const [basic, setBasic] = useState<BasicInfo>({ store: '414-美孚', date: today, manager: '', auditor: 'Minky', timeStart: '', timeEnd: '', staff: '' });
  const [fieldSuggestions, setFieldSuggestions] = useState<FieldSuggestions>(emptyFieldSuggestions);
  const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);
  const [cash, setCash] = useState<Cash>({ pos1: '', actual1: '', pos2: '', actual2: '', electronicPos1: '', electronicActual1: '', electronicPos2: '', electronicActual2: '', floatA: '3000', floatC: '', safeA: '3000', safeP1: '', safeP2: '', safeCashbox: '', safeReceipt: '', reason: '' });
  const [cashItems, setCashItems] = useState(initialCashItems);
  const [customCashRows, setCustomCashRows] = useState<CustomCashRow[]>([]);
  const [coupons, setCoupons] = useState<Row[]>(makeRows(initialCoupons));
  const [redeemed, setRedeemed] = useState<RedeemedRow[]>(makeRedeemedRows(initialRedeemed));
  const [productRows, setProductRows] = useState<Row[]>(makeRows(products));
  const [randomProducts, setRandomProducts] = useState<Row[]>([]);
  const [fridges, setFridges] = useState<Fridge[]>([{ id: 1, location: '舖面雪櫃', asset: '', type: '', outside: '', outsideStatus: '', inside: '', insideStatus: '', note: '' }]);
  const [followUp, setFollowUp] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [recordsError, setRecordsError] = useState('');
  const [databaseStatus, setDatabaseStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [submitting, setSubmitting] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AuditRecord | null>(null);
  const [showPayload, setShowPayload] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [toast, setToast] = useState('');
  const [configTypes, setConfigTypes] = useState(fridgeTypes);
  const [newType, setNewType] = useState('');
  const [storeFilter, setStoreFilter] = useState('');

  useEffect(() => {
    window.localStorage.setItem(fontSizeStorageKey, fontSize);
  }, [fontSize]);

  const standardRowIssues = [...coupons, ...productRows, ...randomProducts].filter((row) => diff(row) !== 0);
  const redeemedRowIssues = redeemed.filter((row) => [row.posP1, row.posP2, row.actualP1, row.actualP2].some(Boolean) && (num(row.actualP1) - num(row.posP1) !== 0 || num(row.actualP2) - num(row.posP2) !== 0));
  const rowIssues: Row[] = [...standardRowIssues, ...redeemedRowIssues];
  const fridgeIssues = fridges.filter((fridge) => hasTemperatureFailure(fridge.outsideStatus, fridge.insideStatus));
  const cashP1Difference = num(cash.actual1) - num(cash.pos1);
  const cashP2Difference = num(cash.actual2) - num(cash.pos2);
  const cashDifference = cashP1Difference + cashP2Difference;
  const electronicP1Difference = num(cash.electronicActual1) - num(cash.electronicPos1);
  const electronicP2Difference = num(cash.electronicActual2) - num(cash.electronicPos2);
  const electronicDifference = num(cash.electronicActual1) + num(cash.electronicActual2) - num(cash.electronicPos1) - num(cash.electronicPos2);
  const floatDifferenceValue = num(cash.floatC) - num(cash.floatA);
  const safeDifferenceValue = num(cash.safeP1) + num(cash.safeP2) + num(cash.safeCashbox) + num(cash.safeReceipt) - num(cash.safeA);
  const floatDifference = cash.floatC === '' ? '' : String(floatDifferenceValue);
  const safeHasInput = [cash.safeP1, cash.safeP2, cash.safeCashbox, cash.safeReceipt].some((value) => value !== '');
  const safeDifference = safeHasInput ? String(safeDifferenceValue) : '';
  const customCashIssues = customCashRows.filter((row) => [row.posP1, row.posP2, row.actualP1, row.actualP2].some(Boolean) && (num(row.actualP1) - num(row.posP1) !== 0 || num(row.actualP2) - num(row.posP2) !== 0));
  const activeCashIds = new Set(cashItems.map((item) => item.id));
  const visibleCashIssue = (activeCashIds.has('cash') && [cash.pos1, cash.actual1, cash.pos2, cash.actual2].some(Boolean) && cashDifference !== 0)
    || (activeCashIds.has('electronic') && [cash.electronicPos1, cash.electronicPos2, cash.electronicActual1, cash.electronicActual2].some(Boolean) && electronicDifference !== 0)
    || (activeCashIds.has('float') && cash.floatC !== '' && floatDifferenceValue !== 0)
    || (activeCashIds.has('safe') && safeHasInput && safeDifferenceValue !== 0);
  const visibleCustomCashIssues = customCashIssues.filter((row) => activeCashIds.has(row.id));
  const anomalyCount = rowIssues.length + fridgeIssues.length + visibleCustomCashIssues.length + (visibleCashIssue ? 1 : 0);
  const draftKey = `patrolflow_draft_${basic.store}_${basic.date}`;
  const draft = useMemo(() => ({ basic, cash, cashItems, customCashRows, coupons, redeemed, productRows, randomProducts, fridges, followUp, configTypes }), [basic, cash, cashItems, customCashRows, coupons, redeemed, productRows, randomProducts, fridges, followUp, configTypes]);
  const dbPayload = useMemo(() => ({ metadata: { template_code: 'STORE_SURPRISE_AUDIT', version: '2026.11', created_at: new Date().toISOString() }, audit_report: { store_code: basic.store, audit_date: basic.date, store_manager: basic.manager, auditor_name: basic.auditor, audit_time_range: formatTimeRange(basic.timeStart, basic.timeEnd), staff_on_duty: basic.staff, has_discrepancy: anomalyCount > 0, anomaly_count: anomalyCount, status: 'SUBMITTED' }, sections: { cash_count: cash, cash_count_items: cashItems.map((item) => ({ ...item, values: customCashRows.find((row) => row.id === item.id) })), coupon_inventory: coupons, redeemed_coupons: redeemed, product_inventory: { preset: productRows, spot_checks: randomProducts, follow_up_action: followUp }, fridge_temperatures: fridges } }), [basic, cash, cashItems, customCashRows, coupons, redeemed, productRows, randomProducts, followUp, fridges, anomalyCount]);
  const copyPayload = () => { void navigator.clipboard?.writeText(JSON.stringify(dbPayload, null, 2)); setCopiedPayload(true); window.setTimeout(() => setCopiedPayload(false), 1800); };

  useEffect(() => {
    const saved = localStorage.getItem(draftKey);
    if (saved) setToast('已找到本機草稿，繼續編輯即可恢復內容');
  }, [draftKey]);
  useEffect(() => {
    let active = true;
    Promise.all([checkDatabaseConnection(), fetchAuditRecords()])
      .then(([, savedRecords]) => {
        if (!active) return;
        setRecords(savedRecords);
        setRecordsError('');
        setDatabaseStatus('connected');
      })
      .catch((error: unknown) => {
        console.error('Unable to load reports from PostgreSQL', error);
        if (!active) return;
        setRecordsError('無法連接資料庫或讀取巡查記錄，請確認 API 與 PostgreSQL 已啟動。');
        setDatabaseStatus('disconnected');
      });
    return () => { active = false; };
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => localStorage.setItem(draftKey, JSON.stringify(draft)), 500); return () => window.clearTimeout(timer); }, [draft, draftKey]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(suggestionsStorageKey);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (!isFieldSuggestions(parsed)) throw new Error('Stored field suggestions have an invalid format');
        setFieldSuggestions(parsed);
      }
    } catch (error) {
      console.error('Unable to load saved field suggestions', error);
      setToast('無法讀取已保存的輸入建議');
    } finally {
      setSuggestionsLoaded(true);
    }
  }, []);
  useEffect(() => {
    if (!suggestionsLoaded) return;
    try {
      localStorage.setItem(suggestionsStorageKey, JSON.stringify(fieldSuggestions));
    } catch (error) {
      console.error('Unable to save field suggestions', error);
      setToast('無法保存輸入建議，請檢查瀏覽器儲存空間');
    }
  }, [fieldSuggestions, suggestionsLoaded]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const toggle = (key: string) => setGuide((current) => ({ ...current, [key]: !current[key] }));
  const addRow = (setter: React.Dispatch<React.SetStateAction<Row[]>>, prefix: string) => setter((rows) => [...rows, { code: `${prefix}-${rows.length + 1}`, name: '現場新增抽查項目', a: '', b: '', c: '', reason: '' }]);
  const addCashItem = () => {
    const id = `custom-${Date.now()}-${cashItems.length}`;
    setCashItems((items) => [...items, { id, label: '' }]);
    setCustomCashRows((rows) => [...rows, { id, posP1: '', posP2: '', actualP1: '', actualP2: '', reason: '' }]);
  };
  const removeCashItem = (id: string) => {
    setCashItems((items) => items.filter((item) => item.id !== id));
    setCustomCashRows((rows) => rows.filter((row) => row.id !== id));
    setCash((current) => {
      if (id === 'cash') return { ...current, pos1: '', pos2: '', actual1: '', actual2: '' };
      if (id === 'electronic') return { ...current, electronicPos1: '', electronicPos2: '', electronicActual1: '', electronicActual2: '' };
      if (id === 'float') return { ...current, floatC: '' };
      if (id === 'safe') return { ...current, safeP1: '', safeP2: '', safeCashbox: '', safeReceipt: '' };
      return current;
    });
  };
  const rememberSuggestion = (field: SuggestionField, value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setFieldSuggestions((current) => ({ ...current, [field]: [trimmed, ...current[field].filter((item) => item !== trimmed)].slice(0, 20) }));
  };
  const updateCustomCashRow = (id: string, field: keyof Omit<CustomCashRow, 'id'>, value: string) => setCustomCashRows((rows) => rows.map((row) => row.id === id ? { ...row, [field]: value } : row));
  const saveDraft = async () => {
    try {
      const savedRecord = await saveAuditDraft(dbPayload);
      setRecords((current) => [savedRecord, ...current.filter((record) => !(record.status === '草稿' && record.store === savedRecord.store && record.date === savedRecord.date))]);
      setDatabaseStatus('connected');
      setRecordsError('');
      try {
        localStorage.setItem(draftKey, JSON.stringify(draft));
        notify('草稿已保存至資料庫，可在歷史台帳查看');
      } catch (error) {
        console.error('Unable to save local draft copy', error);
        notify('草稿已保存至資料庫，但本機暫存失敗');
      }
    } catch (error) {
      console.error('Unable to save audit draft to PostgreSQL', error);
      setDatabaseStatus('disconnected');
      notify(`草稿未保存至資料庫：${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  };
  const submit = async () => {
    const blockReason = getSubmitBlockReason(Boolean(basic.store && basic.date && basic.manager && basic.auditor));
    if (blockReason === 'basic-info') { notify('請先完成必填的基本資料'); return; }
    if (!isTimeRangeValid(basic.timeStart, basic.timeEnd)) { notify('檢查結束時間不可早於開始時間'); return; }
    setSubmitting(true);
    try {
      const savedRecord = await submitAuditReport(dbPayload);
      setRecords((current) => [savedRecord, ...current.filter((record) => !(record.status === '草稿' && record.store === savedRecord.store && record.date === savedRecord.date))]);
      setDatabaseStatus('connected');
      setRecordsError('');
    } catch (error) {
      console.error('Unable to save submitted audit report', error);
      setDatabaseStatus('disconnected');
      notify(`巡查報告未保存至資料庫：${error instanceof Error ? error.message : '未知錯誤'}`);
      setSubmitting(false);
      return;
    }
    try {
      localStorage.removeItem(draftKey);
    } catch (error) {
      console.error('Unable to remove submitted audit draft', error);
      notify('報告已保存，但草稿未能清除');
    }
    setSubmitted(true);
    notify('巡查報告已提交，模板版本 2026.11 已鎖定');
    setSubmitting(false);
  };

  return <div className="app-shell" data-text-size={fontSize}>
    <header className="topbar"><div className="brand"><div className="brand-mark">▤</div><div><div className="brand-name">PatrolFlow</div></div></div><nav><button className={view === 'audit' ? 'active' : ''} onClick={() => setView('audit')}>▤ 巡查填寫表單</button><button className={view === 'config' ? 'active' : ''} onClick={() => setView('config')}>⚙ Schema 動態配置</button><button className={view === 'records' ? 'active' : ''} onClick={() => setView('records')}>▦ 歷史台帳</button></nav><label className="font-picker"><span>字體大小</span><select aria-label="字體大小" value={fontSize} onChange={(event) => { if (isFontSizeChoice(event.target.value)) setFontSize(event.target.value); }}><option value="normal">標準（100%）</option><option value="large">較大（115%）</option><option value="larger">特大（130%）</option></select></label><button className="payload-button" onClick={() => setShowPayload(true)}>▣ 預覽 PostgreSQL JSONB</button><div className="top-status"><i />{databaseStatus === 'connected' ? 'PostgreSQL 已連接' : databaseStatus === 'connecting' ? '資料庫連接中' : '資料庫未連接'}</div></header>
    {view === 'audit' && <>
      <div className="hero audit-hero"><div><h1>門舖突擊巡查<span>記錄報告</span></h1><p>現場逐項盤點，系統自動計算差異並即時標記風險。</p></div><div className="hero-meta"><div className="template-chip">◈ 模板版本 <strong>2026.11</strong></div></div></div>
      <div className="audit-layout">
        <aside className="audit-sidebar" aria-label="巡查表單導航">
          <strong>快速導航</strong>
          <a href="#basic-info">基本資料</a>
          <a href="#cash-count">現金盤點指引</a>
          <a href="#coupon-inventory">優惠券及會員卡盤點指引</a>
          <a href="#redeemed-inventory">回收優惠券盤點指引</a>
          <a href="#product-inventory">貨品盤點指引</a>
          <a href="#follow-up">跟進行動</a>
          <a href="#fridge-temperature">雪櫃溫度</a>
        </aside>
      <main className="content audit-content">
        <Section id="basic-info" eyebrow="" title="">
          <div className="form-part-heading"><span>（第一部）</span><strong>現金、優惠券及會員卡、回收優惠券盤查</strong></div>
          <Guidance open={guide.header} onToggle={() => toggle('header')}>
            <p><b>目的：</b><br />確定(1)現金、優惠券及會員卡、回收優惠券的狀況；(2)列出在盤點當日抽查點存貨品的實際數量；和(3)與存貨表(POS)的差異及其原因。</p>
            <p><b>指示：</b><br />為了確保存貨盤點過程正確無誤，存貨盤點必須預先計劃。<br />為確保盤點能夠客觀地進行，門舖員工不可預先知道巡查員抽選那種存貨來進行實地盤點。<br />如盤點發現差異，寫出原因及附上事件報告，最後與當值負責人相方簽署確認。</p>
          </Guidance>
          <div className="form-grid six">
            <Field label="分店名稱 *"><SuggestedInput field="store" suggestions={fieldSuggestions.store} onRemember={rememberSuggestion} value={basic.store} onChange={(e) => setBasic({ ...basic, store: e.target.value })} placeholder="搜尋分店" /></Field>
            <Field label="巡查日期 *"><Input type="date" value={basic.date} onChange={(e) => setBasic({ ...basic, date: e.target.value })} /></Field>
            <Field label="分店負責人 *"><SuggestedInput field="manager" suggestions={fieldSuggestions.manager} onRemember={rememberSuggestion} value={basic.manager} onChange={(e) => setBasic({ ...basic, manager: e.target.value })} placeholder="請輸入姓名" /></Field>
            <Field label="巡查員姓名 *"><SuggestedInput field="auditor" suggestions={fieldSuggestions.auditor} onRemember={rememberSuggestion} value={basic.auditor} onChange={(e) => setBasic({ ...basic, auditor: e.target.value })} /></Field>
            <Field label="檢查時間">
              <div className="time-range-inputs" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', alignItems: 'center', gap: 6 }}>
                <Input type="time" aria-label="檢查開始時間" value={basic.timeStart} onChange={(e) => setBasic((current) => ({ ...current, timeStart: e.target.value, timeEnd: current.timeEnd && current.timeEnd < e.target.value ? '' : current.timeEnd }))} />
                <span>至</span>
                <Input type="time" aria-label="檢查結束時間" min={basic.timeStart || undefined} value={basic.timeEnd} onChange={(e) => setBasic({ ...basic, timeEnd: e.target.value })} />
              </div>
            </Field>
            <Field label="當值負責人及人數"><SuggestedInput field="staff" suggestions={fieldSuggestions.staff} onRemember={rememberSuggestion} value={basic.staff} onChange={(e) => setBasic({ ...basic, staff: e.target.value })} placeholder="姓名 / 人數" /></Field>
          </div>
        </Section>
<CashCountSection open={guide.cash} onToggle={() => toggle('cash')} cash={cash} setCash={setCash} items={cashItems} customRows={customCashRows} updateCustomRow={updateCustomCashRow} />
<GridSection id="coupon-inventory" eyebrow="" title="" guideKey="coupon" guide={guide} toggle={toggle} rows={coupons} setRows={setCoupons} onAdd={() => addRow(setCoupons, 'CUSTOM')} formula="B + C − A" />
        <RedeemedGrid guideOpen={guide.redeemed} toggleGuide={() => toggle('redeemed')} rows={redeemed} setRows={setRedeemed} onAdd={() => setRedeemed((rows) => [...rows, { ...makeRedeemedRows([['SRV', '現場新增回收優惠券']])[0], code: `SRVC-${rows.length + 1}` }])} />
<GridSection id="product-inventory" eyebrow="" title="" guideKey="product" guide={guide} toggle={toggle} rows={[...productRows, ...randomProducts]} setRows={(next) => { const rows = typeof next === 'function' ? next([...productRows, ...randomProducts]) : next; setProductRows(rows.slice(0, productRows.length)); setRandomProducts(rows.slice(productRows.length)); }} onAdd={() => setRandomProducts((rows) => [...rows, { code: '', name: '', a: '', b: '', c: '', reason: '' }])} formula="B + C − A" product />
<div id="follow-up" className="follow-up-anchor"><Field label="跟進行動（如有需要）" wide><textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} placeholder="如出現差異，請輸入後續改善措施..." /></Field></div>
<Section id="fridge-temperature" eyebrow="" title="" action={<button className="button secondary" onClick={() => setFridges([...fridges, { id: Date.now(), location: '舖面雪櫃', asset: '', type: '', outside: '', outsideStatus: '', inside: '', insideStatus: '', note: '' }])}>＋ 新增雪櫃記錄</button>}><Guidance open={guide.fridge} onToggle={() => toggle('fridge')} tone="fridge" title="雪櫃溫度"><p>請記錄雪櫃外置及內置溫度計的讀數，並依照適用標準手動選擇合格或不合格。</p></Guidance><div className="fridge-grid">{fridges.map((f, index) => <FridgeCard key={f.id} fridge={f} index={index} types={configTypes} onChange={(next) => setFridges(fridges.map((item) => item.id === f.id ? next : item))} onDelete={() => setFridges(fridges.filter((item) => item.id !== f.id))} />)}</div></Section>
      </main>
      </div><footer className="actionbar"><div className="actions"><button className="button ghost" onClick={saveDraft}>暫存草稿</button><button className="button ghost" onClick={() => setShowPayload(true)}>查看入庫 JSONB</button><button className="button primary" onClick={submit} disabled={submitting}>{submitting ? '提交中…' : '提交巡查報告　→'}</button></div></footer>
    </>}
    {view === 'records' && <Records records={records} error={recordsError} filter={storeFilter} setFilter={setStoreFilter} onSelect={setSelectedRecord} />}
    {view === 'config' && <TemplateConfig types={configTypes} setTypes={setConfigTypes} newType={newType} setNewType={setNewType} notify={notify} cashItems={cashItems} setCashItems={setCashItems} onAddCashItem={addCashItem} onRemoveCashItem={removeCashItem} coupons={coupons} redeemed={redeemed} onAddCoupon={() => setCoupons((rows) => [...rows, { code: '', name: '', a: '', b: '', c: '', reason: '' }])} onAddRedeemed={() => setRedeemed((rows) => [...rows, { code: '', name: '', a: '', b: '', c: '', reason: '', posP1: '', posP2: '', actualP1: '', actualP2: '' }])} onRemoveCoupon={(index) => setCoupons((rows) => rows.filter((_, rowIndex) => rowIndex !== index))} onRemoveRedeemed={(index) => setRedeemed((rows) => rows.filter((_, rowIndex) => rowIndex !== index))} onChangeCoupon={(index, field, value) => setCoupons((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row))} onChangeRedeemed={(index, field, value) => setRedeemed((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row))} />}
    {showPayload && <div className="modal-backdrop"><div className="modal payload-modal"><div className="modal-title"><h2>PostgreSQL JSONB 入庫 Payload</h2><button className="modal-close" onClick={() => setShowPayload(false)}>×</button></div><pre>{JSON.stringify(dbPayload, null, 2)}</pre><div className="modal-actions"><button className="button primary" onClick={copyPayload}>{copiedPayload ? '已複製 JSON' : '複製 Payload'}</button><button className="button ghost" onClick={() => setShowPayload(false)}>關閉</button></div></div></div>}
    {selectedRecord && <div className="modal-backdrop"><div className="modal payload-modal"><div className="modal-title"><h2>巡查報告詳情</h2><button className="modal-close" onClick={() => setSelectedRecord(null)}>×</button></div><p>{selectedRecord.date}　{selectedRecord.store}　{selectedRecord.auditor}</p><pre>{JSON.stringify(selectedRecord.payload, null, 2)}</pre><div className="modal-actions"><button className="button ghost" onClick={() => setSelectedRecord(null)}>關閉</button></div></div></div>}
    {submitted && <div className="modal-backdrop"><div className="modal success-modal"><div className="success-icon">✓</div><h2>報告已成功提交</h2><p>巡查資料已按模板版本 2026.11 保存，後續可在歷史台帳查閱。</p><button className="button primary" onClick={() => setSubmitted(false)}>完成</button></div></div>}
    {toast && <div className="toast">{toast}</div>}
  </div>;
}

function GridSection({ eyebrow, title, guideKey, guide, toggle, rows, setRows, onAdd, formula, simple, product, id }: { eyebrow: string; title: string; guideKey: string; guide: Record<string, boolean>; toggle: (key: string) => void; rows: Row[]; setRows: React.Dispatch<React.SetStateAction<Row[]>>; onAdd: () => void; formula: string; simple?: boolean; product?: boolean; id?: string }) {
  const guidance = guideKey === 'coupon' ? <ol><li>列印現存貨量報表，並記錄有關優惠券及會員的POS機數。</li><li>記錄收銀機及夾萬的優惠券及會員卡存貨實盤數量。(如不相符，寫出差異原因。)</li></ol> : guideKey === 'redeemed' ? <ol><li>列印每日貨品交易報表(1)，並記錄有關回收優惠券(紙質版本)的POS機數。</li><li>記錄每一部收銀機的回收優惠券實盤數量。(如不相符，寫出差異原因。)</li></ol> : <ol><li>列印現存貨量報表，選取5款已於下表中列出的貨品，並記錄其POS機數。</li><li>從現場實物中隨機抽取1款沒有於下表中列出的貨品，並記錄其POS機數。</li><li>記錄以上6款貨品的舖面及後倉的存貨實盤數量。(如不相符，寫出差異原因。)</li></ol>;
  return <Section id={id} eyebrow={eyebrow} title={title} action={<button className="button secondary" onClick={onAdd}>＋ {product ? '新增隨機抽查貨品' : '新增行'}</button>}>{product && <div className="form-part-heading"><strong>第二部 — 貨品盤點表</strong></div>}<Guidance open={guide[guideKey]} onToggle={() => toggle(guideKey)} tone={guideKey} title={guideKey === 'coupon' ? '優惠券及會員卡盤點指引' : guideKey === 'redeemed' ? '回收優惠券盤點指引' : '貨品盤點指引'}>{guidance}</Guidance><div className="table-wrap"><table><thead><tr><th>項目</th><th>貨品名稱 / 編號</th><th>POS記錄 (A)</th><th>{simple ? '收銀機 (B)' : product ? '舖面數量 (B)' : '收銀機 (B)'}</th>{!simple && <th>{product ? '後倉數量 (C)' : '夾萬 (C)'}</th>}<th>差異 <small>{formula}</small></th><th>解釋</th></tr></thead><tbody>{rows.map((row, i) => { const value = simple ? num(row.b) - num(row.a) : diff(row); const issue = value !== 0; return <tr className={issue ? 'issue-row' : ''} key={`${row.code}-${i}`}><td className="index">{String(i + 1).padStart(2, '0')}</td><td>{product ? <><Input value={row.name} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, name: e.target.value } : item))} placeholder="貨品名稱" aria-label={`${String(i + 1).padStart(2, '0')} 貨品名稱`} /><Input value={row.code} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, code: e.target.value } : item))} placeholder="貨品編號" aria-label={`${String(i + 1).padStart(2, '0')} 貨品編號`} /></> : <><b>{row.name}</b><small>{row.code}</small></>}</td><td><Input type="number" value={row.a} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, a: e.target.value } : item))} placeholder="—" /></td><td><Input type="number" value={row.b} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, b: e.target.value } : item))} placeholder="—" /></td>{!simple && <td><Input type="number" value={row.c} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, c: e.target.value } : item))} placeholder="—" /></td>}<td><span className={`diff ${issue ? 'bad' : ''}`}>{value > 0 ? '+' : ''}{value}</span></td><td><Input value={row.reason} onChange={(e) => setRows((items) => items.map((item, itemIndex) => itemIndex === i ? { ...item, reason: e.target.value } : item))} /></td></tr>; })}</tbody></table></div></Section>;
}

function CashCountSection({ open, onToggle, cash, setCash, items, customRows, updateCustomRow }: { open: boolean; onToggle: () => void; cash: Cash; setCash: React.Dispatch<React.SetStateAction<Cash>>; items: CashTemplateItem[]; customRows: CustomCashRow[]; updateCustomRow: (id: string, field: keyof Omit<CustomCashRow, 'id'>, value: string) => void }) {
  const cashP1Difference = num(cash.actual1) - num(cash.pos1);
  const cashP2Difference = num(cash.actual2) - num(cash.pos2);
  const electronicP1Difference = num(cash.electronicActual1) - num(cash.electronicPos1);
  const electronicP2Difference = num(cash.electronicActual2) - num(cash.electronicPos2);
  const floatDifferenceValue = num(cash.floatC) - num(cash.floatA);
  const safeDifferenceValue = num(cash.safeP1) + num(cash.safeP2) + num(cash.safeCashbox) + num(cash.safeReceipt) - num(cash.safeA);
  const safeHasInput = [cash.safeP1, cash.safeP2, cash.safeCashbox, cash.safeReceipt].some((value) => value !== '');
  const safeDifference = safeHasInput ? String(safeDifferenceValue) : '';
  const customRowById = new Map(customRows.map((row) => [row.id, row]));
  return <Section id="cash-count" eyebrow="" title=""><Guidance open={open} onToggle={onToggle} tone="blue" title="現金盤點指引"><ol><li>提示負責點存之店員確認已將所有應收款項入機。</li><li>列印交易款項報表(15)，並記錄有關現金、信用卡、支付寶、微信支付及外賣速遞平台的POS機數。</li><li>記錄每一部收銀機的現金及收款記錄的實盤金額。(如不相符，寫出差異原因。)</li></ol></Guidance><div className="table-wrap cash-table-wrap"><table><thead><tr><th rowSpan={2}>項</th><th rowSpan={2}>盤點項目</th><th rowSpan={2}>財務記錄<br />(A)</th><th colSpan={2}>POS記錄<br />(B)</th><th colSpan={2}>實盤數<br />(C)</th><th colSpan={2}>差異<br />(C－A 或 B)</th><th rowSpan={2}>差異解釋</th></tr><tr><th>P1 ($)</th><th>P2 ($)</th><th>P1 ($)</th><th>P2 ($)</th><th>P1 ($)</th><th>P2 ($)</th></tr></thead><tbody>{items.map((item, index) => {
    if (item.id === 'cash' || item.id === 'electronic') {
      const electronic = item.id === 'electronic';
      const pos1 = electronic ? cash.electronicPos1 : cash.pos1;
      const pos2 = electronic ? cash.electronicPos2 : cash.pos2;
      const actual1 = electronic ? cash.electronicActual1 : cash.actual1;
      const actual2 = electronic ? cash.electronicActual2 : cash.actual2;
      const difference1 = electronic ? electronicP1Difference : cashP1Difference;
      const difference2 = electronic ? electronicP2Difference : cashP2Difference;
      return <tr key={item.id}><td className="index">{String(index + 1).padStart(2, '0')}</td><td><b>{item.label}</b></td><td className="muted-cell">N/A</td><td><Input type="number" value={pos1} onChange={(e) => setCash((current) => ({ ...current, [electronic ? 'electronicPos1' : 'pos1']: e.target.value }))} placeholder="—" /></td><td><Input type="number" value={pos2} onChange={(e) => setCash((current) => ({ ...current, [electronic ? 'electronicPos2' : 'pos2']: e.target.value }))} placeholder="—" /></td><td><Input type="number" value={actual1} onChange={(e) => setCash((current) => ({ ...current, [electronic ? 'electronicActual1' : 'actual1']: e.target.value }))} placeholder="—" /></td><td><Input type="number" value={actual2} onChange={(e) => setCash((current) => ({ ...current, [electronic ? 'electronicActual2' : 'actual2']: e.target.value }))} placeholder="—" /></td><td><span className={`diff ${difference1 !== 0 ? 'bad' : ''}`}>{difference1}</span></td><td><span className={`diff ${difference2 !== 0 ? 'bad' : ''}`}>{difference2}</span></td><td><Input value={cash.reason} onChange={(e) => setCash((current) => ({ ...current, reason: e.target.value }))} /></td></tr>;
    }
    if (item.id === 'float') {
      const mergeCommonCells = items[index + 1]?.id === 'safe';
      return <tr key={item.id}>
        <td className="index">{String(index + 1).padStart(2, '0')}</td>
        <td><b>{item.label}</b></td>
        <td rowSpan={mergeCommonCells ? 2 : undefined}><span className="fixed-amount">$3,000</span></td>
        <td colSpan={2} rowSpan={mergeCommonCells ? 2 : undefined} className={mergeCommonCells ? 'muted-cell cash-shared-na' : 'muted-cell'}>N/A</td>
        {mergeCommonCells ? <td colSpan={2} rowSpan={2}>
          <div className="cash-multi-inputs">
            <Input type="number" value={cash.safeP1} onChange={(e) => setCash((current) => ({ ...current, safeP1: e.target.value }))} placeholder="P1 ($)" />
            <Input type="number" value={cash.safeP2} onChange={(e) => setCash((current) => ({ ...current, safeP2: e.target.value }))} placeholder="P2 ($)" />
            <Input type="number" value={cash.safeCashbox} onChange={(e) => setCash((current) => ({ ...current, safeCashbox: e.target.value }))} placeholder="夾萬 ($)" />
            <Input type="number" value={cash.safeReceipt} onChange={(e) => setCash((current) => ({ ...current, safeReceipt: e.target.value }))} placeholder="單據 ($)" />
          </div>
        </td> : <td colSpan={2}><Input type="number" value={cash.floatC} onChange={(e) => setCash((current) => ({ ...current, floatC: e.target.value }))} /></td>}
        {mergeCommonCells ? <td colSpan={2} rowSpan={2}>
          <div className="cash-multi-differences">
            <span><span className={`diff ${safeHasInput && safeDifferenceValue !== 0 ? 'bad' : ''}`}>{safeDifference}</span></span>
          </div>
        </td> : <td colSpan={2}><span className={`diff ${cash.floatC !== '' && floatDifferenceValue !== 0 ? 'bad' : ''}`}>{cash.floatC === '' ? '' : String(floatDifferenceValue)}</span></td>}
        <td rowSpan={mergeCommonCells ? 2 : undefined}><Input value={cash.reason} onChange={(e) => setCash((current) => ({ ...current, reason: e.target.value }))} /></td>
      </tr>;
    }
    if (item.id === 'safe') {
      const commonCellsMerged = items[index - 1]?.id === 'float';
      if (commonCellsMerged) {
        return <tr key={item.id}>
          <td className="index">{String(index + 1).padStart(2, '0')}</td>
          <td><b>{item.label}</b></td>
        </tr>;
      }
      return <tr key={item.id}><td className="index">{String(index + 1).padStart(2, '0')}</td><td><b>{item.label}</b></td><td><span className="fixed-amount">$3,000</span></td><td colSpan={2} className="muted-cell">N/A</td><td colSpan={2}><div className="cash-multi-inputs"><Input type="number" value={cash.safeP1} onChange={(e) => setCash((current) => ({ ...current, safeP1: e.target.value }))} placeholder="P1 ($)" /><Input type="number" value={cash.safeP2} onChange={(e) => setCash((current) => ({ ...current, safeP2: e.target.value }))} placeholder="P2 ($)" /><Input type="number" value={cash.safeCashbox} onChange={(e) => setCash((current) => ({ ...current, safeCashbox: e.target.value }))} placeholder="夾萬 ($)" /><Input type="number" value={cash.safeReceipt} onChange={(e) => setCash((current) => ({ ...current, safeReceipt: e.target.value }))} placeholder="單據 ($)" /></div></td><td colSpan={2}><span className={`diff ${safeHasInput && safeDifferenceValue !== 0 ? 'bad' : ''}`}>{safeDifference}</span></td><td><Input value={cash.reason} onChange={(e) => setCash((current) => ({ ...current, reason: e.target.value }))} placeholder="備註..." /></td></tr>;
    }
    const row = customRowById.get(item.id) ?? { id: item.id, posP1: '', posP2: '', actualP1: '', actualP2: '', reason: '' };
    const p1 = num(row.actualP1) - num(row.posP1);
    const p2 = num(row.actualP2) - num(row.posP2);
    const issue = [row.posP1, row.posP2, row.actualP1, row.actualP2].some(Boolean) && (p1 !== 0 || p2 !== 0);
    return <tr className={issue ? 'issue-row' : ''} key={item.id}><td className="index">{String(index + 1).padStart(2, '0')}</td><td><b>{item.label}</b></td><td className="muted-cell">N/A</td>{(['posP1', 'posP2', 'actualP1', 'actualP2'] as const).map((field) => <td key={field}><Input type="number" value={row[field]} onChange={(e) => updateCustomRow(item.id, field, e.target.value)} placeholder="—" /></td>)}<td><span className={`diff ${p1 !== 0 ? 'bad' : ''}`}>{p1}</span></td><td><span className={`diff ${p2 !== 0 ? 'bad' : ''}`}>{p2}</span></td><td><Input value={row.reason} onChange={(e) => updateCustomRow(item.id, 'reason', e.target.value)} /></td></tr>;
  })}</tbody></table></div></Section>;
}

function RedeemedGrid({ guideOpen, toggleGuide, rows, setRows, onAdd }: { guideOpen: boolean; toggleGuide: () => void; rows: RedeemedRow[]; setRows: React.Dispatch<React.SetStateAction<RedeemedRow[]>>; onAdd: () => void }) {
  const update = (index: number, key: 'posP1' | 'posP2' | 'actualP1' | 'actualP2' | 'reason', value: string) => setRows((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row));
  return <Section id="redeemed-inventory" eyebrow="" title="" action={<button className="button secondary" onClick={onAdd}>＋ 新增行</button>}><Guidance open={guideOpen} onToggle={toggleGuide} tone="redeemed" title="回收優惠券盤點指引"><ol><li>列印每日貨品交易報表(1)，並記錄有關回收優惠券(紙質版本)的POS機數。</li><li>記錄每一部收銀機的回收優惠券實盤數量。(如不相符，寫出差異原因。)</li></ol></Guidance><div className="table-wrap redeemed-table-wrap"><table><thead><tr><th>項目</th><th>回收優惠券</th><th colSpan={2}>POS記錄 (A)</th><th colSpan={2}>收銀機 (B)</th><th colSpan={2}>差異 (B - A)</th><th>解釋</th></tr><tr><th colSpan={2}></th><th>P1</th><th>P2</th><th>P1</th><th>P2</th><th>P1</th><th>P2</th><th></th></tr></thead><tbody>{rows.map((row, index) => { const p1 = num(row.actualP1) - num(row.posP1), p2 = num(row.actualP2) - num(row.posP2); const issue = [row.posP1, row.posP2, row.actualP1, row.actualP2].some(Boolean) && (p1 !== 0 || p2 !== 0); return <tr className={issue ? 'issue-row' : ''} key={`${row.code}-${index}`}><td className="index">{String(index + 1).padStart(2, '0')}</td><td><b>{row.name}</b><small>{row.code}</small></td><td><Input type="number" value={row.posP1} onChange={(e) => update(index, 'posP1', e.target.value)} /></td><td><Input type="number" value={row.posP2} onChange={(e) => update(index, 'posP2', e.target.value)} /></td><td><Input type="number" value={row.actualP1} onChange={(e) => update(index, 'actualP1', e.target.value)} /></td><td><Input type="number" value={row.actualP2} onChange={(e) => update(index, 'actualP2', e.target.value)} /></td><td><span className={`diff ${p1 !== 0 ? 'bad' : ''}`}>{p1}</span></td><td><span className={`diff ${p2 !== 0 ? 'bad' : ''}`}>{p2}</span></td><td><Input value={row.reason} onChange={(e) => update(index, 'reason', e.target.value)} /></td></tr>; })}</tbody></table></div></Section>;
}

function FridgeCard({ fridge, index, types, onChange, onDelete }: { fridge: Fridge; index: number; types: string[]; onChange: (f: Fridge) => void; onDelete: () => void }) {
  const statusOptions = (label: string, value: TemperatureStatus, onChangeStatus: (status: TemperatureStatus) => void) => <select aria-label={`${label}是否合格`} value={value} onChange={(e) => onChangeStatus(e.target.value as TemperatureStatus)}><option value="">選擇判斷</option><option value="pass">合格</option><option value="fail">不合格</option></select>;
  return <article className="fridge-card"><div className="card-top"><span className="card-no">0{index + 1}</span><select aria-label="雪櫃位置" value={fridge.location} onChange={(e) => onChange({ ...fridge, location: e.target.value })}><option>舖面雪櫃</option><option>後倉雪櫃</option></select></div><Field label="固定資產編號"><Input value={fridge.asset} onChange={(e) => onChange({ ...fridge, asset: e.target.value })} placeholder="如 162" /></Field><div className="tag-field"><span>雪櫃類型（單選）</span><div role="group" aria-label="雪櫃類型">{types.map((type) => <button type="button" aria-pressed={fridge.type === type} className={fridge.type === type ? 'selected' : ''} key={type} onClick={() => onChange({ ...fridge, type })}>{type}</button>)}</div></div><div className="form-grid two"><Field label="外置溫度計 (°C)"><Input type="number" step="0.1" value={fridge.outside} onChange={(e) => onChange({ ...fridge, outside: e.target.value })} placeholder="0.0" />{statusOptions('外置溫度計', fridge.outsideStatus, (outsideStatus) => onChange({ ...fridge, outsideStatus }))}</Field><Field label="內置溫度計 (°C)"><Input type="number" step="0.1" value={fridge.inside} onChange={(e) => onChange({ ...fridge, inside: e.target.value })} placeholder="0.0" />{statusOptions('內置溫度計', fridge.insideStatus, (insideStatus) => onChange({ ...fridge, insideStatus }))}</Field></div><div className="card-foot"><Input value={fridge.note} onChange={(e) => onChange({ ...fridge, note: e.target.value })} placeholder="備註..." /><button className="delete" onClick={onDelete}>刪除</button></div></article>;
}

export function Records({ records, error, filter, setFilter, onSelect }: { records: AuditRecord[]; error: string; filter: string; setFilter: (value: string) => void; onSelect: (record: AuditRecord) => void }) {
  const [statusFilter, setStatusFilter] = useState('');
  const filteredRecords = records.filter((record) => record.store.includes(filter)
    && (!statusFilter || record.status === statusFilter));
  return <main className="content standalone"><div className="page-heading"><div><div className="kicker">REPORT LEDGER / 巡查台帳</div><h1>歷史巡查<span>報告</span></h1><p>按分店、日期及報告狀態追蹤已保存的巡查記錄。</p></div><button className="button primary">匯出報表 ↓</button></div><div className="filterbar"><Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="搜尋分店..." /><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">全部狀態</option><option value="草稿">草稿</option><option value="已完成">已完成</option></select><span>{filteredRecords.length} 份報告</span></div><div className="panel table-wrap"><table><thead><tr><th>分店名稱</th><th>巡查日期</th><th>分店負責人</th><th>巡查員姓名</th><th>檢查時間</th><th>當值負責人及人數</th><th>狀態</th><th>操作</th></tr></thead><tbody>{error ? <tr><td colSpan={8} className="muted-cell">{error}</td></tr> : filteredRecords.length ? filteredRecords.map((record) => <tr key={record.id}><td><b>{record.store}</b></td><td>{record.date}</td><td>{record.manager}</td><td>{record.auditor}</td><td>{record.inspectionTime}</td><td>{record.staffOnDuty}</td><td><span className={`status-pill ${record.status === '草稿' ? 'warning' : 'success'}`}>{record.status}</span></td><td><button className="link-button" onClick={() => onSelect(record)}>查看詳情 →</button></td></tr>) : <tr><td colSpan={8} className="muted-cell">尚未提交巡查記錄</td></tr>}</tbody></table></div></main>;
}
function Config({ types, setTypes, newType, setNewType, notify }: { types: string[]; setTypes: (types: string[]) => void; newType: string; setNewType: (value: string) => void; notify: (message: string) => void }) { return <main className="content standalone"><div className="page-heading"><div><div className="kicker">SCHEMA CENTER / 配置中心</div><h1>模板配置<span>中心</span></h1><p>修改配置即更新表单选项，历史报告继续绑定原模板版本。</p></div><div className="template-chip">◈ 當前版本 <strong>2026.11</strong></div></div><div className="config-grid"><section className="panel"><div className="section-title"><div><div className="eyebrow">CONFIG / 01</div><h2>雪櫃類型選項</h2></div><span className="count">{types.length} 個選項</span></div><div className="add-type"><Input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="輸入新類型..." /><button className="button primary" onClick={() => { if (newType.trim()) { setTypes([...types, newType.trim()]); setNewType(''); notify('已新增選項，尚未發布新模板'); } }}>新增</button></div><div className="type-list">{types.map((type) => <div key={type}><span>◈</span>{type}<button onClick={() => setTypes(types.filter((item) => item !== type))}>×</button></div>)}</div></section><section className="panel version-panel"><div className="eyebrow">VERSION CONTROL</div><h2>發布模板版本</h2><p>發布後，新巡查將使用新配置；已提交報告會保留原版本，確保資料可追溯。</p><div className="version-row"><span>草稿變更</span><b>未發布</b></div><button className="button primary wide-button" onClick={() => notify('模板已發布為 2026.12')}>發布新版本　→</button></section></div></main>; }
