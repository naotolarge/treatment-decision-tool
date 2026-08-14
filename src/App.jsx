import { useState } from 'react';
import { Info, ExternalLink } from 'lucide-react';

const INK = '#1C2530';
const SLATE = '#707A87';
const MUTED = '#8F97A3';
const PAPER = '#FAFAF7';
const CARD = '#FFFFFF';
const BORDER = '#E5E2DA';
const TRACK = '#EAE7DF';
const MONARCH = '#3A5BA0';
const MONARCH_BG = '#EEF1F8';
const POTENT = '#AD7A2E';
const POTENT_BG = '#F8F1E6';
const OVERLAP = '#7A4569';
const OVERLAP_BG = '#F5EEF3';
const BASE_COLOR = '#4B6358';
const BASE_BG = '#EEF3F0';
const FLAG = '#A5473D';
const FLAG_BG = '#F8ECEA';

const FONT = '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans JP", -apple-system, sans-serif';

function SegButton({ active, onClick, children, accent }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 py-2.5 px-3 text-sm font-medium rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1"
      style={{
        borderColor: active ? accent : BORDER,
        backgroundColor: active ? accent : CARD,
        color: active ? '#FFFFFF' : SLATE,
      }}
    >
      {children}
    </button>
  );
}

function NumberField({ label, value, onChange, unit, placeholder }) {
  return (
    <div>
      <label className="block text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>
        {label}
      </label>
      <div
        className="flex items-center rounded-lg border overflow-hidden focus-within:ring-2 focus-within:ring-slate-400"
        style={{ borderColor: BORDER, backgroundColor: CARD }}
      >
        <input
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 text-base font-medium outline-none bg-transparent"
          style={{ color: INK }}
        />
        <span className="pr-3.5 text-sm" style={{ color: MUTED }}>{unit}</span>
      </div>
    </div>
  );
}

