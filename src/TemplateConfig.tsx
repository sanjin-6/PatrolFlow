import type { Dispatch, SetStateAction } from 'react';
import './template-config.css';

type TemplateRow = { code: string; name: string };
type CashTemplateItem = { id: string; label: string };

type Props = {
  types: string[];
  setTypes: (types: string[]) => void;
  newType: string;
  setNewType: (value: string) => void;
  notify: (message: string) => void;
  cashItems: CashTemplateItem[];
  setCashItems: Dispatch<SetStateAction<CashTemplateItem[]>>;
  onAddCashItem: () => void;
  onRemoveCashItem: (id: string) => void;
  coupons: TemplateRow[];
  redeemed: TemplateRow[];
  onAddCoupon: () => void;
  onAddRedeemed: () => void;
  onRemoveCoupon: (index: number) => void;
  onRemoveRedeemed: (index: number) => void;
  onChangeCoupon: (index: number, field: 'name' | 'code', value: string) => void;
  onChangeRedeemed: (index: number, field: 'name' | 'code', value: string) => void;
};

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />;
}

function InventoryTemplateEditor({ title, rows, onAdd, onRemove, onChange }: { title: string; rows: TemplateRow[]; onAdd: () => void; onRemove: (index: number) => void; onChange: (index: number, field: 'name' | 'code', value: string) => void }) {
  return <section className="panel">
    <div className="section-title"><div><div className="eyebrow">TEMPLATE ITEMS</div><h2>{title}</h2></div><span className="count">{rows.length} 個項目</span></div>
    <div className="type-list template-row-list">{rows.map((row, index) => <div key={`${row.code}-${index}`}><Input aria-label={`${title}名稱 ${index + 1}`} value={row.name} onChange={(e) => onChange(index, 'name', e.target.value)} placeholder="項目名稱" /><Input aria-label={`${title}編號 ${index + 1}`} value={row.code} onChange={(e) => onChange(index, 'code', e.target.value)} placeholder="項目編號" /><button aria-label={`刪除${title} ${index + 1}`} onClick={() => onRemove(index)}>×</button></div>)}</div>
    <button className="button secondary" onClick={onAdd}>＋ 新增{title}</button>
  </section>;
}

export default function TemplateConfig({ types, setTypes, newType, setNewType, notify, cashItems, setCashItems, onAddCashItem, onRemoveCashItem, coupons, redeemed, onAddCoupon, onAddRedeemed, onRemoveCoupon, onRemoveRedeemed, onChangeCoupon, onChangeRedeemed }: Props) {
  return <main className="content standalone">
    <div className="page-heading"><div><div className="kicker">SCHEMA CENTER / 配置中心</div><h1>模板配置<span>中心</span></h1><p>修改配置即更新表單選項，歷史報告繼續綁定原模板版本。</p></div><div className="template-chip">◈ 當前版本 <strong>2026.11</strong></div></div>
    <div className="config-grid">
      <section className="panel">
        <div className="section-title"><div><div className="eyebrow">CONFIG / 01</div><h2>現金盤點項目</h2></div><span className="count">{cashItems.length} 個項目</span></div>
        <div className="type-list template-row-list">{cashItems.map((item, index) => <div key={item.id}><Input aria-label={`現金盤點項目 ${index + 1}`} value={item.label} onChange={(e) => setCashItems((rows) => rows.map((row) => row.id === item.id ? { ...row, label: e.target.value } : row))} /><button aria-label={`刪除現金盤點項目 ${index + 1}`} onClick={() => onRemoveCashItem(item.id)}>×</button></div>)}</div>
        <button className="button secondary" onClick={onAddCashItem}>＋ 新增現金盤點項目</button>
      </section>
      <InventoryTemplateEditor title="優惠券及會員卡項目" rows={coupons} onAdd={onAddCoupon} onRemove={onRemoveCoupon} onChange={onChangeCoupon} />
      <InventoryTemplateEditor title="回收優惠券項目" rows={redeemed} onAdd={onAddRedeemed} onRemove={onRemoveRedeemed} onChange={onChangeRedeemed} />
      <section className="panel">
        <div className="section-title"><div><div className="eyebrow">CONFIG / 04</div><h2>雪櫃類型選項</h2></div><span className="count">{types.length} 個選項</span></div>
        <div className="add-type"><Input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="輸入新類型..." /><button className="button primary" onClick={() => { if (newType.trim()) { setTypes([...types, newType.trim()]); setNewType(''); notify('已新增選項，尚未發布新模板'); } }}>新增</button></div>
        <div className="type-list">{types.map((type) => <div key={type}><span>◈</span>{type}<button onClick={() => setTypes(types.filter((item) => item !== type))}>×</button></div>)}</div>
      </section>
      <section className="panel version-panel"><div className="eyebrow">VERSION CONTROL</div><h2>發布模板版本</h2><p>發布後，新巡查將使用新配置；已提交報告會保留原版本，確保資料可追溯。</p><div className="version-row"><span>草稿變更</span><b>未發布</b></div><button className="button primary wide-button" onClick={() => notify('模板已發布為 2026.12')}>發布新版本　→</button></section>
    </div>
  </main>;
}