function Ladder({ label, value, hasValue, unit, min, max, marks }) {
  const clamp = (v) => Math.min(100, Math.max(0, v));
  const pct = clamp(((value - min) / (max - min)) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="text-xs tracking-widest uppercase" style={{ color: MUTED }}>{label}</span>
        <span className="text-sm font-semibold tabular-nums" style={{ color: INK }}>
          {hasValue ? `${value}${unit}` : '—'}
        </span>
      </div>
      <div className="relative h-1.5 rounded-full mb-4" style={{ backgroundColor: TRACK }}>
        {marks.map((m, i) => (
          <div
            key={i}
            className="absolute top-1/2 w-0.5 h-3.5 rounded-full"
            style={{
              left: `${clamp(((m.value - min) / (max - min)) * 100)}%`,
              backgroundColor: m.color,
              transform: 'translate(-50%, -50%)',
            }}
          />
        ))}
        {hasValue && (
          <div
            className="absolute top-1/2 w-3 h-3 rounded-full border-2"
            style={{
              left: `${pct}%`,
              backgroundColor: INK,
              borderColor: PAPER,
              transform: 'translate(-50%, -50%)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
            }}
          />
        )}
      </div>
      <div className="relative h-4">
        {marks.map((m, i) => (
          <span
            key={i}
            className="absolute text-xs font-medium whitespace-nowrap"
            style={{
              left: `${clamp(((m.value - min) / (max - min)) * 100)}%`,
              color: m.color,
              transform: 'translateX(-50%)',
            }}
          >
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TreatmentDecisionTool() {
  const [nodes, setNodes] = useState(null);
  const [size, setSize] = useState('');
  const [grade, setGrade] = useState(null);
  const [ki67, setKi67] = useState('');
  const [lvi, setLvi] = useState(null);
  const [oncotypeRS, setOncotypeRS] = useState('');

  const sizeNum = parseFloat(size);
  const ki67Num = parseFloat(ki67);
  const rsNum = parseFloat(oncotypeRS);
  const hasSize = size !== '' && !isNaN(sizeNum);
  const hasKi67 = ki67 !== '' && !isNaN(ki67Num);
  const hasRS = oncotypeRS !== '' && !isNaN(rsNum);
  const nodeNegative = nodes === '0';
  const needsLvi = nodeNegative;
  const allFilled = nodes !== null && grade !== null && hasSize && hasKi67 && (!needsLvi || lvi !== null);

  const monarchTriggers = [];
  let monarchEligible = false;
  let cohort2Pattern = false;
  if (allFilled) {
    const bigOrHighGrade = sizeNum >= 5 || grade === 3;
    if (nodes === '4+') {
      monarchEligible = true;
      monarchTriggers.push('腋窩リンパ節転移 4個以上');
    } else if (nodes === '1-3' && bigOrHighGrade) {
      monarchEligible = true;
      if (sizeNum >= 5) monarchTriggers.push('腫瘍径 ≥5cm');
      if (grade === 3) monarchTriggers.push('組織学的異型度 Grade 3');
    } else if (nodes === '1-3' && !bigOrHighGrade && ki67Num >= 20) {
      cohort2Pattern = true;
    }
  }

  // POTENT試験 適格基準（乳癌診療ガイドライン2026年版 CQ4 表1）に基づく判定
  function assessPotent() {
    if (nodes !== '0') {
      return { status: 'eligible', reason: `腋窩リンパ節転移${nodes === '1-3' ? '1〜3個' : '4個以上'}は腫瘍径・Gradeによらず適格` };
    }
    if (grade === 3) {
      return { status: 'eligible', reason: 'リンパ節転移陰性・Grade 3は腫瘍径によらず適格' };
    }
    if (grade === 2 && sizeNum >= 2) {
      return { status: 'eligible', reason: 'リンパ節転移陰性・Grade 2・腫瘍径2cm以上は適格' };
    }
    if (grade === 1 && sizeNum >= 3) {
      return { status: 'eligible', reason: 'リンパ節転移陰性・Grade 1・腫瘍径3cm以上は適格' };
    }
    if (grade === 1 && sizeNum < 2) {
      if (lvi === true) return { status: 'eligible', reason: '明らかな脈管侵襲あり（一部適格①）' };
      return { status: 'ineligible', reason: '腫瘍径2cm未満・Grade 1・脈管侵襲なしは不適格（一部適格①の条件を満たさず）' };
    }
    // 残り: Grade1×腫瘍径2〜3cm、またはGrade2×腫瘍径2cm未満 → 一部適格②の基準
    if (lvi === true) return { status: 'eligible', reason: '明らかな脈管侵襲あり（一部適格②）' };
    if (ki67Num >= 30) return { status: 'eligible', reason: 'Ki-67≥30%（一部適格②）' };
    if (ki67Num >= 14) {
      if (hasRS) {
        return rsNum >= 18
          ? { status: 'eligible', reason: 'Ki-67≥14%かつOncotypeDX RS≥18（一部適格②）' }
          : { status: 'ineligible', reason: 'Ki-67≥14%だがOncotypeDX RS<18・脈管侵襲なしのため不適格' };
      }
      return { status: 'indeterminate', reason: 'Ki-67 14〜29%はOncotypeDX RSの結果（RS≥18で適格）により判定が変わります。RSが未実施の場合は脈管侵襲の有無を確認してください。' };
    }
    return { status: 'ineligible', reason: 'Ki-67<14%・脈管侵襲なしは不適格' };
  }

  const potent = allFilled ? assessPotent() : null;
  const potentEligible = potent?.status === 'eligible';
  const potentIndeterminate = potent?.status === 'indeterminate';
  const bothApply = monarchEligible && potentEligible;

  let resultState = null;
  if (allFilled) {
    if (bothApply) resultState = 'overlap';
    else if (monarchEligible) resultState = 'monarchOnly';
    else if (potentEligible) resultState = 'potentOnly';
    else if (potentIndeterminate) resultState = 'potentIndeterminate';
    else resultState = 'baseline';
  }

  const nodeOptions = [
    { key: '0', label: '0個' },
    { key: '1-3', label: '1〜3個' },
    { key: '4+', label: '4個以上' },
  ];

  const sizeMarks = [{ value: 5, label: '5cm・monarchE', color: MONARCH }];
  if (nodeNegative && grade !== 3) {
    sizeMarks.push({ value: 2, label: '2cm・POTENT', color: POTENT });
    sizeMarks.push({ value: 3, label: '3cm・POTENT', color: POTENT });
  }

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: PAPER, fontFamily: FONT }}>
      <div className="max-w-2xl mx-auto px-5 py-8 sm:py-12">
        <div className="mb-8">
          <div className="text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>
            HR+ / HER2− 早期乳癌・術後薬物療法
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3" style={{ color: INK }}>
            monarchE / POTENT 適格基準チェック
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: SLATE }}>
            公表されている両試験の適格基準に患者パラメータを照合する参考ツールです。実際の治療方針は主治医の総合的判断で決定してください。
          </p>
        </div>

        <div className="rounded-2xl border p-5 sm:p-6 mb-6" style={{ backgroundColor: CARD, borderColor: BORDER }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>
                腋窩リンパ節転移個数
              </label>
              <div className="flex gap-2">
                {nodeOptions.map((opt) => (
                  <SegButton key={opt.key} active={nodes === opt.key} onClick={() => setNodes(opt.key)} accent={MONARCH}>
                    {opt.label}
                  </SegButton>
                ))}
              </div>
            </div>

            <NumberField label="腫瘍径" value={size} onChange={setSize} unit="cm" placeholder="例: 3.2" />
            <NumberField label="Ki-67指数" value={ki67} onChange={setKi67} unit="%" placeholder="例: 25" />

            <div className="sm:col-span-2">
              <label className="block text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>
                組織学的異型度
              </label>
              <div className="flex gap-2">
                {[1, 2, 3].map((g) => (
                  <SegButton key={g} active={grade === g} onClick={() => setGrade(g)} accent={MONARCH}>
                    Grade {g}
                  </SegButton>
                ))}
              </div>
            </div>

            {nodeNegative && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>
                    明らかな脈管侵襲（リンパ管・血管侵襲）
                  </label>
                  <div className="flex gap-2">
                    <SegButton active={lvi === true} onClick={() => setLvi(true)} accent={POTENT}>あり</SegButton>
                    <SegButton active={lvi === false} onClick={() => setLvi(false)} accent={POTENT}>なし</SegButton>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <NumberField
                    label="OncotypeDX Recurrence Score（RS）"
                    value={oncotypeRS}
                    onChange={setOncotypeRS}
                    unit=""
                    placeholder="任意・未実施の場合は空欄のまま"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {allFilled && (
          <div className="rounded-2xl border p-5 sm:p-6 mb-6" style={{ backgroundColor: CARD, borderColor: BORDER }}>
            <div className="text-xs tracking-widest uppercase mb-5" style={{ color: MUTED }}>基準値との位置関係</div>
            <div className="space-y-7">
              <Ladder
                label="腫瘍径"
                value={sizeNum}
                hasValue={hasSize}
                unit="cm"
                min={0}
                max={8}
                marks={sizeMarks}
              />
              <Ladder
                label="Ki-67指数"
                value={ki67Num}
                hasValue={hasKi67}
                unit="%"
                min={0}
                max={50}
                marks={[
                  { value: 14, label: '14%・POTENT+RS', color: POTENT },
                  { value: 20, label: '20%・Cohort2', color: FLAG },
                  { value: 30, label: '30%・POTENT単独', color: POTENT },
                ]}
              />
            </div>
          </div>
        )}

        {!allFilled ? (
          <div className="rounded-2xl border border-dashed p-8 text-center" style={{ borderColor: BORDER }}>
            <p className="text-sm" style={{ color: MUTED }}>
              {needsLvi && lvi === null
                ? '腋窩リンパ節転移陰性の場合は、脈管侵襲の有無も選択してください'
                : 'すべての項目を入力すると判定結果が表示されます'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {resultState === 'overlap' && (
              <div className="rounded-2xl border p-5 sm:p-6" style={{ backgroundColor: OVERLAP_BG, borderColor: OVERLAP }}>
                <div className="flex items-start gap-3">
                  <Info size={18} style={{ color: OVERLAP, marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div className="text-sm font-bold mb-1.5" style={{ color: OVERLAP }}>
                      両基準に該当
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: INK }}>
                      乳癌診療ガイドライン2026年版CQ4・CQ5は、両治療の対象患者が重複する場合、再発リスクと各治療法の益と害のバランス、患者の希望を考慮して選択することを求めています。統合的な優先順位付けはガイドライン自体にも存在しません。
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div
              className="rounded-2xl border p-5 sm:p-6"
              style={{
                backgroundColor: monarchEligible ? MONARCH_BG : cohort2Pattern ? FLAG_BG : CARD,
                borderColor: monarchEligible ? MONARCH : cohort2Pattern ? FLAG : BORDER,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold tracking-wide uppercase" style={{ color: monarchEligible ? MONARCH : cohort2Pattern ? FLAG : MONARCH }}>monarchE（アベマシクリブ）</span>
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: monarchEligible ? MONARCH : cohort2Pattern ? FLAG : TRACK,
                    color: monarchEligible || cohort2Pattern ? '#FFFFFF' : SLATE,
                  }}
                >
                  {monarchEligible ? 'Cohort 1・該当' : cohort2Pattern ? 'Cohort 2相当・国内適応外' : '非該当'}
                </span>
              </div>
              {monarchEligible ? (
                <>
                  <ul className="text-sm mb-3 space-y-1" style={{ color: INK }}>
                    {monarchTriggers.map((t, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: MONARCH }} />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs leading-relaxed" style={{ color: SLATE }}>
                    CQ5：再発リスクが高い場合、内分泌療法にアベマシクリブを2年間併用することを強く推奨（乳癌診療ガイドライン2026年版）
                  </p>
                </>
              ) : cohort2Pattern ? (
                <>
                  <p className="text-sm leading-relaxed mb-2" style={{ color: INK }}>
                    腫瘍径・Gradeの基準は満たしませんが、Ki-67≥20%単独を高リスクとするCohort 2のパターン（N1-3・腫瘍径&lt;5cm・Grade1-2・Ki-67≥20%）に一致します。
                  </p>
                  <p className="text-xs leading-relaxed font-semibold" style={{ color: FLAG }}>
                    国内の添付文書・臨床成績はCohort 1のデータに基づいており、Cohort 2パターンは本邦では適応外です。
                  </p>
                </>
              ) : (
                <p className="text-sm" style={{ color: SLATE }}>
                  Cohort 1基準（N≥4、またはN1-3+腫瘍径≥5cm/Grade3のいずれか）を満たしません。
                </p>
              )}
            </div>

            <div
              className="rounded-2xl border p-5 sm:p-6"
              style={{
                backgroundColor: potentEligible ? POTENT_BG : potentIndeterminate ? FLAG_BG : CARD,
                borderColor: potentEligible ? POTENT : potentIndeterminate ? FLAG : BORDER,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold tracking-wide uppercase" style={{ color: potentIndeterminate ? FLAG : POTENT }}>POTENT（S-1）</span>
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: potentEligible ? POTENT : potentIndeterminate ? FLAG : TRACK,
                    color: potentEligible || potentIndeterminate ? '#FFFFFF' : SLATE,
                  }}
                >
                  {potentEligible ? '適格基準を満たす可能性' : potentIndeterminate ? '追加情報が必要' : '不適格の可能性'}
                </span>
              </div>
              {potent && (
                <p className="text-sm leading-relaxed mb-3" style={{ color: INK }}>
                  {potent.reason}
                </p>
              )}
              <p className="text-xs leading-relaxed mb-3" style={{ color: SLATE }}>
                POTENT試験の適格基準（乳癌診療ガイドライン2026年版CQ4 表1）に基づく判定です。Stage I〜ⅢB・ER陽性HER2陰性が前提であり、年齢や術前化学療法の詳細など表1以外の要因は考慮していません。
              </p>
              <a
                href="https://brca.kuhp.kyoto-u.ac.jp/potent-tool/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: POTENT }}
              >
                京都大学 POTENT リスクスコア計算ツールで確認
                <ExternalLink size={12} />
              </a>
              {potentEligible && (
                <p className="text-xs leading-relaxed mt-3 pt-3 border-t" style={{ color: SLATE, borderColor: BORDER }}>
                  CQ4：再発リスクが中から高の場合、内分泌療法にS-1を1年間併用することを強く推奨（乳癌診療ガイドライン2026年版）
                </p>
              )}
            </div>

            {resultState === 'baseline' && (
              <div className="rounded-2xl border p-5 sm:p-6" style={{ backgroundColor: BASE_BG, borderColor: BASE_COLOR }}>
                <div className="text-xs font-bold tracking-wide uppercase mb-2" style={{ color: BASE_COLOR }}>ベースライン</div>
                <p className="text-sm leading-relaxed" style={{ color: INK }}>
                  入力条件では両試験の適格基準を明確には満たさず、内分泌療法単独が基本方針となります。
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 pt-6 border-t text-xs leading-relaxed space-y-1.5" style={{ borderColor: BORDER, color: MUTED }}>
          <p className="font-semibold" style={{ color: SLATE }}>出典・参考文献（乳癌診療ガイドライン2026年版 薬物療法）</p>
          <p className="font-semibold pt-1" style={{ color: SLATE }}>CQ4 内分泌療法へのS-1併用（POTENT試験）</p>
          <p>Toi M, et al. Lancet Oncol. 2021; 22: 74-84. [PMID: 33387497]</p>
          <p>Takada M, et al. NPJ Breast Cancer. 2025; 11: 113. [PMID: 41136408]</p>
          <p className="font-semibold pt-1" style={{ color: SLATE }}>CQ5 内分泌療法へのアベマシクリブ併用（monarchE試験）</p>
          <p>Johnston SRD, et al. J Clin Oncol. 2020; 38: 3987-98. [PMID: 32954927]</p>
          <p>Rastogi P, et al. J Clin Oncol. 2024; 42: 987-93. [PMID: 38194616]</p>
          <p>Johnston SRD, et al. Lancet Oncol. 2023; 24: 77-90. [PMID: 36493792]</p>
          <p>Johnston S, et al. Ann Oncol. 2025. [PMID: 41110697]</p>
          <p className="pt-1">京都大学乳腺外科 POTENT試験リスクスコア計算ツール（Takada M, et al. Breast Cancer Res Treat. 2023 に基づく）</p>
          <p className="pt-2">本ツールは臨床判断を代替するものではありません。実際の適格基準・除外基準は各ガイドライン原文でご確認ください。</p>
          <p className="pt-3">© 森川直人　All rights reserved.</p>
          <p>商用利用不可。非商用目的であれば自由にご利用いただけます。</p>
        </div>
      </div>
    </div>
  );
}
